"""公司 logo → data/logos/<TICKER>.<png|svg|jpg|ico>（網頁顯示在股票代號旁）

來源依序：
0. config/logos/<TICKER>.<副檔名>（手工做好、進版控的圖；每次都會覆蓋 data/logos，自動來源不好看時用，例：KO）
1. config/watchlist.json 該檔的 "logo"（手動指定圖片網址，抓錯或太糊時用）
2. 公司官網（yfinance info["website"]）首頁的 apple-touch-icon／icon link，取最大且 ≥64px 的
3. Google favicon 服務（s2/favicons?sz=128），有時只有 48px
已存在的檔案不重抓（要換圖就刪掉檔案或設定 "logo" 後再跑）；任何失敗只警告，不中斷每日流程。
用法: .venv/bin/python scripts/build_logos.py [TICKER ...]
"""
import json
import re
import struct
import sys
import time
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

import yfinance as yf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "logos"
MANUAL = ROOT / "config" / "logos"
UA = {"User-Agent": "stock-valuation-research research-script"}
WATCH = json.loads((ROOT / "config" / "watchlist.json").read_text())
EXTS = ("png", "svg", "jpg", "ico")


def get(url, limit=2_000_000):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read(limit), r.headers.get("Content-Type", "")


def kind(b):
    """回傳 (副檔名, 邊長)；不是圖片回傳 (None, 0)。"""
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", b[16:24])
        return "png", min(w, h)
    if b[:3] == b"\xff\xd8\xff":
        return "jpg", 64  # 不解析 JPEG 尺寸，官網提供的 touch icon 視為夠大
    if b[:4] == b"\x00\x00\x01\x00":  # ICO：取最大的一張（0 代表 256）
        n = struct.unpack("<H", b[4:6])[0]
        return "ico", max((b[6 + 16 * i] or 256) for i in range(n)) if n else 0
    head = b[:500].lstrip().lower()
    if head.startswith(b"<svg") or (head.startswith(b"<?xml") and b"<svg" in b[:2000].lower()):
        return "svg", 999
    return None, 0


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.icons = []  # (宣告尺寸, href)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        rel = (a.get("rel") or "").lower()
        if tag == "link" and "icon" in rel and a.get("href"):
            m = re.match(r"(\d+)x\d+", a.get("sizes") or "")
            size = int(m.group(1)) if m else (180 if "apple-touch" in rel else 0)
            self.icons.append((size, a["href"]))


def from_site(site):
    html, _ = get(site)
    p = Links()
    p.feed(html.decode("utf-8", "ignore"))
    cands = [urljoin(site, h) for _, h in sorted(p.icons, reverse=True)]
    cands.append(urljoin(site, "/apple-touch-icon.png"))
    for u in cands:
        try:
            b, _ = get(u)
        except Exception:
            continue
        ext, size = kind(b)
        if ext and size >= 64:
            return b, ext, u
    return None


def from_google(domain):
    b, _ = get(f"https://www.google.com/s2/favicons?domain={domain}&sz=128")
    ext, size = kind(b)
    return (b, ext, "google s2") if ext and size >= 32 else None


def fetch(s):
    if s.get("logo"):
        b, _ = get(s["logo"])
        ext, _ = kind(b)
        if not ext:
            raise ValueError(f"watchlist logo 不是圖片：{s['logo']}")
        return b, ext, s["logo"]
    site = yf.Ticker(s["ticker"]).info.get("website")
    if not site:
        raise ValueError("yfinance 沒有官網網址")
    try:
        r = from_site(site)
        if r:
            return r
    except Exception as e:
        print(f"  {s['ticker']}: 官網抓不到（{e}），改用 Google favicon")
    r = from_google(urlparse(site).netloc.removeprefix("www."))
    if not r:
        raise ValueError("Google favicon 也沒有")
    return r


def main():
    want = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    for s in WATCH["stocks"]:
        tk = s["ticker"]
        if want and tk not in want:
            continue
        man = next((MANUAL / f"{tk}.{e}" for e in EXTS if (MANUAL / f"{tk}.{e}").exists()), None)
        if man:  # 手工圖優先：清掉其他副檔名的舊圖再複製
            for e in EXTS:
                if e != man.suffix[1:]:
                    (OUT / f"{tk}.{e}").unlink(missing_ok=True)
            if not (OUT / man.name).exists() or (OUT / man.name).read_bytes() != man.read_bytes():
                (OUT / man.name).write_bytes(man.read_bytes())
                print(f"  {tk}: 使用手工圖 config/logos/{man.name}")
            continue
        if any((OUT / f"{tk}.{e}").exists() for e in EXTS):
            continue
        try:
            b, ext, src = fetch(s)
            (OUT / f"{tk}.{ext}").write_bytes(b)
            print(f"  {tk}: {ext} {len(b)}B ← {src}")
        except Exception as e:
            print(f"  {tk}: logo 失敗（{e}），網頁會顯示代號首字")
        time.sleep(0.5)


if __name__ == "__main__":
    main()

"""公司 logo → data/logos/<TICKER>.<png|svg|jpg|ico>（網頁顯示在股票代號旁）

來源依序：
0. config/logos/<TICKER>.<副檔名>（手工做好、進版控的圖；每次都會覆蓋 data/logos）
1. Simple Icons 圖庫（CC0，https://simpleicons.org ）：統一做成「品牌色底＋白色圖形」的方塊 SVG，風格一致。
   watchlist 可用 "icon": "<slug>" 指定；否則用公司名比對。有收錄的每次重產（品牌色更新會跟上）
以下只在 Simple Icons 沒收錄時使用，且已有檔案就不重抓：
2. config/watchlist.json 該檔的 "logo"（手動指定圖片網址，抓錯或太糊時用）
3. 公司官網（yfinance info["website"]）首頁的 apple-touch-icon／icon link，取最大且 ≥64px 的
4. Google favicon 服務（s2/favicons?sz=128），有時只有 48px
要換自動抓的圖就刪掉檔案或設定 "logo" 後再跑；任何失敗只警告，不中斷每日流程。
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
SI = "https://cdn.jsdelivr.net/npm/simple-icons@16"  # 鎖大版本，避免 slug 大改
SUFFIX = {"the", "inc", "incorporated", "corporation", "corp", "company", "co", "ltd", "limited", "plc", "holdings", "holding",
          "group", "sa", "nv", "ag", "se", "class", "a", "b", "c"}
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


def norm(name):
    """公司名 → 比對用字串：小寫、去標點與常見公司字尾。Coca-Cola Company (The) → cocacola"""
    words = re.sub(r"[^a-z0-9 ]", "", re.sub(r"[-.,()&/']", " ", name.lower().replace("-", ""))).split()
    while words and words[-1] in SUFFIX:
        words.pop()
    while words and words[0] == "the":
        words.pop(0)
    return "".join(words)


def si_index():
    try:
        b, _ = get(f"{SI}/data/simple-icons.json", limit=5_000_000)
        icons = json.loads(b)
        icons = icons if isinstance(icons, list) else icons.get("icons", [])
    except Exception as e:
        print(f"  Simple Icons 清單抓不到（{e}），改用其他來源")
        return {}, {}
    by_slug = {i["slug"]: i for i in icons}
    by_title = {}
    for i in icons:
        by_title.setdefault(norm(i["title"]), i)
    return by_slug, by_title


def from_si(s, idx):
    by_slug, by_title = idx
    if s.get("icon"):
        icon = by_slug.get(s["icon"])
    else:
        h = ROOT / "data" / "history" / f"{s['ticker']}.json"
        name = json.loads(h.read_text()).get("name", "") if h.exists() else ""
        icon = by_title.get(norm(name)) if name else None
    if not icon:
        return None
    svg, _ = get(f"{SI}/icons/{icon['slug']}.svg")
    path = re.search(rb'<path d="([^"]+)"', svg).group(1).decode()
    r, g, b = (int(icon["hex"][i:i + 2], 16) / 255 for i in (0, 2, 4))
    ink = "#111" if 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 else "#fff"  # 淺色品牌改用深色圖形
    out = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><title>{icon["title"]}</title>'
           f'<rect width="24" height="24" fill="#{icon["hex"]}"/>'
           f'<path transform="translate(4.2 4.2) scale(.65)" fill="{ink}" d="{path}"/></svg>\n')
    return out.encode(), icon["slug"]


def put(tk, b, ext, src):
    """寫入 data/logos/<tk>.<ext>，清掉其他副檔名的舊圖；內容沒變就不動。"""
    for e in EXTS:
        if e != ext:
            (OUT / f"{tk}.{e}").unlink(missing_ok=True)
    f = OUT / f"{tk}.{ext}"
    if not f.exists() or f.read_bytes() != b:
        f.write_bytes(b)
        print(f"  {tk}: {ext} {len(b)}B ← {src}")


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
    idx = si_index()
    for s in WATCH["stocks"]:
        tk = s["ticker"]
        if want and tk not in want:
            continue
        man = next((MANUAL / f"{tk}.{e}" for e in EXTS if (MANUAL / f"{tk}.{e}").exists()), None)
        if man:  # 手工圖優先
            put(tk, man.read_bytes(), man.suffix[1:], f"config/logos/{man.name}")
            continue
        try:
            r = from_si(s, idx)
            if r:
                put(tk, r[0], "svg", f"simple-icons/{r[1]}")
                continue
        except Exception as e:
            print(f"  {tk}: Simple Icons 失敗（{e}），改用其他來源")
        if any((OUT / f"{tk}.{e}").exists() for e in EXTS):
            continue
        try:
            put(tk, *fetch(s))
        except Exception as e:
            print(f"  {tk}: logo 失敗（{e}），網頁會顯示代號首字")
        time.sleep(0.5)


if __name__ == "__main__":
    main()

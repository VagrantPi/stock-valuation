#!/usr/bin/env python3
"""標題襯線字（思源宋體 Noto Serif TC，OFL）子集化：只留網站實際用到的字，產生 web/static/vendor/fonts/ 的 woff2。

- 700（粗體）：所有標題、快訊用。字集＝web/static 的 html/js/json、content/articles/*.md、data/summary.json、data/events.json 用到的字
  ＋ ASCII 可見字元。資料每天會出現新的事件名稱，所以 publish_pages.sh 每次發布前重跑。
- 900（特粗）：只給站名字標「理財白話文」用（幾 KB）。
- 來源字檔放 fonts-src/（不進版控，約 8MB）。沒有來源字檔時印出下載方式後結束（回傳 0），沿用已提交的 woff2，不擋發布。
  下載：https://github.com/notofonts/noto-cjk/raw/main/Serif/SubsetOTF/TC/NotoSerifTC-Bold.otf（Black 同理）
- 用法：.venv/bin/python scripts/build_fonts.py [輸出資料夾]
  publish_pages.sh 會輸出到 _site/vendor/fonts（不改動工作目錄裡已提交的 woff2）；手動跑不帶參數時更新 web/static/vendor/fonts。
"""
import glob
import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "fonts-src")
OUT = os.path.join(ROOT, "web", "static", "vendor", "fonts")
JOBS = [  # (來源, 輸出, 字集)
    ("NotoSerifTC-Bold.otf", "noto-serif-tc-700.woff2", "all"),
    ("NotoSerifTC-Black.otf", "noto-serif-tc-900.woff2", "理財白話文"),
]


def site_chars():
    files = []
    for pat in ("web/static/*.html", "web/static/*.js", "web/static/learn/*.json", "web/static/articles/*.html",
                "content/articles/*.md", "data/summary.json", "data/events.json"):
        files += glob.glob(os.path.join(ROOT, pat))
    s = {chr(c) for c in range(0x20, 0x7F)}
    for f in files:
        with open(f, encoding="utf-8") as fh:
            s |= {c for c in fh.read() if ord(c) >= 0x20}
    return "".join(sorted(s))


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else OUT
    try:
        from fontTools import subset
    except ImportError:
        print("build_fonts: 缺 fontTools（uv pip install --python .venv/bin/python fonttools brotli），沿用現有字型")
        return 0
    chars = None
    for src, out, which in JOBS:
        p = os.path.join(SRC, src)
        if not os.path.exists(p):
            print(f"build_fonts: 找不到 {p}，沿用現有 {out}（下載網址見本檔說明）")
            continue
        if which == "all":
            chars = chars or site_chars()
            text = chars
        else:
            text = which
        opt = subset.Options()
        opt.flavor = "woff2"
        opt.layout_features = ["*"]
        opt.name_IDs = ["*"]  # 保留授權與名稱資訊
        f = subset.load_font(p, opt)
        sub = subset.Subsetter(opt)
        sub.populate(text=text)
        sub.subset(f)
        dst = os.path.join(out_dir, out)
        subset.save_font(f, dst + ".tmp", opt)
        os.replace(dst + ".tmp", dst)
        print(f"build_fonts: {out} {len(text)} 字 {os.path.getsize(dst) // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())

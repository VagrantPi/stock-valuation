# 把 jf open 粉圓（OFL）裁成遊戲實際會用到的字，輸出 web/game/round.woff2。
# 改了卡片、史實、題庫或介面文字後重跑；缺的字會退回系統字體，不會壞，只是不圓。
# 用法（需要 fonttools 與 brotli）：python3 games/free-road/scripts/subset_font.py <jf-openhuninn-2.1.ttf>
# 原字型：https://github.com/justfont/open-huninn-font/releases
# OFL 規定改過的字型不可沿用保留名稱（open huninn／huninn），所以裁完改名為「FR Round」。
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

G = Path(__file__).resolve().parent.parent  # games/free-road
SRC = [G / "web/game/cards.json", G / "web/game/history.json", G / "web/game.html", *G.glob("web/game*.js"),
       G.parent.parent / "web/static/learn/questions.json"]
text = "".join(p.read_text(encoding="utf-8") for p in SRC)
chars = {c for c in text if ord(c) >= 0x20} | {chr(c) for c in range(0x20, 0x7F)} | set("＋−×÷％，。、：；！？「」『』（）…—～·・♥✕✓←→")

opt = subset.Options()
opt.flavor = "woff2"
opt.layout_features = ["*"]
opt.name_IDs = ["*"]
f = TTFont(sys.argv[1])
s = subset.Subsetter(opt)
s.populate(unicodes=[ord(c) for c in chars])
s.subset(f)
for n in f["name"].names:
    if n.nameID in (1, 4, 16):
        n.string = "FR Round"
    elif n.nameID in (3, 6):
        n.string = "FRRound-Regular"
out = G / "web/game/round.woff2"
f.flavor = "woff2"
f.save(out)
print(f"{len(chars)} 字 → {out}（{out.stat().st_size // 1024} KB）")

#!/usr/bin/env python3
"""從準備檔（design/prep-blackswan/，不進版控）產生 web/raven/config.json 與 web/raven/copy.json。
數值與文字都不改，只拿掉 _ 開頭的說明欄、挑出畫面用得到的文案。之後以 web/raven/*.json 為準。
用法（repo 根目錄）：python3 -I games/raven/scripts/build_data.py
"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, "..")
P = os.path.join(G, "design", "prep-blackswan"); OUT = os.path.join(G, "web", "raven")


def load(p):
    with open(os.path.join(P, p), encoding="utf-8") as f: return json.load(f)


def strip(x):
    if isinstance(x, dict): return {k: strip(v) for k, v in x.items() if not k.startswith("_")}
    return [strip(v) for v in x] if isinstance(x, list) else x


def save(name, d):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write("\n")


cfg = strip(load("sim/config.json"))
save("config.json", cfg)

con, rows = load("04-content.json"), load("14-copy.json")
ref = {}  # 14 裡 text 是 null 的列，內容以 04 為準
for x in con["loki_whispers"]["lines"]: ref[x["id"]] = x["text"]
for i, x in enumerate(con["year_start_preview"]["lines"], 1): ref[f"PV{i:02d}"] = x["text"]
rp = {x["id"]: x for v in con["settlement_replays"].values() if isinstance(v, list) for x in v if isinstance(x, dict)}
ref["RP107"], ref["RP204"], ref["RP212"] = rp["R1"]["line"], rp["R2"]["line"], rp["R2"]["variant"]["line"]
ref["RP902"] = rp["S-luck"]["line"]
ref["OP22"] = con["levels"][1]["opening_raven"]["text"]
SEC = ("CM", "OP2", "YS", "PV", "YR", "LK", "GI", "YE", "RP0", "RP1", "RP2", "RP9", "LE", "PS", "QR", "TU2", "TU9", "TF", "ER", "SR", "CR07", "CR08")
text = {}
for r in rows:
    if r["id"].startswith(SEC) and (r["text"] or ref.get(r["id"])): text[r["id"]] = r["text"] or ref[r["id"]]
save("copy.json", {
    "text": text,
    "accidents": {a["name"]: {"line": a["line"], "real": a["real"]} for a in con["accidents"]},
    "glossary": [{"term": g["term"], "game": g["game"], "text": g["text"]} for g in con["glossary"]
                 if g["term"] in ("緊急預備金", "恐慌賣出")],
})
print("config、copy 已產生；文案", len(text), "條；名詞", [g["term"] for g in con["glossary"]])

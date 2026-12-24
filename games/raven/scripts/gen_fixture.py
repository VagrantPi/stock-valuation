#!/usr/bin/env python3
"""用 bs_engine.py 跑出對照局：每局的天氣（報酬、意外、腳本）＋各策略的月數與星等，給 rules.test.mjs 重播。
需要準備檔 design/prep-blackswan/（不進版控）。用法（repo 根目錄）：
  python3 -I -B games/raven/scripts/gen_fixture.py 1000 games/raven/scripts/out/fixture.json   # 完整對照（不進版控）
  python3 -I -B games/raven/scripts/gen_fixture.py 30 games/raven/scripts/fixture.json          # 進版控的小份
  python3 -I -B games/raven/scripts/gen_fixture.py tables games/raven/web/raven/tables.json     # 試玩用年表 A／B／C
"""
import json, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SIM = os.path.join(HERE, "..", "design", "prep-blackswan", "sim")
sys.path.insert(0, SIM); sys.dont_write_bytecode = True
import bs_engine as E
cfg = E.load_config(); ACC = cfg["recurring_accidents"]; out = {}
STR = {k: v for k, v in cfg["strategies"].items() if not k.startswith("_")}


def weather(L, seed):
    rng = random.Random(seed); sch = E.resolve_schedule(L, rng); rows = []
    for w in range(1, L["years"] + 1):
        evs = sch.get(w, []); crash = [e for e in evs if e["type"] == "crash"]; reb = [e for e in evs if e["type"] == "rebound"]
        if crash: ret = -crash[0]["drop"]
        else:
            g = rng.gauss(cfg["market"]["mu"], cfg["market"]["sigma"]); ret = reb[0]["set_return"] if reb else g
        rows.append({"ret": ret, "hits": [a["id"] for a in ACC if rng.random() < a["prob"]],
                     "events": [{**{k: v for k, v in e.items() if not k.startswith("_")}, **({"amount": e["amount"] * 1000} if "amount" in e else {})} for e in evs]})
    return rows


if sys.argv[1] == "tables":  # 紙上原型的三份固定年表（exp_paper1223.py 挑的種子）→ web/raven/tables.json
    json.dump({k: weather(cfg["levels"][1], sd) for k, sd in (("A", 31), ("B", 78), ("C", 83))}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
    print("寫好", sys.argv[2]); sys.exit()
n = int(sys.argv[1])
for L in cfg["levels"]:
    games = []
    for i in range(n):
        seed = 5000 + i; res = {}
        for k, st in STR.items():
            for tag, lk in (("", None), ("＋洛基", {"trigger": 0.10, "frac": 0.5, "reentry": 1})):
                if lk and k != "平衡(預備半年)": continue
                r = E.run(cfg, L["id"], {**st, **({"loki": lk} if lk else {})}, random.Random(seed))
                res[k + tag] = [r["shown"], 3 if r["s3"] else 2 if r["s2"] else 1 if r["s1"] else 0]
        games.append({"seed": seed, "weather": weather(L, seed), "res": res})
    out[L["id"]] = games
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])), exist_ok=True)
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
print("寫好", sys.argv[2])

#!/usr/bin/env python3
"""桌遊「史實開局」的行情：1985Q1–2024Q4 共 160 季，寫進 games/free-road/web/game/history.json 的 q。
歷史資料不會變，只有要改範圍或來源時才需要重跑（不在每日更新裡）。事件與標題（events、news）是手寫的，這支腳本不動它們。
只存「每季變動率」，不存原始點位。來源：S&P 500、那斯達克綜合指數（Yahoo Finance，經 yfinance）；
美國房價 USSTHPI（FHFA）、聯邦資金利率 FEDFUNDS、10 年期公債殖利率 GS10（FRED）。"""
import csv, io, json, pathlib, urllib.request
import yfinance as yf

OUT = pathlib.Path(__file__).resolve().parent.parent / "web/game/history.json"
Y0, Y1 = 1985, 2024
QS = [(y, q) for y in range(Y0, Y1 + 1) for q in range(1, 5)]
prev = lambda k: (k[0] - 1, 4) if k[1] == 1 else (k[0], k[1] - 1)

def index(sym):
    """季底收盤價：{(年, 季): 點位}"""
    d = yf.download(sym, start=f"{Y0 - 1}-11-01", end=f"{Y1 + 1}-01-02", auto_adjust=False, progress=False)["Close"].squeeze().dropna()
    out = {}
    for t, v in d.items(): out[(t.year, (t.month - 1) // 3 + 1)] = float(v)
    return out

def fred(sid):
    """FRED 序列的季平均"""
    with urllib.request.urlopen(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}", timeout=60) as r: rows = list(csv.reader(io.StringIO(r.read().decode())))[1:]
    out = {}
    for d, v in rows:
        if v not in ("", "."): out.setdefault((int(d[:4]), (int(d[5:7]) - 1) // 3 + 1), []).append(float(v))
    return {k: sum(v) / len(v) for k, v in out.items()}

ratio = lambda s: [round(s[k] / s[prev(k)], 4) for k in QS]
sp, ndx, house, fed, gs10 = index("^GSPC"), index("^IXIC"), fred("USSTHPI"), fred("FEDFUNDS"), fred("GS10")

def lag(s, k, n=12):  # 債券基金的利率跟不上市場：取最近三年平均
    v = []
    for _ in range(n): v.append(s[k]); k = prev(k)
    return sum(v) / n

q = {"sp": ratio(sp), "ndx": ratio(ndx), "house": ratio(house), "cash": [round(fed[k], 2) for k in QS], "bond": [round(lag(gs10, k) + 1, 2) for k in QS]}
assert all(len(v) == 160 for v in q.values())
for name, r, s in (("S&P 500", q["sp"], sp), ("那斯達克", q["ndx"], ndx), ("房價", q["house"], house)):  # 連乘後要回到真實的起訖倍數
    k = 1.0
    for x in r: k *= x
    real = s[QS[-1]] / s[prev(QS[0])]
    assert abs(k / real - 1) < 0.01, (name, k, real)
    print(f"{name}：40 年 {real:.1f} 倍")
txt = OUT.read_text()  # 只換掉最後的 q，手寫的事件與卡片原樣保留
head = txt[: txt.index(' "q": {')]
OUT.write_text(head + ' "q": {\n' + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in q.items()) + "\n }\n}\n")
json.loads(OUT.read_text())

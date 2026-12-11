"""反推 DCF：目前企業價值 (EV) 隱含未來 10 年自由現金流年成長率多少。

兩段式：第 1~10 年 FCF 以 g 成長，之後以 terminal_g 永續成長，折現率 r。
用法: .venv/bin/python scripts/reverse_dcf.py
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def ev_from_growth(fcf0, g, r, tg=0.03, years=10):
    pv, f = 0.0, fcf0
    for t in range(1, years + 1):
        f *= 1 + g
        pv += f / (1 + r) ** t
    return pv + f * (1 + tg) / (r - tg) / (1 + r) ** years


def implied_growth(ev, fcf0, r):
    lo, hi = -0.5, 2.0
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ev_from_growth(fcf0, mid, r) < ev else (lo, mid)
    return mid


def ttm(d, sec, key):
    v = sorted(d[sec].get(key, {}).items())[-4:]
    return sum(x for _, x in v if x is not None)


if __name__ == "__main__":
    for tk, rates in {"TSLA": [0.09, 0.10, 0.11], "KO": [0.06, 0.07, 0.08], "NET": [0.09, 0.10, 0.11]}.items():
        d = json.loads((DATA / f"{tk}.json").read_text())
        ev = d["info"]["enterpriseValue"]
        fcf = ttm(d, "cashflow_quarterly", "Free Cash Flow")
        sbc = ttm(d, "cashflow_quarterly", "Stock Based Compensation")
        print(f"\n{tk}: EV={ev/1e9:.0f}B  TTM FCF={fcf/1e9:.2f}B  FCF-SBC={(fcf-sbc)/1e9:.2f}B  FCF yield(對市值)={fcf/d['info']['marketCap']:.2%}")
        for r in rates:
            print(f"  r={r:.0%}: 隱含 10 年 FCF 年成長率 = {implied_growth(ev, fcf, r):.1%}")

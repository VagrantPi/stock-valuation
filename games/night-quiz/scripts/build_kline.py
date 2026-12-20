"""K 線時光機的資料：S&P 500（^GSPC，價格指數、不含股利）日線 → web/quiz/kline.json
- 每題：那一天之前 40 個交易日（含當天）＋之後到「一個月後」的交易日；一個月後＝下個月同一天，休市就取之後第一個交易日
- 順便印出一個月後的漲跌幅，核對題庫解說裡的數字（SPEC 待辦「用歷史資料重新跑一次 K 線題的漲跌幅」）
- 很少需要重跑（歷史資料不會變）；用法（repo 根目錄）：.venv/bin/python games/night-quiz/scripts/build_kline.py
"""
import json
import time
from datetime import date, timedelta
from pathlib import Path

import yfinance as yf

OUT = Path(__file__).resolve().parent.parent / "web" / "quiz" / "kline.json"
DATES = ["2008-09-15", "2009-03-09", "2020-03-23", "2022-01-03", "2016-06-24",  # ch2.json 第 3 關
         "2018-12-24", "2000-03-24", "2011-08-08"]  # ch6.json 第 2 關
BEFORE = 40


def next_month(d: date) -> date:
    y, m = (d.year + 1, 1) if d.month == 12 else (d.year, d.month + 1)
    for day in (d.day, 30, 29, 28):  # 下個月沒有這一天就往前找
        try:
            return date(y, m, day)
        except ValueError:
            continue
    raise ValueError(d)


out = {"_說明": "K 線時光機資料（S&P 500 價格指數日線，yfinance ^GSPC）。由 scripts/build_kline.py 產生，不要手改。每題 k＝[開,高,低,收]，前 n 根是答題時看得到的（最後一根是題目那天），之後是揭曉時播放的一個月走勢；chg＝一個月後收盤相對那天收盤的漲跌（小數）。", "items": {}}
for ds in DATES:
    d = date.fromisoformat(ds)
    df = yf.download("^GSPC", start=str(d - timedelta(days=90)), end=str(next_month(d) + timedelta(days=7)), interval="1d", progress=False, auto_adjust=False)
    df.columns = [c[0] if isinstance(c, tuple) else c for c in df.columns]
    rows = [(i.date(), r) for i, r in df.iterrows()]
    idx = next(i for i, (t, _) in enumerate(rows) if t >= d)
    if rows[idx][0] != d:
        raise SystemExit(f"{ds} 不是交易日（最近的是 {rows[idx][0]}）")
    end = next(i for i, (t, _) in enumerate(rows) if t >= next_month(d))
    pick = rows[idx - BEFORE + 1: end + 1]
    k = [[round(float(r[c]), 1) for c in ("Open", "High", "Low", "Close")] for _, r in pick]
    c0, c1 = float(rows[idx][1]["Close"]), float(rows[end][1]["Close"])
    out["items"][ds] = {"n": BEFORE, "end": str(rows[end][0]), "chg": round(c1 / c0 - 1, 4), "k": k}
    print(f"{ds} 收 {c0:.1f} → {rows[end][0]} 收 {c1:.1f}：{(c1 / c0 - 1) * 100:+.1f}%")
    time.sleep(0.5)  # 節流

OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"→ {OUT.relative_to(Path.cwd()) if OUT.is_relative_to(Path.cwd()) else OUT}")

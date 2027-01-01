"""建立網頁用的歷史資料：SEC EDGAR 季度財報（TTM）+ yfinance 週股價 → data/history/<TICKER>.json

- 財報：data.sec.gov companyfacts（XBRL）。每個季末 E 的 TTM = YTD(E) + 上一個年度 − 去年同期 YTD
  （10-Q 只有年初至今累計值，此法對損益表與現金流量表通用）
- point-in-time：每期記錄 filed（申報日），網頁只在申報日之後才使用該期數字，避免偷看未來
- 股票分割：EDGAR 是申報當時的股數，依 yfinance 分割紀錄，把申報日之後發生的分割調整回來
- 同業：PEERS 內的公司用同樣流程建檔，精簡後嵌入主檔的 "peers"（網頁算同業倍數中位數用）
- 資產負債表（現金、負債、資產）是時點數，不做 TTM，直接取該季末的值
- 用法: .venv/bin/python scripts/build_history.py TSLA KO NET
"""
import json
import sys
import time
import urllib.request
from datetime import date, timedelta
from pathlib import Path

import yfinance as yf

OUT = Path(__file__).resolve().parent.parent / "data" / "history"
UA = {"User-Agent": "stock-valuation-research research-script"}
# 追蹤清單在 config/watchlist.json（股票、分組、同業、CIK、個別公司的負債/現金 tag）
# www.sec.gov 的 ticker 對照表會擋腳本，CIK 需人工查 EDGAR 填入設定檔
WATCH = json.loads((Path(__file__).resolve().parent.parent / "config" / "watchlist.json").read_text())
CIK = {**WATCH["peer_cik"], **{s["ticker"]: s["cik"] for s in WATCH["stocks"]}}
PEERS = {s["ticker"]: s.get("peers", []) for s in WATCH["stocks"]}
TAGS = {
    "revenue": ["Revenues", "RevenuesNetOfInterestExpense",  # 後者是金融業（如 AXP）的總營收；只有部分營收的合約營收 tag 排後面
                "RevenueFromContractWithCustomerExcludingAssessedTax",
                "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueNet"],
    "net_income": ["NetIncomeLoss", "NetIncomeLossAvailableToCommonStockholdersBasic", "ProfitLoss"],
    "ocf": ["NetCashProvidedByUsedInOperatingActivities"],
    "capex": ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets"],
    "dps": ["CommonStockDividendsPerShareCashPaid", "CommonStockDividendsPerShareDeclared"],
    "shares": ["WeightedAverageNumberOfDilutedSharesOutstanding"],
    "gross_profit": ["GrossProfit"],
    "op_income": ["OperatingIncomeLoss"],
    "sbc": ["ShareBasedCompensation", "AllocatedShareBasedCompensationExpense"],
}
# 時點數：同一組內的 tag 互斥、相加（例：現金 + 各種短期投資）
CASH_TAGS = ["CashAndCashEquivalentsAtCarryingValue", "ShortTermInvestments", "MarketableSecuritiesCurrent",
             "AvailableForSaleSecuritiesDebtSecuritiesCurrent", "OtherShortTermInvestments"]
# 個別公司額外的現金類 tag、負債 tag：寫在設定檔（例：NVDA FY2026 起短期有價證券改報 DebtSecuritiesCurrent；
# 負債 tag 各公司寫法不同、不含營業租賃，已與 yfinance Total Debt 對過量級）
CASH_EXTRA = {s["ticker"]: s["cash_extra"] for s in WATCH["stocks"] if s.get("cash_extra")}
DEBT_TAGS = {s["ticker"]: s["debt_tags"] for s in WATCH["stocks"] if s.get("debt_tags")}
# 剛上市還沒有年報的公司（watchlist ttm_annualize）：近四季改用年初至今年化暫估，該季標 est
ANNUALIZE = {s["ticker"] for s in WATCH["stocks"] if s.get("ttm_annualize")}
# 多類股公司早年只按類別揭露股數（companyfacts 沒有總數）：watchlist shares_from_eps 時，缺股數的期間用淨利 ÷ 稀釋 EPS 推算
SHARES_FROM_EPS = {s["ticker"] for s in WATCH["stocks"] if s.get("shares_from_eps")}
# equity 只用單一 tag：與「含少數股權」的 tag 相加會重複計算
INSTANT = {"assets": ["Assets"], "assets_current": ["AssetsCurrent"], "liab_current": ["LiabilitiesCurrent"],
           "equity": ["StockholdersEquity"]}
D = date.fromisoformat


def facts(cik):
    url = f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.load(r)["facts"]["us-gaap"]


def collect(g, tags):
    """合併多個候選 tag；同一 (start,end) 取最新申報的值（含追溯調整），先出現的 tag 優先。"""
    best, first = {}, {}
    for pri, tag in enumerate(tags):
        if tag not in g:
            continue
        for x in next(iter(g[tag]["units"].values())):
            if "start" not in x or x.get("form") not in ("10-Q", "10-K", "10-Q/A", "10-K/A"):
                continue
            k = (x["start"], x["end"])
            first[k] = min(first.get(k, x["filed"]), x["filed"])
            cand = (pri, -int(x["filed"].replace("-", "")), x)
            if k not in best or cand[:2] < best[k][:2]:
                best[k] = cand
    # filed = 首次申報日（市場最早得知的時間）；val_filed = 所採用數值的申報日（判斷分割調整用）
    return [{"start": D(v[2]["start"]), "end": D(v[2]["end"]), "val": v[2]["val"],
             "filed": D(first[k]), "val_filed": D(v[2]["filed"])} for k, v in best.items()]


def instants(g, tags):
    """時點數：{季末: (各 tag 相加值, 首次申報日)}；同一 tag 同一日期取最新申報值。"""
    per_tag = {}
    for tag in tags:
        if tag not in g:
            continue
        best, first = {}, {}
        for x in next(iter(g[tag]["units"].values())):
            if "start" in x or x.get("form") not in ("10-Q", "10-K", "10-Q/A", "10-K/A"):
                continue
            e = D(x["end"])
            first[e] = min(first.get(e, x["filed"]), x["filed"])
            if e not in best or x["filed"] > best[e]["filed"]:
                best[e] = x
        per_tag[tag] = {e: (x["val"], D(first[e])) for e, x in best.items()}
    out = {}
    for vals in per_tag.values():
        for e, (v, f) in vals.items():
            ov, of = out.get(e, (0, f))
            out[e] = (ov + v, min(of, f))
    return out


def days(f):
    return (f["end"] - f["start"]).days


def ttm_series(fs, annualize=False):
    """回傳 {季末: (TTM 值, 申報日)}；annualize 時找不到上一個年報的季改用年初至今年化，回傳 (值, 申報日, True)。"""
    annual = [f for f in fs if 350 <= days(f) <= 380]
    ytd_by_end = {}
    for f in fs:  # 每個 end 取最長但 < 1 年的期間 = 年初至今
        if 80 <= days(f) < 350 and days(f) > days(ytd_by_end.get(f["end"], {"start": f["end"], "end": f["end"]})):
            ytd_by_end[f["end"]] = f
    out = {a["end"]: (a["val"], a["filed"]) for a in annual}
    for e, y in ytd_by_end.items():
        if e in out:
            continue
        prev_fy = [a for a in annual if abs((y["start"] - a["end"]).days) <= 10]
        prior = [f for f in ytd_by_end.values()
                 if abs((e - f["end"]).days - 365) <= 10 and abs(days(f) - days(y)) <= 15]
        if prev_fy and prior:
            out[e] = (y["val"] + prev_fy[0]["val"] - prior[0]["val"], max(y["filed"], prev_fy[0]["filed"]))
        elif annualize and not prev_fy:  # 暫估：Q2 ×2、Q3 ×4/3（季節性與一次性費用會讓數字偏差）
            out[e] = (y["val"] * 365 / days(y), y["filed"], True)
    return out


def latest_shares(fs):
    """每個季末的稀釋加權股數（取以該日結束、最短期間的值 = 當季）。"""
    out = {}
    for f in sorted(fs, key=days, reverse=True):
        if days(f) >= 80:
            out[f["end"]] = (f["val"] * f["adj"], f["filed"])
    return out


def fix_share_units(fs, tk):
    """有些財報把股數的單位填錯（以千股或百萬股為單位，卻當成股數申報；例：AXP 2018Q1 寫 861、NVDA 2009～2010 年少三個零）。
    和整段中位數差到約一千倍、一百萬倍時才補正，其他差異一律不動。"""
    vs = sorted(f["val"] * f["adj"] for f in fs if f["val"] > 0)
    if not vs:
        return
    mid = vs[len(vs) // 2]
    for f in fs:
        x = f["val"] * f["adj"]
        for k in (1e3, 1e6):
            if x > 0 and 0.2 < x * k / mid < 5:
                print(f"  ⚠ {tk} {f['start']}～{f['end']} 股數單位有誤，{f['val']:,.0f} × {k:,.0f}")
                f["val"] *= k
                break


def split_factor(splits, filed):
    """申報日之後發生的分割累積倍數（EDGAR 數字需乘上它才與今日股價可比）。"""
    f = 1.0
    for d, ratio in splits.items():
        if d.date() > filed:
            f *= ratio
    return f


def build(tk, rf=None, peer=False):
    g = facts(CIK[tk])
    t = yf.Ticker(tk)
    splits = t.splits
    series = {k: collect(g, v) for k, v in TAGS.items()}
    if tk in SHARES_FROM_EPS:
        have = {(f["start"], f["end"]) for f in series["shares"]}
        ni = {(f["start"], f["end"]): f for f in series["net_income"]}
        for f in collect(g, ["EarningsPerShareDiluted"]):
            k = (f["start"], f["end"])
            if k not in have and k in ni and f["val"]:
                series["shares"].append({"start": f["start"], "end": f["end"], "val": ni[k]["val"] / f["val"],
                                         "filed": max(f["filed"], ni[k]["filed"]), "val_filed": f["val_filed"]})
    # 分割調整在單筆 fact 上做（依各自數值的申報日），TTM 加減之前就已可比
    for k, mult in (("shares", 1), ("dps", -1)):
        for f in series[k]:
            f["adj"] = split_factor(splits, f["val_filed"]) ** mult
            if k == "dps":
                f["val"] *= f["adj"]
    fix_share_units(series["shares"], tk)
    ttm = {k: ttm_series(series[k], tk in ANNUALIZE and not peer) for k in ("revenue", "net_income", "ocf", "capex", "dps",
                                                "gross_profit", "op_income", "sbc")}
    inst = {k: instants(g, v) for k, v in INSTANT.items()}
    inst["cash"] = instants(g, CASH_TAGS + CASH_EXTRA.get(tk, []))
    if tk in DEBT_TAGS:
        inst["debt"] = instants(g, DEBT_TAGS[tk])
    shares = latest_shares(series["shares"])

    quarters = []
    for e in sorted(set(ttm["revenue"]) & set(ttm["net_income"]) & set(shares)):
        sh, sh_filed = shares[e]
        filed = max(ttm["revenue"][e][1], ttm["net_income"][e][1], sh_filed)
        # 早期少數期間的 tag 只出現在後來財報的比較欄；實際公布不會晚於季末 90 天
        filed = min(filed, e + timedelta(days=90))
        row = {"end": str(e), "filed": str(filed), "shares": sh,
               "revenue": ttm["revenue"][e][0], "net_income": ttm["net_income"][e][0],
               "eps": ttm["net_income"][e][0] / sh, "sps": ttm["revenue"][e][0] / sh}
        if len(ttm["revenue"][e]) > 2 or len(ttm["net_income"][e]) > 2:
            row["est"] = True  # 年化暫估的季
        if e in ttm["ocf"] and e in ttm["capex"]:
            row["fcf"] = ttm["ocf"][e][0] - ttm["capex"][e][0]
            row["fcfps"] = row["fcf"] / sh
        if e in ttm["dps"]:
            row["dps"] = ttm["dps"][e][0]
        for k in ("gross_profit", "op_income", "sbc", "ocf"):
            if e in ttm[k]:
                row[k] = ttm[k][e][0]
        for k, ser in inst.items():  # 時點數只取剛好在季末的值；缺值就留空，不拿別季硬補
            if e in ser:
                row[k] = ser[e][0]
        if "cash" in row and "debt" in row:
            row["net_cash"] = row["cash"] - row["debt"]
        quarters.append(row)

    hist = t.history(period="max", interval="1wk", auto_adjust=False).dropna(subset=["Close"])
    start = D(quarters[0]["filed"]) - timedelta(days=30) if quarters else None
    # 主股多存週高/週低（高低價法用）；同業只需收盤
    prices = [[str(i.date()), round(float(r.Close), 4)] + ([] if peer else [round(float(r.High), 4), round(float(r.Low), 4)])
              for i, r in hist.iterrows() if start is None or i.date() >= start]
    info = t.info
    name = info.get("shortName", tk)
    if not quarters:  # 抓不到可用財報（tag 不同）：同業直接略過，主股明確報錯
        if peer:
            print(f"  ⚠ 同業 {tk} 沒有可用的季度財報，略過")
            return None
        raise ValueError(f"{tk} 沒有可用的季度財報（營收／淨利／稀釋股數 tag 對不到）")
    print(f"{'  同業 ' if peer else ''}{tk}: {len(quarters)} 季 ({quarters[0]['end']}~{quarters[-1]['end']}), {len(prices)} 週股價")
    if peer:  # 同業只留算倍數與比較表需要的欄位
        keep = ("end", "filed", "eps", "sps", "revenue", "net_income", "fcf", "gross_profit", "op_income", "shares")
        return {"ticker": tk, "name": name, "prices": prices,
                "quarters": [{k: q[k] for k in keep if k in q} for q in quarters]}
    # 週線最後一根（本週）的收盤＝最近一個交易日收盤；另抓日線記下是哪一天（美東交易日），網頁標示「X/X 收盤」
    d1 = t.history(period="5d", interval="1d", auto_adjust=False).dropna(subset=["Close"])
    price_date = str(d1.index[-1].date()) if len(d1) else None
    if len(d1) and prices and abs(float(d1.Close.iloc[-1]) - prices[-1][1]) > 0.01:
        print(f"  ⚠ {tk} 日線收盤 {float(d1.Close.iloc[-1]):.2f} 與週線最後收盤 {prices[-1][1]:.2f} 不同")
    peers = []
    for p in PEERS.get(tk, []):
        time.sleep(0.3)
        pd = build(p, peer=True)
        if pd:
            peers.append(pd)
    # beta 與無風險利率供網頁自動推折現率（CAPM）；兩者都是建檔當下的值，非逐期
    doc = {"ticker": tk, "name": name, "built": str(date.today()), "price_date": price_date,
           "beta": info.get("beta"), "rf": rf, "quarters": quarters, "prices": prices, "peers": peers}
    OUT.mkdir(parents=True, exist_ok=True)
    # 先寫暫存檔再改名（原子替換），排程更新時網頁不會讀到寫一半的檔案
    tmp = OUT / f".{tk}.json.tmp"
    tmp.write_text(json.dumps(doc, ensure_ascii=False))
    tmp.replace(OUT / f"{tk}.json")


if __name__ == "__main__":
    rf = float(yf.Ticker("^TNX").history(period="1mo")["Close"].dropna().iloc[-1]) / 100  # 美國 10 年期公債殖利率
    print(f"無風險利率 rf = {rf:.2%}")
    for tk in sys.argv[1:] or list(PEERS):
        build(tk, rf)
        time.sleep(0.5)

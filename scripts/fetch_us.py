"""抓美股估值所需資料（yfinance），輸出 data/<TICKER>.json 與終端摘要。

用法: .venv/bin/python scripts/fetch_us.py TSLA KO NET
"""
import json
import sys
from datetime import date
from pathlib import Path

import pandas as pd
import yfinance as yf

OUT = Path(__file__).resolve().parent.parent / "data"

INC = ["Total Revenue", "Gross Profit", "Operating Income", "Net Income",
       "Diluted EPS", "Diluted Average Shares", "EBITDA", "Interest Expense",
       "Pretax Income", "Research And Development"]
BS = ["Total Debt", "Cash And Cash Equivalents", "Cash Cash Equivalents And Short Term Investments",
      "Stockholders Equity", "Inventory", "Accounts Receivable", "Goodwill",
      "Other Intangible Assets", "Current Assets", "Current Liabilities", "Total Assets",
      "Ordinary Shares Number"]
CF = ["Operating Cash Flow", "Capital Expenditure", "Free Cash Flow",
      "Cash Dividends Paid", "Repurchase Of Capital Stock", "Stock Based Compensation"]
INFO = ["currentPrice", "marketCap", "enterpriseValue", "trailingPE", "forwardPE",
        "pegRatio", "trailingPegRatio", "priceToBook", "priceToSalesTrailing12Months",
        "enterpriseToEbitda", "enterpriseToRevenue", "dividendRate", "dividendYield",
        "payoutRatio", "beta", "returnOnEquity", "returnOnAssets", "grossMargins",
        "operatingMargins", "profitMargins", "revenueGrowth", "earningsGrowth",
        "trailingEps", "forwardEps", "bookValue", "targetMeanPrice", "targetLowPrice",
        "targetHighPrice", "numberOfAnalystOpinions", "recommendationKey",
        "fiftyTwoWeekLow", "fiftyTwoWeekHigh", "sharesOutstanding", "sector", "industry"]


def rows(df: pd.DataFrame, keys):
    out = {}
    if df is None or df.empty:
        return out
    for k in keys:
        if k in df.index:
            out[k] = {str(c.date()): (None if pd.isna(v) else float(v)) for c, v in df.loc[k].items()}
    return out


def pe_history(t: yf.Ticker, annual_eps: dict):
    """用年度 diluted EPS 對應各年股價，算每年年末 P/E 及 5 年股價區間。"""
    hist = t.history(period="6y", interval="1mo")["Close"]
    res = {}
    for d, eps in annual_eps.items():
        if not eps:
            continue
        ts = pd.Timestamp(d).tz_localize(hist.index.tz)
        px = hist[hist.index <= ts]
        if len(px):
            res[d] = {"price": float(px.iloc[-1]), "eps": eps, "pe": float(px.iloc[-1]) / eps}
    return res, {"5y_low": float(hist.tail(60).min()), "5y_high": float(hist.tail(60).max())}


def main(tickers):
    OUT.mkdir(exist_ok=True)
    for tk in tickers:
        t = yf.Ticker(tk)
        info = t.info
        d = {
            "ticker": tk, "fetched": str(date.today()),
            "info": {k: info.get(k) for k in INFO},
            "income_annual": rows(t.income_stmt, INC),
            "income_quarterly": rows(t.quarterly_income_stmt, INC),
            "balance_annual": rows(t.balance_sheet, BS),
            "balance_quarterly": rows(t.quarterly_balance_sheet, BS),
            "cashflow_annual": rows(t.cashflow, CF),
            "cashflow_quarterly": rows(t.quarterly_cashflow, CF),
        }
        eps = d["income_annual"].get("Diluted EPS", {})
        d["pe_history"], d["price_range"] = pe_history(t, eps)
        try:
            d["eps_estimates"] = t.earnings_estimate.reset_index().to_dict("records")
            d["growth_estimates"] = t.growth_estimates.reset_index().to_dict("records")
        except Exception as e:  # 預估資料偶爾缺
            d["estimates_error"] = str(e)
        (OUT / f"{tk}.json").write_text(json.dumps(d, indent=1, ensure_ascii=False, default=str))
        print(f"== {tk} saved")


if __name__ == "__main__":
    main(sys.argv[1:] or ["TSLA", "KO", "NET"])

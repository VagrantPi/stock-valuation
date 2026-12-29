"""建立行事曆資料：總經事件 + 個股事件，附每次結果與市場反應 → data/events.json

資料來源（誠實 UA，不帶個人資訊）：
- 聯準會：fomccalendars.htm（2021 起與未來排程）、fomchistorical{年}.htm（更早）、openmarket.htm（升降息紀錄）
- BEA：ICS 行事曆（GDP、個人所得與支出 PCE 的公布日，約涵蓋前一年～明年）
- BLS API v2（免金鑰）：CPI 與非農就業的數值；公布日程網頁會擋程式，
  CPI 日期改讀手動檔 data/macro_dates.json，非農依 BLS 規則推算（參考月 12 日所在週的週五 + 3 週）
- yfinance：財報日（EPS 預估/實際/驚喜）、股利（除息日）、拆分、日線股價、^GSPC、^TNX

市場反應定義：
- 總經：S&P 500 當日收盤對前一日收盤（FOMC 下午 2 點、CPI/非農/GDP/PCE 盤前 8:30 公布，都在當日交易時段反映）
  與 10 年期公債殖利率變動（bp）
- 財報：盤後公布 → 下一個交易日；盤前公布 → 當日
- 除息：當日漲跌（未還原股利的收盤價），對照「理論跌幅 = −股利 ÷ 前收」
用法: .venv/bin/python scripts/build_events.py
"""
import html
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path

import pandas as pd
import yfinance as yf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_history import PEERS, UA  # noqa: E402  主股清單與 UA 與估值資料一致

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "events.json"
MANUAL = ROOT / "data" / "macro_dates.json"
START = date(2016, 1, 1)
FED = "https://www.federalreserve.gov/monetarypolicy/"
MONTHS = {m: i for i, m in enumerate(["January", "February", "March", "April", "May", "June", "July", "August",
                                      "September", "October", "November", "December"], 1)}
MON3 = {m[:3]: i for m, i in MONTHS.items()}
# 每種事件的白話說明：是什麼 / 為何影響股價 / 怎麼看
EXPLAIN = {
    "fomc": {"name": "聯準會利率決議（FOMC）",
             "what": "美國央行（聯準會）一年開 8 次會，決定基準利率要升、降或不變。台灣時間通常是凌晨 2～3 點公布，半小時後主席開記者會。標「＊」的場次會同時公布經濟預測與「點陣圖」（官員對未來利率的看法）。",
             "why": "利率是所有資產的「地心引力」：升息讓借錢變貴、未來獲利折現後變少，股價（尤其高成長股）通常承壓；降息相反。但市場早已用期貨押注結果，真正讓股價跳的是「跟預期不同」，以及記者會對未來的暗示。",
             "how": "看三件事：決議是否符合預期、點陣圖暗示明年升降幾次、主席記者會語氣偏鷹（緊）或偏鴿（鬆）。"},
    "minutes": {"name": "FOMC 會議紀要",
                "what": "利率會議結束約 3 週後公布的詳細會議紀錄，顯示官員們內部討論與分歧。",
                "why": "決議本身已知，紀要只透露「下一步可能怎麼走」，影響通常比決議小。",
                "how": "注意有多少官員傾向再升／降息，與市場預期的差距。"},
    "cpi": {"name": "消費者物價指數（CPI）",
            "what": "勞工統計局每月公布上個月的物價漲幅，也就是通膨數字。美東早上 8:30（台灣晚上 8:30／9:30）公布。",
            "why": "通膨高 → 聯準會傾向升息或不降息 → 對股市不利；通膨降溫則相反。CPI 是近年單日影響股市最大的數據之一。",
            "how": "看年增率與「核心 CPI」（扣除食物能源）是否高於市場預期，而不只是數字高低。"},
    "nfp": {"name": "非農就業報告",
            "what": "勞工統計局每月第一個週五左右公布上個月新增多少工作（不含農業）與失業率。美東早上 8:30 公布。",
            "why": "就業太強 → 經濟過熱、聯準會不急著降息；太弱 → 擔心衰退。市場要的是「剛剛好」，所以同一個方向在不同時期可能讓股市漲也可能跌。",
            "how": "看新增就業人數與預期的差距、失業率、薪資成長，以及前幾個月的修正。"},
    "gdp": {"name": "GDP 經濟成長率",
            "what": "經濟分析局（BEA）公布美國經濟規模的成長速度，每季有初值、修正值、確定值三次。",
            "why": "反映整體經濟與企業獲利的大環境，但多數資訊市場已從其他數據猜到，初值的影響較大。",
            "how": "看年化成長率是否高於預期、消費與企業投資是否走弱。"},
    "pce": {"name": "個人所得與支出（PCE 物價）",
            "what": "BEA 每月公布的個人所得、消費支出，以及聯準會最重視的通膨指標「PCE 物價指數」。",
            "why": "聯準會的 2% 通膨目標看的是 PCE 物價指數，官員也很重視扣掉食物能源的「核心 PCE」，所以它直接影響利率預期；但 CPI 先公布，PCE 常被提前猜到。",
            "how": "看核心 PCE 年增率是否朝 2% 靠近。"},
    "earnings": {"name": "財報公布＋電話會議",
                 "what": "公司公布上一季成績單（營收、獲利），並在一兩小時內與分析師開電話會議，說明細節與「下一季財測」。美國公司多在收盤後或開盤前公布。",
                 "why": "財報日常常是單一股票一年裡波動最大的幾天。股價反應的是「實際 vs 分析師預期」與「財測 vs 預期」，所以獲利超預期也可能下跌（預期被拉得更高，或財測不如人意）。",
                 "how": "看 EPS 驚喜%、營收是否超預期、下季財測，以及電話會議中管理層的語氣。"},
    "exdiv": {"name": "除息日",
              "what": "在這天（含）之後才買的人，拿不到這次股利。股利會在之後的「發放日」入帳。",
              "why": "股利是從公司現金拿出來發的，所以除息日開盤時股價理論上會少掉股利的金額。你的總資產不變，只是從股價換成現金。",
              "how": "想領股利要在除息日前一個交易日收盤前持有。除息當天的下跌是機械性的，不代表利空。"},
    "split": {"name": "股票拆分",
              "what": "把 1 股切成好幾股，例如 1 拆 10：一股 $1,200 變成十股各 $120。",
              "why": "公司價值、你的持股總值都不變，只是單價變低、小額投資人比較好買。宣布時常有一波買氣，但長期沒有實質影響。",
              "how": "看到「股價暴跌 90%」先確認是不是拆分；本站所有歷史股價都已按拆分調整。"},
}


def get(url, timeout=30):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def ds(d):
    return d.isoformat()


# ── 聯準會 ──────────────────────────────────────────────────
def fomc_meetings():
    """回傳 [{date(最後一天), sep, unscheduled, minutes(公布日或 None)}]。"""
    out = []
    # 2021 起（與未來排程）：fomccalendars.htm，以年份 panel 分段
    page = get(FED + "fomccalendars.htm")
    for m in re.finditer(r"<h4><a id=\"\d+\">(\d{4}) FOMC Meetings</a></h4>(.*?)(?=<h4><a id=|\Z)", page, re.S):
        yr, body = int(m.group(1)), m.group(2)
        for row in re.finditer(r"fomc-meeting__month[^>]*><strong>([^<]+)</strong>.*?fomc-meeting__date[^>]*>([^<]+)<(.*?)(?=fomc-meeting__month|\Z)", body, re.S):
            mon_txt, d_txt, rest = row.group(1).strip(), row.group(2).strip(), row.group(3)
            if "notation vote" in d_txt or "cancel" in d_txt:
                continue
            mons = [MON3[x[:3]] for x in re.findall(r"[A-Z][a-z]+", mon_txt) if x[:3] in MON3] or [None]  # 例："Apr/May"
            days = [int(x) for x in re.findall(r"\d+", d_txt)]
            if not days or mons[0] is None:
                continue
            mon = mons[-1]
            if len(days) == 2 and days[1] < days[0] and len(mons) == 1:  # 例：April 30-1 → 5/1
                mon = mons[0] % 12 + 1
            end = date(yr, mon, days[-1])
            rel = re.search(r"\(Released ([A-Z][a-z]+ \d+, \d{4})\)", rest)
            out.append({"date": end, "sep": "*" in d_txt, "unscheduled": "unscheduled" in d_txt,
                        "minutes": datetime.strptime(rel.group(1), "%B %d, %Y").date() if rel else None})
    # 更早年份：fomchistorical{年}.htm
    have = {x["date"].year for x in out}
    for yr in range(START.year, min(have) if have else date.today().year):
        page = get(FED + f"fomchistorical{yr}.htm")
        for h in re.findall(r"<h5[^>]*>([^<]+)</h5>", page):
            mm = re.match(r"([A-Z][a-z]+)(?:/([A-Z][a-z]+))? (\d+)(?:-(\d+))?( \(unscheduled\))? Meeting", h)
            if not mm:  # 略過 notation vote、cancelled
                continue
            m1, m2, d1, d2 = mm.group(1), mm.group(2), int(mm.group(3)), mm.group(4)
            mon = MONTHS.get(m2 or m1)
            if mon is None:
                continue
            end = date(yr, mon, int(d2) if d2 else d1)
            out.append({"date": end, "sep": None, "unscheduled": bool(mm.group(5)), "minutes": None})
    return sorted(out, key=lambda x: x["date"])


def fed_changes():
    """openmarket.htm：[(生效日, 變動 bp, 區間字串)]，由舊到新。"""
    page = get(FED + "openmarket.htm")
    out = []
    for yr_m in re.finditer(r'id="(\d{4})"[^>]*>(.*?)(?=id="\d{4}"|Historical Archive|\Z)', page, re.S):
        yr = int(yr_m.group(1))
        txt = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", yr_m.group(2))))
        for r in re.finditer(r"([A-Z][a-z]+) (\d+)\s*\*?\s+(\d+)\s+(\d+)\s+([\d.]+\s*-\s*[\d.]+)", txt):
            if r.group(1) not in MONTHS:
                continue
            bp = int(r.group(3)) - int(r.group(4))
            out.append((date(yr, MONTHS[r.group(1)], int(r.group(2))), bp, r.group(5).replace(" ", "")))
    return sorted(out)


# ── BEA / BLS ──────────────────────────────────────────────
def bea_events():
    ics = get("https://www.bea.gov/news/schedule/ics/online-calendar-subscription.ics")
    out = []
    for ev in ics.split("BEGIN:VEVENT")[1:]:
        dt = re.search(r"DTSTART[^:]*:(\d{8})", ev)
        sm = re.search(r"SUMMARY:(.*?)\r?\n(?! )", ev, re.S)
        if not (dt and sm):
            continue
        title = sm.group(1).replace("\\,", ",").replace("\r\n ", "").replace("\n ", "").strip()
        # 2025 前後標題寫法不同：「Gross Domestic Product, 3rd Quarter…」／「GDP (Advance Estimate), …」；略過州、郡等地區 GDP
        is_gdp = title.startswith("Gross Domestic Product,") or re.match(r"GDP \((Advance|Second|Third|Initial|Updated)", title)
        kind = "gdp" if is_gdp else "pce" if title.startswith("Personal Income and Outlays") else None
        if kind:
            out.append({"type": kind, "date": datetime.strptime(dt.group(1), "%Y%m%d").date(), "title_en": title})
    return out


EST_ZH = {"Advance": "初值", "Initial": "初值", "Second": "第二次估計", "Updated": "修正值", "Third": "確定值"}
MON_ZH = {m: i for m, i in MONTHS.items()}


def bea_title_zh(kind, t):
    """把 BEA 英文標題轉成中文短標題；認不得就回原文。"""
    if kind == "pce":
        ms = re.findall(r"(January|February|March|April|May|June|July|August|September|October|November|December)", t)
        return "、".join(f"{MON_ZH[m]} 月" for m in ms) + " 個人所得與支出（含 PCE 物價）" if ms else t
    q = re.search(r"(\d)(?:st|nd|rd|th) Quarter", t)
    y = re.search(r"(20\d\d)", t)
    e = next((zh for en, zh in EST_ZH.items() if en in t), "")
    return f"{y.group(1)} 第 {q.group(1)} 季 GDP {e}".strip() if q and y else t


def nfp_date(ref_year, ref_month):
    """BLS 慣例：參考月 12 日所在那週（週日～週六）的週五，再加 3 週。"""
    d12 = date(ref_year, ref_month, 12)
    wd = d12.weekday()  # 週一=0 … 週日=6；週日是新一週的第一天
    fri = d12 + timedelta(days=5 if wd == 6 else 4 - wd)
    d = fri + timedelta(weeks=3)
    if (d.month, d.day) == (1, 1):  # 元旦 → 延到下週五（例：2020 年 12 月報告於 2021-01-08 公布）
        d += timedelta(weeks=1)
    elif (d.month, d.day) in ((7, 3), (7, 4)):  # 國慶日（或補假）→ 提前到週四（例：2020-07-02）
        d -= timedelta(days=1)
    return d


def bls_values():
    """{(series, 'YYYY-MM'): value}；一次請求取 CPI（未季調，算年增）與非農就業（季調，千人）。"""
    end = date.today().year
    body = json.dumps({"seriesid": ["CUUR0000SA0", "CES0000000001"], "startyear": str(end - 9), "endyear": str(end)}).encode()
    req = urllib.request.Request("https://api.bls.gov/publicAPI/v2/timeseries/data/", data=body,
                                 headers={**UA, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        js = json.load(r)
    if js.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(js.get("message"))
    out = {}
    for s in js["Results"]["series"]:
        for p in s["data"]:
            if p["period"].startswith("M") and p["period"] != "M13" and p["value"] not in ("-", ""):
                out[(s["seriesID"], f'{p["year"]}-{p["period"][1:]}')] = float(p["value"])
    return out


def prev_month(d):
    return (d.year - 1, 12) if d.month == 1 else (d.year, d.month - 1)


# ── 價格與反應 ─────────────────────────────────────────────
def daily(sym):
    h = yf.Ticker(sym).history(start=ds(START - timedelta(days=10)), auto_adjust=False)
    s = h["Close"].dropna()
    s.index = [i.date() for i in s.index]
    return s


def react(series, d, nxt=False):
    """d 當日（或 d 之後第一個交易日）收盤對前一交易日收盤；nxt=True 用 d 之後的下一個交易日。回傳 (日期, 變動)。"""
    idx = series.index
    pos = next((i for i, x in enumerate(idx) if (x > d if nxt else x >= d)), None)
    if pos is None or pos == 0:
        return None, None
    return idx[pos], series.iloc[pos] / series.iloc[pos - 1] - 1


def tnx_bp(tnx, d):
    pos = next((i for i, x in enumerate(tnx.index) if x >= d), None)
    if pos is None or pos == 0 or tnx.index[pos] != d:
        return None
    return round((tnx.iloc[pos] - tnx.iloc[pos - 1]) * 100, 1)  # ^TNX 報價單位為 %


def normal_abs(series, since=START):
    r = series[series.index >= since].pct_change().dropna()
    return float(r.abs().mean())


# ── 主程式 ─────────────────────────────────────────────────
def build():
    today = date.today()
    warnings, events = [], []
    spx, tnx = daily("^GSPC"), daily("^TNX")

    def macro_react(ev):
        d = date.fromisoformat(ev["date"])
        if d <= today:
            rd, r = react(spx, d)  # 非交易日（例：2020-03-15 週日緊急降息）→ 下一個交易日
            if r is None or rd > today:
                return
            ev["spx"] = round(r, 5)
            ev["tnx_bp"] = tnx_bp(tnx, rd)
            if rd != d:
                ev["react_date"] = ds(rd)

    # FOMC
    try:
        meets = [m for m in fomc_meetings() if m["date"] >= START]
        chg = fed_changes()
        for m in meets:
            d = m["date"]
            hit = next(((e, bp, lv) for e, bp, lv in chg if 0 <= (e - d).days <= 3), None)
            level = next((lv for e, bp, lv in reversed(chg) if e <= d + timedelta(days=3)), None)
            if m["unscheduled"] and hit:  # 臨時會議的宣布日 = 生效日前一天（例：3/2 開會、3/3 宣布、3/4 生效）
                d = hit[0] - timedelta(days=1)
            ev = {"type": "fomc", "date": ds(d), "sep": m["sep"], "unscheduled": m["unscheduled"], "scope": "macro"}
            if d <= today:
                bp = hit[1] if hit else 0
                ev["bp"] = bp
                ev["level"] = hit[2] if hit else level
                ev["result"] = (f"{'升息' if bp > 0 else '降息'} {abs(bp)}bp → {ev['level']}%" if bp else f"維持不變（{level}%）")
                macro_react(ev)
            events.append(ev)
            if m["minutes"]:
                ev2 = {"type": "minutes", "date": ds(m["minutes"]), "scope": "macro", "result": f"{d.month}/{d.day} 會議的紀要"}
                macro_react(ev2)
                events.append(ev2)
    except Exception as e:
        warnings.append(f"FOMC 抓取失敗：{e}")

    # BEA（GDP、PCE）
    try:
        for ev in bea_events():
            d = ev.pop("date")
            if d < START:
                continue
            t = ev.pop("title_en")
            ev.update({"date": ds(d), "scope": "macro", "label": bea_title_zh(ev["type"], t), "title_en": t})
            if d <= today:
                ev["result"] = ev["label"] + " 已公布"
            macro_react(ev)
            events.append(ev)
    except Exception as e:
        warnings.append(f"BEA 抓取失敗：{e}")

    # CPI（手動日期）、非農（規則推算）
    try:
        bls = bls_values()
    except Exception as e:
        bls = {}
        warnings.append(f"BLS 數值抓取失敗：{e}")
    manual = json.loads(MANUAL.read_text()) if MANUAL.exists() else {}
    for d_s in manual.get("cpi", []):
        d = date.fromisoformat(d_s)
        y, mth = prev_month(d)
        ev = {"type": "cpi", "date": d_s, "scope": "macro", "ref": f"{y}-{mth:02d}"}
        cur, old = bls.get(("CUUR0000SA0", f"{y}-{mth:02d}")), bls.get(("CUUR0000SA0", f"{y - 1}-{mth:02d}"))
        py, pm = prev_month(date(y, mth, 1))
        last = bls.get(("CUUR0000SA0", f"{py}-{pm:02d}"))
        if d <= today and cur and old:
            ev["result"] = f"{mth} 月 CPI 年增 {cur / old - 1:.1%}"
        elif d <= today and cur and last:  # 例：2025-10 因政府關門未公布 → 2026-10 算不出年增，改報月增
            ev["result"] = f"{mth} 月 CPI 月增 {cur / last - 1:+.1%}（未季調；去年同月 BLS 未公布，無法算年增）"
        macro_react(ev)
        events.append(ev)
    if not manual.get("cpi"):
        warnings.append("CPI 公布日尚未填入 data/macro_dates.json（BLS 日程網頁會擋程式，需手動補）")
    y, mth = START.year, 1
    while date(y, mth, 1) <= today + timedelta(days=400):
        d = nfp_date(y, mth)
        if START <= d:
            ev = {"type": "nfp", "date": ds(d), "scope": "macro", "ref": f"{y}-{mth:02d}", "estimated": True}
            cur = bls.get(("CES0000000001", f"{y}-{mth:02d}"))
            py, pm = prev_month(date(y, mth, 1))
            old = bls.get(("CES0000000001", f"{py}-{pm:02d}"))
            if d <= today and cur is not None and old is not None:
                ev["result"] = f"{mth} 月非農新增 {cur - old:+,.0f}K（最新修正值）"
            macro_react(ev)
            events.append(ev)
        y, mth = (y + 1, 1) if mth == 12 else (y, mth + 1)

    # 個股
    stats_normal = {"^GSPC": normal_abs(spx)}
    for tk in PEERS:
        try:
            t = yf.Ticker(tk)
            px = daily(tk)
            stats_normal[tk] = normal_abs(px)
            ed = t.get_earnings_dates(limit=44)
            for ts, row in ed.iterrows():
                d = ts.date()
                if d < START:
                    continue
                after = ts.hour >= 12  # 盤後公布 → 隔一交易日反應
                ev = {"type": "earnings", "date": ds(d), "scope": tk, "timing": "盤後" if after else "盤前"}
                est, act, sur = row.get("EPS Estimate"), row.get("Reported EPS"), row.get("Surprise(%)")
                if pd.notna(est):
                    ev["eps_est"] = round(float(est), 4)
                if d <= today and pd.notna(act):
                    ev["eps_act"] = round(float(act), 4)
                    if pd.notna(sur):
                        ev["surprise"] = round(float(sur) / 100, 4)
                    rd, r = react(px, d, nxt=after)
                    if r is not None:
                        ev["react_date"], ev["stock"] = ds(rd), round(r, 5)
                        _, s = react(spx, rd)
                        ev["spx"] = round(s, 5) if s is not None else None
                    ev["result"] = f"EPS {act:.2f}（預估 {est:.2f}，{'超出' if act >= est else '低於'} {abs(sur):.1f}%）" if pd.notna(est) and pd.notna(sur) else f"EPS {act:.2f}"
                events.append(ev)
            for ts, amt in t.dividends.items():
                d = ts.date()
                if d < START:
                    continue
                ev = {"type": "exdiv", "date": ds(d), "scope": tk, "dps": round(float(amt), 4)}
                pos = next((i for i, x in enumerate(px.index) if x >= d), None)
                if d <= today and pos and px.index[pos] == d:
                    prev = px.iloc[pos - 1]
                    ev["stock"] = round(px.iloc[pos] / prev - 1, 5)
                    ev["theory"] = round(-amt / prev, 5)
                    ev["result"] = f"每股股利 ${amt:.4g}（理論跌幅 {-amt / prev:.2%}，實際 {ev['stock']:+.2%}）"
                    _, s = react(spx, d)
                    ev["spx"] = round(s, 5) if s is not None else None
                events.append(ev)
            for ts, ratio in t.splits.items():
                d = ts.date()
                ev = {"type": "split", "date": ds(d), "scope": tk, "ratio": float(ratio),
                      "result": f"1 股拆成 {ratio:g} 股" if ratio >= 1 else f"{1 / ratio:g} 股合併為 1 股"}
                if d >= START:
                    _, r = react(px, d)
                    ev["stock"] = round(r, 5) if r is not None else None
                    events.append(ev)
            cal = t.calendar or {}
            xd = cal.get("Ex-Dividend Date")
            if isinstance(xd, date) and xd > today and not any(e["scope"] == tk and e["type"] == "exdiv" and e["date"] == ds(xd) for e in events):
                events.append({"type": "exdiv", "date": ds(xd), "scope": tk})
            for xe in cal.get("Earnings Date") or []:
                if xe > today and not any(e["scope"] == tk and e["type"] == "earnings" and abs((date.fromisoformat(e["date"]) - xe).days) <= 7 for e in events):
                    events.append({"type": "earnings", "date": ds(xe), "scope": tk})
        except Exception as e:
            warnings.append(f"{tk} 事件抓取失敗：{e}")

    events.sort(key=lambda e: (e["date"], e["scope"] != "macro", e["type"]))
    # 統計：每類事件（個股依代號分開）的平均絕對波動 vs 平常日
    stats = {}
    for e in events:
        key = e["type"] if e["scope"] == "macro" else f'{e["type"]}:{e["scope"]}'
        v = e.get("stock") if e["scope"] != "macro" else e.get("spx")
        if v is None:
            continue
        s = stats.setdefault(key, {"n": 0, "abs": 0.0, "up": 0})
        s["n"] += 1
        s["abs"] += abs(v)
        s["up"] += v > 0
    for key, s in stats.items():
        sym = "^GSPC" if ":" not in key else key.split(":")[1]
        s["avg_abs"] = round(s.pop("abs") / s["n"], 5)
        s["up_ratio"] = round(s["up"] / s["n"], 3)
        s["normal_abs"] = round(stats_normal.get(sym, 0), 5)
    names = {tk: (yf.Ticker(tk).info or {}).get("shortName", tk) for tk in PEERS}
    return {"built": ds(today), "tickers": list(PEERS), "names": names, "explain": EXPLAIN, "events": events,
            "stats": stats, "warnings": warnings,
            "notes": {"nfp": "非農公布日依 BLS 規則推算（參考月 12 日所在週的週五＋3 週），遇政府關門等特殊情況會不準；數值為最新修正值，不一定是當天公布的初值。",
                      "cpi": "CPI 公布日來自手動檔 data/macro_dates.json。"}}


if __name__ == "__main__":
    doc = build()
    tmp = OUT.with_name(".events.json.tmp")
    tmp.write_text(json.dumps(doc, ensure_ascii=False, default=lambda o: o.item()))  # numpy 數值 → Python
    tmp.replace(OUT)
    from collections import Counter
    print(f"events.json：{len(doc['events'])} 筆", dict(Counter(e["type"] for e in doc["events"])))
    for w in doc["warnings"]:
        print("警告：", w)

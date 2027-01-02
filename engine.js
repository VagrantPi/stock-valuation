// 估值引擎：不碰 DOM 的計算（瀏覽器詳情頁與 scripts/build_summary.mjs 共用同一份）。
// classic script，函式與常數掛在全域；畫面程式在 app.js。

const fmt = (x, d = 2) => (x == null || !isFinite(x) ? "—" : x.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
const pct = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : "") + (x * 100).toFixed(d) + "%");
const pp = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x * 100).toFixed(d) + "%");
const big = (x) => (x == null || !isFinite(x) ? "—" : Math.abs(x) >= 1e9 ? fmt(x / 1e9, 2) + "B" : fmt(x / 1e6, 0) + "M");
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const median = (xs) => { const s = xs.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b); return s.length ? quantile(s, 0.5) : null; };

const TG = 0.03;    // 永續成長率
const ERP = 0.05;   // 股權風險溢酬
const TAX = 0.21;   // EPV 用的稅率（美國聯邦法定稅率）
const R_MIN = 0.07, R_MAX = 0.12, G_MAX = 0.25;

const METHODS = {
  mix: { name: "綜合", label: "股價 / 綜合合理價",
         desc: "依公司類型自動決定各方法的權重，加權平均成一個合理價；陰影區為各方法中最低到最高的合理價範圍。" },
  pe: { name: "本益比河流", metric: "eps", label: "P/E",
        desc: "合理價 = 當時已知的 TTM EPS × 自己歷史本益比的分位數。適合穩定獲利的公司；EPS ≤ 0 的期間無法計算。" },
  ps: { name: "股價營收比河流", metric: "sps", label: "P/S",
        desc: "合理價 = 當時已知的 TTM 每股營收 × 自己歷史 P/S 的分位數。適合虧損中或獲利波動大的成長股，但不反映獲利能力。" },
  peer: { name: "同業倍數", label: "股價 / 同業倍數價值",
          desc: "合理價 = 自己的 EPS（虧損公司改用每股營收）× 同一週同業的本益比（或 P/S）中位數。回答「如果市場用看同業的眼光看它，值多少」。" },
  dcf: { name: "DCF", label: "股價 / DCF 價值",
         desc: "合理價 = 扣除股權激勵後的正常化每股自由現金流，以 g 起跳、10 年內遞減到 3%，以 r 折現，再加上每股淨現金（或減淨負債）。" },
  ddm: { name: "股利折現", metric: "dps", label: "股價 / DDM 價值",
         desc: "合理價 = TTM 每股股利 × (1+g) ÷ (r − g)（Gordon 模型），g 取近 2～5 年股利年化成長率。只適用穩定配息公司。" },
  pb: { name: "本淨比河流", metric: "bvps", label: "P/B", ref: true,
        desc: "合理價 = 當時已知的每股淨值（股東權益 ÷ 股數）× 自己歷史 P/B 分位數。適合資產型公司（銀行、保險、製造）；大量庫藏股或靠品牌、軟體等無形資產賺錢的公司淨值偏低、P/B 偏高，參考性較弱。參考用，不計入綜合。" },
  yld: { name: "殖利率法", metric: "dps", label: "股價 / 股利", ref: true,
         desc: "合理價 = TTM 每股股利 ÷ 自己歷史殖利率中位數；便宜價用歷史上較高的殖利率、昂貴價用較低的殖利率。只適用穩定配息公司。參考用，不計入綜合。" },
  hl: { name: "高低價法", label: "股價 / 高低價中點", ref: true,
        desc: "把過去 N 年（依「區間」，全部時用 5 年）切成每 52 週一段，各段最高價平均＝昂貴價、最低價平均＝便宜價、兩者中點＝合理價。只看股價歷史、不看財報；長期上漲的股票會一直顯得偏貴。參考用，不計入綜合。" },
  epv: { name: "成長拆解 (EPV)", label: "股價中「為成長付費」的比例",
         desc: "獲利能力價值 EPV = 正常化稅後營業利益 ÷ r + 每股淨現金，代表「公司從此不再成長」時值多少。股價高出 EPV 的部分，就是市場為未來成長付的錢。" },
};

// 公司類型 → 各方法權重（EPV 是拆解工具，不納入）。逐季判斷，沒有值的方法權重按比例分給其他方法。
const TYPES = {
  A: { name: "穩定獲利＋配息", w: { pe: 0.30, peer: 0.25, dcf: 0.25, ddm: 0.20 },
       why: "連續 8 季獲利、成長溫和、有配息：本益比最可靠，同業比較、現金流與股利折現輔助" },
  B: { name: "穩定獲利、不配息", w: { pe: 0.35, peer: 0.30, dcf: 0.35 },
       why: "連續 8 季獲利、成長溫和、不配息：自身本益比、同業比較、現金流折現約各三分之一" },
  C: { name: "獲利中的高成長股", w: { pe: 0.20, ps: 0.20, peer: 0.25, dcf: 0.35 },
       why: "已獲利但營收年化成長 ≥ 15%：本益比會被成長扭曲，加入營收倍數，並以現金流折現為主" },
  D: { name: "尚未穩定獲利", w: { ps: 0.45, peer: 0.25, dcf: 0.30 },
       why: "近 8 季有虧損：本益比失效，以營收倍數（自己與同業）為主，現金流折現為輔（為負時不計）" },
};
const PCTS = [10, 25, 50, 75, 90];
const OVERRIDE = { g: null, r: null, gd: null };  // null = 自動

const state = { tickers: [], t: null, m: null, range: 10, log: true, data: null, qs: null, peerMed: null, charts: {},
                mos: 0.9, holdN: 5, pane: "bd" };  // mos = 安全邊際折數；holdN = 長期持有檢查年數；pane = 下方分頁

// ── 估值數學 ──────────────────────────────────────────────
/** 兩段式 DCF 乘數：第 1 年成長 g0，線性遞減到第 10 年的 TG，之後 TG 永續。 */
function dcfFactor(g0, r, years = 10) {
  let pv = 0, f = 1;
  for (let t = 1; t <= years; t++) {
    f *= 1 + g0 + ((TG - g0) * (t - 1)) / (years - 1);
    pv += f / (1 + r) ** t;
  }
  return pv + (f * (1 + TG)) / (r - TG) / (1 + r) ** years;
}
/** 二分法：base × factor(g) + 淨現金 = 現價 時的起始成長率 g。 */
function impliedG(price, base, r, ncps = 0) {
  if (!(base > 0)) return null;
  let lo = -0.5, hi = 3;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (base * dcfFactor(mid, r) + ncps < price) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
function quantile(sorted, p) {
  if (!sorted.length) return null;
  const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}
const years = (a, b) => (new Date(b.end) - new Date(a.end)) / 3.15576e10;
const med12 = (qs, i, fn) => {  // 近 12 季（含本季）某比率的中位數，至少 4 季才算
  const xs = qs.slice(Math.max(0, i - 11), i + 1).map(fn).filter((x) => x != null && isFinite(x)).sort((a, b) => a - b);
  return xs.length >= 4 ? quantile(xs, 0.5) : null;
};

/** Piotroski F 分數：與約一年前那季比較 9 個訊號；資料不足的訊號不計分，回傳 {score, n, checks}。 */
function fscore(q, p) {
  const roa = (x) => (x.assets > 0 ? x.net_income / x.assets : null);
  const lev = (x) => (x.assets > 0 && x.debt != null ? x.debt / x.assets : null);
  const cr = (x) => (x.liab_current > 0 && x.assets_current != null ? x.assets_current / x.liab_current : null);
  const gm = (x) => (x.revenue > 0 && x.gross_profit != null ? x.gross_profit / x.revenue : null);
  const at = (x) => (x.assets > 0 ? x.revenue / x.assets : null);
  const cmp = (a, b, better) => (a == null || b == null ? null : better === "up" ? a > b : a < b);
  const checks = [
    ["獲利", "資產報酬率（ROA）> 0", roa(q) == null ? null : roa(q) > 0],
    ["獲利", "營業現金流 > 0", q.ocf == null ? null : q.ocf > 0],
    ["獲利", "ROA 比一年前高", p ? cmp(roa(q), roa(p), "up") : null],
    ["獲利", "營業現金流 > 淨利（獲利有現金支撐）", q.ocf == null ? null : q.ocf > q.net_income],
    ["財務", "負債 / 資產比一年前低", p ? cmp(lev(q), lev(p), "down") : null],
    ["財務", "流動比率比一年前高", p ? cmp(cr(q), cr(p), "up") : null],
    ["財務", "股數沒有增加（未稀釋）", p ? q.shares <= p.shares * 1.005 : null],
    ["效率", "毛利率比一年前高", p ? cmp(gm(q), gm(p), "up") : null],
    ["效率", "資產週轉率比一年前高", p ? cmp(at(q), at(p), "up") : null],
  ];
  const valid = checks.filter((c) => c[2] != null);
  return { score: valid.filter((c) => c[2]).length, n: valid.length, checks };
}

/** 逐季補上只用「該季及以前」資料算出的衍生指標（point-in-time）。 */
function enrich(raw) {
  const qs = raw.map((q) => ({ ...q })).sort((a, b) => a.end.localeCompare(b.end));
  let lastDps = null, lastNc = null;
  qs.forEach((q, i) => {
    if (q.dps != null) lastDps = q.dps; else if (lastDps != null) q.dps = lastDps;
    // 淨現金缺值（負債 tag 改名的季別）沿用前一季，至少比當成 0 準
    if (q.net_cash != null) lastNc = q.net_cash; else if (lastNc != null) { q.net_cash = lastNc; q.ncCarried = true; }
    q.ncps = q.net_cash != null ? q.net_cash / q.shares : 0;
    if (q.equity != null) q.bvps = q.equity / q.shares;
    const prev = qs.slice(0, i);
    const b = prev.find((p) => years(p, q) <= 3.1 && years(p, q) >= 0.95 && p.revenue > 0);
    if (b) { q.revCagr = (q.revenue / b.revenue) ** (1 / years(b, q)) - 1; q.revCagrYrs = years(b, q); }
    const y1 = prev.filter((p) => Math.abs(years(p, q) - 1) <= 0.1).at(-1);
    if (y1 && y1.revenue > 0) q.revYoy = q.revenue / y1.revenue - 1;
    const bd = prev.find((p) => p.dps > 0 && years(p, q) <= 5.1 && years(p, q) >= 1.9);
    if (bd && q.dps > 0) q.dpsCagr = (q.dps / bd.dps) ** (1 / years(bd, q)) - 1;
    // 利潤率都取近 12 季中位數，消掉一次性項目（例：KO 2025Q1 大額支付、NET 2026Q2 一次性費用）
    q.fcfMargin = med12(qs, i, (p) => (p.fcf != null && p.revenue > 0 ? p.fcf / p.revenue : null));
    q.fcfMarginAdj = med12(qs, i, (p) => (p.fcf != null && p.revenue > 0 ? (p.fcf - (p.sbc ?? 0)) / p.revenue : null));
    q.opMargin = med12(qs, i, (p) => (p.op_income != null && p.revenue > 0 ? p.op_income / p.revenue : null));
    // 高峰盈餘還原：營收年增 ≥ 50% 或淨利率 ≥ 長期常態 1.5 倍時，視為景氣高峰，
    // 本益比類方法改用「每股營收 × 近 5 年淨利率中位數」，避免把高峰盈餘乘上成長期倍數（成長被算兩次）。
    // 用 5 年而非 10 年：利潤率會結構性改變（NVDA 10%→60%）；常態淨利率 < 5%（曾長期虧損）時基準不可靠，不還原
    const nms = qs.slice(Math.max(0, i - 19), i + 1).map((p) => (p.revenue > 0 && p.net_income != null ? p.net_income / p.revenue : null))
      .filter((x) => x != null && isFinite(x)).sort((a, b) => a - b);
    q.nmLong = nms.length >= 12 ? quantile(nms, 0.5) : null;
    q.nm = q.revenue > 0 ? q.net_income / q.revenue : null;
    q.peak = q.eps > 0 && q.sps > 0 && q.nmLong >= 0.05 && ((q.revYoy ?? 0) >= 0.5 || q.nm >= q.nmLong * 1.5);
    q.epsN = q.peak ? Math.min(q.eps, q.sps * q.nmLong) : q.eps;
    const last8 = qs.slice(Math.max(0, i - 7), i + 1);
    q.profitable = last8.length >= 4 && last8.every((p) => p.eps > 0);
    q.type = !q.profitable ? "D" : (q.revCagr ?? 0) >= 0.15 ? "C" : q.dps > 0 ? "A" : "B";
    q.f = fscore(q, y1);
  });
  return qs;
}

/** 週線日期是該週週一，股價是該週最後收盤；該週內申報的財報在收盤時已知，故以週日比對。 */
function weekEnd(date) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().slice(0, 10);
}

/** 同業每週倍數中位數（各同業各自 point-in-time 對齊財報）。回傳 Map(date → {pe, ps, nPe, nPs})。 */
function peerMedians(d) {
  const per = (d.peers || []).map((p) => {
    const qs = [...p.quarters].sort((a, b) => a.filed.localeCompare(b.filed));
    let k = -1, cur = null;
    const m = new Map();
    for (const [date, price] of p.prices) {
      while (k + 1 < qs.length && qs[k + 1].filed <= weekEnd(date)) { k++; if (!cur || qs[k].end > cur.end) cur = qs[k]; }
      if (cur) m.set(date, { pe: cur.eps > 0 ? price / cur.eps : null, ps: cur.sps > 0 ? price / cur.sps : null });
    }
    return m;
  });
  const out = new Map();
  for (const [date] of d.prices) {
    const vs = per.map((m) => m.get(date)).filter(Boolean);
    const pes = vs.map((v) => v.pe).filter((x) => x != null), pss = vs.map((v) => v.ps).filter((x) => x != null);
    out.set(date, { pe: median(pes), ps: median(pss), nPe: pes.length, nPs: pss.length });
  }
  return out;
}

function autoR() {
  const d = state.data;
  return clamp((d.rf ?? 0.045) + (d.beta ?? 1) * ERP, R_MIN, R_MAX);
}
function params(q) {
  const r = OVERRIDE.r ?? autoR();
  const g = OVERRIDE.g ?? clamp(q.revCagr ?? TG, 0, G_MAX);
  const gd = OVERRIDE.gd ?? clamp(q.dpsCagr ?? TG, 0, r - 0.02);
  const base = q.fcfMarginAdj != null && q.sps > 0 ? q.sps * q.fcfMarginAdj : null;
  const nopat = q.opMargin != null && q.sps > 0 ? q.sps * q.opMargin * (1 - TAX) : null;
  return { r, g, gd, base, nopat };
}

/** 每週對齊當時已知的最新一季，並套用區間。 */
function weeks(all = false) {
  const byFiled = [...state.qs].sort((a, b) => a.filed.localeCompare(b.filed));
  let k = -1, cur = null;
  let out = state.data.prices.map(([date, price]) => {
    while (k + 1 < byFiled.length && byFiled[k + 1].filed <= weekEnd(date)) {
      k++;
      if (!cur || byFiled[k].end > cur.end) cur = byFiled[k];  // 晚申報的舊季別不覆蓋較新的季別
    }
    return { date, price, q: cur };
  });
  if (state.range && !all) {
    const cut = new Date(out.at(-1).date);
    cut.setFullYear(cut.getFullYear() - state.range);
    const c = cut.toISOString().slice(0, 10);
    out = out.filter((w) => w.date >= c);
  }
  return out;
}

/** 高低價法：每週往回取 N 年、每 52 週一段，各段最高/最低價平均（只用當週以前的價格）。回傳 Map(date → {cheap, fair, exp})。 */
function highLow() {
  const n = state.range || 5, P = state.data.prices, out = new Map();
  for (let i = 0; i < P.length; i++) {
    const hs = [], ls = [];
    for (let b = 0; b < n; b++) {
      const end = i - b * 52, start = end - 51;
      if (start < 0) break;
      let hi = -Infinity, lo = Infinity;
      for (let j = start; j <= end; j++) { hi = Math.max(hi, P[j][2] ?? P[j][1]); lo = Math.min(lo, P[j][3] ?? P[j][1]); }
      hs.push(hi); ls.push(lo);
    }
    if (hs.length >= 2) {
      const e = hs.reduce((a, x) => a + x, 0) / hs.length, c = ls.reduce((a, x) => a + x, 0) / ls.length;
      out.set(P[i][0], { cheap: c, fair: (c + e) / 2, exp: e, n: hs.length });
    }
  }
  return out;
}

/** 長期持有檢查（參考台股「存股評估」改成美股門檻）：近 N 年，回傳 {checks, score, n}。 */
function holdChecks(N) {
  const qs = state.qs, q = qs.at(-1), price = state.data.prices.at(-1)[1];
  const yearly = [];  // 每隔 4 季取一次 TTM = 每年一個樣本，含最新
  for (let i = qs.length - 1; i >= 0 && yearly.length < N; i -= 4) yearly.push(qs[i]);
  const full = yearly.length >= Math.ceil(N * 0.8);  // 至少涵蓋八成年數才判斷（例：KO 財報從 2016 年底開始）
  const yrs = yearly.length < N ? `（資料只有 ${yearly.length} 年）` : "";
  const avg = (xs) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null);
  const cut = new Date(state.data.prices.at(-1)[0]);
  cut.setFullYear(cut.getFullYear() - N);
  const c = iso10(cut);
  const wk = weeks(true).filter((w) => w.date >= c && w.q);
  const winQs = qs.filter((x) => x.end >= c);
  const pes = wk.filter((w) => w.q.eps > 0).map((w) => w.price / w.q.eps);
  const ylds = wk.map((w) => (w.q.dps > 0 ? w.q.dps / w.price : 0));
  const avgEps = avg(yearly.map((x) => x.eps)), avgRev = avg(yearly.map((x) => x.revenue));
  const avgPe = avg(pes), avgY = avg(ylds), cap = price * q.shares;
  const checks = [
    ["規模大", "市值 ≥ 100 億美元", `市值 ${big(cap)}`, cap >= 1e10],
    ["獲利成長", `近 4 季 EPS ＞ 近 ${N} 年平均${yrs}`, `${fmt(q.eps)} vs 平均 ${fmt(avgEps)}`, full ? q.eps > avgEps : null],
    ["營收成長", `近 4 季營收 ＞ 近 ${N} 年平均${yrs}`, `${big(q.revenue)} vs 平均 ${big(avgRev)}`, full ? q.revenue > avgRev : null],
    ["配息穩定", `近 ${N} 年每一季都有配息`, winQs.every((x) => x.dps > 0) ? "持續配息" : winQs.some((x) => x.dps > 0) ? "有中斷" : "不配息",
     full ? winQs.length > 0 && winQs.every((x) => x.dps > 0) : null],
    ["殖利率夠高", `近 ${N} 年平均殖利率 ≥ 3%`, `平均 ${pp(avgY, 2)}`, full ? avgY >= 0.03 : null],
    ["本益比低", `目前本益比 ＜ 近 ${N} 年平均`, q.eps > 0 ? `${fmt(price / q.eps, 1)}x vs 平均 ${fmt(avgPe, 1)}x` : "目前虧損", full && avgPe ? q.eps > 0 && price / q.eps < avgPe : null],
  ];
  const valid = checks.filter((x) => x[3] != null);
  return { checks, score: valid.filter((x) => x[3]).length, n: valid.length };
}
const iso10 = (d) => d.toISOString().slice(0, 10);

function compute() {
  const rows = weeks();
  const hl = highLow();
  const river = {};
  for (const m of ["pe", "ps", "pb", "yld"]) {
    const key = METHODS[m].metric;
    const mults = rows.filter((r) => r.q && r.q[key] > 0).map((r) => r.price / r.q[key]).sort((a, b) => a - b);
    river[m] = { mults, bands: PCTS.map((p) => quantile(mults, p / 100)) };
  }
  for (const r of rows) {
    r.v = {};
    const q = r.q;
    if (!q) continue;
    const P = (r.P = params(q));
    if (q.epsN > 0 && river.pe.bands[2]) r.v.pe = q.epsN * river.pe.bands[2];
    if (q.sps > 0 && river.ps.bands[2]) r.v.ps = q.sps * river.ps.bands[2];
    if (q.bvps > 0 && river.pb.bands[2]) r.v.pb = q.bvps * river.pb.bands[2];
    if (q.dps > 0 && river.yld.bands[2]) r.v.yld = q.dps * river.yld.bands[2];
    const h = hl.get(r.date);
    if (h) { r.hl = h; r.v.hl = h.fair; }
    const pm = (r.peer = state.peerMed.get(r.date));
    if (pm) {
      if (q.type !== "D" && q.epsN > 0 && pm.pe) { r.v.peer = q.epsN * pm.pe; r.peerBasis = "pe"; }
      else if (q.sps > 0 && pm.ps) { r.v.peer = q.sps * pm.ps; r.peerBasis = "ps"; }
    }
    if (P.base > 0 && P.r > TG) r.v.dcf = P.base * dcfFactor(P.g, P.r) + q.ncps;
    if (q.dps > 0 && P.r > P.gd) r.v.ddm = (q.dps * (1 + P.gd)) / (P.r - P.gd);
    // 本業虧損時沒有「獲利能力價值」，EPV 只剩淨現金（不讓它變負）
    if (P.nopat != null) r.v.epv = Math.max(0, Math.max(P.nopat, 0) / P.r + q.ncps);
    const w = TYPES[q.type].w;
    let s = 0, ws = 0;
    const used = [];
    for (const [m, wt] of Object.entries(w)) if (r.v[m] != null && r.v[m] > 0) { s += wt * r.v[m]; ws += wt; used.push(r.v[m]); }
    r.v.mix = ws ? s / ws : null;
    r.wsum = ws;
    r.lo = used.length ? Math.min(...used) : null;
    r.hi = used.length ? Math.max(...used) : null;
  }
  return { rows, river };
}

function verdict(prem) {
  if (prem == null) return ["", "無法判斷"];
  if (prem <= -0.3) return ["pos", "明顯低於合理價"];
  if (prem <= -0.1) return ["pos", "偏便宜"];
  if (prem < 0.1) return ["mid", "落在合理區間（±10%）"];
  if (prem < 0.3) return ["neg", "偏貴"];
  return ["neg", "明顯高於合理價"];
}
const fClass = (f) => (f.n < 5 ? "" : f.score / f.n >= 0.7 ? "pos" : f.score / f.n >= 0.45 ? "mid" : "neg");
const fWord = (f) => (f.n < 5 ? "資料不足" : f.score / f.n >= 0.7 ? "體質強、在改善" : f.score / f.n >= 0.45 ? "普通" : "體質弱或在惡化");

/** 目前方法的三價：便宜／合理／昂貴。河流類用自己的 P25/P50/P75，高低價法用低點/中點/高點平均，其他用合理價 ×0.7／×1.3（同 verdict 門檻）。 */
function threePrices(res) {
  const { m } = state, last = res.rows.at(-1), q = last.q;
  if (m === "epv" || !q) return null;
  if (m === "hl") return last.hl ? { cheap: last.hl.cheap, fair: last.hl.fair, exp: last.hl.exp, how: "近幾年低點平均／中點／高點平均" } : null;
  if (m in res.river) {
    const base = m === "pe" ? q.epsN : q[METHODS[m].metric], b = res.river[m].bands;
    const how = m === "yld" ? "自己歷史殖利率的 高（P75）／中／低（P25）" : `自己歷史 ${METHODS[m].label} 的 P25／P50／P75`;
    return base > 0 && b[2] ? { cheap: base * b[1], fair: base * b[2], exp: base * b[3], how } : null;
  }
  const f = last.v[m];
  return f > 0 ? { cheap: f * 0.7, fair: f, exp: f * 1.3, how: "合理價 ×0.7／×1.3" } : null;
}

/** 價值陷阱條件（綜合模式）：合理價高出股價 30% 以上、F 分數 ≤ 4。 */
const isTrap = (last) => !!(last.q && last.q.f.score <= 4 && last.v.mix > last.price * 1.3);

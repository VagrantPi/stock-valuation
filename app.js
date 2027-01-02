// 理財白話文：個股估值頁前端。所有估值都在瀏覽器端用 data/history/<代號>.json 的原始季度資料即時計算。
// 資料是靜態 JSON（data/…，相對路徑）：本機由 web/server.py 提供，GitHub Pages 則是 publish_pages.sh 一起放上去。
// 預設「綜合」：依公司類型給各方法權重；DCF/DDM/EPV 參數全部由財報自動推出，使用者可選擇覆寫。
// 網址格式：#/KO/mix

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const $ = (id) => document.getElementById(id);
const MOBILE = matchMedia("(max-width: 720px)");  // 手機版排版：頂部固定列＋分頁一次看一塊、表格變卡片

// 名詞 → 說明 key（glossary.js）；文字含關鍵字時自動補「?」
const GQ = [["ROA", "roa"], ["營業現金流", "ocf"], ["負債", "lev"], ["流動比率", "cr"], ["股數", "shares"], ["毛利率", "gm"],
            ["資產週轉率", "at"], ["市值", "cap"], ["EPS", "eps"], ["營收", "revenue"], ["配息", "dividend"], ["殖利率", "yield"], ["本益比", "pe"]];
const autoQ = (txt) => { const hit = GQ.find(([w]) => txt.includes(w)); return hit ? txt + Q(hit[1]) : txt; };
const MQ = { mix: "mix", pe: "pe", ps: "ps", peer: "peer", dcf: "dcf", ddm: "ddm", epv: "epv", pb: "pb", yld: "yld", hl: "hl" };
window.glossaryCtx = () => {
  if (!state.lastRes) return null;
  const last = state.lastRes.rows.at(-1), t = threePrices(state.lastRes);
  return { tk: state.t, price: last.price, q: last.q, last, mosPrice: t ? t.fair * state.mos : null };
};

// ── 畫面 ─────────────────────────────────────────────────
const INK = () => ({ p: css("--ink"), s: css("--ink-2"), m: css("--ink-mut"), grid: css("--grid"), axis: css("--axis") });
const axis = (extra = {}) => ({
  axisLine: { lineStyle: { color: INK().axis } },
  axisLabel: { color: INK().m, fontSize: 10 },
  splitLine: { lineStyle: { color: INK().grid, type: "dashed" } },
  ...extra,
});
const tip = () => ({ trigger: "axis", backgroundColor: css("--surface"), borderColor: css("--ring"),
                     textStyle: { color: INK().p, fontSize: 11 } });
// echarts 約 1MB：非同步載入，不擋首次繪製；數字與量尺先出來，圖表等它載完再畫
const EC = window.echarts ? Promise.resolve() : new Promise((ok) => {
  const s = document.createElement("script"); s.src = "vendor/echarts.min.js"; s.onload = ok; document.head.append(s);
});
/** "2026-12-10" → "12/10（三）"：股價日期是美東交易日 */
const mdw = (d) => { const t = new Date(d + "T00:00:00Z"); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}（${"日一二三四五六"[t.getUTCDay()]}）`; };
/** "#RRGGBB" → rgba 字串（echarts 不認 color-mix） */
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// 切換淺色／深色：圖表顏色在畫的時候讀 CSS 變數，所以重畫一次
addEventListener("sv:theme", () => { if (window.echarts && state.lastRes) { drawMain(state.lastRes); drawMult(state.lastRes); } });
function chart(id) {
  if (state.charts[id]) state.charts[id].dispose();
  $(id).innerHTML = "";
  state.charts[id] = echarts.init($(id), null, { renderer: "canvas" });
  state.charts[id].setOption({ textStyle: { fontFamily: css("--num") } });  // 圖表文字也用 Archivo
  return state.charts[id];
}
function empty(id, msg) {
  if (state.charts[id]) { state.charts[id].dispose(); delete state.charts[id]; }
  $(id).innerHTML = `<div class="empty">${msg}</div>`;
}
const line = (name, data, color, extra = {}) => ({
  name, type: "line", showSymbol: false, data, connectNulls: false,
  lineStyle: { width: 1, color, ...(extra.lineStyle || {}) }, itemStyle: { color }, ...extra,
});
/** 用堆疊技巧在 lo~hi 之間上色。
 *  堆疊序列裡不能有 null：ECharts 會把缺口兩端的底邊直接連起來，畫出一條斜線。
 *  沒有區間的週改成「底 = 股價、高度 = 0」，看起來就是沒有陰影。 */
function bandSeries(rows, lo, hi, color, opacity = 0.13) {
  const pts = rows.map((r) => {
    const l = lo(r), h = hi(r);
    return l != null && h != null && h > l ? [l, h - l] : [r.price, 0];
  });
  return [
    { name: "_lo", type: "line", stack: "band", showSymbol: false, silent: true, lineStyle: { opacity: 0 },
      data: rows.map((r, i) => [r.date, pts[i][0]]), tooltip: { show: false } },
    { name: "_hi", type: "line", stack: "band", showSymbol: false, silent: true, lineStyle: { opacity: 0 },
      data: rows.map((r, i) => [r.date, pts[i][1]]), areaStyle: { color, opacity }, tooltip: { show: false } },
  ];
}
const tick = (v) => fmt(v, v < 1 ? 2 : v < 10 ? 1 : 0);
/** engine.js 的 fClass 回傳 pos/mid/neg；體質屬「品質」語意，換成 ok/so/bad。 */
const qClass = (f) => ({ pos: "ok", mid: "so", neg: "bad" })[fClass(f)] ?? "";
const METHOD_COLOR = () => ({ pe: css("--s4"), ps: css("--s7"), peer: css("--s2"), dcf: css("--s6"), ddm: css("--s3"), epv: css("--s8") });

function drawMain(res) {
  const { m } = state;
  const rows = res.rows;
  if (!rows.some((r) => r.v[m] != null)) {
    return empty("main", `這段期間無法用「${METHODS[m].name}」計算合理價（所需指標皆 ≤ 0 或無資料），請看「綜合」或換其他方法。`);
  }
  const series = [];
  const selected = {};
  if (m === "mix") {
    series.push(...bandSeries(rows, (r) => r.lo, (r) => r.hi, css("--s5")));
    const col = METHOD_COLOR();
    for (const k of ["pe", "ps", "peer", "dcf", "ddm", "epv"]) {
      if (!rows.some((r) => r.v[k] != null)) continue;
      const nm = METHODS[k].name;
      series.push(line(nm, rows.map((r) => [r.date, r.v[k] ?? null]), col[k], { lineStyle: { type: "dotted" } }));
      selected[nm] = false;  // 個別方法預設隱藏，點圖例可打開
    }
    series.push(line("綜合合理價", rows.map((r) => [r.date, r.v.mix]), css("--s5"), { lineStyle: { width: 2 } }));
  } else if (m === "hl") {
    const col = { cheap: css("--cheap"), fair: css("--s5"), exp: css("--exp") };
    for (const [k, nm] of [["exp", "昂貴價（高點平均）"], ["fair", "合理價（中點）"], ["cheap", "便宜價（低點平均）"]])
      series.push(line(nm, rows.map((r) => [r.date, r.hl ? r.hl[k] : null]), col[k], { lineStyle: { width: k === "fair" ? 1.6 : 1, type: k === "fair" ? "solid" : "dashed" } }));
    series.push(...bandSeries(rows, (r) => r.hl?.cheap, (r) => r.hl?.exp, css("--s5")));
  } else if (m in res.river) {
    const { bands } = res.river[m];
    const key = METHODS[m].metric;
    const col = [css("--cheap"), css("--cheap"), css("--s5"), css("--exp"), css("--exp")];
    PCTS.forEach((p, i) => series.push(line(`${p} 分位 (${fmt(bands[i], 1)}x)`,
      rows.map((r) => [r.date, r.q && r.q[key] > 0 ? r.q[key] * bands[i] : null]), col[i],
      { lineStyle: { width: i === 2 ? 1.6 : 1, type: i === 2 ? "solid" : "dashed" } })));
    series.push(...bandSeries(rows, (r) => (r.q && r.q[key] > 0 ? r.q[key] * bands[1] : null),
                              (r) => (r.q && r.q[key] > 0 ? r.q[key] * bands[3] : null), css("--s5")));
  } else if (m === "epv") {
    // EPV 以下 = 現有獲利撐得起的價值；EPV 到股價之間 = 為成長付的錢
    // EPV = 0（本業虧損且無淨現金）在對數座標畫不出來，留空不畫；倍數圖仍顯示 100%
    const epv = (r) => (r.v.epv > 0 ? r.v.epv : null);
    series.push(...bandSeries(rows, epv, (r) => r.price, css("--s6"), 0.18));
    series.push(line("獲利能力價值 EPV（零成長）", rows.map((r) => [r.date, epv(r)]), css("--s5"), { lineStyle: { width: 1.8 } }));
  } else {
    series.push(line("合理價", rows.map((r) => [r.date, r.v[m] ?? null]), css("--s5"), { lineStyle: { width: 1.8 } }));
  }
  series.push(line("股價", rows.map((r) => [r.date, r.price]), css("--ink"), { lineStyle: { width: 2 }, z: 5 }));

  $("hind").hidden = !(m === "mix" || m in res.river);   // 這兩類用到整段期間的倍數中位數，過去那段會偷看到後來的資料
  const narrow = MOBILE.matches;  // 手機：圖例改單行可左右捲，避免換行蓋到線
  chart("main").setOption({
    animation: false,
    grid: { left: narrow ? 44 : 56, right: narrow ? 10 : 16, top: 40, bottom: 56 },
    legend: { top: 4, textStyle: { color: INK().m, fontSize: 11 }, selected, ...(narrow ? { type: "scroll", left: 0, right: 0, itemGap: 10, itemWidth: 14, itemHeight: 8,
              pageIconColor: INK().s, pageIconInactiveColor: INK().grid, pageTextStyle: { color: INK().m } } : {}),
              data: series.filter((s) => !s.name.startsWith("_")).map((s) => s.name) },
    tooltip: { ...tip(), formatter: (ps) => {
      const vis = ps.filter((p) => !p.seriesName.startsWith("_") && p.value[1] != null);
      if (!vis.length) return "";
      const r = rows[ps[0].dataIndex];
      let extra = "";
      if (m === "mix" && r && r.q) extra = `<br><span style="color:${INK().m}">類型：${TYPES[r.q.type].name}｜方法區間 $${fmt(r.lo)} ~ $${fmt(r.hi)}</span>`;
      if (m === "epv" && r && r.v.epv != null) extra = `<br><span style="color:${INK().m}">為成長付費：${pp(1 - r.v.epv / r.price)}</span>`;
      if (m === "peer" && r && r.peer) extra = `<br><span style="color:${INK().m}">同業中位數 P/E ${fmt(r.peer.pe, 1)}x（${r.peer.nPe} 家）、P/S ${fmt(r.peer.ps, 2)}x（${r.peer.nPs} 家）</span>`;
      return `${ps[0].value[0]}<br>` + vis.map((p) => `${p.marker}${p.seriesName.replace(/ \(.*\)/, "")}：$${fmt(p.value[1])}`).join("<br>") + extra;
    } },
    xAxis: { type: "time", ...axis({ splitLine: { show: false } }) },
    yAxis: { type: state.log ? "log" : "value", scale: true, name: "USD", nameTextStyle: { color: INK().m },
             min: (v) => Math.max(v.min, state.log ? 0.01 : -Infinity) * 0.85, max: (v) => v.max * 1.15,
             ...axis({ axisLabel: { color: INK().m, fontSize: 10, formatter: tick } }) },
    dataZoom: [{ type: "inside" }, { type: "slider", height: 18, bottom: 8, textStyle: { color: INK().m },
                 borderColor: css("--ring"), fillerColor: alpha(css("--cheap"), .15) }],
    series,
  });
}

function drawMult(res) {
  const { m } = state;
  const meta = METHODS[m];
  const river = res.river[m];
  const key = meta.metric;
  const rows = res.rows.map((r) => {
    if (river) return [r.date, r.q && r.q[key] > 0 ? r.price / r.q[key] : null];
    if (m === "epv") return [r.date, r.v.epv != null ? 1 - r.v.epv / r.price : null];
    return [r.date, r.v[m] ? r.price / r.v[m] : null];
  }).filter((x) => x[1] != null);
  $("mult-title").textContent = river ? `${meta.label} 歷史（虛線為分位數）`
    : m === "epv" ? "股價中「為成長付費」的比例（0% = 股價只等於現有獲利價值）" : `${meta.label}（1 = 合理，>1 = 偏貴）`;
  if (!rows.length) return empty("mult", "無資料");
  let yAxis, lines;
  if (river) {
    lines = river.bands.map((b, i) => ({ yAxis: b, label: { formatter: `P${PCTS[i]} ${fmt(b, 1)}x`, color: INK().m, fontSize: 10 },
                                         lineStyle: { color: i === 2 ? css("--s5") : INK().axis, type: "dashed" } }));
    // 一次性項目（如 KO 2017 年稅改費用）會讓倍數暴衝，上限壓在 P90×2.5
    yAxis = { type: "value", scale: true, ...axis(), max: (v) => Math.min(v.max, river.bands[4] * 2.5) };
  } else if (m === "epv") {
    lines = [[0.5, "一半在買成長", css("--s4")], [0, "零成長價值", css("--s5")]]
      .map(([y, t, c]) => ({ yAxis: y, label: { formatter: t, color: INK().m, fontSize: 10 }, lineStyle: { color: c, type: "dashed" } }));
    yAxis = { type: "value", min: (v) => Math.min(v.min, 0), max: 1, ...axis({ axisLabel: { color: INK().m, fontSize: 10, formatter: (v) => pp(v, 0) } }) };
  } else {
    lines = [[1.3, "偏貴 +30%", css("--exp")], [1, "= 合理價", css("--s5")], [0.7, "便宜 −30%", css("--cheap")]]
      .map(([y, t, c]) => ({ yAxis: y, label: { formatter: t, color: INK().m, fontSize: 10 }, lineStyle: { color: c, type: "dashed" } }));
    yAxis = { type: "log", ...axis({ axisLabel: { color: INK().m, fontSize: 10, formatter: tick } }),
              min: (v) => Math.min(v.min, 0.6) * 0.9, max: (v) => Math.max(v.max, 1.5) * 1.1 };
  }
  chart("mult").setOption({
    animation: false,
    grid: { left: 56, right: 90, top: 16, bottom: 30 },
    tooltip: { ...tip(), formatter: (ps) => `${ps[0].value[0]}<br>${meta.label}：${m === "epv" ? pp(ps[0].value[1]) : fmt(ps[0].value[1], 2)}` },
    xAxis: { type: "time", ...axis({ splitLine: { show: false } }) },
    yAxis,
    series: [{ type: "line", showSymbol: false, data: rows, lineStyle: { width: 1.4, color: css("--s7") },
               itemStyle: { color: css("--s7") }, markLine: { symbol: "none", silent: true, data: lines } }],
  });
}


function drawCards(res) {
  const { m } = state;
  const last = res.rows.at(-1);
  const q = last.q;
  const cards = [];
  if (m === "epv") {
    const share = last.v.epv != null ? 1 - last.v.epv / last.price : null;
    cards.push(
      { g: "epv", k: "獲利能力價值 EPV", v: last.v.epv != null ? "$" + fmt(last.v.epv) : "—",
        sub: last.P?.nopat > 0 ? `稅後營業利益 $${fmt(last.P.nopat)}/股 ÷ ${pp(last.P.r)} ${q.ncps >= 0 ? "＋淨現金" : "－淨負債"} $${fmt(Math.abs(q.ncps))}/股` : "本業虧損，只剩每股淨現金" },
      { g: "epv", k: "為成長付費的比例", v: `<span class="${share > 0.6 ? "neg" : share > 0.3 ? "mid" : "pos"}">${pp(share, 0)}</span>`,
        sub: share == null ? "" : share <= 0 ? "股價低於零成長價值" : `每 $100 股價中，約 $${fmt(share * 100, 0)} 是在買未來成長` },
      { g: "implied", k: "現價隱含起始成長率", v: pp(impliedG(last.price, last.P?.base, last.P?.r, q?.ncps)),
        sub: `對照：近 ${fmt(q?.revCagrYrs, 1)} 年營收實際年化成長 ${pp(q?.revCagr)}` });
  } else if (m === "peer" && last.peer) {
    cards.push({ g: "peer", k: "同業倍數", v: last.peerBasis === "pe" ? fmt(last.peer.pe, 1) + "x" : fmt(last.peer.ps, 2) + "x",
                 sub: last.peerBasis === "pe" ? `同業本益比中位數（${last.peer.nPe} 家獲利）` : `同業 P/S 中位數（${last.peer.nPs} 家）` });
  }
  if (m === "mix" && q) {
    const h = holdChecks(state.holdN);
    cards.push({ g: "hold", k: "長期持有檢查", v: `<span class="${h.score >= 4 ? "ok" : h.score >= 2 ? "so" : "bad"}">${h.score} / ${h.n}</span>`, sub: `近 ${state.holdN} 年 6 項條件符合數（明細在下方「長期持有 & 體質」）` });
    cards.push({ g: "type", k: "公司類型（自動判斷）", v: `<span style="font-size:17px">${TYPES[q.type].name}</span>`, sub: TYPES[q.type].why });
    const share = last.v.epv != null ? 1 - last.v.epv / last.price : null;
    cards.push({ g: "epv", k: "為成長付費的比例", v: pp(share, 0), sub: `零成長價值（EPV）$${fmt(last.v.epv)}，詳見「成長拆解」` });
    cards.push({ g: "fscore", k: "財報體質 F 分數", v: `<span class="${qClass(q.f)}">${q.f.score} / ${q.f.n}</span>`, sub: `${fWord(q.f)}（明細見下方）` });

  }
  if (m === "dcf" && last.P) cards.push({ g: "implied", k: "現價隱含起始成長率", v: pp(impliedG(last.price, last.P.base, last.P.r, q.ncps)), sub: `對照：近 ${fmt(q.revCagrYrs, 1)} 年營收實際年化成長 ${pp(q.revCagr)}` });
  if (m === "yld" && q && q.dps > 0) {
    const ys = res.river.yld.bands.map((b) => 1 / b);
    cards.push({ g: "yield", k: "目前殖利率", v: pp(q.dps / last.price, 2), sub: `歷史殖利率 高 ${pp(ys[1], 2)}／中 ${pp(ys[2], 2)}／低 ${pp(ys[3], 2)}（P75／P50／P25）` });
  } else if (m in res.river) {
    const key = METHODS[m].metric, mults = res.river[m].mults;
    const cur = q && q[key] > 0 ? last.price / q[key] : null;
    cards.push({ g: m === "pb" ? "pb" : "river", k: `目前 ${METHODS[m].label}`, v: cur != null ? fmt(cur, 1) + "x" : "—",
                 sub: cur != null ? `位於所選區間第 ${Math.round((mults.filter((x) => x <= cur).length / mults.length) * 100)} 百分位` : "" });
  }
  if (m === "ddm") cards.push({ g: "yield", k: "殖利率", v: q && q.dps ? pp(q.dps / last.price, 2) : "—", sub: q && q.dps ? `TTM 股利 $${fmt(q.dps)}` : "無配息" });
  if (m === "hl" && last.hl) cards.push({ g: "hl", k: "計算期間", v: `${last.hl.n} 年`, sub: "每 52 週一段的最高／最低價平均（週線高低點）" });
  $("cards").innerHTML = cards.map((c) => `<div class="card"><div class="k">${c.k}${c.g ? Q(c.g) : ""}</div><div class="v">${c.v}</div><div class="sub">${c.sub}</div></div>`).join("");
}

/** 綜合模式下的拆解表：每個方法算出多少、權重多少、數字怎麼來。 */
function drawBreakdown(res) {
  const box = $("breakdown");
  const last = res.rows.at(-1), q = last.q, P = last.P;
  if (!q) { box.innerHTML = ""; return; }
  if (state.m !== "mix") { box.innerHTML = `<p class="muted" style="margin-top:10px">拆解表在「綜合」方法下顯示；目前方法：${METHODS[state.m].name}。</p>`; return; }
  const w = TYPES[q.type].w;
  const nc = `${q.ncps >= 0 ? "＋每股淨現金" : "－每股淨負債"} $${fmt(Math.abs(q.ncps))}${q.ncCarried ? "（沿用前季）" : ""}`;
  const epsTxt = q.peak ? `正常化 EPS $${fmt(q.epsN)}` : `TTM EPS $${fmt(q.eps)}`;
  const basis = {
    pe: q.eps > 0 ? `${epsTxt} × 自己歷史本益比中位數 ${fmt(res.river.pe.bands[2], 1)}x` : `TTM EPS ${fmt(q.eps)} ≤ 0，無法使用`,
    ps: `每股營收 $${fmt(q.sps)} × 自己歷史 P/S 中位數 ${fmt(res.river.ps.bands[2], 1)}x`,
    peer: !last.peer ? "無同業資料" : last.peerBasis === "pe" ? `${epsTxt} × 同業本益比中位數 ${fmt(last.peer.pe, 1)}x（${last.peer.nPe} 家獲利同業）`
          : `每股營收 $${fmt(q.sps)} × 同業 P/S 中位數 ${fmt(last.peer.ps, 2)}x（${last.peer.nPs} 家）`,
    dcf: P.base > 0 ? `每股 FCF 基準 $${fmt(P.base)}（每股營收 × 近 12 季「FCF − 股權激勵」利潤率中位數 ${pp(q.fcfMarginAdj)}）；成長 ${pp(P.g)} 遞減至 3%；折現率 ${pp(P.r)}；${nc}`
                    : `扣除股權激勵後的 FCF 利潤率 ${pp(q.fcfMarginAdj)} ≤ 0，無法使用（未扣時為 ${pp(q.fcfMargin)}）`,
    ddm: q.dps > 0 ? `TTM 股利 $${fmt(q.dps)}；股利成長 ${pp(P.gd)}；折現率 ${pp(P.r)}` : "不配息，不適用",
  };
  const rows = ["pe", "ps", "peer", "dcf", "ddm"].map((k) => {
    const eff = w[k] && last.v[k] > 0 ? w[k] / last.wsum : 0;
    return `<tr><td>${METHODS[k].name}${Q(MQ[k])}</td><td>${last.v[k] != null ? "$" + fmt(last.v[k]) : "—"}</td>
      <td>${w[k] ? pp(w[k], 0) : "—"}</td><td><b>${eff ? pp(eff, 0) : "0%"}</b></td><td class="basis">${basis[k]}</td></tr>`;
  }).join("");
  const peakNote = q.peak ? `<p class="lede"><b>高峰盈餘已還原${Q("peak")}：</b>近四季 EPS $${fmt(q.eps)}（淨利率 ${pp(q.nm)}、營收年增 ${pp(q.revYoy)}）明顯高於常態，
    本益比與同業倍數改用 每股營收 $${fmt(q.sps)} × 近 5 年淨利率中位數 ${pp(q.nmLong)} = 正常化 EPS $${fmt(q.epsN)}，避免把高峰盈餘乘上成長期倍數。</p>` : "";
  box.innerHTML = `<h2>綜合合理價怎麼算出來的${Q("mix")}</h2>
    <p class="lede">類型「${TYPES[q.type].name}」：${TYPES[q.type].why}。無法計算的方法，權重按比例分給其他方法（見「實際權重」）。</p>${peakNote}
    <div class="tbl-wrap"><table><thead><tr><th>方法</th><th>合理價</th><th>預設權重</th><th>實際權重</th><th>數字來源</th></tr></thead>
    <tbody>${rows}<tr><td><b>綜合</b></td><td><b>$${fmt(last.v.mix)}</b></td><td></td><td>100%</td><td class="basis">加權平均</td></tr></tbody></table></div>`;
}

/** F 分數明細（最新一季）。 */
function drawFscore(res) {
  const box = $("fscore");
  const q = res.rows.at(-1).q;
  if (!q) { box.innerHTML = ""; return; }
  const f = q.f;
  const mark = (v) => (v == null ? `<span class="muted">資料不足</span>` : v ? `<span class="ok">✓ 通過</span>` : `<span class="bad">✗ 未通過</span>`);
  box.innerHTML = `<h2>財報體質：Piotroski F 分數${Q("fscore")} ${f.score} / ${f.n}</h2>
    <p class="lede">9 項簡單檢查，拿最新一季（TTM）跟一年前比。7 分以上通常代表體質好且在改善，3 分以下要小心。這不是估值，而是判斷「財報數字值不值得相信、公司在變好還是變壞」。</p>
    <div class="tbl-wrap"><table><thead><tr><th>面向</th><th>檢查項目</th><th>結果</th></tr></thead><tbody>
    ${f.checks.map((c) => `<tr><td>${c[0]}</td><td class="basis">${autoQ(c[1])}</td><td>${mark(c[2])}</td></tr>`).join("")}
    </tbody></table></div>`;
}

/** 同業比較表：最新一季 + 最新股價。 */
function drawPeers() {
  const box = $("peers");
  if (!state.data.peers?.length) { box.innerHTML = `<p class="muted">沒有設定同業。</p>`; return; }
  const row = (tk, name, prices, quarters, self) => {
    const qs = [...quarters].sort((a, b) => a.end.localeCompare(b.end));
    const q = qs.at(-1), price = prices.at(-1)[1];
    const y1 = qs.filter((p) => Math.abs(years(p, q) - 1) <= 0.1).at(-1);
    const r = {
      tk, name, self, price, cap: price * q.shares,
      pe: q.eps > 0 ? price / q.eps : null, ps: q.sps > 0 ? price / q.sps : null,
      yoy: y1 && y1.revenue > 0 ? q.revenue / y1.revenue - 1 : null,
      gm: q.gross_profit != null && q.revenue > 0 ? q.gross_profit / q.revenue : null,
      om: q.op_income != null && q.revenue > 0 ? q.op_income / q.revenue : null,
      fm: q.fcf != null && q.revenue > 0 ? q.fcf / q.revenue : null,
    };
    r.r40 = r.yoy != null && r.fm != null ? r.yoy + r.fm : null;
    return r;
  };
  const d = state.data;
  const rows = [row(d.ticker, d.name, d.prices, d.quarters, true), ...d.peers.map((p) => row(p.ticker, p.name, p.prices, p.quarters, false))];
  const peersOnly = rows.slice(1);
  const medRow = { tk: "同業中位數", name: "", med: true };
  for (const k of ["pe", "ps", "yoy", "gm", "om", "fm", "r40"]) medRow[k] = median(peersOnly.map((r) => r[k]));
  const cell = (r, k, f) => `<td>${f(r[k])}</td>`;
  const tr = (r) => `<tr class="${r.self ? "self" : r.med ? "med" : ""}"><td>${r.tk} <span class="muted">${r.name}</span></td>
    <td>${r.price != null ? "$" + fmt(r.price) : ""}</td><td>${r.cap != null ? big(r.cap) : ""}</td>
    ${cell(r, "pe", (x) => (x == null ? "虧損" : fmt(x, 1) + "x"))}${cell(r, "ps", (x) => fmt(x, 2) + "x")}
    ${cell(r, "yoy", pp)}${cell(r, "gm", pp)}${cell(r, "om", pp)}${cell(r, "fm", pp)}${cell(r, "r40", pp)}</tr>`;
  box.innerHTML = `<h2>同業比較（最新一季 TTM）</h2>
    <p class="lede">同業名單寫在 <code>config/watchlist.json</code>。「Rule of 40」= 營收成長率 + FCF 利潤率，軟體業 ≥ 40% 視為優秀。市值以稀釋加權股數估算。</p>
    <div class="tbl-wrap"><table><thead><tr><th>公司</th><th>股價</th><th>市值${Q("cap")}</th><th>本益比${Q("pe")}</th><th>P/S${Q("ps")}</th><th>營收年增${Q("revenue")}</th><th>毛利率${Q("gm")}</th><th>營益率${Q("om")}</th><th>FCF 利潤率${Q("fcfm")}</th><th>Rule of 40${Q("r40")}</th></tr></thead>
    <tbody>${rows.map(tr).join("")}${tr(medRow)}</tbody></table></div>`;
}

function drawTable() {
  const qs = [...state.qs].reverse();
  $("qtbl").innerHTML = `<thead><tr><th>季末</th><th>申報日${Q("filed")}</th><th>營收 TTM${Q("ttm")}</th><th>營收年化成長</th><th>淨利 TTM${Q("netincome")}</th><th>EPS${Q("eps")}</th><th>FCF TTM${Q("fcf")}</th><th>股權激勵 TTM${Q("sbc")}</th><th>淨現金${Q("netcash")}</th><th>營益率(12季中位)${Q("om")}</th><th>F 分數${Q("fscore")}</th><th>類型${Q("type")}</th></tr></thead><tbody>` +
    qs.map((q) => `<tr><td>${q.end}</td><td>${q.filed}</td><td>${big(q.revenue)}</td><td>${pp(q.revCagr)}</td>
      <td class="${q.net_income < 0 ? "bad" : ""}">${big(q.net_income)}</td><td class="${q.eps < 0 ? "bad" : ""}">${fmt(q.eps)}</td>
      <td class="${q.fcf < 0 ? "bad" : ""}">${big(q.fcf)}</td><td>${big(q.sbc)}</td>
      <td class="${q.net_cash < 0 ? "bad" : ""}">${big(q.net_cash)}${q.ncCarried ? "*" : ""}</td><td>${pp(q.opMargin)}</td>
      <td class="${qClass(q.f)}">${q.f.n >= 5 ? `${q.f.score}/${q.f.n}` : "—"}</td><td>${TYPES[q.type].name}</td></tr>`).join("") + "</tbody>";
}

function drawParams(res) {
  const { m } = state;
  const last = res.rows.at(-1);
  const q = last.q;
  const d = state.data;
  const needs = { mix: ["g", "r", "gd"], dcf: ["g", "r"], ddm: ["gd", "r"], epv: ["r"] }[m] || [];
  const autoTxt = {
    g: `自動 = 近 ${fmt(q?.revCagrYrs, 1)} 年營收年化成長 ${pp(q?.revCagr)}（限 0～25%，10 年內遞減到 3%）`,
    r: `自動 = 無風險利率 ${pp(d.rf)} + β ${fmt(d.beta)} × 5%（限 7～12%）`,
    gd: `自動 = 近幾年股利年化成長 ${pp(q?.dpsCagr)}（不超過 r − 2%）`,
  };
  const label = { g: "營收/現金流成長率", r: "折現率", gd: "股利成長率" };
  const auto = { g: last.P?.g, r: last.P?.r, gd: last.P?.gd };
  let html = needs.filter((k) => k !== "gd" || state.qs.some((x) => x.dps > 0)).map((k) => `
    <div class="prow"><span class="pk">${label[k]}${Q({ g: "growth", r: "disc", gd: "gd" }[k])}</span>
      <span class="pv">${OVERRIDE[k] != null ? `<b class="mid">手動 ${pp(OVERRIDE[k])}</b>` : `<b>${pp(auto[k])}</b>`}</span>
      <span class="pa">${OVERRIDE[k] != null ? "（已覆寫自動值）" : autoTxt[k]}</span>
      <input type="number" step="0.5" placeholder="覆寫 %" data-k="${k}" value="${OVERRIDE[k] != null ? +(OVERRIDE[k] * 100).toFixed(2) : ""}">
    </div>`).join("");
  if (needs.length && Object.values(OVERRIDE).some((v) => v != null)) html += `<button id="reset" class="btn">全部恢復自動</button>`;
  $("params").innerHTML = html;
  $("params").style.display = html ? "" : "none";
  $("params").querySelectorAll("input").forEach((el) => (el.onchange = () => {
    OVERRIDE[el.dataset.k] = el.value === "" ? null : +el.value / 100;
    render();
  }));
  if ($("reset")) $("reset").onclick = () => { for (const k in OVERRIDE) OVERRIDE[k] = null; render(); };
}

/** 股價落點：對數刻度上的便宜／合理／昂貴三區＋目前股價與安全邊際買進價。 */
function drawGauge(res) {
  const box = $("gauge"), last = res.rows.at(-1), t = threePrices(res);
  const head = `<div class="g-price"><span class="k">最新股價${Q("price")}</span><b>$${fmt(last.price)}</b>${state.data.price_date ? `<span class="stale">美股 ${mdw(state.data.price_date)}收盤，非即時</span>` : `<span class="muted">${last.date} 當週</span>`}</div>`;
  if (!t) { box.innerHTML = head + `<p class="muted">此方法沒有三價區間${state.m === "epv" ? "，看右側卡片" : ""}。</p>`; return; }
  const buy = t.fair * state.mos;
  const vals = [t.cheap, t.exp, last.price, buy];
  const lo = Math.log(Math.min(...vals) * 0.85), hi = Math.log(Math.max(...vals) * 1.12);
  const x = (v) => `${(((Math.log(v) - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  const prem = last.price / t.fair - 1, [cls, vtext] = verdict(prem);
  const zone = last.price < t.cheap ? ["pos", "便宜區"] : last.price > t.exp ? ["neg", "昂貴區"] : ["mid", "合理區"];
  const est = last.q?.est ? `<p class="est-note"><b class="est">暫估</b>上市未滿一年、還沒有年報：近四季財報數字是用年初至今年化估算（季節性與一次性項目會讓結果偏差），首份年報公布後會自動改用實際數字。</p>` : "";
  box.innerHTML = head + est + `
    <div class="g-verdict"><span class="${zone[0]}">落在${zone[1]}</span>｜相對${METHODS[state.m].name === "綜合" ? "綜合" : ""}合理價 <b class="${cls}">${pct(prem)}</b> <span class="muted">${vtext}</span></div>
    <div class="g-bar">
      <div class="g-z g-cheap" style="left:0;width:${x(t.cheap)}"></div>
      <div class="g-z g-fair" style="left:${x(t.cheap)};width:calc(${x(t.exp)} - ${x(t.cheap)})"></div>
      <div class="g-z g-exp" style="left:${x(t.exp)};right:0"></div>
      ${state.mos < 1 ? `<div class="g-buy" style="left:${x(buy)}" title="買進參考價"></div>` : ""}
      <div class="g-now" style="left:${x(last.price)}"><span>$${fmt(last.price)}</span></div>
    </div>
    <div class="g-ticks">
      <span style="left:${x(t.cheap)}">便宜<br><b>$${fmt(t.cheap)}</b></span>
      <span style="left:${x(t.fair)}">合理${Q("fair")}<br><b>$${fmt(t.fair)}</b></span>
      <span style="left:${x(t.exp)}">昂貴<br><b>$${fmt(t.exp)}</b></span>
    </div>
    ${trap(res)}<div class="g-foot muted">三價 = ${t.how}${state.mos < 1 ? `｜買進參考價${Q("mos")}（合理價 × ${MOS_LABEL[state.mos]}）<b class="pos">$${fmt(buy)}</b>，股價${last.price <= buy ? "<b class=\"pos\">已低於</b>" : `還要跌 ${pp(1 - buy / last.price)} 才到`}` : ""}</div>`;
}
/** 價值陷阱警示（綜合模式）：合理價高出股價 30% 以上、F 分數 ≤ 4。 */
function trap(res) {
  const last = res.rows.at(-1), q = last.q;
  if (state.m !== "mix" || !isTrap(last)) return "";
  return `<div class="g-trap">⚠ <b>價值陷阱警示${Q("trap")}：看似便宜，體質轉弱。</b>合理價高出股價 ${pp(last.v.mix / last.price - 1, 0)}，但 F 分數只有 ${q.f.score} / ${q.f.n}；低股價可能反映市場預期獲利將回落，別只看合理價。</div>`;
}
const MOS_LABEL = { 1: "不打折", 0.95: "95 折", 0.9: "9 折", 0.85: "85 折", 0.8: "8 折", 0.7: "7 折" };

/** 方法小卡：每個方法的合理價與股價相對位置，點擊切換方法。 */
function drawTiles(res) {
  const last = res.rows.at(-1);
  const order = ["mix", "pe", "ps", "peer", "dcf", "ddm", "epv", "pb", "yld", "hl"];
  $("mtiles").innerHTML = order.map((k) => {
    const v = last.v[k];
    let main = "—", sub = "不適用";
    if (k === "epv" && v != null) { main = pp(1 - v / last.price, 0); sub = "為成長付費"; }
    else if (v > 0) { const p = last.price / v - 1; main = "$" + fmt(v, v < 100 ? 2 : 0); sub = `<span class="${verdict(p)[0]}">股價 ${pct(p, 0)}</span>`; }
    const off = k !== "epv" && !(v > 0);
    return `<button class="mt ${k === state.m ? "on" : ""} ${off ? "off" : ""} ${k === "mix" ? "mix" : ""}" data-m="${k}" ${off ? "disabled" : ""}>
      <span class="mn">${METHODS[k].name.replace(" (EPV)", "")}${Q(MQ[k])}${METHODS[k].ref ? '<i>參考</i>' : ""}</span><span class="mv">${main}</span><span class="ms">${sub}</span></button>`;
  }).join("");
  document.querySelectorAll("#mtiles .mt").forEach((b) => (b.onclick = () => { location.hash = `#/${state.t}/${b.dataset.m}`; }));
}

/** 頂部導覽：← 合理價、目前股票、◀ 上一檔／下一檔 ▶。順序沿用總覽當下的排序與篩選（sessionStorage），直接開網址時用設定檔順序。 */
function drawNav() {
  let order = [];
  try { order = JSON.parse(sessionStorage.getItem("sv.order") || "[]"); } catch (e) { /* 壞資料就用預設 */ }
  if (!order.includes(state.t)) order = state.tickers.map((t) => t.ticker);
  const i = order.indexOf(state.t), n = order.length;
  const cur = state.tickers.find((t) => t.ticker === state.t), name = cur?.name || "";
  const go = (k) => `#/${order[(i + k + n) % n]}${state.m && state.m !== "mix" ? "/" + state.m : ""}`;
  const res = state.lastRes, last = res?.rows.at(-1), t = res ? threePrices(res) : null;
  const prem = t && last ? last.price / t.fair - 1 : null;
  $("stocknav").innerHTML = `<a class="back" href="fair.html" aria-label="回合理價">← <span class="d-only">合理價</span></a>
    <span class="cur">${LOGO(cur || { ticker: state.t })}<b>${state.t}</b> <span class="muted">${name}</span></span>${FAV.button(state.t)}
    ${last ? `<span class="np m-only"><b>$${fmt(last.price)}</b>${prem != null ? `<span class="${verdict(prem)[0]}">${pct(prem, 0)}</span>` : ""}</span>` : ""}
    ${n > 1 ? `<span class="pn"><a href="${go(-1)}" title="上一檔（${order[(i - 1 + n) % n]}）">◀<span class="d-only"> ${order[(i - 1 + n) % n]}</span></a><span class="muted">${i + 1} / ${n}</span><a href="${go(1)}" title="下一檔（${order[(i + 1) % n]}）"><span class="d-only">${order[(i + 1) % n]} </span>▶</a></span>` : ""}`;
}

/** 長期持有檢查明細。 */
function drawHold() {
  const h = holdChecks(state.holdN);
  const mark = (v) => (v == null ? `<span class="muted">資料不足</span>` : v ? `<span class="ok">✓ 符合</span>` : `<span class="bad">✗ 不符合</span>`);
  $("hold").innerHTML = `<h2>長期持有檢查${Q("hold")} ${h.score} / ${h.n}
      <span class="seg" id="holdn">${[5, 10].map((n) => `<button data-n="${n}" class="${n === state.holdN ? "on" : ""}">${n === 5 ? "近期 5 年" : "長期 10 年"}</button>`).join("")}</span></h2>
    <p class="lede">參考台股 app 的「存股評估」改成美股門檻：適不適合長期抱著領息、等成長。和估值無關——便宜不代表值得長抱，反之亦然。</p>
    <div class="tbl-wrap"><table><thead><tr><th>項目</th><th>條件</th><th>目前</th><th>結果</th></tr></thead><tbody>
    ${h.checks.map((c) => `<tr><td>${c[0]}</td><td class="basis">${autoQ(c[1])}</td><td>${c[2]}</td><td>${mark(c[3])}</td></tr>`).join("")}
    </tbody></table></div>`;
  document.querySelectorAll("#holdn button").forEach((b) => (b.onclick = () => { state.holdN = +b.dataset.n; render(); }));
}

/** 下方分頁：一次只顯示一塊；隱藏中的圖表在切換顯示後要 resize。 */
function showPane() {
  const mob = MOBILE.matches;
  // 「概覽」「走勢」只有手機版是分頁；桌面上這兩塊永遠顯示，選中它們時退回「估值拆解」
  if (!mob && (state.pane === "ov" || state.pane === "chart")) state.pane = "bd";
  document.querySelectorAll("#subtabs button").forEach((b) => b.classList.toggle("on", b.dataset.p === state.pane));
  document.querySelectorAll("section[data-p]").forEach((sec) => (sec.hidden = sec.dataset.p !== state.pane));
  document.querySelectorAll("[data-mp]").forEach((el) => (el.hidden = mob && el.dataset.mp !== state.pane));
  // 隱藏時 echarts 量不到尺寸，顯示後要 resize
  if (state.pane === "mult" && state.charts.mult) state.charts.mult.resize();
  if ((!mob || state.pane === "chart") && state.charts.main) state.charts.main.resize();
  subtabEdge();
}
/** 寬表格在手機上變成一列一張卡：把表頭文字寫進每格的 data-label（CSS 用 ::before 顯示）。 */
function stackTables() {
  document.querySelectorAll("section[data-p] table").forEach((tb) => {
    const heads = [...tb.querySelectorAll("thead th")].map((th) => th.textContent.replace(/\?/g, "").trim());
    tb.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].forEach((td, i) => { if (heads[i]) td.dataset.label = heads[i]; }));
    tb.classList.add("stack");
  });
}
/** 下方分頁列在手機上會超出寬度：還沒捲到底時右側顯示漸層，提示可以往右滑。 */
function subtabEdge() {
  const el = $("subtabs");
  el.classList.toggle("more", el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
}

function render() {
  const { m } = state;
  document.querySelectorAll("#range button").forEach((b) => b.classList.toggle("on", +b.dataset.r === state.range));
  $("log").checked = state.log;
  $("method-desc").textContent = METHODS[m].desc;
  const res = compute();
  state.lastRes = res;
  drawNav();  // 手機頂部列要顯示股價與相對合理價，所以在 compute 之後畫
  $("mos").value = String(state.mos);
  drawGauge(res);
  drawTiles(res);
  drawParams(res);
  drawCards(res);
  drawHold();
  drawBreakdown(res);
  if (window.echarts) { drawMain(res); drawMult(res); }
  else EC.then(() => { if (state.lastRes === res) { drawMain(res); drawMult(res); showPane(); } });
  drawPeers();
  drawFscore(res);
  stackTables();
  showPane();
}

async function route() {
  const [, t, m] = location.hash.split("/");
  const tk = (t || state.tickers[0].ticker).toUpperCase();
  if (tk !== state.t) {
    $("status").textContent = `載入 ${tk}…`;
    // <head> 已預抓網址上的那檔就直接用（只用一次）；其餘照常下載
    const pre = window.SV_PRE?.hist?.t === tk ? window.SV_PRE.hist.r : null;
    if (pre) window.SV_PRE.hist = null;
    const r = state.tickers.some((x) => x.ticker === tk) ? await (pre || fetch(`data/history/${encodeURIComponent(tk)}.json${window.SV_Q || ""}`, window.SV_OPT || { cache: "no-cache" })) : null;
    if (!r?.ok) { $("status").textContent = `找不到 ${tk}`; return; }
    state.data = await r.json();
    state.qs = enrich(state.data.quarters);
    state.peerMed = peerMedians(state.data);
    state.t = tk;
    for (const k in OVERRIDE) OVERRIDE[k] = null;  // 換股票時覆寫值不沿用
    drawTable();
  }
  state.m = METHODS[m] ? m : "mix";
  const d = state.data;
  const peers = (d.peers || []).map((p) => p.ticker).join("、");
  $("status").textContent = $("status2").textContent = `${d.name}｜財報 ${state.qs[0].end} ~ ${state.qs.at(-1).end}｜同業 ${peers || "無"}｜資料建立於 ${d.built}`;
  render();
}

async function init() {
  state.tickers = (await (await (window.SV_PRE?.summary || fetch("data/summary.json" + (window.SV_Q || ""), window.SV_OPT || { cache: "no-cache" }))).json()).stocks;  // 追蹤清單＝總覽資料的順序
  $("mos").onchange = (e) => { state.mos = +e.target.value; render(); };
  if (MOBILE.matches) state.pane = "ov";  // 手機預設先看概覽
  document.querySelectorAll("#subtabs button").forEach((b) => (b.onclick = () => {
    state.pane = b.dataset.p; showPane();
    b.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (MOBILE.matches) scrollTo(0, 0);
  }));
  $("subtabs").addEventListener("scroll", subtabEdge, { passive: true });
  document.querySelectorAll("#range button").forEach((b) => (b.onclick = () => { state.range = +b.dataset.r; render(); }));
  $("log").onchange = (e) => { state.log = e.target.checked; render(); };
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => { Object.values(state.charts).forEach((c) => c.resize()); subtabEdge(); });
  // 跨過手機斷點（轉橫向、縮放視窗）：換排版並重畫（主圖圖例樣式要跟著換）
  MOBILE.addEventListener("change", () => { if (MOBILE.matches && state.pane === "bd") state.pane = "ov"; if (state.lastRes) render(); });
  route();
}
init();

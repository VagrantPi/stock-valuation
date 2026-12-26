// 行事曆頁：data/events.json 的總經與個股事件，月曆＋點日期看說明、這次結果、同類事件歷史反應。
// 網址：calendar.html#2026-12（月份）或 #2026-12-10（選取某天）

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pct = (x, d = 2) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : "") + (x * 100).toFixed(d) + "%");
const bp = (x) => (x == null ? "—" : (x > 0 ? "+" : "") + x.toFixed(1) + "bp");
const sign = (x) => (x == null ? "" : x > 0 ? "up" : x < 0 ? "down" : "");  // 股價漲跌：顏色跟著設定（台股／美股習慣）
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const TODAY = iso(new Date());

const SHORT = { fomc: "FOMC 利率", minutes: "FOMC 紀要", cpi: "CPI 通膨", nfp: "非農就業", gdp: "GDP", pce: "PCE 物價",
                earnings: "財報", exdiv: "除息", split: "拆分" };
const state = { doc: null, byDate: new Map(), month: null, sel: null, charts: [], group: {}, names: {} };

// 篩選：① 事件類型（固定三種）② 股票範圍：all 全部｜fav 我關注的｜g:分組｜pick 自選。存 localStorage「sv.cal」。
// 股票再多，這兩排也不會變長；要挑個股就開「選股票」抽屜。
const KIND = { macro: ["總經", "--s6"], earn: ["財報", "--s7"], div: ["除息", "--s2"] };
const kind = (e) => (e.scope === "macro" ? "macro" : e.type === "earnings" ? "earn" : "div");   // 除息與拆分同一類
const F = Object.assign({ kinds: { macro: true, earn: true, div: true }, range: "all", pick: [] },
  (() => { try { return JSON.parse(localStorage.getItem("sv.cal") || "{}"); } catch { return {}; } })());
const saveF = () => { try { localStorage.setItem("sv.cal", JSON.stringify(F)); } catch {} };

/** 顏色代表事件類型（不再每檔股票一色：股票一多顏色就會重複）。 */
const color = (e) => css(KIND[kind(e)][1]);
const scopeName = (s) => (s === "macro" ? "總經" : s);
const chipText = (e) => (e.scope === "macro" ? SHORT[e.type] : `${e.scope} ${SHORT[e.type]}`);
/** 目前範圍內的股票（Set）。 */
function inRange() {
  const all = state.doc.tickers;
  if (F.range === "fav") return new Set(all.filter((t) => FAV.has(t)));
  if (F.range === "pick") return new Set(F.pick.filter((t) => all.includes(t)));
  if (F.range.startsWith("g:")) return new Set(all.filter((t) => state.group[t] === F.range.slice(2)));
  return new Set(all);
}
let RANGE = new Set();
const visible = (e) => F.kinds[kind(e)] && (e.scope === "macro" || RANGE.has(e.scope));

// ── 月曆 ────────────────────────────────────────────────
function drawGrid() {
  const [y, m] = state.month.split("-").map(Number);
  $("title").textContent = `${y} 年 ${m} 月`;
  const first = new Date(y, m - 1, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());  // 週日開頭
  let html = ["日", "一", "二", "三", "四", "五", "六"].map((d) => `<div class="dow">${d}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (i === 35 && d.getMonth() !== m - 1) break;  // 只需 5 週時不畫第 6 週
    const k = iso(d);
    const evs = (state.byDate.get(k) || []).filter(visible);
    const cls = ["day", d.getMonth() !== m - 1 ? "out" : "", k === TODAY ? "today" : "", k === state.sel ? "sel" : ""].join(" ");
    html += `<div class="${cls}" data-d="${k}"><span class="n">${d.getDate()}</span>` +
      evs.map((e) => `<span class="chip ${k > TODAY ? "future" : ""}" style="${k > TODAY ? "color" : "background"}:${color(e)}" title="${esc(chipText(e))}">${esc(chipText(e))}</span>`).join("") +
      `</div>`;
  }
  $("grid").innerHTML = html;
  document.querySelectorAll(".day").forEach((el) => (el.onclick = () => {
    location.hash = el.dataset.d;
    // 手機上明細在月曆下方，點了日期自動捲過去
    if (matchMedia("(max-width: 720px)").matches) setTimeout(() => $("panel").scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }));
}

function redraw() { RANGE = inRange(); saveF(); drawFilters(); drawGrid(); drawUpcoming(); drawPanel(); }
// 切換淺色／深色：事件顏色是畫的時候讀 CSS 變數，所以整個重畫
addEventListener("sv:theme", () => { if (state.doc) redraw(); });

function drawFilters() {
  $("filters").innerHTML = Object.entries(KIND).map(([k, [name, c]]) =>
    `<button type="button" class="tg" data-k="${k}" aria-pressed="${!!F.kinds[k]}"><span class="sw" style="background:${css(c)}"></span>${name}</button>`).join("");
  const all = state.doc.tickers, fav = all.filter((t) => FAV.has(t)).length;
  const groups = [...new Set(all.map((t) => state.group[t]).filter(Boolean))];
  const opts = [["all", `全部股票（${all.length}）`], ["fav", `我關注的（${fav}）`],
    ...groups.map((g) => [`g:${g}`, `${g}（${all.filter((t) => state.group[t] === g).length}）`]),
    ...(F.range === "pick" ? [["pick", `自選（${RANGE.size}）`]] : [])];
  $("range").innerHTML = `<label for="rg">股票</label><select id="rg">${opts.map(([v, t]) => `<option value="${esc(v)}"${v === F.range ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
    <button type="button" class="pick" id="pickbtn">選股票…</button>
    ${F.range === "fav" && !fav ? `<span class="hint">還沒有關注的股票：在合理價或個股頁按星號</span>` : ""}`;
}

function drawUpcoming() {
  const next = state.doc.events.filter((e) => e.date >= TODAY && visible(e)).slice(0, 5);
  $("upcoming").innerHTML = "<span>接下來：</span>" + (next.length ? next.map((e) =>
    `<a data-d="${e.date}"><span class="sw" style="background:${color(e)}"></span> ${e.date.slice(5).replace("-", "/")} ${esc(chipText(e))}${e.estimated ? "（推算）" : ""}</a>`).join("") : "<span>目前的篩選範圍內沒有排定的事件</span>");
  document.querySelectorAll("#upcoming a").forEach((el) => (el.onclick = () => { location.hash = el.dataset.d; }));
}

// ── 選股票抽屜 ─────────────────────────────────────────────
function drawPicker() {
  const q = $("pk-q").value.trim().toLowerCase(), sel = RANGE;
  const hit = (t) => !q || t.toLowerCase().includes(q) || (state.names[t] || "").toLowerCase().includes(q);
  const byG = {};
  for (const t of state.doc.tickers) if (hit(t)) (byG[state.group[t] || "其他"] ||= []).push(t);
  $("pk-list").innerHTML = Object.entries(byG).map(([g, ts]) => `<h4>${esc(g)}</h4>` + ts.map((t) =>
    `<label><input type="checkbox" value="${esc(t)}"${sel.has(t) ? " checked" : ""}><b>${esc(t)}</b><span>${esc(state.names[t] || "")}</span>${FAV.button(t)}</label>`).join("")).join("")
    || `<p class="muted empty">找不到符合的股票</p>`;
}
function setPick(ts) { F.range = "pick"; F.pick = ts; redraw(); drawPicker(); }
function initPicker() {
  const dlg = $("picker");
  $("range").addEventListener("change", (e) => { if (e.target.id === "rg") { F.range = e.target.value; if (F.range !== "pick") F.pick = []; redraw(); } });
  $("range").addEventListener("click", (e) => { if (e.target.id === "pickbtn") { $("pk-q").value = ""; drawPicker(); dlg.showModal(); } });
  $("filters").addEventListener("click", (e) => { const b = e.target.closest(".tg"); if (b) { F.kinds[b.dataset.k] = !F.kinds[b.dataset.k]; redraw(); } });
  $("pk-q").addEventListener("input", drawPicker);
  $("pk-list").addEventListener("change", (e) => {
    const t = e.target.value, cur = new Set(RANGE);
    e.target.checked ? cur.add(t) : cur.delete(t);
    setPick(state.doc.tickers.filter((x) => cur.has(x)));
  });
  dlg.querySelector(".pk-acts").addEventListener("click", (e) => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === "all") { F.range = "all"; F.pick = []; redraw(); drawPicker(); }
    else if (a === "none") setPick([]);
    else { F.range = "fav"; F.pick = []; redraw(); drawPicker(); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });   // 點遮罩關閉
  FAV.onchange(() => { redraw(); if (dlg.open) drawPicker(); });
}

// ── 右側詳細 ─────────────────────────────────────────────
function reactText(e) {
  if (e.scope === "macro") {
    if (e.spx == null) return "";
    const when = e.react_date ? `${e.react_date.slice(5).replace("-", "/")}（下一個交易日）` : "當日";
    return `S&P 500${Q("sp500")} ${when} <b class="${sign(e.spx)}">${pct(e.spx)}</b>，10 年期殖利率${Q("tnx")} <b>${bp(e.tnx_bp)}</b>${Q("bp")}`;
  }
  if (e.stock == null) return "";
  if (e.type === "earnings") {
    const when = e.react_date && e.react_date !== e.date ? `隔一交易日（${e.react_date.slice(5).replace("-", "/")}）` : "當日";
    return `${e.scope} ${when} <b class="${sign(e.stock)}">${pct(e.stock)}</b>，同日 S&P 500 ${pct(e.spx)}`;
  }
  if (e.type === "exdiv") return `${e.scope} 當日 <b class="${sign(e.stock)}">${pct(e.stock)}</b>（理論跌幅 ${pct(e.theory)}），同日 S&P 500 ${pct(e.spx)}`;
  return `${e.scope} 當日 <b class="${sign(e.stock)}">${pct(e.stock)}</b>`;
}
const val = (e) => (e.scope === "macro" ? e.spx : e.stock);

function history(e) {
  return state.doc.events.filter((x) => x.type === e.type && x.scope === e.scope && x.date <= e.date && val(x) != null)
    .reverse();
}

function statLine(e) {
  const key = e.scope === "macro" ? e.type : `${e.type}:${e.scope}`;
  const s = state.doc.stats[key];
  if (!s) return "";
  const who = e.scope === "macro" ? "S&P 500" : e.scope;
  const ratio = s.normal_abs ? s.avg_abs / s.normal_abs : null;
  return `<div class="stat">2016 年以來 ${s.n} 次：${who} 當天平均波動${Q("vol")} <b>${pct(s.avg_abs).replace("+", "")}</b>，
    一般交易日 ${pct(s.normal_abs).replace("+", "")}${ratio ? `（約 <b>${ratio.toFixed(1)} 倍</b>）` : ""}；上漲比例 ${Math.round(s.up_ratio * 100)}%。</div>`;
}

function fomcByOutcome() {
  const g = { 升息: [], 降息: [], 不變: [] };
  for (const x of state.doc.events) if (x.type === "fomc" && x.spx != null && x.bp != null) g[x.bp > 0 ? "升息" : x.bp < 0 ? "降息" : "不變"].push(x.spx);
  const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  return `<div class="stat">依結果分：` + Object.entries(g).filter(([, a]) => a.length)
    .map(([k, a]) => `${k} ${a.length} 次，S&P 當日平均 <b class="${sign(avg(a))}">${pct(avg(a))}</b>`).join("；") +
    `。符合預期的決議通常已被市場消化，平均值接近 0 很正常；降息常發生在市場已出問題時（例：2020/3/16 緊急降息當天 S&P −12%），平均值會被少數極端日拉低。</div>`;
}

function histTable(e, rows) {
  if (!rows.length) return "";
  const head = e.type === "earnings" ? "<th>EPS 驚喜</th>" : "";
  return `<div class="tbl-wrap"><table><thead><tr><th>日期</th><th>結果</th>${head}<th>${e.scope === "macro" ? "S&P 500" : e.scope}</th>${e.scope === "macro" ? "<th>10 年債</th>" : ""}</tr></thead><tbody>` +
    rows.slice(0, 12).map((x) => `<tr><td>${x.date}</td><td class="l">${esc(x.label && x.type !== "fomc" ? x.label : x.result || "")}</td>` +
      (e.type === "earnings" ? `<td class="${x.surprise > 0 ? "ok" : x.surprise < 0 ? "bad" : ""}">${pct(x.surprise, 1)}</td>` : "") +
      `<td class="${sign(val(x))}">${pct(val(x))}</td>${e.scope === "macro" ? `<td>${bp(x.tnx_bp)}</td>` : ""}</tr>`).join("") +
    `</tbody></table></div>`;
}

function drawPanel() {
  state.charts.forEach((c) => c.dispose());
  state.charts = [];
  const d = state.sel;
  const evs = d ? (state.byDate.get(d) || []).filter(visible) : [];
  if (!d) { $("panel").innerHTML = `<p class="muted">點月曆上的任一天，查看當天事件。</p>`; return; }
  const title = `<h2 class="ph">${d}${d === TODAY ? "（今天）" : ""}</h2>`;
  if (!evs.length) { $("panel").innerHTML = title + `<p class="muted" style="margin-top:8px">這天沒有已追蹤的事件。</p>`; return; }
  const X = state.doc.explain;
  $("panel").innerHTML = title + evs.map((e, i) => {
    const ex = X[e.type];
    const future = e.date > TODAY || (e.result == null && val(e) == null);
    const who = e.scope === "macro" ? "" : `${state.doc.names[e.scope] || e.scope}｜`;
    const meta = [who + ex.name, e.sep ? "＊含經濟預測與點陣圖" : "", e.unscheduled ? "臨時會議" : "",
                  e.timing ? `${e.timing}公布` : "", e.estimated ? "日期依 BLS 規則推算" : "", e.label || ""].filter(Boolean).join("｜");
    const res = future
      ? `<div class="result">⏳ 預定事件，尚未發生${e.eps_est != null ? `。分析師預估 EPS ${e.eps_est}` : ""}${e.type === "exdiv" && e.dps ? `。每股股利 $${e.dps}` : ""}</div>`
      : `<div class="result">這次結果：${esc(e.result || "—")}<br><span class="sub">${reactText(e)}</span></div>`;
    const rows = history(e);
    return `<div class="ev"><span class="tag" style="background:${color(e)}">${esc(scopeName(e.scope))}</span><b>${esc(SHORT[e.type])}</b>
      <div class="meta">${esc(meta)}</div>${res}
      <dl><dt>這是什麼</dt><dd>${esc(ex.what)}</dd><dt>為什麼會影響股價</dt><dd>${esc(ex.why)}</dd><dt>怎麼看</dt><dd>${esc(ex.how)}</dd></dl>
      ${statLine(e)}${e.type === "fomc" ? fomcByOutcome() : ""}
      ${e.type === "nfp" ? `<div class="stat muted">${esc(state.doc.notes.nfp)}</div>` : ""}
      ${e.type === "earnings" ? `<div class="scatter" id="sc${i}"></div>` : ""}
      ${rows.length ? `<dt class="muted" style="margin-top:12px">最近 ${Math.min(12, rows.length)} 次同類事件</dt>` : ""}${histTable(e, rows)}</div>`;
  }).join("");
  evs.forEach((e, i) => { if (e.type === "earnings") drawScatter(`sc${i}`, e); });
}

/** 財報：EPS 驚喜% vs 股價反應，看「超預期」是否真的會漲。 */
// echarts 約 1MB：只有畫財報散佈圖時才需要，第一次用到才載入
let EC = null;
const loadEC = () => (EC ||= new Promise((ok) => {
  const s = document.createElement("script"); s.src = "vendor/echarts.min.js"; s.onload = ok; document.head.append(s);
}));
function drawScatter(id, e) {
  if (!window.echarts) { loadEC().then(() => $(id) && drawScatter(id, e)); return; }
  const pts = state.doc.events.filter((x) => x.type === "earnings" && x.scope === e.scope && x.surprise != null && x.stock != null);
  if (pts.length < 4) { $(id).remove(); return; }
  const c = echarts.init($(id), null, { renderer: "canvas" });
  state.charts.push(c);
  const ink = css("--ink-mut"), grid = css("--grid");
  c.setOption({
    animation: false, grid: { left: 48, right: 12, top: 44, bottom: 34 },
    title: { text: `${e.scope} 歷次財報：EPS 驚喜 vs 股價反應`, textStyle: { color: ink, fontSize: 11, fontWeight: 500 }, left: 0, top: 0 },
    tooltip: { backgroundColor: css("--surface"), borderColor: css("--ring"), textStyle: { color: css("--ink"), fontSize: 11 },
               formatter: (p) => `${p.data[2]}<br>EPS 驚喜 ${pct(p.data[0] / 100, 1)}<br>股價 ${pct(p.data[1] / 100)}` },
    xAxis: { name: "EPS 驚喜 %", nameLocation: "middle", nameGap: 22, nameTextStyle: { color: ink, fontSize: 10 }, axisLabel: { color: ink, fontSize: 10 },
             splitLine: { lineStyle: { color: grid, type: "dashed" } }, axisLine: { lineStyle: { color: css("--axis") } } },
    yAxis: { name: "股價 %", nameTextStyle: { color: ink, fontSize: 10 }, axisLabel: { color: ink, fontSize: 10 },
             splitLine: { lineStyle: { color: grid, type: "dashed" } } },
    series: [
      { type: "scatter", symbolSize: 7, data: pts.filter((x) => x.date !== e.date).map((x) => [x.surprise * 100, x.stock * 100, x.date]),
        itemStyle: { color: color(e), opacity: 0.75 } },
      { type: "scatter", symbolSize: 13, data: pts.filter((x) => x.date === e.date).map((x) => [x.surprise * 100, x.stock * 100, x.date + "（這次）"]),
        itemStyle: { color: css("--warn") } },
    ],
  });
}

// ── 路由 ────────────────────────────────────────────────
function route() {
  const h = location.hash.slice(1);
  if (/^\d{4}-\d{2}-\d{2}$/.test(h)) { state.sel = h; state.month = h.slice(0, 7); }
  else if (/^\d{4}-\d{2}$/.test(h)) { state.month = h; state.sel = null; }
  else { state.month = TODAY.slice(0, 7); state.sel = TODAY; }
  drawGrid();
  drawPanel();
}
function shiftMonth(n) {
  const [y, m] = state.month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  location.hash = iso(d).slice(0, 7);
}

async function init() {
  const r = await (window.SV_PRE?.events || fetch("data/events.json" + (window.SV_Q || ""), window.SV_OPT || { cache: "no-cache" }).catch(() => null));
  if (!r?.ok) { $("status").textContent = "載入失敗：請先執行 scripts/build_events.py"; return; }
  state.doc = await r.json();
  for (const e of state.doc.events) {
    if (!state.byDate.has(e.date)) state.byDate.set(e.date, []);
    state.byDate.get(e.date).push(e);
  }
  try {  // 分組與公司名：summary.json（同一份預快取）；讀不到就只有「全部／我關注的／自選」
    const rs = await (window.SV_PRE?.summary || fetch("data/summary.json" + (window.SV_Q || ""), window.SV_OPT || { cache: "no-cache" }));
    for (const x of (await rs.json()).stocks) state.group[x.ticker] = x.group;
  } catch {}
  state.names = state.doc.names || {};
  if (!F.kinds || typeof F.kinds !== "object") F.kinds = { macro: true, earn: true, div: true };
  RANGE = inRange();
  $("status").textContent = `資料建立於 ${state.doc.built}｜${state.doc.events.length} 個事件`;
  if (state.doc.warnings.length) $("notes").insertAdjacentHTML("beforeend", state.doc.warnings.map((w) => `<li class="bad">⚠ ${esc(w)}</li>`).join(""));
  $("prev").onclick = () => shiftMonth(-1);
  $("next").onclick = () => shiftMonth(1);
  $("today").onclick = () => { location.hash = TODAY; };
  drawFilters();
  drawUpcoming();
  initPicker();
  window.addEventListener("hashchange", route);
  route();
}
init();

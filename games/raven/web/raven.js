// 「渡鴉的預言」第 2 關的流程：聲明 → 開場 → 每年（布置 → 年度 → 年底）→ 關卡結束。規則在 raven-rules.js，毯子在 raven-weave.js，其他圖在 raven-ui.js。
import * as R from "./raven-rules.js";
import * as U from "./raven-ui.js";
import * as V from "./raven-weave.js";

const { esc, money } = U, $ = (id) => document.getElementById(id), KEY = "sv.raven";
const load = (n) => fetch(`raven/${n}.json${window.SV_Q}`, window.SV_OPT).then((r) => { if (!r.ok) throw new Error(n); return r.json(); });
const YEAR_MS = 12000, WALK = 0.22, NEAR_LIMIT = 0.7;
// 準備檔裡沒有的句子，全部暫定，等使用者審（清單在 TODO.md）
const DRAFT = {
  legal1: "數字都是遊戲設定，不代表真實的投資或保單。", title: "渡鴉的預言", start: "開始", skip: "跳過", again: "再看一次故事",
  story: ["老主人搬去南方了。從今天起，這座長屋歸你管。", "冬天總會出事：漁船破洞、斧頭崩口。修理都要花錢。", "把錢存進糧窖，出事時就有得用。", "也可以拿去養牛羊。會越生越多，也可能一夜變少。", "渡鴉說：「撐過十個冬天，存到夠過 {目標} 個月，就守住了。」"],
  hit: "出事了！先用今年賺的錢付。", split: "拉拉看：左邊存糧，右邊養牛羊。", lokiTip: "洛基勸你賣牛羊。要聽嗎？",
  ask: "去年剩下 {金額}，放哪裡？", safe: "安全，隨時能用", risky: "會變多，也會變少", mix: "左邊放糧窖，右邊放牛羊群", none: "今年沒有剩下的錢可以分。",
  enough: "夠過 {月數} 個月", quiet: "第 {年} 年：{事}　{變化}", learned: "這一局學到什麼",
  order: "付款順序：今年的餘錢、糧窖、賣牛羊、向霜巨人借。",
  byFlow: "今年的餘錢付 {金額}", byReserve: "糧窖付 {金額}", byHerd: "賣牛羊付 {金額}", byLoan: "霜巨人借 {金額}",
  byDue: "還差 {金額}，年底賣牛羊或借糧", left: "年底剩下 {金額}，明年年初分配", leftEnd: "年底剩下 {金額}，放進糧窖",
  cloth: "你織成的毯子", calm: "平安過冬", store: "動用了糧窖", held: "牛羊跌了，沒有賠錢賣", loss: "賠錢賣了牛羊", loan: "向霜巨人借了糧",
  tap: "點一下繼續", close: "關閉", copy: "複製紀錄", copied: "已複製", newGame: "這個網址用的是固定年表 {表}，已開新的一局。",
};

let cfg, C, T, copy, save, s, m;
const fill = (str, v = {}) => str.replace(/\{([^}]+)\}/g, (a, k) => (k in v ? v[k] : a));
const t = (id, v) => fill(T[id], v);
const d = (id, v) => fill(DRAFT[id], v);
const still = matchMedia("(prefers-reduced-motion: reduce)");
let canSave = true;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { canSave = false; } };
const announce = (x) => { $("live").textContent = x; };

/* ── 存檔與新局 ── */
function fresh(table) {
  save.s = R.newGame(C, table ? { level: 2, seed: 1223, weather: save.tables[table] } : { level: 2, seed: (Math.random() * 2 ** 31) | 0 });
  save.m = { table: table || null, at: new Date().toISOString(), played: [], lokiAt: {}, years: [], notes: [] };
}
const note = () => (m.years[s.year - 1] ||= { year: s.year, layoutMs: 0, toReserve: 0, toHerd: 0, fromReserve: 0, soldHerd: 0, lit: false, loki: null });

/* ── 抽屜與說話 ── */
let hold = 0;  // > 0 時年度停住
/** 開一個抽屜，等玩家按有 data-act 的按鈕；cancel＝點外面或 Esc 等於按哪個（沒給就不能關）。 */
function sheet(html, { cls = "", cancel, focus } = {}) {
  const el = $("dlg"); hold++;
  el.className = cls; el.innerHTML = html;
  el.querySelectorAll("canvas[data-k]").forEach((c) => V.swatch(c, c.dataset.k)); if (el.querySelector("#cloth")) V.cloth(el.querySelector("#cloth"), s.log.map(V.yearKind), R.years(s, C));
  if (el.querySelector("h2")) { el.querySelector("h2").id = "dlg-h"; el.setAttribute("aria-labelledby", "dlg-h"); }
  return new Promise((ok) => {
    const done = (act) => { el.onclick = el.oncancel = null; el.close(); hold--; ok(act); };
    el.oncancel = (e) => { e.preventDefault(); if (cancel) done(cancel); };
    el.onclick = (e) => { const b = e.target.closest("[data-act]"); if (b) done(b.dataset.act); else if (e.target === el && cancel) { const r = el.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) done(cancel); } };
    el.showModal(); el.scrollTop = 0; (el.querySelector(focus || ".go") || el.querySelector("button"))?.focus({ preventScroll: true });
  });
}
const btn = (act, label, cls = "b") => `<button class="${cls}" data-act="${act}">${esc(label)}</button>`;
/** 渡鴉說話，點任何地方換下一句（只用在存檔、版本的提醒）。 */
function say(lines) {
  hold++;
  const el = document.createElement("div"); el.id = "talk"; el.tabIndex = 0; el.setAttribute("role", "button"); $("rv").append(el);
  return new Promise((ok) => {
    let i = -1;
    const next = () => { if (++i >= lines.length) { el.remove(); hold--; return ok(); }
      el.innerHTML = `<div class="say">${esc(lines[i])}<div class="nx"><small>${esc(DRAFT.tap)} ▸</small></div></div>`; announce(lines[i]); };
    el.onclick = next; el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); } };
    next(); el.focus({ preventScroll: true });
  });
}

/* ── 封面與開場故事 ── */
/** 蓋滿遊戲區的一頁；draw 重畫織毯（視窗大小變了也會叫）。 */
function page(cls) {
  hold++; const el = document.createElement("div"); el.id = "intro"; el.className = cls; $("rv").append(el);
  let n = 0; const draw = () => { const cv = el.querySelector("canvas"); if (cv?.clientWidth) V.scene(cv, n, [U.ICON.漁船補破洞, U.ICON.斧頭崩口]); };
  addEventListener("resize", draw);
  return { el, show: (i, html) => { n = i; el.innerHTML = html; draw(); }, close: () => { removeEventListener("resize", draw); el.remove(); hold--; } };
}
function cover() {
  const p = page("cover");
  p.show(0, `<canvas aria-hidden="true"></canvas><div class="cap"><h2>${esc(DRAFT.title)}</h2><p class="warn">${esc(T.CM01.replace(" ⓘ", ""))}</p><p class="fine">${esc(DRAFT.legal1)}</p>${btn("go", DRAFT.start, "go")}${btn("more", T.CM02, "link")}</div>`);
  p.el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { p.el.onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "more") legal(DRAFT.close); else if (act === "go") { p.close(); ok(); } }; });
}
/** 五格故事：點畫面任何地方換下一格，可以跳過。 */
function story() {
  const p = page("story"), lines = DRAFT.story.map((x) => fill(x, { 目標: C.levels[2].goal_months })); p.el.tabIndex = 0; p.el.setAttribute("role", "button");
  return new Promise((ok) => {
    let i = -1;
    const done = () => { p.close(); ok(); };
    const next = () => { if (++i >= lines.length) return done();
      p.show(i + 1, `<canvas aria-hidden="true"></canvas><button class="skip">${esc(DRAFT.skip)}</button><div class="cap"><p>${esc(lines[i])}</p><div class="nx"><span aria-hidden="true">${lines.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</span><small>${esc(DRAFT.tap)} ▸</small></div></div>`); announce(lines[i]); };
    p.el.onclick = (e) => (e.target.closest(".skip") ? done() : next());
    p.el.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(); } else if (e.target === p.el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); } };
    next(); p.el.focus({ preventScroll: true });
  });
}

/* ── 教學：聚光燈 ── */
let endSpot = null;
const houseBox = () => { const r = $("map").getBoundingClientRect(), x = r.left + 65.5 * cell, y = r.top + P.ground * cell; return { left: x - 24 * cell, right: x + 24 * cell, top: y - 27 * cell, bottom: y + cell }; };
/** 每台裝置每一步只教一次：遊戲停住，只亮要看的地方。targets() 回傳元素或範圍；drag＝要真的拉過這條拉桿才過，其他點一下就過。 */
function teach(id, targets, { drag } = {}) {
  if (save.taught.includes(id)) return;
  save.taught.push(id); store(); hold++;
  const el = document.createElement("div"); el.id = "spot"; el.dataset.k = id;
  el.innerHTML = `<div class="dark"></div><div class="ring"></div><div class="tip">${esc(DRAFT[id])}${drag ? "" : `<small>${esc(DRAFT.tap)} ▸</small>`}</div><i class="arrow"></i>${drag ? '<b class="pull" aria-hidden="true"><span>◀</span><span>▶</span></b>' : ""}`;
  document.body.append(el); announce(DRAFT[id]);
  const q = (x) => el.querySelector(x), px = (e, o) => { for (const k in o) e.style[k] = o[k] + "px"; };
  const place = () => {
    const rs = targets().filter(Boolean).map((x) => (x.getBoundingClientRect ? x.getBoundingClientRect() : x)), rv = $("rv").getBoundingClientRect(), pad = 6;
    const l = Math.max(rv.left + 3, Math.min(...rs.map((r) => r.left)) - pad), r = Math.min(rv.right - 3, Math.max(...rs.map((r) => r.right)) + pad), t = Math.min(...rs.map((r) => r.top)) - pad, b = Math.max(...rs.map((r) => r.bottom)) + pad;
    q(".dark").style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`;
    px(q(".ring"), { left: l, top: t, width: r - l, height: b - t });
    const tip = q(".tip"); px(tip, { left: rv.left + 16, width: rv.width - 32 });
    const up = t - tip.offsetHeight - 20 > rv.top; px(tip, { top: up ? t - tip.offsetHeight - 18 : b + 18 });
    q(".arrow").className = "arrow " + (up ? "down" : "up"); px(q(".arrow"), { left: Math.max(rv.left + 34, Math.min(rv.right - 34, (l + r) / 2)) - 12, top: up ? t - 19 : b + 5 });
    if (drag) { const d = drag.getBoundingClientRect(); px(q(".pull"), { left: d.left + 15 + ((d.width - 30) * drag.value) / drag.max, top: d.top + d.height / 2 }); }
  };
  const key = (e) => { if (e.key === "Escape" || (!drag && (e.key === "Enter" || e.key === " "))) { e.preventDefault(); e.stopPropagation(); endSpot(); } };
  const tap = () => endSpot();
  endSpot = () => { endSpot = null; el.remove(); removeEventListener("resize", place); removeEventListener("keydown", key, true); removeEventListener("click", tap, true); drag?.removeEventListener("change", tap); hold--; };
  place(); addEventListener("resize", place); addEventListener("keydown", key, true);
  if (drag) { drag.addEventListener("change", tap); drag.focus({ preventScroll: true }); } else addEventListener("click", tap, true);
}

/* ── 固定區塊 ── */
let mapKey = "", P = null, cell = 3, lokiOn = false;
function drawMap() {
  const el = $("map"), herd = s.cur ? R.herdValue(s, s.cur.now) : R.herdValue(s);
  cell = el.clientWidth / V.COLS;
  const rows = Math.floor(el.clientHeight / cell), sheep = Math.min(8, Math.ceil(herd / 50000 - 1e-9)), sacks = Math.min(6, Math.ceil(s.reserve / (R.livingNow(s, C) / 4) - 1e-9));
  const key = [el.clientWidth, rows, s.year, s.log.length, sheep, sacks, lokiOn].join();
  if (key === mapKey) return;
  mapKey = key; P = V.plan(rows);
  if (!el.firstChild) {
    const wed = C.acc.find((a) => a.id === "wedding");
    el.innerHTML = `<canvas role="img" aria-label="${esc(T.SR01)}"></canvas><svg id="rv-tokens"></svg><div class="routes">${V.ROUTES.map((r, i) => { const sure = r.name === wed.route;
      return `<button class="route" data-r="${i}" style="--c:${V.YARN[r.c]};left:${((r.x + 0.5) / V.COLS) * 100}%" aria-label="${esc(sure ? t("SR10", { 路線: r.name, 意外: wed.name, 金額: money(wed.amount) }) : t("SR11", { 路線: r.name }))}"><span>${r.name}</span><b>${sure ? money(wed.amount) : "?"}</b></button>`; }).join("")}</div>`;
    el.querySelector(".routes").onclick = (e) => { const b = e.target.closest(".route"); if (b) showRoute(V.ROUTES[b.dataset.r].name); };
  }
  const loose = lokiOn && { x: 101, y: P.ground - 14, y1: P.ground, r: 34 };
  V.weave(el.querySelector("canvas"), V.mapGrid(rows, { wolf: (s.year - 1) / R.years(s, C), sheep, sacks, kinds: s.log.map(V.yearKind), total: R.years(s, C), loki: lokiOn }), loose);
  el.querySelectorAll(".route").forEach((b) => { b.style.top = P.sky * cell - 4 + "px"; });
}
/** 洛基亮起：黑影、織線鬆脫，脫線垂到按鈕。 */
function setLoki(on) {
  if (on === lokiOn) return;
  lokiOn = on; drawMap(); const o = $("rv").getBoundingClientRect(), b = $("loki")?.getBoundingClientRect();
  $("threads").innerHTML = on && b ? U.threads(b.left - o.left + 4, b.right - o.left - 4, $("map").offsetTop + (P.ground - 20) * cell, b.top - o.top) : "";
}
async function showRoute(name) {
  if (s.phase !== "layout") return;
  const list = C.acc.filter((a) => a.route === name);
  await sheet(`<h2>${esc(name)}</h2><ul>${list.map((a) => `<li>${U.icon(a.name)} <b>${esc(a.name)}</b> ${money(a.amount)}${a.foretold ? `（${esc(T.YS11)}）` : ""}<br>${esc(copy.accidents[a.name].line)}<br><span class="fine">${esc(copy.accidents[a.name].real)}</span></li>`).join("")}</ul>
    <p class="fine">${esc(T.YS42)}</p><div class="btns">${btn("x", DRAFT.close, "go")}</div>`, { cancel: "x" });
}
/** 上方與狀態列。年度中今年的餘錢照時間慢慢累計，月數才不會年初跳一大步。 */
function drawBars(k = 1) {
  const c = s.cur, living = R.livingNow(s, C) / 12, worth = R.netWorth(s, C) - (c ? c.flow * (1 - k) : 0);
  const mon = c ? Math.floor((worth / living) * 10 + 1e-9) / 10 : R.months(s, C);
  $("year").textContent = t("YS01", { 年: s.year, 總年: R.years(s, C) });
  const goal = C.levels[2].goal_months;
  $("months").innerHTML = `${esc(d("enough", { 月數: U.mon(mon) }))} <small>／目標 ${goal}</small><i><i style="width:${Math.max(0, Math.min(1, mon / goal)) * 100}%"></i></i>`;
  $("stat").innerHTML = `<div>糧窖<b>${U.wan(s.reserve)}</b></div>${s.units > 0 || s.log.some((y) => y.herdOpen > 0) ? `<div>牛羊群<b>${U.wan(c ? R.herdValue(s, c.now) : R.herdValue(s))}</b></div>` : ""}${s.debt > 0 ? `<div class="owe">欠霜巨人<b>${U.wan(s.debt)}</b></div>` : ""}`;
}
function showNote(text, bad) { const n = $("note"); n.textContent = text || ""; n.className = bad ? "bad" : ""; }

/* ── 布置 ── */
function preview() {
  const last = s.log.at(-1);
  if (s.debt > 0) return t("PV05", { 欠款: money(s.debt) });
  if (s.year === 1) return t("PV01", { 年: 1 });
  if (s.year === R.years(s, C)) return T.PV09;
  if (last.paid.reserve >= 10000) return t("PV04", { 去年動用: money(last.paid.reserve) });
  return s.year % 2 ? T.PV03 : T.PV02;
}
let toast = "";  // 平安的一年不跳結算單，改在下一年的布置畫面上方講一句
function layoutPhase() {
  const n = note(), pool0 = s.pool; let since = performance.now();
  $("rv").classList.remove("playing");
  // 第 1 年沒有錢可分：不停在這裡，直接開始
  if (s.year === 1) { n.pool = 0; R.startYear(s, C); store(); return Promise.resolve(); }
  const lastY = m.years.slice(0, s.year - 1).findLast((y) => y.toReserve + y.toHerd > 0), N = Math.ceil(pool0 / 1e4 - 1e-9);
  // 拉桿一格 1 萬，v＝放進糧窖幾格（拉到底＝全部）；預設照去年的比例，第一次放中間
  let v = lastY ? Math.round((N * lastY.toReserve) / (lastY.toReserve + lastY.toHerd)) : Math.round(N / 2);
  const part = () => { const r = v >= N ? pool0 : v * 1e4; return [r, pool0 - r]; };
  return new Promise((ok) => {
    const amounts = () => { const [r, h] = part(), el = $("mix"); $("mx-r").textContent = "+" + money(r); $("mx-h").textContent = "+" + money(h);
      el.style.setProperty("--p", (v / N) * 100 + "%"); el.setAttribute("aria-valuetext", `糧窖 ${money(r)}、牛羊群 ${money(h)}`); };
    const draw = () => {
      drawMap(); drawBars();
      if (!pool0) { $("panel").innerHTML = `<p class="wait">${esc(DRAFT.none)}</p>${btn("go", T.YS44, "go")}`; return; }
      $("panel").innerHTML = `<div class="hd">${esc(d("ask", { 金額: money(pool0) }))}</div>
        <div class="split"><p>糧窖 <b id="mx-r"></b><small>${esc(DRAFT.safe)}</small></p><p>牛羊群 <b id="mx-h"></b><small>${esc(DRAFT.risky)}</small></p></div>
        <input type="range" id="mix" min="0" max="${N}" step="1" value="${v}" aria-label="${esc(DRAFT.mix)}">${btn("go", T.YS44, "go")}`;
      $("mix").oninput = (e) => { v = +e.target.value; amounts(); }; amounts();
    };
    $("panel").onclick = (e) => {
      if (!e.target.closest('[data-act="go"]')) return;
      endSpot?.(); if (!document.hidden) n.layoutMs += performance.now() - since;
      const h = part()[1]; n.pool = pool0; if (h > 0) n.toHerd += R.move(s, C, "toHerd", h); n.toReserve += s.pool; $("panel").onclick = null;
      R.startYear(s, C); store(); ok();
    };
    document.onvisibilitychange = () => { if (document.hidden) { n.layoutMs += performance.now() - since; } else since = performance.now(); };
    draw(); showNote(s.debt > 0 || s.year === R.years(s, C) ? preview() : toast || preview()); toast = ""; redraw = draw;
    if (pool0) teach("split", () => [$("panel").querySelector(".split"), $("mix")], { drag: $("mix") });
  });
}
let redraw = () => {};

/* ── 這一年 ── */
const payText = (p, noFlow) => [["byFlow", noFlow ? 0 : p.flow], ["byReserve", p.reserve], ["byHerd", p.herd], ["byLoan", p.loan], ["byDue", p.due]].filter((x) => x[1] > 0).map(([k, x]) => d(k, { 金額: money(x) })).join("、");
let fast = false;
function yearPhase() {
  // 牛瘟那年先聽到消息，洛基才開口
  const c = s.cur, n = note(), at = Math.max(R.lokiTime(C, c.path) ?? 2, c.events.find((e) => e.type === "crash")?.t ?? 0), hadHerd = s.units > 0; n.lit = c.lit;
  let k = 0, paused = false, prev = 0, loki = c.lit ? "wait" : "off", left = LOKI_MS, noteTill = 0, raf;
  $("rv").classList.add("playing"); showNote("");
  // 沒養牛羊的年份不放行情圖（洛基也不會來）
  $("panel").innerHTML = `${hadHerd ? `<div class="mk"><div class="ch"><span id="mk-t"></span><div id="mk-c"></div></div><button id="loki" hidden disabled></button></div>` : ""}
    <ul id="feed" aria-label="${esc(T.YR12)}"></ul>
    <div class="ctl"><button class="b" id="pause"></button><button class="b" id="fast"></button></div>`;
  const feed = (x, bad) => { $("feed").insertAdjacentHTML("afterbegin", `<li class="${bad ? "bad" : ""}">${esc(x)}</li>`); announce(x); };
  const flash = (x, bad) => { showNote(x, bad); noteTill = k + 0.16; };
  const ctl = () => { $("pause").textContent = paused ? "▶ " + T.PS02 : T.YR21; $("fast").textContent = fast ? T.YR23 : "▶▶ 2倍"; $("fast").setAttribute("aria-pressed", fast); };
  const frame = () => {
    c.now = c.open * (1 + U_path(k)); drawMap(); drawBars(k);
    if (hadHerd) { $("mk-t").textContent = `牛羊群行情 ${U.trend(U_path(k))}`; $("mk-c").innerHTML = U.spark(c.path, k, m.lokiAt[s.year]); }
    const g = $("rv-tokens"); let html = "";
    c.events.forEach((ev, i) => {
      if (i < c.landed || ev.t - k > WALK || !ev.route || ev.type === "crash") return;
      const i2 = V.ROUTES.findIndex((r) => r.name === ev.route); if (i2 < 0) return;
      const p = still.matches ? 0.5 : 1 - (ev.t - k) / WALK, pt = V.roadAt(i2, p, P);
      html += `<g data-i="${i}" transform="translate(${(pt.x * cell).toFixed(1)} ${(pt.y * cell).toFixed(1)})">${U.token(ev.name, money(ev.amount))}</g>`;
    });
    g.innerHTML = html;
    if (noteTill && k > noteTill) { showNote(""); noteTill = 0; }
  };
  const U_path = (x) => R.pathAt(c.path, x);
  const lokiBtn = () => { const el = $("loki"), on = loki === "lit"; el.hidden = el.disabled = !on; el.className = on ? "lit" : "";
    el.innerHTML = on ? `${esc(T.LK00)}<em>${esc(T.LK00b)}</em><i style="transform:scaleX(${left / LOKI_MS})"></i>` : ""; setLoki(on); };
  const arrive = () => {
    const x = R.land(s, C), ev = x.ev;
    const pt = x.paid ? payText(x.paid, true) : "", hurt = !!pt && !!(x.paid.herd || x.paid.loan || x.paid.due);
    if (ev.type === "accident") feed(`${ev.name} −${money(ev.amount)}` + (pt ? `：${pt}` : ""), hurt);
    else if (ev.type === "crash") { feed(T.YR20, true); flash(T.YR09, true); }
    else if (ev.type === "income_loss") { feed(t("YR10", { 金額: money(ev.amount) }) + (pt ? `：${pt}` : ""), hurt); flash(t("YR10", { 金額: money(ev.amount) }), true); }
    else if (ev.type === "rebound") { feed(T.YE61); flash(T.YE61); }
    store();
  };
  return new Promise((ok) => {
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(100, now - (prev || now)); prev = now;
      if (hold || paused) return;
      k = Math.min(1, k + (dt / YEAR_MS) * (fast && loki !== "lit" ? 2 : 1));
      // 第 1 年第一件意外快到長屋時，停下來講一句
      if (s.year === 1 && !save.taught.includes("hit") && c.landed < c.events.length && c.events[c.landed].t - k < 0.02) { frame(); const i = c.landed; teach("hit", () => [$("rv-tokens").querySelector(`[data-i="${i}"]`), houseBox()]); return; }
      while (c.landed < c.events.length && c.events[c.landed].t <= k) arrive();
      if (loki === "wait" && k >= at) { loki = "lit"; announce(t("LK12", { p: U.pct(U_path(k)) })); lokiBtn(); teach("lokiTip", () => [$("loki")]); }
      else if (loki === "lit") { left -= dt; if (left <= 0) { loki = "off"; n.loki = "timeout"; lokiBtn(); } else $("loki").querySelector("i").style.transform = `scaleX(${left / LOKI_MS})`; }
      frame();
      if (k >= 1) finish();
    };
    const finish = () => { if (loki === "lit") n.loki = "timeout"; if (hadHerd) setLoki(false); cancelAnimationFrame(raf); document.onkeydown = null; $("panel").onclick = null; pauseGame = null; redraw = () => {}; R.settleYear(s, C); n.months = s.log.at(-1).months; store(); ok(); };
    const openLoki = async () => {
      const rel = U_path(k), price = c.open * (1 + rel), v = s.units * price, net = 1 - C.mkt.sell_fee, t0 = performance.now();
      const whisper = T["LK" + String(1 + ((Math.abs(s.seed) + s.year * 3) % 10)).padStart(2, "0")];
      const act = await sheet(`<h2>${esc(T.LK00)}</h2><p class="q">${esc(whisper)}</p><p class="big">${esc(t("LK14", { 金額: money(v), p: U.pct(rel) }))}</p>
        <div class="btns">${btn("half", t("LK16", { 金額: money(v * net / 2) }))}${btn("all", t("LK17", { 金額: money(v * net) }))}${btn("no", T.LK18)}</div>`, { cls: "loki", cancel: "no", focus: '[data-act="half"]' });
      n.loki = act; n.lokiMs = Math.round(performance.now() - t0); loki = "off"; lokiBtn();
      if (act !== "no") {
        m.lokiAt[s.year] = k; const r = R.lokiSell(s, C, act === "all" ? 1 : 0.5, rel);
        feed(t("YR18", { 一半或全部: act === "all" ? "全部" : "一半", 小額: money(r.got) }) + (r.loss ? `（${T.YR19}）` : "")); flash(T.TF08);
      }
      store(); frame();
    };
    pauseGame = () => { paused = true; ctl(); };
    const toggle = (id) => { if (id === "pause") paused = !paused; else fast = !fast; ctl(); };
    $("panel").onclick = (e) => { const id = e.target.closest("button:not(:disabled)")?.id; if (id === "loki") openLoki(); else if (id) toggle(id); };
    document.onkeydown = (e) => { if (hold) return; if (e.key === "Escape") toggle("pause"); else if (e.key.toLowerCase() === "f") toggle("fast"); };
    document.onvisibilitychange = () => { if (document.hidden) pauseGame?.(); };
    redraw = frame; ctl(); frame(); raf = requestAnimationFrame(tick);
  });
}
let pauseGame = null, LOKI_MS = 6000;

/* ── 重播 ── */
/** 這一局賣過的（被迫賠錢賣＝R1、按了洛基＝R2），各取第一次；至少要看得到隔年。 */
function sales() {
  const last = s.log.at(-1).year, out = [];
  const f = s.log.find((y) => y.forced?.loss), l = s.log.find((y) => y.loki);
  if (f && f.year < last) out.push(["R1", f, f.forced]);
  if (l && l.year < last) out.push(["R2", l, l.loki]);
  return out;
}
async function replay([kind, y, sale]) {
  const net = 1 - C.mkt.sell_fee, end = Math.min(y.year + 2, s.log.at(-1).year), pts = [[y.year - 1, sale.units * y.open * net]];
  for (let i = y.year; i <= end; i++) pts.push([i, sale.units * s.log[i - 1].price * net]);
  const v = pts.at(-1)[1], up = v > sale.got, k = kind === "R1" ? "R1" : up ? "R2" : "R2b";
  const vars = { 年: y.year, 金額: money(sale.got) }, two = end === y.year + 2;
  // RP108、RP205 的第二個 {金額} 是後來的價值，分兩段填
  const fillTwo = (id) => { let i = 0; return T[id].replace(/\{([^}]+)\}/g, (a, key) => (key === "年" ? y.year : i++ ? money(v) : money(sale.got))); };
  const alt = fillTwo(k === "R1" ? "RP108" : k === "R2" ? "RP205" : "RP213");
  if (!m.played.includes(kind)) { m.played.push(kind); store(); }
  const say1 = k === "R1" ? (up ? T.RP101 : T.RP102) : k === "R2" ? T.RP201 : T.RP211;
  await sheet(`<h2>${esc(t("RP002", { n: y.year }))}</h2><p class="q">${esc(say1)}</p>
    ${U.replayChart({ kind: k, year: y.year, at: k === "R1" ? 1 : m.lokiAt[y.year] ?? 0.5, got: sale.got, pts, alt: two ? alt : t("RP213", vars) }, { yearN: (n) => t("RP002", { n }), sold: T.RP103.replace("▼ ", "") })}
    <p><b>${esc(k === "R1" ? T.RP107 : k === "R2" ? T.RP204 : T.RP212)}${k === "R2" ? "<br>" + esc(t("RP203", { 金額: money(v - sale.got) })) : ""}</b></p>${up ? `<p class="fine">${esc(T.CM13)}</p>` : ""}
    <div class="btns">${btn("x", T.PS02, "go")}</div>`, { cls: "rp-" + k, cancel: "x" });
}

/* ── 年底 ── */
function fate(y) {
  if (s.bankrupt) return [t("YE27", { 欠款: money(y.debt) }), t("LE12", { 年: y.year })];
  if (y.debt >= C.eco.debt_limit * NEAR_LIMIT) return [t("YE27", { 欠款: money(y.debt) }), t("YE28", { 剩餘: money(Math.max(0, C.eco.debt_limit - y.debt)) })];
  if (y.paid.loan > 0) return [t("YE20", { 借款: money(y.paid.loan) }), t("YE21", { 欠款: money(y.debt), 利息: money(y.debt * C.eco.card_rate) })];
  if (y.forced) return [T.YE23, T.YE25];
  if (y.paid.reserve > 0) return [T.YE17, T.YE19];
  return [T.YE11];
}
/** 忍住洛基的那一年，和兩年後價錢回來時，渡鴉各誇一句。 */
function praise(y) {
  const held = s.log[y.year - 3];
  return y.lit && !y.loki && !y.forced ? T.LK19 : held?.lit && !held.loki && y.price >= held.open ? T.LK20 : "";
}
function detail(y) {
  const L = [t("YE38", { 金額: money(y.income) }).replace(/生活費 .*/, `生活費 ${money(y.living)}`)];
  if (y.incomeLoss) L.push(t("YE40", { 金額: money(y.incomeLoss) }));
  if (y.leaks.n) L.push(t("YE33", { n: y.leaks.n, 金額: money(y.leaks.amount) }));
  const p = payText(y.paid); if (p) L.push(p);
  if (y.herdOpen > 0) L.push(t(y.ret >= 0 ? "YE35" : "YE36", { p: U.pct(y.ret), 金額: money(Math.abs(y.loki ? y.herd + y.loki.got + (y.forced?.got || 0) - y.herdOpen : y.herdOpen * y.ret)) }));
  if (y.loki) L.push(t("YR18", { 一半或全部: y.loki.frac === 1 ? "全部" : "一半", 小額: money(y.loki.got) }));
  if (y.interest >= 50) L.push(t("YE37", { 金額: money(y.interest) }));
  if (y.debt > 0) L.push(t("YE44", { 欠款: money(y.debt), 小額: money(y.debtInterest) }));
  if (y.repaid) L.push(t("YE45", { 小額: money(y.repaid) }));
  if (y.pool > 0) L.push(d(s.phase === "over" ? "leftEnd" : "left", { 金額: money(y.pool) }));
  return L;
}
async function yearEnd() {
  const y = s.log.at(-1), before = s.log.at(-2)?.months ?? 0, goal = C.levels[2].goal_months, over = s.phase === "over";
  drawMap(); drawBars(); showNote("");
  const due = sales().find(([kind, x]) => !m.played.includes(kind) && x.year <= y.year - 2) || (over && sales().find(([kind]) => !m.played.includes(kind)));
  const tips = [];
  const once = (id, on) => { if (on && !m.notes.includes(id)) { m.notes.push(id); tips.push(T[id]); return true; } };
  once("TU2-11", y.forced); once("TF01", y.paid.loan > 0); once("TF04", y.repaid > 0);
  if (m.resumed) { tips.unshift(T.TF11); delete m.resumed; }
  const diff = Math.round((y.months - before) * 10) / 10, chg = diff ? (diff > 0 ? "▲" : "▼") + Math.abs(diff).toFixed(1) + " 個月" : "持平";
  const firstStore = y.paid.reserve > 0 && !m.notes.includes("store"); if (firstStore) m.notes.push("store");
  // 沒出事的一年不跳結算單
  if (!over && !due && !tips.length && !firstStore && !y.forced && !(y.debt > 0)) toast = praise(y) || d("quiet", { 年: y.year, 事: DRAFT[V.yearKind(y)], 變化: chg });
  else {
    await sheet(`<h2>${esc(t("YE01", { 年: y.year }))}</h2>${tips.map((x) => `<p class="card">${esc(x)}</p>`).join("")}<p class="q">${[...fate(y), praise(y)].filter(Boolean).map(esc).join("<br>")}</p>
      <p class="big">${esc(d("enough", { 月數: U.mon(y.months) }))} <small>${chg}　${esc(y.months >= goal ? t("YE43", { 目標: goal }) : "目標 " + goal)}</small></p>
      <details><summary>${esc(T.YE31)}</summary><ul>${detail(y).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${y.rebound ? `<p class="fine">${esc(T.CM13)}</p>` : ""}<p class="fine">${esc(T.CM10)}</p></details>
      <div class="btns">${btn("x", due ? T.YE51 : over ? T.YE53 : T.YE52, "go")}</div>`);
    if (due) await replay(due);
  }
  if (!over) R.nextYear(s);
  store();
}

/* ── 關卡結束 ── */
async function levelEnd() {
  const r = R.result(s, C), L = C.levels[2], ok = (x) => (x ? "✓" : "✗");
  if (!m.done) { m.done = true; save.records.push({ at: m.at, table: m.table, seed: s.seed, rules: cfg.version, months: r.months, stars: r.stars, years: m.years }); store(); }
  const avg = s.log.reduce((a, y) => a + y.ret, 0) / s.log.length;
  const luck = r.stars === 1 && !s.borrowedIn && !s.lossIn && R.reserveMonths(s, C) >= 3 && avg < C.mkt.mu;
  const why = [!r.one && t("LE12", { 年: s.year }), r.one && !r.two && t("LE11", { 月數: U.mon(Math.round((r.goal - r.months) * 10) / 10), 目標: r.goal }), s.borrowedIn && t("LE09", { 年: s.borrowedIn, 小額: money(s.log[s.borrowedIn - 1].paid.loan) }), s.lossIn && t("LE10", { 年: s.lossIn })].filter(Boolean);
  const rep = sales();
  const kinds = [...new Set(s.log.map(V.yearKind))];
  const act = await sheet(`<h2>${esc(t("LE01", { 關: 2, 關名: L.name }))}</h2><p class="stars" role="img" aria-label="${esc(r.stars ? t("LE02", { 星數: r.stars }) : T.LE03)}">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</p>
    <p class="big">${esc(r.months < 0 ? t("SR17", { 月數: U.mon(-r.months) }) : d("enough", { 月數: U.mon(r.months) }) + `（目標 ${r.goal}）`)}</p>
    <canvas id="cloth" role="img" aria-label="${esc(DRAFT.cloth + "：" + s.log.map((y) => t("RP002", { n: y.year }) + DRAFT[V.yearKind(y)]).join("、"))}"></canvas>
    <p class="keys">${kinds.map((k) => `<span><canvas data-k="${k}" aria-hidden="true"></canvas>${esc(DRAFT[k])}</span>`).join("")}</p>
    <ul><li>${ok(r.one)} ${esc(t("LE05", { 總年: L.years }))}</li><li>${ok(r.two)} ${esc(t("LE06", { 目標: r.goal }))}</li><li>${ok(!s.borrowedIn && !s.lossIn)} ${esc(T.LE07)}</li></ul>${why.map((x) => `<p>${esc(x)}</p>`).join("")}${luck ? `<p class="card"><b>${esc(T.RP901)}</b></p>` : ""}
    <details><summary>${esc(DRAFT.learned)}</summary>${luck ? `<p>${esc(T.RP902)}</p><p>${esc(t("RP903", { p: (avg * 100).toFixed(1).replace("-", "−") }))}；${esc(T.RP904)}</p>` : ""}
      ${rep.map(([k]) => btn(k, k === "R1" ? T.LE21 : T.LE22)).join("")}${copy.glossary.map((g) => `<div class="card"><b>${esc(g.term)}</b>（${esc(g.game)}）<p>${esc(g.text)}</p></div>`).join("")}
      <p class="fine">${esc(T.CM10)}</p>${btn("export", T.CR07)}</details>
    <div class="btns">${btn("again", T.LE29, "go")}</div>`);
  if (act === "again") return restart();
  if (act === "export") await exportLog(); else await replay(rep.find((x) => x[0] === act));
  return levelEnd();
}
const restart = () => { fresh(m.table); store(); location.reload(); return new Promise(() => {}); };

/* ── 選單、聲明、紀錄 ── */
async function exportLog() {
  const data = JSON.stringify({ game: "raven", exported: new Date().toISOString(), records: save.records, current: m.done ? null : { at: m.at, table: m.table, seed: s.seed, year: s.year, years: m.years } }, null, 1);
  for (let note = "";;) {
    const act = await sheet(`<h2>${esc(T.CR07)}</h2><p>${esc(T.CR08)}</p><p aria-live="polite">${esc(note)}</p><div class="btns">${btn("file", T.CR07, "go")}${btn("copy", DRAFT.copy)}${btn("x", DRAFT.close)}</div>`, { cancel: "x" });
    if (act === "x") return;
    if (act === "file") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = `raven-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return; }
    note = await navigator.clipboard.writeText(data).then(() => DRAFT.copied, () => T.ER06);
  }
}
const legal = (label) => sheet(`<h2>${esc(T.CM03)}</h2>${["CM04", "CM05", "CM06", "CM07", "CM08", "CM09"].map((id) => `<p>${esc(T[id])}</p>`).join("")}<p class="warn">${esc(T.CM01.replace(" ⓘ", ""))}</p><div class="btns">${btn("x", label, "go")}</div>`, { cancel: label === DRAFT.close ? "x" : undefined });
async function menu() {
  if ($("dlg").open) return;
  const act = await sheet(`<h2>${esc(T.PS01)}</h2><div class="btns">${btn("x", T.PS02, "go")}${btn("story", DRAFT.again)}${btn("rules", T.CM21)}${btn("legal", T.CM02)}${btn("export", T.CR07)}${btn("redo", T.PS03)}</div>`, { cancel: "x" });
  if (act === "rules") await sheet(`<h2>${esc(T.QR01)}</h2><ul>${[T.QR02, DRAFT.order, T.QR05, T.QR07, T.QR08, T.QR09, T.QR10, T.QR12, T.QR06].map((x) => `<li>${esc(x)}</li>`).join("")}</ul><div class="btns">${btn("x", DRAFT.close, "go")}</div>`, { cancel: "x" });
  if (act === "story") await story();
  if (act === "legal") await legal(DRAFT.close);
  if (act === "export") await exportLog();
  if (act === "redo" && (await sheet(`<h2>${esc(T.PS03)}</h2><p>${esc(T.PS05)}</p><div class="btns two">${btn("no", T.PS07)}${btn("yes", T.PS06)}</div>`, { cancel: "no" })) === "yes") restart();
}

/* ── 開始 ── */
async function main() {
  let tables;
  [cfg, copy, tables] = await Promise.all(["config", "copy", "tables"].map(load));
  T = copy.text; C = R.prepare(cfg);
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* 壞掉的存檔當沒有 */ }
  save = old && old.records ? old : { records: [] }; save.taught ||= [];
  const want = new URLSearchParams(location.search).get("table")?.toUpperCase(), table = want in tables ? want : null, first = [];
  Object.defineProperty(save, "tables", { value: tables, enumerable: false });
  if (!save.s || save.s.v !== R.VERSION) { if (save.s) first.push(T.ER04); fresh(table); }
  else if (table && save.m.table !== table) { fresh(table); first.push(d("newGame", { 表: table })); }
  s = save.s; m = save.m; store(); if (!canSave) first.push(T.ER05);
  $("menu").onclick = menu; $("cm").onclick = () => { if (!$("dlg").open) legal(DRAFT.close); };
  new ResizeObserver(() => redraw()).observe($("map"));
  document.documentElement.style.setProperty("--trim", `url(${V.trim()})`);
  drawMap(); drawBars(); $("panel").innerHTML = "";
  if (!save.story) { await cover(); await story(); save.story = true; store(); }
  if (first.length) await say(first);
  if (s.phase === "year") { R.settleYear(s, C); note().months = s.log.at(-1).months; m.resumed = true; store(); }
  for (;;) {
    if (s.phase === "layout") await layoutPhase();
    if (s.phase === "year") await yearPhase();
    if (s.phase === "settle" || (s.phase === "over" && !m.done)) await yearEnd();
    if (s.phase === "over") await levelEnd();
  }
}
main().catch((e) => { console.error(e); $("panel").innerHTML = `<p class="wait">畫面沒有載入成功。</p><button class="go" onclick="location.reload()">再試一次</button>`; });

// 「渡鴉的預言」第 2 關的流程：聲明 → 開場 → 每年（布置 → 年度 → 年底）→ 關卡結束。規則在 raven-rules.js，毯子在 raven-weave.js，其他圖在 raven-ui.js。
import * as R from "./raven-rules.js";
import * as U from "./raven-ui.js";
import * as V from "./raven-weave.js";

const { esc, money } = U, $ = (id) => document.getElementById(id), KEY = "sv.raven";
const load = (n) => fetch(`raven/${n}.json${window.SV_Q}`, window.SV_OPT).then((r) => { if (!r.ok) throw new Error(n); return r.json(); });
const YEAR_MS = 20000, WALK = 0.22, NEAR_LIMIT = 0.7;
// 準備檔裡沒有的句子，全部暫定，等使用者審（清單在 TODO.md）
const DRAFT = {
  first: "先過第一個冬天。年底剩下的錢，明年年初再來分。",
  order: "付款順序：今年的餘錢、糧窖、賣牛羊、向霜巨人借。",
  flowLeft: "今年餘錢還有 {金額}", byFlow: "今年的餘錢付 {金額}", byReserve: "糧窖付 {金額}", byHerd: "賣牛羊付 {金額}", byLoan: "霜巨人借 {金額}",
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
  save.m = { table: table || null, at: new Date().toISOString(), coach: !save.coached, played: [], lokiAt: {}, years: [], notes: [] };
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
let endTalk = null;
/** 渡鴉說話，點任何地方換下一句。open＝只蓋住地圖，下面的按鈕照樣能按。 */
function say(lines, { open = false, skip = false } = {}) {
  endTalk?.(); hold++;
  const el = document.createElement("div"); el.id = "talk"; el.className = open ? "open" : ""; el.tabIndex = 0; el.setAttribute("role", "button");
  if (open) el.style.height = $("map").offsetTop + $("map").offsetHeight + "px";
  $("rv").append(el);
  return new Promise((ok) => {
    let i = -1;
    const done = () => { if (!endTalk) return; endTalk = null; el.remove(); hold--; ok(); };
    const next = () => { if (++i >= lines.length) return done();
      el.innerHTML = `<div class="say">${esc(lines[i])}<div class="nx">${skip ? `<button class="skip">${esc(T.TU90)}</button>` : ""}<small>${esc(DRAFT.tap)} ▸</small></div></div>`; announce(lines[i]); };
    endTalk = done;
    el.onclick = (e) => { if (e.target.closest(".skip")) { m.coach = false; save.coached = true; store(); done(); } else next(); };
    el.onkeydown = (e) => { if (e.target === el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); } };
    next(); if (!open) el.focus({ preventScroll: true });
  });
}
/** 教學句：只在第一局、每句只講一次。 */
function coach(ids, opt = {}) {
  const key = ids.join();
  if (!m.coach || m.notes.includes(key)) return Promise.resolve();
  m.notes.push(key); store();
  return say(ids.map((id) => DRAFT[id] || T[id]), { skip: true, ...opt });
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
  $("months").innerHTML = `${esc(t("YS03", { 月數: U.mon(mon) }))} <small>／目標 ${C.levels[2].goal_months}</small>`;
  $("stat").innerHTML = `<div>糧窖<b>${U.wan(s.reserve)}</b></div><div>牛羊群<b>${U.wan(c ? R.herdValue(s, c.now) : R.herdValue(s))}</b></div><div class="${s.debt > 0 ? "owe" : ""}">欠霜巨人<b>${U.wan(s.debt)}</b></div>`;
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
function layoutPhase() {
  const n = note(), pool0 = s.pool; let since = performance.now();
  const lastY = m.years.slice(0, s.year - 1).findLast((y) => y.toReserve + y.toHerd > 0);
  $("rv").classList.remove("playing");
  return new Promise((ok) => {
    const spend = () => { if (!document.hidden) n.layoutMs += performance.now() - since; since = performance.now(); };
    const draw = () => {
      drawMap(); drawBars();
      if (s.year === 1) { $("panel").innerHTML = `<p class="wait">${esc(DRAFT.first)}</p>${btn("go", T.YS44, "go")}`; return; }
      const herd = R.herdValue(s), last = s.log.at(-1), one = (x) => (x > 0 && x < 9999.5 ? money(x) : "1 萬"), back = s.bought >= 1;
      $("panel").innerHTML = `<div class="hd"><span>${esc(s.pool || !pool0 ? t("YS14", { 金額: money(s.pool) }) : T.YS23)}</span>${lastY && s.year > 2 && s.pool ? btn("same", T.YS15, "b mini") : ""}</div>
      <div class="row"><p>${esc(t("YS18", { 金額: money(s.reserve) }))}<small>${esc(t("YS18b", { 月數: U.mon(R.reserveMonths(s, C)) }))}</small></p>
        ${b("r-", "−" + one(s.reserve), s.reserve >= 1)}${b("r+", "+" + one(s.pool), s.pool)}${b("r5", "+5 萬", s.pool >= 50000)}</div>
      <div class="row"><p>${esc(t("YS24", { 金額: money(herd) }))}<small>${last.herdOpen ? "去年 " + U.trend(last.ret) : "平均 8%（遊戲設定）"}</small></p>
        ${b(back ? "h-" : "sell", back ? T.YS26 : T.YS27, back || herd >= 1, back ? T.SR06 : T.SR07)}${b("h+", "+" + one(s.pool), s.pool)}${b("h5", "+5 萬", s.pool >= 50000)}</div>
      ${btn("go", s.pool ? t("YS45", { 金額: money(s.pool) }) : T.YS44, "go")}`;
    };
    const b = (act, label, on, aria) => `<button class="b" data-act="${act}" ${on ? "" : "disabled"} ${aria ? `aria-label="${esc(aria)}"` : ""}>${esc(label)}</button>`;
    // 一次搬 1 萬；不到 1 萬就全部搬
    const step = { "r-": ["fromReserve", 1e4], "r+": ["toReserve", 1e4], r5: ["toReserve", 5e4], "h-": ["undoHerd", 1e4], "h+": ["toHerd", 1e4], h5: ["toHerd", 5e4] };
    const track = (kind, x) => { if (kind === "undoHerd") n.toHerd -= x; else n[{ toReserve: "toReserve", fromReserve: "fromReserve", toHerd: "toHerd", sellHerd: "soldHerd" }[kind]] += x; };
    $("panel").onclick = async (e) => {
      const act = e.target.closest("[data-act]:not(:disabled)")?.dataset.act; if (!act) return;
      const had = !!endTalk; endTalk?.();
      if (act === "go") {
        spend(); n.pool = pool0; n.toReserve += s.pool; $("panel").onclick = null;
        R.startYear(s, C); store(); ok(); return;
      }
      if (act === "sell") {
        const loss = s.price * (1 - C.mkt.sell_fee) < s.basis / s.units - 1e-9;
        if ((await sheet(`<h2>${esc(T.YS27)}</h2><p>${esc(T.YS28)}</p>${loss ? `<p class="warn">⚠ ${esc(T.YS29)}</p>` : ""}<div class="btns two">${btn("no", T.CM20)}${btn("yes", T.YS30)}</div>`, { cancel: "no" })) !== "yes") return;
        track("sellHerd", R.move(s, C, "sellHerd", 1e4));
      } else if (act === "same") {
        const x = Math.round((s.pool * lastY.toHerd) / (lastY.toReserve + lastY.toHerd));
        track("toHerd", R.move(s, C, "toHerd", x)); track("toReserve", R.move(s, C, "toReserve", s.pool));
      } else track(step[act][0], R.move(s, C, ...step[act]));
      store(); draw();
      if (act === "h+" || act === "h5") coach(["TU2-3"], { open: true });
      $("panel").querySelector(`[data-act="${act}"]:not(:disabled)`)?.focus({ preventScroll: true });
      if (had) $("panel").querySelector(".go").blur();
    };
    document.onvisibilitychange = () => { if (document.hidden) { n.layoutMs += performance.now() - since; } else since = performance.now(); };
    draw(); showNote(preview()); redraw = draw;
    if (s.year === 1) coach(["TU2-1", "order", "TU2-5"]);
    else if (s.year === 2) coach(["TU2-2"], { open: true });
    else if (s.year === 3 && lastY) coach(["TF09"], { open: true });
  });
}
let redraw = () => {};

/* ── 這一年 ── */
const payText = (p) => [["byFlow", p.flow], ["byReserve", p.reserve], ["byHerd", p.herd], ["byLoan", p.loan], ["byDue", p.due]].filter((x) => x[1] > 0).map(([k, x]) => d(k, { 金額: money(x) })).join("、");
let fast = false;
function yearPhase() {
  // 牛瘟那年先聽到消息，洛基才開口
  const c = s.cur, n = note(), at = Math.max(R.lokiTime(C, c.path) ?? 2, c.events.find((e) => e.type === "crash")?.t ?? 0), hadHerd = s.units > 0; n.lit = c.lit;
  let k = 0, paused = false, prev = 0, loki = c.lit ? "wait" : "off", left = LOKI_MS, noteTill = 0, raf;
  $("rv").classList.add("playing"); showNote("");
  $("panel").innerHTML = `<div class="mk"><div class="ch"><span id="mk-t"></span><div id="mk-c"></div></div><button id="loki" disabled>${esc(T.LK00)}</button></div>
    <div class="feed-h"><span>${esc(T.YR12)}</span><span id="flow"></span></div><ul id="feed"></ul>
    <div class="ctl"><button class="b" id="pause"></button><button class="b" id="fast"></button></div>`;
  const feed = (x) => { $("feed").insertAdjacentHTML("afterbegin", `<li>${esc(x)}</li>`); announce(x); };
  const flash = (x, bad) => { showNote(x, bad); noteTill = k + 0.16; };
  const ctl = () => { $("pause").textContent = paused ? "▶ " + T.PS02 : T.YR21; $("fast").textContent = fast ? T.YR23 : "▶▶ 2倍"; $("fast").setAttribute("aria-pressed", fast); };
  const frame = () => {
    c.now = c.open * (1 + U_path(k)); drawMap(); drawBars(k);
    $("mk-t").textContent = hadHerd ? `牛羊群行情 ${U.trend(U_path(k))}` : T.YR11;
    $("mk-c").innerHTML = U.spark(c.path, k, m.lokiAt[s.year]);
    $("flow").textContent = d("flowLeft", { 金額: money(c.flow) });
    const g = $("rv-tokens"); let html = "";
    c.events.forEach((ev, i) => {
      if (i < c.landed || ev.t - k > WALK || !ev.route || ev.type === "crash") return;
      const i2 = V.ROUTES.findIndex((r) => r.name === ev.route); if (i2 < 0) return;
      const p = still.matches ? 0.5 : 1 - (ev.t - k) / WALK, pt = V.roadAt(i2, p, P);
      html += `<g transform="translate(${(pt.x * cell).toFixed(1)} ${(pt.y * cell).toFixed(1)})">${U.token(ev.name, money(ev.amount))}</g>`;
    });
    g.innerHTML = html;
    if (noteTill && k > noteTill) { showNote(""); noteTill = 0; }
  };
  const U_path = (x) => R.pathAt(c.path, x);
  const lokiBtn = () => { const el = $("loki"), on = loki === "lit"; setLoki(on); el.className = on ? "lit" : ""; el.disabled = !on;
    el.innerHTML = on ? `${esc(T.LK00)}<em>${esc(T.LK00b)}</em><i style="transform:scaleX(${left / LOKI_MS})"></i>` : esc(T.LK00); };
  const arrive = () => {
    const x = R.land(s, C), ev = x.ev;
    if (ev.type === "accident") feed(`${ev.name} ${money(ev.amount)}：${payText(x.paid)}`);
    else if (ev.type === "crash") { feed(T.YR20); flash(T.YR09, true); coach(["TU2-9"], { open: true }); }
    else if (ev.type === "income_loss") { const pt = payText(x.paid); feed(t("YR10", { 金額: money(ev.amount) }) + (pt ? `：${pt}` : "")); flash(t("YR10", { 金額: money(ev.amount) }), true); coach(["TU2-10"], { open: true }); }
    else if (ev.type === "rebound") { feed(T.YE61); flash(T.YE61); }
    store();
  };
  return new Promise((ok) => {
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(100, now - (prev || now)); prev = now;
      if (hold || paused) return;
      k = Math.min(1, k + (dt / YEAR_MS) * (fast && loki !== "lit" ? 2 : 1));
      while (c.landed < c.events.length && c.events[c.landed].t <= k) arrive();
      if (hadHerd && k > 0.04) coach(["TU2-6"], { open: true });
      if (loki === "wait" && k >= at && !endTalk) { loki = "lit"; announce(t("LK12", { p: U.pct(U_path(k)) })); lokiBtn(); coach(["TU2-7", "TU2-8"], { open: true }); }
      else if (loki === "lit") { left -= dt; if (left <= 0) { loki = "off"; n.loki = "timeout"; lokiBtn(); } else $("loki").querySelector("i").style.transform = `scaleX(${left / LOKI_MS})`; }
      frame();
      if (k >= 1) finish();
    };
    const finish = () => { setLoki(false); cancelAnimationFrame(raf); document.onkeydown = null; $("panel").onclick = null; pauseGame = null; redraw = () => {}; R.settleYear(s, C); n.months = s.log.at(-1).months; store(); ok(); };
    const openLoki = async () => {
      endTalk?.(); const rel = U_path(k), price = c.open * (1 + rel), v = s.units * price, net = 1 - C.mkt.sell_fee, t0 = performance.now();
      const whisper = T["LK" + String(1 + ((Math.abs(s.seed) + s.year * 3) % 10)).padStart(2, "0")];
      const act = await sheet(`<h2>${esc(T.LK00)}</h2><p class="q">${esc(whisper)}</p><p class="big">${esc(t("LK14", { 金額: money(v), p: U.pct(rel) }))}<br><small>${esc(t("LK15", { 金額: money(s.basis) }))}</small></p>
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
    document.onkeydown = (e) => { if ($("dlg").open || endTalk) return; if (e.key === "Escape") toggle("pause"); else if (e.key.toLowerCase() === "f") toggle("fast"); };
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
    <p class="fine">${esc(two ? T.RP104 : T.RP105)}：${money(v)}${k === "R2" ? `（${esc(T.RP202)}）　<b>${esc(t("RP203", { 金額: money(v - sale.got) }))}</b>` : ""}</p>
    <p><b>${esc(k === "R1" ? T.RP107 : k === "R2" ? T.RP204 : T.RP212)}</b></p><p class="fine">${esc(T.CM13)}</p><p class="fine">${esc(T.TF06)}</p>
    <div class="btns">${btn("x", T.PS02, "go")}</div>`, { cancel: "x" });
}

/* ── 年底 ── */
function fate(y, before) {
  const mon = { 月數: U.mon(y.months) }, near = Math.abs(y.months - before) <= 1, out = [];
  if (y.rebound) out.push(T.YE61);
  if (s.bankrupt) out.push(t("YE27", { 欠款: money(y.debt) }), t("LE12", { 年: y.year }));
  else if (y.debt >= C.eco.debt_limit * NEAR_LIMIT) out.push(T.YE26, t("YE27", { 欠款: money(y.debt) }), t("YE28", { 剩餘: money(Math.max(0, C.eco.debt_limit - y.debt)) }));
  else if (y.paid.loan > 0) out.push(t("YE20", { 借款: money(y.paid.loan) }), t("YE21", { 欠款: money(y.debt), 利息: money(y.debt * C.eco.card_rate) }), T.YE22);
  else if (y.forced) out.push(T.YE23, y.forced.loss ? t("YE24", mon) : t("YE12", mon), T.YE25);
  else if (y.paid.reserve > 0) out.push(T.YE17, t(near ? "YE18" : "YE12", mon), T.YE19);
  else { out.push(T.YE11, t("YE12", mon)); if (y.months > before) out.push(T.YE13); }
  if (y.lit && !y.loki && !y.forced) out.push(T.LK19);
  const held = s.log[y.year - 3];
  if (held?.lit && !held.loki && y.price >= held.open) out.push(T.LK20);
  return out;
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
  const once = (id, on) => { if (on && !m.notes.includes(id)) { m.notes.push(id); tips.push(T[id]); } };
  once("TU2-11", y.forced); once("TF01", y.paid.loan > 0); once("TF04", y.repaid > 0);
  if (m.resumed) { tips.unshift(T.TF11); delete m.resumed; }
  const diff = Math.round((y.months - before) * 10) / 10;
  await sheet(`<h2>${esc(t("YE01", { 年: y.year }))}</h2>${tips.map((x) => `<p class="card">${esc(x)}</p>`).join("")}<p class="q">${fate(y, before).map(esc).join("<br>")}</p>
    <p class="big">${esc(t("YE03", { 月數: U.mon(y.months) }))} <small>${diff ? (diff > 0 ? "▲" : "▼") + Math.abs(diff).toFixed(1) : "持平"}　${esc(y.months >= goal ? t("YE43", { 目標: goal }) : t("YE42", { 目標: goal }))}</small></p>
    <ul aria-label="${esc(T.YE31)}">${detail(y).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${y.rebound ? `<p class="fine">${esc(T.CM13)}</p>` : ""}<p class="fine">${esc(T.CM10)}</p>
    <div class="btns">${btn("x", due ? T.YE51 : over ? T.YE53 : T.YE52, "go")}</div>`);
  if (due) await replay(due);
  if (!over) R.nextYear(s);
  store();
}

/* ── 關卡結束 ── */
async function levelEnd() {
  const r = R.result(s, C), L = C.levels[2], ok = (x) => (x ? "✓" : "✗");
  if (!m.done) { m.done = true; save.coached = true; save.records.push({ at: m.at, table: m.table, seed: s.seed, rules: cfg.version, months: r.months, stars: r.stars, years: m.years }); store(); }
  const avg = s.log.reduce((a, y) => a + y.ret, 0) / s.log.length;
  const luck = r.stars === 1 && !s.borrowedIn && !s.lossIn && R.reserveMonths(s, C) >= 3 && avg < C.mkt.mu;
  const why = [!r.one && t("LE12", { 年: s.year }), r.one && !r.two && t("LE11", { 月數: U.mon(Math.round((r.goal - r.months) * 10) / 10), 目標: r.goal }), s.borrowedIn && t("LE09", { 年: s.borrowedIn, 小額: money(s.log[s.borrowedIn - 1].paid.loan) }), s.lossIn && t("LE10", { 年: s.lossIn })].filter(Boolean);
  const rep = sales();
  const kinds = [...new Set(s.log.map(V.yearKind))];
  const act = await sheet(`<h2>${esc(t("LE01", { 關: 2, 關名: L.name }))}</h2><p class="stars" role="img" aria-label="${esc(r.stars ? t("LE02", { 星數: r.stars }) : T.LE03)}">${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}</p>
    <p class="big">${esc(r.months < 0 ? t("SR17", { 月數: U.mon(-r.months) }) : t("LE04", { 月數: U.mon(r.months), 目標: r.goal }))}</p>
    <p class="cl"><b>${esc(DRAFT.cloth)}</b></p><canvas id="cloth" role="img" aria-label="${esc(s.log.map((y) => t("RP002", { n: y.year }) + DRAFT[V.yearKind(y)]).join("、"))}"></canvas>
    <p class="keys">${kinds.map((k) => `<span><canvas data-k="${k}" aria-hidden="true"></canvas>${esc(DRAFT[k])}</span>`).join("")}</p>
    <ul><li>${ok(r.one)} ${esc(t("LE05", { 總年: L.years }))}</li><li>${ok(r.two)} ${esc(t("LE06", { 目標: r.goal }))}</li><li>${ok(!s.borrowedIn && !s.lossIn)} ${esc(T.LE07)}</li></ul>${why.map((x) => `<p>${esc(x)}</p>`).join("")}
    ${luck ? `<div class="card"><b>${esc(T.RP901)}</b><p>${esc(T.RP902)}</p><p>${esc(t("RP903", { p: (avg * 100).toFixed(1).replace("-", "−") }))}；${esc(T.RP904)}</p></div>` : ""}
    ${rep.length ? `<p><b>${esc(T.LE17)}</b></p><div class="btns" style="position:static;margin:0 0 10px">${rep.map(([k]) => btn(k, k === "R1" ? T.LE21 : T.LE22)).join("")}</div>` : ""}
    <p><b>${esc(T.LE27)}</b></p>${copy.glossary.map((g) => `<div class="card"><b>${esc(g.term)}</b>（${esc(g.game)}）<p>${esc(g.text)}</p></div>`).join("")}
    <p class="fine">${esc(T.CM10)}</p><div class="btns two">${btn("export", T.CR07)}${btn("again", T.LE29, "go")}</div>`);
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
  const act = await sheet(`<h2>${esc(T.PS01)}</h2><div class="btns">${btn("x", T.PS02, "go")}${btn("rules", T.CM21)}${btn("legal", T.CM02)}${btn("export", T.CR07)}${btn("redo", T.PS03)}</div>`, { cancel: "x" });
  if (act === "rules") await sheet(`<h2>${esc(T.QR01)}</h2><ul>${[T.QR02, DRAFT.order, T.QR05, T.QR07, T.QR08, T.QR09, T.QR10, T.QR12, T.QR06].map((x) => `<li>${esc(x)}</li>`).join("")}</ul><div class="btns">${btn("x", DRAFT.close, "go")}</div>`, { cancel: "x" });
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
  save = old && old.records ? old : { records: [] };
  const want = new URLSearchParams(location.search).get("table")?.toUpperCase(), table = want in tables ? want : null, first = [];
  Object.defineProperty(save, "tables", { value: tables, enumerable: false });
  if (!save.s || save.s.v !== R.VERSION) { if (save.s) first.push(T.ER04); fresh(table); }
  else if (table && save.m.table !== table) { fresh(table); first.push(d("newGame", { 表: table })); }
  s = save.s; m = save.m; store(); if (!canSave) first.push(T.ER05);
  $("menu").onclick = menu; $("cm").onclick = () => { if (!$("dlg").open) legal(DRAFT.close); };
  new ResizeObserver(() => redraw()).observe($("map"));
  document.documentElement.style.setProperty("--trim", `url(${V.trim()})`);
  drawMap(); drawBars(); $("panel").innerHTML = "";
  if (!save.ack) { await legal(T.CM19); save.ack = true; store(); }
  if (first.length) await say(first);
  if (!save.opened) { await say([T.OP21, T.OP22, T.OP23]); save.opened = true; store(); }
  if (s.phase === "year") { R.settleYear(s, C); note().months = s.log.at(-1).months; m.resumed = true; store(); }
  for (;;) {
    if (s.phase === "layout") await layoutPhase();
    if (s.phase === "year") await yearPhase();
    if (s.phase === "settle" || (s.phase === "over" && !m.done)) await yearEnd();
    if (s.phase === "over") await levelEnd();
  }
}
main().catch((e) => { console.error(e); $("panel").innerHTML = `<p class="wait">畫面沒有載入成功。</p><button class="go" onclick="location.reload()">再試一次</button>`; });

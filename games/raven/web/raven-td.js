// 「渡鴉的預言」塔防版的畫面與流程。規則在 raven-td-rules.js，毯子在 raven-weave.js，意外圖示在 raven-ui.js。
import * as R from "./raven-td-rules.js";
import * as U from "./raven-ui.js";
import * as V from "./raven-weave.js";

const { esc } = U, C = R.CFG, $ = (id) => document.getElementById(id), KEY = "sv.raven-td", ROAD_C = ["b", "g", "f", "r"];
const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 1000px)"), fill = (str, v = {}) => str.replace(/\{([^}]+)\}/g, (a, k) => (k in v ? v[k] : a));
// 全部是新寫的句子，暫定，等使用者審（清單在 TODO.md）
const W = {
  title: "渡鴉的預言", start: "開始", skip: "跳過", tap: "點一下繼續", close: "關閉",
  warn: "教育用途，不構成投資或保險建議", legal1: "數字都是遊戲設定，不代表真實的投資或保單。", legalMore: "看完整說明",
  legal2: "錢、收益、保費和理賠都是為了好玩設定的數字，不是真實投資的報酬預測，也不是真實保單的條件。真實投資可能賺也可能賠。",
  story: ["老主人搬去南方了。從今天起，這座長屋歸你管。", "冬天總會出事：漁船破洞、斧頭崩口，沿著四條路找上門。", "在路邊蓋糧倉，就能把意外修好。可是存糧會用完。", "蓋牧場不會修意外，但是每年會生錢。", "渡鴉說：「空地和錢都不夠。先蓋什麼，你決定。撐過六個冬天！」"],
  name: { granary: "糧倉", ranch: "牧場", insure: "保險塔" }, real: { granary: "緊急預備金", ranch: "投資", insure: "保險" },
  role: { granary: "修好附近的意外，存糧會用完", ranch: `每年生 ${C.ranch.pay} 萬，不會修意外`, insure: `一年接住一次大意外，每年付 ${C.insure.fee} 萬` },
  up: "擴建", upRole: "修得快一倍，存糧多一倍", sell: "拆掉", sellRole: "空出這塊地", noMoney: "錢不夠",
  teach: { slot: "點這塊空地。", granary: "蓋糧倉，擋住今年的意外。", ranch: "新開放：牧場！每年會生錢。", insure: "會來一個大意外。新開放的保險塔能接住它。", up: "糧倉可以擴建了，點它看看。" },
  pick: "點地圖上的空地來蓋", go: "開始這一年", pause: "暫停", resume: "繼續", speed: "{n} 倍",
  first: "意外會從這四條路走過來。", hp: "糧倉拉住意外，數字歸零就修好了。", plague: "牛瘟來了，牧場今年不生錢。", unsure: "明年會補回多少，沒人知道。",
  back: { 1: "牧場恢復了，但去年少賺的沒補回來。", 2: "牧場恢復了，去年少賺的也補回來。", 3: "牧場大豐收，比去年少賺的還多。" }, noPromise: "真實投資不保證漲回來。",
  loki: "洛基的耳語", whisper: "牛羊都病了，還留著牧場做什麼？拆了換錢吧！", lokiYes: "全部拆掉，拿回 {n} 萬", lokiNo: "留著牧場",
  win: "你守住了長屋！", lose: "長屋沒守住", loseAt: "撐到第 {年} 年", again: "再玩一次", life: "現實中", pace: "遊戲裡的牧場賺得比真實投資快很多。",
};

let T, save, s, hold = 0, sel = -1, speed = 1, paused = false, floats = [], hov = -1, cell = 3, cols = V.COLS, P = null, mapKey = "";
const faster = () => { speed = (speed % 5) + 1; };  // 1→2→3→4→5 倍，再點回 1 倍
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 存不了就只玩這一次 */ } };
const announce = (x) => { $("live").textContent = x; };
const say = (x, bad) => { const n = $("note"); n.textContent = x || ""; n.className = bad ? "bad" : ""; if (x) announce(x); };
const btn = (act, label, cls = "b") => `<button class="${cls}" data-act="${act}">${esc(label)}</button>`;

/* ── 抽屜 ── */
function sheet(html, { cls = "", cancel } = {}) {
  const el = $("dlg"); hold++; el.className = cls; el.innerHTML = html;
  const h = el.querySelector("h2"); if (h) { h.id = "dlg-h"; el.setAttribute("aria-labelledby", "dlg-h"); }
  return new Promise((ok) => {
    const done = (act) => { el.onclick = el.oncancel = null; el.close(); hold--; ok(act); };
    el.oncancel = (e) => { e.preventDefault(); if (cancel) done(cancel); };
    el.onclick = (e) => { const b = e.target.closest("[data-act]"); if (b) done(b.dataset.act); else if (e.target === el && cancel && e.clientY < el.getBoundingClientRect().top) done(cancel); };
    el.showModal(); el.scrollTop = 0; el.querySelector("[data-act]")?.focus({ preventScroll: true });
  });
}
const legal = () => sheet(`<h2>${esc(T.CM03)}</h2>${[T.CM04, W.legal2, T.CM07, T.CM08, T.CM09].map((x) => `<p>${esc(x)}</p>`).join("")}<p class="warn">${esc(W.warn)}</p><div class="btns">${btn("x", W.close, "go")}</div>`, { cancel: "x" });

/* ── 封面與故事 ── */
function page(cls) {
  hold++; const el = document.createElement("div"); el.id = "intro"; el.className = cls; $("rv").append(el);
  let n = 0; const draw = () => { const cv = el.querySelector("canvas"); if (cv?.clientWidth) V.scene(cv, n, [U.ICON.漁船補破洞, U.ICON.斧頭崩口], C.years, wide.matches ? Math.max(100, Math.floor((cv.clientWidth / cv.clientHeight) * 108)) : undefined); };
  addEventListener("resize", draw);
  return { el, show: (i, html) => { n = i; el.innerHTML = html; draw(); }, close: () => { removeEventListener("resize", draw); el.remove(); hold--; } };
}
function cover() {
  const p = page("cover");
  p.show(0, `<canvas aria-hidden="true"></canvas><div class="cap"><h2>${esc(W.title)}</h2><p class="warn">${esc(W.warn)}</p><p class="fine">${esc(W.legal1)}</p>${btn("go", W.start, "go")}${btn("more", W.legalMore, "link")}</div>`);
  p.el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { p.el.onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "more") legal(); else if (act === "go") { p.close(); ok(); } }; });
}
function story() {
  const p = page("story"); p.el.tabIndex = 0; p.el.setAttribute("role", "button");
  return new Promise((ok) => {
    let i = -1; const done = () => { p.close(); ok(); };
    const next = () => { if (++i >= W.story.length) return done();
      p.show(i + 1, `<canvas aria-hidden="true"></canvas><button class="skip">${esc(W.skip)}</button><div class="cap"><p>${esc(W.story[i])}</p><div class="nx"><span aria-hidden="true">${W.story.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</span><small>${esc(W.tap)} ▸</small></div></div>`); announce(W.story[i]); };
    p.el.onclick = (e) => (e.target.closest(".skip") ? done() : next());
    p.el.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(); } else if (e.target === p.el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); } };
    next(); p.el.focus({ preventScroll: true });
  });
}

/* ── 教學：聚光燈，每台裝置每一步只教一次 ── */
/** target() 回傳要亮的元素；must＝一定要按到亮的地方才過，其他點一下就過。 */
function teach(id, target, must) {
  if (save.taught.includes(id) || !target()) return Promise.resolve();
  hold++; const el = document.createElement("div"); el.id = "spot"; el.dataset.k = id;
  el.innerHTML = `<div class="dark"></div><div class="ring"></div><div class="tip">${esc(W.teach[id])}${must ? "" : `<small>${esc(W.tap)} ▸</small>`}</div><i class="arrow"></i>`;
  document.body.append(el); announce(W.teach[id]);
  const q = (x) => el.querySelector(x), px = (e, o) => { for (const k in o) e.style[k] = o[k] + "px"; };
  const place = () => {
    const x = target(); if (!x) return; const g = x.getBoundingClientRect(), rv = $("rv").getBoundingClientRect(), l = g.left - 5, r = g.right + 5, t = g.top - 5, b = g.bottom + 5;
    q(".dark").style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`;
    px(q(".ring"), { left: l, top: t, width: r - l, height: b - t }); const tip = q(".tip"), w = Math.min(398, rv.width - 32); px(tip, { left: Math.max(rv.left + 16, Math.min(rv.right - 16 - w, (l + r - w) / 2)), width: w });
    const up = t - tip.offsetHeight - 20 > rv.top; px(tip, { top: up ? t - tip.offsetHeight - 18 : b + 18 });
    q(".arrow").className = "arrow " + (up ? "down" : "up"); px(q(".arrow"), { left: Math.max(rv.left + 34, Math.min(rv.right - 34, (l + r) / 2)) - 12, top: up ? t - 19 : b + 5 });
  };
  return new Promise((ok) => {
    const done = () => { save.taught.push(id); store(); el.remove(); removeEventListener("resize", place); removeEventListener("keydown", key, true); removeEventListener("click", tap, true); hold--; setTimeout(ok); };  // 晚一拍：讓這一下點擊先做完它的事
    const tap = (e) => { if (!must || target()?.contains(e.target)) done(); };
    const key = (e) => { if (!must && ["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); done(); } };
    place(); if (must) target().focus({ preventScroll: true }); addEventListener("resize", place); addEventListener("keydown", key, true); addEventListener("click", tap, true);
  });
}

/* ── 地圖 ── */
const pt = (r, y) => [(R.roadX(r, y) * cols / V.COLS + 0.5) * cell, V.tdY(y, P) * cell], at = (i) => [Math.round(R.SLOTS[i][0] * cols / V.COLS) * cell, V.tdY(R.SLOTS[i][1], P) * cell];
const seen = (i) => R.ROADS.filter((_, r) => { for (let y = 0; y < 100; y += 4) if (R.covers(i, r, y, C.granary.range)) return true; }).map((r) => r.name);
function drawMap() {
  const el = $("map"), W0 = el.clientWidth;
  // 桌面：格子放大到直的約 130 列，橫的多出來的格子讓路攤開
  cols = wide.matches ? Math.max(V.COLS, Math.floor(W0 / (el.clientHeight / 130))) : V.COLS; cell = W0 / cols; const rows = Math.floor(el.clientHeight / cell), sick = R.plagued(s);
  if (!el.firstChild) {
    el.innerHTML = `<canvas role="img" aria-label="四條路通到長屋，路邊有八塊空地"></canvas><svg id="fx" aria-hidden="true"></svg>${R.ROADS.map((r, i) => `<div class="road" data-r="${i}" style="left:${((r.pts[0][0] + 0.5) / V.COLS) * 100}%"></div>`).join("")}${R.SLOTS.map((_, i) => `<button class="slot" data-i="${i}"></button>`).join("")}`;
    el.onclick = (e) => { const b = e.target.closest(".slot"); if (e.target.closest("#pop")) return; if (b && +b.dataset.i !== sel) openPop(+b.dataset.i); else closePop(); };
    el.onpointerover = el.onpointerout = (e) => { if (e.pointerType !== "mouse") return; const b = e.type === "pointerover" && e.target.closest(".slot"); hov = b ? +b.dataset.i : -1; drawFx(); };
  }
  const key = [W0, cols, rows, sick, s.slots.map((b) => (b ? b.type + b.big : "")).join()].join();
  if (key !== mapKey) {
    mapKey = key; P = V.tdPlan(rows); V.weave(el.querySelector("canvas"), V.tdMap(rows, { roads: R.roadX, slots: R.SLOTS, built: s.slots, sick }, cols)); el.querySelectorAll(".road").forEach((b) => { b.style.top = wide.matches ? 7 * cell + 4 + "px" : ""; });
    el.querySelectorAll(".slot").forEach((b, i) => { const [x, y] = at(i), w = Math.max(44, 16 * cell), o = s.slots[i]; Object.assign(b.style, { left: x - w / 2 + "px", top: y - w / 2 + "px", width: w + "px", height: w + "px" });
      b.setAttribute("aria-label", `${o ? (o.big ? "擴建的" : "") + W.name[o.type] : "空地"} ${i + 1}，顧得到${seen(i).join("、")}`); });
  }
}
/** 渡鴉的預告：每條路還有幾件意外沒來。 */
function drawRoads() {
  document.querySelectorAll(".road").forEach((el, r) => { const w = s.foes.filter((f) => f.road === r && f.state === "wait"), n = w.filter((f) => !f.big).length, big = w.length - n;
    const h = `<span style="border-bottom:3px solid ${V.YARN[ROAD_C[r]]}">${R.ROADS[r].name}</span><div>${n ? `<b>${n} 件</b>` : ""}${big ? `<b class="big">大 ${big}</b>` : ""}</div>`; if (el.innerHTML !== h && el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } });
}
function drawFx() {
  let h = ""; const look = sel >= 0 ? sel : hov, z = wide.matches ? Math.max(1, cell / 3.6) : 1;  // z：桌面的格子大，意外也跟著放大
  if (look >= 0) for (let r = 0; r < 4; r++) { let seg = []; for (let y = 0; y <= 100; y += 2) { const on = R.covers(look, r, y, C.granary.range); if (on) seg.push(pt(r, y).map((v) => v.toFixed(1)).join(" ")); if ((!on || y === 100) && seg.length > 1) h += `<path class="reach" d="M${seg.join("L")}"/>`; if (!on) seg = []; } }
  s.slots.forEach((b, i) => { if (!b || b.type === "ranch") return; const [x, y] = at(i), w = 15 * cell, k = b.type === "granary" ? b.stock / R.full(b) : b.ready ? 1 : 0;
    h += `<path d="M${x - w / 2} ${y + 9.5 * cell}h${w}" stroke="#0B101B" stroke-width="7"/><path d="M${x - w / 2} ${y + 9.5 * cell}h${w * k}" stroke="${b.type === "granary" ? V.YARN.y : V.YARN.b}" stroke-width="5"/>`;
    if (b.on >= 0 && s.phase === "run" && s.foes[b.on]?.state === "walk") { const f = s.foes[b.on], [a, c] = pt(f.road, f.y), t = still.matches ? 0 : Math.sin(performance.now() / 90) * 8; h += `<path class="yarn" d="M${x} ${y}Q${(x + a) / 2 + t} ${(y + c) / 2 - 12 + t} ${a} ${c}"/>`; } });
  s.foes.forEach((f, i) => { if (f.state !== "walk") return; const [x, y] = pt(f.road, f.y); h += `<g data-f="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((f.big ? 1.15 : 0.78) * z).toFixed(2)})">${f.big ? `<path d="M-24 -22H24V22H-24Z" fill="${V.YARN.r}"/>` : ""}${U.token(R.ROADS[f.road].small, (f.big ? "大 " : "") + Math.ceil(f.hp))}</g>`; });
  const now = performance.now(); floats = floats.filter((f) => f.till > now); for (const f of floats) { const k = (f.till - now) / 1100; h += `<text class="float" x="${Math.max(44, Math.min($("map").clientWidth - 44, f.x))}" y="${f.y - (still.matches ? 14 : (1 - k) * 28)}" fill="${f.c}" opacity="${Math.min(1, k * 2)}">${esc(f.t)}</text>`; }
  $("fx").innerHTML = h;
}
const float = (x, y, t, c) => floats.push({ x, y, t, c, till: performance.now() + 1100 });
function drawPanel() {
  $("year").textContent = `第 ${s.year} 年／${C.years}`;
  const run = s.phase !== "plan", key = [s.money, s.house, run, paused, speed].join(); if ($("panel").dataset.k === key) return; $("panel").dataset.k = key;
  $("panel").innerHTML = `<div class="bar"><span>錢<b id="money">${s.money} 萬</b></span><span class="${s.house < C.house / 2 ? "low" : ""}" role="img" aria-label="長屋還有 ${s.house} 格，共 ${C.house} 格">長屋<span class="pips">${Array.from({ length: C.house }, (_, i) => `<i class="${i < s.house ? "" : "off"}"></i>`).join("")}</span></span></div>
    ${run ? `<div class="ctl"><button class="b" data-act="pause">${paused ? "▶ " + W.resume : "⏸ " + W.pause}</button><button class="b" data-act="fast" aria-label="速度 ${speed} 倍，點一下換下一段">▶▶ ${fill(W.speed, { n: speed })}</button></div>` : btn("go", W.go, "go")}`;
}
const draw = () => { drawMap(); drawRoads(); drawFx(); drawPanel(); };

/* ── 蓋東西：選單開著時遊戲停住 ── */
function closePop() { if (sel < 0) return; const i = sel; sel = -1; hold--; $("pop")?.remove(); document.querySelector(".slot.sel")?.classList.remove("sel"); draw(); document.querySelector(`.slot[data-i="${i}"]`)?.focus({ preventScroll: true }); }
function openPop(i) {
  if (s.phase === "over" || s.phase === "done") return; if (sel >= 0) closePop(); sel = i; hold++; draw();
  const b = s.slots[i], row = (act, name, price, role, on) => `<button data-b="${act}" ${on ? "" : "disabled"}><span>${esc(name)}</span><em>${esc(price)}</em><small>${esc(on || act === "sell" ? role : W.noMoney)}</small></button>`;
  const el = document.createElement("div"); el.id = "pop";
  el.innerHTML = b ? (b.type === "granary" && !b.big && s.year >= C.up.from ? row("up", W.up, C.up.cost + " 萬", W.upRole, R.canUp(s, i)) : "") + row("sell", `${W.sell}${W.name[b.type]}`, `+${R.refund(s, i)} 萬`, W.sellRole, true)
    : ["granary", "ranch", "insure"].filter((t) => s.year >= C[t].from).map((t) => row(t, `${W.name[t]}（${W.real[t]}）`, C[t].cost + " 萬", W.role[t], R.canBuild(s, i, t))).join("");
  $(wide.matches ? "shop" : "map").append(el); const [x, y] = at(i), m = $("map"), r = Math.max(22, 8 * cell) + 14, up = y - r > m.clientHeight - y - r;
  if (!wide.matches) { el.style.left = Math.max(4, Math.min(m.clientWidth - el.offsetWidth - 4, x - el.offsetWidth / 2)) + "px"; el.style.top = Math.max(2, Math.min(m.clientHeight - el.offsetHeight - 2, up ? y - r - el.offsetHeight : y + r)) + "px"; }
  document.querySelector(`.slot[data-i="${i}"]`).classList.add("sel"); el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  el.onclick = (e) => { const act = e.target.closest("button:not(:disabled)")?.dataset.b; if (!act) return;
    if (act === "sell") R.sell(s, i); else if (act === "up") R.upgrade(s, i); else R.build(s, i, act); if (s.phase === "plan") store(); closePop(); };
}

/* ── 一年 ── */
async function planYear() {
  floats = []; draw(); if (s.year === 1) say(W.first);
  if (R.plagued(s) && R.ranches(s).length && !s.asked) {
    s.asked = true; const n = R.ranches(s).reduce((a, i) => a + R.refund(s, i), 0);
    const act = await sheet(`<h2>${esc(W.loki)}</h2><p>${esc(W.plague + W.unsure)}</p><p class="q">「${esc(W.whisper)}」</p><div class="btns">${btn("yes", fill(W.lokiYes, { n }))}${btn("no", W.lokiNo)}</div>`, { cls: "loki" });
    if (act === "yes") R.lokiSell(s); store(); draw();
  }
  const slot = (i) => () => document.querySelector(`.slot[data-i="${i}"]`), empty = s.slots.indexOf(null), gran = s.slots.findIndex((b) => b?.type === "granary" && !b.big);
  if (s.year === 1 && !s.slots.some(Boolean)) { await teach("slot", slot(5), true); if (!save.taught.includes("granary") && sel === 5) await teach("granary", () => document.querySelector('#pop [data-b="granary"]'), true); }
  if (s.year === 2 && empty >= 0) await teach("ranch", slot(empty));
  if (s.year === 3) await teach("insure", () => document.querySelector(".road .big"));
  if (s.year === 4 && gran >= 0) await teach("up", slot(gran), true);
}
const runYear = () => new Promise((ok) => {
  store();  // 年度中離開，回來從這一年的年初重來
  R.start(s); paused = false; say(s.year === 1 && s.had.granary ? W.hp : ""); draw(); let prev = 0, acc = 0;
  const tick = (now) => {
    const dt = Math.min(100, now - (prev || now)) / 1000; prev = now;
    if (!hold && !paused) acc += dt * speed;
    while (acc >= 0.05 && s.phase === "run") { acc -= 0.05; for (const e of R.step(s, 0.05)) happen(e); }
    drawRoads(); drawFx(); drawPanel(); if (s.phase === "run") requestAnimationFrame(tick); else { closePop(); setTimeout(ok, 700); }
  };
  requestAnimationFrame(tick);
});
function happen(e) {
  const f = s.foes[e.i]; if (f) { const [x, y] = pt(f.road, Math.min(96, f.y));
    if (e.k === "fixed") float(x, y, "修好了", V.YARN.y);
    if (e.k === "covered") { float(x, Math.max(y, V.tdY(12, P) * cell), "保險接住了", V.YARN.b); say(`保險塔接住了大意外。今年的額度用完了。`); }
    if (e.k === "leak") { float(x, y, `長屋 −${e.d}`, "#F08A72"); say(`${f.big ? "大意外" : R.ROADS[f.road].small}走進長屋，少了 ${e.d} 格。`, true); } }
  if (e.k === "empty") { const [x, y] = at(e.n); float(x, y - 20, "存糧用完", "#F08A72"); }
}

/* ── 結束：[這一局發生什麼, 現實中怎麼做]，只講最要緊的一件 ── */
function lesson() {
  const a = s.stats, h = s.had, win = R.stars(s) > 0, n = (t) => s.slots.filter((b) => b?.type === t).length;
  const save = "先存幾個月的生活費，再拿多的錢投資。", big = "自己扛不起的大事，才交給保險。小事用預備金付。";
  const good = ["存糧、牛羊、保險塔，你三樣都有準備。", "預備金應付小事，保險扛大事，多的錢再投資。"];
  if (R.stars(s) === 3 && h.granary && h.ranch && h.insure && !s.sold) return good;
  if (!h.granary) return [h.ranch ? "你先投資，沒留預備金，一出事就撐不住。" : "你什麼都沒準備，一出事就撐不住。", save];
  if (!win && n("ranch") >= n("granary")) return ["你把錢多半拿去投資，預備金不夠，一出事就撐不住。", save];
  if (s.sold) return [`牛瘟時你把牧場全拆了${s.year > C.plague ? `，隔年少拿 ${s.sold * C.ranch.pay * s.rebound} 萬` : "，只拿回一半的錢"}。`, "跌的時候最想賣。先留好預備金，才不會被逼著賣。"];
  if (a.lostBig && !h.insure) return ["大意外一次就讓長屋少 3 格，你沒有保險塔。", big];
  if (!h.ranch) return ["你只存錢、沒投資，後面的錢不夠用。", "預備金存夠了，多的錢可以慢慢投資。"];
  if (a.lostBig > a.lostSmall) return ["大意外比保險塔接得住的還多，或是走了別條路。", "保險不會什麼都賠。買之前先看清楚賠什麼、賠幾次。"];
  if (a.lostSmall) return a.empty ? ["糧倉的存糧用完了，後面的意外擋不住。", "預備金用掉了，要記得補回來。"] : ["有些路糧倉顧不到，意外就溜進來。", "預備金要放在出事時馬上拿得到的地方。"];
  return good;
}
async function finish() {
  const n = R.stars(s), [what, life] = lesson(); if (!s.logged) { s.logged = true; save.records.push({ at: new Date().toISOString(), stars: n, year: s.year, house: s.house, had: s.had, loki: s.loki, stats: s.stats }); store(); }
  await sheet(`<h2>${esc(n ? W.win : W.lose)}</h2><p class="stars" role="img" aria-label="${n} 顆星">${"★".repeat(n)}${"☆".repeat(3 - n)}</p><p class="big">${esc(n ? `長屋剩 ${s.house} 格` : fill(W.loseAt, { 年: s.year }))}</p>
    <p class="q">${esc(what)}</p><div class="card"><b>${esc(W.life)}</b><p>${esc(life)}</p></div><p class="fine">${esc(W.pace + W.noPromise)}</p>
    <div class="btns">${btn("again", W.again, "go")}</div>`);
  fresh();
}
const fresh = () => { s = save.s = R.newGame(seedArg ?? (Math.random() * 2 ** 32) >>> 0); paused = false; floats = []; mapKey = ""; say(""); store(); };
const seedArg = new URLSearchParams(location.search).has("seed") ? +new URLSearchParams(location.search).get("seed") : null;

async function menu() {
  if (hold && sel < 0) return; closePop();
  const act = await sheet(`<h2>${esc(W.title)}</h2><div class="btns">${btn("x", W.resume, "go")}${btn("story", "再看一次故事")}${btn("legal", W.legalMore)}${btn("redo", "重來")}</div>`, { cancel: "x" });
  if (act === "story") await story(); if (act === "legal") await legal(); if (act === "redo") { fresh(); location.reload(); }
}
async function main() {
  T = (await fetch(`raven/copy.json${window.SV_Q}`, window.SV_OPT).then((r) => { if (!r.ok) throw new Error("copy"); return r.json(); })).text;
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* 壞掉的存檔當沒有 */ }
  save = old?.records && old.taught ? old : { records: [], taught: [] };
  if (save.s?.v === R.VERSION && save.s.phase === "plan" && seedArg == null) s = save.s; else fresh();
  $("shop").firstElementChild.textContent = W.pick; $("menu").onclick = menu; $("cm").onclick = () => { if (!$("dlg").open) legal(); }; document.documentElement.style.setProperty("--trim", `url(${V.trim()})`);
  let go = null; $("panel").onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "go") { closePop(); if (!hold) go?.(); } if (act === "pause") paused = !paused; if (act === "fast") faster(); drawPanel(); };
  document.onkeydown = (e) => { if ($("dlg").open || $("intro") || $("spot")) return; if (e.key === "Escape") { if (sel >= 0) closePop(); else if (s.phase === "run") paused = !paused; } else if (e.key.toLowerCase() === "f") faster(); else return; drawPanel(); };
  document.onvisibilitychange = () => { if (document.hidden && s.phase === "run") { paused = true; drawPanel(); } };
  new ResizeObserver(() => { const i = sel; closePop(); draw(); if (i >= 0) openPop(i); }).observe($("map"));
  draw(); if (!save.story) { await cover(); await story(); save.story = true; store(); }
  for (;;) {
    const wait = new Promise((ok) => { go = ok; }); await planYear(); await wait; go = null; await runYear();
    if (s.phase === "over") { await finish(); continue; }
    const a = R.nextYear(s); store();
    say(R.plagued(s) ? W.plague : a.back ? W.back[s.rebound] + W.noPromise : `薪水 +${a.salary}${a.ranch ? `、牧場 +${a.ranch}` : ""}${a.fee ? `、保費 −${a.fee}` : ""} 萬`, R.plagued(s));
  }
}
main().catch((e) => { console.error(e); $("panel").innerHTML = `<p class="wait">畫面沒有載入成功。</p><button class="go" onclick="location.reload()">再試一次</button>`; });

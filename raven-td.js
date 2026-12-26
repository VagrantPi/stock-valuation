// 「渡鴉的預言」塔防版的畫面與流程：封面 → 序章 → 地圖 → 每關（開場 → 每年 → 結束）。規則在 raven-td-rules.js，劇本在 raven-td-story.js，毯子在 raven-weave.js。
import * as R from "./raven-td-rules.js";
import * as U from "./raven-ui.js";
import * as V from "./raven-weave.js";
import * as T from "./raven-td-story.js";
import * as A from "./raven-td-sound.js";

const { esc } = U, C = R.CFG, $ = (id) => document.getElementById(id), KEY = "sv.raven-td", q = new URLSearchParams(location.search), seedArg = q.has("seed") ? +q.get("seed") : null;
const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 1000px)"), fill = (str, v = {}) => str.replace(/\{([^}]+)\}/g, (a, k) => (k in v ? v[k] : a));
// 介面上的字，暫定，等使用者審（清單在 TODO.md）；故事和結語在 raven-td-story.js
const W = {
  title: "渡鴉的預言", hook: "大寒冬會來。哪一年，沒有人知道。", start: "開始", skip: "跳過", tap: "點一下繼續", close: "關閉",
  warn: "教育用途，不構成投資或保險建議", legal1: "數字都是遊戲設定，不代表真實的投資或保單。", legalMore: "看完整說明", legalTitle: "關於渡鴉的預言",
  name: { granary: "糧倉", ranch: "牧場", pact: "互助盟約", comp: "賠償金互助", charm: "護身符", insure: "保險塔" }, real: { granary: "緊急預備金", ranch: "投資", pact: "醫療險", comp: "責任險", charm: "小額保險", insure: "保險" },
  role: { granary: "修好附近的意外，存糧會用完", ranch: "每年生 {n} 萬，不會修意外", insure: "接住意外，每年要付保費", pact: "接雪原的病倒，每年付 {n} 萬", comp: "接山路的誤傷，每年付 {n} 萬", charm: "接森林 1 件小事，每年付 {n} 萬" },
  fill: "補滿存糧", fillRole: "沒補的糧倉，只剩去年用剩的糧", filled: "存糧是滿的", free: "不用錢", easy: "普通", hard: "困難", move: "搬到別處", moveRole: "連糧食一起搬", moving: "點一塊空地，糧倉就搬過去。", noRoom: "沒有空地了", early: "年初才能補糧、搬糧倉", granaryPaid: "修好附近的意外，存糧用完要花錢補", saved: "付 {n} 萬", poor: "錢不夠，要 {n} 萬",
  up: "擴建", upRole: "修得快一倍，存糧多一倍", sell: "拆掉", sellRole: "空出這塊地", noMoney: "錢不夠", noReach: "這塊地顧不到{路}",
  teach: { busy: "今年會來的意外，都寫在路口。先看哪條路最忙。", save: "糧倉來不及修？點一下意外，付錢馬上修好。但是比先存糧貴很多。", shift: "忙的路每年不一樣！點糧倉，可以補糧，也可以搬家。", slot: "點這塊空地。", granary: "蓋糧倉，擋住今年的意外。", up: "糧倉可以擴建了，點它看看。", ranch: "新開放：牧場！每年會生錢。", insure: "這種大意外很難修。新的保險塔能接住它。", price: "東西變貴了，薪水也變多。早點蓋，比較便宜。" },
  pick: "點地圖上的空地來蓋", go: "開始這一年", pause: "暫停", resume: "繼續", speed: "{n} 倍", hp: "糧倉會拉住意外，慢慢修好。", noPromise: "真實投資不保證漲回來。", unsure: "之後會補回多少，沒人知道。",
  loki: "洛基的耳語", whisper: { herd: "牛羊都病了，還留著牧場做什麼？拆了換錢吧！", winter: "三個冬天都沒有收入喔。現在拆，至少拿得回一些。" }, bad: { herd: "牛瘟來了，牧場今年不生錢。", winter: "大寒冬來了，牧場三年不生錢。" }, lokiYes: "全部拆掉，拿回 {n} 萬", lokiNo: "留著牧場",
  win: "你守住了長屋！", lose: "長屋沒守住", loseAt: "撐到第 {年} 年", again: "再玩一次", retry: "再來一次", next: "繼續", home: "回地圖", redo: "重來這一關", life: "現實中", pace: "遊戲裡的牧場賺得比真實投資快很多。",
  map: "峽灣的五個冬天", play: "開始第 {n} 關", cont: "繼續第 {n} 關（第 {年} 年）", locked: "守住第 {n} 關就開放", drop: "第 {n} 關玩到一半。開始別關，那一局就不保留。", codex: "圖鑑", set: "設定", lock: "玩到第 {n} 關解鎖", lore: "神話與歷史", term: "理財名詞",
  soundOn: "聲音：開", soundOff: "聲音：關", story: "再看一次序章", wipe: "清除所有進度", wipeAsk: "星星和圖鑑都會清掉，不能復原。", wipeYes: "清除", cancel: "取消",
};

let save, s = null, snap = null, hold = 0, sel = -1, speed = 1, paused = false, floats = [], hov = -1, moving = -1, cell = 3, cols = V.COLS, P = null, mapKey = "", mapLevel = -1;
const L = () => R.rules(s), roadX = (r, y) => R.roadX(s.level, r, y), opened = () => (q.has("all") ? R.LEVELS.length - 1 : save.open);
const faster = () => { speed = (speed % 5) + 1; };  // 1→2→3→4→5 倍，再點回 1 倍
/** 存檔只記年初的樣子：年度中離開，回來從這一年的年初重來。 */
const store = () => { if (s?.phase === "plan") snap = JSON.stringify(s); try { localStorage.setItem(KEY, JSON.stringify({ ...save, s: snap && JSON.parse(snap) })); } catch { /* 存不了就只玩這一次 */ } };
const announce = (x) => { $("live").textContent = x; };
const say = (x, bad, sub) => { const n = $("note"); n.innerHTML = x ? `<span>${esc(x)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>` : ""; n.className = bad ? "bad" : ""; if (x) announce(x + (sub || "")); };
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
const legal = () => sheet(`<h2>${esc(W.legalTitle)}</h2>${T.LEGAL.map((x) => `<p>${esc(x)}</p>`).join("")}<p class="warn">${esc(W.warn)}</p><div class="btns">${btn("x", W.close, "go")}</div>`, { cancel: "x" });

/* ── 封面與故事 ── */
function page(cls) {
  hold++; const el = document.createElement("div"); el.id = "intro"; el.className = cls; $("rv").append(el);
  let pic = "cover"; const draw = () => { const cv = el.querySelector("canvas"); if (cv?.clientWidth) V.scene(cv, pic, U.ICON, wide.matches ? Math.max(100, Math.floor((cv.clientWidth / cv.clientHeight) * 108)) : undefined); };
  addEventListener("resize", draw);
  return { el, show: (name, html) => { pic = name; el.innerHTML = html; draw(); }, close: () => { removeEventListener("resize", draw); el.remove(); hold--; } };
}
function cover() {
  const p = page("cover");
  p.show("cover", `<canvas aria-hidden="true"></canvas><div class="cap"><h2>${esc(W.title)}</h2><p>${esc(W.hook)}</p><p class="warn">${esc(W.warn)}</p><p class="fine">${esc(W.legal1)}</p>${btn("go", W.start, "go")}${btn("more", W.legalMore, "link")}</div>`);
  p.el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { p.el.onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "more") legal(); else if (act === "go") { p.close(); ok(); } }; });
}
/** 一格一格講故事：點任何地方換下一格，可以跳過。 */
function tell(panels) {
  if (!panels.length) return Promise.resolve();
  const p = page("story"); p.el.tabIndex = 0; p.el.setAttribute("role", "button");
  return new Promise((ok) => {
    let i = -1; const done = () => { p.close(); ok(); };
    const next = () => { if (++i >= panels.length) return done(); const [who, text, pic] = panels[i]; if (i) A.play("page");
      p.show(pic, `<canvas aria-hidden="true"></canvas><button class="skip">${esc(W.skip)}</button><div class="cap" data-pic="${pic}"><b class="who">${esc(who)}</b><p>${esc(who ? `「${text}」` : text)}</p><div class="nx"><span aria-hidden="true">${panels.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</span><small>${esc(W.tap)} ▸</small></div></div>`); announce((who ? who + "：" : "") + text); };
    p.el.onclick = (e) => (e.target.closest(".skip") ? done() : next());
    p.el.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(); } else if (e.target === p.el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); } };
    next(); p.el.focus({ preventScroll: true });
  });
}
/** 只講一次的故事。 */
const once = async (id, panels) => { if (save.seen.includes(id)) return; await tell(panels); save.seen.push(id); store(); };

/* ── 峽灣地圖：選關卡。回傳第幾關，resume＝接著玩存檔那一局 ── */
const starText = (n) => "★".repeat(n) + "☆".repeat(3 - n);
function world() {
  hold++; const el = document.createElement("div"), mid = snap && JSON.parse(snap), top = opened(); el.id = "intro"; el.className = "world"; $("rv").append(el);
  let pick = mid ? mid.level : Math.min(top, save.stars.findIndex((n) => !n) < 0 ? top : save.stars.findIndex((n) => !n));
  el.innerHTML = `<div class="pic"><canvas aria-hidden="true"></canvas>${T.LEVELS.map((l, i) => `<button class="node" data-n="${i}" style="left:${V.NODES[i][0] * 100}%;top:${V.NODES[i][1] * 100}%"><b>${i > top ? "🔒" : i + 1}</b><span>${esc(l.name)}<small>${i > top ? "" : starText(save.stars[i])}</small></span></button>`).join("")}</div><div class="cap"></div>`;
  const draw = () => { const cv = el.querySelector("canvas"); if (cv.clientWidth) V.world(cv, top, save.stars[4] > 0); };
  const isMid = () => mid?.level === pick && (!R.LEVELS[pick].easy || mid.hard === !!save.mode);
  const card = () => { const l = T.LEVELS[pick], lock = pick > top, go = isMid(), mode = (hard, w, n) => `<button data-act="${hard ? "hard" : "easy"}" aria-pressed="${!!save.mode === hard}" aria-label="${w}，${n} 顆星">${w}　${starText(n)}</button>`;
    el.querySelectorAll(".node").forEach((b, i) => { b.classList.toggle("sel", i === pick); b.classList.toggle("lock", i > top); b.setAttribute("aria-label", `第 ${i + 1} 關 ${T.LEVELS[i].name}，${i > top ? fill(W.locked, { n: i }) : `${save.stars[i]} 顆星`}`); });
    el.querySelector(".cap").innerHTML = `<small class="ttl">${esc(W.map)}　★ ${save.stars.reduce((a, b) => a + b)}／15</small><h2>第 ${pick + 1} 關　${esc(l.name)}</h2><p>${esc(l.news)}</p><p class="fine">${mid && !go && !lock ? esc(fill(W.drop, { n: mid.level + 1 })) : `${R.LEVELS[pick].years} 個冬天・${esc(l.goal)}`}</p>
      ${R.LEVELS[pick].easy ? `<div class="mode">${mode(false, W.easy, save.stars[pick])}${mode(true, W.hard, save.hard[pick])}</div>` : ""}<button class="go" data-act="go" ${lock ? "disabled" : ""}>${esc(lock ? fill(W.locked, { n: pick }) : go ? fill(W.cont, { n: pick + 1, 年: mid.year }) : fill(W.play, { n: pick + 1 }))}</button><div class="two">${btn("codex", W.codex)}${btn("set", W.set)}</div>`; };
  addEventListener("resize", draw); card(); draw(); el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { el.onclick = async (e) => { const n = e.target.closest(".node"), act = e.target.closest("[data-act]")?.dataset.act; if (n) { pick = +n.dataset.n; card(); announce(el.querySelector(".cap").innerText); }
    if (act === "easy" || act === "hard") { save.mode = act === "hard"; store(); card(); el.querySelector(`[data-act="${act}"]`).focus({ preventScroll: true }); }
    if (act === "codex") await codex(); if (act === "set") await settings();
    if (act === "go") { removeEventListener("resize", draw); el.remove(); hold--; ok({ level: pick, resume: isMid() }); } }; });
}
function codex() {
  const got = opened() + 1, part = (lore) => `<h3>${esc(lore ? W.lore : W.term)}</h3>${T.CODEX.filter((c) => !!c.lore === lore).map((c) => (c.at > got ? `<p class="fine lockd">🔒 ${esc(fill(W.lock, { n: c.at }))}</p>` : `<details><summary>${esc(c.t)}<small>${esc(c.g)}</small></summary><p>${esc(c.x)}</p></details>`)).join("")}`;
  return sheet(`<h2>${esc(W.codex)}</h2>${part(false)}${part(true)}<div class="btns">${btn("x", W.close, "go")}</div>`, { cancel: "x", cls: "codex" });
}
async function settings() {
  for (;;) {
    const act = await sheet(`<h2>${esc(W.set)}</h2><div class="btns">${btn("sound", save.sound ? W.soundOn : W.soundOff)}${btn("story", W.story)}${btn("legal", W.legalMore)}${btn("wipe", W.wipe)}${btn("x", W.close, "go")}</div>`, { cancel: "x" });
    if (act === "sound") { save.sound = !save.sound; A.setSound(save.sound); store(); A.play("go"); }
    if (act === "story") { const el = $("intro"); if (el) { el.id = ""; el.hidden = true; } await tell(T.PROLOGUE); if (el) { el.id = "intro"; el.hidden = false; } } if (act === "legal") await legal();
    if (act === "wipe" && (await sheet(`<h2>${esc(W.wipe)}？</h2><p>${esc(W.wipeAsk)}</p><div class="btns two">${btn("x", W.cancel)}${btn("yes", W.wipeYes, "b red")}</div>`, { cancel: "x" })) === "yes") { localStorage.removeItem(KEY); location.reload(); return; }
    if (act === "x") return;
  }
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
const pt = (r, y) => [(roadX(r, y) * cols / V.COLS + 0.5) * cell, V.tdY(y, P) * cell], at = (i) => [Math.round(L().slots[i][0] * cols / V.COLS) * cell, V.tdY(L().slots[i][1], P) * cell];
/** 空地 i 顧得到哪幾條路（第幾條）；type 是保險塔時只看它管的那一條。 */
const reach = (i, type) => L().roads.flatMap((r, n) => { if (R.INSURE.includes(type) && C[type].on !== r.k) return []; for (let y = 0; y < 100; y += 4) if (R.covers(s.level, i, n, y)) return [n]; return []; });
function drawMap() {
  const el = $("map"), W0 = el.clientWidth;
  // 桌面：格子放大到直的約 130 列，橫的多出來的格子讓路攤開
  cols = wide.matches ? Math.max(V.COLS, Math.floor(W0 / (el.clientHeight / 130))) : V.COLS; cell = W0 / cols; const rows = Math.floor(el.clientHeight / cell), sick = R.plagued(s), l = L();
  if (mapLevel !== s.level) {
    mapLevel = s.level; mapKey = "";
    el.innerHTML = `<canvas role="img" aria-label="${l.roads.length} 條路通到長屋，路邊有 ${l.slots.length} 塊空地"></canvas><svg id="fx" aria-hidden="true"></svg>${l.roads.map((r, i) => `<div class="road" data-r="${i}" style="left:${((r.pts[0][0] + 0.5) / V.COLS) * 100}%"></div>`).join("")}${l.slots.map((_, i) => `<button class="slot" data-i="${i}"></button>`).join("")}`;
    el.onclick = (e) => { const b = e.target.closest(".slot"); if (e.target.closest("#pop")) return;
      if (moving >= 0) { const i = moving; moving = -1; el.classList.remove("moving"); if (b && R.move(s, i, +b.dataset.i)) { A.play("granary"); store(); } say(T.raven(s), R.plagued(s), s.bill); draw(); return; }
      if (!b && sel < 0 && paySave(e)) return; if (b && +b.dataset.i !== sel) openPop(+b.dataset.i); else closePop(); };
    el.onpointerover = el.onpointerout = (e) => { if (e.pointerType !== "mouse") return; const b = e.type === "pointerover" && e.target.closest(".slot"); hov = b ? +b.dataset.i : -1; drawFx(); };
  }
  const snow = R.winter(s) > 0, key = [W0, cols, rows, sick, snow, s.slots.map((b) => (b ? b.type + b.big : "")).join()].join();
  if (key !== mapKey) {
    mapKey = key; P = V.tdPlan(rows); V.weave(el.querySelector("canvas"), V.tdMap(rows, { roads: l.roads.map((r, i) => ({ k: r.k, x: (y) => roadX(i, y) })), slots: l.slots, built: s.slots, sick, snow, roof: { pact: C.pact.on, comp: C.comp.on, charm: C.charm.on } }, cols)); el.querySelectorAll(".road").forEach((b) => { b.style.top = wide.matches ? 7 * cell + 4 + "px" : ""; });
    el.querySelectorAll(".slot").forEach((b, i) => { const [x, y] = at(i), w = Math.max(44, 16 * cell), o = s.slots[i]; b.toggleAttribute("data-e", !o); Object.assign(b.style, { left: x - w / 2 + "px", top: y - w / 2 + "px", width: w + "px", height: w + "px" });
      b.setAttribute("aria-label", `${o ? (o.big ? "擴建的" : "") + W.name[o.type] : "空地"} ${i + 1}，顧得到${reach(i, o?.type).map((r) => l.roads[r].name).join("、")}`); });
  }
}
/** 點路上的意外：付現金馬上修好。手指粗、意外會動，所以找 36px 內最近的一件。 */
function paySave(e) {
  if (!L().save || s.phase !== "run") return false; const m = $("map").getBoundingClientRect(), [x, y] = [e.clientX - m.left, e.clientY - m.top];
  const hit = s.foes.map((f, i) => { if (f.state !== "walk") return [99, i]; const [a, b] = pt(f.road, f.y); return [Math.hypot(a - x, b - y), i]; }).sort((a, b) => a[0] - b[0])[0]; if (!hit || hit[0] > 36 * Math.max(1, cell / 3.6)) return false;
  const i = hit[1], n = R.saveCost(s, i), [a, b] = pt(s.foes[i].road, s.foes[i].y); if (R.save(s, i)) { float(a, b, fill(W.saved, { n }), V.YARN.y); A.play("fixed"); } else float(a, b, fill(W.poor, { n }), "#F08A72");
  draw(); return true;
}
/** 渡鴉的預告：每條路還有幾件意外沒來。 */
function drawRoads() {
  document.querySelectorAll(".road").forEach((el, r) => { const w = s.foes.filter((f) => f.road === r && f.state === "wait"), n = w.filter((f) => !f.big).length, big = w.length - n;
    const h = `<span style="border-bottom:3px solid ${V.YARN[V.ROAD_C[L().roads[r].k]]}">${L().roads[r].name}</span><div>${n ? `<b>${n} 件</b>` : ""}${big ? `<b class="big">大 ${big}</b>` : ""}</div>`; if (el.innerHTML !== h && el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } });
}
function drawFx() {
  let h = ""; const look = sel >= 0 ? sel : hov, z = wide.matches ? Math.max(1, cell / 3.6) : 1;  // z：桌面的格子大，意外也跟著放大
  if (look >= 0) for (const r of reach(look, s.slots[look]?.type)) { let seg = []; for (let y = 0; y <= 100; y += 2) { const on = R.covers(s.level, look, r, y); if (on) seg.push(pt(r, y).map((v) => v.toFixed(1)).join(" ")); if ((!on || y === 100) && seg.length > 1) h += `<path class="reach" d="M${seg.join("L")}"/>`; if (!on) seg = []; } }
  s.slots.forEach((b, i) => { if (!b || b.type === "ranch") return; const [x, y] = at(i), w = 15 * cell, k = b.type === "granary" ? b.stock / R.full(b) : b.left > 0 ? 1 : 0;
    h += `<path d="M${x - w / 2} ${y + 9.5 * cell}h${w}" stroke="#0B101B" stroke-width="7"/><path d="M${x - w / 2} ${y + 9.5 * cell}h${w * k}" stroke="${b.type === "granary" ? V.YARN.y : V.YARN.b}" stroke-width="5"/>`;
    if (b.on >= 0 && s.phase === "run" && s.foes[b.on]?.state === "walk") { const f = s.foes[b.on], [a, c] = pt(f.road, f.y), t = still.matches ? 0 : Math.sin(performance.now() / 90) * 8; h += `<path class="yarn" d="M${x} ${y}Q${(x + a) / 2 + t} ${(y + c) / 2 - 12 + t} ${a} ${c}"/>`; } });
  s.foes.forEach((f, i) => { if (f.state !== "walk") return; const [x, y] = pt(f.road, f.y); h += `<g data-f="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((f.big ? 1.15 : 0.78) * z).toFixed(2)})">${f.big ? `<path d="M-24 -22H24V22H-24Z" fill="${V.YARN.r}"/>` : ""}${U.token(L().roads[f.road][f.big ? "big" : "small"], L().save ? `${R.saveCost(s, i)} 萬` : (f.big ? "大 " : "") + Math.ceil(f.hp))}</g>`; });
  const now = performance.now(); floats = floats.filter((f) => f.till > now); for (const f of floats) { const k = (f.till - now) / 1100; h += `<text class="float" x="${Math.max(44, Math.min($("map").clientWidth - 44, f.x))}" y="${f.y - (still.matches ? 14 : (1 - k) * 28)}" fill="${f.c}" opacity="${Math.min(1, k * 2)}">${esc(f.t)}</text>`; }
  $("fx").innerHTML = h;
}
const float = (x, y, t, c) => floats.push({ x, y, t, c, till: performance.now() + 1100 });
function drawPanel() {
  $("year").innerHTML = `第 ${s.year} 年／${L().years}<small>　${esc(T.LEVELS[s.level].name)}</small>`;
  const run = s.phase !== "plan", key = [s.money, s.house, run, paused, speed].join(); if ($("panel").dataset.k === key) return; $("panel").dataset.k = key;
  $("panel").innerHTML = `<div class="bar"><span>錢<b id="money">${s.money} 萬</b></span><span class="${s.house < C.house / 2 ? "low" : ""}" role="img" aria-label="長屋還有 ${s.house} 格，共 ${C.house} 格">長屋<span class="pips">${Array.from({ length: C.house }, (_, i) => `<i class="${i < s.house ? "" : "off"}"></i>`).join("")}</span></span></div>
    ${run ? `<div class="ctl"><button class="b" data-act="pause">${paused ? "▶ " + W.resume : "⏸ " + W.pause}</button><button class="b" data-act="fast" aria-label="速度 ${speed} 倍，點一下換下一段">▶▶ ${fill(W.speed, { n: speed })}</button></div>` : btn("go", W.go, "go")}`;
}
const draw = () => { drawMap(); drawRoads(); drawFx(); drawPanel(); };

/* ── 蓋東西：選單開著時遊戲停住 ── */
function closePop() { if (sel < 0) return; const i = sel; sel = -1; hold--; $("pop")?.remove(); document.querySelector(".slot.sel")?.classList.remove("sel"); draw(); document.querySelector(`.slot[data-i="${i}"]`)?.focus({ preventScroll: true }); }
function openPop(i) {
  if (s.phase === "over" || s.phase === "done") return; if (sel >= 0) closePop(); sel = i; hold++; draw();
  const b = s.slots[i], row = (act, name, price, role, on, why = W.noMoney) => `<button data-b="${act}" ${on ? "" : "disabled"}><span>${esc(name)}</span><em>${esc(price)}</em><small>${esc(on ? role : why)}</small></button>`;
  const g = b?.type === "granary" && L().fill, plan = s.phase === "plan", fc = g ? R.fillCost(s, i) : 0;
  const item = (t) => row(t, `${W.name[t]}（${W.real[t]}）`, R.cost(s, t) + " 萬", fill(t === "granary" && L().fill ? W.granaryPaid : W.role[t], { n: t === "ranch" ? R.pay(s) : C[t].fee && R.fee(s, t) }), reach(i, t).length && R.canBuild(s, i, t), reach(i, t).length ? W.noMoney : fill(W.noReach, { 路: R.PLACE[C[t].on]?.name }));
  const kinds = R.INSURE.filter((t) => R.open(s, t)), low = Math.min(...kinds.map((t) => R.cost(s, t)));
  const el = document.createElement("div"); el.id = "pop";
  el.innerHTML = b ? (g ? row("fill", W.fill, fc ? fc + " 萬" : "", W.fillRole, plan && fc && s.money >= fc, !plan ? W.early : fc ? W.noMoney : W.filled) + row("move", W.move, L().move ? L().move + " 萬" : W.free, W.moveRole, R.canMove(s, i) && s.slots.includes(null), !plan ? W.early : s.slots.includes(null) ? W.noMoney : W.noRoom) : "") + (b.type === "granary" && !b.big && R.open(s, "up") ? row("up", W.up, R.cost(s, "up") + " 萬", W.upRole, R.canUp(s, i)) : "") + (g ? "" : row("sell", `${W.sell}${W.name[b.type]}`, `+${R.refund(s, i)} 萬`, W.sellRole, true))
    : ["granary", "ranch"].filter((t) => R.open(s, t)).map(item).join("") + (kinds.length ? row("insure", `${W.name.insure}（${W.real.insure}）`, low + " 萬 ▸", W.role.insure, s.money >= low) : "");
  $(wide.matches ? "shop" : "map").append(el); const place = () => { const [x, y] = at(i), m = $("map"), r = Math.max(22, 8 * cell) + 14, up = y - r > m.clientHeight - y - r;
  if (!wide.matches) { el.style.left = Math.max(4, Math.min(m.clientWidth - el.offsetWidth - 4, x - el.offsetWidth / 2)) + "px"; el.style.top = Math.max(2, Math.min(m.clientHeight - el.offsetHeight - 2, up ? y - r - el.offsetHeight : y + r)) + "px"; } }; place();
  document.querySelector(`.slot[data-i="${i}"]`).classList.add("sel"); el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  el.onclick = (e) => { const act = e.target.closest("button:not(:disabled)")?.dataset.b; if (!act) return;
    if (act === "insure") { e.stopPropagation(); el.innerHTML = kinds.map(item).join(""); place(); el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true }); return; }  // 保險有三種，再選一次；不讓地圖收到這一下，否則會把選單關掉
    if (act === "move") { closePop(); moving = i; $("map").classList.add("moving"); say(W.moving); e.stopPropagation(); return; }
    if (act === "fill") R.fill(s, i); else if (act === "sell") R.sell(s, i); else if (act === "up") R.upgrade(s, i); else R.build(s, i, act); A.play(R.INSURE.includes(act) ? "insure" : act === "fill" ? "granary" : act); store(); closePop(); };
}

/* ── 一年 ── */
const busiest = () => { const n = L().roads.map((_, r) => s.foes.filter((f) => f.road === r).length); return document.querySelector(`.road[data-r="${n.indexOf(Math.max(...n))}"] div`); };
async function planYear() {
  const l = L(), w = R.winter(s), n = R.ranches(s).length; floats = []; draw();
  if (w && s.told !== s.year) { A.play("cold"); await tell(T.WINTER[w - 1]); s.told = s.year; store(); }
  if (R.lokiYear(s) && n && !s.asked) {
    s.asked = true; A.play("loki"); const got = R.ranches(s).reduce((a, i) => a + R.refund(s, i), 0);
    const act = await sheet(`<h2>${esc(W.loki)}</h2><p>${esc(W.bad[l.id] + W.unsure)}</p><p class="q">「${esc(W.whisper[l.id])}」</p><div class="btns">${btn("yes", fill(W.lokiYes, { n: got }))}${btn("no", W.lokiNo)}</div>`, { cls: "loki" });
    if (act === "yes") R.lokiSell(s); store(); draw();
  }
  const first = s.foes[0].road ? 2 : 0, slot = (i) => () => document.querySelector(`.slot[data-i="${i}"]`), empty = s.slots.indexOf(null), gran = s.slots.findIndex((b) => b?.type === "granary" && !b.big);
  if (l.id === "home" && s.year === 1 && !s.slots.some(Boolean)) { await teach("busy", () => busiest()); await teach("slot", slot(first), true); if (!save.taught.includes("granary") && sel === first) await teach("granary", () => document.querySelector('#pop [data-b="granary"]'), true); }
  if (s.year === 2 && l.id === "home" && gran >= 0) await teach("shift", slot(gran), true);
  if (s.year === 3 && l.id === "home" && gran >= 0) await teach("up", slot(gran), true);
  if (l.id === "herd" && s.year === l.from.ranch && empty >= 0) await teach("ranch", slot(empty));
  if (l.id === "pact" && s.year === l.from.pact) await teach("insure", () => document.querySelector(".road .big"));
  if (l.id === "wolf" && s.year === 2) await teach("price", () => $("money"));
}
const runYear = () => new Promise((ok) => {
  store(); A.play("go");
  R.start(s); paused = false; say(s.level === 0 && s.year === 1 && s.had.granary ? W.hp : ""); if (s.phase !== "plan") moving = -1; $("map").classList.remove("moving"); draw(); let prev = 0, acc = 0;
  const tick = (now) => {
    const dt = Math.min(100, now - (prev || now)) / 1000; prev = now;
    if (!hold && !paused) acc += dt * speed;
    while (acc >= 0.05 && s.phase === "run") { acc -= 0.05; for (const e of R.step(s, 0.05)) happen(e); }
    drawRoads(); drawFx(); drawPanel(); if (!hold && L().save && !save.taught.includes("save")) { const i = s.foes.findIndex((f) => f.state === "walk" && f.y > 9); if (i >= 0) teach("save", () => document.querySelector(`[data-f="${i}"]`)); }
    if (s.phase === "run") requestAnimationFrame(tick); else { closePop(); setTimeout(ok, 700); }
  };
  requestAnimationFrame(tick);
});
function happen(e) {
  if (e.k !== "yearEnd" && e.k !== "over") A.play(e.k); const f = s.foes[e.i]; if (f) { const [x, y] = pt(f.road, Math.min(96, f.y));
    if (e.k === "fixed") float(x, y, "修好了", V.YARN.y);
    if (e.k === "covered") { float(x, Math.max(y, V.tdY(12, P) * cell), "保險接住了", V.YARN.b); say(`${W.name[s.slots[e.n].type]}接住了${L().roads[f.road][f.big ? "big" : "small"]}。今年的額度用完了。`); }
    if (e.k === "leak") { float(x, y, `長屋 −${e.d}`, "#F08A72"); say(`${L().roads[f.road][f.big ? "big" : "small"]}走進長屋，少了 ${e.d} 格。`, true); } }
  if (e.k === "empty") { const [x, y] = at(e.n); float(x, y - 20, "存糧用完", "#F08A72"); }
}

/* ── 結束：只講最要緊的一件 ── */
/** 回傳 "again"（重玩這關）或 "map"。 */
async function finish() {
  const n = R.stars(s), lv = s.level, [what, life] = T.lesson(s), first = !save.stars[lv]; snap = null; A.play(n ? "win" : "lose");
  save.records.push({ at: new Date().toISOString(), level: lv + 1, stars: n, year: s.year, house: s.house, had: s.had, loki: s.loki, stats: s.stats });
  save.stars[lv] = Math.max(save.stars[lv], n); if (s.hard) save.hard[lv] = Math.max(save.hard[lv], n); if (n) save.open = Math.max(save.open, Math.min(lv + 1, R.LEVELS.length - 1)); store();
  const act = await sheet(`<h2>${esc(n ? W.win : W.lose)}</h2><p class="stars" role="img" aria-label="${n} 顆星">${starText(n)}</p><p class="big">${esc(n ? `長屋剩 ${s.house} 格` : fill(W.loseAt, { 年: s.year }))}</p>
    ${n ? "" : `<p>穆寧：「${esc(T.LOSE)}」</p>`}<p class="q">${esc(what)}</p><div class="card"><b>${esc(W.life)}</b><p>${esc(life)}</p></div>${s.had.ranch ? `<p class="fine">${esc(W.pace + W.noPromise)}</p>` : ""}
    <div class="btns">${n ? btn("map", W.next, "go") + btn("again", W.again) : btn("again", W.retry, "go") + btn("map", W.home)}</div>`);
  if (n && act === "map") { if (lv === R.LEVELS.length - 1) await tell(T.ending(n)); else if (first) await tell(T.LEVELS[lv].done); }
  return act;
}
const fresh = (level) => { s = R.newGame(level, seedArg ?? (Math.random() * 2 ** 32) >>> 0, !!save.mode); paused = false; floats = []; mapKey = ""; say(""); store(); };

async function menu() {
  if (hold && sel < 0) return; closePop();
  const act = await sheet(`<h2>第 ${s.level + 1} 關　${esc(T.LEVELS[s.level].name)}${s.hard ? `（${W.hard}）` : ""}</h2><div class="btns">${btn("x", W.resume, "go")}${btn("redo", W.redo)}${btn("home", W.home)}${btn("codex", W.codex)}${btn("set", W.set)}</div>`, { cancel: "x" });
  if (act === "codex") await codex(); if (act === "set") await settings();
  // 從年度中間跳走：記下要去哪裡，重新載入最乾淨
  if (act === "redo") { save.goto = s.level; const now = s; snap = null; s = null; store(); s = now; location.reload(); } if (act === "home") { save.goto = "map"; store(); location.reload(); }
}
let go = null;
/** 玩一關，從 s 現在的年初開始。 */
async function playLevel() {
  await once("open" + s.level, T.LEVELS[s.level].open); say(T.raven(s), R.plagued(s)); draw();
  for (;;) {
    const wait = new Promise((ok) => { go = ok; }); await planYear(); say(T.raven(s), R.plagued(s), s.bill); await wait; go = null; await runYear();
    if (s.phase === "over") return finish();
    const a = R.nextYear(s); s.bill = `薪水 +${a.salary}${a.ranch ? `・牧場 +${a.ranch}` : ""}${a.fee ? `・保費 −${a.fee}` : ""} 萬`; store(); say(T.raven(s), R.plagued(s), s.bill);
  }
}
async function main() {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* 壞掉的存檔當沒有 */ }
  // 完整版之前的存檔（沒有 stars）：只留遊玩紀錄，故事和教學都換新了，重看一次
  save = old?.stars ? old : { records: old?.records || [], taught: [], seen: [], stars: R.LEVELS.map(() => 0), open: 0, sound: true }; save.hard ||= R.LEVELS.map(() => 0);
  const to = save.goto; delete save.goto; if (save.s?.v === R.VERSION && save.s.phase === "plan") snap = JSON.stringify(save.s); delete save.s; A.setSound(save.sound);
  addEventListener("pointerdown", A.wake, true); addEventListener("keydown", A.wake, true);
  $("shop").firstElementChild.textContent = W.pick; $("menu").onclick = menu; $("cm").onclick = () => { if (!$("dlg").open) legal(); }; document.documentElement.style.setProperty("--trim", `url(${V.trim()})`);
  $("panel").innerHTML = ""; $("panel").onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "go") { closePop(); if (!hold) go?.(); } if (act === "pause") paused = !paused; if (act === "fast") faster(); drawPanel(); };
  document.onkeydown = (e) => { if (!s || $("dlg").open || $("intro") || $("spot")) return; if (e.key === "Escape") { if (moving >= 0) { moving = -1; $("map").classList.remove("moving"); say(T.raven(s), R.plagued(s), s.bill); } else if (sel >= 0) closePop(); else if (s.phase === "run") paused = !paused; } else if (e.key.toLowerCase() === "f") faster(); else return; drawPanel(); };
  document.onvisibilitychange = () => { if (document.hidden && s?.phase === "run") { paused = true; drawPanel(); } };
  new ResizeObserver(() => { if (!s) return; const i = sel; closePop(); draw(); if (i >= 0) openPop(i); }).observe($("map"));
  let next = null; const load = () => { s = JSON.parse(snap); mapKey = ""; if (L().easy) save.mode = s.hard; };
  if (!save.seen.includes("prologue")) { await cover(); await once("prologue", T.PROLOGUE); next = 0; }
  else if (typeof to === "number") next = to; else if (snap && to !== "map" && !q.has("all")) { load(); next = -1; }
  for (;;) {
    if (next === null) { const w = await world(); if (w.resume) load(); else fresh(w.level); } else if (next >= 0) fresh(next);
    const lv = s.level, act = await playLevel(); next = act === "again" ? lv : null;
  }
}
main().catch((e) => { console.error(e); $("panel").innerHTML = `<p class="wait">畫面沒有載入成功。</p><button class="go" onclick="location.reload()">再試一次</button>`; });

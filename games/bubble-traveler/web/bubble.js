// 泡沫時光旅人的畫面與流程：首頁、序章、教學、選桌、波開場、結算、圖鑑、設定、存檔。
// 規則在 bubble-rules.js，牌桌在 bubble-table.js，教學稿在 bubble-tutorial.js，結算挑句子在 bubble-settle.js。
import * as R from "./bubble-rules.js";
import { TABLES } from "./bubble-bots.js";
import { LESSONS, SCRIPT, brief, mute, lessonOdds } from "./bubble-tutorial.js";
import { verdict, concept, TERM } from "./bubble-settle.js";
import { createTable } from "./bubble-table.js";
import { scene, face, hazIcon, relicArt } from "./bubble-art.js";

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let C, X;
try { [C, X] = await Promise.all(["copy", "content"].map(async (k) => { const r = await fetch(`bubble/${k}.json` + (window.SV_Q || ""), window.SV_OPT); if (!r.ok) throw new Error(r.status); return r.json(); })); } catch (e) { $("load").innerHTML = "載入失敗，請檢查網路後重新整理。"; throw e; }
/** 定稿沒有、這裡自己補的句子（待審，列在 TODO.md）。 */
const NEW = { trial: "試玩版", wip: "製作中", zero: "你續抱到第{c}張崩盤；這波前面沒有利多，早一點走也是0。", srcNote: "資料查證日期：{d}" };
/** 取文案並代入變數；同名變數出現多次時，用陣列依序代入。 */
function T(id, v = {}) {
  const used = {}, s = C[id] ?? X.lines[id] ?? NEW[id]; if (s === undefined) throw new Error(`沒有文案 ${id}`);
  return s.replace(/\{([^}]+)\}/g, (m, k) => { const x = k === "暱稱" ? esc(me()) : v[k]; if (x === undefined) { console.error(`${id} 少了變數 ${k}`); return ""; } return Array.isArray(x) ? x[(used[k] = (used[k] ?? -1) + 1)] ?? "" : x; });
}

// ───────── 存檔 ─────────
const KEY = "sv.bubble";
const FRESH = () => ({ v: 1, ok: false, name: "", pro: false, tut: [0, 0, 0, 0, 0], skip: false, rec: {}, rank: {}, vs: {}, hard: false, fresh: false, terms: [], relics: [], eras: [], warns: [], hints: [], end: false, stop: R.STOP.prefill,
  set: { time: "std", confirm: false, flip: "auto", show: "full", sfx: true, beep: true, buzz: true, still: null, big: false, hints: true } });
let D = FRESH(), broken = false, noStore = false;
try { const t = localStorage.getItem(KEY); if (t) { const o = JSON.parse(t); if (o?.v !== 1) throw 0; const f = FRESH(); D = { ...f, ...o, set: { ...f.set, ...o.set } }; } } catch { broken = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { noStore = true; } };
save();
const add = (k, v) => { if (D[k].includes(v)) return false; D[k].push(v); save(); return true; };
const me = () => D.name || C.HM05;
const NAMES = { an: "小安", heng: "阿衡", k: "老K", mei: "梅姐", fan: "阿凡", le: "阿樂" };
const name = (id) => (id === "me" ? C.GS07 : NAMES[id]);
const sysStill = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => D.set.still ?? sysStill.matches;
const applySet = () => { document.body.classList.toggle("bigtext", D.set.big); document.body.classList.toggle("still", still()); };
const open = () => D.skip || (D.tut[0] && D.tut[1]);  // 對戰開放了沒
const ERA_S = ["1637 荷蘭", "1720 南海", "1929 美股", "1990 台股", "2000 網路"], YEAR = [1637, 1720, 1929, 1990, 2000];

// ───────── 音效（合成）─────────
let AC;
const SFX = { tap: [[420, 0, .04, .12]], flip: [[900, 0, .03, .1, "square"], [300, .02, .05, .16]], gain: [[523, 0, .1, .14], [784, .06, .16, .14]], haz: [[311, 0, .16, .22], [294, .12, .22, .2]], relic: [[659, 0, .14, .16, "sine"], [988, .1, .3, .16, "sine"]], out: [[220, 0, .06, .3], [440, .06, .12, .18]], box: [[150, 0, .09, .5], [90, 0, .12, .4]], crash: [[82, 0, .4, .7], [61, .06, .5, .6]], tick: [[988, 0, .07, .14]], stamp: [[90, 0, .18, .6], [523, .14, .25, .18], [659, .24, .3, .18]] };
function sfx(n) {
  if (!D.set.sfx) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); const t0 = AC.currentTime;
    for (const [f, at, d, v, type = "triangle"] of SFX[n]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v * .6, t0 + at); g.gain.exponentialRampToValueAtTime(.001, t0 + at + d); o.connect(g).connect(AC.destination); o.start(t0 + at); o.stop(t0 + at + d); }
  } catch {}
}
const buzz = (p) => { if (D.set.buzz) navigator.vibrate?.(p); };

// ───────── 彈窗 ─────────
let sheetEsc = null, back = null;
function sheet(html, onEsc = closeSheet) {
  if ($("scrim").hidden) back = document.activeElement;
  $("sheet").innerHTML = html; $("scrim").hidden = false; $("bb").inert = true; sheetEsc = onEsc; $("sheet").scrollTop = 0;
  const h = $("sheet").querySelector("h2"); if (h) { h.id = "sh-t"; $("sheet").setAttribute("aria-labelledby", "sh-t"); }
  $("sheet").querySelectorAll("[data-x]").forEach((b) => (b.onclick = closeSheet)); $("sheet").focus({ preventScroll: true });
}
function closeSheet() { $("scrim").hidden = true; $("bb").inert = false; sheetEsc = null; if (back?.isConnected) back.focus({ preventScroll: true }); }
const isOpen = () => !$("scrim").hidden;
/** 問一句話；btns：[[文字, 回傳值, 樣式]]。escV：按 Esc 時的回傳值（沒給就不能用 Esc 關）。 */
const ask = (html, btns, escV) => new Promise((res) => {
  const end = (v) => { closeSheet(); res(v); };
  sheet(html + `<div class="btns">${btns.map((b, i) => `<button type="button" class="btn ${b[2] ?? (i ? "" : "pri")}" data-i="${i}">${b[0]}</button>`).join("")}</div>`, escV === undefined ? null : () => end(escV));
  $("sheet").querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => end(btns[+b.dataset.i][1])));
});
sheet.ask = ask;
const about = () => ask(`<h2>${C.CM03}</h2>${["CM04", "CM05", "CM06", "CM07", "CM08", "CM09", "CM10"].map((k) => `<p>${C[k]}</p>`).join("")}<p><a href="privacy.html" target="_blank" rel="noopener">${C.CM16}</a></p>`, [[C.CM11, 0]], 0);
const rules = () => ask(`<h2>${C.RQ01}</h2><ol class="rq">${["RQ02", "RQ03", "RQ04", "RQ05", "RQ06", "RQ07", "RQ08"].map((k) => `<li>${C[k]}</li>`).join("")}</ol>`, [[C.CM11, 0]], 0);
document.addEventListener("click", (e) => { if (e.target.closest("[data-about]")) about(); });
const DISC = `<p class="disc"><span>${C.CM01.replace(" ⓘ", "")}</span><button type="button" data-about aria-label="${C.CM02}">ⓘ</button></p>`;

// ───────── 阿研的對話框（牌桌、波開場、結算共用）─────────
const SPOT = { seats: "t-seats", btns: "t-btns", hold: "t-hold", gain: "t-gain", pot: "t-pot", haz: "t-haz", road: "t-cards", timer: "t-sec", odds: "t-odds", relic: "t-relic", bank: "t-bank", replay: "w-replay", note: "w-note", stop: "o-stop" };
let talking = null;
const clearSpot = () => { document.querySelectorAll(".spot").forEach((e) => e.classList.remove("spot")); $("tip").hidden = true; };
function hush() { talking = null; $("yan").hidden = $("cover").hidden = true; clearSpot(); }
/** tap：點一下才繼續（回傳 Promise）；沒有 tap 就一直顯示到 hush()。auto：幾毫秒後自己收。 */
function say(html, { tap = false, auto = 0, spot = null, label = null } = {}) {
  hush(); $("yan-t").innerHTML = html; $("yan").hidden = false; $("yan-n").hidden = !tap; $("yan").classList.toggle("tap", tap);
  const el = spot === "haz0" ? $("t-haz").firstElementChild : spot && $(SPOT[spot]);
  if (el) { el.classList.add("spot"); if (document.body.dataset.scr !== "play") el.scrollIntoView({ block: "center" }); }
  const play = document.body.dataset.scr === "play"; $("yan").style.bottom = (play ? $("bb").getBoundingClientRect().bottom - $("t-road").getBoundingClientRect().bottom + 4 : 10) + "px";
  if (el && label) { $("tip").textContent = T(label); $("tip").hidden = false; const r = el.getBoundingClientRect(), b = $("bb").getBoundingClientRect(); $("tip").style.top = r.top - b.top - 24 + "px"; $("tip").style.left = Math.max(6, Math.min(r.left - b.left, b.width - $("tip").offsetWidth - 6)) + "px"; }
  if (!tap) return Promise.resolve();
  $("cover").hidden = false; if (!isOpen()) $("cover").focus({ preventScroll: true });
  return new Promise((res) => { const t = (talking = () => { if (talking !== t) return; hush(); res(); }); if (auto) { const tick = () => { if (talking !== t) return; if (isOpen() || document.hidden) setTimeout(tick, 300); else t(); }; setTimeout(tick, auto); } });
}
$("cover").onclick = () => talking?.(); $("yan").onclick = () => talking?.();
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (isOpen()) sheetEsc?.(); else if (document.body.dataset.scr === "play") pause(); }
  else if (talking && !isOpen() && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopImmediatePropagation(); talking(); }
}, true);
/** 第一次遇到才出現的小提示。回傳有沒有出現。 */
async function hint(id, v) { if (!D.set.hints || D.hints.includes(id)) return false; add("hints", id); await say(T(id, v) + (id === "HT13" && !D.tut[3] ? C.HT13b : ""), { tap: true, auto: 2800 }); return true; }

// ───────── 牌桌 ─────────
let game = null;  // 正在玩的一局或一關
const table = createTable({ $, T, X, set: () => D.set, still, sfx, buzz, isOpen, sheet, say, hush, saying: () => !!talking, hint, name,
  onSeen: (e, h) => { add("warns", `${e}-${h}`); if (h === 3 && !game?.lesson && add("terms", "G09")) game?.newTerms.push("G09"); },
  onTimeout: async () => {
    const v = await ask(`<h2>${C.PA21}</h2><p>${C.HT08}</p><p>${C.PA22}</p><p class="sm">${C.PA25}</p>`, [[C.PA23, 0], [C.PA24, "slow", ""], [C.PA30, "off", ""]], 0);
    if (v) { D.set.time = v; save(); if (v === "off") game.off = true; else await ask(`<p>${T("PA26", { 秒: 20 })}</p>`, [[C.CM11, 0]], 0); }
  } });
const show = (s) => { document.body.dataset.scr = s; hush(); $("load").hidden = true; $("s-" + s).scrollTop = 0; };
$("t-menu").setAttribute("aria-label", C.CM13); $("t-info-b").setAttribute("aria-label", C.PL03); $("t-next").textContent = C.PL47; $("t-skip").textContent = C.PL46; $("t-disc").innerHTML = DISC;
$("t-info-b").onclick = rules;
$("t-stop").onclick = () => ask(`<p>${C.PL36}</p>`, [[C.CM11, 0]], 0);
let pausing = false;
async function pause(leave = false) {
  if (pausing || isOpen() || !game) return; pausing = true;
  try {
    for (;;) {
      $("live").textContent = C.PA29;
      const v = await ask(leave ? `<h2>${C.PA01}</h2><p>${C.PA27}</p>` : `<h2>${C.PA01}</h2><p class="sm">${C.PA25}</p>`, [[C.PA02, 0], [C.PA03, "set", ""], [C.PA04, "rule", ""], [game.lesson ? C.TU21 : C.PA05, "quit", ""]], 0);
      if (v === "set") await settings(); else if (v === "rule") await rules();
      else if (v === "quit") { if (game.lesson) return void quit(tutor); if (await ask(`<h2>${C.CM21}</h2><p>${C.CM22}</p>`, [[C.CM24, 0], [C.CM23, 1, "danger"]], 0)) return void quit(home); } else return;
    }
  } finally { pausing = false; }
}
const quit = (to) => { table.abort(); game = null; to(); };
$("t-menu").onclick = () => pause();
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.dataset.scr === "play" && table.timing()) pause(true); });
addEventListener("resize", () => { if (document.body.dataset.scr === "play") table.redraw(); });

/** 劇情：每格 {art, lines:[[誰, 文案編號, 樣式]]}，點一下出下一句。 */
function story(panels, { note = null, last = null } = {}) {
  show("story");
  return new Promise((res) => {
    let p = 0, n = 1;
    const draw = () => {
      const s = panels[p]; if (n === 1) sfx("tap");
      $("s-story").innerHTML = `<div class="bar"><h2>${panels.length > 1 ? `${p + 1}／${panels.length}` : ""}</h2><button type="button" class="lk" id="y-skip">${C.PR15}</button></div>${scene(s.art)}
        <button type="button" id="y-box" aria-label="${C.PR16}">${p === 0 && note ? `<p class="sm">${note}</p>` : ""}<div aria-live="polite">${s.lines.slice(0, n).map(([who, id, cls = ""]) => `<p class="${who ? "" : "act"} ${cls}">${who ? `<b>${who === "me" ? esc(me()) : who}</b>` : ""}${T(id)}</p>`).join("")}</div><span class="next">${C.PR16} ▸</span></button>`;
      $("y-skip").onclick = () => res(); $("y-box").onclick = () => { if (n < s.lines.length) n++; else if (++p < panels.length) n = 1; else return res(); draw(); };
      $("y-box").focus({ preventScroll: true }); $("y-box").scrollTop = 1e4;
    };
    draw();
  }).then(() => last?.());
}
const YAN = C.PR17;
const prologue = () => story([
  { art: "p0", lines: [["", "PR02"], ["me", "PR03"]] }, { art: "p1", lines: [["", "PR04"], [YAN, "PR05"], ["me", "PR06"]] }, { art: "p2", lines: [["", "PR07"], ["", "PR08", "cap"]] },
  { art: 0, lines: [["me", "PR09"], [YAN, "PR10"]] }, { art: 0, lines: [[C.PR18, "PR11"], [YAN, "PR12"]] }, { art: 0, lines: [["", "PR13", "cap"], ["me", "PR14"]] }], { note: C.PR01 }).then(() => { D.pro = true; save(); });
async function ending(first = null) {
  await story([{ art: "p2", lines: [["", "ED01", "cap"]] }, { art: "end", lines: [["", "ED02"], ["", "ED03"], [YAN, "ED04"]] }, { art: "end", lines: [["", "ED05"], ["", "ED05b"], ["", "ED06"]] }, { art: "end", lines: [["me", "ED07"], [YAN, "ED08"], ["", "ED09"], ["me", "ED10"]] }, { art: "p0", lines: [[YAN, "ED11"], ["", "ED12"], ...(first === null ? [] : [["", first ? "ED14" : "ED15"]])] }]);
  D.end = true; save(); sfx("stamp");
  $("s-story").innerHTML = `<div class="fin">${scene("home")}<h1>${C.ED13}</h1><p class="app">${C.ED16}</p><p class="sm">${C.ED20}</p><a class="btn" href="yue.html" aria-label="${C.ED23}">${C.ED21}</a><button type="button" class="btn pri" id="y-home">${C.ED22}</button></div>${DISC}`;
  await new Promise((r) => ($("y-home").onclick = r)); home();
}

// ───────── 首頁 ─────────
async function home() {
  game = null; show("home"); const n = D.tut.filter(Boolean).length, can = open();
  $("s-home").innerHTML = `<div class="bar"><span class="gap"></span><button type="button" class="lk" id="h-rule">${C.RQ01}</button><button type="button" class="lk" id="h-set">${C.CM14}</button></div>
    <h1 class="logo">${C.HM01}</h1><p class="btag">${C.HM02}<b>${NEW.trial}</b></p>${scene("home")}
    <p class="quote">${face("yan", 26)} ${C.HM03}</p>
    <label class="name"><span class="sr">${C.HM04}</span><input id="h-name" maxlength="8" value="${esc(D.name)}" placeholder="${C.HM04}" autocomplete="off"></label>
    <div class="stack"><button type="button" class="btn pri" id="h-go" ${can ? "" : "disabled"}>${can ? "" : "🔒 "}${C.HM06}${can ? (D.fresh ? `<small>${C.UN13}</small>` : "") : `<small>${C.HM07}</small>`}</button>
    <button type="button" class="btn ${can ? "" : "pri"}" id="h-tut">${C.HM10}<small>${T("HM11", { n })}</small></button>
    <div class="two"><button type="button" class="btn" disabled>${C.HM08}<small>${NEW.wip}</small></button><button type="button" class="btn" id="h-book">${C.HM12}</button></div></div>${noStore ? `<p class="sm">${C.ER07}</p>` : ""}${DISC}`;
  $("h-name").onchange = (e) => { D.name = e.target.value.trim().slice(0, 8); save(); };
  $("h-go").onclick = tables; $("h-tut").onclick = async () => { if (!D.pro) await prologue(); if (n) tutor(); else lesson(0); }; $("h-book").onclick = () => book(0); $("h-rule").onclick = rules; $("h-set").onclick = async () => { await settings(); if (document.body.dataset.scr === "home" && !game) home(); };
  if (broken) { broken = false; await ask(`<p>${C.ER08}</p>`, [[C.CM11, 0]], 0); }
}

// ───────── 設定 ─────────
function settings() {
  const S = D.set, sel = (k, id, o) => `<label class="set"><span>${C[id]}</span><select data-k="${k}">${o.map(([v, t]) => `<option value="${v}" ${String(S[k]) === v ? "selected" : ""}>${C[t]}</option>`).join("")}</select></label>`;
  const chk = (k, id, small = "", off = false) => `<label class="set"><span>${C[id]}${small ? `<small>${small}</small>` : ""}</span><input type="checkbox" data-k="${k}" ${S[k] ? "checked" : ""} ${off ? "disabled" : ""}></label>`;
  return new Promise((res) => {
    const end = () => { closeSheet(); applySet(); res(); }, go = (f) => async () => { closeSheet(); res(); if (game) { table.abort(); game = null; } await f(); };
    sheet(`<h2>${C.CM14}</h2>${sel("time", "ST01", [["std", "ST02"], ["slow", "ST03"], ["off", "ST04"]])}${chk("confirm", "ST05")}${sel("flip", "ST08", [["auto", "ST09"], ["tap", "ST10"]])}${sel("show", "ST11", [["full", "ST12"], ["short", "ST13"]])}
      ${chk("sfx", "ST14", C.ST27)}${chk("beep", "ST38")}${chk("buzz", "ST16", navigator.vibrate ? "" : C.ST17, !navigator.vibrate)}${sel("still", "ST18", [["null", "ST19"], ["true", "ST06"], ["false", "ST07"]])}${chk("big", "ST20")}${chk("hints", "ST22")}
      <div class="btns"><button type="button" class="btn pri" id="st-x">${C.CM11}</button><button type="button" class="btn" id="st-hint">${C.ST23}</button>${game ? "" : `${D.pro ? `<button type="button" class="btn" id="st-pro">${C.ST24}</button>` : ""}<button type="button" class="btn" id="st-tut">${C.ST25}</button>${D.end ? `<button type="button" class="btn" id="st-end">${C.ST26}</button>` : ""}<button type="button" class="btn danger" id="st-clr">${C.ST29}</button>`}<button type="button" class="lk" id="st-ab">${C.CM15}</button></div>`, end);
    $("sheet").querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { const k = i.dataset.k; S[k] = i.type === "checkbox" ? i.checked : k === "still" ? JSON.parse(i.value) : i.value; if (k === "big" && S.big) S.confirm = true; save(); if (k === "time") { if (S.time === "off" && game) game.off = true; table.relimit(); } }));
    $("st-x").onclick = end; $("st-hint").onclick = () => { D.hints = []; save(); $("st-hint").textContent = C.ST34; $("st-hint").disabled = true; }; $("st-ab").onclick = async () => { await about(); await settings(); res(); };
    if (!game) {
      if (D.pro) $("st-pro").onclick = go(() => prologue().then(home)); if (D.end) $("st-end").onclick = go(() => ending());
      $("st-tut").onclick = go(() => { full = true; tutor(); });
      $("st-clr").onclick = async () => { closeSheet(); if (await ask(`<h2>${C.ST30}</h2><p>${C.ST31}</p>`, [[C.ST33, 0], [C.ST32, 1, "danger"]], 0)) { D = { ...FRESH(), ok: true }; save(); applySet(); } res(); home(); };
    }
  });
}

// ───────── 教學 ─────────
let full = false;  // 從設定「重看新手教學」進來：重玩也給完整說明
const TNAME = ["TU03", "TU04", "TU05", "TU06", "TU07"];
function tutor() {
  game = null; show("tutor"); const n = D.tut.filter(Boolean).length, next = D.tut.findIndex((x) => !x), can = (i) => D.skip || i === 0 || D.tut[i - 1] || D.tut[i];
  $("s-tutor").innerHTML = `<div class="bar"><button type="button" class="ib" id="u-back" aria-label="${C.CM12}">←</button><h2>${C.TU01}</h2><span>${T("TU02", { n })}</span></div>
    <div class="rows">${TNAME.map((k, i) => `<button type="button" class="row" data-n="${i}" ${can(i) ? "" : "disabled"}><b>${i + 1}</b><span>${C[k]}<small>${can(i) ? C.TU08 : "🔒 " + T("TU09", { n: i })}</small></span><i>${D.tut[i] ? "✓" : ""}</i></button>`).join("")}</div>
    ${next >= 0 ? `<button type="button" class="btn pri" id="u-go">${n ? T("TU10", { n: next + 1 }) : C.TU11}</button>` : ""}${DISC}`;
  $("u-back").onclick = home; if (next >= 0) $("u-go").onclick = () => lesson(next);
  $("s-tutor").querySelectorAll(".row").forEach((b) => (b.onclick = () => lesson(+b.dataset.n)));
}
async function lesson(i) {
  const L = LESSONS[i], seen = !!D.tut[i] && !full, G = R.newGame({ seed: "lesson" + i, fixed: [L.cards], waves: 1 }), g = (game = { lesson: L, G, newTerms: [], used: [] });
  let mode = seen ? "brief" : "full"; const base = SCRIPT[i], S = new Proxy(base, { get: (_, k) => (mode === "full" ? base : mode === "brief" ? brief(base) : mute(base))[k] });
  add("eras", L.era);
  const go = async () => { if (i > 0) await ask(`${scene(L.era)}<p class="sm">${T("TU12", { n: i + 1 })}</p><h2>${C[TNAME[i]]}</h2>`, [[C.PA02, 0]], 0); };
  await go(); if (game !== g) return;
  const stop = L.stop ? await opening({ G, era: L.era, lesson: S }) : null; if (game !== g) return;
  show("play"); $("t-title").textContent = `${i + 1}/5・${ERA_S[L.era]}`; $("t-disc").hidden = false;
  const tag = () => { const first = i === 0 && !D.tut[0] && !D.skip; $("t-mute").hidden = false; $("t-mute").textContent = first ? C.TU14 : mode === "full" ? C.TU13 : C.TU22; };
  tag(); $("t-mute").onclick = async () => {
    if (i === 0 && !D.tut[0] && !D.skip) { if (await ask(`<h2>${C.TU36}</h2><p>${C.TU15}</p>`, [[C.TU16, 0], [C.TU17, 1, ""]], 0)) { D.skip = true; save(); quit(home); } return; }
    mode = mode === "full" ? "mute" : "full"; hush(); tag();
  };
  R.startWave(G, [stop]); const who = ["me", ...L.bots.map((b) => b[0])];
  await table.play(G, { who, era: L.era, timed: !!L.stop, lesson: L, manual: !L.stop, script: S }); if (game !== g) return;
  $("t-mute").hidden = true; const w = G.log[0], v = verdict(w, 0); D.tut[i] = 1; save();
  if (w.solo?.who === 0) add("relics", L.era);
  await settle(w, who, { g, talk: S.end({ solo: w.solo?.who === 0, took: w.took[0], best: v.best.take }), lesson: L, buttons: [[i < 4 ? C.TU20 : C.TU27, "next"], [C.TU19, "again", ""], [C.TU21, "menu", ""]] }).then((a) => {
    if (a === "again") return lesson(i); if (a === "menu") return tutor(); if (i < 4) return lesson(i + 1);
    full = false; sfx("stamp"); show("story"); $("s-story").innerHTML = `<div class="fin">${scene(4)}<h1 class="stamped">${C.TU27}</h1><p class="quote">${face("yan", 30)} ${C["TS5-09"]}</p><button type="button" class="btn pri" id="u-play">${C.TU28}</button><button type="button" class="btn" id="u-home">${C.TU29}</button></div>${DISC}`; $("u-play").onclick = tables; $("u-home").onclick = home;
  });
}

// ───────── 選桌與對戰 ─────────
const TB = { easy: ["TB02", "TB05"], mid: ["TB03", "TB06"], hard: ["TB04", "TB20"] };
function tables() {
  game = null; if (D.fresh) { D.fresh = false; save(); } show("tables");
  const tm = { std: C.ST02, slow: C.ST03, off: C.ST04 }[D.set.time];
  $("s-tables").innerHTML = `<div class="bar"><button type="button" class="ib" id="k-back" aria-label="${C.CM12}">←</button><h2>${C.TB01}</h2></div>
    <div class="rows">${Object.entries(TABLES).map(([k, ids]) => { const lock = k === "hard" && !D.hard, r = D.rec[k] || [0, 0]; return `<section class="tcard ${lock ? "off" : ""}"><h3>${lock ? "🔒 " : ""}${C[TB[k][0]]}</h3><div class="faces">${ids.map((id) => `<span>${face(id, 40)}${name(id)}</span>`).join("")}</div><p>${lock ? C.UN10 : C[TB[k][1]]}</p>${lock && D.rank.mid ? `<p class="sm">${T("TB09", { n: D.rank.mid })}</p>` : ""}<div class="tf"><span>${T("TB07", { w: r[0], l: r[1] })}</span><button type="button" class="btn ${lock ? "" : "pri"}" data-t="${k}">${lock ? "🔒" : ""}${C.TB08}</button></div></section>`; }).join("")}</div>
    <p class="tm"><span>${T("TB10", { 長度: tm })}</span><button type="button" class="lk" id="k-set">${C.TB11}</button></p>${DISC}`;
  $("k-back").onclick = home; $("k-set").onclick = async () => { await settings(); if (!game && document.body.dataset.scr === "tables") tables(); };
  $("s-tables").querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => (b.dataset.t === "hard" && !D.hard ? ask(`<p>${C.UN11}</p>`, [[C.CM11, 0]], 0) : battle(b.dataset.t))));
}
async function battle(tb) {
  const who = ["me", ...TABLES[tb]], seed = new URLSearchParams(location.search).get("seed") || `${Date.now()}-${Math.random()}`;
  const G = R.newGame({ seed }), g = (game = { tb, G, who, off: false, used: [], newTerms: [], met: [] });
  for (let i = 0; i < R.WAVES; i++) {
    const stop = await opening({ G, era: i, who }); if (game !== g) return;
    add("eras", i); R.startWave(G, [stop]); if (i && D.set.time === "off") g.off = true;
    show("play"); $("t-title").textContent = T("PL01", { n: i + 1, 時代短: ERA_S[i] }) + (i === 4 ? `・${C.WO40}` : ""); $("t-mute").hidden = true;
    await table.play(G, { who, era: i, timed: i > 0 }); if (game !== g) return;
    const w = G.log[i]; if (w.solo?.who === 0) for (const r of w.solo.relics) add("relics", r.era);
    await scenes(w, i); if (game !== g) return;
    await settle(w, who, { g, buttons: [[i < 4 ? T("WS13", { 年份: YEAR[i + 1] }) : C.WS14, 1]] }); if (game !== g) return;
  }
  result(g);
}
/** 一波結束的短演出：你被套住播崩盤兩句，你出場播停利兩句，你走了別人崩盤只播崩盤第一句。 */
async function scenes(w, era) {
  const n = String(era * 2 + 1).padStart(2, "0"), m = String(era * 2 + 2).padStart(2, "0");
  if (D.set.show === "short") return;
  if (w.exits[0] === null) { await say(`${C["CR" + n]}<br>${C["CR" + m]}`, { tap: true }); return; }
  if (w.took[0]) await say(`${C["TP" + n]}<br>${C["TP" + m]}`, { tap: true });
  if (w.crash) await say(C["CR" + n], { tap: true });
}

/** 波開場：劇情、紀念品、帳戶、停利單。回傳停利單數字或 null。 */
function opening({ G, era, who, lesson = null }) {
  show("open"); const O = [["WO08", "WO09", "WO10"], ["WO11", "WO12", "WO13"], ["WO14", "WO15", "WO16"], ["WO17", "WO18", "WO19"], ["WO20", "WO21", "WO22", "WO23"]][era];
  const been = !!lesson || (D.end && !game?.long), prev = G.log.at(-1); let stop = null, n = been ? O.length : 1;
  return new Promise((res) => {
    const line = (k) => { const w = k === O[2] ? YAN : k === "WO23" ? esc(me()) : ""; return `<p>${w ? `<b>${w}</b>` : ""}${C[k]}</p>`; };
    const text = () => { const box = $("o-text"); if (!box) return; box.innerHTML = (era && !lesson ? `<p class="act">${C.WO07}</p>` : "") + (been && !game?.long ? line(O[2]) + (lesson ? "" : `<span class="next">${C.WO39}</span>`) : O.slice(0, n).map(line).join("") + (n < O.length ? `<span class="next">${C.PR16} ▸</span>` : "")); };
    const chips = () => { const q = [10, 20, 30]; $("o-chips").innerHTML = [["", C.WO29], ...q.map((x) => [x, x]), ["own", stop && !q.includes(stop) ? stop : C.WO30]].map(([v, t]) => { const on = v === "" ? stop === null : v === "own" ? stop !== null && !q.includes(stop) : stop === v; return `<button type="button" class="schip ${on ? "on" : ""}" aria-pressed="${on}" data-v="${v}">${t}${lesson && v === 20 ? `<small>${C.TU35}</small>` : ""}</button>`; }).join("");
      $("o-chips").querySelectorAll("button").forEach((b) => (b.onclick = async () => { const v = b.dataset.v; sfx("tap"); if (v === "" && lesson) return void say(T("TS5-02b"), { tap: true, spot: "stop" }); if (v === "own") { const x = await number(stop ?? D.stop); if (x === null) return; stop = x; } else stop = v === "" ? null : +v; if (stop) { D.stop = stop; save(); } hush(); chips(); })); $("o-go").disabled = !!lesson && stop === null; };
    const bank = who && G.log.length ? T("WO27", { x: G.bank, 名字: who.slice(1).map(name) }) : "";
    $("s-open").innerHTML = `<div class="bar"><h2>${lesson ? C.TU07 : T("WO01", { n: era + 1 })}${era === 4 && !lesson ? `・${C.WO40}` : ""}</h2>${lesson ? "" : `<button type="button" class="ib" id="o-menu" aria-label="${C.CM13}">☰</button>`}</div>
      <div class="oart">${scene(era)}<b class="stampy">${C["WO0" + (era + 2)]}</b><small>${C.WO24}</small></div><button type="button" id="o-text" aria-live="polite"></button>
      ${lesson ? "" : `<p class="news2">${relicArt(era, 26)}<span>${T("WO25", { 紀念品: X.eras[era].relic.name })}</span></p>`}${prev?.crash && !lesson ? `<p class="news2">${hazIcon(prev.crash.type, 24)}<span>${T("WO26", { 警訊: C["PL" + (14 + prev.crash.type)], n: G.haz[prev.crash.type] })}</span></p>` : ""}${bank ? `<p class="sm">${bank}</p>` : ""}
      <div id="o-stop"><p><b>${C.WO28}</b></p><div class="schips" id="o-chips"></div><p class="sm">${C.WO31}<br>${C.WO32}</p></div>
      <p class="sm">${(era === 0 && !lesson) || D.set.time === "off" ? (D.set.time === "off" && era ? C.WS36 : C.WO33) : T("WO34", { 秒: D.set.time === "slow" ? 20 : 8 })}</p><button type="button" class="btn pri" id="o-go">${C.WO35}</button>${DISC}`;
    text(); chips(); $("o-text").onclick = () => { if (been && !lesson && !game.long) { game.long = true; n = O.length; } else n = Math.min(n + 1, O.length); text(); };
    $("o-go").onclick = () => { hush(); if (game) game.long = false; res(stop); }; if (!lesson) $("o-menu").onclick = () => pause();
    if (lesson?.open) (async () => { await say(T(lesson.open[0]), { tap: true, spot: "stop", label: "TU26" }); say(T(lesson.open[1]), { spot: "stop" }); })(); else if (!lesson && !D.tut[4]) hint("HT02");
  });
}
const number = (v) => new Promise((res) => {
  const end = (x) => { closeSheet(); res(x); };
  sheet(`<h2>${C.WO36}</h2><form id="n-f"><input id="n-i" type="number" inputmode="numeric" min="${R.STOP.min}" max="${R.STOP.max}" step="1" value="${v}" aria-label="${C.WO36}"><p class="err" id="n-e" role="alert"></p><div class="btns"><button class="btn pri">${C.WO37}</button><button type="button" class="btn" id="n-x">${C.ST33}</button></div></form>`, () => end(null));
  $("n-i").focus(); $("n-i").select(); $("n-x").onclick = () => end(null);
  $("n-f").noValidate = true; $("n-f").onsubmit = (e) => { e.preventDefault(); const x = Number($("n-i").value); if (!Number.isInteger(x) || x < R.STOP.min || x > R.STOP.max) $("n-e").textContent = C.WO38; else end(x); };
});

// ───────── 每波結算 ─────────
function settleHTML(w, who, lesson, con) {
  const v = verdict(w, 0), a = w.exits[0], end = v.best.crash ?? w.order.length, S = R.holdSeries(w.order, who.length, 0, w.exits), top = Math.max(8, ...S);
  const cells = w.order.slice(0, end).map((c, i) => { const j = i + 1, m = [j === a && C.WS05, v.best.take > 0 && j === v.best.at && C.WS06, j === v.best.crash && C.WS07].filter(Boolean); return `<div class="rp ${j > w.flips ? "far" : ""}">${table.mini(c, j === v.best.crash ? "bad" : "")}<span class="bh"><i style="height:${(100 * S[i]) / top}%"></i></span><b>${S[i]}</b>${lesson?.odds ? `<small>${j < end ? (lessonOdds(lesson, j) * 100).toFixed(1).replace(/\.0$/, "") + "%" : ""}</small>` : ""}${m.map((t) => `<em>${t}</em>`).join("")}<span class="sr">${T("WS15", { n: j, 牌: c.k === "b" ? `${C.PL24} ${c.v}` : c.k === "h" ? C["PL" + (19 + c.v)] : X.eras[c.era].relic.name, x: S[i] })}</span></div>`; }).join("");
  const at = a ?? w.flips - 1, k = R.riskAt(w.order, at);
  const extra = []; if (w.stops[0] !== null && !v.hit && a !== null) extra.push(T("WS09", { x: w.stops[0] }));
  if (lesson && LESSONS.indexOf(lesson) === 2 && a === null) extra.push(T("TU33", { n: 3, x: 15, m: 8 }));
  const ki = who.indexOf("k"), le = who.indexOf("le");
  if (!lesson && ki > 0) { const x = w.exits[ki]; if (x === null) extra.push(C.WS33); else if (w.solo?.who === ki) extra.push(T("WS31", { 紀念品: w.solo.relics.map((r) => X.eras[r.era].relic.name).join("、") })); else { const l = R.riskAt(w.order, x).lit; extra.push(l ? T("WS30", { n: x, k: l }) : C.WS32); } }
  if (!lesson && le > 0 && !w.crash && w.exits[le] === w.flips) extra.push(C.WS34);
  return `<p class="hd">${C.WS04}</p>${lesson?.odds ? `<p class="sm">${C.TU31}</p>` : ""}<div id="w-replay" class="replay" tabindex="0">${cells}</div><p class="sm">${T("T-caveat")}</p>
    <div class="vd">${v.lines.map(({ id, v: x }) => `<p>${id === "X-zero" ? T("zero", x) : T(id, x)}</p>`).join("")}${lesson || !at ? "" : `<p class="sm">${T("WS08", { k: k.lit, p: Math.round(k.p * 100) })}</p>`}${extra.map((t) => `<p class="sm">${t}</p>`).join("")}</div>
    ${con ? `<div id="w-note" class="bnote"><small>${C.WS10}</small><p>${T(con.id, con.v)}</p></div>` : ""}<p class="got">${T("WS11", { x: w.took, 名字: who.slice(1).map(name) })}</p>`;
}
function noteOf(w, g) {
  const lit = w.lit.flatMap((n, h) => (n ? [h] : [])), h = w.crash?.type ?? lit.at(-1), c = concept(w, 0, { used: g.used, terms: D.terms, sign: h === undefined ? "" : C["PL" + (19 + h)], relic: w.solo?.who === 0 ? w.solo.relics.map((r) => X.eras[r.era].relic.name).join("、") : "" });
  g.used.push(c.id); const t = TERM[c.key]; if (t) { if (add("terms", t)) g.newTerms.push(t); g.met?.includes(t) || g.met?.push(t); } return c;
}
function settle(w, who, { g, lesson = null, talk = [], buttons }) {
  show("settle"); const con = (w.note = noteOf(w, g)), era = lesson ? lesson.era : w.wave;
  $("s-settle").innerHTML = `<div class="bar"><h2>${lesson ? ERA_S[era] : T("WS01", { n: era + 1, 時代短: ERA_S[era] })}</h2><span>${w.crash ? C.WS02 : C.WS03}</span></div>${g.off && !lesson ? `<p class="sm">${C.WS36}</p>` : ""}${settleHTML(w, who, lesson, con)}
    ${era === 0 && w.crash && !lesson ? `<p class="sm">${C.CR11}</p>` : ""}<p class="fine">${C.WS12}</p><div class="btns">${buttons.map(([t, v, c = "pri"], i) => `<button type="button" class="btn ${c}" data-i="${i}">${t}</button>`).join("")}</div>${DISC}`;
  const mark = $("w-replay").querySelector("em"); if (mark) $("w-replay").scrollLeft = mark.parentElement.offsetLeft - 120;
  const p = new Promise((res) => $("s-settle").querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { hush(); res(buttons[+b.dataset.i][1]); })));
  (async () => { for (const [id, spot] of talk) await say(T(id), { tap: true, spot }); if (!lesson) await hint("HT18"); })();
  return p;
}

// ───────── 一局結算 ─────────
async function result(g) {
  const { G, who, tb } = g, b = G.bank, rank = 1 + b.filter((x) => x > b[0]).length, win = R.winners(b), tie = win.length > 1, firstEnd = !D.end, unlock = tb === "mid" && rank === 1 && !D.hard;
  const r = (D.rec[tb] ||= [0, 0]); r[rank === 1 ? 0 : 1]++; const vs = (D.vs[who[1]] ||= [0, 0]); if (b[0] !== b[1]) vs[b[0] > b[1] ? 0 : 1]++;
  D.rank[tb] = Math.min(D.rank[tb] ?? 9, rank); if (unlock) D.hard = D.fresh = true; save(); game = null; g.done = true;
  const order = who.map((_, i) => i).sort((x, y) => b[y] - b[x] || x - y), top = win.find((i) => i);
  const lineOf = rank === 1 ? table.line(who[1], 4) : table.line(who[top], 3), terms = [...new Set([...g.met, ...g.newTerms])];
  show("result"); sfx(rank === 1 ? "stamp" : "box");
  $("s-result").innerHTML = `<p class="quote">${face("yan", 30)} ${rank === 1 ? (tie ? C.GS32 : pick([C.GS30, C.GS31])) : pick([C.GS33, C.GS34])}</p><h1>${rank === 1 ? (tie ? C.GS03 : C.GS01) : T("GS02", { n: rank })}</h1>${tie ? `<p class="sm mid">${C.GS04}</p>` : ""}
    <ol class="ranks">${order.map((i) => `<li class="${i ? "" : "me"}"><b>${1 + b.filter((x) => x > b[i]).length}</b>${i ? face(who[i], 30) : face("me", 30)}<span>${i ? name(who[i]) : `${esc(me())}（${C.GS07}）`}</span><em>${T("GS05", { x: b[i] })}</em><small>${T("GS06", { n: G.won[i].length })}</small></li>`).join("")}</ol>
    <p class="chat"><b>${name(rank === 1 ? who[1] : who[top])}</b>${C[lineOf]}</p>${who[top] === "le" ? `<p class="sm">${C.WS35}</p>` : ""}${unlock ? `<p class="unl">${C.UN12}</p>` : ""}
    <h3>${C.GS08}</h3><div class="five">${G.log.map((w, i) => `<button type="button" data-w="${i}"><b>${YEAR[i]}</b>${w.exits[0] === null ? "✕ " + C.GS10 : w.solo?.who === 0 ? "◆ " + C.GS11 : "▼ " + C.GS09}<small>${w.took[0]}</small></button>`).join("")}</div>
    <h3>${C.GS12}</h3><div class="tags">${terms.map((t) => `<button type="button" data-g="${t}">${X.terms.find((x) => x.id === t).term}${g.newTerms.includes(t) ? `<i>${C.GS13}</i>` : ""}</button>`).join("")}</div>
    <p class="sm">${T("GS14", { 名字: name(who[1]), w: vs[0], l: vs[1] })}${g.off ? `　${C.GS35}` : ""}</p>
    <div class="btns"><button type="button" class="btn pri" id="r-again">${C.GS15}</button><div class="two"><button type="button" class="btn" id="r-tb">${C.GS16}</button><button type="button" class="btn" id="r-home">${C.GS17}</button></div></div><p class="fine">${C.GS18}</p>${DISC}`;
  const leave = (to) => async () => { hush(); if (unlock) await story([{ art: "home", lines: [[NAMES.heng, "UN01"], [NAMES.k, "UN02"], [YAN, "UN03"], ["", "UN04", "cap"]] }]); if (firstEnd) await ending(rank === 1); else to(); };
  $("r-again").onclick = leave(() => battle(tb)); $("r-tb").onclick = leave(tables); $("r-home").onclick = leave(home);
  $("s-result").querySelectorAll("[data-w]").forEach((x) => (x.onclick = () => { const w = G.log[+x.dataset.w]; ask(`<h2>${T("WS01", { n: w.wave + 1, 時代短: ERA_S[w.wave] })}</h2>${settleHTML(w, who, null, w.note)}`, [[C.CM11, 0]], 0); }));
  $("s-result").querySelectorAll("[data-g]").forEach((x) => (x.onclick = () => term(x.dataset.g)));
  if (!(await hint("HT19")) && rank > 1) await hint(D.tut[2] ? "HT20b" : "HT20");
}

// ───────── 圖鑑 ─────────
const srcList = (a) => `<h3>${C.CM20}</h3><ul class="src">${a.map((s) => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a></li>`).join("")}</ul><p class="sm">${T("srcNote", { d: X.checked })}</p>`;
const EXTRA = { G03: ["CD74"], G04: ["CD72", "CD73"] };
function term(id) {
  const t = X.terms.find((x) => x.id === id);
  return ask(`<h2>${t.term}</h2>${t.alias ? `<p class="sm">${C.CD09}：${t.alias}</p>` : ""}<dl class="gcard"><dt>${C.CD10}</dt><dd>${t.def}</dd><dt>${id === "G04" ? C.CD70 : C.CD11}</dt><dd>${t.ex}${id === "G04" ? "<br>" + C.CD71 : ""}</dd>${(EXTRA[id] || []).map((k) => `<dd class="real">${C[k]}</dd>`).join("")}<dt>${C.CD12}</dt><dd>${t.org}</dd></dl>${srcList(t.src)}`, [[C.CM11, 0]], 0);
}
function book(tab) {
  game = null; show("book"); const nT = D.terms.length, tabs = [T("CD02", { n: [nT, 9] }), T("CD03", { n: D.relics.length }), T("CD04", { n: D.eras.length }), C.CD30];
  const E = [["CD50", "CD51", "CD52"], ["CD53", "CD54", "CD55"], ["CD56", "CD57", "CD58"], ["CD59", "CD60", "CD62"], ["CD63", "CD64", "CD65"]];
  const body = [
    () => `<p class="sm">${C.CD13}</p><div class="tags big3">${X.terms.map((t) => (D.terms.includes(t.id) ? `<button type="button" data-g="${t.id}">${t.term}</button>` : `<span>？<small>${C.CD05}</small></span>`)).join("")}</div>`,
    () => `<div class="relics">${X.eras.map((e, i) => (D.relics.includes(i) ? `<div>${relicArt(i, 64)}<b>${e.relic.name}</b><small>${e.year}</small><p>${e.relic.text}</p></div>` : `<div class="no"><span>？</span><b>${e.year}</b><small>${C.CD06}</small></div>`)).join("")}</div>`,
    () => E.map((k, i) => (D.eras.includes(i) ? `<section class="era">${scene(i)}<h3>${C[k[0]]}</h3><p>${C[k[1]]}</p>${i === 3 ? `<p class="sm">${C.CD61}</p>` : ""}<p class="sm">${C.CD12}：${C[k[2]]}</p><button type="button" class="lk" data-s="${i}">${C.CD08}</button></section>` : `<section class="era no"><h3>${X.eras[i].year}</h3><p>${C.CD07}</p></section>`)).join(""),
    () => `<div class="warnbox"><p><b>${C.CD32}</b></p><p>${C.CD33}</p></div><p class="sm">${C.CD31}</p>${R.HAZ.map((_, h) => `<section class="era"><h3>${hazIcon(h, 26)} ${C["PL" + (19 + h)]}</h3><p>${C[["CD34", "CD35", "CD36", "CD41", "CD42"][h]]}</p><p class="sm">${C.CD43}</p><ul class="wl">${X.eras.map((e, i) => `<li><b>${e.year}</b>${D.warns.includes(`${i}-${h}`) ? e.warn[h] + (h === 3 && i === 3 ? `<small>${C.CD39}</small>` : h === 4 && i === 0 ? `<small>${C.CD40}</small>` : "") : `<small>${C.CD44}</small>`}</li>`).join("")}</ul></section>`).join("")}`,
  ][tab]();
  $("s-book").innerHTML = `<div class="bar"><button type="button" class="ib" id="c-back" aria-label="${C.CM12}">←</button><h2>${C.CD01}</h2></div><div class="tabs" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" aria-selected="${i === tab}" data-t="${i}">${t}</button>`).join("")}</div>${body}${DISC}`;
  $("c-back").onclick = home; $("s-book").querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => book(+b.dataset.t)));
  $("s-book").querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => term(b.dataset.g))); $("s-book").querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => ask(`<h2>${C[E[+b.dataset.s][0]]}</h2>${srcList(X.eras[+b.dataset.s].src)}`, [[C.CM11, 0]], 0)));
}

// ───────── 開始 ─────────
applySet(); sysStill.addEventListener("change", applySet); $("yan-pic").innerHTML = face("yan", 38); $("yan-n").textContent = C.PR16 + " ▸"; $("cover").setAttribute("aria-label", C.PR16);
if (!D.ok) {
  show("home"); $("s-home").innerHTML = `<h1 class="logo">${C.HM01}</h1>${scene("home")}`;
  for (;;) { const v = await ask(`<h2>${C.FI01}</h2><p>${C.FI02}</p><p>${C.FI03}</p>`, [[C.FI05, 1], [C.FI04, 0, ""]]); if (v) break; await about(); }
  D.ok = true; save();
  if (!D.pro) { await prologue(); lesson(0); } else home();
} else home();

// 泡沫時光旅人的畫面與流程：首頁、序章、教學、選桌、波開場、結算、圖鑑、設定、存檔。
// 規則在 bubble-rules.js，牌桌在 bubble-table.js，教學稿在 bubble-tutorial.js，結算挑句子在 bubble-settle.js。
import * as R from "./bubble-rules.js";
import { TABLES } from "./bubble-bots.js";
import { LESSONS, SCRIPT, brief, mute, lessonOdds } from "./bubble-tutorial.js";
import { verdict, concept, TERM } from "./bubble-settle.js";
import { createStreet } from "./bubble-street-ui.js";
import { createShip } from "./bubble-ship-ui.js";
import { createBox } from "./bubble-box-ui.js";
import { createCrew } from "./bubble-crew-ui.js";
import { createDeal } from "./bubble-deal-ui.js";
import { createTale } from "./bubble-tale-ui.js";
import { TALE } from "./bubble-1637.js";
import { createTable } from "./bubble-table.js";
import { scene, face, hazIcon, relicArt } from "./bubble-art.js";
import { NEW, OVER, STOPS } from "./bubble-new.js";

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let C, X;
try { [C, X] = await Promise.all(["copy", "content"].map(async (k) => { const r = await fetch(`bubble/${k}.json` + (window.SV_Q || ""), window.SV_OPT); if (!r.ok) throw new Error(r.status); return r.json(); })); } catch (e) { $("load").innerHTML = "載入失敗，請檢查網路後重新整理。"; throw e; }
Object.assign(C, OVER);
/** 取文案並代入變數；同名變數出現多次時，用陣列依序代入。 */
function T(id, v = {}) {
  const used = {}, s = C[id] ?? X.lines[id] ?? NEW[id]; if (s === undefined) throw new Error(`沒有文案 ${id}`);
  return s.replace(/\{([^}]+)\}/g, (m, k) => { const x = k === "暱稱" ? esc(me()) : v[k]; if (x === undefined) { console.error(`${id} 少了變數 ${k}`); return ""; } return Array.isArray(x) ? x[(used[k] = (used[k] ?? -1) + 1)] ?? "" : x; });
}

// ───────── 存檔 ─────────
const KEY = "sv.bubble";
const FRESH = () => ({ v: 1, ok: false, name: "", story: false, tut: [0, 0, 0, 0, 0], skip: false, rec: {}, rank: {}, vs: {}, hard: false, fresh: false, terms: [], relics: [], eras: [], warns: [], hints: [], end: false, calm: 1, tale: null, street: null, ship: null, box: null, crew: null, deal: null, stop: R.STOP.prefill,
  set: { time: "off", confirm: false, flip: "auto", show: "full", sfx: true, beep: true, buzz: true, still: null, big: false, hints: true } });
let D = FRESH(), broken = false, noStore = false;  // calm：2026-12-25 起倒數預設關閉，沒有這個旗標的舊存檔也關一次
try { const t = localStorage.getItem(KEY); if (t) { const o = JSON.parse(t); if (o?.v !== 1) throw 0; const f = FRESH(); D = { ...f, ...o, set: { ...f.set, ...o.set } }; if (!o.calm) D.set.time = "off"; } } catch { broken = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { noStore = true; } };
save();
const add = (k, v) => { if (D[k].includes(v)) return false; D[k].push(v); save(); return true; };
const me = () => D.name || C.HM05;
const NAMES = { an: "小安", heng: "阿衡", k: "老K", mei: "梅姐", fan: "阿凡", le: "阿樂" };
const name = (id) => (id === "me" ? C.GS07 : NAMES[id]);
const sysStill = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => D.set.still ?? sysStill.matches;
const applySet = () => { document.body.classList.toggle("bigtext", D.set.big); document.body.classList.toggle("still", still()); };
const open = () => D.skip || D.tut[0];  // 對戰開放了沒：做完基本練習，或選了跳過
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
const about = () => ask(`<h2>${C.CM03}</h2>${(OLD ? ["CM04", "CM05", "CM06", "CM07", "CM08", "CM09", "CM10"].map((k) => C[k]) : [C.CM04, NEW["NH-ab5"], NEW["NH-ab6"], NEW["NH-ab7"], C.CM10]).map((t) => `<p>${t}</p>`).join("")}<p><a href="privacy.html" target="_blank" rel="noopener">${C.CM16}</a></p>`, [[C.CM11, 0]], 0);
const rules = () => ask(`<h2>${C.RQ01}</h2><ol class="rq">${["RQ02", "RQ03", "RQ04", "RQ05", "RQ06", "RQ07", "RQ08"].map((k) => `<li>${C[k]}</li>`).join("")}</ol>`, [[C.CM11, 0]], 0);
document.addEventListener("click", (e) => { if (e.target.closest("[data-about]")) about(); });
const DISC = `<p class="disc"><span>${C.CM01.replace(" ⓘ", "")}</span><button type="button" data-about aria-label="${C.CM02}">ⓘ</button></p>`;

// ───────── 阿研的對話框（牌桌、波開場、結算共用）─────────
const SPOT = { seats: "t-seats", btns: "t-btns", hold: "t-hold", gain: "t-gain", pot: "t-pot", haz: "t-haz", road: "t-road", timer: "t-sec", odds: "t-odds", look: "t-look", relic: "t-relic", bank: "t-bank", replay: "w-replay", note: "w-note", stop: "o-stop" };
let talking = null, lit = null;
/** 壓暗畫面，只留 holes 亮著；rings 那幾塊再加跳動的青色框。 */
function light(rings, holes) {
  lit = [rings, holes]; const b = $("bb").getBoundingClientRect(), m = $("mask");
  const box = (e) => { const r = e.getBoundingClientRect(), x = Math.max(3, r.left - b.left - 4), y = Math.max(3, r.top - b.top - 4), x2 = Math.min(b.width - 3, r.right - b.left + 4), y2 = Math.min(b.height - 3, r.bottom - b.top + 4); return r.width ? `M${x} ${y}H${x2}V${y2}H${x}z` : ""; };
  m.children[0].setAttribute("d", `M0 0H${b.width}V${b.height}H0z` + [...new Set([...rings, ...holes])].map(box).join("")); m.children[1].setAttribute("d", rings.map(box).join("")); m.removeAttribute("hidden");
}
function hush() { talking = lit = null; $("yan").hidden = $("cover").hidden = $("tip").hidden = true; $("mask").setAttribute("hidden", ""); }
/** tap：點一下才繼續（回傳 Promise）；沒有 tap 就一直顯示到 hush()。ask：邊說邊等玩家按續抱／出場，按鈕也要亮著。auto：幾毫秒後自己收。 */
function say(html, { tap = false, ask = false, auto = 0, spot = null, label = null } = {}) {
  hush(); $("yan-t").innerHTML = html; $("yan").hidden = false; $("yan-n").hidden = !tap; $("yan").classList.toggle("tap", tap);
  const play = document.body.dataset.scr === "play", el = spot === "haz0" ? $("t-haz").firstElementChild : spot && $(SPOT[spot]);
  if (el && !play) el.scrollIntoView({ block: "center" });
  light(el ? [el] : ask ? [$("t-btns")] : [], ask && spot !== "hold" ? [$("t-hold"), $("t-exit")] : []);
  // 對話框放在牌路下緣（別的畫面放最下面）；會蓋到正在講的東西就改放上面
  const b = $("bb").getBoundingClientRect(), y = $("yan"), r = el?.getBoundingClientRect(), hit = () => { const q = y.getBoundingClientRect(); return r && r.height < b.height * .6 && q.top < r.bottom + 7 && q.bottom > r.top - 7; };
  y.style.top = ""; y.style.bottom = (play ? b.bottom - $("t-road").getBoundingClientRect().bottom + (label && r?.top > b.top + b.height / 2 ? 36 : 10) : 38) + "px";
  if (spot === "road" && play) y.style.bottom = "44px";  // 講牌路時放到按鈕那裡（這時按鈕都不能按）
  else if (hit()) { y.style.bottom = "auto"; y.style.top = "50px"; }
  if (el && label) { const t = $("tip"); t.textContent = T(label); t.hidden = false; t.style.top = r.top - b.top - 28 + "px"; t.style.left = Math.max(6, Math.min(r.left - b.left, b.width - t.offsetWidth - 6)) + "px"; }
  if (!tap) return Promise.resolve();
  $("cover").hidden = false; if (!isOpen()) $("cover").focus({ preventScroll: true });
  return new Promise((res) => { const t = (talking = () => { if (talking !== t) return; hush(); res(); }); if (auto) { const tick = () => { if (talking !== t) return; if (isOpen() || document.hidden) setTimeout(tick, 300); else t(); }; setTimeout(tick, auto); } });
}
$("cover").onclick = () => talking?.(); $("yan").onclick = () => talking?.();
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (isOpen()) sheetEsc?.(); else if (document.body.dataset.scr === "play") pause(); }
  else if (talking && !isOpen() && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopImmediatePropagation(); talking(); }
}, true);
/** 第一次遇到才出現的小提示。回傳有沒有出現。每波最多一則新的，免得一次塞太多；和操作有關的三則不受限（沒說到的留到之後）。 */
const MUST = ["HT06", "HT07", "HT16"]; let hinted = false;
async function hint(id, v) {
  if (!D.set.hints || D.hints.includes(id) || (hinted && !MUST.includes(id))) return false;
  if (!MUST.includes(id)) hinted = true; add("hints", id);
  await say(T(id, v) + (id === "HT13" && !D.tut[3] ? C.HT13b : ""), { tap: true, auto: 4000 }); return true;
}

// ───────── 牌桌 ─────────
let game = null;  // 正在玩的一局或一關
const table = createTable({ $, T, X, set: () => D.set, still, sfx, buzz, isOpen, sheet, say, hush, saying: () => !!talking, hint, name,
  onSeen: (e, h) => { add("warns", `${e}-${h}`); if (h === 3 && !game?.lesson && add("terms", "G09")) game?.newTerms.push("G09"); },
  onTimeout: async () => {
    const v = await ask(`<h2>${C.PA21}</h2><p>${C.HT08}</p><p>${C.PA22}</p><p class="sm">${C.PA25}</p>`, [[C.PA23, 0], [C.PA24, "slow", ""], [C.PA30, "off", ""]], 0);
    if (v) { D.set.time = v; save(); if (v !== "off") await ask(`<p>${T("PA26", { 秒: 20 })}</p>`, [[C.CM11, 0]], 0); }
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
addEventListener("resize", () => { if (document.body.dataset.scr === "play") table.redraw(); if (lit) light(...lit); });

/** 劇情：每格 {art, lines:[[誰, 文案編號, 樣式]]}，點一下出下一句；whole：一格的句子一次出完。 */
function story(panels, { note = null, last = null, whole = false } = {}) {
  show("story");
  return new Promise((res) => {
    let p = 0, n = 1;
    const draw = () => {
      const s = panels[p]; if (n === 1) sfx("tap");
      $("s-story").innerHTML = `<div class="bar"><h2>${panels.length > 1 ? `${p + 1}／${panels.length}` : ""}</h2><button type="button" class="lk" id="y-skip">${C.PR15}</button></div>${scene(s.art)}
        <button type="button" id="y-box" aria-label="${C.PR16}">${p === 0 && note ? `<p class="sm">${note}</p>` : ""}<div aria-live="polite">${s.lines.slice(0, whole ? 9 : n).map(([who, id, cls = ""]) => `<p class="${who ? "" : "act"} ${cls}">${who ? `<b>${who === "me" ? esc(me()) : who}</b>` : ""}${T(id)}</p>`).join("")}</div><span class="next">${C.PR16} ▸</span></button>`;
      $("y-skip").onclick = () => res(); $("y-box").onclick = () => { if (!whole && n < s.lines.length) n++; else if (++p < panels.length) n = 1; else return res(); draw(); };
      $("y-box").focus({ preventScroll: true }); $("y-box").scrollTop = 1e4;
    };
    draw();
  }).then(() => last?.());
}
const YAN = C.PR17;
const prologue = () => story([
  { art: "p0", lines: [["", "NS-1a"], ["me", "NS-1b"]] }, { art: "p1", lines: [["", "NS-2"]] }, { art: "home", lines: [["", "NS-3a"], [YAN, "NS-3b"]] },
  { art: "five", lines: [[YAN, "NS-4"]] }, { art: "cabin", lines: [[YAN, "NS-5a"], ["me", "NS-5b"], [YAN, "NS-5c"]] }, { art: 0, lines: [["", "NS-6a"], [YAN, "NS-6b"]] }], { note: C.PR01, whole: true }).then(() => { D.story = true; save(); });
async function ending(first = null) {
  await story([{ art: "p2", lines: [["", "ED01", "cap"]] }, { art: "end", lines: [["", "ED02"], ["", "ED03"], [YAN, "ED04"]] }, { art: "end", lines: [["", "ED05"], ["", "ED05b"], ["", "ED06"]] }, { art: "end", lines: [["me", "ED07"], [YAN, "ED08"], ["", "ED09"], ["me", "ED10"]] }, { art: "p0", lines: [[YAN, "ED11"], ["", "ED12"], ...(first === null ? [] : [["", first ? "ED14" : "ED15"]])] }]);
  D.end = true; save(); sfx("stamp");
  $("s-story").innerHTML = `<div class="fin">${scene("home")}<h1>${C.ED13}</h1><p class="app">${C.ED16}</p><p class="sm">${C.ED20}</p><a class="btn" href="yue.html" aria-label="${C.ED23}">${C.ED21}</a><button type="button" class="btn pri" id="y-home">${C.ED22}</button></div>${DISC}`;
  await new Promise((r) => ($("y-home").onclick = r)); home();
}

// ───────── 飛船版（2026-12-27 起的主玩法；街上版在 ?street=1、故事版在 ?tale=1、舊牌桌在 ?old=1）─────────
const Q = new URLSearchParams(location.search), OLD = Q.has("old"), TOLD = Q.has("tale"), STREET = Q.has("street"), BOX = Q.has("box"), CREW = Q.has("crew"), DEAL = Q.has("deal");
const realSrc = (name, x) => ask(`<h2>${name}</h2><p>${x.end}</p><p class="sm">${NEW["NK-note"]}</p>${srcList(x.src, "2026-12-25")}`, [[NEW["NA-ok"], 0]], 0);
/** 三關各自最好的星星；第一版只有一關，存的是一個數字。 */
const shipSt = () => [0, 1, 2].map((i) => (Array.isArray(D.ship?.st) ? D.ship.st[i] : i ? 0 : D.ship?.st) || 0);
const ship = createShip({ $, show, sfx, buzz, isOpen, still, disc: DISC, settings: () => settings(), saved: () => ({ n: D.ship?.n || 0, st: shipSt() }), speed: Math.min(8, +Q.get("speed") || 1),
  onEnd: ({ no, st }) => { const a = shipSt(); a[no] = Math.max(a[no], st); D.ship = { n: (D.ship?.n || 0) + 1, st: a }; save(); }, sources: realSrc });
const box = createBox({ $, show, sfx, buzz, isOpen, still, disc: DISC, settings: () => settings(), saved: () => D.box || { n: 0, st: 0 }, speed: Math.min(8, +Q.get("speed") || 1), onEnd: (st) => { D.box = { n: (D.box?.n || 0) + 1, st: Math.max(D.box?.st || 0, st) }; save(); }, sources: realSrc });
const crewD = () => ({ n: 0, best: 0, seen: [], ...D.crew });
const crew = createCrew({ $, show, sfx, buzz, isOpen, still, disc: DISC, settings: () => settings(), saved: crewD, speed: Math.min(8, +Q.get("speed") || 1), onTrip: (c) => { const d = crewD(); if (!d.seen.includes(c)) d.seen.push(c); D.crew = d; save(); }, onEnd: (n) => { const d = crewD(); D.crew = { ...d, n: d.n + 1, best: Math.max(d.best, n) }; save(); },
  // 出處收在圖鑑裡：遇過的垮法才翻開
  book: () => ask(`<h2>${NEW["NC-bt"]}</h2>${[["none", 0], ["herd", 1], ["loan", 2], ["empty", 3], ["swan", null]].map(([k, i]) => (crewD().seen.includes(k) ? `<p><b>${NEW["NC-w-" + k]}</b><br>${NEW["NC-y-" + k]}</p>${i === null ? "" : srcList(STOPS[i].src, "2026-12-25")}` : `<p class="sm">？　${NEW["NC-none"]}</p>`)).join("")}<p class="sm">${NEW["NK-note"]}</p>`, [[NEW["NA-ok"], 0]], 0) });
const deal = createDeal({ light, hush, onTaught: () => { D.deal = { ...D.deal, tut: 1 }; save(); }, $, show, sfx, buzz, isOpen, still, disc: DISC, settings: () => settings(), saved: () => D.deal, speed: Math.min(8, +Q.get("speed") || 1), onEnd: ({ win, x }) => { D.deal = { ...D.deal, n: (D.deal?.n || 0) + 1, win: (D.deal?.win || 0) + win, best: Math.max(D.deal?.best || 0, x) }; save(); }, sources: () => realSrc(NEW["ND-e0"], STOPS[0]) });
const street = createStreet({ $, show, sfx, buzz, isOpen, still, disc: DISC, settings: () => settings(), saved: () => [0, 1, 2].map((i) => D.street?.st?.[i] || 0),
  onEnd: ({ no, st }) => { const a = [0, 1, 2].map((i) => D.street?.st?.[i] || 0); a[no] = Math.max(a[no], st); D.street = { n: (D.street?.n || 0) + 1, st: a }; save(); },
  sources: realSrc });
const tale = createTale({ $, show, sfx, buzz, me: () => esc(me()), name, ask, srcList: (...a) => srcList(...a), disc: DISC, home: () => home(), onEnd: (r) => { D.tale = { n: (D.tale?.n || 0) + 1, ...r }; save(); } });
const taleSeed = () => new URLSearchParams(location.search).get("seed") || `${Date.now()}-${Math.random()}`;
async function front() {
  game = null; show("home"); const t = D.tale;
  $("s-home").innerHTML = `<div class="bar"><span class="gap"></span><button type="button" class="lk" id="h-set">${C.CM14}</button></div>
    <h1 class="logo">${C.HM01}</h1><p class="btag">${NEW["NH-tag"]}<b>${NEW.trial}</b></p>${scene("home")}
    <label class="name" style="margin-top:12px"><span class="sr">${C.HM04}</span><input id="h-name" maxlength="8" value="${esc(D.name)}" placeholder="${C.HM04}" autocomplete="off"></label>
    <div class="stack"><button type="button" class="btn pri" id="h-tale">${NEW["NH-go"]}<small>${t ? NEW["NH-again"] : NEW["NH-min"]}</small></button>${t ? `<button type="button" class="btn" id="h-full">${NEW["NH-story"]}</button>` : ""}</div>
    ${t ? `<p class="sm mid" id="h-last">${T("NH-best", { t: T(t.gave ? "NH-gave" : { crash: "NH-crash", early: "NH-early", ticket: "NH-ticket", extra: "NH-extra" }[t.end], { x: t.x }) })}</p>` : ""}<p class="sm mid">${NEW["NH-next"]}</p>${noStore ? `<p class="sm">${C.ER07}</p>` : ""}${DISC}`;
  $("h-name").onchange = (e) => { D.name = e.target.value.trim().slice(0, 8); save(); };
  $("h-tale").onclick = () => (t ? tale.replay(TALE) : tale.play(TALE, { seed: taleSeed(), first: true })); if (t) $("h-full").onclick = () => tale.play(TALE, { seed: taleSeed(), first: false });
  $("h-set").onclick = async () => { await settings(); if (document.body.dataset.scr === "home") home(); };
  if (broken) { broken = false; await ask(`<p>${C.ER08}</p>`, [[C.CM11, 0]], 0); }
}

// ───────── 首頁 ─────────
async function home() {
  if (!OLD) return TOLD ? front() : STREET ? street.play(taleSeed()) : BOX ? box.play(taleSeed()) : CREW ? crew.play(taleSeed()) : DEAL ? deal.play(taleSeed()) : ship.play(taleSeed());
  game = null; show("home"); const n = D.tut.slice(1).filter(Boolean).length, can = open();
  $("s-home").innerHTML = `<div class="bar"><span class="gap"></span><button type="button" class="lk" id="h-rule">${C.RQ01}</button><button type="button" class="lk" id="h-set">${C.CM14}</button></div>
    <h1 class="logo">${C.HM01}</h1><p class="btag">${C.HM02}<b>${NEW.trial}</b></p>${scene("home")}
    <p class="quote">${face("yan", 26)} ${C.HM03}</p>
    <label class="name"><span class="sr">${C.HM04}</span><input id="h-name" maxlength="8" value="${esc(D.name)}" placeholder="${C.HM04}" autocomplete="off"></label>
    <div class="stack"><button type="button" class="btn pri" id="h-go" ${can ? "" : "disabled"}>${can ? "" : "🔒 "}${C.HM06}${can ? (D.fresh ? `<small>${C.UN13}</small>` : "") : `<small>${C.HM07}</small>`}</button>
    <button type="button" class="btn ${can ? "" : "pri"}" id="h-tut">${D.tut[0] ? `${NEW["NT-title"]}<small>${T("NT-n", { n })}</small>` : NEW["NT-start"]}</button>
    <div class="two"><button type="button" class="btn" disabled>${C.HM08}<small>${NEW.wip}</small></button><button type="button" class="btn" id="h-book">${C.HM12}</button></div></div>${noStore ? `<p class="sm">${C.ER07}</p>` : ""}${DISC}`;
  $("h-name").onchange = (e) => { D.name = e.target.value.trim().slice(0, 8); save(); };
  $("h-go").onclick = tables; $("h-tut").onclick = async () => { if (!D.story) await prologue(); if (D.tut[0]) tutor(); else lesson(0); }; $("h-book").onclick = () => book(0); $("h-rule").onclick = rules; $("h-set").onclick = async () => { await settings(); if (document.body.dataset.scr === "home" && !game) home(); };
  if (broken) { broken = false; await ask(`<p>${C.ER08}</p>`, [[C.CM11, 0]], 0); }
}

// ───────── 設定 ─────────
function settings() {
  const S = D.set, sel = (k, id, o) => `<label class="set"><span>${C[id]}</span><select data-k="${k}">${o.map(([v, t]) => `<option value="${v}" ${String(S[k]) === v ? "selected" : ""}>${C[t]}</option>`).join("")}</select></label>`;
  const chk = (k, id, small = "", off = false) => `<label class="set"><span>${C[id]}${small ? `<small>${small}</small>` : ""}</span><input type="checkbox" data-k="${k}" ${S[k] ? "checked" : ""} ${off ? "disabled" : ""}></label>`;
  return new Promise((res) => {
    const end = () => { closeSheet(); applySet(); res(); }, go = (f) => async () => { closeSheet(); res(); if (game) { table.abort(); game = null; } await f(); };
    if (!OLD) {
      sheet(`<h2>${C.CM14}</h2>${chk("sfx", "ST14", C.ST27)}${chk("buzz", "ST16", navigator.vibrate ? "" : C.ST17, !navigator.vibrate)}${sel("still", "ST18", [["null", "ST19"], ["true", "ST06"], ["false", "ST07"]])}${chk("big", "ST20")}
        <div class="btns"><button type="button" class="btn pri" id="st-x">${C.CM11}</button><button type="button" class="lk" id="st-ab">${C.CM15}</button></div>`, end);
      $("sheet").querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { const k = i.dataset.k; S[k] = i.type === "checkbox" ? i.checked : JSON.parse(i.value); save(); applySet(); }));
      $("st-x").onclick = end; $("st-ab").onclick = async () => { await about(); await settings(); res(); }; return;
    }
    sheet(`<h2>${C.CM14}</h2>${sel("time", "ST01", [["std", "ST02"], ["slow", "ST03"], ["off", "ST04"]])}${chk("confirm", "ST05")}${sel("flip", "ST08", [["auto", "ST09"], ["tap", "ST10"]])}${sel("show", "ST11", [["full", "ST12"], ["short", "ST13"]])}
      ${chk("sfx", "ST14", C.ST27)}${chk("beep", "ST38")}${chk("buzz", "ST16", navigator.vibrate ? "" : C.ST17, !navigator.vibrate)}${sel("still", "ST18", [["null", "ST19"], ["true", "ST06"], ["false", "ST07"]])}${chk("big", "ST20")}${chk("hints", "ST22")}
      <div class="btns"><button type="button" class="btn pri" id="st-x">${C.CM11}</button><button type="button" class="btn" id="st-hint">${C.ST23}</button>${game ? "" : `${D.story ? `<button type="button" class="btn" id="st-pro">${C.ST24}</button>` : ""}<button type="button" class="btn" id="st-tut">${C.ST25}</button>${D.end ? `<button type="button" class="btn" id="st-end">${C.ST26}</button>` : ""}<button type="button" class="btn danger" id="st-clr">${C.ST29}</button>`}<button type="button" class="lk" id="st-ab">${C.CM15}</button></div>`, end);
    $("sheet").querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { const k = i.dataset.k; S[k] = i.type === "checkbox" ? i.checked : k === "still" ? JSON.parse(i.value) : i.value; if (k === "big" && S.big) S.confirm = true; save(); if (k === "time") { table.relimit(); } }));
    $("st-x").onclick = end; $("st-hint").onclick = () => { D.hints = []; save(); $("st-hint").textContent = C.ST34; $("st-hint").disabled = true; }; $("st-ab").onclick = async () => { await about(); await settings(); res(); };
    if (!game) {
      if (D.story) $("st-pro").onclick = go(() => prologue().then(home)); if (D.end) $("st-end").onclick = go(() => ending());
      $("st-tut").onclick = go(() => { full = true; tutor(); });
      $("st-clr").onclick = async () => { closeSheet(); if (await ask(`<h2>${C.ST30}</h2><p>${C.ST31}</p>`, [[C.ST33, 0], [C.ST32, 1, "danger"]], 0)) { D = { ...FRESH(), ok: true }; save(); applySet(); } res(); home(); };
    }
  });
}

// ───────── 教學 ─────────
let full = false;  // 從設定「重看新手教學」進來：重玩也給完整說明
const TNAME = ["TU03", "TU04", "TU05", "TU06", "TU07"];
function tutor() {
  game = null; show("tutor"); const n = D.tut.slice(1).filter(Boolean).length;
  const row = (i, t) => `<button type="button" class="row" data-n="${i}"><b>${i || "★"}</b><span>${t}<small>${C.TU08}</small></span><i>${D.tut[i] ? "✓" : ""}</i></button>`;
  $("s-tutor").innerHTML = `<div class="bar"><button type="button" class="ib" id="u-back" aria-label="${C.CM12}">←</button><h2>${NEW["NT-title"]}</h2><span>${T("NT-n", { n })}</span></div>
    <div class="rows">${row(0, NEW["NT-base"])}</div><p class="hd">${NEW["NT-adv"]}</p><div class="rows">${TNAME.slice(1).map((k, i) => row(i + 1, C[k])).join("")}</div>${DISC}`;
  $("u-back").onclick = home; $("s-tutor").querySelectorAll(".row").forEach((b) => (b.onclick = () => lesson(+b.dataset.n)));
}
async function lesson(i) {
  const L = LESSONS[i], basic = i === 0, seen = !basic && !!D.tut[i] && !full, G = R.newGame({ seed: "lesson" + i, fixed: [L.cards], waves: 1 }), g = (game = { lesson: L, G, newTerms: [], used: [] });
  let mode = seen ? "brief" : "full"; const base = SCRIPT[i], S = new Proxy(base, { get: (_, k) => (mode === "full" ? base : mode === "brief" ? brief(base) : mute(base))[k] });
  add("eras", L.era);
  const go = async () => { if (i > 0) await ask(`${scene(L.era)}<p class="sm">${T("TU12", { n: i })}</p><h2>${C[TNAME[i]]}</h2>`, [[C.PA02, 0]], 0); };
  await go(); if (game !== g) return;
  const stop = L.stop ? await opening({ G, era: L.era, lesson: S }) : null; if (game !== g) return;
  show("play"); $("t-title").textContent = T(basic ? "NT-bar0" : "NT-bar", { n: i, 時代: ERA_S[L.era] }); $("s-play").classList.toggle("lite", basic); $("t-disc").hidden = false;
  const tag = () => { $("t-mute").hidden = false; $("t-mute").textContent = basic ? C.TU14 : mode === "full" ? C.TU13 : C.TU22; };
  tag(); $("t-mute").onclick = async () => {
    if (basic) { if (open() || await ask(`<h2>${C.TU36}</h2><p>${C.TU15}</p>`, [[C.TU16, 0], [C.TU17, 1, ""]], 0)) { D.skip = true; save(); quit(home); } return; }
    mode = mode === "full" ? "mute" : "full"; hush(); tag();
  };
  R.startWave(G, [stop]); const who = ["me", ...L.bots.map((b) => b[0])];
  await table.play(G, { who, era: L.era, timed: !!L.stop, lesson: L, manual: !L.stop && !basic, script: S }); if (game !== g) return;
  $("t-mute").hidden = true; const w = G.log[0], v = verdict(w, 0); D.tut[i] = 1; save();
  if (w.solo?.who === 0) add("relics", L.era);
  if (basic) return practiced(w);
  await settle(w, who, { g, talk: S.end({ solo: w.solo?.who === 0, took: w.took[0], best: v.best.take }), lesson: L, buttons: [[i < 4 ? C.TU20 : C.TU27, "next"], [C.TU19, "again", ""], [C.TU21, "menu", ""]] }).then((a) => {
    if (a === "again") return lesson(i); if (a === "menu") return tutor(); if (i < 4) return lesson(i + 1);
    full = false; sfx("stamp"); show("story"); $("s-story").innerHTML = `<div class="fin">${scene(4)}<h1 class="stamped">${C.TU27}</h1><p class="quote">${face("yan", 30)} ${C["TS5-09"]}</p><button type="button" class="btn pri" id="u-play">${C.TU28}</button><button type="button" class="btn" id="u-home">${C.TU29}</button></div>${DISC}`; $("u-play").onclick = tables; $("u-home").onclick = home;
  });
}

/** 基本練習的結尾：不放長條圖和觀念卡，只講結果和三條規則，然後直接上桌。 */
function practiced(w) {
  const at = w.exits[0], a = at ? R.holdSeries(w.order, 4, 0, w.exits)[at - 1] : 0, b = w.took[0] - a;
  game = null; show("story"); sfx(w.took[0] ? "stamp" : "box");
  $("s-story").innerHTML = `<div class="fin prac"><h1>${w.took[0] ? T("NE-win", { x: w.took[0] }) : NEW["NE-crash"]}</h1>${at && b ? `<p>${T("NE-pot", { a, b })}</p>` : ""}<p>${NEW["NE-only"]}</p><ol class="three">${["NE-r1", "NE-r2", "NE-r3"].map((k) => `<li>${NEW[k]}</li>`).join("")}</ol>
    <button type="button" class="btn pri" id="u-play">${NEW["NE-go"]}</button><button type="button" class="btn" id="u-again">${NEW["NE-again"]}</button><button type="button" class="lk" id="u-home">${C.TU29}</button></div>${DISC}`;
  $("u-play").onclick = () => battle("easy"); $("u-again").onclick = () => lesson(0); $("u-home").onclick = home;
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
  const G = R.newGame({ seed }), g = (game = { tb, G, who, used: [], newTerms: [], met: [] });
  for (let i = 0; i < R.WAVES; i++) {
    hinted = false; const stop = await opening({ G, era: i }); if (game !== g) return;
    add("eras", i); hinted = false; R.startWave(G, [stop]);
    show("play"); $("s-play").classList.remove("lite"); $("t-mute").hidden = true;
    await table.play(G, { who, era: i, timed: i > 0, goal: () => goal(G, who) }); if (game !== g) return;
    const w = G.log[i]; if (w.solo?.who === 0) for (const r of w.solo.relics) add("relics", r.era);
    await station(w, who, g); if (game !== g) return;
  }
  result(g);
}
/** 牌桌最上面那行：第幾站、第幾名、差多少。 */
function goal(G, who) {
  const b = G.bank, n = G.wave + 1, r = 1 + b.filter((x) => x > b[0]).length, rest = b.slice(1), top = Math.max(...rest), 名字 = name(who[1 + rest.indexOf(top)]);
  return b.every((x) => !x) ? T("NG-0", { n }) : r > 1 ? T("NG-low", { n, r, 名字, x: top - b[0] }) : top === b[0] ? T("NG-tie", { n }) : T("NG-top", { n, 名字, x: b[0] - top });
}

/** 離站：收下多少、判斷回顧、真實的結局。長條圖與事後最佳收在「看細節」。 */
function station(w, who, g) {
  show("settle"); w.note = noteOf(w, g); const i = w.wave, S = STOPS[i], r = (w.review = R.review(w, 0)), f = (x) => String(Math.round(x * 10) / 10), a = w.exits[0], c = R.crashAt(w.order);
  const V = { good: "NR-good", lucky: "NR-lucky", early: "NR-early", dodge: "NR-dodge", even: "NR-even", unlucky: "NR-unlucky", paid: "NR-paid", evenbad: "NR-evenbad" }[r.kind];
  $("s-settle").innerHTML = `<div class="bar"><h2>${T("WS01", { n: i + 1, 時代短: ERA_S[i] })}</h2><button type="button" class="lk" id="w-all">${NEW["NR-all"]}</button></div>
    <h1 class="gotn">${a === null ? NEW["NR-zero"] : T("NR-got", { x: w.took[0] })}${a !== null && c ? `<small>${T("NR-next", { k: c - a })}</small>` : ""}</h1>
    <section class="card2" id="w-review"><h3>${NEW["NR-title"]}</h3><p class="vt">${NEW[V]}</p><p>${T(r.out ? "NR-out" : "NR-hold", { n: r.at, left: r.n, c: r.crash, x: r.x })}${T("NR-why", { u: f(r.up), d: f(r.down) })}</p><p class="sm">${NEW["NR-note"]}</p></section>
    <section class="card2"><h3>${NEW["NR-real"]}</h3><p>${S.end}</p><p class="tk">${S.take}</p><button type="button" class="lk" id="w-src">${NEW["NR-src"]}</button></section>
    <p class="got">${T("WS11", { x: w.took, 名字: who.slice(1).map(name) })}</p><div class="btns"><button type="button" class="btn pri" data-i="0">${i < 4 ? T("WS13", { 年份: YEAR[i + 1] }) : C.WS14}</button></div><p class="fine">${C.WS12}</p>${DISC}`;
  $("w-all").onclick = () => detail(w, who); $("w-src").onclick = () => ask(`<h2>${ERA_S[i]}</h2>${srcList(S.src, "2026-12-25")}`, [[C.CM11, 0]], 0);
  return new Promise((res) => ($("s-settle").querySelector("[data-i]").onclick = () => res()));
}
const detail = (w, who) => ask(`<h2>${T("WS01", { n: w.wave + 1, 時代短: ERA_S[w.wave] })}</h2>${settleHTML(w, who, null, w.note)}`, [[C.CM11, 0]], 0);

/** 進站：背景兩句、這站的主角警訊、停利單。回傳停利單數字或 null。第一局的第 1 站（plain）先不提停利單。lesson：進階練習第 5 關，只講停利單。 */
function opening({ G, era, lesson = null }) {
  show("open"); const plain = !lesson && era === 0 && !D.end && !D.tut[4], F = R.FOCUS[era], timed = era > 0 && D.set.time !== "off"; let stop = null;
  return new Promise((res) => {
    const chips = () => { const q = [10, 20, 30]; $("o-chips").innerHTML = [["", C.WO29], ...q.map((x) => [x, x]), ["own", stop && !q.includes(stop) ? stop : C.WO30]].map(([v, t]) => { const on = v === "" ? stop === null : v === "own" ? stop !== null && !q.includes(stop) : stop === v; return `<button type="button" class="schip ${on ? "on" : ""}" aria-pressed="${on}" data-v="${v}">${t}${lesson && v === 20 ? `<small>${C.TU35}</small>` : ""}</button>`; }).join("");
      $("o-chips").querySelectorAll("button").forEach((b) => (b.onclick = async () => { const v = b.dataset.v; sfx("tap"); if (v === "" && lesson) return void say(T("TS5-02b"), { tap: true, spot: "stop" }); if (v === "own") { const x = await number(stop ?? D.stop); if (x === null) return; stop = x; } else stop = v === "" ? null : +v; if (stop) { D.stop = stop; save(); } hush(); chips(); })); $("o-go").disabled = !!lesson && stop === null; };
    $("s-open").innerHTML = `<div class="bar"><h2>${lesson ? C.TU07 : goal({ bank: G.bank, wave: era }, game.who)}</h2>${lesson ? "" : `<button type="button" class="ib" id="o-menu" aria-label="${C.CM13}">☰</button>`}</div>
      <div class="oart">${scene(era)}<b class="stampy">${C["WO0" + (era + 2)]}</b><small>${C.WO24}</small></div><p id="o-bg">${STOPS[era].open}</p>
      ${lesson ? "" : `<div class="card2 focusbox">${hazIcon(F, 46)}<div><small>${NEW["NO-focus"]}</small><b>${C["PL" + (19 + F)]}</b><small>${NEW["NO-more"]}</small></div></div>`}
      <div id="o-stop" ${plain ? "hidden" : ""}><p><b>${C.WO28}</b></p><div class="schips" id="o-chips"></div><p class="sm">${C.WO31}<br>${C.WO32}</p></div>
      ${timed ? `<p class="sm">${T("WO34", { 秒: D.set.time === "slow" ? 20 : 8 })}</p>` : ""}<button type="button" class="btn pri" id="o-go">${lesson ? C.WO35 : T("NO-go", { n: era + 1 })}</button>${DISC}`;
    chips(); $("o-go").onclick = () => { hush(); res(stop); }; if (!lesson) $("o-menu").onclick = () => pause();
    if (lesson?.open) (async () => { await say(T(lesson.open[0]), { tap: true, spot: "stop", label: "TU26" }); say(T(lesson.open[1]), { spot: "stop" }); })(); else if (!lesson && !plain && !D.tut[4]) hint("HT02");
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
  if (!c) return null; g.used.push(c.id); const t = TERM[c.key]; if (t) { if (add("terms", t)) g.newTerms.push(t); g.met?.includes(t) || g.met?.push(t); } return c;
}
function settle(w, who, { g, lesson = null, talk = [], buttons }) {
  show("settle"); const con = (w.note = noteOf(w, g)), era = lesson ? lesson.era : w.wave;
  $("s-settle").innerHTML = `<div class="bar"><h2>${lesson ? ERA_S[era] : T("WS01", { n: era + 1, 時代短: ERA_S[era] })}</h2><span>${w.crash ? C.WS02 : C.WS03}</span></div>${settleHTML(w, who, lesson, con)}
    <p class="fine">${C.WS12}</p><div class="btns">${buttons.map(([t, v, c = "pri"], i) => `<button type="button" class="btn ${c}" data-i="${i}">${t}</button>`).join("")}</div>${DISC}`;
  const mark = $("w-replay").querySelector("em"); if (mark) $("w-replay").scrollLeft = mark.parentElement.offsetLeft - 120;
  const p = new Promise((res) => $("s-settle").querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { hush(); res(buttons[+b.dataset.i][1]); })));
  (async () => { for (const [id, spot] of talk) await say(T(id), { tap: true, spot }); })();
  return p;
}

// ───────── 一局結算 ─────────
async function result(g) {
  const { G, who, tb } = g, b = G.bank, rank = 1 + b.filter((x) => x > b[0]).length, win = R.winners(b), tie = win.length > 1, firstEnd = !D.end, unlock = tb === "mid" && rank === 1 && !D.hard;
  const r = (D.rec[tb] ||= [0, 0]); r[rank === 1 ? 0 : 1]++; const vs = (D.vs[who[1]] ||= [0, 0]); if (b[0] !== b[1]) vs[b[0] > b[1] ? 0 : 1]++;
  D.rank[tb] = Math.min(D.rank[tb] ?? 9, rank); if (unlock) D.hard = D.fresh = true; save(); game = null; g.done = true;
  const order = who.map((_, i) => i).sort((x, y) => b[y] - b[x] || x - y), top = win.find((i) => i);
  const lineOf = rank === 1 ? table.line(who[1], 4) : table.line(who[top], 3), terms = [...new Set([...g.met, ...g.newTerms])];
  const risk = G.log.filter((w) => w.review.risky).length, hurt = G.log.filter((w) => w.review.risky && w.exits[0] === null).length;
  hinted = false; show("result"); sfx(rank === 1 ? "stamp" : "box");
  $("s-result").innerHTML = `<p class="quote">${face("yan", 30)} ${rank === 1 ? (tie ? C.GS32 : pick([C.GS30, C.GS31])) : pick([C.GS33, C.GS34])}</p><h1>${rank === 1 ? (tie ? C.GS03 : C.GS01) : T("GS02", { n: rank })}</h1>${tie ? `<p class="sm mid">${C.GS04}</p>` : ""}
    <ol class="ranks">${order.map((i) => `<li class="${i ? "" : "me"}"><b>${1 + b.filter((x) => x > b[i]).length}</b>${i ? face(who[i], 30) : face("me", 30)}<span>${i ? name(who[i]) : `${esc(me())}（${C.GS07}）`}</span><em>${T("GS05", { x: b[i] })}</em><small>${T("GS06", { n: G.won[i].length })}</small></li>`).join("")}</ol>
    <p class="chat"><b>${name(rank === 1 ? who[1] : who[top])}</b>${C[lineOf]}</p>${who[top] === "le" ? `<p class="sm">${C.WS35}</p>` : ""}${unlock ? `<p class="unl">${C.UN12}</p>` : ""}
    <h3>${NEW["NF-five"]}</h3><ul class="take">${STOPS.map((x, i) => `<li>${hazIcon(R.FOCUS[i], 24)}<b>${YEAR[i]}</b><span>${x.take}</span></li>`).join("")}</ul><p id="r-risk">${risk ? T("NF-risk", { n: risk, m: hurt }) : NEW["NF-calm"]}</p>
    <h3>${C.GS08}</h3><div class="five">${G.log.map((w, i) => `<button type="button" data-w="${i}"><b>${YEAR[i]}</b>${w.exits[0] === null ? "✕ " + C.GS10 : w.solo?.who === 0 ? "◆ " + C.GS11 : "▼ " + C.GS09}<small>${w.took[0]}</small></button>`).join("")}</div>
    <h3>${C.GS12}</h3><div class="tags">${terms.map((t) => `<button type="button" data-g="${t}">${X.terms.find((x) => x.id === t).term}${g.newTerms.includes(t) ? `<i>${C.GS13}</i>` : ""}</button>`).join("")}</div>
    <p class="sm">${T("GS14", { 名字: name(who[1]), w: vs[0], l: vs[1] })}</p>
    <div class="btns"><button type="button" class="btn pri" id="r-again">${C.GS15}</button><div class="two"><button type="button" class="btn" id="r-tb">${C.GS16}</button><button type="button" class="btn" id="r-home">${C.GS17}</button></div></div><p class="fine">${C.GS18}</p>${DISC}`;
  const leave = (to) => async () => { hush(); if (unlock) await story([{ art: "home", lines: [[NAMES.heng, "UN01"], [NAMES.k, "UN02"], [YAN, "UN03"], ["", "UN04", "cap"]] }]); if (firstEnd) await ending(rank === 1); else to(); };
  $("r-again").onclick = leave(() => battle(tb)); $("r-tb").onclick = leave(tables); $("r-home").onclick = leave(home);
  $("s-result").querySelectorAll("[data-w]").forEach((x) => (x.onclick = () => detail(G.log[+x.dataset.w], who)));
  $("s-result").querySelectorAll("[data-g]").forEach((x) => (x.onclick = () => term(x.dataset.g)));
  if (!(await hint("HT19")) && rank > 1) await hint(D.tut[2] ? "HT20b" : "HT20");
}

// ───────── 圖鑑 ─────────
const srcList = (a, d = X.checked) => `<h3>${C.CM20}</h3><ul class="src">${a.map((s) => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a></li>`).join("")}</ul><p class="sm">${T("srcNote", { d })}</p>`;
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
applySet(); sysStill.addEventListener("change", applySet); $("yan-pic").innerHTML = face("yan", 38); $("yan-w").textContent = YAN; $("yan-n").textContent = C.PR16 + " ▸"; $("cover").setAttribute("aria-label", C.PR16);
if (!D.ok) {
  show("home"); $("s-home").innerHTML = `<h1 class="logo">${C.HM01}</h1>${scene("home")}`;
  for (;;) { const v = await ask(`<h2>${C.FI01}</h2><p>${C.FI02}</p><p>${C.FI03}</p>`, [[C.FI05, 1], [C.FI04, 0, ""]]); if (v) break; await about(); }
  D.ok = true; save();
}
if (!OLD) { if (D.tale || !TOLD) home(); else tale.play(TALE, { seed: taleSeed(), first: true }); } else if (!D.story) { await prologue(); if (open()) home(); else lesson(0); } else home();

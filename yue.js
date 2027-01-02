// 月月投的畫面與流程：首頁、序章、地圖、殘局、教學引導、答題、設定、存檔。規則在 yue-rules.js，牌桌操作在 yue-board.js。
import * as R from "./yue-rules.js?v=202701021437";
import { solve, planMoves, applyStep, solutionSig } from "./yue-solver.js?v=202701021437";
import { deal, pickMain, pickReview, record, tryOut, HAS_TRY } from "./yue-learn.js?v=202701021437";
import { jobsOf, metWant, metAll } from "./yue-jobs.js?v=202701021437";
import { createTown, jobText, DOING } from "./yue-town.js?v=202701021437";
import { createBoard, token, shortName, tileHtml, dims, SUIT } from "./yue-board.js?v=202701021437";

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [LV, QS, C, ST] = await Promise.all(["levels", "questions", "copy", "story"].map(async (k) => (await fetch(`yue/${k}.json` + (window.SV_Q || ""), window.SV_OPT)).json()));
C.MIX = ST.tut.err.mix;
const LAST = 8;  // 目前做到第幾章
const XT = ST.extra.n;  // 加場：第 8 章後，不算星
const WIP = "製作中", KANJI = "零一二三四";
const LAB = new URLSearchParams(location.search).has("lab");

// ───────── 存檔 ─────────
const KEY = "sv.yue", FRESH = () => ({ v: 1, ok: false, name: "", pro: false, stars: {}, terms: [], log: {}, seen: {}, tut: true, set: { time: "std", sfx: true, still: null, big: false, tex: true } });
let D = FRESH();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) D = { ...FRESH(), ...o, set: { ...FRESH().set, ...o.set } }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
const me = () => D.name || C.H04;
const sysStill = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => D.set.still ?? sysStill.matches;
const cleared = (n) => (D.stars[n] || 0) > 0;
const nextCh = () => { for (let n = 1; n <= LAST; n++) if (!cleared(n)) return n; return null; };
const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const applySet = () => { document.body.classList.toggle("notex", !D.set.tex); document.body.classList.toggle("still", still()); };

// ───────── 音效（合成；音量 60%）─────────
let AC;
function tone(list) {
  if (!D.set.sfx) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); const t0 = AC.currentTime;
    for (const [f, at, d, v, type = "triangle"] of list) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v * 0.6, t0 + at); g.gain.exponentialRampToValueAtTime(0.001, t0 + at + d); o.connect(g).connect(AC.destination); o.start(t0 + at); o.stop(t0 + at + d); }
  } catch {}
}
const SFX = { tap: [[420, 0, 0.04, 0.12]], put: [[190, 0, 0.07, 0.4], [95, 0, 0.09, 0.4]], split: [[300, 0, 0.05, 0.2], [240, 0.05, 0.06, 0.2]], bad: [[196, 0, 0.12, 0.25], [147, 0.12, 0.18, 0.25]], good: [[523, 0, 0.16, 0.22], [784, 0.08, 0.22, 0.2]], coin: [[1568, 0, 0.35, 0.2, "sine"]], tick: [[988, 0, 0.08, 0.16]], stamp: [[90, 0, 0.18, 0.7], [523, 0.14, 0.25, 0.2], [659, 0.24, 0.25, 0.2], [784, 0.34, 0.4, 0.2]] };
const sfx = (n) => tone(SFX[n]);

// ───────── 彈窗 ─────────
let sheetEsc = null, back = null;
function sheet(html, onEsc = null) {
  if ($("scrim").hidden) back = document.activeElement;
  $("sheet").innerHTML = html; $("scrim").hidden = false; $("yue").inert = true; sheetEsc = onEsc; $("sheet").scrollTop = 0;
  const h = $("sheet").querySelector("h2"); if (h) { h.id = "sh-t"; $("sheet").setAttribute("aria-labelledby", "sh-t"); }
  $("sheet").focus({ preventScroll: true });
}
function closeSheet() { $("scrim").hidden = true; $("yue").inert = false; sheetEsc = null; back?.focus?.({ preventScroll: true }); }
const isOpen = () => !$("scrim").hidden;
addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) sheetEsc?.(); });
/** 問一句話；btns：[[文字, 回傳值, 樣式]]。esc：按 Esc 時的回傳值（沒給就不能用 Esc 關）。 */
const ask = (html, btns, escV) => new Promise((res) => {
  const end = (v) => { closeSheet(); res(v); };
  sheet(html + `<div class="btns">${btns.map((b, i) => `<button type="button" class="btn ${b[2] ?? (i ? "" : "pri")}" data-i="${i}">${esc(b[0])}</button>`).join("")}</div>`, escV === undefined ? null : () => end(escV));
  $("sheet").querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => end(btns[+b.dataset.i][1])));
});
const about = () => ask(`<h2>${C.C03}</h2>${[C.C04, C.C05, C.C06, C.C07, C.C08].map((t, i) => `<p>${i + 1}. ${esc(t)}</p>`).join("")}`, [[C.C09, 0]], 0);
const plain = (id) => tileHtml(id, { w: 40, tab: -1 }).replace(/ data-id="[^"]*"/, "").replace(/^<button type="button"/, "<div").replace(/<\/button>$/, "</div>");  // 只給看的牌
/** 公會對照卡：定稿沒有這段，文字經使用者 2026-12-25 核准。 */
const LEGEND = `<div class="legend"><h3>四種顏色，是四個公會</h3><ul>${["s", "f", "m", "c"].map((k) => `<li><span aria-hidden="true">${plain(k + "1a")}</span><b>${SUIT[k].full}<small>${SUIT[k].ind}</small></b></li>`).join("")}</ul><p>牌上的數字是月份。先記住：同一種顏色、月份連著排，就是一組。</p><p class="sm">產業只用來練習分散，不代表哪個比較值得投資。</p></div>`;
const rules = () => ask(`<h2>${C.L01}</h2>${LEGEND}<p>${C.L02}<br><span class="sm">${C.L03}</span></p><p>${C.L04}<br><span class="sm">${C.L05}</span></p>${[C.L06, C.L07, C.L08, C.L09, C.L10, C.L12, C.L13].map((t) => `<p>${esc(t)}</p>`).join("")}`, [[C.L18, 0]], 0);
document.addEventListener("click", (e) => { if (e.target.closest("[data-about]")) about(); });
const DISC = `<p class="disc"><span>${C.C01}</span><button type="button" data-about aria-label="${C.C02}">ⓘ</button></p>`;

// ───────── 場景圖（scripts/art 輸出的點陣場景）─────────
const PIC = `<img class="yanpic" src="yue/yan.webp" width="40" height="36" alt="">`;
const ART = ["train", "tent", "camp", "lead", "quiet", "town"], wide = () => innerWidth >= 1000, artUrl = (k) => `yue/art-${k}${wide() ? "-w" : ""}.webp`;
let bgNow = null, wasWide = wide();
const bg = (id, k) => { bgNow = [id, k]; $(id).style.setProperty("--art", `url("${new URL(artUrl(k), location.href)}")`); };
addEventListener("resize", () => { if (wide() !== wasWide) { wasWide = wide(); if (bgNow) bg(...bgNow); } });  // 跨過電腦版分界時換直式／橫式圖

// ───────── 首頁、序章、地圖 ─────────
const show = (s) => { document.body.dataset.scr = s; stopGuide(); };
function home() {
  G = null; show("home"); bg("s-home", "town");
  const n = nextCh(), done = Object.keys(D.stars).length;
  $("s-home").innerHTML = `<div class="bar"><span style="flex:1"></span><button type="button" class="lk" id="h-rule">${C.C15}</button><button type="button" class="lk" id="h-set">${C.C16}</button></div>
    <h1 class="logo">${C.H01}</h1><p class="tag">${C.H02}<b>試玩版</b></p><div class="gap"></div>
    <label class="name"><span>${C.H03}</span><input id="h-name" maxlength="8" value="${esc(D.name)}" placeholder="${C.H04}" autocomplete="off"></label>
    <div class="stack"><button type="button" class="btn pri" id="h-go">${!D.pro ? C.H07 : n ? C.H08.replace("{n}", n) : C.H09}</button>${done && n ? `<button type="button" class="btn" id="h-map">${C.H09}</button>` : ""}
    <div class="two"><button type="button" class="btn" disabled>${C.H10}<small>${WIP}</small></button><button type="button" class="btn" disabled>${C.H12}<small>${WIP}</small></button></div></div>${DISC}`;
  $("h-name").onchange = (e) => { D.name = e.target.value.trim().slice(0, 8); save(); };
  $("h-go").onclick = () => (!D.pro ? prologue() : n ? play(n) : map());
  if ($("h-map")) $("h-map").onclick = map;
  $("h-rule").onclick = rules; $("h-set").onclick = settings;
}
/** again＝從設定重看，看完回首頁、不動進度。 */
async function prologue(again) {
  const skip = await cutscene(ST.prologue.map((p, i) => ({ ...p, art: ART[i] })), true); if (again) return home();
  D.pro = true; save(); if (skip) await ask(`<p class="story">${esc(C.P04.replace("{暱稱}", me()))}</p>`, [[C.C14, 0]], 0); play(nextCh() || 1);
}
/** 章節間故事：每段只在第一次播（o1＝第 1 章前、e1＝第 1 章後），連著的幾段一次播完。 */
async function tale(...keys) { const k = keys.filter((x) => ST.ch[x] && !D.seen[x]); if (!k.length) return; await cutscene(k.map((x) => ST.ch[x])); for (const x of k) D.seen[x] = 1; save(); }
/** 播劇情：一次一句、逐字打出。點一下補完，再點才下一句。回傳有沒有按略過。 */
const cutscene = (SC, pro = false) => new Promise((finish) => {
  show("pro");
  const name = (t) => t.replaceAll("主角", me());
  let s = -1, l = 0, line = "", key = "", raf = 0, ready = 0, hurry = null;
  $("s-pro").innerHTML = `<div class="bar"><h2 id="pro-h"></h2><button type="button" class="lk" id="pr-skip">${C.P03}</button></div><div class="gap"></div><div id="pro-place"></div>
    <button type="button" id="pro-box" aria-label="${C.P02}"><b id="pro-who"></b><p id="pro-t"></p><span class="next">${C.P02} ▸</span><small id="pro-note">${C.P01}</small></button><div id="pro-fade"></div>`;
  const box = $("pro-box"), fade = $("pro-fade"), alive = () => box.isConnected && document.body.dataset.scr === "pro", st = (v) => (box.dataset.st = v);
  const dim = async (to, ms) => { if (still()) return; await fade.animate([{ opacity: 1 - to }, { opacity: to }], { duration: ms, fill: "forwards" }).finished; };
  const paintT = (n) => { const a = [...line]; $("pro-t").innerHTML = `${esc(a.slice(0, n).join(""))}<span style="visibility:hidden">${esc(a.slice(n).join(""))}</span>`; };  // 沒打出來的字先佔位，換行才不會跳
  const full = () => { cancelAnimationFrame(raf); paintT(Infinity); if (key) $("pro-t").innerHTML = esc(line).replace(esc(key), "<em>$&</em>"); st("done"); ready = performance.now() + 250; };
  const say = () => {
    const x = SC[s].lines[l], who = x.t && x.who ? name(x.who) : ""; line = x.t || name(x.act); key = line.match(/\*\*(.+?)\*\*/)?.[1] || ""; line = line.replaceAll("**", ""); box.dataset.n = `${s}-${l}`;
    $("pro-who").innerHTML = who ? `${esc(who)}${x.act ? `<span class="act">${esc(name(x.act))}</span>` : ""}` : ""; $("pro-t").classList.toggle("act", !x.t);
    $("live").textContent = (who ? who + "：" : "") + line; box.classList.remove("wait");
    if (still()) return full();
    st("type"); paintT(0); const t0 = performance.now(), len = [...line].length;
    const step = (t) => { if (!alive()) return; const n = Math.floor(((t - t0) * 24) / 1000); if (n >= len) full(); else { paintT(Math.max(0, n)); raf = requestAnimationFrame(step); } };
    raf = requestAnimationFrame(step);
  };
  const scene = async () => {
    st("move"); if (s >= 0) { const sleep = pro && !s; await dim(1, sleep ? 500 : 300); if (sleep && !still()) await wait(500); } if (!alive()) return;
    s++; l = 0; const p = SC[s]; $("s-pro").dataset.art = p.art; $("s-pro").dataset.fx = p.fx || ""; bg("s-pro", p.art); if (SC[s + 1]) new Image().src = artUrl(SC[s + 1].art);
    $("pro-h").textContent = (pro ? `${s + 1}／${SC.length}　` : "") + p.place; $("pro-place").textContent = $("live").textContent = p.place; $("s-pro").classList.add("card"); $("pro-note").hidden = !pro || s > 0; box.classList.add("wait");
    await dim(0, 400); if (!alive()) return;
    st("card"); await new Promise((r) => { hurry = r; setTimeout(r, 1000); }); hurry = null; if (!alive()) return;
    $("s-pro").classList.remove("card"); say();
  };
  const tap = () => {
    if (box.dataset.st === "card") return hurry?.(); if (box.dataset.st === "type") return full();
    if (box.dataset.st !== "done" || performance.now() < ready) return;
    if (++l < SC[s].lines.length) say(); else if (s + 1 < SC.length) scene(); else end(false);
  };
  const end = (skip) => { if (box.dataset.st === "end") return; cancelAnimationFrame(raf); st("end"); finish(skip); };
  box.onkeydown = (e) => { if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault(); };
  $("s-pro").onclick = (e) => { if (alive() && !e.target.closest("#pr-skip")) tap(); }; $("pr-skip").onclick = () => end(true);
  box.focus({ preventScroll: true }); scene();
});
function map() {
  G = null; show("map"); bg("s-map", "town-s");
  const cur = nextCh(), sum = Object.values(D.stars).reduce((a, b) => a + b, 0);
  $("s-map").innerHTML = `<div class="bar"><button type="button" class="ib" id="m-back" aria-label="${C.C11}">←</button><h2>${C.M01}</h2><span>${C.M02.replace("{n}", sum)}</span></div>
    <div class="nodes">${LV.map((l) => { const wip = l.n > LAST, off = wip || (l.n > 1 && !cleared(l.n - 1) && !cleared(l.n)); return `<button type="button" class="node ${off ? "off" : ""} ${l.n === cur ? "cur" : ""}" data-n="${l.n}" ${wip ? "disabled" : ""}><b>${C.M03.replace("{n}", l.n)}</b><small>${wip ? WIP : off ? C.M16 : l.topic}</small><i>${off ? "" : stars(D.stars[l.n] || 0)}</i></button>`; }).join("")}${cleared(LAST) ? `<button type="button" class="node extra" data-n="${XT}"><b>加場：${ST.extra.topic}</b><small>${D.seen["x" + XT] ? "做過了，可以再玩" : "做完一件，拆開再做下一件"}</small></button>` : ""}</div>${DISC}`;
  $("m-back").onclick = home;
  $("s-map").querySelectorAll(".node:not(:disabled)").forEach((b) => (b.onclick = async () => {
    const n = +b.dataset.n, l = LV[n - 1]; if (n === XT) return play(XT);
    if (b.classList.contains("off")) return void ask(`<p>${C.M17.replace("{n}", n - 1)}</p>`, [[C.C09, 0]], 0);
    const v = await ask(`<h2>${C.M22.replaceAll("{n}", n)}</h2><p>${C.M23.replace("{觀念}", l.topic)}</p><p>${D.stars[n] ? C.M24.replace("{星等}", stars(D.stars[n])) : C.M25}</p><p>${limitNow(l) ? C.M27.replace("{秒}", limitNow(l)) : C.M26}</p>`, [[C.M28, 1], [C.Z15, 0]], 0);
    if (v) play(n);
  }));
}
function labMenu() {
  G = null; show("lab"); bg("s-lab", "town-s");
  $("s-lab").innerHTML = `<div class="bar"><h2>練習桌（試手感用）</h2><button type="button" class="lk" id="l-set">${C.C16}</button></div><p style="font-size:14px;margin:4px 0 10px">12 個盤面，不計時、不答題、不存進度。第 7 關起按「完成」才檢查；第 11 關可以換金幣。</p>
    <div class="nodes" style="flex:none">${LV.map((l) => `<button type="button" class="node" data-n="${l.n}"><b>第 ${l.n} 關</b><small>${l.topic}</small></button>`).join("")}</div>${DISC}`;
  $("l-set").onclick = settings;
  $("s-lab").querySelectorAll(".node").forEach((b) => (b.onclick = () => play(+b.dataset.n, true)));
}
async function settings() {
  const S = D.set, row = (k, t, d = "") => `<label class="set"><span>${t}${d ? `<small>${d}</small>` : ""}</span><input type="checkbox" data-k="${k}" ${(k === "still" ? still() : S[k]) ? "checked" : ""}></label>`;
  return new Promise((res) => {
    const end = () => { closeSheet(); applySet(); if (G) paint(); res(); };
    sheet(`<h2>${C.S01}</h2><label class="set"><span>${C.S02}</span><select id="st-time"><option value="std">${C.S03}</option><option value="slow">${C.S04}</option><option value="off">${C.S05}</option></select></label>
      ${row("sfx", C.S07)}${row("still", C.S09, C.S10)}${row("big", C.S11, C.S12)}${row("tex", C.S13, C.S14)}
      <div class="btns"><button type="button" class="btn pri" id="st-x">${C.L18}</button>${LAB || G ? "" : `<button type="button" class="btn" id="st-tut">${C.S18}</button>${D.pro ? `<button type="button" class="btn" id="st-pro">重看序章</button>` : ""}<button type="button" class="btn" id="st-clr">${C.S22}</button>`}<button type="button" class="lk" id="st-ab">${C.C28}</button></div>`, end);
    $("st-time").value = S.time; $("st-time").onchange = (e) => { S.time = e.target.value; save(); if (G?.limit) { const l = limitOf(G.lv); G.left += l * 1000 - G.limit * 1000; G.limit = l; if (!l) G.run = false; } };
    $("sheet").querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { S[i.dataset.k] = i.checked; save(); }));
    $("st-x").onclick = end;
    $("st-ab").onclick = async () => { await about(); settings().then(res); };
    if ($("st-pro")) $("st-pro").onclick = () => { end(); prologue(true); };
    if ($("st-tut")) $("st-tut").onclick = async () => { closeSheet(); if (await ask(`<p>${C.S19}</p>`, [[C.S20, 1], [C.S21, 0]], 0)) { D.tut = true; D.pro = true; save(); play(1, false, true); } res(); };
    if ($("st-clr")) $("st-clr").onclick = async () => { closeSheet(); if (await ask(`<h2>${C.S23}</h2><p>${C.S24}</p>`, [[C.S25, 1, "danger"], [C.S21, 0, ""]], 0)) { D = { ...FRESH(), ok: D.ok }; save(); await ask(`<p>${C.S26}</p>`, [[C.C09, 0]], 0); home(); } res(); };
  });
}

// ───────── 牌桌 ─────────
/** 正在玩的一關：lv、P 盤面、lab 練習桌、limit 秒數（0 不計時）、left 剩下毫秒、run 倒數中、hinted 用過提示、errs 同一種錯誤次數、guide 教學進行中 */
let G = null;
const limitOf = (l) => (!l.sec || D.set.time === "off" ? 0 : D.set.time === "slow" ? l.sec * 1.5 : l.sec);
/** 第 5～8 章第一次玩不計時，過關後重玩才倒數。 */
const limitNow = (l) => (l.n > 4 && !cleared(l.n) ? 0 : limitOf(l));
const el = { root: $("b-root"), table: $("b-table"), band: $("b-band"), hand: $("b-hand"), status: $("b-status"), live: $("live"), pop: $("b-pop"), prev: $("b-prev"), line: $("b-line"), slot: $("b-slot"), ghost: $("b-ghost"), up: $("b-up"), down: $("b-down") };
const board = createBoard(el, C, {
  still, big: () => D.set.big, sfx,
  guard: (name, ids, to) => G?.step?.guard?.(name, ids, to) || null,
  onChange: () => { G.touched = Date.now(); paintBar(); if (G.lv.live) checkLive(); paintTown(true); stepCheck(); paintMask(); fingerSoon(600); },
  onDrag: (v) => (v ? fingerStop() : fingerSoon(2500)),
  onReject: (w) => { if (w === "ice") mistake("ice"); },
  onSelect: () => { if (G) G.touched = Date.now(); },
  onUndoKey: () => $("o-undo").click(),
});
$("p-menu").textContent = "☰"; $("p-menu").setAttribute("aria-label", C.C12);
$("b-band").textContent = C.Z05; $("o-undo").textContent = C.Z31; $("o-reset").textContent = C.Z32; $("o-reset").setAttribute("aria-label", C.Z33); $("o-done").textContent = C.Z36; $("p-skip").textContent = C.Z61; $("yan-pic").innerHTML = PIC;
document.querySelectorAll("[data-c]").forEach((e) => (e.textContent = C[e.dataset.c])); document.querySelectorAll("#s-play [data-about]").forEach((e) => e.setAttribute("aria-label", C.C02));

const modeNow = (bad = null) => ({ live: G.lv.live, bad });
function paint() { board.render(G.P, modeNow()); paintBar(); paintMask(); }
function paintBar() {
  $("o-undo").disabled = !G.P.hist.length; $("o-reset").disabled = !G.P.hist.length;
  $("o-hint").textContent = G.hinted ? C.Z35 : C.Z34; $("o-hint").disabled = G.hinted;
  $("p-ice").hidden = !G.lv.ice;
  if (G.lv.ice) { const x = R.icePts(G.P); $("p-ice").innerHTML = `<span>${C.Z58.replace("{x}／30", "")}</span><b>${x}／30</b>`; $("p-ice").classList.toggle("ok", x >= 30); }
  $("p-skip").hidden = !G.guide;
}
let lastSec = 0;
function paintSec() {
  const s = Math.max(0, Math.ceil(G.left / 1000)), c = !G.limit ? "" : s <= 5 ? "w5" : s <= 10 ? "w10" : "";
  $("p-sec").textContent = G.lab ? "練習・不計時" : !G.lv.sec || (!G.limit && limitOf(G.lv)) ? C.Z02 : !G.limit ? "不限時" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  $("p-sec").className = c; $("p-bar").className = "tb " + c; $("p-bar").firstChild.style.width = G.limit ? (100 * G.left) / (G.limit * 1000) + "%" : "100%";
  if (G.run && s !== lastSec && (s === 10 || s === 5)) { $("live").textContent = s === 10 ? C.Z38 : C.Z39; sfx("tick"); }
  lastSec = s;
}
let prev = performance.now();
setInterval(() => {
  const now = performance.now(), dt = now - prev; prev = now;
  if (!G || document.hidden || isOpen()) { if (G) G.touched = Date.now(); return; }
  if (G.run) { G.left -= Math.min(dt, 1000); paintSec(); if (G.left <= 0) timeUp(); }
  if (G.n <= 4 && !G.lab && G.playing && !G.hinted && Date.now() - G.touched > 15000) { G.touched = Date.now(); nudge(); }
}, 200);
function nudge() { if (still()) return; $("o-hint").classList.remove("nudge"); void $("o-hint").offsetWidth; $("o-hint").classList.add("nudge"); }

async function play(n, lab = false, replay = false) {
  if (!lab) await tale("o" + n);
  const lv = n === XT ? ST.extra : LV[n - 1], g = (G = { n, lv, lab, replay, P: R.newBoard(lv), limit: lab ? 0 : limitNow(lv), stage: 0, left: 0, run: false, playing: false, hinted: false, errs: {}, touched: Date.now(), okSet: new Set(lv.board.map((_, i) => i + 1)), step: null });
  g.left = g.limit * 1000; show("play"); bg("s-play", n % 2 ? "town-s" : "eve-s");
  g.guide = !lab && !!STEPS[n] && (replay || (D.tut && !cleared(n)));  // show() 會關掉教學，所以放在後面
  $("stamp").hidden = true; $("p-title").textContent = lab ? `第 ${n} 關・${lv.topic}` : n === XT ? `加場・${lv.topic}` : C.Z01.replace("{n}", n).replace("{觀念}", lv.topic);
  board.clear(); board.enable(false); paint(); board.idle(); paintSec(); paintTown(false, true);
  board.enable(true); g.playing = true; g.touched = Date.now();
  if (g.guide) guide(n); else g.run = g.limit > 0;
}
const again = () => play(G.n, G.lab, G.replay);
const leaveTo = () => (LAB ? labMenu() : map());
$("p-menu").onclick = async () => {
  if (!G?.playing) return;
  const v = await ask(`<h2>${C.C13}</h2>${G.lab ? "" : `<p>${C.C19}</p>`}`, [[C.C14, 0], [C.C15, "r"], [C.C16, "s"], [C.C17, "x"]], 0);
  if (v === "r") await rules(); if (v === "s") await settings();
  if (v === "x" && (G.lab || (await ask(`<h2>${C.C21}</h2><p>${C.C22}</p>`, [[C.C26, 0], [C.C25, 1]], 0)))) leaveTo();
};
$("o-undo").onclick = () => { if (!G?.playing || G.step?.noUndo) return; if (R.undo(G.P)) { board.clear(); paint(); board.idle(); sfx("put"); G.touched = Date.now(); syncOk(); paintTown(); stepCheck("undo"); } };
$("o-reset").onclick = () => { if (!G?.playing || G.step?.mask) return; if (R.reset(G.P)) { board.clear(); paint(); board.idle(); sfx("split"); syncOk(); paintTown(); } };
$("o-hint").onclick = () => useHint();
function useHint() {
  if (!G?.playing || G.hinted) return;
  G.hinted = true; G.touched = Date.now(); sfx("good"); paintBar();
  const { tile, to } = G.lv.hints?.[G.stage] || G.lv.hint, all = [...G.P.hand, ...G.P.board.flatMap((g) => g.t)];
  const src = to ? G.lv.hand : G.lv.board.flat(), id = src.find((t) => R.face(t) === tile);
  const near = to && to !== "new" ? G.lv.board.flat().find((t) => R.face(t) === to) : to;
  if (all.includes(id)) board.showHint(id, near);
  board.say(`${C.Z30}：${shortName(id)}`); if (!G.step) yanSay(pick([C.Z51, C.Z52, C.Z53]), 2500);
}
/** 前 6 關：哪一組剛變成合法／不合法，播聲音、教學說話。 */
function syncOk() { G.okSet = new Set(G.P.board.filter((g) => R.checkGroup(g.t).ok).map((g) => g.id)); }
function checkLive() {
  let good = false, why = null;
  for (const g of G.P.board) { const c = R.checkGroup(g.t); if (c.ok && !G.okSet.has(g.id)) good = true; if (!c.ok && c.why !== "few") why = c.why; }
  syncOk(); if (good) sfx("good"); if (why) mistake(why); else if ($("yan").classList.contains("err")) yanHide();
}
/** 教學章做錯：第 1 次說一句、第 2 次提示鈕跳動、第 3 次問要不要示範。 */
async function mistake(w) {
  if (!G || G.lab || !G.guide || G.step?.quiet) return;
  const k = (G.errs[w] = (G.errs[w] || 0) + 1), t = ST.tut.err[w];
  if (t) yanSay(t, 3500, true);
  if (k === 2 && !G.hinted) nudge();
  if (k === 3 && !G.hinted) { const g = G; if ((await ask(`<h2>${C.Z54}</h2><p>${C.Z57}</p>`, [[C.Z55, 1], [C.Z56, 0]], 0)) && G === g) useHint(); }
}
$("o-done").onclick = async () => {
  if (!G?.playing || G.step?.noDone) return;
  board.clear(); G.touched = Date.now();
  const r = R.submit(G.P);
  if (r.ok) {
    const w = G.lab || !G.lv.stages ? null : G.lv.stages[G.stage]?.find((x) => !metWant(G.jobs, x)); if (!w) return pass();
    sfx("tap"); board.say(`牌都排好了，委託還差：${wantText(w)}`, true); $("p-want").querySelectorAll(".want:not(.ok)").forEach((b) => { b.classList.add("flash"); setTimeout(() => b.classList.remove("flash"), 1900); }); return;
  }
  sfx("bad");
  if (r.why === "bad") { board.render(G.P, modeNow(new Set(r.bad.map((b) => b.id)))); board.say(board.whyText(r.bad[0].why), true); if (G.guide) mistake(r.bad[0].why); else yanSay(pick([C.Z48, C.Z49, C.Z50]), 2500); }
  else if (r.why === "ice") { $("p-ice").classList.add("flash"); setTimeout(() => $("p-ice").classList.remove("flash"), 900); board.say(C.Z58.replace("{x}", R.icePts(G.P)), true); }
  else if (r.why === "hand") { board.say(C.Z08.replace("{n}", r.handLeft), true); mistake("hand"); }
  else board.say(board.whyText(r.why), true);
};

// ───────── 公會開工與委託（SPEC §4b）─────────
const town = createTown($("t-cv"), { still });
const wantText = (w) => (w.run ? `${SUIT[w.run].full}連續 ${w.n} 個月${w.times > 1 ? `，排 ${w.times} 組` : ""}` : `${w.set.length === 4 ? "四個公會" : w.set.map((s) => SUIT[s].name).join("、")}同月合作${w.times > 1 ? `，排 ${w.times} 組` : ""}`);
function paintTown(news = false, first = false) {
  const g = G, st = g.lab ? null : g.lv.stages, was = g.jobs || []; g.jobs = jobsOf(g.P.board.map((x) => x.t));
  const fresh = town.set(g.jobs, { first, at: g.lv.site || "house" }), done = st && g.stage < st.length && metAll(g.jobs, st[g.stage]);
  if (news && fresh.length) { const j = fresh[fresh.length - 1], long = (a) => Math.max(0, ...a.filter((x) => x.kind === "run" && x.suit === j.suit).map((x) => x.n)), n = (a) => a.filter((x) => x.kind === "run" && x.suit === j.suit).length;
    board.say(j.kind === "run" && n(was) === n(g.jobs) ? `${SUIT[j.suit].full}${long(g.jobs) > long(was) ? "做得更大了" : "還在做事"}：${DOING[j.suit]}` : jobText(j, SUIT)); if (!g.lv.live) sfx("good"); }
  if (done && g.stage < st.length - 1) { g.stage++; sfx("coin"); board.say("這件做好了！換下一件委託"); yanSay(`做好了！再來：${st[g.stage].map(wantText).join("、")}。放心拆。`, 5000); }
  $("t-cv").setAttribute("aria-label", "小鎮街景：" + (g.jobs.map((j) => jobText(j, SUIT)).join("；") || "大家都在休息"));
  const box = $("p-want"), ws = st?.[g.stage] || []; box.hidden = !ws.length;
  const now = ws.map((w) => metWant(g.jobs, w)), html = ws.map((w, i) => `<button type="button" class="want ${w.run ? "one" : ""} ${now[i] ? "ok" : ""}" data-w="${i}" aria-label="委託：${wantText(w)}，${now[i] ? "已做到" : "還沒做到"}。點一下看怎麼排"><span class="ic" aria-hidden="true">${(w.run ? [w.run] : w.set).map((s) => `<i class="${s}">${token(s, 13)}</i>`).join("")}</span><span aria-hidden="true">${w.run ? `連 ${w.n} 月` : "合作"}${w.times > 1 ? ` ×${w.times}` : ""}</span></button>`).join("");
  if (box.dataset.h !== html) { const k = document.activeElement?.closest?.(".want")?.dataset.w; box.innerHTML = html; box.dataset.h = html; if (k) box.children[k]?.focus({ preventScroll: true }); }
}
/** 點委託：用沒有數字的牌示範形狀，不算提示、不扣星。 */
$("p-want").onclick = async (e) => {
  const b = e.target.closest(".want"); if (!b || !G?.playing || isOpen()) return; board.clear();
  const w = G.lv.stages[G.stage][+b.dataset.w], blank = (s, t) => plain(s + "1a").replace(/<b>[\s\S]*?<\/b>/, `<b>${t}</b>`).replace(/aria-label="[^"]*"/, 'aria-hidden="true"');
  const one = w.run ? Array.from({ length: w.n }, (_, i) => blank(w.run, i ? "+" + i : "？")).join("") : w.set.map((s) => blank(s, "？")).join("");
  await ask(`<h2>委託：${w.run ? DOING[w.run] : { bridge: "修木橋", dike: "守堤防", store: "蓋倉庫", inn: "蓋旅舍", fair: "辦市集" }[G.lv.site]}</h2><p>${wantText(w)}。</p><div class="blanks">${`<div>${one}</div>`.repeat(w.times || 1)}</div><p class="sm">${w.run ? "同一個公會，月份一個接一個。更長也可以。" : `同一個月份，${KANJI[w.set.length]}家各一張。`}看這個不算用提示。</p>`, [[C.C14, 0]], 0);
};

// ───────── 時間到：復原 → 播解法 → 兩句解說 ─────────
async function timeUp() {
  const g = G; g.run = g.playing = false; stopGuide(); board.enable(false); sfx("bad");
  const sol = solve(g.lv).solutions.find((s) => g.lv.solution.every((x) => s.groups.some((y) => solutionSig([y]) === [...x].sort().join(" ")))), steps = planMoves(g.lv, sol.groups);
  g.P = R.newBoard(g.lv); paint(); paintTown(false, true); board.say(C.Z40, true); yanSay(C.Z41);
  await wait(1500); if (G !== g) return;
  if (still()) {  // 減少動態：不播動畫，改列文字步驟
    const P = R.newBoard(g.lv), out = [];
    for (const s of steps) { const from = P.hand.includes(s.ids[0]) ? "手牌" : `第 ${P.board.indexOf(R.groupOf(P, s.ids[0])) + 1} 組`; applyStep(P, s); out.push(`把${shortName(s.ids[0])}從${from}拿到第 ${P.board.indexOf(R.groupOf(P, s.ids[0])) + 1} 組`); }
    yanHide(); await ask(`<h2>${C.Z42}</h2><ol class="steps">${out.map((t) => `<li>${t}</li>`).join("")}</ol>`, [[C.C14, 0]], 0); for (const s of steps) applyStep(g.P, s); paint();
  } else {
    let skip = false;
    yanSay(C.Z42, 0, false, C.Z43, () => (skip = true));
    for (const s of steps) { applyStep(g.P, s); board.render(g.P, { live: true, slow: !skip }); board.tile(s.ids[0])?.classList.add("moved"); paintBar(); paintTown(); if (!skip) { sfx("put"); await wait(600); } if (G !== g) return; }
    await wait(skip ? 0 : 500); yanHide(); if (G !== g) return;
  }
  const v = await ask(`<p class="story">${esc(g.lv.say[0])}<br>${esc(g.lv.say[1])}</p>`, [[C.Z44, 1], [C.Z46, 0]]);
  if (v) again(); else leaveTo();
}

// ───────── 過關 → 觀念題 → 解說 ─────────
async function pass() {
  const g = G; g.run = g.playing = false; board.enable(false); board.render(g.P, modeNow()); stepCheck("pass"); yanHide(); paintMask(); sfx("stamp");
  const base = g.hinted ? 1 : 2, w = $("stamp");
  w.innerHTML = `<span class="wax">${g.lv.ice ? C.Z60 : C.Z47}</span>${g.lab ? "" : `<span class="st">${stars(base)}</span>`}<small>${C.P02}</small>`; w.hidden = false;
  if (!still()) w.firstChild.animate([{ transform: "scale(1.4) rotate(-6deg)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: 0.75 }, { transform: "none" }], { duration: 300, easing: "ease-out" });
  w.focus({ preventScroll: true });
  await new Promise((r) => (w.onclick = r)); if (G !== g) return;
  if (g.lab) { w.hidden = true; const v = await ask(`<h2>${C.Z47}</h2><p>走了 ${g.P.hist.length} 步。</p>`, [...(g.n < 12 ? [["下一關", 1]] : []), [C.Z44, 2], ["回選單", 0]]); return v === 1 ? play(g.n + 1, true) : v ? again() : labMenu(); }
  if (g.guide && g.n === 1 && !g.legend) { g.skip = false; w.hidden = true; await legend(g); if (G !== g) return; }  // 剛才直接動手、沒看到對照卡的人補看
  if (g.n === XT) { w.hidden = true; D.seen["x" + XT] = 1; save(); await ask(`<h2 class="res ok">加場完成！</h2><p>同一批牌，先鋪好石板路，再辦成市集。做完一件，拆開再排下一件，就不用多找人手。</p><p class="sm">第 ${LAST + 1} 章起${WIP}，試玩版先到這裡。</p>`, [[C.E22, 0]], 0); return map(); }
  if (g.guide) for (const t of { 1: [ST.tut["1-7"].say], 2: [ST.tut["2-4"].say], 3: [ST.tut["3-9"].say], 4: [ST.tut["4-7"].say.split("！")[0] + "！"] }[g.n] || []) { yanSay(t, 0, false, null, null, C.P02); await tapAll(); yanHide(); if (G !== g) return; }
  w.hidden = true;
  if (HAS_TRY.includes(g.n) && !D.seen["t" + g.n]) { await tryOut(g.n, { sheet, close: closeSheet, tile: plain, suits: SUIT, sfx }); if (G !== g) return; D.seen["t" + g.n] = 1; save(); }
  const q = pickMain(QS, D.log, g.n), right = await quiz(g, q, false); if (G !== g) return;
  await quiz(g, pickReview(QS, D.log, g.n, q.id), true); if (G !== g) return;
  const st = g.hinted ? 1 : right ? 3 : 2; D.stars[g.n] = Math.max(D.stars[g.n] || 0, st); save(); sfx("good");
  const kind = { 1: "順子", 2: "順子", 3: "同數群", 4: "破冰 30", 5: "接上舊帳", 6: "接上舊帳", 7: "拆開重排", 8: "一組拆成兩組" }[g.n], last = g.n >= LAST;
  const v = await ask(`<h2 class="res ok">${C.E05.replace("{星等}", stars(st)).replace("{n}", g.n)}</h2><p>${C.E10.replace("{牌型}", kind).replace("{觀念}", g.lv.topic)}</p>
    <p>${esc([C.E20, C.E12, C.E13][st - 1])}${last ? `<br>還有一場加場：做完一件，拆開再做下一件。` : ""}</p><p class="sm">${C.C10}</p>`,
    [last ? ["去加場", "n"] : [C.E21, "n"], [C.E22, "m", ""], ...(st < 3 ? [[C.E23, "r", ""]] : [])]);
  if (v === "r") return again();
  await tale("e" + g.n, ...(v === "n" ? ["o" + (last ? XT : g.n + 1)] : []));
  if (v === "n") play(last ? XT : g.n + 1, false, g.replay && !last); else map();
}
function termCard(t, fresh) { const k = Object.keys(C).find((x) => x[0] === "N" && C[x] === t), n = +k.slice(1), f = (i) => esc(C["N" + (n + i)]); return `<div class="card9"><b>${esc(t)}</b>${fresh ? `<i>新</i>` : ""}<br>${f(1)}<span>${C.N08}：${f(4)}</span><span>${C.N09}：${f(5)}</span></div>`; }
/** 一題：選項每次洗牌、不計時，答完立刻看解說。回傳有沒有答對。review＝複習題，不影響星等。 */
async function quiz(g, q, review) {
  const d = deal(q), intro = !review && g.guide && g.n === 1, head = review ? (q.lv === g.n ? "再練一題" : `複習・第 ${q.lv} 章`) : C.Q01.replace("{n}", g.n), top = `<div class="qtop"><span>${head}</span><span>${review ? 2 : 1}／2</span></div>`;
  const a = await new Promise((res) => {
    let sel = null;
    sheet(`${top}${intro ? `<p>${PIC} ${ST.tut["1-8"].say}</p>` : ""}<h2>${esc(q.q)}</h2><div class="opts" role="radiogroup">${d.opts.map((o, i) => `<button type="button" role="radio" aria-checked="false" data-o="${i}">${"ABCD"[i]}　${esc(o)}</button>`).join("")}</div><p class="sm" style="margin:10px 0 0">${C.Q04}</p><div class="btns"><button type="button" class="btn pri" id="q-ok" disabled>${C.Q05}</button></div>`);
    $("sheet").querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => { sel = +b.dataset.o; $("sheet").querySelectorAll("[data-o]").forEach((x) => { x.classList.toggle("sel", x === b); x.setAttribute("aria-checked", x === b); }); $("q-ok").disabled = false; }));
    $("q-ok").onclick = () => { closeSheet(); res(sel); };
  });
  const ok = a === d.a, fresh = q.terms.filter((t) => !D.terms.includes(t)); record(D.log, q.id, ok); D.terms.push(...fresh); save(); sfx(ok ? "good" : "bad");
  const row = (i, k) => `<div class="ans ${k}">${k === "right" ? "✓" : "✗"} ${"ABCD"[i]}　${esc(d.opts[i])}</div>`;
  await ask(`${top}<h2 class="res ${ok ? "ok" : "bad"}">${ok ? C.E01 : C.E02}</h2><p>${esc(q.q)}</p>${ok ? "" : row(a, "wrong")}${row(d.a, "right")}<p>${esc(q.why)}</p>${(review ? fresh : q.terms).map((t) => termCard(t, fresh.includes(t))).join("")}${ok ? "" : `<p class="sm">這題之後會再出現一次。</p>`}`, [[review ? "看這章成果" : "下一題", 0]]);
  return ok;
}

// ───────── 教學引導（定稿 08 §3）─────────
let yanT = 0;
function yanSay(t, ms = 0, err = false, btn = null, onBtn = null, small = "") {
  clearTimeout(yanT); $("yan").hidden = false; $("yan").classList.toggle("err", err); $("yan").classList.toggle("low", !!G?.step?.low); $("yan-t").innerHTML = esc(t) + (small ? `<small>${esc(small)}</small>` : "");
  $("yan-go").hidden = !btn; $("yan-go").textContent = btn || ""; $("yan-go").onclick = onBtn;
  if (ms) yanT = setTimeout(() => { if (G?.step?.say) yanSay(G.step.say); else yanHide(); }, ms);
}
function yanHide() { clearTimeout(yanT); $("yan").hidden = true; $("yan").classList.remove("err"); }
let tapEnd = null;
const tapAll = () => new Promise((r) => { const b = $("tapall"); b.hidden = false; b.focus({ preventScroll: true }); tapEnd = () => { b.hidden = true; tapEnd = null; r(); }; b.onclick = () => tapEnd?.(); });
/** 講解時也能滑：從手牌滑起來就跳到「動手」那一步，這次滑動直接變成拖牌；滑別的地方等於點一下。 */
{ let s = null;
  $("tapall").addEventListener("pointerdown", (e) => { const t = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.matches("#b-hand .yt[data-id]")); s = { id: t?.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, moved: false }; });
  addEventListener("pointermove", (e) => {
    if (!s || e.pointerId !== s.pid || Math.hypot(e.clientX - s.x, e.clientY - s.y) <= 6) return;
    s.moved = true; if (!s.id || !G?.guide || !G.playing) return;
    const d = s, g = G; s = null; g.skip = true; tapEnd?.(); setTimeout(() => { if (G === g && g.step) board.grab(d.id, e, d.x, d.y); });
  });
  addEventListener("pointerup", (e) => { if (s?.pid === e.pointerId) { if (s.moved) tapEnd?.(); s = null; } });
  addEventListener("pointercancel", () => (s = null)); }
function stopGuide() { yanHide(); $("legend").hidden = true; $("tapall").hidden = true; litEls = []; $("mask").toggleAttribute("hidden", true); fingerStop(); document.querySelectorAll(".glow").forEach((e) => e.classList.remove("glow")); if (G) { G.guide = false; G.step = null; } }
/** 遮罩：只挖空這一步要碰的地方。量的是排版後的最終位置，不受落位動畫影響，所以放牌當下就到位，不必等動畫播完。 */
const restBox = (e) => { const p = e.offsetParent; if (!p || !e.matches(".yt")) return e.getBoundingClientRect(); const r = p.getBoundingClientRect(); return { left: r.left + p.clientLeft + e.offsetLeft, top: r.top + p.clientTop + e.offsetTop, width: e.offsetWidth, height: e.offsetHeight }; };
let maskT = 0, litEls = [];
const maskOf = () => G?.step?.mask || (litEls.length ? () => litEls : null);  // 要做的步驟挖它指定的地方；只是講解的步驟挖阿研在講的東西
function paintMask() {
  const m = maskOf(); $("mask").toggleAttribute("hidden", !m); clearTimeout(maskT); if (!m) return;
  const cut = () => {
    const f = maskOf(); if (!f) return;
    const els = [...new Set(f().filter(Boolean))].filter((e) => e.isConnected), p = 2;  // 牌距 4px；洞重疊的地方會被填回去，所以外擴 2px，也去掉已經包在別的洞裡的
    const box = (e) => { const r = restBox(e); return `M${r.left - p} ${r.top - p}h${r.width + 2 * p}v${r.height + 2 * p}h${-r.width - 2 * p}z`; };
    const holes = els.filter((e) => !els.some((o) => o !== e && o.contains(e))).map(box).join("");
    $("mask").firstElementChild.setAttribute("d", `M0 0h${innerWidth}v${innerHeight}H0z` + holes); $("mask").lastElementChild.setAttribute("d", holes);
  };
  cut(); maskT = setTimeout(cut, 20);
}
function stepCheck(ev) { if (G?.step?.done?.(ev)) { const f = G.step.end; f(); } }
const id1 = (f) => G.lv.hand.find((t) => R.face(t) === f);
const grpEl = (id) => board.tile(id)?.closest(".yg");
const inOk = (fs) => { const g = R.groupOf(G.P, id1(fs[0])); return !!g && fs.every((f) => g.t.includes(id1(f))) && g.t.length === fs.length && R.checkGroup(g.t).ok; };
const STEPS = {
  1: [
    { k: "1-1" }, { k: "1-2", glow: () => [el.hand, el.table] }, { legend: true }, { k: "1-3", glow: () => [grpEl(G.lv.board[0][0])] },
    { k: "1-4", mask: () => [board.tile(id1("s1")), el.table, el.band], finger: () => [id1("s1"), el.table], guard: (a, ids, to) => (a !== "place" || !ids.includes(id1("s1")) ? ST.tut["1-4"].say : to.near ? ST.tut.err.suit1 : null), done: () => !!R.groupOf(G.P, id1("s1")), noDone: true, noUndo: true },
    { k: "1-5", mask: () => [board.tile(id1("s2")), board.tile(id1("s3")), grpEl(id1("s1"))], finger: () => [["s2", "s3"].map(id1).find((t) => G.P.hand.includes(t)), grpEl(id1("s1")), true], guard: (a, ids, to) => (a !== "place" ? ST.tut["1-5"].say : to.fresh ? ST.tut.err.apart : R.groupOf(G.P, to.near) !== R.groupOf(G.P, id1("s1")) ? ST.tut.err.suit1 : null), done: () => inOk(["s1", "s2", "s3"]), quiet: true, noDone: true, noUndo: true },
    { k: "1-6", mask: () => [$("o-done"), grpEl(id1("s1"))], guard: () => ST.tut["1-6"].say, done: (e) => e === "pass", noUndo: true },
  ],
  2: [{ k: "2-1", glow: () => [el.hand] }, { k: "2-2", glow: () => [$("o-hint")] }, { k: "2-3", done: (e) => e === "pass" }],
  3: [
    { k: "3-1", glow: () => [grpEl(G.lv.board[2][0])] }, { k: "3-2", glow: () => [grpEl(G.lv.board[2][0])] },
    { k: "3-3", say: "3-2", mask: () => [...["s7", "f7", "m7"].map((f) => board.tile(id1(f))), ...[...new Set(["s7", "f7", "m7"].map((f) => grpEl(id1(f))))], el.band], guard: (a, ids, to) => (to?.near && G.lv.board.flat().includes(to.near) ? ST.tut["3-2"].say : null), done: () => inOk(["s7", "f7", "m7"]), noDone: true, quiet: true },
    { k: "3-4", mask: () => [board.tile(id1("c10")), grpEl(id1("s7"))], finger: () => [id1("c10"), grpEl(id1("s7")), true], guard: (a, ids, to) => (a === "place" && ids.length === 1 && ids[0] === id1("c10") && to.near && R.groupOf(G.P, to.near) === R.groupOf(G.P, id1("s7")) ? null : ST.tut["3-4"].say), done: () => R.groupOf(G.P, id1("c10"))?.t.includes(id1("s7")), quiet: true, noDone: true, noUndo: true },
    { k: "3-5", glow: () => [grpEl(id1("s7"))] }, { k: "3-6", mask: () => [$("o-undo")], guard: () => ST.tut["3-6"].say, done: (e) => e === "undo", noDone: true },
    { k: "3-7" }, { k: "3-8", done: (e) => e === "pass" },
  ],
  4: [
    { k: "4-1", glow: () => [el.table] }, { k: "4-2", glow: () => [$("p-ice")] }, { k: "4-3", glow: () => [...el.table.querySelectorAll(".lock")] }, { k: "4-4", glow: () => [$("p-sec")] },
    { k: "4-5", start: true }, { k: "4-6", free: true, done: (e) => { const x = R.icePts(G.P); if (x > 0 && x < 30 && !G.said) { G.said = true; yanSay(ST.tut["4-6"].say.replace("18", 30 - x), 3500); } return e === "pass"; } },
  ],
  5: [
    { k: "5-1", glow: () => [$("p-want").firstChild] },
    { k: "5-2", low: true, mask: () => [board.tile(id1("f12")), grpEl(G.lv.board[2][0]), $("town")], finger: () => [id1("f12"), grpEl(G.lv.board[2][0]), true], guard: (a, ids, to) => (a === "place" && ids.length === 1 && ids[0] === id1("f12") && to.near && R.groupOf(G.P, to.near)?.t.includes(G.lv.board[2][0]) ? null : ST.tut["5-2"].say), done: () => R.groupOf(G.P, id1("f12"))?.t.length === 4, noDone: true, noUndo: true },
    { k: "5-3", low: true, done: (e) => e === "pass" },
  ],
  7: [
    { k: "7-1", glow: () => [el.hand, $("p-want").children[1]] }, { k: "7-2", glow: () => [grpEl(G.lv.board[0][0]), $("p-want").children[0]] },
    { k: "7-3", mask: () => [board.tile(G.lv.board[0][3]), el.band], finger: () => [G.lv.board[0][3], el.band], guard: (a, ids, to) => (a === "place" && ids[0] === G.lv.board[0][3] && to.fresh || a === "split" && ids[0] === G.lv.board[0][3] ? null : ST.tut["7-3"].say), done: () => R.groupOf(G.P, G.lv.board[0][3]).t.length === 1, noDone: true, noUndo: true },
    { k: "7-4", low: true, mask: () => [...G.lv.hand.map((t) => board.tile(t)), grpEl(G.lv.board[0][3]), $("town")], finger: () => [G.lv.hand.find((t) => G.P.hand.includes(t)), grpEl(G.lv.board[0][3]), true], guard: (a, ids, to) => (a === "place" && ids.every((t) => G.lv.hand.includes(t)) && to.near && R.groupOf(G.P, to.near)?.t.includes(G.lv.board[0][3]) ? null : ST.tut["7-4"].say), done: () => R.groupOf(G.P, G.lv.board[0][3]).t.length === 3, noDone: true, noUndo: true },
    { k: "7-5", low: true, mask: () => [$("o-done"), $("town")], guard: () => ST.tut["7-5"].say, done: (e) => e === "pass", noUndo: true },
  ],
};
async function legend(g) {
  const b = $("legend"); b.innerHTML = LEGEND + `<span class="go">${C.P02}</span>`; b.hidden = false; litEls = [b]; paintMask();
  await tapAll(); if (!g.skip) g.legend = true; b.hidden = true; litEls = []; paintMask();
}
async function guide(n) {
  const g = G;
  for (const s of STEPS[n]) {
    if (G !== g || !g.guide) return;
    const T = ST.tut[s.say || s.k], tap = s.legend || (T.kind === "tap" && !s.done), say = s.free || s.legend ? null : T.say;
    if (tap && g.skip) continue; g.skip = false;
    if (s.legend) { await legend(g); continue; }
    const lit = (s.glow?.() || []).filter(Boolean);
    if (s.start) { if (g.limit) { board.enable(false); yanSay(say, 0, false, C.Z04, () => g.go()); await new Promise((r) => (g.go = r)); if (G !== g || !g.guide) return; board.enable(true); yanHide(); } g.run = g.limit > 0; g.touched = Date.now(); continue; }
    if (tap) { litEls = lit; paintMask(); yanSay(say, 0, false, null, null, C.P02); await tapAll(); yanHide(); litEls = []; paintMask(); } else {
      g.step = { ...s, say };
      if (say) yanSay(say); else yanHide();
      paintMask(); fingerSoon(500);
      await new Promise((r) => (g.step.end = r));
      g.step = null; fingerStop(); $("mask").toggleAttribute("hidden", true); yanHide();
    }
  }
}
/** 示範：一張牌的虛影從手牌滑到目標，重複到玩家做對為止；玩家一拿起牌就停，放手後過一下再播。 */
let fingerA = null, fingerT = 0;
function fingerStop() { clearTimeout(fingerT); fingerA?.cancel(); fingerA = null; $("finger").hidden = true; }
function fingerSoon(ms) { clearTimeout(fingerT); if (G?.step?.finger && !still()) fingerT = setTimeout(fingerPlay, ms); }
function fingerPlay() {
  const s = G?.step; fingerStop(); if (!s?.finger || still() || isOpen()) return;
  const [id, to, right] = s.finger(), a = id && board.tile(id); if (!a || !to) return;
  const f = $("finger"), ra = a.getBoundingClientRect(), rb = to.getBoundingClientRect();
  const d = dims(), p = (x, y) => `translate(${x - d.t / 2}px,${y - d.th / 2}px)`, A = p(ra.left + ra.width / 2, ra.top + ra.height / 2), B = right ? p(rb.right + d.t * 0.4, rb.top + rb.height / 2) : p(rb.left + rb.width / 2, rb.top + Math.min(rb.height / 2, 150));
  f.innerHTML = tileHtml(id, { w: d.t, tab: -1 }); f.firstChild.removeAttribute("data-id"); f.hidden = false;
  fingerA = f.animate([{ transform: A, opacity: 0 }, { transform: A, opacity: 1, offset: 0.15 }, { transform: B, opacity: 1, offset: 0.7 }, { transform: B, opacity: 1, offset: 0.85 }, { transform: B, opacity: 0 }], { duration: 2000, iterations: Infinity, easing: "ease-in-out" });
}
$("p-skip").onclick = async () => {
  const g = G; if (!(await ask(`<p>${C.Z62}</p>`, [[C.Z64, 0], [C.Z63, 1]], 0)) || G !== g) return;
  D.tut = false; save(); const go = g.go; stopGuide(); tapEnd?.(); go?.();
  if (g.playing) { board.enable(true); paint(); g.run = g.limit > 0; } else $("p-skip").hidden = true;
};
addEventListener("resize", paintMask);

// ───────── 固定畫面：只有內容真的超出的框能捲，其他滑動都不讓瀏覽器拉動整頁 ─────────
document.addEventListener("touchmove", (e) => {
  if (e.touches.length > 1 || !e.cancelable) return;
  const box = e.target.closest?.("#s-home, .nodes, #pro-box, #s-lab, #b-table, .sheet");
  if (!box || box.scrollHeight <= box.clientHeight + 1) e.preventDefault();
}, { passive: false });
addEventListener("focusout", () => setTimeout(() => scrollTo(0, 0), 60));  // 收鍵盤後回原位

// ───────── 開始 ─────────
applySet();
async function boot() {
  if (!D.ok) {
    LAB ? labMenu() : home();
    for (;;) { if (await ask(`<h2>${C.F01}</h2><p>${C.F02}</p><p class="sm">${C.F05}</p>`, [[C.F03, 1], [C.F04, 0]])) break; await about(); }
    D.ok = true; save();
  }
  LAB ? labMenu() : home();
}
boot();

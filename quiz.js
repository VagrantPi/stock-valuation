// 「深夜股海猜謎王」畫面流程：標題 → 首次聲明 → 劇情 → 章節卡 → 關卡（開場 → 題目 → 結尾）→ 過場 → 下一章。
// 規則在 quiz-rules.js（純計算）；題型元件在 quiz-ui.js；資料在 quiz/*.json；存檔在 localStorage 的 sv.quiz。
import * as R from "./quiz-rules.js?v=202701021437";
import * as UI from "./quiz-ui.js?v=202701021437";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SVQ = window.SV_Q || "", OPT = window.SV_OPT || { cache: "no-cache" };
const KEY = "sv.quiz";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WIDE = matchMedia("(min-width: 1000px)");  // 電腦版（左舞台、右操作欄），跟 quiz.html 的斷點一致
const money = (n) => n.toLocaleString("en-US");

let C = null, STORY = null, KLINE = null;
const CH = {};  // 已載入的章節：n → 資料
let save = { run: null, seen: false, sound: true };
const load = () => { try { return { ...save, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return save; } };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 無痕模式：不存檔 */ } };
const S = () => save.run;

/* ── 音效：先用 Web Audio 合成簡單的聲音（正式音檔見 SPEC「音訊」，之後替換） ── */
let AC = null;
function sfx(name) {
  if (!save.sound) return;
  try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const tone = { click: [660, 0.05, "square", 0.04], tick: [880, 0.04, "sine", 0.05], tock: [1320, 0.05, "square", 0.05], right: [[784, 1175], 0.12, "triangle", 0.09],
    wrong: [[220, 155], 0.18, "sawtooth", 0.07], coin: [[988, 1319], 0.08, "square", 0.05], buzz: [110, 0.5, "sawtooth", 0.08], hit: [[300, 90], 0.2, "square", 0.08] }[name];
  if (!tone) return;
  const [f, dur, type, vol] = tone, fs = [].concat(f), t0 = AC.currentTime;
  fs.forEach((hz, i) => {
    const o = AC.createOscillator(), g = AC.createGain(), t = t0 + i * dur;
    o.type = type; o.frequency.setValueAtTime(hz, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
  });
}

/* ── 畫面切換 ─────────────────────────────────────────────── */
function screen(html, cls = "") {
  const el = $("nq-screen");
  el.className = "nq-screen " + cls;
  el.innerHTML = html; el.hidden = !html;
  return el;
}
const tap = (el) => new Promise((r) => el.addEventListener("click", r, { once: true }));
function setBg(name) {
  if (!name) return;
  const el = $("nq-bg"), url = `url("${UI.pic(name)}")`;
  el.style.backgroundImage = url;
  document.body.style.setProperty("--bg", url);  // 電腦版：遊戲框兩側用模糊的同一張背景補滿
}
function portrait(who, talk = false) {
  const el = $("nq-who");
  if (!who || who === "nobody") { el.hidden = true; return; }
  el.hidden = false;
  // 對話時立繪站在對話框旁：主角在左、其他角色在右；出題時站在上半部中間
  el.className = talk ? (who === "me" ? "talk left" : "talk") : "";
  el.src = UI.pic(who);
}

/* ── 本金條、倒數、道具列 ─────────────────────────────────── */
let shownCash = 0;
function hud(on = true) {
  $("nq-hud").hidden = !on;
  if (!on) return;
  const s = S();
  const to = s.cash, from = shownCash;
  shownCash = to;
  $("nq-bar").style.setProperty("--p", Math.min(1, to / C.start));
  const el = $("nq-cash");
  if (calm || from === to) { el.textContent = money(to); return; }
  const t0 = performance.now(), dur = 500;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = money(Math.round(from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  if (to < from) { $("nq-cashbox").classList.remove("hit"); void $("nq-cashbox").offsetWidth; $("nq-cashbox").classList.add("hit"); }
}
function streak() {
  const n = S().streak, el = $("nq-streak");
  el.hidden = n < C.streakFx;
  el.textContent = `${n} 連擊`;
}

/* ── 角色反應、血條、打擊感 ──────────────────────────────── */
let reactor = "miao";  // 現在台上會回嘴的人：一般關是主持人（或該關的出題人），Boss 戰是頭目
const lastLine = {};
/** 答完一題，台上的角色講一句（不擋操作，1.6 秒自己消失）。 */
function react(kind) {
  const set = C.react?.[reactor];
  const pool = set?.[kind]?.length ? set[kind] : set?.[kind === "streak" ? "ok" : "no"];
  if (!pool?.length) return;
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && line === lastLine[reactor]) line = pool[(pool.indexOf(line) + 1) % pool.length];
  lastLine[reactor] = line;
  const el = $("nq-react");
  el.innerHTML = `<b>${esc(C.cast[reactor].name)}</b>${esc(line)}`;
  el.hidden = false; el.classList.remove("go"); void el.offsetWidth; el.classList.add("go");
  clearTimeout(react.t); react.t = setTimeout(() => (el.hidden = true), 1600);
}
/** 立繪動作：hurt 被打（抖＋閃白）、gloat 得意（跳一下）、ko 倒下。 */
function act(cls) {
  const el = $("nq-who");
  if (el.hidden || calm) return;
  el.classList.remove("hurt", "gloat", "ko"); void el.offsetWidth; el.classList.add(cls);
}
/** 血條：第一次畫出整條，之後只改寬度，扣血才有動畫。 */
function bossBar(name, b, final = false) {
  const el = $("nq-boss");
  if (el.dataset.name !== name) {
    el.dataset.name = name; el.classList.toggle("final", final);
    el.innerHTML = `<span>${esc(name)}</span><div class="nq-hp"><i></i><small></small></div><em></em>`;
  }
  el.querySelector(".nq-hp i").style.width = `${(b.hp / b.max) * 100}%`;
  el.querySelector(".nq-hp small").textContent = `${b.hp} / ${b.max}`;
  el.querySelector("em").innerHTML = "♥".repeat(b.lives) + `<s>${"♥".repeat(C.bossLives - b.lives)}</s>`;
  el.hidden = false;
}
function clearBar() { const el = $("nq-boss"); el.hidden = true; el.dataset.name = ""; }
/** 打中頭目：立繪被打、飄傷害數字、血條抖；被頭目打：心碎、頭目得意。 */
function strike(ok, b) {
  if (ok) {
    act("hurt"); sfx("hit");
    const d = $("nq-dmg"); d.textContent = b.hp <= 0 ? "致命一擊！" : "−1"; d.classList.remove("go"); void d.offsetWidth; d.classList.add("go");
  } else {
    act("gloat");
    const h = $("nq-boss"); h.classList.remove("hit"); void h.offsetWidth; h.classList.add("hit");
  }
}
async function knockout() {
  act("ko");
  const el = screen(`<div class="nq-ko">K.O.</div>`, "ko");
  sfx("coin");
  await sleep(calm ? 500 : 1200);
  el.hidden = true;
}

/** 倒數：最後 redSec 秒變紅並跳動，歸零時畫面閃紅。 */
function timer(sec) {
  const ring = $("nq-timer"), num = $("nq-sec");
  let end = performance.now() + sec * 1000, total = sec, raf = 0, last = -1, stopped = false, resolve;
  const done = new Promise((r) => (resolve = r));
  ring.hidden = false;
  const draw = () => {
    if (stopped) return;
    const left = Math.max(0, (end - performance.now()) / 1000), s = Math.ceil(left);
    num.textContent = s;
    ring.style.setProperty("--p", left / total);
    ring.classList.toggle("red", left <= C.redSec);
    if (s !== last && s > 0) { sfx(left <= C.redSec ? "tock" : "tick"); last = s; }
    if (left <= 0) { stopped = true; ring.classList.remove("red"); ring.hidden = true; sfx("buzz"); flash("nq-timeup"); resolve("timeout"); return; }
    raf = requestAnimationFrame(draw);
  };
  draw();
  return {
    done,
    stop() { stopped = true; cancelAnimationFrame(raf); ring.classList.remove("red"); ring.hidden = true; },
    add(n) { end += n * 1000; total = Math.max(total, (end - performance.now()) / 1000); },
    left: () => Math.max(0, (end - performance.now()) / 1000),
  };
}

/** 道具列：只顯示有庫存、這題能用的道具；按了就扣庫存並執行。 */
function itemBar(handlers) {
  const s = S(), el = $("nq-items");
  const ks = Object.keys(handlers).filter((k) => s.items[k] > 0 && !(S().ch === 6 && lvNow?.type === "final"));
  el.innerHTML = ks.map((k) => `<button type="button" data-k="${k}">${esc(C.items[k].name)}<b>×${s.items[k]}</b></button>`).join("");
  el.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.k;
    if (!R.useItem(s, k)) return;
    sfx("coin"); handlers[k](); store();
    b.remove();  // 一題同種道具只用一次
  }));
}

function flash(cls, ms = 600) {
  if (calm && cls !== "nq-timeup") return;
  const fx = $("nq-fx");
  fx.className = "nq-fx " + cls;
  void fx.offsetWidth;
  fx.classList.add("go");
  if (cls === "nq-wrong") { const m = $("nq"); m.classList.remove("shake"); void m.offsetWidth; m.classList.add("shake"); }
  setTimeout(() => (fx.className = "nq-fx"), ms);
}

const ctx = { panel: null, timer, itemBar, sfx, shuffle: (a) => R.shuffle(a) };
let lvNow = null;

/* ── 劇情對話：點一下下一格；可以跳過（不做長按快轉，免得按著不小心跳過劇情）── */
async function talk(lines, { bg } = {}) {
  if (!lines?.length) return;
  setBg(bg);
  const box = $("nq-dlg"), skip = $("nq-skip"), area = $("nq");  // 點畫面任何地方都換下一句
  box.hidden = false; skip.hidden = lines.length < 4;
  $("nq-panel").hidden = true;
  let skipped = false;
  const onSkip = () => { skipped = true; area.click(); };
  skip.onclick = (e) => { e.stopPropagation(); onSkip(); };
  const key = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); area.click(); } };
  addEventListener("keydown", key);
  await sleep(0);  // 讓觸發這段劇情的那一下點擊先冒泡完，不然第一句會被直接跳過
  for (const [who, text, bg2] of lines) {
    if (skipped) break;
    if (bg2) setBg(bg2);
    portrait(who, true);
    box.classList.toggle("r", !!who && who !== "me");  // 名牌跟著說話的人那一側
    const name = who ? C.cast[who].name : "";
    box.innerHTML = `${name ? `<b class="nq-name">${esc(name)}</b>` : ""}<p class="${who ? "" : "nar"}">${esc(text)}</p><i class="nq-more">▼</i>`;
    sfx("click");
    await tap(area);
  }
  removeEventListener("keydown", key);
  box.hidden = true; skip.hidden = true; portrait(null);
}

/** 解說框：一定要玩家點一下（畫面任何地方或 Enter／空白鍵）才關，不會時間到自己消失。 */
async function dismiss(w) {
  const area = $("nq");
  await sleep(0);  // 讓答題那一下點擊先冒泡完，不然解說會被同一下直接關掉
  await new Promise((r) => {
    const key = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); done(); } };
    const done = () => { area.removeEventListener("click", done); removeEventListener("keydown", key); r(); };
    area.addEventListener("click", done); addEventListener("keydown", key);
  });
  w.hidden = true;
}

/** 答完一題：特效、解說，點一下才繼續。 */
async function reveal(r, why, extra = "") {
  if (r.ok) { flash("nq-right"); sfx("right"); } else { flash("nq-wrong"); sfx("wrong"); navigator.vibrate?.(60); }
  hud(); streak(); react(r.timeout ? "late" : !r.ok ? "no" : S().streak >= C.streakFx && S().streak % C.streakFx === 0 ? "streak" : "ok");
  if (!r.ok && lvNow?.type !== "boss") act("gloat");  // 答錯：台上的人得意一下（Boss 戰由 strike() 處理）
  const w = $("nq-why");
  const loss = r.delta < 0 ? `<em>本金 −${money(-r.delta)}</em>` : r.delta > 0 ? `<em class="gain">本金 +${money(r.delta)}</em>` : "";
  w.innerHTML = `<b>${r.timeout ? "時間到" : r.ok ? "答對" : "答錯"}</b>${loss}<p>${esc(why)}</p>${extra}<small>點一下繼續</small>`;
  w.hidden = false; w.className = "nq-why " + (r.ok ? "ok" : "no");
  await dismiss(w);
}

/* ── 關卡 ─────────────────────────────────────────────────── */
async function bossIntro(who) {
  const el = screen(`<div class="nq-strips"><i></i><i></i><i><img src="${UI.pic(who)}" alt=""></i></div><h2 class="nq-bossname">${esc(C.cast[who].name)}</h2>`, "boss");
  sfx("hit");
  await sleep(calm ? 400 : 1100);
  el.hidden = true;
}

/** 玩一關；回傳 "next"（過關）或 "bust"（本金歸零，已退回第 1 關）。 */
async function level(lv) {
  lvNow = lv;
  const s = S();
  R.grant(s, C, lv.grant); store();
  hud(true);
  await talk(lv.intro, { bg: lv.bg });
  const P = $("nq-panel");
  ctx.panel = P; P.hidden = false;
  reactor = lv.who || "miao";
  portrait(lv.who || "miao");  // 答題時上半部站著主持人；Boss 戰與最終章換成出題的頭目
  if (lv.grant?.cut2) await toast(`獲得道具「${C.items.cut2.name}」：${C.items.cut2.desc}；這一章只有一次喵。`);

  if (lv.type === "boss") return boss(lv);
  if (lv.type === "final") return finalBoss(lv);
  if (lv.type === "match") {
    const r = await UI.match(ctx, lv, (left) => R.matchMiss(C, left));
    lv.pairs.forEach((p, i) => { s.res[`${lv.id}-${i}`] = r.firstTry[i]; });
    const res = R.answer(s, C, { ok: r.ok, kind: r.ok ? "partial" : "normal" });
    store();
    await reveal({ ...r, delta: res.delta }, r.ok ? "全部配對完成！" : "時間到還沒配完，算答錯一題。",
      `<ul class="nq-list">${lv.pairs.map((p) => `<li><b>${esc(p.l)}</b>${esc(p.why)}</li>`).join("")}</ul>`);
    if (res.bust) return "bust";
  } else {
    const order = R.dealOrder(lv.qs, lv.freeRounds || 0);  // 出題順序每次重洗（題號 i 維持原本的，錯題紀錄才對得上）
    for (let k = 0; k < order.length; k++) {
      const i = order[k], q = lv.qs[i];
      $("nq-prog").textContent = `${k + 1} / ${lv.qs.length}`;
      const { r, res, extra } = await ask(lv, q, i);
      store();
      await reveal({ ...r, delta: res.delta }, q.why, extra + (q.hist || (q.t || lv.type) === "kline" ? `<small class="nq-histline">${esc(C.disclaimer.history)}</small>` : ""));
      if (res.bust) return "bust";
    }
  }
  $("nq-prog").textContent = "";
  P.hidden = true;
  await talk(lv.outro, { bg: lv.bg });
  return "next";
}

/** 出一題、計分；回傳 { r 元件結果, res 規則結果, extra 解說框多加的內容 }。 */
async function ask(lv, q, i) {
  const s = S(), id = `${lv.id}-${i}`;
  if (q.t) lv = { ...lv, type: q.t, sec: q.sec ?? lv.sec, note: q.note ?? (q.t === "kline" ? lv.note : undefined) };  // 混合關卡（最終章）：每題自己的題型與秒數
  const t = lv.type;
  if (t === "sort") {
    const r = await UI.sort(ctx, q, lv);
    delete r.timeout;  // 時間到以當下順序計分，不算「時間到」
    const free = i < (lv.freeRounds || 0);  // 第一輪是教學，排錯不扣本金
    const res = R.answer(s, C, { id, ok: r.ok, kind: free ? "partial" : "normal", loss: 0 });
    return { r, res, extra: `<ol class="nq-list">${q.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${free && !r.ok ? "<small>第一輪是練習，不扣本金</small>" : ""}` };
  }
  if (t === "slider") {
    const r = await UI.slider(ctx, q, lv);
    delete r.timeout;  // 時間到以當下數值計分
    const loss = R.sliderLoss(lv.bands, r.guess, q.a);
    r.ok = loss === 0;
    const res = R.answer(s, C, { id, ok: r.ok, kind: "partial", loss });
    const u = UI.unitFmt(lv.unit);
    return { r, res, extra: `<small>正解 ${u(q.a)}，你猜 ${u(r.guess)}</small>${q.bars ? UI.bars(q.bars, u) : ""}` };
  }
  if (t === "classify") {
    const r = await UI.classify(ctx, q, lv);
    const wrong = q.items.filter((it, j) => r.placed[j] !== it.a).length;
    q.items.forEach((it, j) => { s.res[`${id}-${j}`] = r.placed[j] === it.a; });  // 答對率：每一筆算一題
    r.ok = wrong === 0; delete r.timeout;  // 時間到以當下放的位置計分，沒放的算放錯
    const res = R.answer(s, C, { ok: r.ok, kind: "partial", loss: R.classifyLoss(C, wrong) });
    return { r, res, extra: `<small>${wrong ? `放錯 ${wrong} 筆` : "全部放對！"}</small><ul class="nq-list">${q.items.map((it, j) =>
      `<li class="${r.placed[j] === it.a ? "" : "miss"}"><b>${esc(it.t)} → ${esc(lv.bins[it.a])}</b>${esc(it.why)}</li>`).join("")}</ul>` };
  }
  if (t === "balance") {
    const r = await UI.balance(ctx, q, lv);
    const loss = r.timeout ? lv.bands.else : R.rangeLoss(lv.bands, r.guess, q.lo, q.hi);  // 時間到沒按確定，算離區間最遠
    r.ok = loss === 0;
    const res = R.answer(s, C, { id, ok: r.ok, kind: "partial", loss });
    return { r, res, extra: `<small>建議區間 ${q.lo}～${q.hi}%，你放 ${r.guess}%</small><small class="nq-histline">教學示意，不是投資建議</small>` };
  }
  if (t === "kline") {
    KLINE ||= await (await fetch("quiz/kline.json" + SVQ, OPT)).json();
    const us = (() => { try { return localStorage.getItem("sv.updown") === "us"; } catch { return false; } })();
    const r = await UI.kline(ctx, q, lv, KLINE, us ? { up: "#2FA36B", down: "#D7141A" } : { up: "#D7141A", down: "#2FA36B" });
    const res = R.answer(s, C, { id, ok: r.ok, kind: "luck" });
    const chg = KLINE.items[q.d].chg;
    return { r, res, extra: `<small><b>${esc(q.label)}</b>：一個月後${chg >= 0 ? "漲" : "跌"} ${Math.abs(chg * 100).toFixed(1)}%。短期漲跌連專家也猜不準，所以長期投資的人不靠猜這個（這關不扣本金）。</small>` };
  }
  if (t === "stake") {
    const r = await UI.stake(ctx, q, lv, R.stakes(s, C));
    const res = R.answer(s, C, { id, ok: r.ok, kind: "stake", stake: r.stake });
    return { r, res, extra: "" };
  }
  if (t === "spot") {
    const r = await UI.spot(ctx, q, lv, (left) => R.matchMiss(C, left));
    return { r, res: R.answer(s, C, { id, ok: r.ok }), extra: "" };
  }
  if (t === "liar") {
    const r = await UI.liar(ctx, q, lv, Object.fromEntries(Object.entries(C.cast).map(([k, v]) => [k, v.name])));
    return { r, res: R.answer(s, C, { id, ok: r.ok }), extra: `<small>說錯的那句：「${esc(q.says[q.a])}」</small>` };
  }
  const r = await UI[t](ctx, q, lv);
  return { r, res: R.answer(s, C, { id, ok: r.ok }), extra: "" };
}

/** 喵董連發：10 題對錯二選一，順序打亂、倒數逐題縮短、不能用道具；每題只閃一行解說。錯 3 次回傳 "lose"。 */
async function finalBoss(lv) {
  const s = S(), who = C.cast[lv.who].name;
  $("nq-panel").hidden = true;
  await bossIntro(lv.who); setBg(`boss-${lv.who}`);
  const queue = R.shuffle(lv.qs.map((_, i) => i)), b = R.newBoss(C, lv.qs.length);  // 喵董的血 = 題數；答錯的題目放回隊尾再出
  clearBar(); bossBar(who, b, true);
  $("nq-panel").hidden = false; portrait(lv.who);
  for (let k = 0; ; k++) {
    const i = queue.shift(), q = lv.qs[i];
    const r = await UI.tf(ctx, q, { ...lv, sec: R.rapidSec(C, k) });
    R.answer(s, C, { id: `${lv.id}-${i}`, ok: r.ok, kind: "boss" });
    const result = R.bossHit(b, r.ok);
    if (!r.ok) queue.push(i);
    store();
    bossBar(who, b, true); strike(r.ok, b);
    await blink(r, q.why);
    if (result === "lose") { clearBar(); $("nq-panel").hidden = true; return "lose"; }
    if (result === "win") { $("nq-panel").hidden = true; await knockout(); clearBar(); return "win"; }
  }
}
/** 連發用：特效＋精簡解說，一樣點一下才繼續（下一題的倒數等關掉才開始）。 */
async function blink(r, why) {
  if (r.ok) { flash("nq-right"); sfx("right"); } else { flash("nq-wrong"); sfx("wrong"); }
  hud(); streak(); react(r.timeout ? "late" : r.ok ? "ok" : "no");
  const w = $("nq-why");
  w.innerHTML = `<b>${r.timeout ? "時間到" : r.ok ? "答對" : "答錯"}</b><p>${esc(why)}</p><small>點一下繼續</small>`;
  w.hidden = false; w.className = "nq-why quick " + (r.ok ? "ok" : "no");
  await dismiss(w);
}

/** 反駁戰：答對扣頭目一格血；錯 3 次重打這場（不扣本金）。題目用完就從答錯的再來。 */
async function boss(lv) {
  const s = S(), who = C.cast[lv.who].name;
  $("nq-panel").hidden = true;
  await bossIntro(lv.who);
  for (;;) {
    setBg(`boss-${lv.who}`);  // 頭目專屬背景（輸了重打也換回來）；下一關的開場對話會換回舞台
    const b = R.newBoss(C);
    let queue = R.dealOrder(lv.qs), result = null;  // 回合順序每次重洗；反轉回合留在最後
    clearBar(); bossBar(who, b);
    while (!result) {
      const i = queue.shift();
      $("nq-panel").hidden = true;
      if (lv.qs[i].turn) await toast(lv.qs[i].turn);  // 第五章第 5 回合：反轉
      await talk([[lv.who, lv.qs[i].q]]);  // 每回合頭目先開口（對話立繪完整看得到），再出題
      $("nq-panel").hidden = false; portrait(WIDE.matches ? lv.who : null);  // 手機作答時藏起頭目（題目會蓋住臉）；電腦版題目在右欄，頭目留在舞台
      const r = await UI.rebut(ctx, lv.qs[i], lv, who);
      R.answer(s, C, { id: `${lv.id}-${i}`, ok: r.ok, kind: "boss" });
      result = R.bossHit(b, r.ok);
      if (!r.ok) queue.push(i);
      store();
      $("nq-panel").hidden = true; portrait(lv.who, true);  // 答完頭目站回對話位置（臉不會被血條蓋住）挨打或嘲諷
      bossBar(who, b); strike(r.ok, b);
      await reveal({ ...r, delta: 0 }, lv.qs[i].why);
    }
    $("nq-panel").hidden = true;
    if (result === "win") await knockout();
    clearBar();
    if (result === "win") { await talk(lv.win, { bg: lv.bg }); return "next"; }
    await talk(lv.lose, { bg: lv.bg });
  }
}

async function toast(msg) {
  const w = $("nq-why");
  w.innerHTML = `<p>${esc(msg)}</p><small>點一下繼續</small>`; w.className = "nq-why tip"; w.hidden = false;
  await tap(w); w.hidden = true;
}

/* ── 章節 ─────────────────────────────────────────────────── */
async function chapterData(n) {
  if (!CH[n]) {
    const meta = C.chapters.find((c) => c.n === n);
    CH[n] = await (await fetch(`quiz/${meta.file}` + SVQ, OPT)).json();
  }
  return CH[n];
}

/* ── 圖片預載：開場先載第一章要用的（有進度條），標題出現後在背景照章節順序一張張抓；每章開頭確認這章的圖到了 ── */
const loaded = new Set(), loading = new Map();
function fetchArt(f, onBytes) {  // 單張：經過 service worker（會寫進快取）；邊下載邊回報收到幾 bytes，進度條才不會卡在大圖上；失敗就略過，用到時再抓
  if (loaded.has(f)) return Promise.resolve();
  if (!loading.has(f)) loading.set(f, (async () => {
    let done = false;
    try {
      const res = await fetch(UI.pic(f));
      if (res.ok && res.body) {
        const rd = res.body.getReader();
        for (let r; !(r = await rd.read()).done; ) loading.get(f)?.tick?.(r.value.length);
        done = true;  // 已寫進快取，之後 <img> 直接從快取拿
      }
    } catch { /* 斷線：改用 <img> 再試一次，還不行就用到時再抓 */ }
    if (!done) await new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = UI.pic(f); });
    loaded.add(f); loading.delete(f);
  })());
  const job = loading.get(f);
  if (onBytes) job.tick = onBytes;
  return job;
}
function storyArt(set, seg) {
  if (!seg?.lines) return;
  if (seg.bg) set.add(UI.artFile(seg.bg));
  for (const [w, , bg2] of seg.lines) { if (w) set.add(UI.artFile(w)); if (bg2) set.add(UI.artFile(bg2)); }
}
/** 某一章要用的圖：章前劇情、各關背景與說話的人、出題角色、Boss 專屬背景、章後過場；最後一章再加尾聲、彩蛋、分享卡。 */
function chapterArt(meta, d, { after = true } = {}) {
  const set = new Set([UI.artFile("miao"), UI.artFile(d.boss)]);
  if (meta.before) storyArt(set, STORY[meta.before]);
  for (const lv of d.levels) {
    if (lv.bg) set.add(UI.artFile(lv.bg));
    if (lv.who) set.add(UI.artFile(lv.who));
    if (lv.type === "boss" || lv.type === "final") set.add(UI.artFile(`boss-${lv.who}`));
    for (const ls of [lv.intro, lv.outro, lv.win, lv.lose]) for (const [w] of ls || []) if (w) set.add(UI.artFile(w));
  }
  if (after && meta.after) storyArt(set, STORY[meta.after]);
  if (after) set.add(UI.artFile(`badge-${meta.n}`));  // 章末結算的通關徽章
  if (after) { set.add(UI.artFile(`${d.boss}-clear`)); set.add(UI.artFile("miao-calm")); }  // 通關分享卡（被說服的表情；喵董那章用比讚圖）
  if (after && meta.final) { for (const k of ["epilogueWin", "epilogueLose", "egg"]) storyArt(set, STORY[k]); for (const k of ["me-rookie", "miao-calm", "share-bg", ...TITLE_ICON]) set.add(UI.artFile(k)); }
  return [...set].filter((f) => UI.artSize(f));
}
/** 等一批圖載完；300 ms 內沒好才顯示進度條（都在快取裡時不會閃一下）。 */
async function ready(files, label) {
  const todo = files.filter((f) => !loaded.has(f));
  if (!todo.length) return;
  const total = todo.reduce((a, f) => a + UI.artSize(f), 0) || 1;
  let got = 0, el = null;
  const draw = () => { if (el) { const pct = Math.round((got / total) * 100); el.querySelector("i").style.width = pct + "%"; el.querySelector("b").textContent = pct + "%"; } };
  const t = setTimeout(() => { el = screen(`<div class="nq-box nq-load"><h2>${esc(label)}</h2><div class="nq-bar"><i></i></div><p><b>0%</b>　第一次比較久，之後會記在瀏覽器裡</p></div>`, "dark"); draw(); }, 300);
  const queue = [...todo];  // 同時抓兩張：進度條才會一格一格走，不會全部最後一起到
  await Promise.all([0, 1].map(async () => {
    for (let f; (f = queue.shift()); ) {
      const size = UI.artSize(f); let seen = 0;
      await fetchArt(f, (n) => { const add = Math.min(n, size - seen); seen += add; got += add; draw(); });
      got += size - seen; draw();  // 從快取拿到或沒回報的部分一次補齊
    }
  }));
  clearTimeout(t);
  if (el) { await sleep(150); screen(""); }
}
let prefetching = false;
async function prefetchAll() {  // 背景預載：從目前這章開始照順序，一次只抓一張，不跟遊戲搶頻寬
  if (prefetching) return;
  prefetching = true;
  const from = Math.max(1, S()?.ch || 1), order = [...C.chapters].sort((a, b) => ((a.n - from + 99) % 99) - ((b.n - from + 99) % 99));
  for (const meta of order) {
    try { for (const f of chapterArt(meta, await chapterData(meta.n))) await fetchArt(f); } catch { /* 斷線：用到時再抓 */ }
  }
}

async function chapterCard(meta, d) {
  const el = screen(`<div class="nq-card"><small>CHAPTER ${meta.n}</small><h1>${esc(d.title)}</h1><p>${esc(meta.theme)}</p>
    <img src="${UI.pic(d.boss)}" alt=""></div>`, "card");
  sfx("hit");
  await Promise.race([sleep(1500), tap(el)]);
  el.hidden = true;
}

async function play() {
  for (;;) {
    const s = S();
    const meta = C.chapters.find((c) => c.n === s.ch);
    if (!meta) return ending();
    const d = await chapterData(meta.n);
    await ready(chapterArt(meta, d), `準備第 ${meta.n} 章`);
    if (s.lv === 0) await chapterCard(meta, d);
    let won = false, jump = false;
    while (s.lv < d.levels.length) {
      if (s.back?.ch === meta.n && s.lv >= s.back.lv) break;  // 重玩的是同一章：玩到原本那一關就回去
      const lv = d.levels[s.lv];
      const r = await level(lv);
      if (r === "bust") {
        hud(); await bust(); continue;
      }
      if (r === "lose") {  // 最終 Boss 輸了：尾聲（輸）→ 錯題回顧；可以再挑戰或回某一章複習
        await talk(lv.lose, { bg: lv.bg });
        await talk(STORY.epilogueLose.lines, { bg: STORY.epilogueLose.bg });
        const go = await review({ lose: lv.who });
        if (go === "title") return title();
        if (go > 0) { R.startReplay(s, C, go); store(); jump = true; break; }
        continue;  // 再來一次：同一關重打
      }
      if (r === "win") { await talk(lv.win, { bg: lv.bg }); won = true; }
      R.nextLevel(s, d.levels.length);
      store();
    }
    if (jump) continue;  // 去重玩某一章（從那章第 1 關開始）
    if (s.back) {  // 錯題回顧的重玩結束：回到原本的進度
      if (s.back.ch !== meta.n) await chapterResult(meta);
      R.endReplay(s); shownCash = s.cash; store();
      continue;
    }
    if (meta.final) {
      if (won) { s.ch = meta.n + 1; store(); await finale(); }
      return ending();
    }
    await chapterResult(meta);
    if (meta.after) await talk(STORY[meta.after].lines, { bg: STORY[meta.after].bg });
    const next = C.chapters.find((c) => c.n === meta.n + 1);
    if (!next) { s.ch = meta.n + 1; store(); return ending(); }
    if (next.before) await talk(STORY[next.before].lines, { bg: STORY[next.before].bg });
    R.enterChapter(s, C, next.n); shownCash = s.cash; store();
  }
}

async function bust() {
  hud(false);
  const el = screen(`<div class="nq-box"><h2>本金歸零！</h2><p>從這一章第 1 關重來，本金回到進章時的 ${money(S().chCash)}。</p>
    <p class="nq-dim">這裡輸的是遊戲幣喵。</p><button type="button" class="nq-btn">重新挑戰</button></div>`, "dark");
  sfx("wrong");
  await tap(el.querySelector("button")); el.hidden = true;
  shownCash = S().cash; store();
}

const TITLE_ICON = ["title-king", "title-calm", "title-rookie"];  // 跟 config.titles 同順序
const titleIcon = (t) => TITLE_ICON[C.titles.findIndex((x) => x.name === t)] || TITLE_ICON.at(-1);

async function chapterResult(meta) {
  hud(false);
  const s = S(), pct = Math.round(R.accuracy(s) * 100);
  const el = screen(`<div class="nq-box"><img class="nq-badge" src="${UI.pic(`badge-${meta.n}`)}" alt="通關徽章「${esc(C.badges[meta.n])}」"><small>第 ${meta.n} 章 通關</small><h2>打倒 ${esc(C.cast[meta.boss].name)}！</h2>
    <dl><dt>本金</dt><dd>${money(s.cash)}</dd><dt>目前答對率</dt><dd>${pct}%</dd><dt>最高連擊</dt><dd>${s.best}</dd></dl>
    <button type="button" class="nq-btn">繼續</button><button type="button" class="nq-btn ghost" data-share>分享通關徽章「${esc(C.badges[meta.n])}」</button>
    <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
  sfx("coin");
  el.querySelector("[data-share]").addEventListener("click", () => shareCard({ who: UI.artSize(UI.artFile(`${meta.boss}-clear`)) ? `${meta.boss}-clear` : "miao-calm", icon: `badge-${meta.n}`, title: `打贏${C.cast[meta.boss].name}`, line: `通關徽章「${C.badges[meta.n]}」`,
    text: fill(C.share.chapter, { boss: C.cast[meta.boss].name, badge: C.badges[meta.n] }) }));
  await tap(el.querySelector(".nq-btn")); el.hidden = true;
}

/** 全部通關後：稱號、答對率、分享、錯題回顧。還有章節沒上線時（不應發生）顯示「製作中」。 */
async function ending() {
  hud(false);
  const s = S(), pct = Math.round(R.accuracy(s) * 100), last = C.chapters.at(-1).n;
  if (s.ch <= last) {
    const el = screen(`<div class="nq-box"><small>今晚先播到這裡</small><h2>第 ${s.ch} 章製作中</h2>
      <p>目前答對率 ${pct}%，暫定稱號「${esc(R.title(s, C))}」。</p><button type="button" class="nq-btn">回標題</button>
      <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
    await tap(el.querySelector("button"));
    return title();
  }
  const go = await review({ done: true });
  if (go > 0) { R.startReplay(s, C, go); store(); return play(); }
  title();
}

/** 通關：稱號卡（可分享）→ 尾聲（贏）→ 製作名單 → 片尾彩蛋。 */
async function finale() {
  const s = S(), t = R.title(s, C);
  await resultCard();
  const lines = STORY.epilogueWin.lines.map(([w, x]) => [w, x.replace("{title}", t)]);
  await talk(lines, { bg: STORY.epilogueWin.bg });
  await credits();
  await talk(STORY.egg.lines, { bg: STORY.egg.bg });
}

/** 稱號與全系列答對率，加上「分享到 LINE」。 */
async function resultCard() {
  hud(false);
  const s = S(), t = R.title(s, C), pct = Math.round(R.accuracy(s) * 100);
  const el = screen(`<div class="nq-box nq-final"><img class="nq-badge" src="${UI.pic(titleIcon(t))}" alt=""><small>全系列答對率 ${pct}%</small><h2 class="nq-crown">${esc(t)}</h2>
    <p>六章全破！最高連擊 ${s.best}。</p>
    <button type="button" class="nq-btn" data-share>分享到 LINE</button><button type="button" class="nq-btn ghost" data-go>繼續</button>
    <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
  sfx("coin");
  el.querySelector("[data-share]").addEventListener("click", () => shareFinal());
  await tap(el.querySelector("[data-go]")); el.hidden = true;
}
function shareFinal() {
  const s = S(), t = R.title(s, C), pct = Math.round(R.accuracy(s) * 100);
  const who = t === C.titles[0].name ? "miao-boss" : t === C.titles[1].name ? "miao-calm" : "me-rookie";
  return shareCard({ who, icon: titleIcon(t), title: t, line: `正確率 ${pct}%｜${s.cleared.length} 章全破`, text: fill(t === C.titles[0].name ? C.share.king : C.share.done, { title: t, pct }) });
}

async function credits() {
  const el = screen(`<div class="nq-credits"><div class="roll"><h2>深夜股海猜謎王</h2>${STORY.credits.lines.map(([k, v]) => `<p><small>${esc(k)}</small>${esc(v)}</p>`).join("")}
    <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div><p class="nq-dim">點一下跳過</p></div>`, "dark");
  await Promise.race([tap(el), sleep(calm ? 4000 : 12000)]);
  el.hidden = true;
}

/** 錯題回顧：依章列出答錯的題目，每章一個「回到第 N 章」。回傳章號（去重玩）、"again"（再挑戰）或 "title"。 */
async function review({ lose = null, done = false } = {}) {
  hud(false);
  const s = S(), byCh = new Map();
  for (const meta of C.chapters) {
    const d = await chapterData(meta.n);
    for (const lv of d.levels) {
      const items = lv.type === "match" ? lv.pairs.map((p, i) => [`${lv.id}-${i}`, `${p.l} → ${p.r}`])
        : (lv.qs || []).flatMap((q, i) => lv.type === "classify" ? q.items.map((it, j) => [`${lv.id}-${i}-${j}`, `${it.t} → ${lv.bins[it.a]}`])
          : [[`${lv.id}-${i}`, q.q || (q.parts && q.parts.join("")) || (q.says && `說錯的是：「${q.says[q.a]}」`) || q.label || ""]]);
      for (const [id, text] of items) if (s.res[id] === false) (byCh.get(meta.n) || byCh.set(meta.n, []).get(meta.n)).push(text);
    }
  }
  const pct = Math.round(R.accuracy(s) * 100), t = R.title(s, C);
  const list = [...byCh].map(([n, xs]) => `<section><h3>第 ${n} 章　${esc(C.chapters.find((c) => c.n === n).name)}</h3>
    <ul class="nq-list">${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><button type="button" class="nq-btn ghost" data-ch="${n}">回到第 ${n} 章</button></section>`).join("");
  const el = screen(`<div class="nq-box nq-review"><small>${done ? "全系列" : "目前"}答對率 ${pct}%｜稱號「${esc(t)}」</small>
    <h2>錯題回顧</h2>${list || "<p>一題都沒錯！</p>"}
    ${lose ? `<button type="button" class="nq-btn" data-a="again">再來一次</button>` : ""}
    ${done ? `<button type="button" class="nq-btn" data-a="share">分享到 LINE</button>` : ""}
    ${lose ? `<button type="button" class="nq-btn ghost" data-a="revenge">找人幫我報仇</button>` : ""}
    <button type="button" class="nq-btn ghost" data-a="title">回標題</button>
    <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
  return new Promise((res) => {
    el.querySelectorAll("[data-ch]").forEach((b) => b.addEventListener("click", () => { sfx("click"); el.hidden = true; res(Number(b.dataset.ch)); }));
    el.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.a; sfx("click");
      if (a === "share") return shareFinal();
      if (a === "revenge") return shareCard({ who: lose, title: `被${C.cast[lose].name}打敗了`, line: "幫我報仇？", text: fill(C.share.lose, { boss: C.cast[lose].name }) });
      el.hidden = true; res(a);
    }));
  });
}

/* ── 分享 ─────────────────────────────────────────────────── */
const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? (k === "url" ? C.share.url : ""));
/** 產生 1080×1080 分享圖，能用系統分享就連圖帶文字分享，不行就下載圖片並複製文字。 */
async function shareCard({ who, icon, title: t, line, text }) {
  const box = $("nq-share");
  box.hidden = false;
  box.innerHTML = `<div class="nq-box"><h2>分享</h2><p class="nq-dim">產生圖片中…</p></div>`;
  let file = null;
  try {
    const { drawCard } = await import("./quiz-share.js" + SVQ);
    const blob = await drawCard({ who, icon, bg: "share-bg", title: t, line, dare: C.share.dare, url: C.share.url, disc: C.disclaimer.short });
    file = new File([blob], "night-quiz.png", { type: "image/png" });
  } catch (e) { console.warn("分享圖產生失敗", e); }
  const src = file && URL.createObjectURL(file), canFile = !!(file && navigator.canShare?.({ files: [file] }));
  box.innerHTML = `<div class="nq-box"><h2>分享</h2>${src ? `<img class="nq-shareimg" src="${src}" alt="分享圖：${esc(t)}，${esc(line)}">` : ""}
    <p class="nq-sharetext">${esc(text)}</p><p class="nq-dim" id="nq-sharemsg"></p>
    ${canFile ? `<button type="button" class="nq-btn" data-s="share">分享圖片與文字</button>` : ""}
    ${src ? `<button type="button" class="nq-btn ${canFile ? "ghost" : ""}" data-s="both">下載圖片並複製文字</button>` : ""}
    <button type="button" class="nq-btn ghost" data-s="copy">只複製文字</button>
    <button type="button" class="nq-btn ghost" data-s="close">關閉</button></div>`;
  const say = (m) => ($("nq-sharemsg").textContent = m);
  const copy = () => navigator.clipboard.writeText(text);
  box.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", async () => {
    const k = b.dataset.s;
    if (k === "close") { box.hidden = true; box.innerHTML = ""; if (src) URL.revokeObjectURL(src); return; }
    if (k === "share") {  // LINE 這類 App 一次只收圖片：先複製文字，對方只收到圖時可以接著貼上
      const c = copy().then(() => true, () => false);
      try { await navigator.share({ files: [file], text }); if (await c) say("文字也複製好了；如果只送出圖片，在聊天室貼上就能補上。"); }
      catch (e) { if (e.name !== "AbortError") say("這個瀏覽器無法直接分享，請改用「下載圖片並複製文字」。"); }
    } else if (k === "both") {
      Object.assign(document.createElement("a"), { href: src, download: file.name }).click();
      try { await copy(); say("圖片已下載，文字已複製。"); } catch { say("圖片已下載；文字請手動複製上面那段。"); }
    } else {
      try { await copy(); say("已複製，可以貼到聊天室。"); } catch { say("無法自動複製，請手動複製上面那段。"); }
    }
  }));
}

/* ── 標題、聲明、設定 ─────────────────────────────────────── */
function title() {
  hud(false); setBg("title.jpg");
  const s = S();
  const going = s && (s.ch > 1 || s.lv > 0);
  const el = screen(`<div class="nq-title"><h1><span>深夜</span><span>股海</span><span>猜謎王</span></h1>
    <div class="nq-menu">
      <button type="button" class="nq-btn" data-a="go">${!going ? "開始遊戲" : s.ch > C.chapters.at(-1).n ? "結算與錯題回顧" : `繼續（第 ${s.ch} 章第 ${s.lv + 1} 關）`}</button>
      ${going ? `<button type="button" class="nq-btn ghost" data-a="new">從頭開始</button>` : ""}
      <button type="button" class="nq-btn ghost" data-a="set">設定</button>
    </div>
    <p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "title");
  el.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", async () => {
    const a = b.dataset.a;
    sfx("click");
    if (a === "set") return settings();
    if (a === "new") { if (!confirm("從序章重新開始？目前的進度會清掉。")) return; save.run = null; store(); }
    start();
  }));
}

async function start() {
  screen("");
  if (!save.seen) {
    const el = screen(`<div class="nq-box"><h2>開始之前</h2><p class="nq-full">${esc(C.disclaimer.full)}</p>
      <button type="button" class="nq-btn">我知道了</button></div>`, "dark");
    await tap(el.querySelector("button"));
    save.seen = true; store(); screen("");
  }
  if (!S() || S().ch === 0) {  // 序章看到一半離開也存了 ch:0 的進度：重看序章，不然會掉進「第 0 章製作中」
    save.run = R.newRun(C); store();
    await talk(STORY.prologue.lines, { bg: STORY.prologue.bg });
    R.enterChapter(S(), C, 1); store();
  }
  shownCash = S().cash;
  await play();
}

function settings() {
  const el = screen(`<div class="nq-box"><h2>設定</h2>
    <label class="nq-row"><span>音效</span><input type="checkbox" id="nq-snd" ${save.sound ? "checked" : ""}></label>
    <h3>關於</h3><p class="nq-full">${esc(C.disclaimer.full)}</p>
    <h3>素材</h3><p class="nq-dim">角色與背景目前是暫代圖，音效由瀏覽器即時合成；正式素材出處會列在這裡。</p>
    <button type="button" class="nq-btn">返回</button></div>`, "dark");
  el.querySelector("#nq-snd").addEventListener("change", (e) => { save.sound = e.target.checked; store(); sfx("click"); });
  el.querySelector("button").addEventListener("click", title);
}

/* ── 啟動 ─────────────────────────────────────────────────── */
async function init() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});  // 直接開遊戲網址時也要註冊，圖片才進得了快取
  save = load();
  if (save.run && save.run.v !== R.VERSION) save.run = null;  // 存檔格式改了就重來
  const pre = window.SV_PRE || {};
  const get = async (k) => (await (pre[k] || fetch(`quiz/${k}.json` + SVQ, OPT))).json();
  try { [C, STORY] = await Promise.all([get("config"), get("story")]); }
  catch { screen(`<div class="nq-box"><h2>載入失敗</h2><p>請檢查網路後重新整理。</p></div>`, "dark"); return; }
  try { UI.setManifest(await get("img/manifest")); } catch { /* 沒有清單：圖照樣抓，只是不帶雜湊、不顯示進度 */ }
  try {  // 開場包：標題圖＋目前這章要用的圖（不含章後過場）
    const meta = C.chapters.find((c) => c.n === Math.min(S()?.ch || 1, C.chapters.at(-1).n));
    await ready([UI.artFile("title.jpg"), ...chapterArt(meta, await chapterData(meta.n), { after: false })], "載入遊戲");
  } catch { /* 載不到就直接進標題，圖用到時再抓 */ }
  title();
  prefetchAll();
}
init();

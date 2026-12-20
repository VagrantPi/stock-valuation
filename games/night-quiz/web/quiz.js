// 「深夜股海猜謎王」畫面流程：標題 → 首次聲明 → 劇情 → 章節卡 → 關卡（開場 → 題目 → 結尾）→ 過場 → 下一章。
// 規則在 quiz-rules.js（純計算）；題型元件在 quiz-ui.js；資料在 quiz/*.json；存檔在 localStorage 的 sv.quiz。
import * as R from "./quiz-rules.js";
import * as UI from "./quiz-ui.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SVQ = window.SV_Q || "", OPT = window.SV_OPT || { cache: "no-cache" };
const KEY = "sv.quiz";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
function setBg(name) { if (name) $("nq-bg").style.backgroundImage = `url("quiz/img/${name}.svg")`; }
function portrait(who) {
  const el = $("nq-who");
  if (!who || who === "nobody") { el.hidden = true; return; }
  el.hidden = false;
  el.src = `quiz/img/${who}.svg`;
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

/* ── 劇情對話：點一下下一格，長按快轉；可以跳過 ─────────── */
async function talk(lines, { bg } = {}) {
  if (!lines?.length) return;
  setBg(bg);
  const box = $("nq-dlg"), skip = $("nq-skip");
  box.hidden = false; skip.hidden = lines.length < 4;
  $("nq-panel").hidden = true;
  let skipped = false, fast = false, press = 0;
  const onSkip = () => { skipped = true; box.click(); };
  skip.onclick = (e) => { e.stopPropagation(); onSkip(); };
  const down = () => { press = setTimeout(() => { fast = true; box.click(); }, 450); };
  const up = () => { clearTimeout(press); fast = false; };
  box.addEventListener("pointerdown", down); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
  const key = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); box.click(); } };
  addEventListener("keydown", key);
  for (const [who, text, bg2] of lines) {
    if (skipped) break;
    if (bg2) setBg(bg2);
    portrait(who);
    const name = who ? C.cast[who].name : "";
    box.innerHTML = `${name ? `<b class="nq-name">${esc(name)}</b>` : ""}<p class="${who ? "" : "nar"}">${esc(text)}</p><i class="nq-more">▼</i>`;
    sfx("click");
    if (fast) await sleep(120); else await tap(box);
  }
  removeEventListener("keydown", key);
  box.removeEventListener("pointerdown", down); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up);
  box.hidden = true; skip.hidden = true; portrait(null);
}

/** 答完一題：特效、解說一行（點一下或 2.4 秒後繼續）。 */
async function reveal(r, why, extra = "") {
  if (r.ok) { flash("nq-right"); sfx("right"); } else { flash("nq-wrong"); sfx("wrong"); navigator.vibrate?.(60); }
  hud(); streak();
  const w = $("nq-why");
  const loss = r.delta < 0 ? `<em>本金 −${money(-r.delta)}</em>` : r.delta > 0 ? `<em class="gain">本金 +${money(r.delta)}</em>` : "";
  w.innerHTML = `<b>${r.timeout ? "時間到" : r.ok ? "答對" : "答錯"}</b>${loss}<p>${esc(why)}</p>${extra}`;
  w.hidden = false; w.className = "nq-why " + (r.ok ? "ok" : "no");
  await Promise.race([tap(w), sleep(r.ok ? 2200 : 3200)]);
  w.hidden = true;
}

/* ── 關卡 ─────────────────────────────────────────────────── */
async function bossIntro(who) {
  const el = screen(`<div class="nq-strips"><i></i><i></i><i><img src="quiz/img/${who}.svg" alt=""></i></div><h2 class="nq-bossname">${esc(C.cast[who].name)}</h2>`, "boss");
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
  portrait(lv.type === "boss" ? lv.who : "miao");  // 答題時上半部站著主持人（Boss 戰換頭目）
  if (lv.grant?.cut2) await toast(`獲得道具「${C.items.cut2.name}」：${C.items.cut2.desc}；這一章只有一次喵。`);

  if (lv.type === "boss") return boss(lv);
  if (lv.type === "match") {
    const r = await UI.match(ctx, lv, (left) => R.matchMiss(C, left));
    lv.pairs.forEach((p, i) => { s.res[`${lv.id}-${i}`] = r.firstTry[i]; });
    const res = R.answer(s, C, { ok: r.ok, kind: r.ok ? "partial" : "normal" });
    store();
    await reveal({ ...r, delta: res.delta }, r.ok ? "全部配對完成！" : "時間到還沒配完，算答錯一題。",
      `<ul class="nq-list">${lv.pairs.map((p) => `<li><b>${esc(p.l)}</b>${esc(p.why)}</li>`).join("")}</ul>`);
    if (res.bust) return "bust";
  } else {
    for (let i = 0; i < lv.qs.length; i++) {
      const q = lv.qs[i];
      $("nq-prog").textContent = `${i + 1} / ${lv.qs.length}`;
      const { r, res, extra } = await ask(lv, q, i);
      store();
      await reveal({ ...r, delta: res.delta }, q.why, extra + (q.hist || lv.type === "kline" ? `<small class="nq-histline">${esc(C.disclaimer.history)}</small>` : ""));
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

/** 反駁戰：答對扣頭目一格血；錯 3 次重打這場（不扣本金）。題目用完就從答錯的再來。 */
async function boss(lv) {
  const s = S(), who = C.cast[lv.who].name;
  $("nq-panel").hidden = true;
  await bossIntro(lv.who);
  for (;;) {
    const b = R.newBoss(C);
    let queue = lv.qs.map((_, i) => i), result = null;
    $("nq-boss").hidden = false;
    while (!result) {
      const i = queue.shift();
      $("nq-boss").innerHTML = `<span>${esc(who)}</span><b>${"■".repeat(b.hp)}${"□".repeat(C.bossHp - b.hp)}</b><em>${"♥".repeat(b.lives)}${"♡".repeat(C.bossLives - b.lives)}</em>`;
      $("nq-panel").hidden = false;
      portrait(lv.who);
      if (lv.qs[i].turn) await toast(lv.qs[i].turn);  // 第五章第 5 回合：反轉
      const r = await UI.rebut(ctx, lv.qs[i], lv, who);
      R.answer(s, C, { id: `${lv.id}-${i}`, ok: r.ok, kind: "boss" });
      result = R.bossHit(b, r.ok);
      if (!r.ok) queue.push(i);
      store();
      await reveal({ ...r, delta: 0 }, lv.qs[i].why);
    }
    $("nq-boss").hidden = true; $("nq-panel").hidden = true;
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

async function chapterCard(meta, d) {
  const el = screen(`<div class="nq-card"><small>CHAPTER ${meta.n}</small><h1>${esc(d.title)}</h1><p>${esc(meta.theme)}</p>
    <img src="quiz/img/${d.boss}.svg" alt=""></div>`, "card");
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
    if (s.lv === 0) await chapterCard(meta, d);
    while (s.lv < d.levels.length) {
      const r = await level(d.levels[s.lv]);
      if (r === "bust") {
        hud(); await bust(); continue;
      }
      R.nextLevel(s, d.levels.length);
      store();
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

async function chapterResult(meta) {
  hud(false);
  const s = S(), pct = Math.round(R.accuracy(s) * 100);
  const el = screen(`<div class="nq-box"><small>第 ${meta.n} 章 通關</small><h2>打倒 ${esc(C.cast[meta.boss].name)}！</h2>
    <dl><dt>本金</dt><dd>${money(s.cash)}</dd><dt>目前答對率</dt><dd>${pct}%</dd><dt>最高連擊</dt><dd>${s.best}</dd></dl>
    <button type="button" class="nq-btn">繼續</button><p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
  sfx("coin");
  await tap(el.querySelector("button")); el.hidden = true;
}

/** 做到哪就停在哪：之後的章節還沒上線時顯示「製作中」。 */
async function ending() {
  hud(false);
  const s = S(), pct = Math.round(R.accuracy(s) * 100);
  const el = screen(`<div class="nq-box"><small>今晚先播到這裡</small><h2>第 ${s.ch} 章製作中</h2>
    <p>目前答對率 ${pct}%，暫定稱號「${esc(R.title(s, C))}」。</p><p class="nq-dim">下一章上線後，從這裡接著玩喵。</p>
    <button type="button" class="nq-btn">回標題</button><p class="nq-disc">※ ${esc(C.disclaimer.short)}</p></div>`, "dark");
  await tap(el.querySelector("button"));
  title();
}

/* ── 標題、聲明、設定 ─────────────────────────────────────── */
function title() {
  hud(false); setBg("bg-stage");
  const s = S();
  const going = s && (s.ch > 1 || s.lv > 0);
  const el = screen(`<div class="nq-title"><h1><span>深夜</span><span>股海</span><span>猜謎王</span></h1>
    <img src="quiz/img/miao.svg" alt="">
    <div class="nq-menu">
      <button type="button" class="nq-btn" data-a="go">${going ? `繼續（第 ${s.ch} 章第 ${s.lv + 1} 關）` : "開始遊戲"}</button>
      ${going ? `<button type="button" class="nq-btn ghost" data-a="new">從頭開始</button>` : ""}
      <button type="button" class="nq-btn ghost" data-a="set">設定</button>
      <a class="nq-back" href="learn.html">← 回學習頁</a>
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
  if (!S()) {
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
  save = load();
  if (save.run && save.run.v !== R.VERSION) save.run = null;  // 存檔格式改了就重來
  const pre = window.SV_PRE || {};
  const get = async (k) => (await (pre[k] || fetch(`quiz/${k}.json` + SVQ, OPT))).json();
  try { [C, STORY] = await Promise.all([get("config"), get("story")]); }
  catch { screen(`<div class="nq-box"><h2>載入失敗</h2><p>請檢查網路後重新整理。</p></div>`, "dark"); return; }
  title();
}
init();

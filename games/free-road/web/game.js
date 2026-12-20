// 理財桌遊「自由之路」的畫面：流程與介面（一般網頁元素）＋ three.js 場景（一條長路、鏡頭跟著棋子、骰子、金幣）。
// 規則全部在 game-rules.js（純計算，Node 也能跑）；卡片與數值在 game/cards.json；進修題目用 learn/questions.json。
// 路每局由 game-rules.js 的 makeMap() 產生（存在 S.map）。沒有 WebGL 或「減少動態」時不載入 three，改用 .gm-cells 顯示接下來的幾格。進度存 localStorage sv.game。
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const SVQ = window.SV_Q || "", OPT = window.SV_OPT || { cache: "no-cache" };
const KEY = "sv.game";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 無痕模式：不存檔 */ } };
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────── 音效與配樂（素材都是 CC0，來源見 game/CREDITS.md）─────────
// 瀏覽器不准沒點過畫面就出聲：第一次點畫面才建立音訊、抓音效檔（每個 5～8KB，不進預快取）。
// 音樂用 <audio loop> 串流、真的要播才下載；音量走 GainNode，iOS 才調得動。音樂和音效分開開關（sv.game 的 music／sound）。
const soundOn = () => load().sound !== false, musicOn = () => load().music !== false;
const active = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
let AC = null, sfxLoading = false;
const SFX = {}, sfxAt = {};
function sfxLoad() {
  if (sfxLoading || !soundOn() || !active()) return;
  sfxLoading = true;
  try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  for (const n of ["dice", "chip", "card", "click"]) fetch(`game/sfx/${n}.m4a` + SVQ).then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).then((a) => (SFX[n] = a)).catch(() => {});
}
function tone(fn) { if (!soundOn() || !active()) return; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); fn(AC, AC.currentTime); } catch {} }
/** 播音檔；同一個 45ms 內只播一次，音高稍微變化才不會聽起來像機器。 */
function sfx(name, vol = 0.5) {
  if (!soundOn()) return;
  sfxLoad();
  const now = performance.now(); if (now - (sfxAt[name] || 0) < 45) return; sfxAt[name] = now;
  const b = SFX[name]; if (!b) return;
  tone((a, at) => { const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = vol; s.connect(g).connect(a.destination); s.start(at); });
}
/** 合成的短音：notes 是 [頻率, 幾秒後開始, 長度]。 */
function beep(notes, v = 0.12, type = "triangle") {
  tone((a, t) => { for (const [f, at, d] of notes) { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(v, t + at + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + at + d); o.connect(g).connect(a.destination); o.start(t + at); o.stop(t + at + d + 0.02); } });
}
const CUE = {
  step: () => beep([[1320, 0, 0.05]], 0.025, "sine"),                                   // 走一格入帳
  good: () => beep([[660, 0, 0.12], [990, 0.1, 0.18]]),                                  // 答對
  bad: () => beep([[220, 0, 0.28]], 0.1),                                                // 答錯、心情掉一顆
  stage: () => beep([[784, 0, 1.2], [1568, 0, 0.8]], 0.07, "sine"),                      // 進入新的人生階段：鐘聲
  win: () => beep([[523, 0, 0.2], [659, 0.12, 0.2], [784, 0.24, 0.2], [1047, 0.36, 0.5]]),  // 財務自由
  bust: () => tone((a, t) => { const o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(440, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.9); g.gain.setValueAtTime(0.12, t); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.05); }),  // 破產
};
const BGM_VOL = 0.22;
let MAC = null, bgmGain = null, bgmEl = null, bgmWant = "calm";
/** 開始畫面與結算放 calm，棋盤上放 cider。 */
function bgm(name = bgmWant) {
  bgmWant = name;
  if (!musicOn()) { bgmEl?.pause(); return; }
  if (!active()) return;
  try {
    MAC ||= new (window.AudioContext || window.webkitAudioContext)();
    if (!bgmGain) { bgmGain = MAC.createGain(); bgmGain.gain.value = 0; bgmGain.connect(MAC.destination); }
    if (!bgmEl || bgmEl.dataset.n !== name) {
      bgmEl?.pause();
      bgmEl = new Audio(`game/bgm/${name}.m4a` + SVQ);
      bgmEl.loop = true; bgmEl.preload = "none"; bgmEl.dataset.n = name;
      MAC.createMediaElementSource(bgmEl).connect(bgmGain);
      bgmGain.gain.setValueAtTime(0, MAC.currentTime);
    }
    if (document.hidden) return;
    MAC.resume?.();
    bgmEl.play().then(() => bgmGain.gain.setTargetAtTime(BGM_VOL, MAC.currentTime, 0.8)).catch(() => {});
  } catch {}
}
document.addEventListener("pointerdown", () => { sfxLoad(); if (musicOn() && (!bgmEl || bgmEl.paused)) bgm(); }, true);
document.addEventListener("visibilitychange", () => { if (document.hidden) bgmEl?.pause(); else if (bgmEl && musicOn()) bgm(); });
const gq = (k) => (typeof Q === "function" ? Q(k) : "");  // glossary.js 的「?」名詞說明

// 格子種類的顏色、名稱與圖示。這些顏色只用在桌遊，和估值／漲跌的顏色語意無關。
const TC = { start: "#E7EEE8", goal: "#E2C384", calm: "#7D8F86", opp: "#C9A35B", want: "#B58BB0", shock: "#E58A8C", market: "#8FB3C9", quiz: "#86C9A6", spot: "#E0A36C", slump: "#A9C4E8", fork: "#B4C2BA", repay: "#E58A8C", hold: "#C9A35B", world: "#D9CFA8" };  // 新種類加在最後面：分享網址用這裡的順序編號
const TAG = { start: "起點", goal: "終點", calm: "平安", opp: "機會", want: "誘惑", shock: "意外", market: "市場", quiz: "進修", spot: "地標", slump: "寒冬", fork: "岔路", repay: "卡債", hold: "持股", world: "大事件" };
const ICON = {};  // 圖示（game/icons.json，Fluent Emoji，MIT 授權）：種類 → 已載入的 <img>。不用系統表情符號，分享圖卡才不會印上 Apple 等廠商的圖案
const ic = (k) => { const m = ICON[k] || ICON.hold; return m ? `<img class="ic" src="${m.src}" alt="">` : ""; };

// C0 是 cards.json 原本的內容，C 是這個開局實際用的（史實開局會蓋上 history.json 的卡片）
let G, C0, HIST = null, C, QZ = [], S = null, view = null, kick = () => null, ready = null, busy = false, MODE = null;
const shown = { cash: 0, pas: 0, mood: 3 };  // 畫面上目前顯示的數字（用來算要播什麼特效）
const fmt = (n) => G.fmt(n), sign = (n) => (n >= 0 ? "+" : "−") + fmt(Math.abs(n));
const A = (id) => C.assets.find((x) => x.id === id);

/** 切換畫面。live：進行中（含回顧），手機上會收起頁首與分頁列，整個螢幕給遊戲。 */
function show(id, live = id === "gm-play") { bgm(id === "gm-play" ? "cider" : "calm"); if (id !== "gm-play") coachEnd(); document.body.classList.toggle("gm-live", live); for (const k of ["gm-intro", "gm-birth", "gm-play", "gm-result", "gm-death", "gm-ready"]) $(k).hidden = k !== id; }
const edition = (id) => { C = G.edition(C0, HIST, id); };
/** 史實開局顯示「1987 年」，其他開局顯示「28 歲」。i 是第幾格。 */
const when = (i) => (C.hist ? `${G.yearAt(C, i)} 年` : `${Math.floor(G.ageAt(C, i))} 歲`);
const tileOf = (l) => Math.round(((l.age - C.start.age) * 12) / C.rules.months);  // 決定發生在第幾格
const years = (n) => { const m = n * C.rules.months; return m % 12 ? (m < 12 ? "半年" : `${Math.floor(m / 12)} 年半`) : `${m / 12} 年`; };  // 走 n 格是多久
const ENDS = (id) => C.endings.find((e) => e.id === id);
function save() { const o = load(); o.s = S && !S.over ? S : null; store(o); }
const saved = () => { const s = load().s; return s && s.v === G.VERSION ? s : null; };  // 舊版規則的存檔直接不用

/** 紀錄：最佳成績與收集到的結局。規則版本不同時成績不能比，重新開始記；收集到的結局與第幾世保留。 */
function record() { const o = load(); return o.ver === G.VERSION ? o : { ...o, best: {}, ends: o.ends || [], ver: G.VERSION }; }
/** 結局圖鑑：看過的顯示名稱與說明，沒看過的只給提示。now：這一局剛拿到的。 */
function gallery(ends, now) {
  return `<ul class="gm-ends">${C.endings.map((e) => { const got = ends.includes(e.id);
    return `<li class="${e.over}${got ? " got" : ""}${e.id === now ? " now" : ""}"><b>${got ? esc(e.name) : "？？？"}</b>${esc(got ? e.learn : e.hint)}${got ? `<em>前世記憶：${esc(memOf(e.id).name)}</em>` : ""}${featN("end:" + e.id, "走到")}</li>`; }).join("")}</ul>`;
}
/** 前世紀錄：每一世結束時記一筆（o.past 只記上一世，o.hist 是全部），最新的在前面，最多留 100 筆。 */
function keep(o, x) { o.hist = [...(o.hist || []), { n: o.lives, t: Date.now(), mode: S.mode, birth: S.birth, ...x }].slice(-100); }
function pastLives() {
  const o = record(), list = o.hist || [], lost = (list[0]?.n || (o.lives || 0) + 1) - 1;  // lost：加入這個功能以前活過幾世，沒有細節
  const row = (x) => { const d = new Date(x.t), out = x.end === "escape", first = out || x.end === "first", e = !first && ENDS(x.end), b = C0.births.find((z) => z.id === x.birth);
    return `<li class="${out ? "win" : first ? "bust" : e.over}"><b>第 ${x.n} 世：${out ? "躲過金融海嘯" : first ? "破產" : esc(e.name)}</b><time>${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}</time>
      <span>${out ? `2006 年還清借款，${x.a} 歲時還有 ${fmt(x.w)} 元${x.nth ? `，全站第 ${fmt(x.nth)} 位` : ""}` : first ? `金融海嘯，${x.a} 歲破產，還欠 ${fmt(x.left)} 元` : `${esc(C0.modes.find((m) => m.id === x.mode)?.name || "")}${b ? `・${esc(b.name)}` : ""}<br>${{ win: `${x.a} 歲財務自由`, time: `${x.a} 歲退休，自由進度 ${x.pct}%`, bust: `${x.a} 歲破產` }[e.over]}`}</span></li>`; };
  sheet("前世紀錄", `${list.length ? `<ul class="past">${[...list].reverse().map(row).join("")}</ul>` : ""}
    ${lost ? `<p>${lost > 1 ? `第 1～${lost} 世` : "第 1 世"}是在有這個紀錄之前活過的，沒有留下細節。</p>` : list.length ? "" : "<p>還沒有活完任何一世。</p>"}
    ${HIST?.first && G.unlocked(o) && !saved() ? `<button type="button" class="gm-again1" id="gm-first2">重看第一世</button>` : ""}
    <div class="gm-wipe" id="gm-wipe"><button type="button" data-w="ask">刪除所有紀錄</button></div>`);
  if ($("gm-first2")) $("gm-first2").onclick = () => { $("gm-help").close(); start(null, null, true); };
  $("gm-wipe").onclick = (e) => { const w = e.target.closest("[data-w]")?.dataset.w, ask = `<button type="button" data-w="ask">刪除所有紀錄</button>`;
    if (w === "ask") { $("gm-wipe").innerHTML = `<p role="alert"><b>確定要刪除嗎？</b>前世紀錄、最佳紀錄、結局圖鑑、理財挑戰、前世記憶${o.pals?.length ? "、朋友的選擇" : ""}${saved() ? "，還有玩到一半的這一世，" : ""}都會消失，無法復原。之後會從第一世重新開始。已經送出的匿名統計與排行榜上的名字不會刪除，但之後就認不出榜上哪一筆是你。</p><div><button type="button" data-w="no">取消</button><button type="button" data-w="yes">確定刪除</button></div>`;
      $("gm-wipe").querySelector("[data-w=no]").focus({ preventScroll: true }); $("gm-wipe").scrollIntoView({ block: "end" }); }
    else if (w === "no") { $("gm-wipe").innerHTML = ask; $("gm-wipe").firstChild.focus(); }
    else if (w === "yes") { localStorage.removeItem(KEY); S = null; $("gm-help").close(); intro(); scrollTo(0, 0); } };
}
/* ── 理財挑戰：第一次財務自由之後開放。每局結束都會自動檢查全部挑戰，也可以先指定一個，中途失敗時當場提醒 ── */
/** 指定的挑戰在這個開局能不能做；不能就回傳 undefined。 */
const aimOf = (id, level) => C0.challenges.find((c) => c.id === id && (!c.mode || c.mode === level));
const modeName = (id) => C0.modes.find((m) => m.id === id)?.name || "";
function takeAim(id, level) {  // 指定挑戰，直接翻身世卡
  MODE = level || C0.challenges.find((c) => c.id === id)?.mode || MODE; store({ ...load(), aim: id, mode: MODE }); rebirth();
}
function challengeSheet() {
  const o = record(), done = o.done || {};
  sheet("理財挑戰", `<p>換一種方法再贏一次。每局結束會自動檢查全部挑戰，不用先選；先選一個的話，中途失敗時會提醒你。</p>
    <ul class="gm-chs">${C0.challenges.map((c) => { const d = done[c.id], ok = !c.mode || C0.modes.some((m) => m.id === c.mode);
      return `<li class="${d ? "got" : ""}"><b>${esc(c.name)}</b><small>${c.mode ? esc(modeName(c.mode) || "史實開局") : "任何開局"}</small>${featN("ch:" + c.id, "完成")}<p>${esc(c.rule)}。${!d && c.tip ? esc(c.tip) : ""}</p>
        ${d ? `<p class="ok">✓ 第 ${d.n} 世完成，當時 ${d.a} 歲。${esc(c.learn)}</p>` : ok ? `<button type="button" data-aim="${c.id}">${saved() ? "放棄目前這一世，" : "這一世"}挑戰這個</button>` : ""}</li>`; }).join("")}</ul>`);
  $("gm-help-b").querySelector(".gm-chs").onclick = (e) => { const b = e.target.closest("[data-aim]"); if (b) { $("gm-help").close(); takeAim(b.dataset.aim); } };
}
/** 指定的挑戰剛剛失敗：回傳提醒文字（只提醒一次）。 */
function lost() {
  if (!S.aim || S.aimOut || S.over || !G.challenges(S, C).find((x) => x.id === S.aim)?.dead) return "";
  S.aimOut = true; return `挑戰「${aimOf(S.aim, S.mode).name}」到這裡失敗了。這一世可以照常玩完。`;
}
/** 收支表裡的一行：指定的挑戰現在做得如何。 */
function aimRow() {
  const c = aimOf(S.aim, S.mode), v = G.versus(S), now = { basket: `手上有 ${G.held(S).length} 種`, beat: v ? `你 ${fmt(v.mine)}，全買指數 ${fmt(v.index)}` : "還沒有投資" }[S.aim];
  return `<h3>這一世的挑戰</h3><dl><dt>${esc(c.name)}<small>${esc(c.rule)}${now ? `。${now}` : ""}</small></dt><dd>${S.aimOut ? "失敗" : "進行中"}</dd></dl>`;
}
/* ── 和朋友比選擇：朋友的代碼從網址 ?f= 來，存在 o.pals（最新的在前，最多 5 位）。o.palNew：剛點了連結，還沒比過 ── */
const realC = () => G.edition(C0, HIST, "real");
const pals = () => (HIST ? (load().pals || []).map((c) => G.readRun(c, realC())).filter(Boolean) : []);
const callIt = (p) => p.name || "朋友";
const palNow = () => (load().palNew ? pals()[0] : null);
const fate = (p) => ({ win: `${p.a} 歲自由`, time: `${p.a} 歲退休`, bust: `${p.a} 歲破產` })[p.over];
/** 某個關頭的選擇；還沒走到就說那時候怎麼了。 */
const chose = (code, over) => G.PICKS[code] || { win: "已經自由了", time: "已經退休了", bust: "已經破產了" }[over];
function meetPal(code) {  // 點了朋友的連結：記下來，並選好史實開局
  const p = HIST && G.readRun(code, realC()); if (!p) return;
  const o = load(), rest = (o.pals || []).filter((c) => { const q = G.readRun(c, realC()); return q && c !== code && !(p.name && q.name === p.name); });
  store({ ...o, pals: [code, ...rest].slice(0, 5), palNew: true, mode: "real" });
}
/** 選完才說朋友在同一個關頭選了什麼。 */
function palsAt(e) {
  const list = S.hs && e?.after ? pals().slice(0, 3) : [];
  return list.length ? `<p class="pal">${list.map((p) => `<b>${esc(callIt(p))}</b>${p.pick[e.id] ? `${"pwku".includes(p.pick[e.id]) ? "在這時候" : "在這裡選了"}「${esc(G.PICKS[p.pick[e.id]])}」` : `在這時候${chose(null, p.over)}`}`).join("<br>")}</p>` : "";
}
/** 結算：每個歷史關頭你和朋友怎麼選、真實的後來怎麼了。 */
function history9() {
  if (!S.hs || !Object.keys(S.hs).length) return "";
  const list = pals().slice(0, 3), ev = G.moments(C);
  const same = list.map((p) => { const both = ev.filter((e) => S.hs[e.id] && p.pick[e.id]); return both.length ? `和${esc(callIt(p))}（${fate(p)}）都遇到的 ${both.length} 個關頭，有 ${both.filter((e) => S.hs[e.id] === p.pick[e.id]).length} 個選得一樣。` : `${esc(callIt(p))}（${fate(p)}）和你沒有遇到同一個關頭。`; });
  return `<h3 class="sec">歷史關頭，${list.length ? "你們各自怎麼選" : "你怎麼選"}</h3>${same.map((t) => `<p class="gm-lede">${t}</p>`).join("")}
    <ul class="rv-mo">${ev.map((e) => `<li><b>${esc(e.when)}　${esc(e.name)}</b><dl>${[["你", chose(S.hs[e.id], S.over), !S.hs[e.id]], ...list.map((p) => [callIt(p), chose(p.pick[e.id], p.over), !p.pick[e.id]])].map(([k, v, off]) => `<div${off ? ' class="off"' : ""}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${S.hs[e.id] && crowd(e, S.hs[e.id]) ? `<small class="crowd">${crowd(e, S.hs[e.id])}</small>` : ""}<small>${esc(G.aftermath(C, e))}</small></li>`).join("")}</ul>
    <p class="rv-mo-n">漲跌用真實的季收盤計算，不含股利。過去的表現不代表未來。</p>
    <div class="gm-act"><button type="button" class="alt" id="gm-topal">${list.length ? "把我的選擇傳回去" : "傳給朋友比比看"}</button></div>`;
}
const memOf = (id) => C.memories.find((m) => m.id === id);

/* ── 選擇比例與排行榜（worker/，Cloudflare 免費方案）：連不上或額度用完就不顯示，遊戲照常玩 ── */
const API = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? "http://127.0.0.1:8797" : "https://free-road.vagrantpi.workers.dev";
let TK = null;  // 這一世的種子票：{ mode, p: Promise }，翻身世卡時準備好
/** 用 text/plain 送 JSON，瀏覽器不會先送預檢請求；3 秒沒回應就當作沒有。429 是伺服器說「額滿／太頻繁」（{ error }）；Cloudflare 自己的錯誤頁不是 JSON，一樣當作沒有。 */
const api = (path, body) => fetch(API + path, { method: body ? "POST" : "GET", ...(body ? { body: JSON.stringify(body), headers: { "Content-Type": "text/plain" } } : {}), signal: AbortSignal.timeout?.(3000) })
  .then((r) => (r.ok || r.status === 429 ? r.json() : null)).catch(() => null);
/** 票池（sv.game 的 tk）：伺服器一次給三個開局各一張票，每局結算時再補一張同開局的，所以連續玩的人不用另外拿票。
 *  史實開局的選擇比例快照存在 crowd，一天內有效；沒有快照時才去拿（順便換一批票）。 */
const TK_AGE = 29 * 864e5, CROWD_AGE = 864e5;
/* ── 成就：sv.feat（不在 sv.game 裡，「刪除所有紀錄」不會清掉）＝{ roll 擲過第一世的幸運票, got 已經算進全站人數的成就代號 } ──
 *  每個瀏覽器每種成就只送一次；全站人數 FEAT＝{ 代號: 人數 }（GET /v1/feat，一小時內用快照） */
const FKEY = "sv.feat", FEAT_AGE = 36e5;
const featMine = () => { try { const f = JSON.parse(localStorage.getItem(FKEY) || "{}"); return { roll: !!f.roll, got: Array.isArray(f.got) ? f.got : [] }; } catch { return { roll: false, got: [] }; } };
const featSave = (f) => { try { localStorage.setItem(FKEY, JSON.stringify(f)); } catch { /* 無痕模式 */ } };
let FEAT = null;
function featLoad() {
  const o = load(), now = Date.now();
  if (o.featN && now - o.featN.t < FEAT_AGE) { FEAT = o.featN.d; return Promise.resolve(FEAT); }
  return api("/v1/feat").then((d) => { if (d && !d.error) { if (FEAT) for (const k in FEAT) d[k] = Math.max(d[k] || 0, FEAT[k]); FEAT = d; store({ ...load(), featN: { t: Date.now(), d } }); } return FEAT; });
}
/** 「全站 N 人」；還沒拿到人數就不顯示。 */
const featN = (k, verb = "") => (FEAT ? `<small class="feat-n">全站 ${fmt(FEAT[k] || 0)} 人${verb}</small>` : "");
/** 送結算時附上「這個瀏覽器第一次拿到」的成就；伺服器確認後回傳 { 代號: 你是第幾位 }，才記進 sv.feat。 */
const featNew = (s) => { const got = featMine().got; return G.feats(s, C).filter((k) => !got.includes(k)); };
function featDone(nth) {
  if (!nth) return;
  const f = featMine(); f.got = [...new Set([...f.got, ...Object.keys(nth)])]; featSave(f);
  if (FEAT) { FEAT = { ...FEAT }; for (const [k, n] of Object.entries(nth)) FEAT[k] = Math.max(FEAT[k] || 0, n); store({ ...load(), featN: { t: Date.now(), d: FEAT } }); }
}
function keepTicket(mode, tk, picks) {
  const o = load(), now = Date.now();
  if (tk) o.tk = { ...o.tk, [mode]: { seed: tk.seed, tok: tk.tok, t: now } };
  if (picks) o.crowd = { t: now, d: picks };
  store(o);
}
function ticketFor(mode) {
  const o = load(), t = o.tk?.[mode], now = Date.now(), crowd = o.crowd && now - o.crowd.t < CROWD_AGE ? o.crowd.d : null;
  if (t && now - t.t < TK_AGE && (mode !== "real" || crowd)) return Promise.resolve({ ...t, picks: crowd });
  return api("/v1/start").then((d) => {
    if (!d?.tk) return null;
    const o = load(), now = Date.now(); o.tk = Object.fromEntries(Object.entries(d.tk).map(([m, x]) => [m, { ...x, t: now }])); o.crowd = { t: now, d: d.picks }; store(o);
    return { ...o.tk[mode], picks: d.picks };
  });
}
/** 其他玩家在這個關頭的選擇比例（開局時拿到的快照）；mine 是自己的選擇，會標粗體。 */
function crowd(e, mine) {
  const all = S?.rec?.crowd; if (!all || !e?.after) return "";
  const x = all[e.id]; if (!x) return "其他玩家：走到這裡的人還不多。";
  const n = Object.values(x).reduce((a, b) => a + b, 0);
  return "其他玩家：" + Object.entries(x).sort((a, b) => b[1] - a[1]).map(([c, k]) => `${c === mine ? "<b>" : ""}${esc(G.PICKS[c])} ${Math.round((100 * k) / n)}%${c === mine ? "</b>" : ""}`).join("、");
}
/** 排行榜的錢：萬／億。未滿 1 萬照寫；1,000 萬以下留一位小數；1 億以上留兩位。 */
function wan(n) {
  const a = Math.abs(n), neg = n < 0 ? "−" : "", t = (v, d) => v.toLocaleString("en-US", { maximumFractionDigits: d });
  return neg + (a < 1e4 ? t(Math.round(a), 0) : a < 1e7 ? `${t(Math.round(a / 1e3) / 10, 1)} 萬` : Math.round(a / 1e4) < 1e4 ? `${t(Math.round(a / 1e4), 0)} 萬` : `${t(Math.round(a / 1e6) / 100, 2)} 億`);
}
const halfAge = (a) => `${Math.floor(a)} 歲${a % 1 ? "半" : ""}`;
/** 這個瀏覽器上榜過的局（每個開局最多記 5 筆 { id, a 年齡, w 淨資產, sig 那一局的票簽章 }；舊版只存編號、沒有 sig），用來在榜上標出自己。
 *  sig 是「這一筆是我的」的證明：再上榜時一起送，伺服器只留最好的一筆。換瀏覽器或刪除紀錄就認不出來。 */
const myRuns = (mode) => (load().lb?.[mode] || []).map((x) => (typeof x === "number" ? { id: x } : x));
const myIds = (mode) => myRuns(mode).map((x) => x.id);
function keepId(mode, run) { const o = load(), lb = o.lb || {}; lb[mode] = [run, ...myRuns(mode).filter((x) => x.id !== run.id)].slice(0, 5); store({ ...o, lb }); }
/** 每個開局只送自己最好的那一筆去問名次（年齡小、淨資產多的優先）。 */
const myBest = () => C0.modes.filter((m) => m.id !== "first").map((m) => myRuns(m.id).sort((a, b) => (a.a ?? 999) - (b.a ?? 999) || (b.w ?? 0) - (a.w ?? 0))[0]?.id).filter(Boolean);
const lbRow = (x, rank, me) => { const m = x.mem && C0.memories.find((y) => y.id === x.mem);
  return `<li${me ? ' class="me"' : ""}><i>${rank}</i><div class="lb-n"><b><span title="${esc(x.name)}">${esc(x.name)}</span>${me ? "<em>你</em>" : ""}</b>${m ? `<small>記憶：${esc(m.name)}</small>` : ""}</div><span>${halfAge(x.age)}<small>淨資產 ${wan(x.worth ?? 0)}</small></span></li>`; };
/** 前 10 名；自己不在裡面時，最下方另外列出自己最好的那一筆。 */
function topList(d, mode) {
  if (!d?.top?.length) return "<p>還沒有人上榜。</p>";
  const ids = myIds(mode);
  return `<ol class="lb">${d.top.map((x, i) => lbRow(x, i + 1, ids.includes(x.id))).join("")}</ol>${d.me ? `<ol class="lb lb-me">${lbRow(d.me, d.me.rank, true)}</ol>` : ""}${d.total > 10 ? `<p class="lb-rule">共 ${fmt(d.total)} 局上榜</p>` : ""}`;
}
const LB_RULE = "<p class=\"lb-rule\">先比幾歲財務自由（以半年計），越年輕越前面；同一個半年，比自由那一刻的淨資產（現金＋資產市值－卡債與借款）；再相同就比誰先完成。只列出按了「上排行榜」的局，同一個瀏覽器每個開局只留最好的一筆。10 名以外的名次是估算的：淨資產差不到 1% 的算同一名。名字下方是那一世帶的前世記憶。</p>";
/** 三個開局的排行榜一次拿，頁面上記 60 秒（伺服器也讓瀏覽器快取 60 秒）；上榜時伺服器回傳的榜也存進來。 */
let LB = null;
const lbAll = async () => {
  if (LB && Date.now() - LB.t < 6e4) return LB.d;
  const d = await api("/v1/board" + (myBest().length ? "?me=" + myBest().join(",") : ""));
  if (d && !d.error) LB = { t: Date.now(), d };
  return d && !d.error ? d : null;
};
async function boards() {
  const ms = C0.modes.filter((m) => m.id !== "first"), cur = ms.some((m) => m.id === MODE) ? MODE : ms[0].id;
  let all = LB && Date.now() - LB.t < 6e4 ? LB.d : null;
  sheet("排行榜", `${LB_RULE}<div class="seg lb-tabs" role="tablist" aria-label="開局">${ms.map((m) => `<button type="button" role="tab" id="lbt-${m.id}" data-m="${m.id}" aria-controls="lb-p" aria-selected="false" tabindex="-1">${esc(m.name.split("：")[0])}</button>`).join("")}</div><div id="lb-p" role="tabpanel"></div>`);
  const pick = async (id, focus) => {
    for (const b of $("gm-help-b").querySelectorAll("[role=tab]")) { const on = b.dataset.m === id; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; b.classList.toggle("on", on); if (on && focus) b.focus(); }
    $("lb-p").setAttribute("aria-labelledby", "lbt-" + id);
    if (!all) { $("lb-p").innerHTML = "<p>載入中…</p>"; all = await lbAll(); }
    if ($("lb-p") && $("lbt-" + id)?.getAttribute("aria-selected") === "true") $("lb-p").innerHTML = all ? topList(all[id], id) : "<p>現在連不上排行榜，請稍後再試。</p>";
  };
  const tabs = $("gm-help-b").querySelector(".lb-tabs");
  tabs.onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) pick(b.dataset.m); };
  tabs.onkeydown = (e) => { const i = ms.findIndex((m) => m.id === document.activeElement?.dataset.m), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i < 0 || !d) return; e.preventDefault(); pick(ms[(i + d + ms.length) % ms.length].id, true); };
  pick(cur);
}
/** 結算：把這一局的種子與操作送去伺服器重玩（順便拿下一張票與最新的選擇比例）；財務自由的局顯示上榜後的名次，可以留名上榜。 */
async function submitRun() {
  const me = S, play = { tok: me.rec.tok, life: me.rec.life, acts: me.rec.acts }, r = await api("/v1/run", { ...play, feat: featNew(me) }), el = $("rv-rank");
  if (!r || r.error) return;
  keepTicket(r.mode, r.tk, r.picks); featDone(r.feat);
  if (S === me && r.feat) $("rv-stamp")?.insertAdjacentHTML("beforeend", Object.entries(r.feat).map(([k, n]) => { const [t, id] = k.split(":"), x = t === "end" ? ENDS(id) : C.challenges.find((c) => c.id === id);
    return x ? `<p class="rv-nth">你是全站第 ${fmt(n)} 位${t === "end" ? "走到" : "完成"}「${esc(x.name)}」的人</p>` : ""; }).join(""));
  if (S !== me || !el || !r.board) return;  // 破產或沒自由的局不排名
  el.hidden = false;
  const mn = esc(modeName(r.mode).split("：")[0]), age = G.ageAt(C, me.steps), worth = Math.round(G.netWorth(me)), sig = me.rec.tok.split(".")[3];
  // 這個瀏覽器在這個開局榜上最好的那一筆（有 sig 才認得）：一人只留一筆，沒有比它好就不用再上榜
  const had = myRuns(r.mode).filter((x) => x.sig && x.a != null).sort((x, y) => x.a - y.a || y.w - x.w)[0], better = !had || age < had.a || (age === had.a && worth > had.w);
  const f = r.first && G.ageAt(C, r.first.steps), gap = r.rank > 1 && f != null ? `第 1 名是 ${halfAge(f)}${me.steps > r.first.steps ? `，差 ${years(me.steps - r.first.steps)}` : `，淨資產差 ${wan(r.first.worth - worth)}`}。` : "";
  el.innerHTML = better ? `<p>上${mn}排行榜會是第 <b>${fmt(r.rank)}</b> 名（目前 ${fmt(r.total)} 局上榜）。${gap}</p><label class="gs-who">名字（選填，會公開在排行榜上）<input id="rv-name" type="text" maxlength="8" autocomplete="nickname" placeholder="匿名" value="${esc(load().name || "")}"></label><div class="gm-act"><button type="button" id="rv-up">${had ? "更新排行榜紀錄" : "上排行榜"}</button></div><p class="gs-msg" id="rv-msg" role="status"></p>${had ? `<p class="lb-rule">每個開局只留你最好的一筆，會取代榜上 ${halfAge(had.a)} 的那一筆。</p>` : ""}`
    : `<p>你在${mn}排行榜上的紀錄是 ${halfAge(had.a)}（淨資產 ${wan(had.w)}），這一局沒有超過，榜上維持原本那一筆。${gap}</p>`;
  if (!better) return;
  $("rv-up").onclick = async () => {
    const n = G.cleanName($("rv-name").value); $("rv-name").value = n; store({ ...load(), name: n || undefined }); $("rv-up").disabled = true;
    const b = await api("/v1/board", { ...play, name: n, own: myRuns(r.mode).map((x) => x.sig).filter(Boolean) });  // 回傳的榜裡「你」就是剛上榜這一筆
    if (b?.id) {
      const d = b.boards[r.mode], x = d.top.find((y) => y.id === b.id) || d.me;
      keepId(r.mode, { id: b.id, a: x?.age ?? age, w: x?.worth ?? worth, sig }); LB = { t: Date.now(), d: b.boards };
      el.innerHTML = `<p>上榜了，名字是「${esc(n || "匿名")}」，第 <b>${fmt(b.rank)}</b> 名。${mn}排行榜：</p>${topList(d, r.mode)}${LB_RULE}`;
    } else {
      $("rv-msg").textContent = b?.error === "full" ? "今天的排行榜名額已滿，台灣時間早上 8 點後再按一次。" : b?.error === "slow" ? "送出太頻繁了，請過幾分鐘再按一次。" : b?.error === "board" ? "這一局已經上榜了。" : b?.error === "worse" ? "你在榜上已經有更好的紀錄，榜上維持原本那一筆。" : "現在連不上排行榜，請稍後再按一次。";
      $("rv-up").disabled = ["board", "worse"].includes(b?.error);
    }
  };
}

/* ── 開始畫面 ──────────────────────────────────────────────── */
function intro() {
  closeCard(); view?.idle(false); view?.rest();
  const o = record();
  $("gm-resume").hidden = !saved();
  $("gm-ends").textContent = `結局圖鑑 ${o.ends.length}／${C.endings.length}`;
  const F = HIST?.first, newbie = !!F && !o.lives;  // 還沒活過任何一世：先玩注定破產的第一世，輸了才選開局
  featLoad();
  $("gm-past").textContent = o.past ? (o.past.end === "escape" ? F?.escape.past || C.firstLife : o.past.end === "first" ? F?.past || C.firstLife : ENDS(o.past.end).past.replace("{a}", o.past.a)) : newbie ? F.poster : C.firstLife;  // 上一世的結局就是這一世的開場白
  const pal = palNow(); $("gm-pal").hidden = !pal;
  if (pal) $("gm-pal").innerHTML = `<b>${esc(callIt(pal))}</b>在史實開局 ${{ win: `${pal.a} 歲財務自由`, time: `${pal.a} 歲退休`, bust: `${pal.a} 歲破產` }[pal.over]}。${newbie ? "先活過第一世，再" : "換你試試，"}看看你們在同樣的關頭會怎麼選。`;
  $("gm-life").textContent = newbie ? "第 1 世" : o.lives ? `第 ${o.lives + 1} 世` : "";
  pickMode(o.mode);
  $("gm-mode").hidden = newbie; $("gm-start").textContent = newbie ? "開始第一世" : "重生"; $("gm-start").onclick = newbie ? () => start(null, null, true) : rebirth;
  $("gm-ends").hidden = newbie; $("gm-first").hidden = !F || (!newbie && !!saved()); $("gm-first").textContent = newbie ? "跳過，直接重生" : "重看第一世";
  const open = !newbie && G.unlocked(o); $("gm-ch").hidden = !open; if (open) { $("gm-first").hidden = true; $("gm-ch").textContent = `理財挑戰 ${Object.keys(o.done || {}).length}／${C.challenges.length}`; }  // 一列放不下四個，開放挑戰後「重看第一世」改放在前世紀錄裡
  $("gm-first").onclick = newbie ? () => handOff(rebirth) : () => start(null, null, true);
  show("gm-intro");
}
/** 選難度：記住上次選的，最佳紀錄各記各的。 */
function pickMode(id) {
  const o = record(), m = C.modes.find((x) => x.id === id) || C.modes[0], b = o.best[m.id] || {};
  MODE = m.id; edition(MODE); if (o.mode !== MODE) store({ ...o, mode: MODE });
  if (LOOK() === THEMES.book) { const src = `poster/free-road${MODE === "real" ? "-1985" : ""}.webp`, p = document.querySelector(".gm-poster"), im = p.querySelector("img");  // 史實開局換 1985 的海報
    if (!im.src.endsWith(src)) { im.src = src; p.querySelector("source").srcset = src; p.classList.toggle("y1985", MODE === "real"); } }
  $("gm-mode").innerHTML = C.modes.map((x) => `<button type="button" data-m="${x.id}" aria-pressed="${x === m}">${esc(x.name)}<small>${esc(x.desc)}</small></button>`).join("");
  const c = aimOf(o.aim, MODE);
  $("gm-best").innerHTML = esc(c ? `這一世的挑戰：${c.name}（${c.rule}）` : b.age ? `${m.name}最佳紀錄：${b.age} 歲財務自由` : b.pct ? `${m.name}最佳紀錄：被動收入達到支出的 ${b.pct}%` : "") + ` <button type="button" class="gm-lb" id="gm-lb">排行榜</button>`;
}
/** 重生：翻開三張身世卡（身世＋一個前世記憶），選一張就開始。 */
/** game/births.webp 裡頭像的順序（用 3D 棋子的造型拍的，每格 192px）。新增身世時要重拍這張圖，沒有的就不顯示頭像。 */
const AVATAR = ["office", "home", "nurse", "shop", "student", "family", "laidoff", "broke", "factory", "trader", "teacher", "grocer", "first"];
function rebirth() {
  edition(MODE);
  const o = record(), aim = aimOf(o.aim, MODE), lives = G.deal(C, MODE, o.ends, undefined, aim?.birth || (C.hist && palNow()?.birth)), pal = C.hist && palNow(), yr = C.hist ? `${C.hist.start} 年，` : "";
  kick();  // 選卡的時候先載入 3D
  TK = { mode: MODE, p: ticketFor(MODE) };  // 票池有就直接用，沒有就趁選卡的這幾秒去拿
  $("gm-birth-t").textContent = o.lives ? `第 ${o.lives + 1} 世，${yr}你醒來成為…` : `${yr}你醒來，發現自己是…`;
  $("gm-birth-ch").textContent = aim ? `這一世的挑戰「${aim.name}」：${aim.rule}。` : "";
  $("gm-lives").innerHTML = lives.map((l, i) => {
    const b = C.births.find((x) => x.id === l.birth), m = l.mem && memOf(l.mem), s = G.newGame(C, 1, MODE, l), st = (k, v, bad) => `<span${bad ? ' class="bad"' : ""}>${k} <b>${v}</b></span>`;
    const bad = [s.card && `卡債 ${fmt(s.card)}`, ...s.loans.map((x) => `${x.name}每月 ${fmt(x.pay)}`), s.out && `先失業 ${s.out * C.rules.months} 個月`, s.mood < 3 && `心情少 ${3 - s.mood} 顆`].filter(Boolean), av = AVATAR.indexOf(b.id);
    return `<button type="button" data-l="${i}" style="--i:${i}">${av < 0 ? "" : `<i class="av" style="--av:${av}" aria-hidden="true"></i>`}<b>${esc(b.name)}</b><p>${esc(b.story)}</p>
      <div class="st">${st("現金", fmt(s.cash), s.cash < 20000)}${st("月薪", fmt(s.salary))}${st("月支出", fmt(s.base))}</div>
      ${bad.length ? `<div class="bad-tags">${bad.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      ${pal?.birth === b.id ? `<p class="mem">${esc(callIt(pal))}也是這個身世</p>` : ""}${m ? `<p class="mem" title="${esc(m.name)}">前世記憶：${esc(m.desc)}</p>` : ""}</button>`; }).join("");
  $("gm-lives").onclick = (e) => { const b = e.target.closest("[data-l]"); if (b) start(null, lives[b.dataset.l]); };
  show("gm-birth", true); scrollTo(0, 0); $("gm-birth-t").focus({ preventScroll: true });
}
async function start(old, life, first) {
  const wake = [...$("gm-lives").children, $("gm-resume"), $("gm-start"), $("gm-first")]; for (const b of wake) b.disabled = true;
  await kick();
  for (const b of wake) b.disabled = false;
  if ($("gm-stage").parentNode !== $("gm-play")) $("gm-play").insertBefore($("gm-stage"), $("gm-own"));  // 結算時被搬走的 3D 畫面
  if (old) edition(old.mode); else if (first) edition("first");
  const tk = !old && !first && TK?.mode === MODE ? await Promise.race([TK.p, wait(1500).then(() => null)]) : null; TK = null;  // 1.5 秒內沒拿到就用本機的種子，這一局不參加排行榜
  if (tk?.tok) { const o = load(); if (o.tk?.[MODE]?.tok === tk.tok) { delete o.tk[MODE]; store(o); } }  // 用掉的票移出票池
  // 第一世的幸運票（約千分之一，伺服器決定）：每個瀏覽器只有第一次玩第一世時擲一次，先記下來，重整、重看、刪除紀錄都不會重擲
  const f1 = first && !old && !record().lives && !featMine().roll ? (featSave({ ...featMine(), roll: true }), await Promise.race([ticketFor("first"), wait(1500).then(() => null)])) : null;
  if (f1?.tok) { const o = load(); delete o.tk?.first; store(o); }
  S = old || (first ? G.firstLife(C, !!f1?.lucky) : G.newGame(C, tk?.seed, MODE, life)); last = making = null;
  if (tk?.tok) S.rec = { tok: tk.tok, life: { birth: life?.birth ?? null, mem: life?.mem ?? null }, acts: [], crowd: tk.picks || null };
  if (f1?.lucky) S.rec = { tok: f1.tok, acts: [] };  // 躲過的話要送伺服器重玩，才算進全站人數
  if (!old && !first) { const o = load(); if (aimOf(o.aim, MODE)) S.aim = o.aim; delete o.aim; store(o); S.aimOut = !!S.aim && G.challenges(S, C).find((x) => x.id === S.aim).dead; }  // 指定的挑戰只管這一世
  busy = true; $("gm-roll").disabled = true;
  document.body.classList.remove("gm-bust");
  show("gm-play"); scrollTo(0, 0);
  $("gm-st").hidden = true; $("gm-meter").setAttribute("aria-expanded", "false");
  shown.cash = S.cash; shown.pas = G.passive(S); shown.mood = S.mood;
  view.build(S.map); view.dress(S.first ? "first" : S.birth); cells(); hud(true); view.resize(); view.place(S.pos);
  $("gm-die").textContent = ""; $("gm-msg").innerHTML = S.first ? `${esc(C.hist.first.open)}<br>按「擲骰子」往前走，一格是${years(1)}。` : old ? "接著上次的進度。" : `按「擲骰子」開始。每走一格過${years(1)}，領一次結餘。<br>這一局：${esc(places().join(" → "))}` + (S.aim ? `<br>這一世的挑戰「${esc(aimOf(S.aim, S.mode).name)}」：${S.aimOut ? "選了別的身世，這一世不算。" : esc(aimOf(S.aim, S.mode).rule) + "。"}` : "");
  if (!old) await opening();
  next();
}
/** 這一局四個階段的地名。 */
const places = () => C.stages.map((g, i) => g.scenes[S.map.sc[i]].name);
/** 開場：棋盤組裝起來＋「25 歲，出發」字樣。點一下可跳過；「減少動態」時不播。 */
async function opening() {
  if (CALM) return;
  const t = $("gm-title"), play = $("gm-play");
  t.innerHTML = S.first ? `<span>第一世<small>${esc(C.hist.first.title)}</small></span>` : `<span>${C.hist ? `${C.hist.start} 年，` : ""}${C.start.age} 歲${C.hist ? "" : "，醒來"}<small>${esc(places().join(" → "))}</small></span>`;
  play.classList.add("enter");
  const skip = () => view.skip();
  play.addEventListener("pointerdown", skip, { once: true });
  await view.intro();
  await banner(1500);
  play.removeEventListener("pointerdown", skip);
  play.classList.remove("enter");
}

/** 棋盤中央浮出一行大字（開場、進入新的人生階段）。 */
async function banner(ms) { const t = $("gm-title"); t.classList.add("on"); await wait(ms); t.classList.remove("on"); }

/* ── 狀態列、特效與收支表 ───────────────────────────────────── */
function hud(quiet) {
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.max(0, Math.floor((100 * pas) / exp)), n = G.net(S, C);
  $("gm-age").textContent = Math.floor(G.age(S, C));
  const stg = G.stage(S, C);
  $("gm-stg").textContent = C.hist ? when(S.steps) : C.stages[stg].name;
  $("gm-road").querySelectorAll("span").forEach((el, i) => el.classList.toggle("on", i <= stg));
  $("gm-dot").style.left = (100 * S.steps) / C.rules.len + "%";
  $("gm-pas").textContent = pas < 0 ? sign(pas) : fmt(pas); $("gm-exp").textContent = fmt(exp);
  $("gm-pct").textContent = `${pct}%`; $("gm-stt").textContent = $("gm-st").hidden ? "看收支表" : "收起";
  $("gm-sal").textContent = S.out ? `${fmt(G.wage(S, C))}（失業）` : fmt(S.salary); $("gm-sal").className = S.out ? "bad" : "";
  $("gm-fill").style.width = Math.min(100, pct) + "%";
  $("gm-net").textContent = sign(n); $("gm-net").className = n < 0 ? "bad" : "";
  $("gm-hold").hidden = !G.held(S).length;
  own();
  // 帳本列：最近的紀錄，新的在上面，右邊是那個決定讓自由進度變了多少（CSS 只在存摺主題顯示）
  $("gm-ledger").innerHTML = S.log.slice(-3).reverse().map((l) => `<li><time>${Math.floor(l.age)} 歲</time><span>${esc(l.text)}</span>${Math.abs(l.d || 0) >= 0.005 ? `<b class="${l.d > 0 ? "ok" : "bad"}">${l.d > 0 ? "+" : "−"}${Math.round(Math.abs(l.d) * 100)}%</b>` : "<b></b>"}</li>`).join("");
  const md = $("gm-mood");  // 心情：實心是有的、空心是沒有的；剩 1 顆變紅
  md.innerHTML = "♥".repeat(S.mood) + `<i>${"♥".repeat(5 - S.mood)}</i>`; md.setAttribute("aria-label", `心情 ${S.mood} 顆，滿分 5 顆`);
  md.classList.toggle("low", S.mood <= 1);
  if (S.mood < shown.mood && !quiet) CUE.bad();
  if (S.mood !== shown.mood && !quiet && !CALM) { md.classList.remove("pop"); void md.offsetWidth; md.classList.add("pop"); }
  shown.mood = S.mood;
  const dc = S.cash - shown.cash, dp = Math.round(pas - shown.pas);
  if (quiet || CALM) $("gm-cash").textContent = fmt(S.cash);
  else {
    if (Math.abs(dc) >= 1) { count($("gm-cash"), shown.cash, S.cash); fly($("gm-cash"), sign(dc), dc > 0, true); dc > 0 ? (view.gain(), sfx("chip")) : view.loss(); navigator.vibrate?.(dc > 0 ? 12 : [25, 40, 25]); }
    if (Math.abs(dp) >= 1) { fly($("gm-pct"), `${sign(dp)}／月`, dp > 0); const m = $("gm-meter"); m.classList.remove("pulse"); void m.offsetWidth; m.classList.add("pulse"); }
  }
  shown.cash = S.cash; shown.pas = pas;
  if (!$("gm-st").hidden) statement();
}
/** 數字跳動到新數值。 */
function count(el, from, to) {
  const t0 = performance.now(), id = (el._cnt = (el._cnt || 0) + 1);
  const step = (now) => { if (el._cnt !== id) return; const k = Math.min(1, (now - t0) / 650), e = 1 - (1 - k) ** 3;
    el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
/** 在某個元素旁邊浮出「+36,000」之類的字，往上飄走。 */
function fly(at, text, good, side) {
  const r = at.getBoundingClientRect(), el = document.createElement("span");
  el.className = "gm-fly " + (good ? "ok" : "bad"); el.textContent = text; el.setAttribute("aria-hidden", "true");
  // side：浮在元素左邊（現金旁的空位）；否則浮在元素正下方
  el.style.right = (side ? innerWidth - r.left + 10 : Math.max(8, innerWidth - r.right)) + "px"; el.style.top = (side ? r.top : r.bottom + 12) + scrollY + "px";
  document.body.append(el);
  el.addEventListener("animationend", () => el.remove());
}
/** 棋子每走一格：現金跟著加，棋子上方跳出這半年入帳多少（讓人看到「走一格領一次」）。 */
function stepPay(p) {
  const el = $("gm-cash"); el._cnt = (el._cnt || 0) + 1;
  shown.cash += p.c; el.textContent = fmt(shown.cash);
  const text = Math.abs(p.c) >= 1 ? sign(p.c) : p.owe >= 1 ? `卡債 +${fmt(p.owe)}` : "";
  if (CALM || !text) return;
  const at = view.screen(), f = document.createElement("span");
  f.className = "gm-fly step " + (p.c > 0 ? "ok" : "bad"); f.textContent = text; f.setAttribute("aria-hidden", "true");
  f.style.left = at.x + "px"; f.style.top = at.y + "px";
  document.body.append(f);
  f.addEventListener("animationend", () => f.remove());
  if (p.c > 0) { view.gain(3); CUE.step(); }
}
/** 負債與持股：一排可左右滑的小標籤（負債在前，提醒先還），點持股會打開持股面板。 */
function own() {
  const h = G.held(S), cp = G.cardPay(S, C), el = $("gm-own");
  el.innerHTML = (S.out ? `<span class="owe">失業中<b>還有 ${S.out * C.rules.months} 個月沒有正職</b></span>` : "") + (S.card ? `<span class="owe">卡債 ${fmt(S.card)}<b>${cp ? `−${fmt(cp)}／月` : ""}</b></span>` : "")
    + (S.pledge ? `<span class="owe">質押借款 ${fmt(S.pledge)}<b>−${fmt(G.pledgePay(S, C))}／月</b></span>` : "")
    + (S.bet ? `<span class="owe">和同事合買的台股<b>${fmt(S.bet)}</b></span>` : "") + S.loans.map((l) => `<span class="owe">分期：${esc(l.name)}<b>−${fmt(l.pay)}／月，剩 ${l.left} 個月</b></span>`).join("")
    + h.map(([id, x]) => { const inc = x.n * S.px[id].income; return `<button type="button">${esc(A(id).name)} ×${x.n}<b${inc <= -1 ? ' class="neg"' : ""}>${Math.abs(inc) >= 1 ? `${sign(inc)}／月` : "不配息"}</b></button>`; }).join("");
  el.hidden = !el.innerHTML;
}
function statement() {
  const own = G.held(S), row = (k, v, sub) => `<dt>${esc(k)}${sub ? `<small>${esc(sub)}</small>` : ""}</dt><dd>${v}</dd>`;
  const cp = G.cardPay(S, C);
  $("gm-st").innerHTML = `
    <h3>每月收入</h3><dl>${row("薪水", fmt(G.wage(S, C)), S.out ? `失業中，還有 ${S.out * C.rules.months} 個月。原本月薪 ${fmt(S.salary)} 元` : "要上班才有")}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, S.px[id].income < 0 ? sign(h.n * S.px[id].income) : fmt(h.n * S.px[id].income), S.px[id].income < 0 ? "房客搬走了，房貸照付" : "被動收入：不用工作也會進來")).join("") || row("被動收入", "0", "還沒有會幫你賺錢的資產")}</dl>
    <h3>每月支出</h3><dl>${row("生活費", fmt(S.base), `物價每年漲約 ${+(C.rules.inflate * 100).toFixed(1)}%`)}
      ${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay), `還剩 ${l.left} 個月`)).join("")}
      ${S.pledge ? row("質押借款利息", fmt(G.pledgePay(S, C)), `拿股票抵押借了 ${fmt(S.pledge)} 元`) : ""}
      ${cp ? row("卡債利息", fmt(cp), `欠 ${fmt(S.card)} 元，年利率 ${Math.round(G.rate(S, C) * 100)}%`) : ""}</dl>
    <dl class="tot">${row("每月結餘（收入 − 支出）", sign(G.net(S, C)))}</dl>
    ${S.aim ? aimRow() : ""}
    ${S.mem ? `<h3>前世記憶</h3><dl>${row(memOf(S.mem).name, "✓", memOf(S.mem).desc)}</dl>` : ""}
    ${S.perks.length ? `<h3>投資自己得到的好處</h3><dl>${S.perks.map((k) => row(C.perks[k], "✓")).join("")}</dl>` : ""}
    <h3>資產（你擁有的）</h3><dl>${row("現金", fmt(S.cash))}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(G.worth(S, id)), h.loan ? `已扣掉房貸 ${fmt(h.loan)} 元` : "現在賣掉能拿到的錢")).join("")}</dl>
    ${S.card || S.loans.length || S.pledge ? `<h3>負債（你欠的）</h3><dl>${S.pledge ? row("質押借款", fmt(S.pledge)) : ""}${S.card ? row("卡債", fmt(S.card)) : ""}${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay * l.left))).join("")}</dl>` : ""}`;
}
/** 平面版的路（目前這格＋接下來 6 格）。 */
function cells() {
  const f = S.map.forks.find((z) => z.pick === null), end = f ? Math.min(S.pos + 7, f.a + 1) : S.pos + 7, list = S.map.t.slice(S.pos, end);
  if (end < S.pos + 7) list.push("fork");  // 還沒選的岔路：後面的格子還不確定
  $("gm-cells").innerHTML = list.map((k, i) => `<div class="${i ? "" : "here"}" style="--tc:${LOOK().cell[k]};--i:${i}"><i>${ic(k)}</i>${TAG[k]}</div>`).join("");
}

/* ── 新手引導：半透明遮罩挖一個洞框住目標，旁邊一個泡泡。只在第一世帶一小段，第一世結束後再一頁「交給你了」（handOff）。
 *  記在 sv.game 的 tour（first／ready）；玩法說明可以重看。步驟：{ el 目標選擇器（沒有就置中）, text, act（"click" 按目標、"gloss" 點「?」看完說明；沒有就是按「下一步」） } */
let COACH = null;
const tourDone = (k) => !!load().tour?.[k];
const tourMark = (k) => store({ ...load(), tour: { ...load().tour, [k]: 1 } });
function coach(key, steps, last = true) {  // last：這一段走完就記成完成（第一世分三段，最後一段才記）
  coachEnd();
  $("gm-coach").hidden = false;
  COACH = { key, steps, last, i: -1, saw: false };
  coachStep();
  const tick = () => { if (!COACH) return; coachPlace(); if (COACH) COACH.raf = requestAnimationFrame(tick); };
  tick();
}
function coachEnd(done) {
  if (!COACH) return;
  cancelAnimationFrame(COACH.raf); COACH.off?.();
  if (done) tourMark(COACH.key);
  COACH = null; $("gm-coach").hidden = true;
}
/** 按「跳過引導」或 Esc：先問一次，免得手機上誤按就沒了；再按一次「確定跳過」才記成看完，「繼續引導」回到原本那一步。 */
function coachAsk() {
  const c = COACH; if (!c) return;
  if (c.ask) return coachEnd(true);
  c.off?.(); c.off = null; c.ask = true;
  $("gm-coach-t").innerHTML = "確定要跳過引導嗎？之後可以在「玩法說明」重看。";
  $("gm-coach-x").textContent = "確定跳過"; $("gm-coach-n").textContent = "繼續引導"; $("gm-coach-n").hidden = false;
  $("gm-coach").classList.remove("act"); $("gm-coach-n").focus({ preventScroll: true });
}
function coachStep() {
  const c = COACH; if (!c) return; c.off?.(); c.off = null; c.saw = false; $("gm-coach-x").textContent = "跳過引導";
  if (c.ask) { c.ask = false; c.i--; }  // 「繼續引導」：重畫同一步
  if (++c.i >= c.steps.length) return coachEnd(c.last);
  const st = c.steps[c.i], el = st.el && document.querySelector(st.el);
  if (st.el && (!el || !el.getClientRects().length)) return coachStep();  // 目標不在畫面上就跳過這一步
  $("gm-coach-t").innerHTML = st.text;
  $("gm-coach-n").hidden = !!st.act; $("gm-coach-n").textContent = c.i === c.steps.length - 1 && c.last ? "知道了" : "下一步";
  $("gm-coach").classList.toggle("act", !!st.act);
  el?.scrollIntoView({ block: "nearest" });
  if (st.act === "click") { const go = () => setTimeout(coachStep); el.addEventListener("click", go, { once: true }); c.off = () => el.removeEventListener("click", go); }
  (st.act ? el : $("gm-coach-n")).focus({ preventScroll: true });
}
function coachPlace() {
  const c = COACH, st = c.steps[c.i], box = $("gm-coach"), open = document.body.classList.contains("gopen");
  box.classList.toggle("away", open);  // 名詞說明打開時先讓開
  if (st.act === "gloss") { if (open) c.saw = true; else if (c.saw) return coachStep(); }
  const vw = innerWidth, vh = innerHeight, el = st.el && document.querySelector(st.el), r = el?.getBoundingClientRect(), P = 6;
  const [t, l, b, rt] = (r ? [Math.max(0, r.top - P), Math.max(0, r.left - P), Math.min(vh, r.bottom + P), Math.min(vw, r.right + P)] : [vh / 2, vw / 2, vh / 2, vw / 2]).map(Math.round);  // 取整數，擋板之間才不會有細縫
  const [B1, B2, B3, B4] = box.querySelectorAll(".cb"), at = (e, x, y, w, h) => { e.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; };
  at(B1, 0, 0, vw, t); at(B2, 0, b, vw, vh - b); at(B3, 0, t, l, b - t); at(B4, rt, t, vw - rt, b - t);
  const ring = box.querySelector(".cr"); at(ring, l, t, rt - l, b - t); ring.hidden = !r;
  const u = $("gm-coach-b"), h = u.offsetHeight, w = u.offsetWidth;
  const y = !r ? (vh - h) / 2 : b + 12 + h <= vh ? b + 12 : t - 12 - h >= 0 ? t - 12 - h : vh - h - 12;
  u.style.left = Math.round(Math.min(vw - w - 12, Math.max(12, (r ? (l + rt) / 2 : vw / 2) - w / 2))) + "px"; u.style.top = Math.round(Math.max(12, y)) + "px";
}
/** 第一世：進場到第一次擲骰（等擲骰子時）→ 第一張卡（點「?」、看選項）→ 選完的結果 → 回到擲骰子（心情、誘惑、持股）。看完記 tour.first。 */
const TOUR = {
  start: [{ text: "這一世你 46 歲，有股票也有套房，差一點就財務自由。我帶你走一小段。" },
    { el: "#gm-meter", text: "這條是<b>自由進度</b>。被動收入是不用上班也會進來的錢，像房租、股利；它超過每月支出，你就自由了。" },
    { el: "#gm-own", text: "這些是你的家當。第一個是跟銀行借的錢，紅字是每個月要付的利息。" },
    { el: "#gm-roll", act: "click", text: "按「擲骰子」往前走，一格是半年。" }],
  card: [{ el: "#gm-cb .q", act: "gloss", text: "看不懂的詞，點旁邊的「?」，會跳出白話說明。點點看。" },
    { el: "#gm-opts", text: "看懂了再選。這一世的結局已經寫好了，每個選擇都會告訴你學到什麼。" }],
  out: [{ el: "#gm-cb", text: "選完會看到發生了什麼，還有學到什麼。" }],
  hud: [{ el: "#gm-mood", text: "這些愛心是<b>心情</b>，最多 5 顆。路上紫色的「誘惑」格是想花錢的東西：買了心情變好，忍住不買少 1 顆。" },
    { el: "#gm-mood", text: "心情歸零會<b>報復性消費</b>，一次花掉一大筆。存錢之餘，偶爾也要犒賞自己。" },
    { el: "#gm-hold", text: "按「持股」看手上每一檔賺賠多少，擲骰前也能在這裡賣掉。這一世的股票押給銀行了，還不能賣。" },
    { text: "接下來幾步，自己走走看。" }],
};
function tourAt(when) {
  if (!S || COACH) return;
  if (S.first) {
    if (tourDone("first")) return;
    if (when === "roll" && S.tourHud) coach("first", TOUR.hud);  // 第一張卡選完、回到擲骰子：介紹心情、誘惑、持股
    else if (when === "roll" && S.next === 0) coach("first", TOUR.start, false);
    else if (when === "card" && S.next === 1 && S.pending?.card.id === C.hist.first.events[0].id) { S.tourOut = true; coach("first", TOUR.card, false); }
    else if (when === "out" && S.tourOut) { delete S.tourOut; S.tourHud = true; coach("first", TOUR.out, false); }
    else if (when !== "roll" && !S.tourHud) tourMark("first");  // 重整時已經過了第一張卡：直接當作看完
  }
}
/** 引導的最後一頁（獨立一頁）：第一世結束、要重生之前，介紹之後路上會遇到的格子與心情，看完就交給玩家（tour.ready）。
 *  跳過第一世的人在第一次重生前看到。then：按下按鈕後要做的事。 */
function handOff(then) {
  if (tourDone("ready")) return then();
  const R = C0.rules, row = (k, name, text) => `<li style="--tc:${LOOK().cell[k] || "#FFE3EA"}"><i aria-hidden="true">${k === "mood" ? "♥" : ic(k)}</i><div><b>${name}</b>${text}</div></li>`;
  $("gm-ready").innerHTML = `<p class="gd-when">新手引導・最後一頁</p><h2 id="gr-t" tabindex="-1">接下來的路，交給你了</h2>
    <p class="gr-lede">重生後你回到 25 歲，從頭存錢，讓被動收入超過每月支出。路上會遇到這些：</p>
    <ul class="gr-list">${row("opp", "機會", `買股票、基金或套房。起步時一次給 ${R.oppPick?.[0] || 2} 檔，越往後的人生階段給得越多（最多 ${Math.max(...(R.oppPick || [2]))} 檔），只能買其中一檔。先比<b>殖利率</b>：數字越大，同樣的錢每個月領越多。`)}
      ${row("want", "誘惑", "想花錢的東西：可以現金買、分期買，或忍住不買。買了心情會變好，但分期比現金貴，有些東西買了以後每月開銷也會變多。")}
      ${row("mood", "心情", "在畫面上方年齡旁邊，最多 5 顆。買誘惑會加心情，不買少 1 顆。<b>歸零會報復性消費</b>，一次花掉一大筆；4 顆以上，調薪時會多加一點。所以偶爾也要犒賞自己。")}
      ${row("shock", "意外", "修車、住院，偶爾也有獎金。現金不夠付就會變成卡債，所以要留生活費。")}
      ${row("quiz", "進修", "一題是非題，先看卡片下面的例子再回答，答對就加薪。")}</ul>
    <p class="gr-lede">看不懂的詞，一樣點旁邊的「?」。完整規則在右上角的「玩法說明」。</p>
    <div class="gm-act"><button type="button" id="gr-go">知道了，再睜開眼</button></div>`;
  $("gr-go").onclick = () => { tourMark("ready"); then(); };
  show("gm-ready"); scrollTo(0, 0); $("gr-t").focus({ preventScroll: true });
}

/* ── 回合流程 ──────────────────────────────────────────────── */
function next() {
  save(); busy = false;
  if (S.over) return result();
  if (S.pending) return card();
  view.fork(null); view.idle(true);
  $("gm-roll").disabled = false; $("gm-hold").disabled = false; $("gm-roll").focus({ preventScroll: true });
  tourAt("roll");
}
/** 沒走完骰到的步數時，說明為什麼停下來。big：停下來的原因是大事件。 */
const cut = (big) => big ? `遇到<b>「${esc(S.pending.card.name)}」</b>，先停下來。`
  : S.over === "time" ? `${Math.floor(G.age(S, C))} 歲到了，路走到終點。` : !S.over && S.map.t[S.pos] === "spot" ? "到了地標，先停下來。" : S.over === "win" ? "" : "卡債超過上限，先停在這裡。";
async function onRoll() {
  if (busy || !S || S.over || S.pending) return;
  busy = true; $("gm-roll").disabled = true; $("gm-hold").disabled = true; view.idle(false);
  const cash = S.cash, stg0 = G.stage(S, C), sal0 = S.salary, r = G.roll(S, C, QZ), n = r.pays.length; G.logAct(S, "r");
  sfx("dice", 0.6);
  $("gm-msg").innerHTML = `擲出 <b>${r.d}</b>。`; $("gm-die").textContent = r.d;
  await view.move(r, (i) => stepPay(r.pays[i]));
  cells(); hud();
  const stg = G.stage(S, C);
  const big = S.pending && ["world", "slump"].includes(S.pending.t);
  $("gm-msg").innerHTML = paper(r.news) + `走 <b>${n}</b> 格・<b class="${S.cash >= cash ? "ok" : "bad"}">${sign(S.cash - cash)}</b>${n < r.d ? `<br>${cut(big)}` : ""}`
    + (S.salary > sal0 && !S.over ? `<br>加薪 <b class="ok">+${fmt(S.salary - sal0)}</b>／月` : "")
    + (stg > stg0 && !S.over ? `<br>進入「${C.stages[stg].name}」，生活費 <b class="bad">+${fmt(C.stages[stg].up)}</b>／月` : "")
    + (r.seized ? `<br><b>${esc(r.seized)}</b>` : "") + ((x) => (x ? `<br><b>${esc(x)}</b>` : ""))(lost());
  if (stg > stg0 && !S.over) CUE.stage();
  if (stg > stg0 && !S.over && !CALM) { $("gm-title").innerHTML = `<span>${Math.floor(G.age(S, C))} 歲・${esc(C.stages[stg].name)}<small>${esc(places()[stg])}</small></span>`; view.survey(true); await wait(500); await banner(1300); view.survey(false); }
  if (big && !CALM) { $("gm-title").innerHTML = `<span>${esc(S.pending.card.name)}<small>${S.pending.card.when || `${Math.floor(G.age(S, C))} 歲這一年`}</small></span>`; await wait(300); await banner(1100); }
  if (!CALM) await wait(view === plain ? 450 : 900);  // 先讓人看到落點與加減錢，再滑出事件卡或回到俯視
  next();
}

/** 路上看到的報紙標題：大事件的預兆。 */
const paper = (list) => list.map((n) => `<span class="gm-news">${ic("world")}<b>${esc(n.text)}</b></span>`).join("");

/** 卡片底色（貼紙風比棋盤格鮮豔；TC 是棋盤用的，順序也綁著分享網址，不動它）。 */
const CARD = { opp: "#FFD23F", want: "#FF9ECF", shock: "#FF8A7D", market: "#7CC4FF", quiz: "#B9A2FF", spot: "#FFB25B", slump: "#9DB8FF", fork: "#7FDCC0", repay: "#FF9A8B", hold: "#FFD23F", world: "#FFE066" };
/** 存摺主題的印章色：介面的印章字與 3D 格子共用，在單據底色 #FFFDF6 上的對比都超過 4.5:1。 */
const STAMP = { start: "#5E6B66", goal: "#8A6A12", calm: "#55695E", opp: "#8A6A12", want: "#874670", shock: "#B0392D", market: "#2C6688", quiz: "#2F6E55", spot: "#9A5526", slump: "#4A5C8C", fork: "#3F726A", repay: "#B0392D", hold: "#8A6A12", world: "#6E5F33" };
/** 外觀主題（<html data-gm-theme>，game.html 開頭先設好）：book 存摺（預設）、sticker 貼紙（舊版的樣子）。
 *  card：事件卡的 --tc；cell：平面版格子、玩法說明與分享圖卡；其餘給 3D（tile 格子側面、face／ink 格子白面與字、sign 路牌、link 連接片、pole 旗桿、pin 評價圓點、hit 受傷閃光）。 */
const THEMES = {
  sticker: { card: CARD, cell: TC, tile: { ...TC, ...CARD, start: "#FFFFFF", goal: "#FFD23F", calm: "#9ADBBE" }, face: "#FFFDF7", ink: "#2B2118",
    sign: { bg: "#FFFFFF", gold: "#FFD23F", text: "#2B2118", goldText: "#2B2118", stroke: "#2B2118", lw: 9 }, link: 0xffe3ad, linkOff: 0x9c8f86, pole: 0xb9825a, pin: { ok: 0x22b892, bad: 0xff5a4e, mid: 0xffd23f }, hit: 0xe5484d, mid: 0xe2c384, good: 0x4fae7c },
  book: { card: STAMP, cell: STAMP, tile: { ...STAMP, start: "#EEF2EA", goal: "#E3B341" }, face: "#FFFDF6", ink: "#1D2A33",
    sign: { bg: "#FFFDF6", gold: "#1E3A5F", text: "#1D2A33", goldText: "#FFFFFF", stroke: "#1D2A33", lw: 4 }, link: 0xd9d2bd, linkOff: 0x9aa39c, pole: 0x6b5d4c, pin: { ok: 0x2e7a55, bad: 0xc2372b, mid: 0xe3b341 }, hit: 0xc2372b, mid: 0xe3b341, good: 0x2e7a55 },
};
const LOOK = () => THEMES[document.documentElement.dataset.gmTheme] || THEMES.sticker;
const LOOK_PICK = true;  // 玩法說明裡的「外觀」切換
/** 換主題：存設定後重新整理。兩個主題的 3D 世界是不同的部件組，重新整理最乾淨；進度每一步都存在 sv.game，回到開始畫面按「接著這一世」就能繼續。 */
function setTheme(id) {
  if (!THEMES[id] || id === document.documentElement.dataset.gmTheme) return;
  try { localStorage.setItem("sv.gameTheme", id); } catch {}
  location.reload();
}
let cardKind = null;  // 目前這張卡的種類：換主題時重設 --tc
function cardHead(t, title) {
  cardKind = t; $("gm-card").style.setProperty("--tc", LOOK().card[t] || TC[t]);
  $("gm-card").dataset.stamp = `${Math.floor(G.age(S, C))} 歲`;  // 存摺主題：單據右上角的日期章（CSS 只在存摺主題顯示）
  $("gm-tag").innerHTML = `${ic(t)} ${TAG[t]}`;
  $("gm-ct").textContent = title;
}
/** 每種格子的基本提醒，放在說明裡。 */
const TIPS = { opp: "殖利率 5%，就是花 100 元買，一年會領到 5 元。先比這個，但高得不合理的，可能是生意正在變差。「便宜」「偏貴」是和它平常的價格比。", want: "不買會掉一顆 ♥，歸零會失控花更多；分期則會讓每月支出變高。", shock: "意外一定會來。現金不夠付，就會變成要付利息的卡債。", market: "價格漲跌是帳面的，賣掉才算數；配息通常照領。", world: "大事件時間到了就會發生，和踩到哪一格無關。之前的報紙標題就是預兆。", slump: "大事件時間到了就會發生，和踩到哪一格無關。之前的報紙標題就是預兆。", quiz: "答對就加薪，答錯也不扣錢。", repay: "卡債每年要付利息，先還掉等於穩賺那個利率。" };
/** 進修題的小例子（題庫 questions.json 的 id）：作答前就顯示，用生活化的數字把名詞講清楚，看例子就推得出答案，不用猜。 */
const HINT = {
  b1: "甲公司一股 300 元，總共 1 億股。乙公司一股 100 元，總共 10 億股。想想看，把整家公司買下來，哪一家比較貴？",
  b2: "公司可以切成很多小份來賣，一小份就叫「一股」。",
  b3: "EPS 又叫「每股盈餘」。一家公司一年賺 10 億元，總共 5 億股，EPS 就是 2 元。",
  b4: "一股 100 元的股票，一年發 5 元現金給你，「殖利率」就是 5%。",
  b5: "飲料店一年賣了 500 萬元，這是「營收」。付完原料、房租、薪水，最後剩 50 萬元，這是「利潤」。",
  v1: "一股 100 元，公司一年替每一股賺 5 元，「本益比」就是 100 ÷ 5 = 20 倍。",
  v2: "「本益比」是股價除以每股一年賺的錢。一股 50 元、今年賺 10 元，本益比只有 5 倍。但如果明年只賺 1 元呢？",
  v3: "公司把貨賣出去，帳面上就算賺到了，可是客人可能三個月後才付錢。",
  v4: "一杯飲料賣 100 元，原料和製作花 30 元，留下 70 元，「毛利率」就是 70%。",
  v5: "「合理價」是先猜公司以後能賺多少，再推算一股大概值多少錢。猜的數字不一樣，答案就不一樣。",
  m1: "同一家麵店，一年賺 50 萬元。花 200 萬元買下來，4 年回本；花 2,000 萬元買下來，要 40 年。",
  m2: "股價從 100 元跌到 50 元，但公司每股賺的錢，從 10 元掉到 1 元。",
  m3: "10 萬元全部買同一家公司，或是分成十家、各買 1 萬元。如果其中一家倒了，各會剩下多少？",
  m4: "「殖利率」是一年領的現金除以股價。股價從 100 元跌到 50 元，配息還是 5 元，殖利率就從 5% 變成 10%。",
  m5: "一家店過去五年生意越來越好，大家搶著買，價格也越喊越高。",
};
const FULL = ["shock", "market", "world", "slump", "spot"];  // 滿版呈現的事件；其餘從下方滑出
const big = (list) => list.length ? `<div class="gm-big">${list.map(([v, l, c]) => `<div class="${c || ""}"><b>${v}</b><small>${l}</small></div>`).join("")}</div>` : "";
const delta = (n, l, flip) => Math.abs(n) >= 1 ? [[sign(n), l, (n > 0) !== !!flip ? "ok" : "bad"]] : [];
/** 卡片的說明：預設顯示，玩家可以隱藏。每張卡各自記住（sv.game 的 hide），選之前和選之後共用一筆。 */
const cardKey = (t, c) => (["fork", "repay"].includes(t) || !c ? t : `${t}:${c.id || c.s || c.name}`);
function why(key, html) {
  if (!html) return "";
  const off = !!load().hide?.[key];
  return `<section class="why${off ? " off" : ""}" data-key="${esc(key)}"><button type="button" data-why aria-expanded="${!off}">${off ? "顯示說明" : "隱藏說明"}</button><div>${html}</div></section>`;
}
function flipWhy(b) {
  const w = b.closest(".why"), off = w.classList.toggle("off"), { [w.dataset.key]: _, ...hide } = load().hide || {};
  if (off) hide[w.dataset.key] = 1;
  store({ ...load(), hide }); b.textContent = off ? "顯示說明" : "隱藏說明"; b.setAttribute("aria-expanded", !off);
}
const optBtn = (x) => `<button type="button" data-o="${esc(x.id)}"${x.off ? " disabled" : ""}>${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}${x.count ? Object.entries(x.count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<small class="cnt">${ic(k)} ${TAG[k]} ${n}</small>`).join("") : ""}</button>`;
function options(list, cls = "") { const o = $("gm-opts"); o.className = "gm-opts " + cls; o.innerHTML = list.map(optBtn).join(""); }
/** 機會卡：上面兩張小卡挑一檔，下面只列這一檔的買法。 */
function pickSide(i) {
  const p = S.pending, d = (p.two || [p])[i], c = d.card, f = d.facts, h = S.assets[c.id];
  for (const b of $("gm-cb").querySelectorAll("[data-side]")) { const on = +b.dataset.side === i; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; }
  $("gm-one").innerHTML = esc(c.desc);
  $("gm-more").innerHTML = why(cardKey("opp", c), `<p>${TIPS.opp}</p><p>${esc(c.kind)}${c.cat === "stock" ? `，${f.pe ? `本益比 ${Math.round(f.pe)} 倍（照現在賺的錢，大約 ${Math.round(f.pe)} 年回本）` : "目前虧損中，還沒有賺錢"}${gq("pe")}` : ""}。</p>` + (h?.n ? `<p>你已經有 ${h.n} 份，平均成本 ${fmt(h.cost / h.n)}。</p>` : ""));
  const list = p.opts.filter((x) => (x.side ?? 0) === i || x.id === "skip").filter((x) => !(x.id.startsWith("max") && x.off));
  options(list, "two" + (list.length > 4 ? " five" : list.length % 2 ? " odd" : ""));
}
function card() {
  const p = S.pending, c = p.card, el = $("gm-card"), sides = p.two || [p], more = [], nums = [];
  el.classList.toggle("full", FULL.includes(p.t));
  cardHead(p.t, p.t === "quiz" ? "這句話對嗎？" : p.t === "opp" && sides.length > 1 ? `${"零一兩三四五六"[sides.length]}檔選一檔` : c.name);
  if (p.t === "spot") { const g = G.stage(S, C); $("gm-tag").innerHTML = `${ic("spot")} ${esc(C.stages[g].scenes[S.map.sc[g]].name)}`; }
  if (c.when) $("gm-tag").innerHTML = `${ic("world")} ${esc(c.when)}`;  // 史實事件：標出真實的年月
  if (p.t === "fork") view.fork(p.k);
  let body = `<p class="one" id="gm-one">${esc(p.t === "quiz" ? c.s : c.desc)}</p>`;
  if (p.t !== "market" && p.hit?.length) nums.push(...delta(p.hit.reduce((a, x) => a + x.dv, 0), "資產帳面"));
  if (p.t === "shock") { const cost = (c.cost || (c.salaryMonths || 0) * S.salary) * (c.med && S.perks.includes("health") ? 0.5 : 1); nums.push(...delta(-cost, "要付"), ...delta(c.gain || 0, "拿到"), ...delta(c.baseUp || 0, "每月支出", true)); }
  if (p.t === "quiz") nums.push([`+${fmt(G.quizUp(S, C))}`, "答對，月薪"]);
  if (p.t === "want") {
    nums.push([fmt(c.cost), "現金價"], [fmt(c.pay), `分期／月，付 ${c.months} 期`]);
    if (c.perk) body += `<p class="perk">買了之後，${esc(C.perks[c.perk])}。</p>`;
    if (c.keep) more.push(`買了之後每月開銷也會多 ${fmt(c.keep)} 元（${esc(c.keepWhy)}）。`);
    more.push(`分期一共要付 ${fmt(c.pay * c.months)} 元，比現金價貴 ${fmt(c.pay * c.months - c.cost)} 元。`);
  }
  if (p.t === "opp") body = `<div class="gm-pick n${sides.length}" role="radiogroup" aria-label="選一檔">${sides.map((d, i) => { const f = d.facts, y = f.income ? (f.income * 12 / f.price * 100).toFixed(1) : "0";
    return `<button type="button" role="radio" data-side="${i}" class="q-${d.quote || "none"}"><span class="nm">${esc(d.card.name)}</span><em class="qt">${G.QUOTES[d.quote] || "&nbsp;"}</em><b>${y}<small>%</small></b><small>殖利率</small><span class="ln">${d.card.loanPct ? "頭期款" : "每份"} ${fmt(f.price)}</span><span class="ln">${f.income ? `每月 +${fmt(f.income)}` : "不配息"}</span></button>`; }).join("")}</div>` + body;
  if (p.pledge) { const r = Math.round(p.pledge.ratio * 100), call = Math.round(C.hist.first.call * 100);  // 第一世：質押的狀況
    body += `<dl class="gm-facts tri"><div><dt>股票市值</dt><dd>${fmt(p.pledge.value)}</dd></div><div><dt>質押借款${gq("pledge")}</dt><dd>${fmt(p.pledge.owe)}</dd></div>
      <div><dt>維持率${gq("mratio")}</dt><dd class="${r < call ? "bad" : ""}">${r}%</dd></div></dl>`; }
  const tip = C.hist && ["world", "slump"].includes(p.t) ? "真實發生過的事，每一局都在同一年。" : TIPS[p.t];
  if (tip && !S.first) more.unshift(tip);
  if (p.t === "quiz" && HINT[c.id]) more.unshift(`<b>先看例子</b>　${HINT[c.id]}`);
  $("gm-cb").innerHTML = (el.classList.contains("full") ? `<div class="gm-hero" aria-hidden="true">${ic(p.t)}</div>` : "") + body + big(nums) + (p.t === "opp" ? `<div id="gm-more"></div>` : why(cardKey(p.t, c), more.map((x) => `<p>${x}</p>`).join("")));  // 機會卡的說明跟著選中的那一檔換（pickSide）
  if (p.t === "opp") pickSide(0);
  else options(p.opts, (p.t === "quiz" || p.t === "fork" || p.opts.length > 3 ? "two" : "") + (p.opts.length > 4 ? " five" : "") + (S.first && p.opts.length === 3 ? " tri" : ""));  // 四個選項排兩欄，手機上才不用捲動就看得到「不買」
  openCard(); tourAt("card");
}
/** 進修作答之後：題目、答案、解說一定都看得到（不管有沒有隱藏說明），解說用螢光筆一行一行畫過去。
 *  只有答錯才要等：「看懂了」跟著螢光筆填滿，畫完才能按（一個字約 0.09 秒，2.5～5 秒）；這題的解說以前答錯時看過（sv.game 的 qread）就只等一半。
 *  答對不用等，螢光筆照畫，按鈕馬上能按，不打斷節奏。 */
function quizRead(q, out, was) {
  const o = load(), seen = (o.qread || []).includes(q.id);
  out.good ? CUE.good() : CUE.bad();
  if (!out.good) { S.miss = [...(S.miss || []).filter((id) => id !== q.id), q.id]; if (!seen) store({ ...o, qread: [...(o.qread || []), q.id].slice(-300) }); }
  const full = Math.round(Math.min(5000, Math.max(2500, q.why.length * 90))), ms = out.good ? 0 : seen ? Math.round(full / 2) : full, d = out.good ? delta(S.salary - was.sal, "月薪") : [];
  $("gm-ct").textContent = out.good ? "答對了，再看一下為什麼" : "答錯了，看一下為什麼";
  $("gm-cb").innerHTML = `<p class="one">${esc(q.s)}</p><p class="res ${out.good ? "ok" : "bad"}">${esc(out.text)}</p>${big(d)}<section class="why read" style="--rd:${ms || full}ms"><div><p><mark class="hl">${esc(q.why)}</mark></p>${HINT[q.id] ? `<p><b>${out.good ? "例子" : "剛才的例子"}</b>　${HINT[q.id]}</p>` : ""}</div></section>`;
  $("gm-opts").className = "gm-opts"; $("gm-opts").innerHTML = ms ? `<button type="button" class="go hold" data-o="go" disabled style="--rd:${ms}ms">看懂了</button>` : `<button type="button" class="go" data-o="go">繼續</button>`;
  $("gm-card").scrollTop = 0;
  const b = $("gm-opts").firstChild; if (!ms) return b.focus({ preventScroll: true });
  setTimeout(() => { b.disabled = false; b.classList.remove("hold"); if (b.isConnected) b.focus({ preventScroll: true }); }, ms);
}
/** 選完之後：只留一句結果和大數字，學到的事放在說明裡。was：選之前的 { cash, pas, sal, exp } */
function showOut(out, back, e, t, was) {
  const x = lost(), d = was ? [...delta(S.cash - was.cash, "現金"), ...delta(G.passive(S) - was.pas, "被動收入／月"), ...delta(S.salary - was.sal, "月薪"), ...delta(G.expenses(S, C) - was.exp, "支出／月", true)] : [];
  $("gm-cb").innerHTML = ($("gm-card").classList.contains("full") ? `<div class="gm-hero" aria-hidden="true">${ic(t || "hold")}</div>` : "")
    + `<p class="res ${out.good === true ? "ok" : out.good === false ? "bad" : ""}">${esc(out.text)}</p>${big(d)}${palsAt(e)}${crowd(e, S.hs?.[e?.id]) && `<p class="pal">${crowd(e, S.hs[e.id])}</p>`}${x ? `<p class="tip">${esc(x)}</p>` : ""}${why(cardKey(t || "sell", e), out.learn ? `<p>${esc(out.learn)}</p>` : "")}`;
  $("gm-opts").className = "gm-opts";
  $("gm-opts").innerHTML = `<button type="button" class="go" data-o="${back}">繼續</button>`;
  $("gm-card").scrollTop = 0; tourAt("out");
  $("gm-opts").firstChild.focus({ preventScroll: true });
}
function onOption(id) {
  if (id === "go") { closeCard(); return next(); }
  if (id === "close") { closeCard(); return next(); }
  if (id === "hold") return holdings();
  if (id.startsWith("sell:")) {
    const [, aid, half] = id.split(":"), out = G.sell(S, C, aid, half === "h");
    if (!out) return;
    G.logAct(S, (half === "h" ? "h" : "s") + aid);
    hud();
    return showOut({ text: out.text, good: out.pnl >= 0, learn: out.pnl >= 0 ? "賣掉之後，帳面上的獲利才真的變成現金。但它之後的配息與漲幅也不再是你的。" : "賣掉之後，帳面虧損就變成真的了。該不該賣，要看這家公司未來還賺不賺得到錢，不是看你賠了多少。" }, G.held(S).length ? "hold" : "close");
  }
  const was = S.pending, v0 = { cash: S.cash, pas: G.passive(S), sal: S.salary, exp: G.expenses(S, C) }, out = G.choose(S, C, id, QZ);
  if (!out) return;
  G.logAct(S, "c" + id);
  if (was?.t === "fork") { view.build(S.map); view.place(S.pos, true); cells(); $("gm-msg").innerHTML = `接下來走「<b>${esc(S.map.forks[was.k].way[S.map.forks[was.k].pick])}</b>」。`; closeCard(); return next(); }  // 選完直接上路，不再多按一次
  hud();
  if (was?.t === "quiz") return quizRead(was.card, out, v0);
  const side = was?.two?.[id === "skip" ? 0 : +(id.match(/\d$/)?.[0] || 0)];
  if (side) $("gm-ct").textContent = id === "skip" ? "都不買" : side.card.name;
  showOut(out, "go", side?.card || was?.card, was?.t, v0);
}
/** 持股面板：每檔的成本、現值、損益，可以賣一半或全部賣出。只能在擲骰前打開。 */
function holdings() {
  if (S.pending || S.over) return;
  view.idle(false); $("gm-roll").disabled = true;
  $("gm-card").classList.remove("full"); cardHead("hold", "你的持股");
  $("gm-cb").innerHTML = `<p>${S.first ? "這些都押在銀行，要先還清借款才能自己賣。" : "賣出會拿回現金，但那份資產的每月收入也跟著消失。"}</p>` + G.held(S).map(([id, h]) => {
    const w = G.worth(S, id), pnl = w - h.cost, inc = h.n * S.px[id].income;
    return `<div class="gm-h"><b>${esc(A(id).name)} × ${h.n}</b><span class="${pnl >= 0 ? "ok" : "bad"}">${pnl >= 0 ? "賺" : "賠"} ${fmt(Math.abs(pnl))}（${sign(Math.round((pnl / h.cost) * 100))}%）</span>
      <small>成本 ${fmt(h.cost)}　現值 ${fmt(w)}　每月收入 ${fmt(inc)}</small>
      <div${S.first ? " hidden" : ""}>${h.n > 1 ? `<button type="button" data-o="sell:${esc(id)}:h">賣一半</button>` : ""}<button type="button" data-o="sell:${esc(id)}:a">全部賣出</button></div></div>`;
  }).join("");
  $("gm-opts").className = "gm-opts";
  $("gm-opts").innerHTML = `<button type="button" class="go" data-o="close">關閉</button>`;
  openCard();
}
function openCard() { sfx("card", 0.45); const el = $("gm-card"); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); el.scrollTop = 0; el.querySelector("#gm-opts button:not(:disabled)")?.focus({ preventScroll: true }); }
function closeCard() { const el = $("gm-card"); el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); }

/* ── 結算：先從 25 歲重走一遍，決定一條一條出現；走完才蓋章宣布結果 ───────── */
let hurry = null;  // 回顧進行中時，呼叫它就直接跳到結果
async function result() {
  if (S.first) return death();
  closeCard(); view.idle(false);
  if (S.over === "win") CUE.win(); else if (S.over === "bust") CUE.bust();
  if (S.over === "win" && !CALM) { $("gm-msg").innerHTML = "<b>被動收入超過支出，你自由了！</b>"; await view.win(); }
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), a = Math.floor(G.age(S, C));
  const o = record(), b0 = o.best[S.mode] || {}, b1 = { ...b0 }; o.best = { ...o.best, [S.mode]: b1 }; o.s = null;
  if (S.over === "win") b1.age = Math.min(b0.age || 99, a); else b1.pct = Math.max(b0.pct || 0, Math.min(99, pct));
  o.past = { end: S.end, a }; o.lives = (o.lives || 0) + 1; keep(o, { end: S.end, a, pct });
  const fresh = !o.ends.includes(S.end); if (fresh) o.ends = [...o.ends, S.end];
  const open = G.unlocked({ ...o, best: { ...o.best, [S.mode]: b0 } }), got = G.challenges(S, C).filter((x) => x.ok && !o.done?.[x.id]).map((x) => C.challenges.find((c) => c.id === x.id));
  if (Object.keys(S.hs || {}).length) delete o.palNew;  // 比過了，開始畫面不再提醒；朋友的選擇還留著
  for (const c of got) o.done = { ...o.done, [c.id]: { n: o.lives, a } };
  store(o);
  const goal = { ...G.nextGoal(S, C, o), open: !open && G.unlocked(o) };
  const best = S.over === "win" ? !b0.age || a < b0.age : !b0.age && S.over === "time" && pct > (b0.pct || 0);

  const el = $("gm-result"), log = S.log, sc = (d) => (Math.abs(d || 0) >= 0.005 ? `<em class="${d > 0 ? "ok" : "bad"}">${d > 0 ? "+" : "−"}${Math.round(Math.abs(d) * 100)}%</em>` : "");
  const row = (l) => `<li class="${l.good === true ? "good" : l.good === false ? "badly" : ""}"><span>${C.hist ? G.yearAt(C, tileOf(l)) : `${Math.floor(l.age)} 歲`}</span><i aria-hidden="true">${ic(l.kind)}</i><div>${esc(l.text)}</div>${sc(l.d)}</li>`;
  el.className = "playing";
  // 進度列與「直接看結果」固定在最上面，下面的清單再長也按得到
  el.innerHTML = `<div class="rv-head" id="rv-head"><div class="rv-now"><b id="rv-age">${C.start.age}</b> 歲<span id="rv-pct">自由進度 0%</span></div>
      <button type="button" class="rv-skip" id="rv-skip">直接看結果</button>
      <span class="gm-bar"><i id="rv-fill"></i></span></div>
    <div class="rv-hero" id="rv-hero"><div class="rv-stamp" id="rv-stamp"></div></div>
    <div class="rv-side">
      <div id="rv-end"></div>
      <h3 class="sec">這一局你做的決定</h3>
      <div id="rv-logs"><ol class="gm-log" id="rv-log" tabindex="0" aria-label="這一局你做的決定"></ol></div>
    </div>`;
  if (view !== plain) $("rv-hero").prepend($("gm-stage"));  // 把 3D 畫面搬進結算頁，下一局開始時再搬回去
  show("gm-result", true); scrollTo(0, 0);
  const list = $("rv-log"), meter = (p) => { $("rv-fill").style.width = Math.min(100, 100 * p) + "%"; $("rv-pct").textContent = `自由進度 ${Math.min(100, Math.floor(100 * p))}%`; };
  const add = (l) => { list.insertAdjacentHTML("beforeend", row(l)); list.scrollTop = list.scrollHeight; $("rv-age").textContent = Math.floor(l.age); if (l.p != null) meter(l.p); };

  let i = 0, stop = CALM;
  if (!CALM && log.length) {
    const skipped = new Promise((r) => (hurry = () => { stop = true; view.skip(); r(); }));
    $("rv-skip").onclick = $("rv-hero").onclick = () => hurry?.();
    view.resize(); view.recall(0);
    const beat = Math.max(330, Math.min(800, 13000 / log.length));  // 決定越多走越快，整段大約不超過 15 秒
    await Promise.race([wait(500), skipped]);
    while (i < log.length && !stop) {
      const l = log[i], at = tileOf(l);
      await Promise.race([view.recall(at, l.good, beat * 0.6), skipped]);
      if (stop) break;
      add(l); i++;
      await Promise.race([wait(beat * 0.4), skipped]);
    }
    hurry = null; $("rv-hero").onclick = null;
  }
  for (; i < log.length; i++) add(log[i]);
  if (!log.length) list.innerHTML = `<li><span></span><i>·</i><div>這一局沒有做任何決定。</div></li>`;
  verdict({ pas, exp, pct, a, best, b0, fresh, ends: o.ends, sc, row, got, goal });
}
/** 第一世的結局：不算成績、不進圖鑑，也沒有前世記憶。按「再睜開眼」回到海報頁選開局。
 *  躲過（S.end＝"escape"，只有幸運局選了隱藏選項才會發生）：送伺服器重玩，算進全站人數，畫面顯示你是第幾位。 */
async function death() {
  const F = C.hist.first, X = F.escape, out = S.end === "escape", o = record(), a = Math.floor(G.age(S, C)); o.s = null;
  if (!o.lives) { o.lives = 1; o.past = { end: out ? "escape" : "first", a }; keep(o, { ...o.past, ...(out ? { w: S.first.worth } : { left: S.first.left }) }); }  // 玩過的人重看時，不改上一世與第幾世
  store(o);
  const me = S, sent = out && S.rec?.tok ? api("/v1/run", { tok: S.rec.tok, acts: S.rec.acts, feat: featNew(S) }) : null;
  closeCard(); view.idle(false); document.body.classList.toggle("gm-bust", !out); out ? CUE.win() : CUE.bust(); view.recallEnd(S.pos, out, "hot");
  if (!CALM) { $("gm-msg").textContent = ""; $("gm-title").innerHTML = `<span>2009 年 3 月<small>${a} 歲，${out ? "躲過了" : "破產"}</small></span>`; await wait(700); await banner(1900); }
  const past = ["first", "escape"].includes(load().past?.end);
  $("gm-death").innerHTML = `<p class="gd-when">2009 年 3 月・${a} 歲</p><h2 id="gd-t" tabindex="-1">${out ? esc(X.title) : "第一世，破產"}</h2>
    ${out ? `<p class="gd-rare" id="gd-rare">${esc(X.rare)}</p>
    <div class="gm-stats"><div>${G.yearAt(C, S.first.at)} 年，身家最高<b>${fmt(S.first.peak)}</b></div><div>2009 年 3 月，還有<b class="ok">${fmt(S.first.worth)}</b></div></div>
    <h3>為什麼躲得過</h3>` : `<div class="gm-stats"><div>${G.yearAt(C, S.first.at)} 年，身家最高<b>${fmt(S.first.peak)}</b></div><div>全部賣光後，還欠<b class="bad">${fmt(S.first.left)}</b></div></div>
    <h3>是從哪裡開始輸的</h3>`}
    <ul class="gd-why">${(out ? X.why : F.why).map((w) => `<li><b>${esc(w.name)}</b>${esc(w.text)}</li>`).join("")}</ul>
    <p class="gd-last">${esc(out ? X.events.at(-1).learn : F.last)}</p>
    <div class="gm-act"><button type="button" id="gd-wake">${past ? "再睜開眼" : "回到開始畫面"}</button></div>
    <p class="gd-fact">${esc(F.fact)}<a href="${F.factSrc[0]}" target="_blank" rel="noopener">資料來源</a></p>`;
  $("gd-wake").onclick = () => { document.body.classList.remove("gm-bust"); handOff(() => { intro(); scrollTo(0, 0); $("gm-start").focus({ preventScroll: true }); }); };
  show("gm-death"); scrollTo(0, 0); $("gd-t").focus({ preventScroll: true });
  const r = await sent, n = r?.feat?.["first:escape"];
  featDone(r?.feat);
  if (n) {  // 第幾位：記進前世紀錄，畫面上補一句
    const o2 = load(), h = o2.hist?.findLast?.((x) => x.end === "escape"); if (h) { h.nth = n; store(o2); }
    if (S === me && $("gd-rare")) $("gd-rare").textContent = `${X.rare}你是全站第 ${fmt(n)} 位躲過的人。`;
  }
}
/** 蓋章：結局、稱號、最關鍵與最傷的一步、數字、按鈕。 */
/** 和這一局之前的個人最佳紀錄（同一個開局）比：差多少。沒有紀錄就不說。 */
function versusBest(b0, a, pct) {
  if (S.over === "win") return b0.age ? (a === b0.age ? `追平最佳紀錄（${b0.age} 歲）` : `比最佳紀錄（${b0.age} 歲）${a < b0.age ? "早" : "晚"} ${Math.abs(a - b0.age)} 年`) : b0.pct ? "第一次財務自由" : "";
  if (b0.age) return `最佳紀錄是 ${b0.age} 歲財務自由`;
  const p = Math.min(99, pct);
  return b0.pct ? (p === b0.pct ? `追平最佳紀錄（自由進度 ${p}%）` : `${p < b0.pct ? "離" : "比"}最佳紀錄（自由進度 ${b0.pct}%）${p < b0.pct ? "還差" : "多"} ${Math.abs(p - b0.pct)}%`) : "";
}
function verdict({ pas, exp, pct, a, best: record, b0, fresh, ends, sc, row, got, goal }) {
  const el = $("gm-result"), who = G.persona(S, C), win = S.over === "win", E = ENDS(S.end), y = G.lasts(S, C);
  const sub = { win: `${a} 歲財務自由`, time: `${a} 歲退休，自由進度 ${pct}%`, bust: `${a} 歲破產` }[S.over];
  const last4 = S.over === "time" ? `<div>存款與資產夠用<b>${y > 60 ? "60 年以上" : y < 1 ? "不到 1 年" : `約 ${Math.floor(y)} 年`}</b></div><div>自由進度<b>${pct}%</b></div>` : "";
  const by = [...S.log].filter((l) => l.d).sort((x, y) => y.d - x.d), best = by[0]?.d >= 0.005 ? by[0] : null, worst = by.at(-1)?.d <= -0.005 ? by.at(-1) : null;
  const key = (name, l) => (l ? `<div class="rv-key"><small>${name}</small><b>${Math.floor(l.age)} 歲：${esc(l.text)}</b>${sc(l.d)}</div>` : "");
  $("rv-age").textContent = a; $("rv-fill").style.width = Math.min(100, pct) + "%"; $("rv-pct").textContent = `自由進度 ${Math.min(100, pct)}%`;
  $("rv-stamp").innerHTML = `<p class="rv-end">${esc(E.name)}</p><p class="rv-sub">${sub}${S.mode === C.modes[0].id ? "" : `・${esc(G.mode(S, C).name)}`}</p>${versusBest(b0, a, pct) ? `<p class="rv-vs">${versusBest(b0, a, pct)}</p>` : ""}${fresh ? `<span class="rv-new">新結局 ${ends.length}／${C.endings.length}</span>` : ""}${record ? ` <span class="rv-new">新紀錄</span>` : ""}${got.map((c) => ` <span class="rv-new">完成挑戰：${esc(c.name)}</span>`).join("")}`;
  $("rv-end").innerHTML = `<p class="gm-lede">${esc(E.desc)}</p><p class="rv-learn">${esc(E.learn)}</p>
    ${got.map((c) => `<p class="rv-learn"><b>${esc(c.name)}</b>　${esc(c.learn)}</p>`).join("")}
    <p class="rv-who"><small>你是</small>${esc(who.name)}</p><p class="gm-lede">${esc(who.desc)}</p>
    <div class="gm-stats">${last4}<div>每月被動收入<b>${fmt(pas)}</b></div><div>每月支出<b>${fmt(exp)}</b></div>
      <div>現金<b>${fmt(S.cash)}</b></div><div>資產現值<b>${fmt(G.assetValue(S))}</b></div></div>
    <p class="rv-real">遊戲比現實樂觀：沒有算稅和手續費，存錢也比較容易。真實世界通常要花更久。</p>
    <div class="rv-goal"><small>${goal.open ? "理財挑戰開放了，下一個目標" : "下一個目標"}</small><p>${esc(goal.text)}</p>${goal.aim || goal.mode ? `<button type="button" id="gm-goal" data-aim="${goal.aim || ""}" data-mode="${goal.mode || ""}">${goal.aim ? (goal.aim === S.aim ? "再挑戰一次" : "下一世挑戰") + `「${esc(C.challenges.find((c) => c.id === goal.aim).name)}」` : `下一世選${esc(modeName(goal.mode))}`}</button>` : ""}</div>
    <div class="gm-act"><button type="button" id="gm-toshare" aria-haspopup="dialog">分享結果</button><button type="button" class="alt" id="gm-again">再重生一次</button></div>
    <div class="rv-rank" id="rv-rank" hidden></div>
    ${fresh ? `<p class="rv-mem">得到前世記憶「<b>${esc(memOf(S.end).name)}</b>」：${esc(memOf(S.end).desc)}。下一世有機會帶著它醒來。</p>` : ""}
    ${versus()}${key("最關鍵的一步", best)}${key("最傷的一步", worst)}
    ${history9()}
    ${S.miss?.length ? `<h3 class="sec">這一世答錯的題目</h3><ul class="rv-miss">${QZ.filter((q) => S.miss.includes(q.id)).map((q) => `<li><b>${esc(q.s)}</b><span class="bad">這句話是${q.a ? "對" : "錯"}的。</span>${esc(q.why)}</li>`).join("")}</ul>` : ""}
    <h3 class="sec">自由進度怎麼走上來的</h3>${curve(pas / exp, best, worst)}
    <h3 class="sec">最後擁有的資產</h3>${estate()}
    <h3 class="sec">結局圖鑑：已收集 ${ends.length}／${C.endings.length}</h3>${gallery(ends, S.end)}`;
  $("rv-logs").innerHTML = logs(pas / exp, row) + `<div class="gm-act"><button type="button" class="alt" id="gm-tolearn">練習名詞</button></div>`;
  const brief = (name, l) => (l ? [{ name, text: `${Math.floor(l.age)} 歲${l.text.replace(/（[^）]*）$/, "")}`, delta: l.d }] : []);
  const me = last = { card: { over: S.over, end: S.end, a, pct, pos: S.pos, map: S.map, who, look: S.first ? "first" : S.birth, done: got.map((c) => c.id), run: S.hs && S.birth ? G.packRun(S, C, load().name) : null, keys: [...brief("最關鍵", best), ...brief("最傷", worst)] } }; making = null;
  setTimeout(() => { if (last === me) makeCard().catch(() => {}); }, 1700);  // 等金幣動畫播完，先在背景把圖卡做好
  $("rv-skip").remove();
  el.className = "done " + S.over; document.body.classList.remove("gm-live");
  document.body.classList.toggle("gm-bust", S.over === "bust");
  view.recallEnd(S.pos, win, S.end);
  $("gm-again").focus({ preventScroll: true });
  if (S.rec?.tok) submitRun();
}

/** 史實開局：你的投資和「同樣的錢、同樣的時間，全部買指數基金並抱著不動」比。 */
function versus() {
  const v = G.versus(S); if (!v) return "";
  const d = v.mine - v.index, near = Math.abs(d) < v.index * 0.05;
  return `<h3 class="sec">如果當時全部買指數</h3><div class="gm-stats"><div>你的投資<b>${fmt(v.mine)}</b></div><div>全部買指數、從不賣<b>${fmt(v.index)}</b></div></div>
    <p class="gm-lede">${near ? "兩種做法差不多。" : d > 0 ? `你比「買了就不管」多 ${fmt(d)} 元。` : `「買了就不管」會多 ${fmt(-d)} 元。`}同樣的錢在同樣的時間投入，都含一路領到的配息。指數是 ${C.hist.start}–${G.yearAt(C, S.steps)} 年 S&P 500 的真實漲跌；過去的表現不代表未來。</p>`;
}
/** 自由進度折線：每個決定之後的進度（s.log 的 p），加上最後結果。超過 100% 以 100% 計。 */
function curve(end, best, worst) {
  const W = 340, H = 120, L = 6, R = 6, T = 20, B = 18, a0 = C.start.age, a1 = G.ageAt(C, C.rules.len);
  const X = (a) => (L + ((a - a0) / (a1 - a0)) * (W - L - R)).toFixed(1), Y = (p) => (H - B - Math.max(0, Math.min(1, p)) * (H - T - B)).toFixed(1);
  const pts = [[a0, 0], ...S.log.filter((l) => l.p != null).map((l) => [l.age, l.p]), [G.age(S, C), end]], line = pts.map(([a, p]) => `${X(a)} ${Y(p)}`).join("L");
  const dot = (l, name, cls) => (l?.p == null ? "" : `<circle class="${cls}" cx="${X(l.age)}" cy="${Y(l.p)}" r="4.5"/><text class="${cls}" x="${X(l.age)}" y="${+Y(l.p) - 9}" text-anchor="${l.age < a0 + 4 ? "start" : l.age > a1 - 4 ? "end" : "middle"}">${name}</text>`);
  return `<svg class="rv-curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="自由進度從 0% 走到 ${Math.min(100, Math.floor(end * 100))}%">
    <path class="goal" d="M${L} ${T}H${W - R}"/><text x="${L}" y="${T - 6}">100% 財務自由</text><path class="base" d="M${L} ${H - B}H${W - R}"/>
    <path class="area" d="M${line}V${H - B}H${L}Z"/><path class="line" d="M${line}"/>${dot(worst, "最傷", "bad")}${dot(best, "最關鍵", "ok")}
    ${[a0, ...C.stages.slice(1).map((_, i) => a0 + ((i + 1) * (a1 - a0)) / C.stages.length), a1].map((a, i, z) => `<text x="${X(a)}" y="${H - 4}" text-anchor="${i === 0 ? "start" : i === z.length - 1 ? "end" : "middle"}">${a} 歲</text>`).join("")}</svg>`;
}
/** 結束時手上的資產與負債。 */
function estate() {
  const line = (k, sub, v, cls = "") => `<dt>${esc(k)}<small>${sub}</small></dt><dd class="${cls}">${v}</dd>`;
  const a = G.held(S).map(([id, h]) => { const inc = h.n * S.px[id].income; return line(`${A(id).name} × ${h.n}`, inc >= 1 ? `每月收入 ${fmt(inc)}` : "不配息", fmt(G.worth(S, id))); });
  const b = [...(S.card ? [line("卡債", `年利率 ${Math.round(G.rate(S, C) * 100)}%`, "−" + fmt(S.card), "bad")] : []), ...S.loans.map((l) => line(`分期：${l.name}`, `還剩 ${l.left} 個月`, "−" + fmt(l.pay * l.left), "bad"))];
  return `<div class="gm-sheet-st"><dl>${a.join("") || line("沒有買任何資產", "現金不會自己帶來收入", "0")}${b.join("")}</dl></div>`;
}
/** 決定清單依人生階段分組收合。電腦全部展開；手機只展開進度變化最大的那一段。 */
function logs(end, row) {
  const at = (l) => G.stage(null, C, tileOf(l)), wide = matchMedia("(min-width: 1000px)").matches;
  let p0 = 0;
  const gs = C.stages.map((s, i) => ({ name: s.name, list: S.log.filter((l) => at(l) === i) })).filter((g) => g.list.length);
  gs.forEach((g, i) => { const p = i === gs.length - 1 ? end : g.list.at(-1).p; g.d = p == null || p0 == null ? null : p - p0; p0 = p; });  // 舊存檔沒有 p：不顯示
  const top = gs.reduce((m, g) => (Math.abs(g.d || 0) > Math.abs(m?.d || 0) ? g : m), gs[0]);
  if (!gs.length) return `<p class="gm-lede">這一局沒有做任何決定。</p>`;
  return gs.map((g) => `<details class="rv-grp"${wide || g === top ? " open" : ""}><summary><b>${esc(g.name)}</b>${g.list.length} 個決定${g.d == null ? "" : `<span>自由進度 ${g.d < 0 ? "−" : "+"}${Math.round(Math.abs(g.d) * 100)}%</span>`}</summary><ol class="gm-log">${g.list.map(row).join("")}</ol></details>`).join("");
}

/* ── 分享圖卡：結果出來後先在背景做好（makeCard），按下時直接顯示。iPhone 只允許在點擊當下開啟分享選單，所以也不能等按下才產圖 ── */
const URL1 = "https://vagrantpi.github.io/stock-valuation/game.html";
let last = null, card1 = null, making = null;  // last：{ card 圖卡內容, ready 產圖前的準備 }；card1：已產生的 { file, src, text }；making：進行中的工作
const said = (d) => ({ win: [`我 ${d.a} 歲財務自由`, "你呢？"], time: [{ comfy: `我 ${d.a} 歲安心退休`, thrifty: `我 ${d.a} 歲退休，省著過` }[d.end] || "我退休後還要打工", "你能更早自由嗎？"], bust: [`我 ${d.a} 歲就破產了`, "你能撐多久？"] })[d.over];
function makeCard() {
  return (making ||= (async () => {
    const me = last, d = me.card, [title, dare] = said(d), done = (d.done || []).map((id) => `「${C0.challenges.find((c) => c.id === id).name}」`).join("");
    const link = d.run ? `${URL1}?f=${d.run}` : URL1;
    const [{ drawCard }, qr] = await Promise.all([import("./game-share.js" + SVQ), d.run ? import("./vendor/qrcode/qrcode.js").then(({ default: make }) => { const q = make(0, "M"); q.addData(link); q.make(); return q; }).catch(() => null) : null, me.ready?.()]);  // 帶著這一局選擇的 QR；產生不了就用固定的
    const blob = await drawCard({ ...d, end: ENDS(d.end).name, title, dare, done: done && `完成挑戰${done}`, colors: LOOK().cell, icons: ICON, bust: d.over === "bust", url: URL1, qr, photo: (w, h) => (last === me ? view.photo(w, h, d.over === "win") : null) });
    if (last !== me) return;  // 已經開始下一局
    if (card1) URL.revokeObjectURL(card1.src);
    card1 = { file: new File([blob], "freedom-road.jpg", { type: blob.type }), src: URL.createObjectURL(blob), alt: `分享圖卡：${title}，${dare}結局「${ENDS(d.end).name}」，我是「${d.who.name}」`, text: `${title}，${done ? `完成挑戰${done}，` : ""}${dare}\n${d.run ? "自由之路：點開連結，看看同樣的歷史關頭，你和我選的一不一樣" : "自由之路：10 分鐘的理財桌遊，打開網頁就能玩"}\n${link}`, link, of: me };
  })().catch((e) => { making = null; throw e; }));
}
/** 這個環境能做什麼。share：系統分享選單可以帶圖；open：Android 的 App 內建瀏覽器（WebView）不支援網頁分享，要跳到真正的瀏覽器；both：其他不支援的瀏覽器。 */
const shareMode = () => (navigator.canShare?.({ files: [card1.file] }) ? "share" : /Android/.test(navigator.userAgent) && !navigator.share ? "open" : "both");
const MAIN = { share: "分享圖片與文字", open: "用瀏覽器開啟並分享", both: "下載圖片並複製文字" };
async function share() {
  const say = (t) => ($("gs-msg").textContent = t), acts = [...$("gm-share").querySelectorAll("[data-s]")];
  $("gs-who").hidden = !last.card.run; $("gs-name").value = load().name || "";
  if (!$("gm-share").open) $("gm-share").showModal();
  if (card1?.of !== last) {
    $("gs-img").hidden = true; for (const b of acts) b.disabled = true;
    $("gs-main").textContent = MAIN.share; say("正在產生圖卡…");
    try { await makeCard(); } catch (e) { console.warn("圖卡產生失敗", e); return say("圖卡產生失敗，請關掉再試一次。"); }
    if (card1?.of !== last) return;
  }
  const mode = shareMode();
  $("gs-img").src = card1.src; $("gs-img").alt = card1.alt; $("gs-img").hidden = false;
  $("gs-main").textContent = MAIN[mode]; $("gs-main").dataset.s = mode;
  for (const b of acts) b.disabled = false;
  say(mode === "open" ? "目前是 App 裡的瀏覽器，不能直接分享圖片。按下後會用手機的瀏覽器打開同一張圖卡。" : "");
}
async function shareAct(kind) {
  const say = (t) => ($("gs-msg").textContent = t);
  const save = () => Object.assign(document.createElement("a"), { href: card1.src, download: card1.file.name }).click();
  const copy = async () => navigator.clipboard.writeText(card1.text);
  const noCopy = `無法自動複製，請手動複製網址：${card1.link}`;
  if (kind === "share") {  // 網址放在文字裡：有些 App 收到圖片就會丟掉文字，所以圖上也有網址與 QR
    // LINE 這類 App 一次只收圖片：分享前先複製文字（不等它，否則會失去點擊當下的授權），使用者可以接著貼上
    const c = copy().then(() => true, () => false);
    try { await navigator.share({ files: [card1.file], text: card1.text }); if (await c) say("邀請文字也複製好了。如果對方只收到圖片（例如 LINE），在聊天室貼上就能補上。"); }
    catch (e) { if (e.name !== "AbortError") say("這個瀏覽器無法直接分享，請改用「下載圖片」。"); }
  } else if (kind === "open") {
    const q = "?card=" + pack(last.card), to = location.host + location.pathname + q;
    history.replaceState(null, "", q);  // 先換掉目前網址：跳轉被 App 擋下時，按返回或從 App 選單開啟都還看得到這張圖卡
    say("沒有跳出去？請點 App 右上角的選單，選「用瀏覽器開啟」。");
    location.href = /\bLine\//i.test(navigator.userAgent) ? `${location.protocol}//${to}&openExternalBrowser=1`
      : `intent://${to}#Intent;scheme=${location.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  } else if (kind === "both") {
    const c = copy(); save();
    try { await c; say("圖片已下載，文字已複製。貼文時加上圖片、貼上文字即可。"); } catch { say("圖片已下載。" + noCopy); }
  } else if (kind === "save") save();
  else try { await copy(); say("已複製，可以貼到貼文或聊天室。"); } catch { say(noCopy); }
}
/** 圖卡內容 ↔ 網址參數 ?card=（約 1 KB）。只有這一局的結果與路線；路線是每步的方向，格子種類是 TC 的順序。 */
const KINDS = Object.keys(TC);
function pack(d) {
  const { t, xy } = d.map, dir = xy.slice(1).map(([x], i) => (x > xy[i][0] ? "R" : x < xy[i][0] ? "L" : "U")).join("");
  const s = JSON.stringify([d.end, d.a, d.pct, d.pos, d.who.name, d.who.desc, d.keys.map((k) => [k.name, k.text, +k.delta.toFixed(3)]), t.map((k) => KINDS.indexOf(k)).join(""), xy[0][0] + dir, d.map.sc.join(""), d.map.seed, ...(d.done?.length || d.run || d.look ? [d.done || []] : []), ...(d.run || d.look ? [d.run || null] : []), ...(d.look ? [d.look] : [])]);  // look（棋子造型）放最後：舊連結沒有
  return btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** 讀回圖卡內容；網址可能被截斷或亂改，任何不合理都回傳 null。文字只會畫進圖片，並限制長度。 */
function unpack(q) {
  try {
    const [end, a, pct, pos, name, desc, keys, t, p, sc, seed, done = [], run = null, look = ""] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(q.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    const n = C.rules.len, over = ENDS(end)?.over, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, str = (v, m) => typeof v === "string" && v.length > 0 && v.length <= m;
    if (!over || !int(a, C.start.age, G.ageAt(C, n)) || !int(pct, 0, 1e6) || !int(pos, 0, n) || !str(name, 12) || !str(desc, 40)) return null;
    if (!/^\d+$/.test(t) || t.length !== n + 1 || [...t].some((c) => !KINDS[c]) || !/^[0-4][RLU]+$/.test(p) || p.length !== n + 1) return null;
    if (!/^\d+$/.test(sc) || sc.length !== C.stages.length || C.stages.some((g, i) => !g.scenes[+sc[i]]) || !int(seed, 0, 2 ** 30)) return null;
    if (!Array.isArray(keys) || keys.length > 2 || keys.some((k) => !str(k[0], 6) || !str(k[1], 40) || !Number.isFinite(k[2]))) return null;
    if (!Array.isArray(done) || done.length > C0.challenges.length || done.some((k) => !C0.challenges.some((c) => c.id === k))) return null;  // 舊連結沒有這一項與下一項
    if (run !== null && !(HIST && G.readRun(run, realC()))) return null;
    let x = +p[0], y = 0; const xy = [[x, y], ...[...p.slice(1)].map((c) => [(x += c === "R" ? 1 : c === "L" ? -1 : 0), (y += c === "U" ? 1 : 0)])];
    if (xy.some(([v]) => v < 0 || v > 4)) return null;
    const okLook = look === "first" || C0.births.some((b) => b.id === look);  // 不認得的造型就用素面棋子，不擋整張圖卡
    return { over, end, a, pct, pos, who: { name, desc }, done, run, look: okLook ? look : "", keys: keys.map(([name, text, delta]) => ({ name, text, delta })), map: { t: [...t].map((c) => KINDS[c]), xy, forks: [], sc: [...sc].map(Number), seed } };
  } catch { return null; }
}

/* ── 玩法說明彈窗：數字都從 cards.json 帶入，改數值時說明會跟著變 ─────── */
function help() {
  const R = C.rules, st = C.start, end = G.ageAt(C, R.len);
  const tile = (k, text) => `<li style="--tc:${LOOK().cell[k]}"><i aria-hidden="true">${ic(k)}</i><div><b>${TAG[k]}</b>　${text}</div></li>`;
  sheet("玩法說明", `<h3>怎樣算贏</h3>
    <p>在 ${end} 歲前，讓<b>每月被動收入 ≥ 每月支出</b>。被動收入是股利、利息、房租這些不用工作也會進來的錢。</p>
    <p>走到 ${end} 歲就退休，看你存的錢夠用幾年。卡債超過 ${fmt(R.bustDebt)} 元時，銀行會用市價的 ${[Math.min, Math.max].map((f) => Math.round(f(...C.modes.map((m) => m.fire)) * 10)).join("～")} 折強制賣掉你的資產抵債，還不夠就破產。自己先賣可以照市價。</p>
    <p>一共有 <b>${C.endings.length} 種結局</b>，開始畫面可以看到你收集了幾種。遊戲沒有計算勞保、勞退等退休金。</p>
    <h3>遊戲比現實樂觀</h3>
    <p>為了一局幾分鐘玩得完，40 年被壓成二十幾次擲骰，每按一次就入帳一年多的結餘，所以錢看起來來得很快。</p>
    <p>遊戲也比現實寬鬆：沒有算股利所得稅、健保補充保費和買賣手續費；開局的薪水能存下將近一半。真實世界通常要更久、也更難，但做法相同：先存好生活費、少用分期和卡債、長期抱著會配息或會成長的資產。</p>
    <h3>重生</h3>
    <p>每一世會翻開 3 張身世卡，選一張開始。走到新的結局會得到一個前世記憶，之後的身世卡有機會帶著它。「天崩開局」的身世比較辛苦，寒冬也比較多。</p>
    <h3>每一回合</h3>
    <p>擲骰子往前走。<b>一格是${years(1)}，每走一格領一次結餘</b>，也就是 ${R.months} 個月的「薪水＋被動收入 − 支出」。每 ${years(R.raiseEvery)}調薪一次。</p>
    <p>有時候會<b>走不完骰到的步數</b>：遇到大事件、經過地標都會先停下來，剩下的步數不算。結餘是走幾格領幾次，所以不會吃虧。</p>
    <p>物價每年漲約 ${+(R.inflate * 100).toFixed(1)}%，生活費會慢慢變貴；每進入新的人生階段，開銷也會多一筆。</p>
    <h3>格子</h3>
    <ul class="tiles">
      ${tile("opp", `一次出好幾檔（起步 ${R.oppPick?.[0] || 2} 檔，越往後的人生階段越多，最多 ${Math.max(...(R.oppPick || [2]))} 檔），只能買一檔，也可以都不買。股票、基金和套房的價格有時<b>便宜</b>、有時<b>偏貴</b>，配息不變，所以買得便宜，殖利率就高。個股可以借錢買，但借的錢算卡債，而且一借就先收 ${Math.round((R.borrowFee || 0) * 100)}% 手續費，馬上還掉也拿不回來。`)}
      ${tile("want", `想花錢的東西。可以用現金買、分期買，或不買。有些東西買了之後，每月開銷會一直變多。`)}
      ${tile("shock", `修車、住院、裁員，偶爾也有獎金。現金不夠付就會變成卡債。`)}
      ${tile("market", `個別公司的新聞，會改變那家公司的價格或配息。`)}
      ${tile("quiz", `一題是非題，答對就加薪。`)}
      ${tile("spot", `每個人生階段有一個，經過一定會停，會遇到那個地方的事。`)}
      ${tile("calm", `沒有事件，只領結餘。`)}
    </ul>
    <h3>大事件</h3>
    <ul class="tiles">${tile("world", `升息、通膨、股市狂熱或大跌，<b>時間到了就會發生</b>，和踩到哪一格無關。大約 ${years(R.omen)}前，報紙會先出現一則標題當預兆。`)}
      ${tile("slump", `最難熬的大事件：裁員加上股市大跌，約 ${years(C.modes[0].out)}沒有正職薪水。平常就要留好生活費。`)}</ul>
    ${HIST ? `<h3>史實開局</h3>
    <p>從 ${HIST.start} 年開始，走到 2024 年底。指數基金跟著 <b>S&P 500</b>、科技股基金跟著<b>那斯達克</b>、套房跟著<b>美國平均房價</b>、存款與債券利息跟著當時的利率，都用真實的季變動，每局相同。大事件也在真實的年份發生，所以記得歷史就是你的金手指。</p>
    <p>薪水、物價、房租和個別公司是遊戲數值，不是當年的金額，也不代表當年在台灣買得到這些基金。過去的表現不代表未來。資料：Yahoo Finance、<a href="https://fred.stlouisfed.org/" target="_blank" rel="noopener">FRED</a>（FHFA 房價指數、聯邦資金利率、10 年期公債）。</p>` : ""}
    ${HIST?.first ? `<h3>第一世</h3>
    <p>新玩家會先活過注定破產的第一世（2005 年底到 2009 年 3 月），骰子和事件都是固定的，輸了才重生。它不算成績，也不佔結局圖鑑。${esc(HIST.first.fact)}${FEAT ? `至今全站有 ${fmt(FEAT["first:escape"] || 0)} 人躲過第一世。` : ""}</p>` : ""}
    ${HIST ? `<h3>和朋友比選擇</h3>
    <p>史實開局的大事件每局都在同一年。玩完後把連結或圖卡傳給朋友，對方遇到同一個關頭、選完之後，就會看到你當時怎麼選。選擇放在連結裡，拿到連結的人都看得到。</p>` : ""}
    <h3>選擇比例與排行榜</h3>
    <p>每一世結束時，會把這一局的骰子種子和每一步操作匿名送到伺服器，用同樣的規則重玩一次${HIST ? "，統計史實開局每個關頭大家怎麼選" : ""}；財務自由的局會算出上排行榜後的名次。不會送出名字、裝置或任何個人資料；按「上排行榜」，才會公開你填的名字和這一世帶的前世記憶。連不上伺服器時遊戲照常能玩，只是不顯示名次與比例。</p>
    <h3>理財挑戰</h3>
    <p>第一次財務自由之後開放，共 ${C.challenges.length} 個，例如「整局只買指數基金，也能安心退休」。條件寫在開始畫面的「理財挑戰」裡。</p>
    <h3>岔路</h3>
    <p>快走到岔路時要先選一條。兩條一樣長，但格子不同，例如夜校路的進修多、商店街的誘惑多。</p>
    <h3>心情 ♥</h3>
    <p>買誘惑會加心情，不買少 1 顆。<b>歸零會報復性消費</b>，一次花掉一大筆；4 顆以上，調薪時會多加一點。</p>
    <p>有些誘惑標著「投資自己」，買了會留下長期的好處。</p>
    <h3>持股與賣出</h3>
    <p>買了資產之後，擲骰子旁會出現「持股」。擲骰前可以賣一半或全部賣出，賣掉後那份每月收入也會消失。</p>
    <h3>卡債與分期</h3>
    <p>卡債年利率 ${Math.round(R.cardRate * 100)}%，利息會算進每月支出；手上有現金時會問你要不要還。分期的總價比現金價貴，付清前每月支出都會變高。</p>
    <h3>小提醒</h3>
    <p>點「被動收入／每月支出」那一條，可以看完整收支表。中途離開會自動存檔。公司與金額都是虛構的，不是投資建議。</p>
    <p class="cr">圖示：<a href="https://github.com/microsoft/fluentui-emoji" target="_blank" rel="noopener">Fluent Emoji</a>（Microsoft，<a href="game/icons-LICENSE.txt" target="_blank">MIT 授權</a>）。字體：<a href="https://github.com/justfont/open-huninn-font" target="_blank" rel="noopener">jf open 粉圓</a>的子集（justfont，<a href="game/round-OFL.txt" target="_blank">OFL 授權</a>）。音樂與音效：Kenney、pmiller、Zane Little Music（<a href="game/CREDITS.md" target="_blank">CC0</a>）</p>`);
}
/** 設定：外觀、音樂與音效、重看新手引導（和玩法說明分開）。 */
function settings() {
  sheet("設定", `${LOOK_PICK ? `<h3>外觀</h3>
    <p>換的是畫面和 3D 世界的樣子，規則和進度都一樣。換了會重新整理頁面，進行中的這一世在開始畫面按「接著這一世」繼續。</p>
    <div class="gm-mode gm-look" role="group" aria-label="外觀">${[["book", "存摺", "紙色存摺、紙模型小鎮"], ["sticker", "貼紙", "奶油色、粗描邊、軟糖棋盤"]].map(([id, n, d]) => `<button type="button" data-look="${id}" aria-pressed="${document.documentElement.dataset.gmTheme === id}">${n}<small>${d}</small></button>`).join("")}</div>` : ""}
    <h3>音樂與音效</h3>
    <p>音樂和音效可以分開關，設定會記在這台裝置。</p>
    <div class="gm-mode" role="group" aria-label="音樂與音效">${[["music", "音樂", musicOn()], ["sound", "音效", soundOn()]].map(([k, n, on]) => `<button type="button" data-snd="${k}" aria-pressed="${on}">${n}<small>${on ? "開著" : "關著"}</small></button>`).join("")}</div>
    <h3>新手引導</h3>
    <p>第一世會帶你走一小段，結束時有一頁介紹之後會遇到的格子與心情。</p><button type="button" class="gm-again1" id="gm-tour">重看新手引導</button>`);
  for (const b of document.querySelectorAll("[data-look]")) b.onclick = () => setTheme(b.dataset.look);
  for (const b of document.querySelectorAll("[data-snd]")) b.onclick = () => {
    const k = b.dataset.snd, on = !(k === "music" ? musicOn() : soundOn());
    store({ ...load(), [k]: on }); b.setAttribute("aria-pressed", on); b.querySelector("small").textContent = on ? "開著" : "關著";
    if (k === "music") bgm(); else if (on) sfx("click", 0.35);
  };
  $("gm-tour").onclick = () => { store({ ...load(), tour: {} }); $("gm-help").close(); };
}
/** 可捲動的說明彈窗（玩法說明、設定、結局圖鑑共用）。 */
function sheet(title, html) { $("gm-help-b").innerHTML = `<h2 id="gm-help-t">${title}</h2>${html}`; $("gm-help").showModal(); $("gm-help-b").scrollTop = 0; }

/* ── 3D 場景（three.js）────────────────────────────────────── */
const FONT = '"FR Round","PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
async function make3d(canvas, stage) {
  const [THREE, { SKY: TIMES, END_SKY, BODY, HEAD, sceneOf, makeScenery, makeLook, softBox }] = await Promise.all([import("three"), import("./game-scenes.js" + SVQ), document.fonts?.load(`700 42px "FR Round"`, "機會").catch(() => {})]);  // 字體要先載好，格子與路牌的貼圖才畫得出圓體
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0, 13, 21);  // 遠處的路淡進天色
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9b48c, 1.3), sun = new THREE.DirectionalLight(0xffffff, 2.6);
  // 環境反射：用一個小小的漸層房間算出來（不下載檔案），軟糖的光澤靠它
  const studio = (() => { const r = new THREE.Scene(), ball = new THREE.SphereGeometry(5, 24, 16), c = [], p = ball.attributes.position, a = new THREE.Color(0xe8c9a8), b = new THREE.Color(0xf4f8ff), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) { t.lerpColors(a, b, p.getY(i) / 10 + 0.5); c.push(t.r, t.g, t.b); } ball.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    const lampGeo = new THREE.CircleGeometry(1.5, 24), lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide }), wall = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    r.add(new THREE.Mesh(ball, wall)); for (const [x, y, z] of [[-2, 4, 1.5], [3, 3, 2]]) { const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(x, y, z); l.lookAt(0, 0, 0); r.add(l); }
    const gen = new THREE.PMREMGenerator(renderer), env = gen.fromScene(r, 0.03).texture; gen.dispose(); for (const o of [ball, lampGeo, lampMat, wall]) o.dispose(); return env; })();
  scene.environment = studio; scene.environmentIntensity = 0.3;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.intensity = 0.62; sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0008;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 34 });
  scene.add(hemi, sun, sun.target);
  // 天色：每局從不同時段開始（地圖的 seed 決定），每個人生階段換下一種；走到交界附近時平滑過渡（mood）。結算時換成結局的天色（endSky）
  const tone = (o) => ({ ...o, sky: new THREE.Color(o.sky), top: new THREE.Color(o.top), cloud: new THREE.Color(o.cloud), hemi: new THREE.Color(o.hemi), sun: new THREE.Color(o.sun), at: new THREE.Vector3(...o.at) });
  let times, ends, SKY, endSky = null, wxs = [];  // 天色表由部件組決定（存摺主題有自己的紙色調）；wxs：每個階段的天氣
  const STEP = 1.22, TH = 0.26, GY = -TH / 2, AHEAD = 1.7, SIDE = 0.12;
  let low = 0;  // 自動降畫質的程度（slow）
  let map = null, N = 0, borders = [];  // borders：階段交界的 z 座標
  const at = (i) => [(map.xy[i][0] - 2) * STEP, -map.xy[i][1] * STEP];

  // 鏡頭：每一種「鏡位」算出 [相機位置, 看的點, 視角]，鏡頭平滑地移過去（tick 裡的 chase）
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), gEye = new THREE.Vector3(), gLook = new THREE.Vector3();
  let fov = 30, gFov = 30, shot = "over", forkAt = 0, roll = 0, rollV = 0;
  const nextDir = () => { const d = here < N ? Math.sign(at(here + 1)[0] - at(here)[0]) : 0; return d || -Math.sign(at(here)[0]) || 1; };
  const overAt = (x, z) => { gEye.set(x * SIDE, 10, z - AHEAD + 7.1); gLook.set(x * SIDE, 0, z - AHEAD); gFov = 30; };
  const SHOTS = {
    over: (x, z) => overAt(x, z),                                   // 等擲骰：俯視，看得到前面有哪些格子
    dice: (x, z) => { gEye.set(x * 0.5 + 0.5, 6.4, z + 5); gLook.set(x * 0.5 + 0.5, 0.5, z - 0.3); gFov = 32; },  // 擲骰：靠近一點
    walk: (x, z) => { gEye.set(x * 0.75, 4.3, z + 5.4); gLook.set(x * 0.9, 0.2, z - 1.3); gFov = 35; },           // 走路：壓低跟在後面
    land: (x, z) => { const d = nextDir(); gEye.set(x - d * 2.3, 2.3, z + 4.2); gLook.set(x + d * 0.35, 0.35, z - 0.9); gFov = 34; },  // 落地：低角度特寫，朝著下一格的方向看
    end: (x, z) => { SHOTS.land(x, z); gLook.y = -0.75; gEye.z += 0.5; },                                         // 結算：同落地，但棋子抬高，下方留給結果文字
    fork: () => { const { a, b } = map.forks[forkAt], z = (at(a)[1] + at(b)[1]) / 2; gEye.set(0, 11, z + 8.6); gLook.set(0, 0, z + 3.3); gFov = 32; },  // 選岔路：兩條路都看得到，下方留給選項卡
    survey: (x, z) => { gEye.set(x * SIDE, 13, z + 4.5); gLook.set(x * SIDE, 0, z - 5.5); gFov = 36; },            // 進入新階段：升高看一眼前面
  };
  const aim = () => SHOTS[shot](pawn.position.x, pawn.position.z - BACK);
  const snap = () => { eye.copy(gEye); look.copy(gLook); fov = gFov; applyCam(); };
  function applyCam() {
    cam.position.copy(eye); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(look);
    const tan = Math.tan((fov * Math.PI) / 360);  // 畫面比正方形還窄時放寬視角，左右五欄才放得下
    cam.fov = (Math.atan(tan / Math.min(1, cam.aspect)) * 360) / Math.PI; cam.updateProjectionMatrix();
    mood();
  }
  /** 依鏡頭看的位置混合天色，並讓太陽（影子範圍）跟著走。位置取整數，影子邊緣才不會一直閃。 */
  function mood() {
    let u = 0; for (const z of borders) u += Math.min(1, Math.max(0, (z + 1.5 - look.z) / 3));
    const i = Math.min(SKY.length - 1, Math.floor(u)), a = endSky || SKY[i], b = SKY[Math.min(SKY.length - 1, i + 1)], k = endSky ? 0 : u - i;
    town.weather(low > 1 ? "" : endSky ? endSky.weather || "" : wxs[Math.round(u)] || "");
    K.heaven.position.set(eye.x, 0, eye.z); K.glow(a.glow + (b.glow - a.glow) * k);
    scene.background.lerpColors(a.sky, b.sky, k); K.sky(a, b, k, scene.background); scene.fog.color.copy(scene.background);
    scene.fog.near = Math.max(13, eye.distanceTo(look) + 2); scene.fog.far = scene.fog.near + 9;  // 鏡頭升高時霧跟著退，遠景才看得到
    hemi.color.lerpColors(a.hemi, b.hemi, k); hemi.intensity = (a.hi + (b.hi - a.hi) * k) * (low > 2 ? 1.5 : 1);  // 關掉環境反射時用半球光補回亮度
    sun.color.lerpColors(a.sun, b.sun, k); sun.intensity = a.si + (b.si - a.si) * k;
    sun.target.position.set(Math.round(look.x), 0, Math.round(look.z) - 1);
    sun.position.lerpVectors(a.at, b.at, k).multiplyScalar(1.5).add(sun.target.position);
  }
  const tex = (w, h, paint) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; paint(cv.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; };
  const lam = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...o }), flat = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });

  /* 部件組：看得到的東西（天空、格子、路、路牌、評價圓點、骰子、金幣、地面與景物）都從這裡來，鏡頭、動畫與流程兩個主題共用。
     貼紙主題用 candyKit()（軟糖棋盤，景物在 game-scenes.js）；存摺主題用 game-paper.js 的紙模型小鎮。介面：
     heaven 天空（跟著鏡頭）、sky(a, b, k, bg) 混天色、glow(v) 格子白面自發光、top 平面（落點光片用）、tile(t, off) 一格、link(x, z, sx, sz, off) 連接片、
     post(g, text, gold, w, h, dx) 路標、arch(g, text) 階段橫匾、board(g, text) 岔路名牌、pin(good) 評價圓點、die／UP 骰子與點數朝上的角度、coin() 一枚金幣、town 地面景物天氣（lay／sky／weather／step／on）。 */
  function candyKit() {
    // 天空：漸層的圓頂（下緣和霧同色，遠方才接得起來）＋幾朵蓬鬆的雲，跟著鏡頭走
    const dome = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { low: { value: new THREE.Color() }, top: { value: new THREE.Color() } },
      vertexShader: "varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 low, top; varying float h; void main() { gl_FragColor = vec4(mix(low, top, smoothstep(0.01, 0.4, h)), 1.0);\n#include <colorspace_fragment>\n}" });
    const puff = flat({ fog: false }), heaven = new THREE.Group(), puffGeo = new THREE.IcosahedronGeometry(1, 2);
    { const d = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), dome); d.renderOrder = -1; heaven.add(d);
      const parts = [[-30, 4, 1.4], [-13, 7.5, 1.1], [6, 4.4, 1.5], [22, 8, 1.2], [38, 4, 1.4], [-48, 7, 1.2], [-2, 12, 1.3]].flatMap(([deg, y, s]) => { const a = (deg * Math.PI) / 180, x = Math.sin(a) * 42, z = -Math.cos(a) * 42;
        return [[0, 0, 1.5], [1.5, -0.25, 1.1], [-1.5, -0.3, 1], [2.6, -0.5, 0.7], [0.6, 0.6, 1.1]].map(([dx, dy, r]) => [x + dx * s, y + dy * s, z, r * s]); });
      const im = new THREE.InstancedMesh(puffGeo, puff, parts.length), m = new THREE.Matrix4(); parts.forEach(([x, y, z, r], i) => im.setMatrixAt(i, m.makeScale(r, r * 0.72, r * 0.6).setPosition(x, y, z))); im.frustumCulled = false; heaven.add(im); }
    const faces = []; let glow = 0.16;  // faces：格子的白面，暗的天色會自己發一點光

    // 共用的形狀與材質：同一種格子共用一張貼圖，整條路只用 8 張
    const round = (H, r) => { const q = new THREE.Shape(); q.moveTo(r - H, -H); q.lineTo(H - r, -H); q.quadraticCurveTo(H, -H, H, r - H); q.lineTo(H, H - r); q.quadraticCurveTo(H, H, H - r, H);
      q.lineTo(r - H, H); q.quadraticCurveTo(-H, H, -H, H - r); q.lineTo(-H, r - H); q.quadraticCurveTo(-H, -H, r - H, -H); return q; };
    const BV = 0.07, box = new THREE.ExtrudeGeometry(round(0.5 - BV, 0.18), { depth: TH - BV * 2, bevelSize: BV, bevelThickness: BV, bevelSegments: 3, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, BV - TH / 2, 0),
      top = new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2), FW = 0.82, sheet = new THREE.ShapeGeometry(round(FW / 2, 0.17), 8);
    { const p = box.attributes.position, n = box.attributes.normal, v = new THREE.Vector3(), c = 0.5 - BV - 0.18;  // 格子的法線照圓角的形狀算，側面才看不到一面一面的折痕
      for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], up = Math.min(1, Math.max(0, (Math.abs(y) - TH / 2 + BV) / BV));
        v.set(Math.sign(x) * Math.max(0, Math.abs(x) - c), 0, Math.sign(z) * Math.max(0, Math.abs(z) - c)).normalize().multiplyScalar(Math.sqrt(1 - up * up)); n.setXYZ(i, v.x, Math.sign(y) * up, v.z); } }
    { const p = sheet.attributes.position, uv = sheet.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / FW + 0.5, p.getY(i) / FW + 0.5); sheet.rotateX(-Math.PI / 2); }
    const TILE = new Proxy({}, { get: (_, t) => LOOK().tile[t] });  // 格子側面的顏色跟著主題（THEMES）；TC 的順序綁著分享網址，不動它
    const mats = {}, faded = (t) => (mats[t + "-"] ||= { body: lam({ color: new THREE.Color(TILE[t]).lerp(new THREE.Color(0x7d7a86), 0.65) }), face: lam({ map: kind(t).face.map, color: 0x8f8c98 }) });  // 沒選的那條岔路：變暗
    const kind = (t) => { if (mats[t]) return mats[t];
      const map = tex(256, 256, (c, n) => {
        c.fillStyle = LOOK().face; c.fillRect(0, 0, n, n); c.textAlign = "center"; c.textBaseline = "middle";
        if (ICON[t]) c.drawImage(ICON[t], n / 2 - 56, 26, 112, 112);
        c.fillStyle = LOOK().ink; c.font = `700 62px ${FONT}`; c.fillText(TAG[t], n / 2, 188);
      }), face = lam({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, roughness: 0.7 });
      faces.push(face); return (mats[t] = { body: lam({ color: TILE[t], roughness: 0.38 }), face }); };
    const signs = {}, sign3 = (text, gold) => (signs[text] ||= flat({ side: THREE.DoubleSide, alphaTest: 0.5, map: tex(256, 128, (c, w, h) => {
      const g = LOOK().sign; c.fillStyle = gold ? g.gold : g.bg; c.strokeStyle = g.stroke; c.lineWidth = g.lw; c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 36); c.fill(); c.stroke();
      c.fillStyle = gold ? g.goldText : g.text; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${gold ? 54 : 64}px ${FONT}`; c.fillText(text, w / 2, h / 2 + 4, w - 40);
    }) }));
    const poleGeo = new THREE.CylinderGeometry(0.024, 0.024, 1, 10).translate(0, 0.5, 0), poleMat = lam({ color: LOOK().pole });
    const plaque = new THREE.PlaneGeometry(1, 0.5);
    const linkMat = lam({ color: LOOK().link, roughness: 0.9 }), linkOff = lam({ color: LOOK().linkOff, roughness: 0.9 });
    const town = makeScenery(THREE, { lam, STEP, GY });

    const pinGeo = new THREE.SphereGeometry(0.12, 14, 10), pinMat = { ok: lam({ color: LOOK().pin.ok }), bad: lam({ color: LOOK().pin.bad }), mid: lam({ color: LOOK().pin.mid }) };
    // 骰子：六面各一張點數貼圖。材質順序是 +x −x +y −y +z −z，對應點數 3 4 1 6 2 5
    const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
      5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    const die = new THREE.Mesh(softBox(THREE, 0.7, 0.7, 0.7, 0.13), [3, 4, 1, 6, 2, 5].map((v) => lam({ fog: false, roughness: 0.3, map: tex(192, 192, (g, n) => {
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, n, n);
      g.fillStyle = v === 1 ? "#FF5A4E" : "#2B2118"; for (const [px, py] of PIPS[v]) { g.beginPath(); g.arc(n / 2 + px * 44, n / 2 + py * 44, v === 1 ? 27 : 18, 0, 7); g.fill(); }
    }) })));
    const UP = { 1: [0, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 6: [Math.PI, 0] };  // 讓該點數朝上的 [rotation.x, rotation.z]


    // 金幣：一組小圓片，賺錢時從棋子噴出來
    const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 22), coinMat = lam({ color: 0xffc928, emissive: 0x8a5a00, emissiveIntensity: 0.6, roughness: 0.25 });
    const tile = (t, off) => { const k = off ? faded(t) : kind(t), g = new THREE.Group(), face = new THREE.Mesh(sheet, k.face); face.position.y = TH / 2 + 0.002; g.add(new THREE.Mesh(box, k.body), face); return g; };
    const link = (x, z, sx, sz, off) => { const l = new THREE.Mesh(top, off ? linkOff : linkMat); l.scale.set(sx, 1, sz); l.position.set(x, GY + 0.012, z); return l; };
    const post = (g, text, gold, w, hgt, dx) => {  // 立在格子後緣的牌子
      const p = new THREE.Mesh(poleGeo, poleMat), b = new THREE.Mesh(plaque, sign3(text, gold));
      p.scale.y = hgt - 0.07; p.position.set(dx, TH / 2, -0.46); b.scale.set(w, w, 1); b.position.set(dx, TH / 2 + hgt, -0.44); b.rotation.x = -0.5; g.add(p, b);
    };
    const arch = (g, text) => {  // 階段交界：兩根柱子撐一塊橫匾
      for (const dx of [-0.5, 0.5]) { const p = new THREE.Mesh(poleGeo, poleMat); p.scale.set(2, 1.14, 2); p.position.set(dx, GY, -0.5); g.add(p); }
      const b = new THREE.Mesh(plaque, sign3(text, true)); b.scale.set(1.1, 0.8, 1); b.position.set(0, 1.2, -0.5); b.rotation.x = -0.5; g.add(b);
    };
    const board = (g, text) => { const p = new THREE.Mesh(poleGeo, poleMat), b = new THREE.Mesh(plaque, sign3(text, true)); p.scale.y = 0.2; p.position.set(0, GY, 0.66); b.scale.set(0.84, 0.84, 1); b.position.set(0, 0.2, 0.68); b.rotation.x = -0.7; g.add(p, b); };  // 立在格子前面的空地，不擋住後面格子的字
    const pin = (good) => { const g = new THREE.Group(), p = new THREE.Mesh(poleGeo, poleMat), b = new THREE.Mesh(pinGeo, pinMat[good === true ? "ok" : good === false ? "bad" : "mid"]);
      p.scale.y = 0.5; b.position.y = 0.54; p.castShadow = b.castShadow = true; g.add(p, b); return g; };
    return { heaven, top, tile, link, post, arch, board, pin, die, UP, town, coin: () => new THREE.Mesh(coinGeo, coinMat),
      sky(a, b, k, bg) { dome.uniforms.top.value.lerpColors(a.top, b.top, k); puff.color.lerpColors(a.cloud, b.cloud, k); dome.uniforms.low.value.copy(bg); },
      glow(v) { glow = v; for (const m of faces) m.emissiveIntensity = v; } };
  }
  const PAPER = LOOK() === THEMES.book ? await import("./game-paper.js" + SVQ) : null;
  const K = PAPER ? PAPER.paperKit(THREE, { tex, TH, STEP, GY, LOOK, ICON, TAG, FONT, scene, sun }) : candyKit(), town = K.town, die = K.die, UP = K.UP;
  times = (PAPER?.SKY || TIMES).map(tone); ends = Object.fromEntries(Object.entries(PAPER?.END_SKY || END_SKY).map(([k, o]) => [k, tone(o)])); SKY = times;
  scene.add(K.heaven, town.sky);

  // 這一局的路：每次開局依 S.map 重建（格子、路標、階段拱門、地面、沿路景物）
  const world = new THREE.Group(); scene.add(world);
  let tiles = [], trash = [], pins = {};
  function build(m) {
    map = m; N = m.t.length - 1;
    for (const o of trash) o.dispose(); trash = []; pins = {}; world.clear();
    const per = N / C.stages.length, maxY = m.xy[N][1], used = new Set([...m.xy, ...m.forks.flatMap((f) => f.alt.xy)].map((p) => p + ""));
    const link = ([ax, ay], [bx, by], off) => { const x0 = (ax - 2) * STEP, x1 = (bx - 2) * STEP, z0 = -ay * STEP, z1 = -by * STEP;
      world.add(K.link((x0 + x1) / 2, (z0 + z1) / 2, ax === bx ? 0.36 : STEP - 1, ay === by ? 0.36 : STEP - 1, off)); };
    tiles = m.t.map((t, i) => {
      const [x, z] = at(i), g = K.tile(t); g.position.set(x, 0, z); world.add(g);
      if (i) link(m.xy[i - 1], m.xy[i]);  // 和上一格之間的連接片：一眼看得出路往哪走
      if (i && i < N && i % per === 0) K.arch(g, `${when(i)} ${C.stages[i / per].name}`);
      else if (i === N) K.post(g, `${G.ageAt(C, N)} 歲`, true, 0.7, 0.75, 0);
      else if (i && i % 4 === 0) K.post(g, when(i), false, 0.46, 0.42, -0.34);  // 每 2 年一個路標
      return g;
    });
    // 岔路：另一條路的格子（選過之後變暗），兩條路的第一格都立名牌
    for (const f of m.forks) {
      const off = f.pick !== null, line = [m.xy[f.a], ...f.alt.xy, m.xy[f.b]];
      line.slice(1).forEach((p, i) => link(line[i], p, off));
      const alts = f.alt.t.map((t, i) => { const g = K.tile(t, off); g.position.set((f.alt.xy[i][0] - 2) * STEP, 0, -f.alt.xy[i][1] * STEP); world.add(g); return g; });
      K.board(tiles[f.a + 1], f.way[f.pick || 0]); if (!off) K.board(alts[0], f.way[1]);
    }
    // 地面、水面與沿路景物：每個階段一種場景（game-scenes.js）。亂數種子存在地圖裡，所以同一局重開長得一樣
    const rowOf = (g) => (g ? m.xy[Math.min(N, g * per)][1] : -4), last = C.stages.length - 1;
    let seed = m.seed;
    const rr = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
    const t0 = m.seed % times.length; SKY = C.stages.map((_, g) => times[(t0 + g) % times.length]); endSky = null; wxs = [];
    C.stages.forEach((st, g) => {
      const id = st.scenes[m.sc[g]].id, top = g < last ? rowOf(g + 1) - 1 : maxY + 9, wx = sceneOf(id).weather;
      const { out, trash: t } = town.lay({ id, rows: [rowOf(g), top], z0: g ? -(rowOf(g) - 0.5) * STEP : 9, z1: g < last ? -(top + 0.5) * STEP : -(maxY + 12) * STEP, used, rr });
      wxs.push(wx[Math.floor(rr() * wx.length)]); trash.push(...t); world.add(...out);
    });
    borders = C.stages.slice(1).map((_, g) => -(rowOf(g + 1) - 0.5) * STEP);
    world.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !o.userData.flat && !["PlaneGeometry", "ShapeGeometry"].includes(o.geometry.type); } });
  }

  // 棋子：圓胖身體＋大頭＋眼睛，像公仔；outfit 是這一世身世的髮型與配件（game-scenes.js 的 makeLook，dress() 換）
  const pawn = new THREE.Group(), head = new THREE.Group(); head.scale.setScalar(HEAD.scale); head.position.y = HEAD.y;
  const cone = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(BODY.map((q) => new THREE.Vector2(...q))).getPoints(28), 32), lam({ color: 0xffb938, roughness: 0.32 }));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 22), lam({ color: 0xffdcb4, roughness: 0.42 })); ball.position.y = 0.5; head.add(ball);
  { const dot = new THREE.SphereGeometry(0.0165, 12, 10), ink = lam({ color: 0x2b2118, roughness: 0.15 }), pink = lam({ color: 0xff9d94, roughness: 0.8 });
    for (const x of [-0.052, 0.052]) { const e = new THREE.Mesh(dot, ink); e.position.set(x, 0.497, 0.1285); e.scale.set(1, 1.4, 0.5); const c = new THREE.Mesh(dot, pink); c.position.set(x * 1.65, 0.463, 0.1045); c.scale.set(1.25, 0.8, 0.5); head.add(e, c); } }
  let outfit = new THREE.Group();
  pawn.add(cone, head, outfit); scene.add(pawn);
  const BASE = TH / 2, BACK = -0.27;  // 棋子站在格子靠後的位置，不擋住格名
  let here = 0;
  // 落點亮一下用的光片
  const hl = new THREE.Mesh(K.top, flat({ transparent: true, opacity: 0, depthWrite: false })); scene.add(hl);

  die.visible = false; scene.add(die);
  const coins = Array.from({ length: 14 }, () => { const m = K.coin(); m.visible = false; scene.add(m); return m; });
  let coinAt = 0;

  for (const o of [cone, ball, die, ...coins]) o.castShadow = true;
  const draw = () => renderer.render(scene, cam);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; applyCam();
    draw();
  }
  new ResizeObserver(resize).observe(stage);

  // 補間動畫：有動畫或鏡頭還在追棋子才重繪。等待擲骰時棋子會輕輕浮動（約每秒 30 格，分頁不在前景就停）
  const tw = []; let raf = 0, idle = false, alive = false, rested = 0, walk = 0, last = 0, prev = 0, free = false;  // free：開場與獲勝時鏡頭由動畫自己控制
  // 慢的裝置自動降畫質：連續 60 張平均低於約 30 fps 就降一級（先降解析度，再關影子與天氣，最後關環境反射）
  let nF = 0, sumF = 0;
  function slow(dt) {
    nF++; sumF += dt; if (nF < 60) return;
    if (sumF / nF > 33 && low < 3) { low++; if (low === 1) { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); resize(); } else if (low === 2) { sun.castShadow = false; mood(); } else { scene.environment = null; mood(); } }
    nF = sumF = 0;
  }
  function tick(now) {
    raf = 0; const dt = Math.min(64, now - (prev || now)); prev = now;
    for (const a of [...tw]) { const k = Math.min(1, Math.max(0, (now - a.t0) / a.d)); a.f(k); if (k >= 1) { tw.splice(tw.indexOf(a), 1); a.done(); } }
    const bob = idle && !tw.length && !document.hidden;
    if (bob) pawn.position.y = BASE + Math.abs(Math.sin(now / 420)) * 0.07;
    let chase = false;
    if (!free) {  // 鏡頭平滑地移向目前的鏡位
      aim();
      const k = 1 - Math.exp(-dt * (shot === "walk" ? 0.007 : 0.0048));
      if (eye.distanceToSquared(gEye) + look.distanceToSquared(gLook) + (fov - gFov) ** 2 > 1e-4) { eye.lerp(gEye, k); look.lerp(gLook, k); fov += (gFov - fov) * k; chase = true; }
    }
    if (roll || rollV) {  // 壞事發生時鏡頭歪一下，像彈簧一樣回正
      const h = dt / 1000; rollV += (-roll * 130 - rollV * 7) * h; roll += rollV * h; chase = true;
      if (Math.abs(roll) < 4e-4 && Math.abs(rollV) < 6e-3) roll = rollV = 0;
    }
    if (chase) applyCam();
    if (tw.length && dt) slow(dt);
    const wx = alive && town.on() && !document.hidden;  // 下雨、落葉：事件卡開著時也繼續動
    if (tw.length || chase || now - last > 32) { if (town.on()) town.step(Math.min(64, now - last), look); draw(); last = now; }
    if (tw.length || bob || chase || wx) raf = requestAnimationFrame(tick); else prev = 0;
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const anim = (d, f, delay = 0) => new Promise((done) => { tw.push({ t0: performance.now() + delay, d, f, done }); go(); });
  document.addEventListener("visibilitychange", go);
  const ease = (k) => 1 - (1 - k) ** 3, lerp = (a, b, k) => a + (b - a) * k;
  const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;  // 稍微衝過頭再回來
  function place(i, keep) { clearTimeout(rested); here = i; const [x, z] = at(i); pawn.position.set(x, BASE, z + BACK); free = false; alive = true; shot = "over"; if (keep) return go(); aim(); snap(); draw(); }  // keep：鏡頭從目前的位置慢慢移過去
  function flash(i, hex) {  // 格子亮一下再暗回去
    const [x, z] = at(i); hl.position.set(x, TH / 2 + 0.006, z); hl.material.color.set(hex);
    return anim(520, (k) => { hl.material.opacity = 0.55 * (1 - k); });
  }
  function gain(n = 9, from = pawn.position) {  // 金幣往上噴
    for (let i = 0; i < n; i++) {
      const c = coins[coinAt++ % coins.length];
      const a = Math.random() * 6.28, r = 0.25 + Math.random() * 0.75, h = 1.4 + Math.random() * 1.2, sp = 6 + Math.random() * 8;
      const x0 = from.x, y0 = from.y + 0.4, z0 = from.z;
      anim(760, (k) => { c.visible = k > 0 && k < 1; c.position.set(x0 + Math.cos(a) * r * k, y0 + h * 4 * k * (1 - k) + k * 0.6, z0 + Math.sin(a) * r * k);
        c.rotation.set(k * sp, 0, k * sp * 0.7); c.scale.setScalar(k < 0.75 ? 1 : (1 - k) * 4); }, i * 28);
    }
  }
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", draw);

  return { build, resize, place, gain,
    dress(id) { pawn.remove(outfit); outfit.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); outfit = makeLook(THREE, lam, id); pawn.add(outfit); draw(); },
    rest() { alive = false; },  // 離開遊戲畫面：停掉天氣動畫
    idle(on) { idle = on; if (on) { shot = "over"; go(); } else { pawn.position.y = BASE; draw(); } },
    fork(k) { if (k === null) return; forkAt = k; shot = "fork"; go(); },
    survey(on) { shot = on ? "survey" : "land"; go(); },
    skip() { for (const a of tw) a.t0 = -1e9; },
    /** 棋子頭頂在網頁上的位置（給「+36,000」這種浮字用）。 */
    screen() { const v = new THREE.Vector3(pawn.position.x, BASE + 0.95, pawn.position.z).project(cam), r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width + scrollX, y: r.top + ((1 - v.y) / 2) * r.height + scrollY }; },
    async move({ d, from, to }, onStep) {
      const [rx, rz] = UP[d], x0 = die.rotation.x % (2 * Math.PI), z0 = die.rotation.z % (2 * Math.PI);
      const dx = pawn.position.x + (pawn.position.x > 1 ? -1.3 : 1.3), dy = 1.0, dz = pawn.position.z + 0.5;  // 骰子在棋子旁邊（靠路中間那側）的半空中
      shot = "dice";
      die.visible = true; die.scale.setScalar(1); die.position.set(dx, dy, dz);
      await anim(700, (k) => { const e = ease(k);  // 邊翻邊彈跳，最後停在擲出的點數
        die.rotation.set(lerp(x0, rx + Math.PI * 4, e), lerp(0, Math.PI * 2, e), lerp(z0, rz + Math.PI * 2, e));
        die.position.y = dy + Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) * 1.3; });
      die.rotation.set(rx, 0, rz);
      await anim(170, (k) => die.scale.setScalar(1 - k), 300);
      die.visible = false; shot = "walk";
      for (let i = from; i < to; i++) {  // 棋子一格一格跳，每落一格入帳一次
        const [ax, az] = at(i), [bx, bz] = at(i + 1);
        here = i + 1; if (i === to - 1) shot = "land";  // 最後一格跳慢一點，鏡頭同時繞到低角度
        await anim(i === to - 1 ? 380 : 260, (k) => pawn.position.set(lerp(ax, bx, k), BASE + Math.sin(k * Math.PI) * 0.38, lerp(az, bz, k) + BACK));
        onStep(i - from);
      }
      here = to;
      const t = tiles[to];  // 落地：格子下沉回彈並亮一下
      flash(to, LOOK().tile[map.t[to]]);
      await anim(260, (k) => { const y = -Math.sin(k * Math.PI) * 0.09; t.position.y = y; pawn.position.y = BASE + y; });
    },
    loss() {  // 所在格子閃紅，棋子抖一下
      flash(here, LOOK().hit); rollV = (Math.random() < 0.5 ? -1 : 1) * 0.5;
      const x = at(here)[0];
      anim(360, (k) => { pawn.position.x = x + Math.sin(k * Math.PI * 6) * 0.07 * (1 - k); });
    },
    async intro() {  // 開場：鏡頭從終點沿著這一局的路飛回起點，棋子落下
      free = true; pawn.visible = false; die.visible = false;
      const pts = map.xy.map((_, i) => at(i));
      await anim(3000, (k) => { const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, f = (1 - e) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, w = Math.sin(e * Math.PI);
        overAt(lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u));
        gEye.y -= w * 4.6; gEye.z += w * 0.8; gFov += w * 8;  // 中途壓低，像飛過這座小鎮
        snap(); });
      pawn.visible = true;
      const [x, z] = at(here);
      await anim(420, (k) => pawn.position.set(x, BASE + (1 - back(k)) * 3, z + BACK));
      place(here);
    },
    /** 結算回顧：棋子快步走到第 i 格，插一支小旗（綠＝好、紅＝傷、金＝普通）。不給 ms 就直接擺到起點。 */
    async recall(i, good, ms) {
      if (!ms) { place(i); shot = "walk"; return go(); }
      const a = here, me = ++walk; shot = "walk";
      if (i > a) await anim(ms, (k) => { if (me !== walk) return; const f = lerp(a, i, k), j = Math.min(N - 1, Math.floor(f)), u = f - j, [ax, az] = at(j), [bx, bz] = at(j + 1);
        pawn.position.set(lerp(ax, bx, u), BASE + Math.abs(Math.sin(f * Math.PI)) * 0.25, lerp(az, bz, u) + BACK); });
      if (me !== walk) return;  // 按了「直接看結果」：棋子已經站到最後的位置，別再拉回來
      here = i; pawn.position.y = BASE;
      const [x, z] = at(i), g = K.pin(good), n = (pins[i] = (pins[i] || 0) + 1); g.position.set(x + 0.36 - ((n - 1) % 4) * 0.2, TH / 2, z - 0.36); world.add(g);
      anim(260, (k) => g.scale.setScalar(Math.max(0.01, back(k))));
      flash(i, good === true ? LOOK().good : good === false ? LOOK().hit : LOOK().mid);
    },
    recallEnd(i, win, end) {  // 回顧結束：棋子站到最後的位置，鏡頭繞到低角度，天色換成這個結局的；天氣再動一下就停，不耗電
      endSky = ends[win ? "win" : end] || ends.bust; mood(); walk++; clearTimeout(rested); rested = setTimeout(() => { alive = false; }, 12000);
      const [x, z] = at(i); here = i; pawn.position.set(x, BASE, z + BACK); shot = "end";
      if (win) for (let j = 0; j < 4; j++) setTimeout(() => gain(14), j * 320);
      go();
    },
    /** 拍一張指定尺寸的照片給分享圖卡用（回傳 2D canvas）。同一個工作內畫完就還原，畫面上看不出來。 */
    photo(w, h, party) {
      if (renderer.getContext().isContextLost()) return null;
      const pr = renderer.getPixelRatio(), keep = [eye.clone(), look.clone(), fov, roll], { x, z } = pawn.position;
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h;
      eye.set(x * 0.7, 2.7, z + 4.7); look.set(x * 0.86, 0.02, z + 0.25); fov = 34; roll = 0; applyCam();
      const was = coins.map((m) => [m.visible, m.position.clone(), m.rotation.clone(), m.scale.x]);
      coins.forEach((m, i) => { const a = i * 2.4, r = 0.42 + (i % 5) * 0.17;  // 獲勝：金幣撒在棋子四周
        m.visible = !!party; m.position.set(x + Math.cos(a) * r * 1.25, 0.55 + ((i * 7) % 14) * 0.075, z + Math.sin(a) * r * 0.5); m.rotation.set(1.1 + i, 0, i * 0.8); m.scale.setScalar(1); });
      draw();
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(canvas, 0, 0);
      coins.forEach((m, i) => { const [v, p, r, k] = was[i]; m.visible = v; m.position.copy(p); m.rotation.copy(r); m.scale.setScalar(k); });
      eye.copy(keep[0]); look.copy(keep[1]); [, , fov, roll] = keep; applyCam();
      renderer.setPixelRatio(pr); resize();
      return cv;
    },
    async win() {  // 獲勝：金幣雨＋鏡頭繞棋子一圈
      free = true;
      for (let i = 0; i < 3; i++) setTimeout(() => gain(14), i * 260);
      const p = pawn.position, e0 = eye.clone(), l0 = look.clone(), f0 = fov, a0 = Math.atan2(e0.x - p.x, e0.z - p.z);
      await anim(2600, (k) => { const u = ease(Math.min(1, k * 2)), a = a0 + ease(k) * Math.PI * 2;  // 壓低繞棋子一圈
        eye.set(p.x + Math.sin(a) * 4.6, 2.6, p.z + Math.cos(a) * 4.6).lerpVectors(e0, eye.clone(), u); look.set(p.x, 0.5, p.z).lerpVectors(l0, look.clone(), u); fov = lerp(f0, 36, u); applyCam(); });
      free = false; shot = "land"; go();
    } };
}
/** 平面版：路由 cells() 畫成一排格子；開場用 CSS 讓格子依序出現，走路時每格停一下讓入帳看得到。 */
const plain = { photo: () => null, build() {}, dress() {}, survey() {}, fork() {}, recallEnd() {}, rest() {}, recall: (i, good, ms) => wait(ms || 0), resize() {}, place() {}, idle() {}, skip() {}, gain() {}, loss() {}, async win() {},
  screen() { const r = ($("gm-cells").firstElementChild || $("gm-stage")).getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + scrollY - 4 }; },
  async move(r, onStep) { for (let i = 0; i < r.pays.length; i++) { onStep(i); await wait(CALM ? 0 : 180); } },
  async intro() { const c = $("gm-cells"); c.classList.add("deal"); await wait(900); c.classList.remove("deal"); } };

/* ── 啟動 ──────────────────────────────────────────────────── */
async function init() {
  const [cr, qr, mod, icons, hist] = await Promise.all([
    window.SV_PRE?.cards || fetch("game/cards.json" + SVQ, OPT).catch(() => null),
    window.SV_PRE?.questions || fetch("learn/questions.json" + SVQ, OPT).catch(() => null),
    import("./game-rules.js" + SVQ),
    fetch("game/icons.json" + SVQ, OPT).then((r) => r.json()).catch(() => ({})),  // 載不到就只顯示文字
    fetch("game/history.json" + SVQ, OPT).then((r) => r.json()).catch(() => null),  // 載不到就沒有史實開局
  ]);
  await Promise.all(Object.entries(icons).map(async ([k, svg]) => { const m = new Image(); m.src = "data:image/svg+xml," + encodeURIComponent(svg); try { await m.decode(); ICON[k] = m; } catch { /* 略過這個圖示 */ } }));
  $("gm-roll").innerHTML = `${ic("die")} 擲骰子`; $("gm-hold").innerHTML = `${ic("hold")} 持股`;
  if (!cr?.ok) { $("gm-best").textContent = "遊戲資料載入失敗，請重新整理。"; $("gm-start").disabled = true; return; }
  G = mod; C = C0 = await cr.json(); HIST = hist; if (!HIST) C0.modes = C0.modes.filter((m) => !m.real);
  try { QZ = qr?.ok ? (await qr.json()).themes.flatMap((t) => t.qs) : []; } catch { QZ = []; }  // 沒有題庫時「進修」格不出題

  view = plain;
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  // three.js 等頁面載完、空檔時才抓（不跟首屏搶頻寬），按下開始時若還沒好就等它
  if (gl && !CALM) kick = () => (ready ||= make3d($("gm-canvas"), $("gm-stage"))
    .then((v) => { view = v; document.body.classList.add("has3d"); })
    .catch((e) => { console.warn("3D 棋盤無法啟動，改用平面版", e); }));
  const later = () => setTimeout(kick, 1200);
  if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });

  $("gm-road").insertAdjacentHTML("afterbegin", C.stages.map((g, i) => `<span>${G.ageAt(C, (i * C.rules.len) / C.stages.length)} 歲 ${esc(g.name)}</span>`).join(""));
  $("gm-back").onclick = intro;
  $("gm-hist").onclick = pastLives;
  document.addEventListener("click", (e) => e.target.closest("ol.lb li")?.classList.toggle("open"));  // 名字太長被截斷時，點一下看全名
  $("gm-best").onclick = (e) => { if (e.target.id === "gm-lb") boards(); };
  $("gm-ch").onclick = challengeSheet;
  $("gm-ends").onclick = () => sheet("結局圖鑑", `<p>每走到一種結局，就會留下一個前世記憶，之後重生時有機會抽到。</p>${gallery(record().ends)}`);
  $("gm-mode").onclick = (e) => { const b = e.target.closest("[data-m]"); if (b) { pickMode(b.dataset.m); $("gm-mode").querySelector("[aria-pressed=true]").focus(); } };
  $("gm-resume").onclick = () => start(saved());
  $("gm-quit").onclick = intro;
  $("gm-helpbtn").onclick = $("gm-help2").onclick = help;
  $("gm-setbtn").onclick = $("gm-set2").onclick = settings;
  $("gm-own").onclick = (e) => { if (e.target.closest("button") && !busy) holdings(); };
  $("gm-help-x").onclick = () => $("gm-help").close();
  $("gm-coach-n").onclick = coachStep; $("gm-coach-x").onclick = coachAsk;  // 跳過：問過一次才記成看完
  addEventListener("keydown", (e) => { if (e.key === "Escape" && COACH && !document.body.classList.contains("gopen")) { e.preventDefault(); if (COACH.ask) coachStep(); else coachAsk(); } }, true);  // 比名詞說明的 Esc 先執行，關說明時不會順便跳過引導
  $("gm-help").onclick = (e) => { if (e.target === $("gm-help")) $("gm-help").close(); };  // 點彈窗外面也能關
  $("gm-share").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) shareAct(b.dataset.s); else if (e.target === $("gm-share") || e.target.id === "gs-x") $("gm-share").close(); };
  $("gm-roll").onclick = onRoll;
  $("gm-hold").onclick = () => { if (!busy) holdings(); };
  $("gm-card").onclick = (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.side || b.dataset.o) sfx("click", 0.35);
    if (b.dataset.side) pickSide(+b.dataset.side); else if (b.dataset.o) onOption(b.dataset.o);
    else if (b.matches("[data-why]")) flipWhy(b); };
  $("gm-cb").onkeydown = (e) => { const b = e.target.closest("[data-side]"), k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!b || !k) return; e.preventDefault(); const all = $("gm-cb").querySelectorAll("[data-side]"), n = (+b.dataset.side + k + all.length) % all.length; pickSide(n); all[n].focus(); };
  $("gm-meter").onclick = () => { const st = $("gm-st"); st.hidden = !st.hidden; $("gm-meter").setAttribute("aria-expanded", String(!st.hidden)); hud(true); };
  $("gs-name").onchange = (e) => { const n = G.cleanName(e.target.value); e.target.value = n; store({ ...load(), name: n || undefined }); if (last?.card.run) { last = { ...last, card: { ...last.card, run: G.rename(last.card.run, n) } }; making = null; share(); } };  // 名字在連結裡，改了就要重做圖卡
  $("gm-result").onclick = (e) => { if (e.target.id === "gm-again") { MODE = S.mode; rebirth(); } else if (e.target.id === "gm-goal") { const d = e.target.dataset; takeAim(d.aim || undefined, d.mode || C0.challenges.find((c) => c.id === d.aim)?.mode || S.mode); } else if (e.target.id === "gm-toshare" || e.target.id === "gm-topal") share(); else if (e.target.id === "gm-tolearn") location.href = "learn.html"; };
  $("gm-share").addEventListener("close", () => { if (new URLSearchParams(location.search).has("card")) history.replaceState(null, "", location.pathname); });
  { const f = new URLSearchParams(location.search).get("f"); if (f) { meetPal(f); history.replaceState(null, "", location.pathname); } }  // 朋友的連結
  intro();
  const q = new URLSearchParams(location.search).get("card"), d = q && unpack(q);  // 從 App 內建瀏覽器跳過來：重現同一張圖卡
  if (d) { last = { card: d, ready: async () => { await kick(); view.build(d.map); view.dress(d.look); view.place(d.pos); view.recallEnd(d.pos, d.over === "win", d.end); } }; share(); }
}
init();

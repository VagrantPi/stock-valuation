// 「產業鏈尋寶」畫面與流程（陽春單人版）。規則全在 hunt-rules.js，這裡只負責顯示、輸入、計時、答題與存檔。
import * as R from "./hunt-rules.js?v=202701021437";
import { decide, BOTS } from "./hunt-ai.js?v=202701021437";

const SVQ = window.SV_Q || "";
const $ = (id) => document.getElementById(id);
let view3d = null;  // 3D 桌面（hunt-3d.js）；null＝平面版
let undealt = false;  // 新局的牌還沒發（開場說明關掉後才發，3D 才看得到一張一張翻出來）
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const KEY = "sv.hunt";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };

const get = async (k) => {
  const r = (await window.SV_PRE?.[k]) || (await fetch(`hunt/${k}.json` + SVQ, window.SV_OPT));
  return r.clone().json();
};
const [CFG, CARDS, QS, TERMS] = await Promise.all(["config", "cards", "questions", "terms"].map(get));
const C = R.prepare(CFG, CARDS);
const IND = Object.fromEntries(CFG.industries.map((i) => [i.id, i]));
const TOK = { ...Object.fromEntries(CFG.industries.map((i) => [i.id, i.token])), cash: "現金" };
const TERM = Object.fromEntries(TERMS.map((t) => [t.term, t]));

/** 一局的畫面狀態（和規則狀態 S 一起存檔）：asked 本局問過的題、learned 本局學到的名詞、hint 提示剩幾次、seen 看過的新聞回合 */
let S, U;
let timer = null, deadline = 0, paused = false;

// 代幣外形（設計文件第 7 項 §2）：外形＋產業色＋中間一個字，三重辨識（色盲也分得出來）；描邊墨藍 1.5px
const SHAPE = {
  semi: '<path d="M12 2a10 10 0 0 1 8.66 15H3.34A10 10 0 0 1 12 2z"/>',                       // 晶圓：圓形、底部平邊
  elec: '<path fill="none" d="M8 1.5v3.5M12 1.5v3.5M16 1.5v3.5M8 19v3.5M12 19v3.5M16 19v3.5M1.5 8h3.5M1.5 12h3.5M1.5 16h3.5M19 8h3.5M19 12h3.5M19 16h3.5"/><rect x="5" y="5" width="14" height="14" rx="1.5"/>',  // 零件：方形四邊接腳
  fin: '<path d="M2 9.5 12 3l10 6.5zM4 11h16v8H4zM2 20h20v2H2z"/>',                          // 資金：銀行建築
  mat: '<path d="M12 2.5 22.5 21h-21z"/>',                                                    // 原料：料堆三角形
  cons: '<path d="M1.5 6.5h15l6 5.5-6 5.5h-15z"/>',                                          // 通路：價格吊牌
  bio: '<path d="M9 2.5h6V9h6.5v6H15v6.5H9V15H2.5V9H9z"/>',                                  // 專利：圓角十字（粉紫，不用紅十字）
  cash: '<rect x="1.5" y="5.5" width="21" height="13" rx="2"/><rect x="3.8" y="7.8" width="16.4" height="8.4" rx="1" fill="none"/>',  // 現金：鈔票
};
const TY = { semi: 10.5, fin: 15.5, mat: 15.5, cons: 12, elec: 12, bio: 12, cash: 12 }, TX = { cons: 10 };
/** 代幣圖示。size ≥ 20 才放中間字（小尺寸靠外形＋色）。 */
function icon(k, size = 22) {
  const [bg, fg] = CFG.colors[k];
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><g fill="${bg}" stroke="#1F2A44" stroke-width="1.5" stroke-linejoin="round">${SHAPE[k]}</g>${size >= 20 ? `<text x="${TX[k] || 12}" y="${TY[k]}" fill="${fg}" font-size="9.5" font-weight="700" text-anchor="middle" dominant-baseline="central">${TOK[k][0]}</text>` : ""}</svg>`;
}
/** 成本／付款標籤：圖示＋實付數字（有折扣時原價小字劃掉；折到 0 寫「免」）。 */
function token(k, n, strike) {
  if (n == null) return icon(k, 26);
  return `<span class="tk" title="${TOK[k]} ${n}">${icon(k, 16)}<b>${n === 0 && strike != null ? "免" : n}</b>${strike != null ? `<s>${strike}</s>` : ""}</span>`;
}
const me = () => S.players[0];

// ───────── 開局、存檔 ─────────
/** 新手分局解鎖（SPEC §12）：第 1 局關觀察清單與 AI 浪潮、不計時；第 2 局關 AI 浪潮；第 3 局起完整規則。 */
const OFF = [["watch", "wave"], ["wave"]];
/** 今天的日期（台灣時間），每日挑戰用：例「2026-12-19」。 */
const dayKey = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
/**
 * mode：solo 單人（新手分局解鎖）／daily 每日挑戰（完整規則、同一天大家同牌序）／tut 新手教學／easy・normal・hard 對戰。
 * 對戰一律完整規則、先後手輪流（SPEC §8）。
 */
function newGame(mode = "solo") {
  undealt = true; view3d?.reset();
  const o = load(), n = o.played || 0, seed = (Math.random() * 2 ** 31) | 0, bot = BOTS[mode] ? mode : null;
  if (bot) {
    const k = o.duelN || 0;
    store({ ...o, duelN: k + 1 });
    S = R.newGame(C, { seed, players: 2, first: k % 2 });
    U = { asked: [], learned: [], hint: CFG.hintsPerGame, seen: [], bot, game: 0 };
  } else if (mode === "daily") {
    const d = dayKey();
    S = R.newGame(C, { seed: Number(d.replace(/-/g, "")) * 7919 % 2147483647 });
    U = { asked: [], learned: [], hint: CFG.hintsPerGame, seen: [], daily: d, game: 0 };
  } else if (mode === "tut") {
    S = R.newGame(C, { seed: 1, tutorial: true, decks: TUTD.decks, achs: TUTD.achs, off: TUTD.off });
    U = { asked: [], learned: [], hint: CFG.hintsPerGame, seen: [], untimed: true, tut: true, game: 0 };
  } else {
    S = R.newGame(C, { seed, off: OFF[n] || [] });
    U = { asked: [], learned: [], hint: CFG.hintsPerGame, seen: [], untimed: n === 0, game: n + 1 };
  }
  save();
}
function save() { const o = load(); o.game = S.over ? null : { S, U, v: R.VERSION }; store(o); }

// ───────── 畫面 ─────────
function render() {
  const p = me(), sc = R.score(S, C, p);
  $("ht-round").textContent = `第 ${S.round} ${U.bot ? "輪" : "回合"}`;
  oppBar();
  $("ht-score").innerHTML = `<b>${sc}</b> / ${CFG.winScore} 分`;
  $("ht-achs").innerHTML = S.achs.map((id) => {
    const a = CFG.achievements.list.find((x) => x.id === id), got = p.achs.includes(id), lost = !got && id in S.achTaken;
    return `<button type="button" class="${got ? "got" : lost ? "lost" : ""}" data-ach="${id}" aria-label="成就：${esc(a.name)}，${got ? "已達成" : lost ? "被拿走" : esc(achLabel(a))}"><b>${esc(a.name)}</b><small>${got ? "✓+3" : lost ? "✗" : achProg(a, p)}</small></button>`;
  }).join("");
  let m = "";
  for (const t of [3, 2, 1]) {
    m += `<div class="ht-deck" data-tier="${t}" aria-hidden="true"><b>${TIER[t]}</b><span>剩 ${S.decks[t].length} 張</span></div>`;  // 牌堆：只有桌機顯示
    m += S.market[t].map((id) => (id ? cardHtml(id) : `<div class="ht-card empty">已經沒牌</div>`)).join("");
  }
  $("ht-market").innerHTML = m;
  $("ht-hand").innerHTML = [...C.inds, "cash"].map((k) => {
    const dn = k === "cash" ? 0 : R.discount(C, p, k);  // 折扣：持有這產業幾家，買這產業就少付幾個
    return `<div data-ind="${k}" title="${TOK[k]}${k === "cash" ? "（萬用）" : ""}" aria-label="${TOK[k]} ${p.hand[k]} 個${dn ? `，買這產業少付 ${dn} 個` : ""}">${icon(k, 22)}<span class="n">${p.hand[k]}</span>${dn ? `<b class="dc">−${dn}</b>` : ""}</div>`;
  }).join("");
  const q = U.bot && opp(), mc = (id) => `<span class="mc" data-id="${id}" style="--c:${CFG.colors[C.byId[id].ind][0]}"><b>${esc(C.byId[id].name)}</b><i>${R.cardPts(S, C, id)}</i></span>`;
  $("ht-foe").innerHTML = U.tut && !desk() ? "" : `<div class="seat"><b class="plate${q && S.turn === 1 && !S.over ? " on" : ""}">${esc(q ? botName() : "阿研（教練）")}${q ? `<i>${R.score(S, C, q)} 分</i>` : ""}</b></div>` + (q ? `<div class="fh">${[...C.inds, "cash"].map((k) => {  // 對面（桌機與夠高的手機）：對手的研究點與持有公司
    const dn = k === "cash" ? 0 : R.discount(C, q, k);
    return `<div data-ind="${k}">${icon(k, 18)}<span class="n">${q.hand[k]}</span>${dn ? `<b class="dc">−${dn}</b>` : ""}</div>`;
  }).join("")}</div><div class="fm">${C.inds.map((k) => { const l = q.owned.filter((id) => C.byId[id].ind === k); return `<div>${l.slice(-3).map(mc).join("")}${l.length > 3 ? `<em>+${l.length - 3}</em>` : ""}</div>`; }).join("")}</div>` : "");
  $("ht-mine").innerHTML = C.inds.map((k) => {  // 持有公司（桌機與夠高的手機顯示）：依產業疊放，最多露出 5 張
    const l = p.owned.filter((id) => C.byId[id].ind === k);
    return `<div data-ind="${k}"><small>${IND[k].name.slice(0, 2)}${l.length ? ` ${l.length}` : ""}</small>${l.slice(-5).map((id) => `<span class="mc" data-id="${id}" style="--c:${CFG.colors[k][0]}"><b>${esc(C.byId[id].name)}</b><i>${R.cardPts(S, C, id)}</i></span>`).join("")}${l.length > 5 ? `<em>+${l.length - 5}</em>` : ""}</div>`;
  }).join("");
  $("ht-take").innerHTML = `拿研究點<small>手上 ${R.handCount(p)}/${CFG.handLimit}</small>`;
  $("ht-owned").innerHTML = `持有<small>${p.owned.length} 家</small>`;
  $("ht-watch").hidden = !R.has(S, "watch");
  $("ht-watch").innerHTML = `觀察<small>${p.watch.length}/${CFG.watchLimit}</small>`;
  $("ht-take").disabled = S.over || S.turn !== 0;
  if (sc !== render.sc) { if (render.sc != null) pop($("ht-score")); render.sc = sc; }
  hints(); tutPaint();
  document.body.classList.toggle("ht-3d", !!view3d && !U.tut);
  if (view3d && !U.tut) view3d.sync();
  fitTable();
}
/** 成就進度（小字）：例「2/3」。 */
function achProg(a, p) {
  if (a.anyK) return `${C.inds.filter((k) => R.discount(C, p, k) >= a.n).length}/${a.anyK}`;
  const need = (S.tutorial && a.tutorialNeed) || a.need, all = Object.entries(need);
  return `${all.reduce((n, [k, v]) => n + Math.min(v, R.discount(C, p, k)), 0)}/${all.reduce((n, [, v]) => n + v, 0)}`;
}
function achLabel(a) {
  const need = (S.tutorial && a.tutorialNeed) || a.need;
  return a.label.replace("{n}", a.n ?? Object.values(need)[0]).replace("{k}", a.anyK ?? "");
}
/** 卡片上的成本：顯示扣掉折扣後還要付幾個（有折扣時劃掉原數字）。 */
function costHtml(id, p = me()) {
  const at = R.where(S, id, p), c = R.cost(S, C, id, at?.from === "watch" && at.locked);
  return Object.entries(c).map(([k, v]) => { const d = R.discount(C, p, k), n = Math.max(0, v - d); return token(k, n, d ? v : null); }).join("");
}
const TIER = ["", "一級", "二級", "三級"];
function cardHtml(id) {
  const c = C.byId[id], pts = R.cardPts(S, C, id), can = R.canBuy(S, C, id, me()), up = pts - c.pts;
  return `<button type="button" class="ht-card${can ? " can" : ""}" data-card="${id}" style="--band:${CFG.colors[c.ind][0]}" aria-label="${esc(c.name)}，${IND[c.ind].name}${TIER[c.tier]}，${pts} 分${c.tier >= 2 ? "，買前答一題" : ""}${can ? "，可買" : ""}">
    <span class="hd">${icon(c.ind, 14)}<span>${IND[c.ind].name.slice(0, 2)}・${TIER[c.tier]}</span>${c.tier >= 2 ? `<span class="qz">題</span>` : ""}${can ? `<span class="ok">✓可買</span>` : ""}</span>
    <span class="nm">${esc(c.name)}</span>
    <span class="tags">${costHtml(id)}</span>
    <span class="ft"><small>諧音改編</small><span class="pt${up ? " up" : ""}">${pts}分${up ? `<i>+${up}</i>` : ""}</span></span></button>`;
}

// ───────── 抽屜 ─────────
let onClose = null;
function sheet(html, { full = false, modal = false, close } = {}) {
  const el = $("ht-sheet");
  el.innerHTML = html; el.className = "ht-sheet on" + (full ? " full" : "");
  el.dataset.modal = modal ? "1" : "";
  $("ht-scrim").className = "ht-scrim on";
  onClose = close || null;
  el.scrollTop = 0;
  (el.querySelector("button:not([disabled])") || el).focus?.({ preventScroll: true });
}
function closeSheet() {
  $("ht-sheet").className = "ht-sheet"; $("ht-scrim").className = "ht-scrim";
  const f = onClose; onClose = null; f?.();
}
const isOpen = () => $("ht-sheet").classList.contains("on");
function toast(t, ms = 2200) { const el = $("ht-toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), ms); }
/** 依序顯示一串彈窗（每個是回傳 Promise 的函式）。 */
async function chain(list) { for (const f of list) await f(); }
const ask = (html, btns, opt = {}) => new Promise((res) => {
  sheet(html + `<div class="btns">${btns.map((b, i) => `<button type="button" class="${b.sub ? "sub" : ""}" data-b="${i}">${esc(b.t)}</button>`).join("")}</div>`, { ...opt, modal: true });
  $("ht-sheet").querySelectorAll("[data-b]").forEach((el) => (el.onclick = () => { closeSheet(); res(btns[+el.dataset.b].v); }));
});

// ───────── 計時 ─────────
const timed = () => !S.over && !U.untimed && S.round > CFG.timer.untimedRounds && turnSec() > 0;
function turnSec() { const m = CFG.timer.modes[load().timer || "standard"]; return m ? CFG.timer.turnSec * m : 0; }
function startTurn() {
  clearInterval(timer); paused = false;
  if (U.bot && S.turn !== 0) return;
  clearTimeout(idleT);
  if (!U.tut) idleT = setTimeout(() => { if (S.turn === 0 && !S.over) say("idle", U.bot ? 1 : 0.6); }, U.bot ? 8000 : 15000);
  if (!timed()) { $("ht-sec").textContent = U.tut ? "教學中・不計時" : U.untimed ? "第一局不計時" : S.round <= CFG.timer.untimedRounds && turnSec() ? "前 3 回合不計時" : ""; $("ht-bar").firstChild.style.width = "100%"; return; }
  tip("timer", `從這回合開始，每回合 ${turnSec()} 秒。來不及的話，右上角的設定可以改寬鬆或不限時。`);
  deadline = Date.now() + turnSec() * 1000;
  timer = setInterval(tick, 250); tick();
}
function tick() {
  if (paused) { deadline += 250; return; }
  const left = Math.max(0, deadline - Date.now()), sec = Math.ceil(left / 1000), tot = turnSec() * 1000;
  $("ht-sec").textContent = `剩 ${sec} 秒`;
  for (const el of [$("ht-sec"), $("ht-bar")]) { el.classList.toggle("w10", sec <= 10 && sec > 5); el.classList.toggle("warn", sec <= 5); }
  if ((sec === 10 || sec === 5) && tick.said !== deadline + sec) { tick.said = deadline + sec; $("ht-live").textContent = `剩 ${sec} 秒`; if (sec === 5) beep(988, 0.12); }
  $("ht-bar").firstChild.style.width = (100 * left) / tot + "%";
  if (left <= 0) { clearInterval(timer); timeout(); }
}
function timeout() {
  if (isOpen()) closeSheet();
  const a = R.autoAction(S, C);
  toast(`時間到，阿研幫你拿了${a.inds.map((k) => TOK[k]).join("、")}`);
  act(a);
}
const pause = (on) => { paused = on; };
// 最近動態：只有桌機右欄顯示，留最近 6 筆
let logs = [];
function logAdd(text, who = "me") {
  if (text == null) logs = []; else { logs.push([who, text]); logs = logs.slice(-6); }
  $("ht-log").innerHTML = logs.map(([w, x]) => `<li class="${w}">${esc(x)}</li>`).join("");
  $("ht-log").hidden = !logs.length;
}
function myLine(a, got) {
  if (a.type === "take3") return `你拿了 ${a.inds.map((k) => TOK[k]).join("、")}`;
  if (a.type === "take2") return `你拿了 2 個${TOK[a.ind]}`;
  if (a.type === "watch") return `你把「${C.byId[a.id].name}」放進觀察清單`;
  if (a.type === "buy") return got ? `你買下「${C.byId[a.id].name}」` : `你答錯了，沒買到「${C.byId[a.id].name}」`;
  return "";
}

// ───────── 行動 ─────────
async function act(a, fx) {
  $("ht-tip").hidden = true;  // 玩家動了，上一則提示就收起來（render 會換下一則）
  if (!tutAllow(a)) return { ok: false };
  const r = R.apply(S, C, a);
  if (!r.ok) { toast(r.err); return r; }
  save(); render(); fx?.();
  clearTimeout(idleT);
  const got = a.type === "buy" && me().owned.includes(a.id), big = got && C.byId[a.id].pts >= 3;
  if (got) addDex(a.id);
  { const l = myLine(a, got); if (l) logAdd(l); }
  if (!r.ach) {
    if (U.bot) { if (got) say(big ? "youBig" : "youBuy", big ? 1 : 0.5); }
    else say(got ? (big ? "big" : "buy") : a.type === "buy" ? "miss" : a.type === "watch" ? "watch" : R.handCount(me()) >= CFG.handLimit - 2 ? "limit" : Math.random() < 0.4 ? "take" : "general",
      got || a.type === "buy" ? 0.8 : 0.5);  // 阿研：買到、答錯多半會講，拿研究點時偶爾講一句
  }
  tutEvent("act", a);
  if (r.discard) { pause(true); await discardSheet(r.discard); pause(false); return r; }
  await afterTurn(r);
  return r;
}
/** 回合結束後：成就 → 結算或下一回合（AI 浪潮、新聞） */
async function afterTurn(r, bot = false) {
  clearInterval(timer);
  const list = [];
  if (r.ach && U.tut) { list.push(() => achPopup(r.ach).then(() => tutEvent("ach-close"))); await chain(list); return; }  // 教學局：成就就是終點
  if (r.ach) list.push(() => (bot ? ask(`<h2 id="ht-h">${esc(botName())} 拿走成就「${esc(CFG.achievements.list.find((x) => x.id === r.ach).name)}」</h2><p class="note">成就先達成的人拿走，這張你拿不到了。</p>`, [{ t: "知道了" }]).then(() => say("ach")) : achPopup(r.ach).then(() => say(U.bot ? "lostAch" : "ach"))));
  if (r.over) { list.push(endScreen); await chain(list); return; }
  if (r.wave) list.push(waveShow, () => say("wave"));
  const news = R.has(S, "wave") && CFG.news[S.round];
  if (news && !U.seen.includes(S.round)) { U.seen.push(S.round); save(); list.push(() => newsPopup(news)); }
  await chain(list);
  render();
  if (U.bot && S.turn === 1) return botTurn();
  startTurn();
}

// ───────── 機器人回合：動作條播 1.5 秒（點一下跳過）再執行 ─────────
const botName = () => (U.bot ? BOTS[U.bot].name : "");
const opp = () => S.players[1];
const foeOn = () => $("ht-foe").getClientRects().length > 0 && !!$("ht-foe").firstChild;  // 對面有座位（桌機、夠高的手機）
const oppEl = () => (foeOn() ? $("ht-foe") : $("ht-opp"));
function oppBar() {
  const el = $("ht-opp");
  el.hidden = !U.bot;
  if (!U.bot) return;
  const q = opp(), disc = C.inds.map((k) => [k, R.discount(C, q, k)]).filter(([, n]) => n).map(([k, n]) => token(k, n)).join("");
  el.innerHTML = `<b>${esc(botName())}</b><span class="o-sc">${R.score(S, C, q)}<small> 分</small></span><span class="o-mt">${q.owned.length} 家・研究點 ${R.handCount(q)}</span><span class="o-dc">${disc}</span>`;
  el.classList.toggle("on", S.turn === 1 && !S.over);
}
/** 台詞：對面那個人下方的小泡泡，自動消失、不擋操作。對戰是對手（botLines），單人是阿研講教學小提示（coachLines）。
 *  chance < 1 的閒聊有冷卻：對手 6 秒、阿研 12 秒；同一種台詞輪完一輪才會重複。 */
let sayT = 0, sayAt = 0, idleT = 0;
const talkOn = () => load().talk !== false, bags = {};
function say(kind, chance = 1) {
  if (U.tut || !talkOn() || (!U.bot && !$("ht-tip").hidden)) return;  // 教學局不插話；阿研不跟一次性提示搶
  const lines = U.bot ? CFG.botLines?.[U.bot]?.[kind] : CFG.coachLines?.[kind];
  if (!lines?.length || Math.random() > chance || (chance < 1 && Date.now() - sayAt < (U.bot ? 6000 : 12000))) return;
  sayAt = Date.now();
  const key = (U.bot || "coach") + kind, bag = (bags[key] ||= []);
  if (!bag.length) bag.push(...lines.map((_, i) => i).sort(() => Math.random() - 0.5));
  const text = lines[bag.pop()];
  view3d?.react("nod");
  const el = $("ht-say"), hd = view3d?.headAt?.(), s = foeOn() && $("ht-foe").querySelector(".seat").getBoundingClientRect(),
    o = s || (U.bot ? $("ht-opp") : $("ht-market")).getBoundingClientRect();  // 沒座位的矮手機：阿研的話貼在市場上緣
  el.classList.toggle("side", !!hd); el.style.maxWidth = "";
  if (hd) {  // 3D：浮在他的頭右邊，不蓋住他面前的硬幣
    const left = Math.round(hd.x + hd.r + 12);
    el.style.left = `${left}px`; el.style.top = `${Math.round(Math.max(8, hd.y - hd.r))}px`; el.style.maxWidth = `${Math.max(120, Math.min(440, innerWidth - left - 8))}px`;
  } else if (s) {  // 平面版：排在名牌右邊，不蓋住他面前的研究點
    const pl = $("ht-foe").querySelector(".plate").getBoundingClientRect(), left = Math.round(pl.right + 12);
    el.classList.add("side"); el.style.left = `${left}px`; el.style.top = `${Math.round(pl.top - 3)}px`; el.style.maxWidth = `${Math.max(120, innerWidth - left - 8)}px`;
  } else { el.style.top = `${Math.round(U.bot ? o.bottom + 8 : o.top + 4)}px`; el.style.left = `${Math.round(o.left + 6)}px`; }
  el.innerHTML = `<b>${esc(U.bot ? BOTS[U.bot].name.slice(-2) : "阿研")}</b>${esc(text)}`;
  el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
  clearTimeout(sayT); sayT = setTimeout(() => (el.hidden = true), Math.min(6000, 2200 + [...text].length * 110));  // 長句停久一點
}
const botLine = (k) => { const l = CFG.botLines?.[U.bot]?.[k]; return l?.length ? l[Math.floor(Math.random() * l.length)] : ""; };
function botSays(text) {
  const el = $("ht-botbar");
  el.textContent = text; el.hidden = false;
  return new Promise((res) => {
    const done = () => { clearTimeout(to); el.onclick = null; res(); };
    const to = setTimeout(done, 1500);
    el.onclick = done;
  });
}
function describe(a) {
  const n = botName();
  if (a.type === "take3") return `${n} 拿了 ${a.inds.map((k) => TOK[k]).join("、")}`;
  if (a.type === "take2") return `${n} 拿了 2 個${TOK[a.ind]}`;
  if (a.type === "watch") return `${n} 把「${C.byId[a.id].name}」放進觀察清單`;
  if (a.type === "buy") return C.byId[a.id].tier >= 2 && !a.correct ? `${n} 研究「${C.byId[a.id].name}」失誤，這回合沒買成` : `${n} 買下「${C.byId[a.id].name}」（${R.cardPts(S, C, a.id)} 分）`;
  return `${n} 退回研究點`;
}
async function botTurn() {
  clearInterval(timer); clearTimeout(idleT);
  $("ht-sec").textContent = `${botName()} 思考中…`;
  render();
  let r, talk = null;
  do {
    const a = decide(S, C, BOTS[U.bot]);
    if (a.type === "buy") talk = a.correct === false ? "miss" : C.byId[a.id].pts >= 3 ? "snipe" : "buy";
    else if (a.type === "watch") talk = "watch";
    else if (a.type === "take3" || a.type === "take2") talk = "take";
    logAdd(describe(a), "opp");
    await botSays(describe(a));
    const m = $("ht-market").getBoundingClientRect(), r0 = new DOMRect(m.left + m.width / 2 - 13, m.top, 26, 26);
    const toks = a.type === "take3" ? a.inds : a.type === "take2" ? [a.ind, a.ind] : [];
    const d3 = view3d && !U.tut && foeOn();  // 3D 有座位：硬幣直接落到對面那疊（hunt-3d.js）
    const fx = (a.type === "buy" && a.correct !== false) || a.type === "watch" ? moveFx(a.id, oppEl)
      : toks.length ? (d3 ? null : () => toks.forEach((k, i) => fly(r0, oppEl(), icon(k, 26), "tok", i * 90))) : null;
    if (toks.length || a.type === "buy" || a.type === "watch") view3d?.react("reach");
    r = R.apply(S, C, a);
    if (!r.ok) { console.error("機器人行動不合法", a, r.err); r = R.apply(S, C, R.autoAction(S, C)); }
    save(); render(); fx?.();
  } while (r.discard);
  $("ht-botbar").hidden = true;
  if (talk && !r.ach) say(talk, talk === "take" ? 0.45 : 0.75);
  await afterTurn(r, true);
}

// 拿研究點
function takeSheet() {
  if (U.tut && !tutAllow({ type: "open-take" })) return;
  tutEvent("take-open");
  let sel = [];
  const n3 = R.take3Count(S, C);
  const draw = () => {
    const two = sel.length === 2 && sel[0] === sel[1];
    const okSel = two || (sel.length === n3 && new Set(sel).size === n3);
    sheet(`<h2 id="ht-h">拿研究點</h2><p class="sub2">選 ${n3} 個不同產業各 1 個；或同一產業點兩下拿 2 個（那個產業要剩 ${CFG.take2MinLeft} 個以上）。</p>
      <div class="ht-pick">${C.inds.map((k) => { const on = sel.includes(k);
        return `<button type="button" data-k="${k}" class="${on ? "sel" : ""}${two && on ? " sel2" : ""}" ${S.supply[k] ? "" : "disabled"}>${icon(k, 30)}<span>${TOK[k]}</span><small>${IND[k].name}・剩 ${S.supply[k]}</small></button>`; }).join("")}</div>
      <p class="note">手上 ${R.handCount(me())} / ${CFG.handLimit}，拿完超過要退回。</p>
      <div class="btns"><button type="button" class="sub" id="tk-x">取消</button><button type="button" id="tk-ok" ${okSel ? "" : "disabled"}>確定拿取</button></div>`);
    $("ht-sheet").querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
      const k = b.dataset.k;
      if (sel.length === 1 && sel[0] === k && S.supply[k] >= CFG.take2MinLeft) sel = [k, k];
      else if (sel.includes(k)) sel = sel.filter((x) => x !== k);
      else if (sel.length === 2 && sel[0] === sel[1]) sel = [k];
      else if (sel.length < n3) sel = [...sel, k];
      draw();
    }));
    $("tk-x").onclick = closeSheet;
    $("tk-ok").onclick = () => {
      const from = sel.map((k) => [k, $("ht-sheet").querySelector(`[data-k="${k}"]`).getBoundingClientRect()]);
      closeSheet();
      act(sel.length === 2 && sel[0] === sel[1] ? { type: "take2", ind: sel[0] } : { type: "take3", inds: sel },
        () => view3d && !U.tut ? null : from.forEach(([k, r], i) => { fly(r, $("ht-hand").querySelector(`[data-ind="${k}"]`), token(k, null), "tok", i * 90); setTimeout(() => sfx("chip"), 520 + i * 90); }));  // 3D：籌碼從上面掉下來（hunt-3d.js）
    };
  };
  draw();
}

// 退回
function discardSheet(n) {
  return new Promise((res) => {
    const back = {};
    const draw = () => {
      const p = me(), sum = Object.values(back).reduce((a, b) => a + b, 0);
      sheet(`<h2 id="ht-h">手上最多 ${CFG.handLimit} 個</h2><p class="sub2">挑 ${n} 個放回去（倒數暫停中）。</p>
        ${[...C.inds, "cash"].filter((k) => p.hand[k]).map((k) => `<div class="ht-step">${token(k, null)}<span>${TOK[k]}：手上 ${p.hand[k]}，退 <b>${back[k] || 0}</b></span>
          <button type="button" data-m="${k}" ${back[k] ? "" : "disabled"}>−</button><button type="button" data-p="${k}" ${(back[k] || 0) < p.hand[k] && sum < n ? "" : "disabled"}>＋</button></div>`).join("")}
        <div class="btns"><button type="button" id="dc-ok" ${sum === n ? "" : "disabled"}>放回 ${sum}/${n}</button></div>`, { modal: true });
      $("ht-sheet").querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { back[b.dataset.m]--; draw(); }));
      $("ht-sheet").querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { back[b.dataset.p] = (back[b.dataset.p] || 0) + 1; draw(); }));
      $("dc-ok").onclick = async () => {
        closeSheet();
        const r = R.apply(S, C, { type: "discard", toks: Object.fromEntries(Object.entries(back).filter(([, v]) => v)) });
        save(); render(); await afterTurn(r); res();
      };
    };
    draw();
  });
}

// 公司小卡
function cardInfo(c) {
  return `<dl><dt>一句話</dt><dd>${esc(c.intro)}</dd><dt>主要業務</dt><dd>${esc(c.biz)}</dd><dt>產業鏈位置</dt><dd>${esc(c.chain)}</dd><dt>生活連結</dt><dd>${esc(c.life)}</dd>${c.terms?.length ? `<dt>名詞</dt><dd class="ht-tms">${c.terms.map((x) => `<button type="button" class="tm" data-term="${esc(x)}">${esc(x)}</button>`).join("")}</dd>` : ""}</dl><div class="ht-tmx" hidden></div>`;
}
function cardSheet(id) {
  if (U.tut && !tutAllow({ type: "card", id })) return;
  tutEvent("card", id);
  const c = C.byId[id], at = R.where(S, id), can = R.canBuy(S, C, id), p = me();
  const pr = R.price(S, C, id), pay = Object.entries(pr.pay).map(([k, v]) => token(k, v)).join("") + (pr.cash ? token("cash", pr.cash) : "");
  const canWatch = at?.from === "market" && p.watch.length < CFG.watchLimit;
  sheet(`<h2 id="ht-h">${esc(c.name)}</h2><p class="sub2">${IND[c.ind].name}・${["", "一級", "二級", "三級"][c.tier]}・${R.cardPts(S, C, id)} 分${c.tier >= 2 ? "・買前答一題" : ""}</p>
    ${cardInfo(c)}
    <p>成本：${costHtml(id)}</p>
    <p class="note">${can ? `買下要付：${pay || "免費（折扣抵完）"}` : `還差 ${pr.short} 個研究點（現金可以抵任何產業）。`}${at?.from === "watch" && at.locked && S.wave && c.ind === "semi" ? "　浪潮前就放進觀察清單，維持原價。" : ""}</p>
    <div class="btns">${canWatch ? `<button type="button" class="sub" id="cd-w">加入觀察清單${S.supply.cash ? "（拿 1 現金）" : ""}</button>` : ""}
    <button type="button" id="cd-b" ${can ? "" : "disabled"}>買下</button><button type="button" class="sub" id="cd-x">關閉</button></div>`);
  $("cd-x").onclick = closeSheet;
  if (canWatch) $("cd-w").onclick = () => { const fx = moveFx(id, () => $("ht-watch")); closeSheet(); act({ type: "watch", id }, fx); };
  $("cd-b").onclick = () => { closeSheet(); c.tier >= 2 ? quizFlow(id) : act({ type: "buy", id }, buyFx(id)); };
}
function watchSheet() {
  const p = me();
  sheet(`<h2 id="ht-h">觀察清單 ${p.watch.length}/${CFG.watchLimit}</h2><p class="sub2">點市場上的公司卡，選「加入觀察清單」放進來；之後從這裡買。${R.has(S, "wave") ? "AI 浪潮前放進來的半導體公司維持原價。" : ""}</p>
    ${p.watch.length ? `<div class="ht-market">${p.watch.map((w) => cardHtml(w.id)).join("")}</div>` : `<p class="note">還沒有觀察中的公司。</p>`}
    <div class="btns"><button type="button" class="sub" id="wl-x">關閉</button></div>`);
  $("wl-x").onclick = closeSheet;
  $("ht-sheet").querySelectorAll("[data-card]").forEach((b) => (b.onclick = () => { closeSheet(); if (S.turn === 0) cardSheet(b.dataset.card); }));
}

// 答題：考前閱讀 → 15 秒四選一（先選再確定、一局一次提示）→ 回饋
async function quizFlow(id) {
  pause(true);
  const c = C.byId[id], o = load();
  await ask(`<h2 id="ht-h">${esc(c.name)}・考前閱讀</h2><p class="sub2">答題時看不到小卡喔，讀完再開始。</p>${cardInfo(c)}`, [{ t: "我讀完了，開始答題", v: 1 }], { full: true });
  const q = U.tut ? QS.find((x) => x.id === TUTD.question) : R.pickQuestion(S, QS, id, U.asked, o.wrong || []);
  U.asked.push(q.id);
  const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const tries = U.tut ? (U.tries = (U.tries || 0) + 1) : 0;
  const ans = await quizSheet(q, order, tries);
  const pass = U.tut && tries >= 2 && ans !== q.ans;  // 教學局第二次還答錯：特別放行（設計文件第 8 項 §3.1 B2）
  const correct = ans === q.ans || pass, fx = correct ? buyFx(id) : null;
  const r = R.apply(S, C, { type: "buy", id, correct });
  U.learned = [...new Set([...U.learned, ...q.terms])];
  store({ ...load(), terms: [...new Set([...(load().terms || []), ...q.terms])] });
  const wrong = new Set(o.wrong || []); correct ? wrong.delete(q.id) : wrong.add(q.id);
  store({ ...load(), wrong: [...wrong].slice(-200) });
  if (correct) addDex(id);
  save(); render();
  await feedback(q, ans, order, pass);
  tutEvent("fb-close", ans === q.ans);
  fx?.();
  pause(false);
  if (r.discard) await discardSheet(r.discard); else await afterTurn(r);
}
function quizSheet(q, order, tries = 0) {
  return new Promise((res) => {
    let sel = null, cut = tries >= 2 ? [0, 1, 2, 3].filter((i) => i !== q.ans).slice(0, 2) : [], done = false, t = null;
    let left = U.tut ? CFG.timer.quizSec : CFG.timer.quizSec * (CFG.timer.modes[load().timer || "standard"] || 0);
    const end = (v) => { if (done) return; done = true; clearInterval(t); closeSheet(); res(v); };
    const draw = () => {
      sheet(`<h2 id="ht-h">${esc(q.q)}</h2><p class="sub2" id="qz-sec">${left ? `剩 ${left} 秒` : "不限時"}</p>
        <div class="ht-opts">${order.map((i, j) => `<button type="button" data-o="${i}" class="${sel === i ? "sel" : ""}${cut.includes(i) ? " cut" : ""}" ${cut.includes(i) ? "disabled" : ""}>${"ABCD"[j]}　${esc(q.opts[i])}</button>`).join("")}</div>
        ${cut.length ? `<p class="yan">${esc(pick(CFG.yan.hint))}</p>` : ""}
        <div class="btns"><button type="button" class="sub" id="qz-h" ${U.hint > 0 && !cut.length ? "" : "disabled"}>提示：刪掉兩個錯的（本局剩 ${U.hint} 次）</button>
        <button type="button" id="qz-ok" ${sel == null ? "disabled" : ""}>確定</button></div>`, { full: true, modal: true });
      $("ht-sheet").querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => { sel = +b.dataset.o; draw(); }));
      $("qz-h").onclick = () => { U.hint--; cut = [0, 1, 2, 3].filter((i) => i !== q.ans).sort(() => Math.random() - 0.5).slice(0, 2); if (cut.includes(sel)) sel = null; draw(); };
      $("qz-ok").onclick = () => end(sel);
    };
    draw();
    const go = () => { if (!done && left) t = setInterval(() => { left--; const el = $("qz-sec"); if (el) el.textContent = `剩 ${left} 秒`; if (left <= 0) end(-1); }, 1000); };
    if (U.tut) { const el = $("qz-sec"); if (el && left) el.textContent = `${left} 秒（阿研說完才開始）`; tutEvent("quiz", tries); TUT.quizGo = go; } else go();
  });
}
/** 回饋（和自由之路一致）：答錯停下來讀解說、螢光筆畫完才能按；同一題以前答錯看過就只等一半。答對馬上可以繼續。 */
function feedback(q, ans, order, pass = false) {
  const right = ans === q.ans, o = load(), seen = (o.qread || []).includes(q.id);
  if (!right && !seen) store({ ...o, qread: [...(o.qread || []), q.id].slice(-300) });
  const full = Math.round(Math.min(5000, Math.max(2500, q.explain.length * 90))), ms = right ? 0 : seen ? Math.round(full / 2) : full;
  const line = pick(CFG.yan[right ? "right" : ans === -1 ? "timeout" : "wrong"]);
  const terms = q.terms.map((t) => TERM[t]).filter(Boolean).map((t) => `<li><b>${esc(t.term)}</b>${esc(t.plain)}</li>`).join("");
  return new Promise((res) => {
    sheet(`<h2 id="ht-h" class="ht-res ${right ? "ok" : "bad"}">${right ? "答對了，買下！" : ans === -1 ? "時間到，這回合沒買成" : "答錯了，這回合沒買成"}</h2>
      <p class="yan">${esc(line)}</p>
      <div class="ht-opts">${order.map((i, j) => `<button type="button" disabled class="${i === q.ans ? "right" : i === ans ? "wrong" : ""}">${"ABCD"[j]}　${esc(q.opts[i])}</button>`).join("")}</div>
      <section class="ht-read" style="--rd:${ms || full}ms"><p><mark class="hl">${esc(q.explain)}</mark></p></section>
      ${terms ? `<ul class="ht-terms">${terms}</ul>` : ""}
      ${right ? "" : pass ? `<p class="note">教學局特別放行，正式局答錯不能買喔。</p>` : `<p class="note">研究點都還在你手上，下回合可以再試。</p>`}
      <div class="btns">${ms ? `<button type="button" class="hold" id="fb-ok" disabled style="--rd:${ms}ms">看懂了</button>` : `<button type="button" id="fb-ok">繼續</button>`}</div>`, { full: true, modal: true });
    const b = $("fb-ok");
    tutEvent("fb", { right, pass });
    b.onclick = () => { closeSheet(); res(); };
    if (ms) setTimeout(() => { b.disabled = false; b.classList.remove("hold"); b.focus({ preventScroll: true }); }, ms);
  });
}

// 彈窗
function achPopup(id) {
  const a = CFG.achievements.list.find((x) => x.id === id), need = (S.tutorial && a.tutorialNeed) || a.need;
  const line = a.line.replace("{n}", a.n ?? Object.values(need)[0]).replace("{k}", a.anyK ?? "");
  setTimeout(() => beep(220, 0.09, 0.25), 120);
  setTimeout(() => tutEvent("ach"), 0);
  return ask(`<div class="ht-stamp" aria-hidden="true">達成<b>+${CFG.achievements.points}</b></div><h2 id="ht-h">達成成就：${esc(a.name)}　+${CFG.achievements.points} 分</h2><p class="yan">${esc(line.replace(/^「|」$/g, ""))}</p><p class="note">對應觀念：${esc(a.concept)}</p>`, [{ t: "繼續" }]);
}
function newsPopup(n) {
  pause(true);
  return ask(`<p class="event">${esc(CFG.disclaimer.event)}</p><h2 id="ht-h">${esc(n.title)}</h2><p>${esc(n.body)}</p><p class="yan">${esc(n.yan.replace(/^「|」$/g, ""))}</p>`, [{ t: "知道了" }]).then(() => pause(false));
}
/** AI 浪潮演出（設計文件第 7 項 §5）：研究街半導體研究室亮燈、深藍浪花湧起、阿研驚訝，點一下看效果說明。不用折線圖，避免被讀成真實股價。 */
function waveShow() {
  const T = CFG.wave.text, el = $("ht-wave");
  const house = (k, i) => { const x = 6 + i * 49, lit = k === "semi";
    return `<g class="${lit ? "semi" : ""}" transform="translate(${x} 14)"><path class="hs" d="M0 22 22 4l22 18v50H0z"/><rect class="sign" x="8" y="26" width="28" height="10" rx="2" fill="${CFG.colors[k][0]}"/>${[0, 1, 2].map((j) => `<rect class="win" x="${6 + j * 12}" y="44" width="8" height="10" style="animation-delay:${0.8 + j * 0.3}s"/>`).join("")}</g>`; };
  el.innerHTML = `<p class="tag">【遊戲事件】AI 浪潮（虛構情境）</p>
    <svg class="street" viewBox="0 0 300 90" aria-hidden="true">${C.inds.map(house).join("")}</svg>
    <svg class="wv" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C25 6 50 6 75 22s50 16 75 0 50-16 75 0 50 16 75 0V60H0z"/></svg>
    <h2 id="ht-wh">${esc(T.title)}</h2><p class="sub">${esc(T.sub)}</p><p class="yan">${esc(T.yan)}</p><button type="button">看看發生什麼事</button>`;
  el.hidden = false;
  riser();
  return new Promise((res) => { const b = el.querySelector("button"); b.onclick = () => { el.hidden = true; res(); }; setTimeout(() => b.focus({ preventScroll: true }), 2300); })
    .then(wavePopup).then(() => {
      // 效果：市場上的半導體卡依序跳一下（分數印章已顯示 +n）
      [...document.querySelectorAll("#ht-market [data-card]")].filter((b) => C.byId[b.dataset.card].ind === "semi").forEach((b, i) => setTimeout(() => { pop(b); beep(330, 0.05, 0.12); }, i * 160));
    });
}
function wavePopup() {
  const w = CFG.wave, T = w.text, have = me().owned.some((id) => C.byId[id].ind === "semi");
  return ask(`<p class="event">【遊戲事件】AI 浪潮（虛構情境）</p><h2 id="ht-h">${esc(T.title)}</h2><p>${esc(T.sub)}</p><p class="yan">${esc(T.yan)}</p>
    <ul class="ht-terms"><li>每家半導體公司（已持有的和之後買的）分數：一級 +${w.bonus[1]}、二級 +${w.bonus[2]}、三級 +${w.bonus[3]}</li>
    <li>還沒買的半導體公司，成本多 ${w.extraCost.semi} 個晶圓</li><li>浪潮前就放進觀察清單的，維持原價</li></ul>
    <p class="yan">${esc(have ? T.have : T.none)}</p><p class="note">${esc(T.foot)}</p>`, [{ t: "繼續" }], { full: true });
}
async function duelEnd() {
  const o = load(), res = S.result, rec = { ...(o.duel || {}) }, k = U.bot, r0 = rec[k] || { w: 0, l: 0, d: 0 };
  const win = res.winner === 0, tie = res.winner === null;
  rec[k] = { w: r0.w + (win ? 1 : 0), l: r0.l + (!win && !tie ? 1 : 0), d: r0.d + (tie ? 1 : 0) };
  const unlock = k === "normal" && win && !(r0.w > 0);
  store({ ...o, duel: rec, game: null });
  view3d?.react(win ? "sad" : tie ? "nod" : "cheer");
  const mine = me().achs.map((id) => CFG.achievements.list.find((x) => x.id === id).name), theirs = opp().achs.map((id) => CFG.achievements.list.find((x) => x.id === id).name);
  const v = await ask(`<h2 id="ht-h">${win ? "你贏了！" : tie ? "平手" : `${esc(botName())} 贏了`}</h2>
    <p style="text-align:center;font-size:22px"><b>${res.scores[0]}</b> : ${res.scores[1]}</p>
    <p class="note" style="text-align:center">第 ${res.rounds} 輪結束・同分時公司少的人贏</p>
    <p>你的成就：${mine.map(esc).join("、") || "—"}<br>${esc(botName())}：${theirs.map(esc).join("、") || "—"}</p>
    ${talkOn() ? `<p class="ht-botq"><b>${esc(BOTS[k].name.slice(-2))}</b>${esc(botLine(win ? "lose" : tie ? "tie" : "win"))}</p>` : ""}
    <p>對 ${esc(botName())} 戰績：${rec[k].w} 勝 ${rec[k].l} 敗${rec[k].d ? ` ${rec[k].d} 和` : ""}</p>
    ${unlock ? `<p class="yan">贏過阿衡了！困難的「分析師老K」開放挑戰。</p>` : ""}
    <p class="note">${esc(CFG.disclaimer.end)}</p>`, [{ t: "再來一局", v: "again" }, { t: "換模式", v: "mode", sub: true }], { full: true });
  if (v === "again") { newGame(k); render(); dealNow(); startTurn(); if (S.turn === 1) botTurn(); }
  else home();
}
async function endScreen() {
  clearInterval(timer);
  if (U.bot) return duelEnd();
  const p = me(), res = S.result, o = load(), acc = p.right + p.wrong ? Math.round((100 * p.right) / (p.right + p.wrong)) : null;
  const daily = U.daily, dbest = daily && Math.min(o.daily?.[daily] || Infinity, res.rounds);
  const best = daily ? dbest : o.best && o.best <= res.rounds ? o.best : res.rounds;
  const played = (o.played || 0) + (daily ? 0 : 1), next = daily ? "" : ["", "下一局開放「觀察清單」：先把想買的公司收起來，還能拿 1 個現金。", "下一局開放「AI 浪潮」和產業新聞，就是完整規則了。"][played] || "";
  store({ ...o, best: daily ? o.best : best, played, game: null, ...(daily ? { daily: { ...(o.daily || {}), [daily]: dbest } } : {}) });
  view3d?.react(res.stars === 3 ? "cheer" : "nod");
  const per = C.inds.map((k) => `${IND[k].name} ${R.discount(C, p, k)}`).join("・");
  const terms = U.learned.map((t) => TERM[t]).filter(Boolean).map((t) => `<li><b>${esc(t.term)}</b>${esc(t.plain)}<br><span class="note">${esc(t.analogy)}</span></li>`).join("");
  const v = await ask(`<h2 id="ht-h">${daily ? `每日挑戰 ${daily.slice(5).replace("-", "/")}・` : ""}15 分到手！</h2><div class="ht-stars" aria-label="${res.stars} 顆星">${"★".repeat(res.stars)}${"☆".repeat(3 - res.stars)}</div>
    <p style="text-align:center">用了 <b>${res.rounds}</b> 回合（三星要 ${CFG.stars[0]} 回合內）${best < res.rounds ? `・最佳 ${best} 回合` : "・最佳紀錄！"}</p>
    <p class="yan">${esc(CFG.endLines[res.stars].replace("{r}", res.rounds))}</p>
    <p>答對率 ${acc == null ? "—" : acc + "%"}・持有 ${p.owned.length} 家<br><span class="note">${per}</span></p>
    ${terms ? `<h2 style="font-size:16px;margin-top:14px">這局你學到</h2><ul class="ht-terms">${terms}</ul>` : ""}
    ${next ? `<p class="yan">${esc(next)}</p>` : ""}${daily ? `<p class="note">每日挑戰同一天大家的牌序都一樣，明天會換一副。</p>` : ""}<p class="note">${esc(CFG.disclaimer.end)}</p>`,
    daily ? [{ t: "回首頁", v: "home" }] : [{ t: "再玩一局", v: "again" }, { t: "回首頁", v: "home", sub: true }], { full: true });
  if (v === "again") begin("solo"); else home();
}
const INTRO = [
  "目標：收集公司，拿到 15 分。拿研究點、買下公司，同產業越買越便宜。這局不計時，慢慢來。",
  "這局新開放「觀察清單」：點公司卡可以先收起來，還能拿 1 個現金。",
  "這局新開放「AI 浪潮」：第 12 回合半導體會大漲，之前會有產業新聞。從這局起是完整規則。",
];
function opening() {
  return ask(`<h2 id="ht-h">產業鏈尋寶${U.game > 1 ? `・第 ${U.game} 局` : ""}</h2><p class="yan">${esc(INTRO[U.game - 1] || "先看懂，再出手。目標 15 分。")}</p>
    <p class="note">${esc(CFG.disclaimerShort)}。完整聲明在畫面下方 ⓘ。</p>`, [{ t: "開始" }]);
}
/** 設定（比照自由之路）：分段、每項是按下會亮的選項卡。開著時暫停倒數。 */
function settings() {
  const game = !inHome() && S && !S.over && !U.tut, was = paused, cur = load().timer || "standard";
  pause(true);
  const card = (attr, v, on, t, s, dis = false) => `<button type="button" data-${attr}="${v}" aria-pressed="${on}"${dis ? " disabled" : ""}>${t}<small>${s}</small></button>`;
  const onOff = (on) => (on ? "開著" : "關著");
  sheet(`<h2 id="ht-h">設定</h2>
    <h3>回合倒數</h3><p class="note">每回合的思考時間，前 ${CFG.timer.untimedRounds} 回合不計時。${game && U.untimed ? "這一局不計時，下一局起生效。" : ""}</p>
    <div class="ht-opts c3">${[["standard", "標準", "20 秒"], ["relaxed", "寬鬆", "40 秒"], ["off", "不限時", "慢慢想"]].map(([k, t, s]) => card("timer", k, cur === k, t, s)).join("")}</div>
    <h3>音樂與音效</h3><p class="note">可以分開關，設定記在這台裝置。</p>
    <div class="ht-opts">${card("snd", "music", musicOn(), "音樂", onOff(musicOn()))}${card("snd", "sound", soundOn(), "音效", onOff(soundOn()))}</div>
    <h3>對話</h3><p class="note">對戰時對手偶爾說一句話；單人時阿研偶爾給一句小提示。</p>
    <div class="ht-opts">${card("talk", "on", talkOn(), "說話", "偶爾講一句")}${card("talk", "off", !talkOn(), "安靜", "只做動作")}</div>
    <h3>畫面</h3><p class="note">${still ? "系統開了「減少動態」，只能用平面畫面。" : "手機卡頓或耗電時，可以換成平面。"}</p>
    <div class="ht-opts">${card("view", "3d", viewMode() === "3d" && !still, "3D 桌面", "紙模型、籌碼會動", still)}${card("view", "flat", viewMode() !== "3d" || still, "平面", "最省電")}</div>
    ${game ? `<h3>這一局</h3><button type="button" class="ht-quit" id="st-quit">放棄這局，回首頁</button>` : `<h3>新手教學</h3><p class="note">阿研帶你一步一步玩一局，約 3 分鐘。</p><button type="button" class="ht-quit" id="st-tut">重看新手教學</button>`}
    <div class="btns"><button type="button" id="st-ok">知道了</button></div>`, { close: () => pause(was) });
  const box = $("ht-sheet"), mark = (b) => b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  box.querySelectorAll("[data-timer]").forEach((b) => (b.onclick = () => { store({ ...load(), timer: b.dataset.timer }); mark(b); if (game) toast("下一回合開始生效"); }));
  box.querySelectorAll("[data-snd]").forEach((b) => (b.onclick = () => {
    const k = b.dataset.snd, on = !(k === "music" ? musicOn() : soundOn());
    store({ ...load(), [k]: on }); b.setAttribute("aria-pressed", on); b.querySelector("small").textContent = onOff(on);
    if (k === "music") bgm(); else if (on) sfx("chip", 0.4);
  }));
  box.querySelectorAll("[data-talk]").forEach((b) => (b.onclick = () => { store({ ...load(), talk: b.dataset.talk === "on" }); mark(b); }));
  box.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => {
    const to = b.dataset.view; store({ ...load(), view: to }); mark(b);
    if (to === "3d") start3d(); else stop3d();
  }));
  if ($("st-quit")) $("st-quit").onclick = () => {
    const q = $("st-quit");
    if (!q.classList.contains("warn")) { q.classList.add("warn"); q.textContent = "再按一次確定放棄（這局不會保留）"; return; }
    clearInterval(timer); store({ ...load(), game: null }); onClose = null; closeSheet(); home();
  };
  if ($("st-tut")) $("st-tut").onclick = () => { closeSheet(); leaveIntro(); startTutorial(); };
  $("st-ok").onclick = closeSheet;
}
/** 玩法說明：一頁短的規則重點（完整的一步一步在新手教學）。 */
function rulesSheet() {
  const was = paused, w = CFG.winScore;
  pause(true);
  sheet(`<h2 id="ht-h">玩法說明</h2><ul class="ht-rules">
    <li><b>目標</b>：買下公司拿分數，先到 ${w} 分。對戰時有人到 ${w} 分，就把這一輪走完，分數高的贏。</li>
    <li><b>每回合做一件事</b>：拿研究點、買下一家公司，或把一家公司放進觀察清單。</li>
    <li><b>拿研究點</b>：3 個不同產業各 1 個，或同一個產業 2 個（那個產業要還剩 4 個以上）。手上最多 ${CFG.handLimit} 個。</li>
    <li><b>買公司</b>：付卡上寫的研究點。二、三級公司要先答對一題；答錯這回合就結束，研究點不扣。</li>
    <li><b>折扣</b>：每買下一家某產業的公司，之後買同產業就永久少付 1 個，越買越便宜。</li>
    <li><b>觀察清單</b>：先把想買的公司收起來（最多 ${CFG.watchLimit} 家），只有你能買；還有現金的話，再拿 1 個萬用的現金。</li>
    <li><b>成就</b>：持有公司的產業組合符合成就卡，自動多 3 分。</li>
    <li><b>AI 浪潮</b>：第 ${CFG.wave.round} 回合半導體公司會大漲，之前會有產業新聞提醒。</li>
  </ul><p class="note">單人挑戰前兩局規則比較少：觀察清單第 2 局、AI 浪潮第 3 局才出現。對戰和每日挑戰一律是完整規則。</p>
  <div class="btns">${inHome() ? `<button type="button" class="sub" id="ru-tut">看新手教學</button>` : ""}<button type="button" id="ru-ok">知道了</button></div>`, { close: () => pause(was) });
  $("ru-ok").onclick = closeSheet;
  if ($("ru-tut")) $("ru-tut").onclick = () => { closeSheet(); leaveIntro(); startTutorial(); };
}
/** 遊戲中的 ←：回遊戲首頁，這局存著，首頁可以「接著上一局」。 */
function goHome() {
  if (U.tut) return tutSkip();
  if (U.bot && S.turn === 1 && !S.over) return toast("等對手走完這一步");
  clearInterval(timer); save(); home();
}
function ownedSheet() {
  const p = me();
  sheet(`<h2 id="ht-h">持有公司（${p.owned.length} 家）</h2><p class="sub2">答對 ${p.right}/${p.right + p.wrong} 題</p>${C.inds.map((k) => {
    const list = p.owned.filter((id) => C.byId[id].ind === k);
    return `<p><b>${IND[k].name}</b>（折扣 ${list.length}）：${list.map((id) => `${esc(C.byId[id].name)} ${R.cardPts(S, C, id)}分`).join("、") || "—"}</p>`;
  }).join("")}<div class="btns"><button type="button" class="sub" id="ow-x">關閉</button></div>`);
  $("ow-x").onclick = closeSheet;
}
function achSheet() {
  const p = me();
  sheet(`<h2 id="ht-h">投資成就（每張 ${CFG.achievements.points} 分）</h2>${S.achs.map((id) => {
    const a = CFG.achievements.list.find((x) => x.id === id), need = (S.tutorial && a.tutorialNeed) || a.need;
    const prog = a.anyK ? `${C.inds.filter((k) => R.discount(C, p, k) >= a.n).length}/${a.anyK} 個產業` : Object.entries(need).map(([k, v]) => `${IND[k].name} ${Math.min(v, R.discount(C, p, k))}/${v}`).join("、");
    return `<p><b>${esc(a.name)}</b>：${esc(achLabel(a))}<br><span class="note">${p.achs.includes(id) ? "已達成" : "進度：" + prog}・${esc(a.concept)}</span></p>`;
  }).join("")}<p class="note">一回合最多拿一張。</p><div class="btns"><button type="button" class="sub" id="ac-x">關閉</button></div>`);
  $("ac-x").onclick = closeSheet;
}

// ───────── 音效（提示音用 Web Audio 合成；籌碼與發牌用 Kenney Casino Audio 的 CC0 音檔；選單可關）─────────
let AC;
const soundOn = () => load().sound !== false;
const SFX = {}, sfxAt = {};
let sfxLoading = false;
/** 第一次點畫面才抓音檔（每個 6～8KB），不進預快取。 */
function sfxLoad() {
  if (sfxLoading || !soundOn() || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  sfxLoading = true;
  try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  for (const n of ["chip1", "chip2", "chip3", "pay", "deal"]) fetch(`hunt/sfx/${n}.m4a` + SVQ).then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).then((a) => (SFX[n] = a)).catch(() => {});
}
document.addEventListener("pointerdown", sfxLoad, true);
/** 播一個音檔音效：chip 從三種落下聲隨機挑、音高稍微變化；同一種 45ms 內只播一次。 */
function sfx(name, vol = 0.55) {
  if (!soundOn()) return;
  sfxLoad();
  const t = performance.now(); if (t - (sfxAt[name] || 0) < 45) return; sfxAt[name] = t;
  const b = SFX[name === "chip" ? `chip${1 + Math.floor(Math.random() * 3)}` : name]; if (!b) return;
  tone((a, at) => { const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = vol; s.connect(g).connect(a.destination); s.start(at); });
}

// ───────── 配樂（兩首都是 CC0，來源見 hunt/CREDITS.md）─────────
// 用 <audio loop> 串流（整首解碼會吃掉近 90MB 記憶體）；音量走 Web Audio 的 GainNode，iOS 才調得動。
// 瀏覽器不准沒有手勢就播：第一次點畫面時才開始。音樂和音效分開開關。
const musicOn = () => load().music !== false;
const BGM_VOL = 0.25;
let MAC = null, bgmGain = null, bgmEl = null, bgmWant = "calm";
function bgm(name = bgmWant) {
  bgmWant = name;
  if (!musicOn()) { bgmEl?.pause(); return; }
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;  // 還沒點過畫面：先不建音訊環境（瀏覽器會擋），等第一次點擊
  try {
    MAC ||= new (window.AudioContext || window.webkitAudioContext)();
    if (!bgmGain) { bgmGain = MAC.createGain(); bgmGain.gain.value = 0; bgmGain.connect(MAC.destination); }
    if (!bgmEl || bgmEl.dataset.n !== name) {
      bgmEl?.pause();
      bgmEl = new Audio(`hunt/bgm/${name}.m4a` + SVQ);
      bgmEl.loop = true; bgmEl.preload = "none"; bgmEl.dataset.n = name;  // 真的要播才下載
      MAC.createMediaElementSource(bgmEl).connect(bgmGain);
      bgmGain.gain.setValueAtTime(0, MAC.currentTime);
    }
    if (document.hidden) return;
    MAC.resume?.();
    bgmEl.play().then(() => bgmGain.gain.setTargetAtTime(BGM_VOL, MAC.currentTime, 0.8)).catch(() => {});
  } catch {}
}
document.addEventListener("pointerdown", () => { if (musicOn() && (!bgmEl || bgmEl.paused)) bgm(); }, true);
function tone(fn) { if (!soundOn()) return; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); fn(AC, AC.currentTime); } catch {} }
function beep(f = 880, d = 0.12, v = 0.15) {
  tone((a, t) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); });
}
/** 浪潮的上升音：1.2 秒往上滑。 */
function riser() {
  tone((a, t) => { const o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(180, t + 0.8); o.frequency.exponentialRampToValueAtTime(720, t + 2.0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.1); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 2.2); });
}

// ───────── 一句話提示（每則只出現一次）─────────
function tip(k, text) {
  const o = load(), seen = o.tips || [];
  if (seen.includes(k) || !$("ht-tip").hidden) return;  // 一次只顯示一則，關掉才會出下一則
  store({ ...o, tips: [...seen, k] });
  if (!U.bot) view3d?.react("nod");  // 對面的阿研點點頭
  const el = $("ht-tip");
  el.querySelector("span").textContent = text; el.hidden = false;
}
function hints() {
  if (S.over || U.tut) return;
  const p = me();
  if (!p.owned.length && R.handCount(p) === 0) tip("start", "先按下面「拿研究點」：選 3 種不同的各拿 1 個。");
  if (!p.owned.length && document.querySelector("#ht-market .can")) tip("can", "有公司亮「✓可買」了！點它看看。大一點的公司要先答一題，答案都在公司小卡上。");
  if (p.owned.length === 1) tip("disc", "買下的公司讓這個產業永久「折 1」：之後同產業的公司都少付 1 個，越買越便宜。");
  if (R.handCount(p) >= CFG.handLimit - 2) tip("limit", `研究點最多拿 ${CFG.handLimit} 個，超過要退回。該買就買。`);
  if (R.has(S, "watch") && !p.watch.length) tip("watch", "觀察清單：點公司卡選「加入觀察清單」，先收起來慢慢存，還能拿 1 個現金。");
}

// ───────── 動畫（偏好減少動態時全部略過）─────────
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
function pop(el) { if (!still && el) el.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" }); }
/** 從 from（DOMRect）飛一個 html 到 to 元素，抵達時 to 跳一下。 */
function fly(from, to, html, cls = "", delay = 0) {
  if (still || !from || !to) return pop(to);
  const b = to.getBoundingClientRect(), el = document.createElement("div");
  el.className = "ht-fly " + cls; el.innerHTML = html;
  Object.assign(el.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
  document.body.append(el);
  const dx = b.left + b.width / 2 - (from.left + from.width / 2), dy = b.top + b.height / 2 - (from.top + from.height / 2);
  el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: 0.5 }],
    { duration: 520, delay, easing: "cubic-bezier(.5,0,.3,1)", fill: "both" }).onfinish = () => { el.remove(); pop(to); };
}
/** 卡片從市場飛到 target()，原位置補上的新牌翻出來。要在 apply 之前呼叫（記下位置），回傳 render 後要跑的函式。 */
function moveFx(id, target) {
  const at = R.where(S, id, R.me(S)), r = document.querySelector(`#ht-market [data-card="${id}"]`)?.getBoundingClientRect();
  const html = `<b>${esc(C.byId[id].name)}</b>`, d3 = view3d && !U.tut;
  const theirs = () => target() === $("ht-opp") || target() === $("ht-foe");
  if (d3) view3d.hint(id, theirs() ? "opp" : "me");
  return () => {
    if (d3) return pop(target());
    if (!theirs()) setTimeout(() => sfx("pay"), 80);  // 3D：舊牌往拿走的人那邊離場、新牌從框外飛進來（hunt-3d.js）
    fly(r, target(), html, "card");
    const nid = at?.from === "market" && S.market[at.tier][at.slot], nu = nid && document.querySelector(`#ht-market [data-card="${nid}"]`);
    if (nu && !still) nu.animate([{ opacity: 0, transform: "rotateY(90deg)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 300, easing: "ease-out", fill: "backwards" });
  };
}
/** 買下：卡片飛進持有公司，該產業的「折 +n」亮一下。 */
function buyFx(id) {
  const ind = C.byId[id].ind, f = moveFx(id, () => $("ht-owned"));
  return () => {
    f();
    const cell = $("ht-hand").querySelector(`[data-ind="${ind}"]`);
    if (cell && !still) setTimeout(() => { cell.classList.add("flash"); pop(cell.querySelector(".dc") || cell); setTimeout(() => cell.classList.remove("flash"), 900); }, 450);
  };
}

// ───────── 圖鑑：買過的公司（真實公司名只放這裡）、學過的名詞 ─────────
function addDex(id) { const o = load(); if (!(o.dex || []).includes(id)) store({ ...o, dex: [...(o.dex || []), id] }); }
function dexSheet(tab = "co") {
  return new Promise((res) => {
    const o = load(), dex = o.dex || [], quizzed = o.terms || [], learned = [...new Set([...quizzed, ...(o.seen || [])])];
    const co = C.inds.map((k) => `<h3 class="dx-h">${icon(k, 18)} ${IND[k].name}</h3><div class="dx-grid">${C.cards.filter((c) => c.ind === k).sort((a, b) => a.tier - b.tier)
      .map((c) => dex.includes(c.id) ? `<button type="button" data-dx="${c.id}"><b>${esc(c.name)}</b><small>${TIER[c.tier]}</small></button>` : `<span class="lk">？？？<small>${TIER[c.tier]}</small></span>`).join("")}</div>`).join("");
    const tm = TERMS.map((x) => learned.includes(x.term) ? `<li><b>${esc(x.term)}</b>${quizzed.includes(x.term) ? '<span class="dx-q">答題學到</span>' : ""}${esc(x.plain)}<br><span class="note">${esc(x.analogy)}</span></li>` : `<li class="lk"><b>${esc(x.term)}</b>玩到就會解鎖</li>`).join("");
    sheet(`<h2 id="ht-h">圖鑑</h2><div class="dx-tabs"><button type="button" data-tab="co" class="${tab === "co" ? "on" : ""}">公司 ${dex.length}/${C.cards.length}</button><button type="button" data-tab="tm" class="${tab === "tm" ? "on" : ""}">名詞 ${learned.length}/${TERMS.length}</button></div>
      ${tab === "co" ? `<p class="sub2">買下過的公司會收進來。這裡才看得到真實公司名。</p>${co}` : `<ul class="ht-terms">${tm}</ul>`}
      <div class="btns"><button type="button" class="sub" id="dx-x">關閉</button></div>`, { full: true, close: res });
    $("dx-x").onclick = closeSheet;
    $("ht-sheet").querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { onClose = null; dexSheet(b.dataset.tab).then(res); }));
    $("ht-sheet").querySelectorAll("[data-dx]").forEach((b) => (b.onclick = () => {
      const c = C.byId[b.dataset.dx];
      onClose = null;
      sheet(`<h2 id="ht-h">${esc(c.name)}</h2><p class="sub2">真實公司：<b>${esc(c.real)}</b>（${esc(c.code)}）・${IND[c.ind].name}・${TIER[c.tier]}</p>${cardInfo(c)}
        <p class="note">遊戲裡的名稱是諧音改編，與這家公司沒有合作、授權或背書關係。介紹只寫公開資訊（2026-12 整理），可能不是最新，請以公司公告與公開資訊觀測站為準。</p>
        <div class="btns"><button type="button" class="sub" id="dx-b">回圖鑑</button></div>`, { full: true, close: () => dexSheet("co").then(res) });
      $("dx-b").onclick = closeSheet;
    }));
  });
}

// ───────── 新手教學（設計文件第 8 項：19 步，一步一句、一個動作、一個高亮）─────────
let TUTD = null, TUT = null;
const take = (a, b) => a.type === b.type && (a.type === "take2" ? a.ind === b.ind : [...(a.inds || [])].sort().join() === [...b.inds].sort().join());
function tutSteps() {
  const s = TUTD.script, card = (id) => `#ht-market [data-card="${id}"]`, hand = (k) => `#ht-hand [data-ind="${k}"]`;
  return [
    { say: "我是阿研，帶你用研究點買進看得懂的公司。", btn: "開始" },
    { say: "上面是市場九家公司，下面是你手上的研究點。", tap: true, hl: ["#ht-market", "#ht-hand"] },
    { say: "每回合只能做一件事。先點「拿研究點」吧！", on: "take-open", hl: [".ht-act"], allow: (a) => a.type === "open-take" },
    { say: "選三種不同的：晶圓、原料、專利各一個。", on: "act", allow: (a) => a.type === "open-take" || take(a, s[0]) },
    { say: "拿到了！手上的數字就是你的研究點。", tap: true, hl: [hand("semi"), hand("mat"), hand("bio")] },
    { say: "同一產業剩 4 個以上，可以一次拿 2 個。點晶圓兩下。", on: "act", allow: (a) => a.type === "open-take" || take(a, s[1]), enter: () => takeSheet() },
    { say: "華邦店要 3 個晶圓，我們剛好買得起！點它看看。", on: "card", hl: [card("semi12"), hand("semi")], allow: (a) => a.id === "semi12" },
    { say: "一級公司不用考試，看完小卡就能買下。", on: "act", hl: [card("semi12")], allow: (a) => a.id === "semi12" },
    { say: "買下的公司會永久給你 1 個晶圓折扣。", tap: true, hl: [hand("semi")] },
    { say: "再拿晶圓、原料、資金，準備下一筆。", on: "act", allow: (a) => a.type === "open-take" || take(a, s[3]), enter: () => takeSheet() },
    { say: "看華說：晶圓原本要 1 個，有折扣就免付了！點它買下。", on: "act", hl: [card("elec11")], allow: (a) => a.id === "elec11" },
    { say: "折扣會越積越多，懂得越多買得越省力。", tap: true, hl: [hand("semi"), hand("elec")] },
    { say: "下一個目標：二級的連電。先補晶圓，一次拿 2 個。", on: "act", hl: [card("semi22"), ".ht-act"], allow: (a) => a.type === "open-take" || take(a, s[5]) },
    { say: "二級公司要考一題。點連電→買下，先仔細讀小卡。", on: "quiz", hl: [card("semi22")], allow: (a) => a.id === "semi22", retry: "第二次了，點連電再試一次，我會先幫你刪掉兩個錯的。" },
    { say: "答案就在剛剛的小卡上，15 秒內選一個。", tap: true, top: true, btn: "繼續", retry: "第二次了，我先幫你刪掉兩個錯的。" },
    { say: "卡住可以按提示，刪掉兩個錯的，一局一次。準備好就開始。", tap: true, top: true, btn: "開始作答", leave: () => TUT.quizGo?.() },
    { say: "", on: "fb", quiet: true },
    { say: "答對了！順便記住這個名詞：晶圓代工。", on: "fb-close", top: true, wrong: "沒關係，研究點還在，下回合再試一次。", pass: "這次我示範一下，正解在這裡，記住喔！" },
    { say: "兩家半導體到手，達成晶片信仰者，加 3 分！", on: "ach-close", top: true },
  ];
}
async function startTutorial() {
  bgm("calm");
  TUTD ||= await get("tutorial");
  closeSheet();
  newGame("tut"); render(); dealNow(); startTurn();
  TUT = { i: 0, steps: tutSteps() };
  tutShow();
}
function tutStep() { return TUT?.steps[TUT.i]; }
function tutAllow(a) {
  if (!U?.tut || !TUT) return true;
  const st = tutStep();
  if (st.allow?.(a)) return true;
  if (a.type === "discard") return true;
  toast(`先照阿研說的做：${st.say.replace(/。$/, "")}`);
  return false;
}
/** 教學事件：符合目前這一步要等的事件就前進。fb：答題回饋（答錯走分支）。 */
function tutEvent(ev, data) {
  if (!U?.tut || !TUT) return;
  const st = tutStep();
  if (!st || st.on !== ev) return;
  if (ev === "fb") { TUT.fb = data; return tutNext(); }
  if (ev === "fb-close" && !data && !TUT.fb?.pass) { TUT.retry = true; TUT.i = 13; return tutShow(); }  // 答錯：回到第 14 步，第 8 回合重答
  tutNext();
}
function tutNext() {
  const st = tutStep();
  st?.leave?.();
  TUT.i++;
  if (TUT.i >= TUT.steps.length) return tutDone();
  tutShow();
}
function tutShow() {
  const st = tutStep(), el = $("tut-say");
  let say = st.say;
  if (TUT.retry && st.retry) say = st.retry;
  if (st.on === "fb-close" && TUT.fb) say = TUT.fb.pass ? st.pass : TUT.fb.right ? st.say : st.wrong;
  if (TUT.i === 16) TUT.retry = TUT.retry && !TUT.fb;  // 進入作答後不再用分支台詞
  el.hidden = !!st.quiet;
  el.classList.toggle("top", !!st.top);
  const n = TUT.i + 1, shown = Math.min(19, n > 16 ? n - 1 : n);
  el.querySelector(".pg").textContent = `${shown}／18`;
  el.querySelector("p").textContent = say;
  el.querySelector(".go").hidden = !st.btn; el.querySelector(".go").textContent = st.btn || "";
  el.querySelector("small").textContent = st.tap ? "點畫面任一處繼續" : "";
  document.body.style.setProperty("--tut-h", el.hidden ? "0px" : `${el.offsetHeight + 8}px`);  // 抽屜開著時把內容往下推，不被泡泡蓋住
  $("tut-block").hidden = !(st.tap || st.btn || st.hl);
  $("tut-block").classList.toggle("dim", !!(st.hl || st.btn));
  tutPaint();
  if (st.enter) setTimeout(() => { if (!isOpen()) st.enter(); }, 350);
}
/** 把高亮元件抬到遮罩上面（render 重畫後要重套）。 */
function tutPaint() {
  document.querySelectorAll(".tut-hl").forEach((e) => e.classList.remove("tut-hl", "tut-look"));
  const st = U?.tut && tutStep();
  if (!st || !st.hl) return;
  for (const s of st.hl) document.querySelectorAll(s).forEach((e) => e.classList.add("tut-hl", ...(st.tap ? ["tut-look"] : [])));
}
async function tutDone() {
  const st = { ...load(), tutDone: true, game: null }; store(st);
  TUT = null; $("tut-say").hidden = true; $("tut-block").hidden = true; tutPaint();
  const v = await ask(`<h2 id="ht-h">教學完成！</h2><p class="yan">正式局每回合 20 秒（第一局不計時），觀察清單也等你試試。先看懂，再出手。</p>
    <ul class="ht-terms"><li>拿研究點：三種不同各 1，或同一種 2 個</li><li>買下公司：同產業永久折扣，越買越便宜</li><li>二、三級公司買前答一題，答案都在小卡上</li><li>成就：持有組合達標自動加 3 分</li></ul>`,
    [{ t: "開始第一局", v: "solo" }, { t: "回首頁", v: "home", sub: true }], { full: true });
  U.tut = false;
  if (v === "solo") begin("solo"); else home();
}
async function tutSkip() {
  const v = await ask(`<h2 id="ht-h">跳過教學？</h2><p class="note">之後可以在首頁重看。</p>`, [{ t: "繼續教學", v: "go" }, { t: "跳過", v: "skip", sub: true }]);
  if (v !== "skip") return tutShow();
  store({ ...load(), tutDone: true, game: null });
  TUT = null; $("tut-say").hidden = true; $("tut-block").hidden = true; tutPaint();
  home();
}

// ───────── 事件 ─────────
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-card]");
  if (c && !S.over && !isOpen() && c.closest("main #ht-market")) { if (S.turn !== 0) return toast(`現在是 ${botName()} 的回合`); return cardSheet(c.dataset.card); }
  if (e.target.closest("[data-ach]") && !isOpen()) return achSheet();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-term]"), x = TERM[b?.dataset.term];
  if (!x) return;
  const box = b.closest(".ht-sheet")?.querySelector(".ht-tmx");
  if (!box) return;
  const on = !b.classList.contains("on");
  b.parentElement.querySelectorAll(".tm").forEach((y) => y.classList.remove("on"));
  b.classList.toggle("on", on);
  box.hidden = !on;
  box.innerHTML = on ? `<b>${esc(x.term)}</b>${esc(x.plain)}<br><span class="note">${esc(x.analogy)}</span>` : "";
  const o = load();
  if (on && !(o.seen || []).includes(x.term)) store({ ...o, seen: [...(o.seen || []), x.term] });
});
$("ht-tip").onclick = () => { $("ht-tip").hidden = true; hints(); };
$("tut-block").onclick = () => { const st = tutStep(); if (st?.tap || st?.btn) tutNext(); };
$("tut-say").querySelector(".go").onclick = () => tutNext();
$("tut-say").querySelector(".skip").onclick = () => tutSkip();
$("tut-say").onclick = (e) => { if (e.target.closest("button")) return; const st = tutStep(); if (st?.tap) tutNext(); };
$("ht-take").onclick = () => !S.over && takeSheet();
$("ht-owned").onclick = ownedSheet;
$("ht-mine").onclick = ownedSheet;
$("ht-mine").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ownedSheet(); } };
$("ht-watch").onclick = watchSheet;
$("ht-back").onclick = goHome;
for (const id of ["ht-set", "ht-set2"]) $(id).onclick = settings;
for (const id of ["ht-rules", "ht-rules2"]) $(id).onclick = rulesSheet;
$("ht-info").onclick = () => {
  sheet(`<h2 id="ht-h">聲明</h2><ul class="ht-terms">${CFG.disclaimer.start.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p class="note">音樂：〈Calm Track〉pmiller、〈Apple Cider〉Zane Little Music，皆取自 OpenGameArt.org，CC0 授權。籌碼與發牌音效：Kenney〈Casino Audio〉，CC0 授權。</p><div class="btns"><button type="button" class="sub" id="in-x">關閉</button></div>`);
  $("in-x").onclick = closeSheet;
};
$("ht-scrim").onclick = () => { if (!$("ht-sheet").dataset.modal) closeSheet(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen() && !$("ht-sheet").dataset.modal) closeSheet(); });
document.addEventListener("visibilitychange", () => { if (timed()) pause(document.hidden); if (document.hidden) bgmEl?.pause(); else if (bgmEl) bgm(); });

// ───────── 3D 桌面 ─────────
/** 給 3D 卡面用的資料（和 cardHtml 同一套判斷）。 */
function cardView(id) {
  const c = C.byId[id], p = me(), pts = R.cardPts(S, C, id), at = R.where(S, id, p), cost = R.cost(S, C, id, at?.from === "watch" && at.locked);
  return { id, name: c.name, ind: c.ind, band: CFG.colors[c.ind][0], head: `${IND[c.ind].name.slice(0, 2)}・${TIER[c.tier]}`, quiz: c.tier >= 2,
    can: R.canBuy(S, C, id, p), pts, up: pts - c.pts,
    cost: Object.entries(cost).map(([k, v]) => { const d = R.discount(C, p, k); return [k, Math.max(0, v - d), d ? v : null]; }) };
}
const viewMode = () => load().view || "3d";
const shown = (el) => el.getClientRects().length > 0;  // 手機的持有條只露出每個產業最新的一張
const mcView = (el) => { const id = el.dataset.id, c = C.byId[id]; return { el, v: { id, name: c.name, band: CFG.colors[c.ind][0], pts: R.cardPts(S, C, id) } }; };
/** 發牌（3D 才有動畫；平面版什麼都不做）。 */
function dealNow() { undealt = false; view3d?.deal(); }
/** 桌機：市場＋研究點依左欄大小放大（CSS zoom，點擊位置跟著放大）。手機不放大。 */
const desk = () => innerWidth >= 1000;
let zoomK = 1;
function fitTable() {
  const z = $("ht-zoom"), box = $("ht-table");
  if (!desk()) { if (zoomK !== 1) { zoomK = 1; z.style.removeProperty("--k"); } return; }
  z.style.setProperty("--k", 1);
  const r = z.getBoundingClientRect(), k = Math.max(0.8, Math.min(2.2, (box.clientWidth - 120) / r.width, (box.clientHeight - 110) / r.height));  // 四周留白，桌框不貼邊
  z.style.setProperty("--k", k.toFixed(3));
  if (Math.abs(k - zoomK) > 0.001) { zoomK = k; view3d?.sync(); }
}
addEventListener("resize", () => fitTable());
/** 有 WebGL、沒開「減少動態」、設定不是平面版才載入 three（頁面載完才抓，不跟首屏搶頻寬）。 */
async function start3d() {
  if (view3d || viewMode() !== "3d" || still) return;
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  if (!gl) return;
  try {
    const { mount3d } = await import("./hunt-3d.js" + SVQ);
    view3d = mount3d({
      canvas: $("ht-3d"), shape: SHAPE, colors: CFG.colors, tok: TOK,
      area: () => [$("ht-foe"), $("ht-market"), $("ht-hand"), $("ht-mine")].filter((e) => e.getClientRects().length && e.offsetHeight), pad: () => (desk() ? 22 * zoomK : 14), scale: () => (desk() ? zoomK : 1),
      sfx,
      decks: () => [...$("ht-market").querySelectorAll(".ht-deck")].map((el) => ({ el, v: { t: +el.dataset.tier, tier: TIER[el.dataset.tier], n: S.decks[el.dataset.tier].length } })),
      mine: () => [...$("ht-mine").querySelectorAll(".mc")].filter(shown).map(mcView),
      foe: () => { const el = $("ht-foe").querySelector(".seat"); return el && { el, kind: U.bot || "coach", active: !!U.bot && S.turn === 1 && !S.over }; },
      foeHand: () => (U.bot && foeOn() ? [...$("ht-foe").querySelectorAll(".fh > div")].map((el) => ({ el, v: { k: el.dataset.ind, n: opp().hand[el.dataset.ind], d: el.dataset.ind === "cash" ? 0 : R.discount(C, opp(), el.dataset.ind) } })) : []),
      foeOwned: () => [...$("ht-foe").querySelectorAll(".mc")].filter(shown).map(mcView),
      cards: () => [...$("ht-market").querySelectorAll(".ht-card")].map((el) => ({ el, v: el.dataset.card ? cardView(el.dataset.card) : { empty: true } })),
      hand: () => [...$("ht-hand").children].map((el) => ({ el, v: { k: el.dataset.ind, n: me().hand[el.dataset.ind], d: el.dataset.ind === "cash" ? 0 : R.discount(C, me(), el.dataset.ind) } })),
    });
    if (!undealt) view3d.deal();
    render();
  } catch (e) { console.warn("3D 桌面載入失敗，用平面版", e); view3d = null; document.body.classList.remove("ht-3d"); }
}
function stop3d() { view3d?.destroy(); view3d = null; document.body.classList.remove("ht-3d"); const c = $("ht-3d"); c.replaceWith(c.cloneNode()); render(); }  // 換一張新 canvas，下次切回 3D 才拿得到乾淨的 WebGL context

// ───────── 開始 ─────────
/**
 * 遊戲首頁（比照自由之路的開始畫面）：背景是發好牌的桌面，文字區選玩法、對手，按主按鈕開始。
 * 第一次來（沒玩過、沒看過教學）先問要不要看教學（設計文件第 7 項 §4.1）。
 */
let choice = null;  // 首頁選的玩法與對手
function home() {
  clearInterval(timer); pause(false);
  bgm("calm");
  const o = load();
  if (!S || U.tut || S.over || !o.game) { S = R.newGame(C, { seed: 1, off: ["watch", "wave"] }); U = { asked: [], learned: [], hint: 0, seen: [], untimed: true }; render(); $("ht-sec").textContent = ""; dealNow(); }  // 底圖（有存檔時就用存檔的桌面）
  intro();
  if (!(o.played || 0) && !o.tutDone && !o.askedTut) {
    store({ ...load(), askedTut: true });
    ask(`<h2 id="ht-h">產業鏈尋寶</h2><p class="yan">嗨，我是阿研。要先花 3 分鐘看教學嗎？我一步一步帶你玩一局。</p><p class="note">${esc(CFG.disclaimerShort)}。</p>`,
      [{ t: "看教學", v: "tut" }, { t: "先不用", v: "no", sub: true }]).then((v) => { if (v === "tut") { leaveIntro(); startTutorial(); } });
  }
}
const inHome = () => document.body.classList.contains("ht-home");
function intro() {
  const o = load(), n = o.played || 0, d = dayKey(), db = o.daily?.[d], rec = o.duel || {}, beat = (rec.normal?.w || 0) > 0;
  const saved = !!o.game && S && !S.over && !U.tut;
  choice ||= { mode: o.pick?.mode || "solo", bot: o.pick?.bot || "easy" };
  if (choice.mode === "daily" && !n) choice.mode = "solo";
  if (choice.bot === "hard" && !beat) choice.bot = "normal";
  const tag = (k) => (rec[k] ? `・${rec[k].w} 勝 ${rec[k].l} 敗` : "");
  const modes = [["solo", "單人挑戰", `第 ${n + 1} 局`], ["duel", "對戰機器人", "挑一位對手"], ["daily", "每日挑戰", n ? `${d.slice(5).replace("-", "/")}${db ? `・最佳 ${db} 回合` : ""}` : "玩完第一局開放"]];
  const bots = [["easy", "小安", "簡易"], ["normal", "阿衡", "普通"], ["hard", "老K", beat ? "困難" : "先贏阿衡一次"]];
  const go = choice.mode === "solo" ? `開始第 ${n + 1} 局` : choice.mode === "daily" ? "開始每日挑戰" : `對戰${BOTS[choice.bot].name}`;
  $("ht-intro").innerHTML = `<div class="hi-front">
    <h2 class="hi-title" id="hi-t">產業鏈尋寶<small>用卡牌認識台股六大產業</small></h2>
    <p class="hi-yan"><b>阿研</b>先看懂，再出手。收集研究點、買下公司，先到 ${CFG.winScore} 分。</p>
    <div class="hi-mode" role="group" aria-label="玩法">${modes.map(([k, t, s]) => `<button type="button" data-m="${k}" aria-pressed="${choice.mode === k}"${k === "daily" && !n ? " disabled" : ""}>${t}<small>${esc(s)}</small></button>`).join("")}</div>
    ${choice.mode === "duel" ? `<div class="hi-bots" role="group" aria-label="對手">${bots.map(([k, t, s]) => `<button type="button" data-b="${k}" aria-pressed="${choice.bot === k}"${k === "hard" && !beat ? " disabled" : ""}>${t}<small>${s}${tag(k)}</small></button>`).join("")}</div>` : ""}
    ${saved ? `<button type="button" class="hi-go" id="hi-resume">接著上一局${U.bot ? `（對戰${esc(botName())}）` : ""}</button>` : ""}
    <button type="button" class="hi-go${saved ? " alt" : ""}" id="hi-go">${esc(go)}${saved ? "（重新開始）" : ""}</button>
    <div class="hi-links"><button type="button" id="hi-tut">新手教學${o.tutDone ? "" : "（推薦）"}</button><button type="button" id="hi-dex">圖鑑${n ? ` ${(o.dex || []).length}/${C.cards.length}` : ""}</button>${n ? `<span>已玩 ${n} 局</span>` : ""}</div>
    <p class="hi-disc">${esc(CFG.disclaimerShort)}<button type="button" id="hi-info" aria-label="完整聲明">ⓘ</button></p>
  </div>`;
  if (!inHome()) { document.body.classList.add("ht-home"); $("ht-intro").hidden = false; relayout(); }
}
function leaveIntro() { document.body.classList.remove("ht-home"); $("ht-intro").hidden = true; relayout(); }
/** 首頁進出會改變版面（手機頁首出現／收起），3D 桌面要重新對位。 */
function relayout() { requestAnimationFrame(() => { fitTable(); view3d?.sync(); }); }
/** 接著上一局：從存檔的狀態繼續。 */
function resume() {
  bgm(U.bot ? "cider" : "calm"); render();
  if (U.bot && S.turn === 1) botTurn();
  else if (S.pending) discardSheet(S.pending.discard);  // 退完會自己進下一回合
  else startTurn();
}
$("ht-intro").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.m || b.dataset.b) { if (b.dataset.m) choice.mode = b.dataset.m; else choice.bot = b.dataset.b; store({ ...load(), pick: choice }); intro(); return; }
  if (b.id === "hi-go") { leaveIntro(); begin(choice.mode === "duel" ? choice.bot : choice.mode); }
  if (b.id === "hi-resume") { leaveIntro(); resume(); }
  if (b.id === "hi-tut") { leaveIntro(); startTutorial(); }
  if (b.id === "hi-dex") dexSheet();
  if (b.id === "hi-info") $("ht-info").onclick();
};
async function begin(mode) {
  render.sc = null;
  bgm(BOTS[mode] ? "cider" : "calm");
  newGame(mode); logAdd(null); render();
  if (mode === "solo") await opening();
  else if (mode === "daily") await ask(`<h2 id="ht-h">每日挑戰 ${U.daily.slice(5).replace("-", "/")}</h2><p class="yan">今天大家拿到的牌序都一樣，完整規則，看你幾回合拿到 ${CFG.winScore} 分。</p><p class="note">${esc(CFG.disclaimerShort)}。</p>`, [{ t: "開始" }]);
  else await ask(`<h2 id="ht-h">對戰 ${esc(botName())}</h2><p class="yan">${esc(S.first === 0 ? "你先手。" : `${botName()} 先手。`)}市場和研究點兩人共用，成就先達成的人拿走。有人到 ${CFG.winScore} 分就把這一輪走完，分數高的贏。</p><p class="note">${esc(CFG.disclaimerShort)}。</p>`, [{ t: "開始" }]);
  dealNow();
  say("start");
  if (U.bot && S.turn === 1) return botTurn();
  startTurn();
}
const saved = load().game;
if (saved?.U?.tut) { store({ ...load(), game: null }); startTutorial(); }  // 教學中斷：從頭再帶一次
else if (saved?.v === R.VERSION && saved.S && !saved.S.over) {
  S = saved.S; U = saved.U; render(); home();  // 先停在首頁，按「接著上一局」才繼續
} else home();
if (document.readyState === "complete") start3d(); else addEventListener("load", () => start3d(), { once: true });

// 「產業鏈尋寶」畫面與流程（陽春單人版）。規則全在 hunt-rules.js，這裡只負責顯示、輸入、計時、答題與存檔。
import * as R from "./hunt-rules.js";

const SVQ = window.SV_Q || "";
const $ = (id) => document.getElementById(id);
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

function token(k, n, strike) {
  const [bg, fg] = CFG.colors[k];
  return `<span class="tk" style="background:${bg};color:${fg}" title="${TOK[k]}">${strike != null ? `<s>${strike}</s>` : ""}${TOK[k][0]}${n != null ? n : ""}</span>`;
}
const me = () => S.players[0];

// ───────── 開局、存檔 ─────────
function newGame() {
  S = R.newGame(C, { seed: (Math.random() * 2 ** 31) | 0 });
  U = { asked: [], learned: [], hint: CFG.hintsPerGame, seen: [] };
  save();
}
function save() { const o = load(); o.game = S.over ? null : { S, U, v: R.VERSION }; store(o); }

// ───────── 畫面 ─────────
function render() {
  const p = me(), sc = R.score(S, C, p);
  $("ht-round").textContent = `第 ${S.round} 回合`;
  $("ht-score").innerHTML = `<b>${sc}</b> / ${CFG.winScore} 分`;
  $("ht-achs").innerHTML = S.achs.map((id) => {
    const a = CFG.achievements.list.find((x) => x.id === id), got = p.achs.includes(id);
    return `<button type="button" class="${got ? "got" : ""}" data-ach="${id}"><b>${esc(a.name)}</b>${got ? "已達成 +3" : esc(achLabel(a))}</button>`;
  }).join("");
  let m = "";
  for (const t of [3, 2, 1]) {
    m += `<div class="ht-tier">${["", "一級・小型公司（不用答題）", "二級・中型公司（買前答一題）", "三級・產業龍頭（買前答一題）"][t]}</div>`;
    m += S.market[t].map((id) => (id ? cardHtml(id) : `<div class="ht-card empty">已經沒牌</div>`)).join("");
  }
  $("ht-market").innerHTML = m;
  $("ht-hand").innerHTML = [...C.inds, "cash"].map((k) => {
    const [bg, fg] = CFG.colors[k], d = k === "cash" ? "萬用" : `折 +${R.discount(C, p, k)}`;
    return `<div style="background:${bg};color:${fg}" data-ind="${k}"><span class="lb">${TOK[k]}</span><span class="n">${p.hand[k]}</span><span class="d">${d}</span></div>`;
  }).join("");
  $("ht-meta").innerHTML = `<span>手上 ${R.handCount(p)} / ${CFG.handLimit}</span><span>持有 ${p.owned.length} 家・答對 ${p.right}/${p.right + p.wrong}</span>`;
  $("ht-watch").innerHTML = `觀察清單 ${p.watch.length}/${CFG.watchLimit}` + p.watch.map((w) => `<button type="button" data-card="${w.id}">${esc(C.byId[w.id].name)}${w.locked && S.wave && C.byId[w.id].ind === "semi" ? "（原價）" : ""}</button>`).join("");
  $("ht-take").disabled = S.over;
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
function cardHtml(id) {
  const c = C.byId[id], pts = R.cardPts(S, C, id), can = R.canBuy(S, C, id);
  return `<button type="button" class="ht-card${can ? " can" : ""}${c.tier >= 2 ? " quiz" : ""}" data-card="${id}">
    <span class="nm">${esc(c.name)}</span><span class="ind">${IND[c.ind].name}</span>
    <span class="pt${pts > c.pts ? " up" : ""}">${pts}</span>${can ? `<span class="ok">✓可買</span>` : ""}
    <span class="tags">${costHtml(id)}</span>${c.tier >= 2 ? `<span class="q">題</span>` : ""}</button>`;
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
const timed = () => !S.over && S.round > CFG.timer.untimedRounds && turnSec() > 0;
function turnSec() { const m = CFG.timer.modes[load().timer || "standard"]; return m ? CFG.timer.turnSec * m : 0; }
function startTurn() {
  clearInterval(timer); paused = false;
  if (!timed()) { $("ht-sec").textContent = S.round <= CFG.timer.untimedRounds && turnSec() ? "前 3 回合不計時" : ""; $("ht-bar").firstChild.style.width = "100%"; return; }
  deadline = Date.now() + turnSec() * 1000;
  timer = setInterval(tick, 250); tick();
}
function tick() {
  if (paused) { deadline += 250; return; }
  const left = Math.max(0, deadline - Date.now()), sec = Math.ceil(left / 1000), tot = turnSec() * 1000;
  $("ht-sec").textContent = `剩 ${sec} 秒`;
  $("ht-sec").classList.toggle("warn", sec <= 5); $("ht-bar").classList.toggle("warn", sec <= 5);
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

// ───────── 行動 ─────────
async function act(a) {
  const r = R.apply(S, C, a);
  if (!r.ok) { toast(r.err); return r; }
  save(); render();
  if (r.discard) { pause(true); await discardSheet(r.discard); pause(false); return r; }
  await afterTurn(r);
  return r;
}
/** 回合結束後：成就 → 結算或下一回合（AI 浪潮、新聞） */
async function afterTurn(r) {
  clearInterval(timer);
  const list = [];
  if (r.ach) list.push(() => achPopup(r.ach));
  if (r.over) { list.push(endScreen); await chain(list); return; }
  if (r.wave) list.push(wavePopup);
  const news = CFG.news[S.round];
  if (news && !U.seen.includes(S.round)) { U.seen.push(S.round); save(); list.push(() => newsPopup(news)); }
  await chain(list);
  render(); startTurn();
}

// 拿研究點
function takeSheet() {
  let sel = [];
  const n3 = R.take3Count(S, C);
  const draw = () => {
    const two = sel.length === 2 && sel[0] === sel[1];
    const okSel = two || (sel.length === n3 && new Set(sel).size === n3);
    sheet(`<h2 id="ht-h">拿研究點</h2><p class="sub2">選 ${n3} 個不同產業各 1 個；或同一產業點兩下拿 2 個（那個產業要剩 ${CFG.take2MinLeft} 個以上）。</p>
      <div class="ht-pick">${C.inds.map((k) => { const [bg, fg] = CFG.colors[k], on = sel.includes(k);
        return `<button type="button" data-k="${k}" style="background:${bg};color:${fg}" class="${on ? "sel" : ""}${two && on ? " sel2" : ""}" ${S.supply[k] ? "" : "disabled"}>${TOK[k]}<small>${IND[k].name}・剩 ${S.supply[k]}</small></button>`; }).join("")}</div>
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
    $("tk-ok").onclick = () => { closeSheet(); act(sel.length === 2 && sel[0] === sel[1] ? { type: "take2", ind: sel[0] } : { type: "take3", inds: sel }); };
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
  return `<dl><dt>一句話</dt><dd>${esc(c.intro)}</dd><dt>主要業務</dt><dd>${esc(c.biz)}</dd><dt>產業鏈位置</dt><dd>${esc(c.chain)}</dd><dt>生活連結</dt><dd>${esc(c.life)}</dd></dl>`;
}
function cardSheet(id) {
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
  if (canWatch) $("cd-w").onclick = () => { closeSheet(); act({ type: "watch", id }); };
  $("cd-b").onclick = () => { closeSheet(); c.tier >= 2 ? quizFlow(id) : act({ type: "buy", id }); };
}

// 答題：考前閱讀 → 15 秒四選一（先選再確定、一局一次提示）→ 回饋
async function quizFlow(id) {
  pause(true);
  const c = C.byId[id], o = load();
  await ask(`<h2 id="ht-h">${esc(c.name)}・考前閱讀</h2><p class="sub2">答題時看不到小卡喔，讀完再開始。</p>${cardInfo(c)}`, [{ t: "我讀完了，開始答題", v: 1 }], { full: true });
  const q = R.pickQuestion(S, QS, id, U.asked, o.wrong || []);
  U.asked.push(q.id);
  const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const ans = await quizSheet(q, order);
  const correct = ans === q.ans;
  const r = R.apply(S, C, { type: "buy", id, correct });
  U.learned = [...new Set([...U.learned, ...q.terms])];
  const wrong = new Set(o.wrong || []); correct ? wrong.delete(q.id) : wrong.add(q.id);
  store({ ...load(), wrong: [...wrong].slice(-200) });
  save(); render();
  await feedback(q, ans, order);
  pause(false);
  if (r.discard) await discardSheet(r.discard); else await afterTurn(r);
}
function quizSheet(q, order) {
  return new Promise((res) => {
    let sel = null, cut = [], left = CFG.timer.quizSec * (CFG.timer.modes[load().timer || "standard"] || 0), done = false;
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
    const t = left ? setInterval(() => { left--; const el = $("qz-sec"); if (el) el.textContent = `剩 ${left} 秒`; if (left <= 0) end(-1); }, 1000) : null;
  });
}
/** 回饋（和自由之路一致）：答錯停下來讀解說、螢光筆畫完才能按；同一題以前答錯看過就只等一半。答對馬上可以繼續。 */
function feedback(q, ans, order) {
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
      ${right ? "" : `<p class="note">研究點都還在你手上，下回合可以再試。</p>`}
      <div class="btns">${ms ? `<button type="button" class="hold" id="fb-ok" disabled style="--rd:${ms}ms">看懂了</button>` : `<button type="button" id="fb-ok">繼續</button>`}</div>`, { full: true, modal: true });
    const b = $("fb-ok");
    b.onclick = () => { closeSheet(); res(); };
    if (ms) setTimeout(() => { b.disabled = false; b.classList.remove("hold"); b.focus({ preventScroll: true }); }, ms);
  });
}

// 彈窗
function achPopup(id) {
  const a = CFG.achievements.list.find((x) => x.id === id), need = (S.tutorial && a.tutorialNeed) || a.need;
  const line = a.line.replace("{n}", a.n ?? Object.values(need)[0]).replace("{k}", a.anyK ?? "");
  return ask(`<h2 id="ht-h">達成成就：${esc(a.name)}　+${CFG.achievements.points} 分</h2><p class="yan">${esc(line.replace(/^「|」$/g, ""))}</p><p class="note">對應觀念：${esc(a.concept)}</p>`, [{ t: "繼續" }]);
}
function newsPopup(n) {
  pause(true);
  return ask(`<p class="event">${esc(CFG.disclaimer.event)}</p><h2 id="ht-h">${esc(n.title)}</h2><p>${esc(n.body)}</p><p class="yan">${esc(n.yan.replace(/^「|」$/g, ""))}</p>`, [{ t: "知道了" }]).then(() => pause(false));
}
function wavePopup() {
  const w = CFG.wave, T = w.text, have = me().owned.some((id) => C.byId[id].ind === "semi");
  return ask(`<p class="event">【遊戲事件】AI 浪潮（虛構情境）</p><h2 id="ht-h">${esc(T.title)}</h2><p>${esc(T.sub)}</p><p class="yan">${esc(T.yan)}</p>
    <ul class="ht-terms"><li>每家半導體公司（已持有的和之後買的）分數：一級 +${w.bonus[1]}、二級 +${w.bonus[2]}、三級 +${w.bonus[3]}</li>
    <li>還沒買的半導體公司，成本多 ${w.extraCost.semi} 個晶圓</li><li>浪潮前就放進觀察清單的，維持原價</li></ul>
    <p class="yan">${esc(have ? T.have : T.none)}</p><p class="note">${esc(T.foot)}</p>`, [{ t: "繼續" }], { full: true });
}
async function endScreen() {
  clearInterval(timer);
  const p = me(), res = S.result, o = load(), acc = p.right + p.wrong ? Math.round((100 * p.right) / (p.right + p.wrong)) : null;
  const best = o.best && o.best <= res.rounds ? o.best : res.rounds;
  store({ ...o, best, game: null });
  const per = C.inds.map((k) => `${IND[k].name} ${R.discount(C, p, k)}`).join("・");
  const terms = U.learned.map((t) => TERM[t]).filter(Boolean).map((t) => `<li><b>${esc(t.term)}</b>${esc(t.plain)}<br><span class="note">${esc(t.analogy)}</span></li>`).join("");
  const v = await ask(`<h2 id="ht-h">15 分到手！</h2><div class="ht-stars" aria-label="${res.stars} 顆星">${"★".repeat(res.stars)}${"☆".repeat(3 - res.stars)}</div>
    <p style="text-align:center">用了 <b>${res.rounds}</b> 回合（三星要 ${CFG.stars[0]} 回合內）${best < res.rounds ? `・最佳 ${best} 回合` : "・最佳紀錄！"}</p>
    <p class="yan">${esc(CFG.endLines[res.stars].replace("{r}", res.rounds))}</p>
    <p>答對率 ${acc == null ? "—" : acc + "%"}・持有 ${p.owned.length} 家<br><span class="note">${per}</span></p>
    ${terms ? `<h2 style="font-size:16px;margin-top:14px">這局你學到</h2><ul class="ht-terms">${terms}</ul>` : ""}
    <p class="note">${esc(CFG.disclaimer.end)}</p>`, [{ t: "再玩一局", v: "again" }], { full: true });
  if (v === "again") { newGame(); render(); await opening(); startTurn(); }
}
function opening() {
  return ask(`<h2 id="ht-h">產業鏈尋寶</h2>${CFG.opening.map((t) => `<p class="yan">${esc(t)}</p>`).join("")}
    <ul class="ht-terms">${CFG.disclaimer.start.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`, [{ t: "我了解，開始" }], { full: true });
}
function menu() {
  pause(true);
  const cur = load().timer || "standard";
  ask(`<h2 id="ht-h">選單</h2><p class="note">回合倒數：${{ standard: "標準（20 秒）", relaxed: "寬鬆（40 秒）", off: "不限時" }[cur]}</p>`, [
    { t: "繼續玩", v: "go" }, { t: "倒數：標準", v: "standard", sub: true }, { t: "倒數：寬鬆", v: "relaxed", sub: true }, { t: "不限時", v: "off", sub: true }, { t: "放棄這局，重新開始", v: "new", sub: true },
  ]).then(async (v) => {
    if (["standard", "relaxed", "off"].includes(v)) { store({ ...load(), timer: v }); toast("下一回合開始生效"); }
    if (v === "new") { newGame(); render(); startTurn(); return; }
    pause(false);
  });
}
function ownedSheet() {
  const p = me();
  sheet(`<h2 id="ht-h">持有公司（${p.owned.length} 家）</h2>${C.inds.map((k) => {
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

// ───────── 事件 ─────────
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-card]");
  if (c && !S.over && !isOpen()) return cardSheet(c.dataset.card);
  if (e.target.closest("[data-ach]") && !isOpen()) return achSheet();
});
$("ht-take").onclick = () => !S.over && takeSheet();
$("ht-owned").onclick = ownedSheet;
$("ht-menu").onclick = menu;
$("ht-info").onclick = () => {
  sheet(`<h2 id="ht-h">聲明</h2><ul class="ht-terms">${CFG.disclaimer.start.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><div class="btns"><button type="button" class="sub" id="in-x">關閉</button></div>`);
  $("in-x").onclick = closeSheet;
};
$("ht-scrim").onclick = () => { if (!$("ht-sheet").dataset.modal) closeSheet(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen() && !$("ht-sheet").dataset.modal) closeSheet(); });
document.addEventListener("visibilitychange", () => { if (timed()) pause(document.hidden); });

// ───────── 開始 ─────────
const saved = load().game;
if (saved?.v === R.VERSION && saved.S && !saved.S.over) { S = saved.S; U = saved.U; render(); toast("接著上一局玩"); }
else { newGame(); render(); await opening(); }
if (S.pending) discardSheet(S.pending.discard);  // 退完會自己進下一回合
else startTurn();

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
const gq = (k) => (typeof Q === "function" ? Q(k) : "");  // glossary.js 的「?」名詞說明

// 格子種類的顏色、名稱與圖示。這些顏色只用在桌遊，和估值／漲跌的顏色語意無關。
const TC = { start: "#E7EEE8", goal: "#E2C384", calm: "#7D8F86", opp: "#C9A35B", want: "#B58BB0", shock: "#E58A8C", market: "#8FB3C9", quiz: "#86C9A6", repay: "#E58A8C", hold: "#C9A35B" };
const TAG = { start: "起點", goal: "終點", calm: "平安", opp: "機會", want: "誘惑", shock: "意外", market: "市場", quiz: "進修", repay: "卡債", hold: "持股" };
const ICON = { start: "🚩", goal: "🏁", calm: "☕", opp: "💰", want: "🛍️", shock: "⚡", market: "📈", quiz: "🎓", repay: "💳", hold: "💼" };

let G, C, QZ = [], S = null, view = null, kick = () => null, ready = null, busy = false;
const shown = { cash: 0, pas: 0, mood: 3 };  // 畫面上目前顯示的數字（用來算要播什麼特效）
const fmt = (n) => G.fmt(n), sign = (n) => (n >= 0 ? "+" : "−") + fmt(Math.abs(n));
const A = (id) => C.assets.find((x) => x.id === id);

function show(id) { for (const k of ["gm-intro", "gm-play", "gm-result"]) $(k).hidden = k !== id; }
function save() { const o = load(); o.s = S && !S.over ? S : null; store(o); }
const saved = () => { const s = load().s; return s && s.v === G.VERSION ? s : null; };  // 舊版規則的存檔直接不用

/* ── 開始畫面 ──────────────────────────────────────────────── */
function intro() {
  closeCard(); view?.idle(false);
  const o = load();
  $("gm-resume").hidden = !saved();
  $("gm-best").textContent = o.best?.age ? `最佳紀錄：${o.best.age} 歲財務自由` : o.best?.pct ? `最佳紀錄：被動收入達到支出的 ${o.best.pct}%` : "";
  show("gm-intro");
}
async function start(old) {
  $("gm-start").disabled = true;
  await kick();
  $("gm-start").disabled = false;
  S = old || G.newGame(C);
  busy = true; $("gm-roll").disabled = true;
  document.body.classList.remove("gm-bust");
  show("gm-play");
  $("gm-st").hidden = true; $("gm-meter").setAttribute("aria-expanded", "false");
  shown.cash = S.cash; shown.pas = G.passive(S); shown.mood = S.mood;
  view.build(S.map); cells(); hud(true); view.resize(); view.place(S.pos);
  $("gm-die").textContent = ""; $("gm-msg").textContent = old ? "接著上次的進度。" : "按「擲骰子」開始。每走一格過一季，領一次結餘。";
  if (!old) await opening();
  next();
}
/** 開場：棋盤組裝起來＋「25 歲，出發」字樣。點一下可跳過；「減少動態」時不播。 */
async function opening() {
  if (CALM) return;
  const t = $("gm-title"), play = $("gm-play");
  t.textContent = `${C.start.age} 歲，出發`;
  play.classList.add("enter");
  const skip = () => view.skip();
  play.addEventListener("pointerdown", skip, { once: true });
  await view.intro();
  await banner(900);
  play.removeEventListener("pointerdown", skip);
  play.classList.remove("enter");
}

/** 棋盤中央浮出一行大字（開場、進入新的人生階段）。 */
async function banner(ms) { const t = $("gm-title"); t.classList.add("on"); await wait(ms); t.classList.remove("on"); }

/* ── 狀態列、特效與收支表 ───────────────────────────────────── */
function hud(quiet) {
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), n = G.net(S, C);
  $("gm-age").textContent = Math.floor(G.age(S, C));
  const stg = G.stage(S, C);
  $("gm-stg").textContent = C.stages[stg].name;
  [...$("gm-road").children].forEach((el, i) => el.classList.toggle("on", i <= stg));
  $("gm-dot").style.left = (100 * S.steps) / C.rules.len + "%";
  $("gm-pas").textContent = fmt(pas); $("gm-exp").textContent = fmt(exp);
  $("gm-pct").textContent = `${pct}%　${$("gm-st").hidden ? "看收支表" : "收起"}`;
  $("gm-fill").style.width = Math.min(100, pct) + "%";
  $("gm-net").textContent = `每月結餘 ${sign(n)}`;
  $("gm-hold").hidden = !G.held(S).length;
  const md = $("gm-mood");  // 心情：實心是有的、空心是沒有的；剩 1 顆變紅
  md.innerHTML = "♥".repeat(S.mood) + `<i>${"♥".repeat(5 - S.mood)}</i>`; md.setAttribute("aria-label", `心情 ${S.mood} 顆，滿分 5 顆`);
  md.classList.toggle("low", S.mood <= 1);
  if (S.mood !== shown.mood && !quiet && !CALM) { md.classList.remove("pop"); void md.offsetWidth; md.classList.add("pop"); }
  shown.mood = S.mood;
  const dc = S.cash - shown.cash, dp = Math.round(pas - shown.pas);
  if (quiet || CALM) $("gm-cash").textContent = fmt(S.cash);
  else {
    if (Math.abs(dc) >= 1) { count($("gm-cash"), shown.cash, S.cash); fly($("gm-cash"), sign(dc), dc > 0, true); dc > 0 ? view.gain() : view.loss(); navigator.vibrate?.(dc > 0 ? 12 : [25, 40, 25]); }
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
/** 棋子每走一格：現金跟著加，棋子上方跳出這一季入帳多少（讓人看到「走一格領一次」）。 */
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
  if (p.c > 0) view.gain(3);
}
function statement() {
  const own = G.held(S), row = (k, v, sub) => `<dt>${esc(k)}${sub ? `<small>${esc(sub)}</small>` : ""}</dt><dd>${v}</dd>`;
  const cp = G.cardPay(S, C);
  $("gm-st").innerHTML = `
    <h3>每月收入</h3><dl>${row("薪水", fmt(S.salary), "要上班才有")}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(h.n * S.px[id].income), "被動收入：不用工作也會進來")).join("") || row("被動收入", "0", "還沒有會幫你賺錢的資產")}</dl>
    <h3>每月支出</h3><dl>${row("生活費", fmt(S.base))}
      ${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay), `還剩 ${l.left} 個月`)).join("")}
      ${cp ? row("卡債利息", fmt(cp), `欠 ${fmt(S.card)} 元，年利率 ${Math.round(C.rules.cardRate * 100)}%`) : ""}</dl>
    <dl class="tot">${row("每月結餘（收入 − 支出）", sign(G.net(S, C)))}</dl>
    ${S.perks.length ? `<h3>投資自己得到的好處</h3><dl>${S.perks.map((k) => row(C.perks[k], "✓")).join("")}</dl>` : ""}
    <h3>資產（你擁有的）</h3><dl>${row("現金", fmt(S.cash))}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(G.worth(S, id)), h.loan ? `已扣掉房貸 ${fmt(h.loan)} 元` : "現在賣掉能拿到的錢")).join("")}</dl>
    ${S.card || S.loans.length ? `<h3>負債（你欠的）</h3><dl>${S.card ? row("卡債", fmt(S.card)) : ""}${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay * l.left))).join("")}</dl>` : ""}`;
}
/** 平面版的路：目前這格＋接下來 6 格。 */
function cells() {
  $("gm-cells").innerHTML = S.map.t.slice(S.pos, S.pos + 7).map((k, i) => `<div class="${i ? "" : "here"}" style="--tc:${TC[k]};--i:${i}"><i>${ICON[k]}</i>${TAG[k]}</div>`).join("");
}

/* ── 回合流程 ──────────────────────────────────────────────── */
function next() {
  save(); busy = false;
  if (S.over) return result();
  if (S.pending) return card();
  view.idle(true);
  $("gm-roll").disabled = false; $("gm-hold").disabled = false; $("gm-roll").focus({ preventScroll: true });
}
async function onRoll() {
  if (busy || !S || S.over || S.pending) return;
  busy = true; $("gm-roll").disabled = true; $("gm-hold").disabled = true; view.idle(false);
  const cash = S.cash, stg0 = G.stage(S, C), sal0 = S.salary, r = G.roll(S, C, QZ), n = r.pays.length;
  $("gm-msg").innerHTML = `擲出 <b>${r.d}</b>。`; $("gm-die").textContent = r.d;
  await view.move(r, (i) => stepPay(r.pays[i]));
  cells(); hud();
  const stg = G.stage(S, C);
  $("gm-msg").innerHTML = `擲出 <b>${r.d}</b>，走 ${n} 格過了 ${n} 季，每格領一次結餘，現金共 <b>${sign(S.cash - cash)}</b> 元。停在「${TAG[S.map.t[S.pos]]}」。`
    + (S.salary > sal0 && !S.over ? `<br>又過了 3 年，月薪調高 ${fmt(S.salary - sal0)} 元${S.salary - sal0 > C.rules.raise ? "（心情好、工作有勁，多加了一點）" : ""}。` : "");
  if (stg > stg0 && !S.over && !CALM) { $("gm-title").textContent = `${Math.floor(G.age(S, C))} 歲・${C.stages[stg].name}`; await banner(1000); }
  if (S.pending) await wait(CALM ? 0 : 450);  // 先讓人看到落點與加減錢，再滑出事件卡
  next();
}

function cardHead(t, title) {
  $("gm-card").style.setProperty("--tc", TC[t]);
  $("gm-tag").textContent = `${ICON[t]} ${TAG[t]}`;
  $("gm-ct").textContent = title;
}
function card() {
  const p = S.pending, c = p.card, o = $("gm-opts");
  cardHead(p.t, p.t === "quiz" ? "這句話對嗎？" : c.name);
  let body = `<p>${esc(p.t === "quiz" ? c.s : c.desc)}</p>`;
  if (p.t === "quiz") body += `<p>答對就加薪 ${fmt(C.rules.quizRaise)} 元。</p>`;
  if (p.t === "want") body += `<p>現金價 ${fmt(c.cost)} 元；分期 ${c.months} 期共 ${fmt(c.pay * c.months)} 元。</p>`
    + (c.perk ? `<p class="perk">投資自己：買了之後，${esc(C.perks[c.perk])}。</p>` : "");
  if (p.t === "opp") {
    const f = p.facts, h = S.assets[c.id];
    body = `<p class="kind">${esc(c.kind)}</p>` + body + `<dl class="gm-facts">
      <div><dt>${c.loanPct ? "頭期款" : "每份價格"}</dt><dd>${fmt(f.price)}</dd></div>
      <div><dt>每月收入</dt><dd>${f.income ? fmt(f.income) : "不配息"}</dd></div>
      <div><dt>殖利率${gq("yield")}</dt><dd>${f.income ? (f.income * 12 / f.price * 100).toFixed(1) + "%" : "0%"}</dd></div>
      ${c.cat === "stock" ? `<div><dt>本益比${gq("pe")}</dt><dd>${f.pe ? Math.round(f.pe) + " 倍" : "虧損中"}</dd></div>` : ""}</dl>`
      + (h?.n ? `<p class="own">你已持有 ${h.n} 份，平均成本 ${fmt(h.cost / h.n)} 元。</p>` : "");
  }
  $("gm-cb").innerHTML = body;
  o.className = "gm-opts" + (p.t === "quiz" ? " two" : "");
  o.innerHTML = p.opts.filter((x) => !(x.id === "max" && x.off)).map((x) => `<button type="button" data-o="${esc(x.id)}"${x.off ? " disabled" : ""}>${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</button>`).join("");
  openCard();
}
function showOut(out, back) {
  $("gm-cb").innerHTML = `<p class="res ${out.good === true ? "ok" : out.good === false ? "bad" : ""}">${esc(out.text)}</p>${out.learn ? `<p class="learn">${esc(out.learn)}</p>` : ""}`;
  $("gm-opts").className = "gm-opts";
  $("gm-opts").innerHTML = `<button type="button" class="go" data-o="${back}">繼續</button>`;
  $("gm-card").scrollTop = 0;
  $("gm-opts").firstChild.focus({ preventScroll: true });
}
function onOption(id) {
  if (id === "go") { closeCard(); return next(); }
  if (id === "close") { closeCard(); return next(); }
  if (id === "hold") return holdings();
  if (id.startsWith("sell:")) {
    const [, aid, half] = id.split(":"), out = G.sell(S, C, aid, half === "h");
    if (!out) return;
    hud();
    return showOut({ text: out.text, good: out.pnl >= 0, learn: out.pnl >= 0 ? "賣掉之後，帳面上的獲利才真的變成現金。但它之後的配息與漲幅也不再是你的。" : "賣掉之後，帳面虧損就變成真的了。該不該賣，要看這家公司未來還賺不賺得到錢，不是看你賠了多少。" }, G.held(S).length ? "hold" : "close");
  }
  const out = G.choose(S, C, id);
  if (!out) return;
  hud();
  showOut(out, "go");
}
/** 持股面板：每檔的成本、現值、損益，可以賣一半或全部賣出。只能在擲骰前打開。 */
function holdings() {
  if (S.pending || S.over) return;
  view.idle(false); $("gm-roll").disabled = true;
  cardHead("hold", "你的持股");
  $("gm-cb").innerHTML = `<p>賣出會拿回現金，但那份資產的每月收入也跟著消失。</p>` + G.held(S).map(([id, h]) => {
    const w = G.worth(S, id), pnl = w - h.cost, inc = h.n * S.px[id].income;
    return `<div class="gm-h"><b>${esc(A(id).name)} × ${h.n}</b><span class="${pnl >= 0 ? "ok" : "bad"}">${pnl >= 0 ? "賺" : "賠"} ${fmt(Math.abs(pnl))}（${sign(Math.round((pnl / h.cost) * 100))}%）</span>
      <small>成本 ${fmt(h.cost)}　現值 ${fmt(w)}　每月收入 ${fmt(inc)}</small>
      <div>${h.n > 1 ? `<button type="button" data-o="sell:${esc(id)}:h">賣一半</button>` : ""}<button type="button" data-o="sell:${esc(id)}:a">全部賣出</button></div></div>`;
  }).join("");
  $("gm-opts").className = "gm-opts";
  $("gm-opts").innerHTML = `<button type="button" class="go" data-o="close">關閉</button>`;
  openCard();
}
function openCard() { const el = $("gm-card"); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); el.scrollTop = 0; el.querySelector("#gm-opts button:not(:disabled)")?.focus({ preventScroll: true }); }
function closeCard() { const el = $("gm-card"); el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); }

/* ── 結算 ──────────────────────────────────────────────────── */
async function result() {
  closeCard(); view.idle(false);
  if (S.over === "win" && !CALM) { $("gm-msg").innerHTML = "<b>被動收入超過支出，你自由了！</b>"; await view.win(); }
  if (S.over === "bust") { document.body.classList.add("gm-bust"); if (!CALM) await wait(900); }
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), a = Math.floor(G.age(S, C));
  const o = load(); o.best = o.best || {}; o.s = null;
  if (S.over === "win") o.best.age = Math.min(o.best.age || 99, a); else o.best.pct = Math.max(o.best.pct || 0, Math.min(99, pct));
  store(o);
  const head = { win: [`${a}<small> 歲財務自由</small>`, "被動收入已經蓋過每月支出。從現在起，你不工作也活得下去，上班變成一種選擇。"],
    time: [`${pct}<small>% 的路</small>`, `49 歲了，被動收入達到每月支出的 ${pct}%，還沒完全自由。下次試試更早開始買會配息的資產，並避開分期。`],
    bust: ["破產", `卡債超過 ${fmt(C.rules.bustDebt)} 元，利息已經還不起了。下次先留一筆緊急預備金，並且有錢就先還卡債。`] }[S.over];
  const mark = (g) => (g === true ? `<i class="ok">✓</i>` : g === false ? `<i class="bad">✗</i>` : `<i>·</i>`);
  $("gm-result").innerHTML = `<h2>自由之路</h2>
    <p class="gm-big">${head[0]}</p><p class="gm-lede">${esc(head[1])}</p>
    <div class="gm-stats"><div>每月被動收入<b>${fmt(pas)}</b></div><div>每月支出<b>${fmt(exp)}</b></div>
      <div>現金<b>${fmt(S.cash)}</b></div><div>資產現值<b>${fmt(G.assetValue(S))}</b></div></div>
    <div class="gm-act"><button type="button" id="gm-again">再玩一局</button></div>
    <div class="gm-act"><button type="button" class="alt" id="gm-tolearn">練習名詞是非題</button></div>
    <h3 class="sec">這一局你做的決定</h3>
    <ol class="gm-log">${S.log.map((l) => `<li><span>${Math.floor(l.age)} 歲</span>${mark(l.good)}<div>${esc(l.text)}</div></li>`).join("") || `<li><span></span><i>·</i><div>這一局沒有買任何資產。</div></li>`}</ol>`;
  show("gm-result"); scrollTo(0, 0);
}

/* ── 玩法說明彈窗：數字都從 cards.json 帶入，改數值時說明會跟著變 ─────── */
function help() {
  const R = C.rules, st = C.start, end = st.age + R.len / 4;
  const tile = (k, text) => `<li style="--tc:${TC[k]}"><i aria-hidden="true">${ICON[k]}</i><div><b>${TAG[k]}</b>　${text}</div></li>`;
  $("gm-help-b").innerHTML = `<h2 id="gm-help-t">玩法說明</h2>
    <h3>怎樣算贏</h3>
    <p>在 ${end} 歲前，讓<b>每月被動收入 ≥ 每月支出</b>。被動收入是股利、利息、房租這些不用工作也會進來的錢。</p>
    <p>走到 ${end} 歲還沒達成，就結算你走了幾成；卡債超過 ${fmt(R.bustDebt)} 元則算破產。</p>
    <h3>每一回合</h3>
    <p>擲骰子往前走。<b>一格是一季（三個月），每走一格領一次結餘</b>，也就是三個月的「薪水＋被動收入 − 支出」。每 ${R.raiseEvery / 4} 年調薪一次。</p>
    <h3>格子</h3>
    <ul class="tiles">
      ${tile("opp", `可以買一種資產。看清楚價格、每月收入和殖利率再決定。`)}
      ${tile("want", `想花錢的東西。可以用現金買、分期買，或不買。`)}
      ${tile("shock", `修車、住院、裁員，偶爾也有獎金。現金不夠付就會變成卡債。`)}
      ${tile("market", `行情或公司新聞，會改變資產的價格或配息。`)}
      ${tile("quiz", `一題是非題，答對就加薪。`)}
      ${tile("calm", `沒有事件，只領結餘。`)}
    </ul>
    <h3>心情 ♥</h3>
    <p>買誘惑會加心情，不買少 1 顆。<b>歸零會報復性消費</b>，一次花掉一大筆；4 顆以上，調薪時會多加一點。</p>
    <p>有些誘惑標著「投資自己」，買了會留下長期的好處。</p>
    <h3>持股與賣出</h3>
    <p>買了資產之後，擲骰子旁會出現「持股」。擲骰前可以賣一半或全部賣出，賣掉後那份每月收入也會消失。</p>
    <h3>卡債與分期</h3>
    <p>卡債年利率 ${Math.round(R.cardRate * 100)}%，利息會算進每月支出；手上有現金時會問你要不要還。分期的總價比現金價貴，付清前每月支出都會變高。</p>
    <h3>小提醒</h3>
    <p>點「被動收入／每月支出」那一條，可以看完整收支表。中途離開會自動存檔。公司與金額都是虛構的，不是投資建議。</p>`;
  $("gm-help").showModal();
  $("gm-help-b").scrollTop = 0;
}

/* ── 3D 場景（three.js）────────────────────────────────────── */
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
async function make3d(canvas, stage) {
  const THREE = await import("three");
  const BG = 0x0f1a17;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(BG);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.fog = new THREE.Fog(BG, 13, 20.5);  // 遠處的路淡進背景
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(-3, 8, 5); scene.add(sun);
  // 鏡頭：斜俯視，看著棋子前方一點的位置（F），所以棋子在畫面中下方、前面的路看得比較多
  const STEP = 1.22, TH = 0.18, GY = -TH / 2, CAM = [10, 7.1], AHEAD = 1.7, SIDE = 0.12, F = { x: 0, z: 0 };
  let map = null, N = 0, follow = true;
  const at = (i) => [(map.xy[i][0] - 2) * STEP, -map.xy[i][1] * STEP];
  function setCam(a = 0) { cam.position.set(F.x + Math.sin(a) * CAM[1], CAM[0], F.z + Math.cos(a) * CAM[1]); cam.lookAt(F.x, 0, F.z); }
  const tex = (w, h, paint) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; paint(cv.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; };
  const lam = (o) => new THREE.MeshLambertMaterial(o), flat = (o) => new THREE.MeshBasicMaterial(o);

  // 共用的形狀與材質：同一種格子共用一張貼圖，整條路 97 格只用 8 張
  const box = new THREE.BoxGeometry(1, TH, 1), top = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mats = {}, kind = (t) => (mats[t] ||= { body: lam({ color: new THREE.Color(TC[t]).multiplyScalar(0.62) }), face: lam({ map: tex(192, 192, (c, n) => {
    c.fillStyle = "#22352E"; c.fillRect(0, 0, n, n);
    c.fillStyle = TC[t]; c.fillRect(0, n - 20, n, 20);
    c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `64px ${EMOJI}`; c.fillText(ICON[t], n / 2, 70);
    c.fillStyle = "#E7EEE8"; c.font = `600 42px ${FONT}`; c.fillText(TAG[t], n / 2, 138);
  }) }) });
  const signs = {}, sign3 = (text, gold) => (signs[text] ||= flat({ side: THREE.DoubleSide, map: tex(256, 128, (c, w, h) => {
    c.fillStyle = gold ? "#C9A35B" : "#15231F"; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 22); c.fill();
    if (!gold) { c.strokeStyle = "#C9A35B"; c.lineWidth = 6; c.stroke(); }
    c.fillStyle = gold ? "#1B1508" : "#E2C384"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${gold ? 54 : 66}px ${FONT}`; c.fillText(text, w / 2, h / 2 + 4);
  }) }));
  const poleGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 6).translate(0, 0.5, 0), poleMat = lam({ color: 0x8a7a55 });
  const plaque = new THREE.PlaneGeometry(1, 0.5);
  const treeGeo = new THREE.ConeGeometry(0.27, 0.66, 7).translate(0, 0.33, 0), houseGeo = new THREE.BoxGeometry(0.5, 0.3, 0.42).translate(0, 0.15, 0),
    roofGeo = new THREE.ConeGeometry(0.42, 0.24, 4).rotateY(Math.PI / 4).translate(0, 0.42, 0), towerGeo = new THREE.BoxGeometry(0.46, 1, 0.46).translate(0, 0.5, 0);
  const white = lam({ color: 0xffffff }), linkMat = lam({ color: 0x9a8150 });
  const GROUND = [0x1c3a2a, 0x33301f, 0x1f2740];  // 三個階段的地面：郊區的綠、住宅區的土色、城市的夜藍
  const PAL = { tree: [0x2f6b4a, 0x3d7d52, 0x25593f], house: [0xc9bda3, 0xb7a98f, 0xd6cbb6], roof: [0x9c5a4a, 0x55708a, 0x7a5a6e], tower: [0x3b4a6b, 0x4a5a7d, 0x2f3d5c] };

  // 這一局的路：每次開局依 S.map 重建（格子、路標、階段拱門、地面、沿路景物）
  const world = new THREE.Group(); scene.add(world);
  let tiles = [], trash = [];
  function build(m) {
    map = m; N = m.t.length - 1;
    for (const o of trash) o.dispose(); trash = []; world.clear();
    const per = N / C.stages.length, maxY = m.xy[N][1], used = new Set(m.xy.map((p) => p + ""));
    tiles = m.t.map((t, i) => {
      const [x, z] = at(i), g = new THREE.Group(), k = kind(t), face = new THREE.Mesh(top, k.face);
      face.position.y = TH / 2 + 0.002;
      g.add(new THREE.Mesh(box, k.body), face); g.position.set(x, 0, z); world.add(g);
      if (i) { const [px, pz] = at(i - 1), link = new THREE.Mesh(top, linkMat);  // 和上一格之間的連接片：一眼看得出路往哪走
        link.scale.set(px === x ? 0.36 : STEP - 1, 1, pz === z ? 0.36 : STEP - 1); link.position.set((px + x) / 2, GY + 0.012, (pz + z) / 2); world.add(link); }
      const post = (text, gold, w, hgt, dx) => {  // 立在格子後緣的牌子
        const p = new THREE.Mesh(poleGeo, poleMat), b = new THREE.Mesh(plaque, sign3(text, gold));
        p.scale.y = hgt; p.position.set(dx, TH / 2, -0.44); b.scale.set(w, w, 1); b.position.set(dx, TH / 2 + hgt, -0.44); b.rotation.x = -0.5; g.add(p, b);
      };
      if (i && i < N && i % per === 0) {  // 階段交界：兩根柱子撐一塊橫匾
        for (const dx of [-0.5, 0.5]) { const p = new THREE.Mesh(poleGeo, poleMat); p.scale.set(2, 1.2, 2); p.position.set(dx, GY, -0.5); g.add(p); }
        const b = new THREE.Mesh(plaque, sign3(`${C.start.age + i / 4} 歲 ${C.stages[i / per].name}`, true)); b.scale.set(1.1, 0.8, 1); b.position.set(0, 1.2, -0.5); b.rotation.x = -0.5; g.add(b);
      } else if (i === N) post(`${C.start.age + N / 4} 歲`, true, 0.7, 0.75, 0);
      else if (i && i % 4 === 0) post(`${C.start.age + i / 4} 歲`, false, 0.46, 0.42, -0.34);  // 每年一個路標
      return g;
    });
    // 地面：每個階段一塊
    const rowOf = (i) => m.xy[Math.min(N, i)][1];
    C.stages.forEach((_, g) => {
      const z0 = g ? -(rowOf(g * per) - 0.5) * STEP : 9, z1 = g < C.stages.length - 1 ? -(rowOf((g + 1) * per) - 0.5) * STEP : -(maxY + 12) * STEP;
      const geo = new THREE.PlaneGeometry(26, z0 - z1).rotateX(-Math.PI / 2); trash.push(geo);
      const mesh = new THREE.Mesh(geo, lam({ color: GROUND[g % GROUND.length] })); mesh.position.set(0, GY, (z0 + z1) / 2); world.add(mesh);
    });
    // 沿路景物：路以外的空格隨機放樹、房子、大樓（亂數種子來自這條路，所以同一局重開長得一樣）
    let seed = m.xy.reduce((a, p, i) => (a * 31 + p[0] * 7 + i) | 0, 7);
    const rr = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
    const stageOfRow = (y) => { const i = m.xy.findIndex((p) => p[1] >= y); return G.stage(null, C, i < 0 ? N : i); };
    const put = { tree: [], house: [], tower: [] };
    for (let y = -4; y <= maxY + 9; y++) { const sg = stageOfRow(y);
      for (let x = -4; x <= 8; x++) {
        if (used.has([x, y] + "")) continue;
        const inside = x >= 0 && x <= 4, front = used.has([x, y + 1] + "");  // front：正後方是路，放太高會擋到格子
        if (rr() > (inside ? 0.4 : 0.8)) continue;
        const r = rr(), type = front ? "tree" : sg === 0 ? (r < 0.88 ? "tree" : "house") : sg === 1 ? (r < 0.6 ? "house" : "tree") : r < 0.62 ? "tower" : r < 0.82 ? "tree" : "house";
        put[type].push({ x: (x - 2 + (rr() - 0.5) * 0.4) * STEP, z: -(y + (rr() - 0.5) * 0.4) * STEP, s: (front ? 0.6 : 0.8) + rr() * 0.4, h: 0.45 + rr() * (inside ? 0.35 : 0.9), rot: rr() * 6.28, c: Math.floor(rr() * 3) });
      } }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const inst = (geo, list, pal, sy) => { if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, white, list.length); trash.push(im);
      list.forEach((o, i) => { q.setFromAxisAngle(up, sy ? 0 : o.rot); M.compose(new THREE.Vector3(o.x, GY, o.z), q, new THREE.Vector3(o.s, sy ? o.h : o.s, o.s)); im.setMatrixAt(i, M); im.setColorAt(i, col.setHex(pal[o.c])); });
      world.add(im); };
    inst(treeGeo, put.tree, PAL.tree); inst(houseGeo, put.house, PAL.house); inst(roofGeo, put.house, PAL.roof); inst(towerGeo, put.tower, PAL.tower, true);
  }

  // 棋子：圓錐身體＋圓球頭
  const pawn = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.44, 24), lam({ color: 0xc9a35b })); cone.position.y = 0.22;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), lam({ color: 0xe2c384 })); ball.position.y = 0.5;
  pawn.add(cone, ball); scene.add(pawn);
  const BASE = TH / 2, BACK = -0.27;  // 棋子站在格子靠後的位置，不擋住格名
  let here = 0;
  // 落點亮一下用的光片
  const hl = new THREE.Mesh(top, flat({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(hl);

  // 骰子：六面各一張點數貼圖。材質順序是 +x −x +y −y +z −z，對應點數 3 4 1 6 2 5
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), [3, 4, 1, 6, 2, 5].map((v) => lam({ fog: false, map: tex(96, 96, (g, n) => {
    g.fillStyle = "#F2F5F0"; g.fillRect(0, 0, n, n);
    g.fillStyle = v === 1 ? "#C0453F" : "#0F1A17"; for (const [px, py] of PIPS[v]) { g.beginPath(); g.arc(n / 2 + px * 26, n / 2 + py * 26, v === 1 ? 13 : 9, 0, 7); g.fill(); }
  }) })));
  const UP = { 1: [0, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 6: [Math.PI, 0] };  // 讓該點數朝上的 [rotation.x, rotation.z]
  die.visible = false; scene.add(die);

  // 金幣：一組小圓片，賺錢時從棋子噴出來
  const coinGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 14), coinMat = lam({ color: 0xe2c384, emissive: 0x6b5320 });
  const coins = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(coinGeo, coinMat); m.visible = false; scene.add(m); return m; });
  let coinAt = 0;

  const draw = () => renderer.render(scene, cam);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix(); setCam();
    draw();
  }
  new ResizeObserver(resize).observe(stage);

  // 補間動畫：有動畫或鏡頭還在追棋子才重繪。等待擲骰時棋子會輕輕浮動（約每秒 30 格，分頁不在前景就停）
  const tw = []; let raf = 0, idle = false, last = 0, prev = 0;
  function tick(now) {
    raf = 0; const dt = Math.min(64, now - (prev || now)); prev = now;
    for (const a of [...tw]) { const k = Math.min(1, Math.max(0, (now - a.t0) / a.d)); a.f(k); if (k >= 1) { tw.splice(tw.indexOf(a), 1); a.done(); } }
    const bob = idle && !tw.length && !document.hidden;
    if (bob) pawn.position.y = BASE + Math.abs(Math.sin(now / 420)) * 0.07;
    let chase = false;
    if (follow) {  // 鏡頭平滑地追上棋子
      const dx = pawn.position.x * SIDE - F.x, dz = pawn.position.z - BACK - AHEAD - F.z, k = 1 - Math.exp(-dt * 0.007);
      if (Math.abs(dx) + Math.abs(dz) > 0.004) { F.x += dx * k; F.z += dz * k; setCam(); chase = true; }
    }
    if (tw.length || chase || now - last > 32) { draw(); last = now; }
    if (tw.length || bob || chase) raf = requestAnimationFrame(tick); else prev = 0;
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const anim = (d, f, delay = 0) => new Promise((done) => { tw.push({ t0: performance.now() + delay, d, f, done }); go(); });
  document.addEventListener("visibilitychange", go);
  const ease = (k) => 1 - (1 - k) ** 3, lerp = (a, b, k) => a + (b - a) * k;
  const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;  // 稍微衝過頭再回來
  function place(i) { here = i; const [x, z] = at(i); pawn.position.set(x, BASE, z + BACK); F.x = x * SIDE; F.z = z - AHEAD; follow = true; setCam(); draw(); }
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
    idle(on) { idle = on; if (on) go(); else { pawn.position.y = BASE; draw(); } },
    skip() { for (const a of tw) a.t0 = -1e9; },
    /** 棋子頭頂在網頁上的位置（給「+36,000」這種浮字用）。 */
    screen() { const v = new THREE.Vector3(pawn.position.x, BASE + 0.95, pawn.position.z).project(cam), r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width + scrollX, y: r.top + ((1 - v.y) / 2) * r.height + scrollY }; },
    async move({ d, from, to }, onStep) {
      const [rx, rz] = UP[d], x0 = die.rotation.x % (2 * Math.PI), z0 = die.rotation.z % (2 * Math.PI);
      const dx = F.x + 1.35, dy = 1.0, dz = pawn.position.z + 0.5;  // 骰子在棋子右前方的半空中
      die.visible = true; die.scale.setScalar(1); die.position.set(dx, dy, dz);
      await anim(700, (k) => { const e = ease(k);  // 邊翻邊彈跳，最後停在擲出的點數
        die.rotation.set(lerp(x0, rx + Math.PI * 4, e), lerp(0, Math.PI * 2, e), lerp(z0, rz + Math.PI * 2, e));
        die.position.y = dy + Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) * 1.3; });
      die.rotation.set(rx, 0, rz);
      await anim(170, (k) => die.scale.setScalar(1 - k), 300);
      die.visible = false;
      for (let i = from; i < to; i++) {  // 棋子一格一格跳，每落一格入帳一次
        const [ax, az] = at(i), [bx, bz] = at(i + 1);
        await anim(250, (k) => pawn.position.set(lerp(ax, bx, k), BASE + Math.sin(k * Math.PI) * 0.38, lerp(az, bz, k) + BACK));
        onStep(i - from);
      }
      here = to;
      const t = tiles[to];  // 落地：格子下沉回彈並亮一下
      flash(to, TC[map.t[to]]);
      await anim(260, (k) => { const y = -Math.sin(k * Math.PI) * 0.09; t.position.y = y; pawn.position.y = BASE + y; });
    },
    loss() {  // 所在格子閃紅，棋子抖一下
      flash(here, 0xe5484d);
      const x = at(here)[0];
      anim(360, (k) => { pawn.position.x = x + Math.sin(k * Math.PI * 6) * 0.07 * (1 - k); });
    },
    async intro() {  // 開場：鏡頭從終點沿著這一局的路飛回起點，棋子落下
      follow = false; pawn.visible = false; die.visible = false;
      const pts = map.xy.map((_, i) => at(i));
      await anim(2600, (k) => { const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, f = (1 - e) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i;
        F.x = lerp(pts[i][0], pts[i + 1][0], u) * SIDE; F.z = lerp(pts[i][1], pts[i + 1][1], u) - AHEAD * e; setCam(); });
      pawn.visible = true;
      const [x, z] = at(here);
      await anim(420, (k) => pawn.position.set(x, BASE + (1 - back(k)) * 3, z + BACK));
      place(here);
    },
    async win() {  // 獲勝：金幣雨＋鏡頭繞棋子一圈
      follow = false;
      for (let i = 0; i < 3; i++) setTimeout(() => gain(14), i * 260);
      await anim(2000, (k) => { F.x = lerp(F.x, pawn.position.x, 0.1); F.z = lerp(F.z, pawn.position.z, 0.1); setCam(ease(k) * Math.PI * 2); });
      follow = true; setCam(); draw();
    } };
}
/** 平面版：路由 cells() 畫成一排格子；開場用 CSS 讓格子依序出現，走路時每格停一下讓入帳看得到。 */
const plain = { build() {}, resize() {}, place() {}, idle() {}, skip() {}, gain() {}, loss() {}, async win() {},
  screen() { const r = ($("gm-cells").firstElementChild || $("gm-stage")).getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + scrollY - 4 }; },
  async move(r, onStep) { for (let i = 0; i < r.pays.length; i++) { onStep(i); await wait(CALM ? 0 : 180); } },
  async intro() { const c = $("gm-cells"); c.classList.add("deal"); await wait(900); c.classList.remove("deal"); } };

/* ── 啟動 ──────────────────────────────────────────────────── */
async function init() {
  const [cr, qr, mod] = await Promise.all([
    window.SV_PRE?.cards || fetch("game/cards.json" + SVQ, OPT).catch(() => null),
    window.SV_PRE?.questions || fetch("learn/questions.json" + SVQ, OPT).catch(() => null),
    import("./game-rules.js" + SVQ),
  ]);
  if (!cr?.ok) { $("gm-best").textContent = "遊戲資料載入失敗，請重新整理。"; $("gm-start").disabled = true; return; }
  G = mod; C = await cr.json();
  try { QZ = qr?.ok ? (await qr.json()).themes.flatMap((t) => t.qs) : []; } catch { QZ = []; }  // 沒有題庫時「進修」格不出題

  view = plain;
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  // three.js 等頁面載完、空檔時才抓（不跟首屏搶頻寬），按下開始時若還沒好就等它
  if (gl && !CALM) kick = () => (ready ||= make3d($("gm-canvas"), $("gm-stage"))
    .then((v) => { view = v; document.body.classList.add("has3d"); })
    .catch((e) => { console.warn("3D 棋盤無法啟動，改用平面版", e); }));
  const later = () => setTimeout(kick, 1200);
  if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });

  $("gm-start").onclick = () => start(null);
  $("gm-resume").onclick = () => start(saved());
  $("gm-quit").onclick = intro;
  $("gm-helpbtn").onclick = help;
  $("gm-help-x").onclick = () => $("gm-help").close();
  $("gm-help").onclick = (e) => { if (e.target === $("gm-help")) $("gm-help").close(); };  // 點彈窗外面也能關
  $("gm-roll").onclick = onRoll;
  $("gm-hold").onclick = () => { if (!busy) holdings(); };
  $("gm-card").onclick = (e) => { const b = e.target.closest("button[data-o]"); if (b && !b.disabled) onOption(b.dataset.o); };
  $("gm-meter").onclick = () => { const st = $("gm-st"); st.hidden = !st.hidden; $("gm-meter").setAttribute("aria-expanded", String(!st.hidden)); hud(true); };
  $("gm-result").onclick = (e) => { if (e.target.id === "gm-again") start(null); else if (e.target.id === "gm-tolearn") location.href = "learn.html"; };
  intro();
}
init();

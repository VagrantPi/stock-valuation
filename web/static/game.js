// 理財桌遊「自由之路」的畫面：流程與介面（一般網頁元素）＋ three.js 棋盤（棋盤、棋子、骰子、金幣）。
// 規則全部在 game-rules.js（純計算，Node 也能跑）；卡片與數值在 game/cards.json；進修題目用 learn/questions.json。
// 沒有 WebGL 或「減少動態」時不載入 three，棋盤改用 .gm-cells（CSS 格線）。進度存 localStorage sv.game。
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
const TC = { start: "#E7EEE8", opp: "#C9A35B", want: "#B58BB0", shock: "#E58A8C", market: "#8FB3C9", quiz: "#86C9A6", repay: "#E58A8C", hold: "#C9A35B" };
const TAG = { opp: "機會", want: "誘惑", shock: "意外", market: "市場", quiz: "進修", repay: "卡債", hold: "持股" };
const ICON = { start: "🏁", opp: "💰", want: "🛍️", shock: "⚡", market: "📈", quiz: "🎓", repay: "💳", hold: "💼" };
// 12 格繞 4×4 的外圈一圈：[欄, 列]，從左上角順時針
const RING = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]];

let G, C, QZ = [], S = null, view = null, kick = () => null, ready = null, busy = false;
const shown = { cash: 0, pas: 0 };  // 畫面上目前顯示的數字（用來算要播什麼特效）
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
  shown.cash = S.cash; shown.pas = G.passive(S);
  cells(); hud(true); view.resize(); view.place(S.pos); view.setAge(Math.floor(G.age(S, C)));
  $("gm-die").textContent = ""; $("gm-msg").textContent = old ? "接著上次的進度。" : "按「擲骰子」開始。每走一格過一季。";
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
  const a = view.intro();
  await wait(view === plain ? 250 : 700);
  t.classList.add("on");
  await Promise.all([a, wait(900)]);
  t.classList.remove("on");
  play.removeEventListener("pointerdown", skip);
  play.classList.remove("enter");
}

/* ── 狀態列、特效與收支表 ───────────────────────────────────── */
function hud(quiet) {
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), n = G.net(S, C);
  $("gm-age").textContent = Math.floor(G.age(S, C));
  $("gm-lap").textContent = Math.min(C.rules.laps, G.lap(S));
  $("gm-pas").textContent = fmt(pas); $("gm-exp").textContent = fmt(exp);
  $("gm-pct").textContent = `${pct}%　${$("gm-st").hidden ? "看收支表" : "收起"}`;
  $("gm-fill").style.width = Math.min(100, pct) + "%";
  $("gm-net").textContent = `每月結餘 ${sign(n)}`;
  $("gm-hold").hidden = !G.held(S).length;
  const dc = S.cash - shown.cash, dp = Math.round(pas - shown.pas);
  if (quiet || CALM) $("gm-cash").textContent = fmt(S.cash);
  else {
    if (Math.abs(dc) >= 1) { count($("gm-cash"), shown.cash, S.cash); fly($("gm-cash"), sign(dc), dc > 0, true); dc > 0 ? view.gain() : view.loss(); navigator.vibrate?.(dc > 0 ? 12 : [25, 40, 25]); }
    if (Math.abs(dp) >= 1) { fly($("gm-pct"), `${sign(dp)}／月`, dp > 0); const m = $("gm-meter"); m.classList.remove("pulse"); void m.offsetWidth; m.classList.add("pulse"); }
  }
  shown.cash = S.cash; shown.pas = pas;
  view.setAge(Math.floor(G.age(S, C)));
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
    <h3>資產（你擁有的）</h3><dl>${row("現金", fmt(S.cash))}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(G.worth(S, id)), h.loan ? `已扣掉房貸 ${fmt(h.loan)} 元` : "現在賣掉能拿到的錢")).join("")}</dl>
    ${S.card || S.loans.length ? `<h3>負債（你欠的）</h3><dl>${S.card ? row("卡債", fmt(S.card)) : ""}${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay * l.left))).join("")}</dl>` : ""}`;
}
function cells() {
  $("gm-cells").innerHTML = C.board.map((b, i) => `<div class="${i === S.pos ? "here" : ""}" style="grid-area:${RING[i][1] + 1}/${RING[i][0] + 1};--tc:${TC[b.t]};--i:${i}"><i>${ICON[b.t]}</i>${esc(b.name)}</div>`).join("");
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
  const cash = S.cash, lap0 = G.lap(S), sal0 = S.salary, r = G.roll(S, C, QZ);
  $("gm-msg").textContent = "";
  await view.move(r);
  $("gm-die").textContent = r.d; cells(); hud();
  const diff = S.cash - cash, sq = C.board[S.pos];
  $("gm-msg").innerHTML = `擲出 <b>${r.d}</b>，過了 ${r.d} 季，現金 <b>${sign(diff)}</b> 元。停在「${esc(sq.name)}」。`
    + (G.lap(S) > lap0 && !S.over ? `<br>又過了 3 年，月薪調高 ${fmt(S.salary - sal0)} 元。` : "");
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
  if (p.t === "want") body += `<p>現金價 ${fmt(c.cost)} 元；分期 ${c.months} 期共 ${fmt(c.pay * c.months)} 元。</p>`;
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

/* ── 3D 棋盤（three.js）────────────────────────────────────── */
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
async function make3d(canvas, stage) {
  const THREE = await import("three");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(-3, 8, 5); scene.add(sun);
  const HOME = new THREE.Vector3(0, 7.9, 5.2), LOOK = new THREE.Vector3(0, 0, 0.2);
  const STEP = 1.1, TH = 0.18, at = (i) => [(RING[i][0] - 1.5) * STEP, (RING[i][1] - 1.5) * STEP];
  const tex = (size, paint) => { const cv = document.createElement("canvas"); cv.width = cv.height = size; paint(cv.getContext("2d"), size);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; };
  const lam = (o) => new THREE.MeshLambertMaterial(o);

  // 底座與光暈
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.16, 4.9), lam({ color: 0x0c1613 }));
  base.position.y = -TH / 2 - 0.09; scene.add(base);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(128, (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, n * 0.18, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(201,163,91,.2)"); r.addColorStop(1, "rgba(201,163,91,0)");
    g.fillStyle = r; g.fillRect(0, 0, n, n); }) }));
  glow.position.y = -TH / 2 - 0.2; scene.add(glow);

  // 格子：一塊薄方塊（側面是種類顏色）＋上面一張有圖示和格名的貼圖。每格是一個群組，落地時可以整塊彈一下
  const box = new THREE.BoxGeometry(1, TH, 1), top = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const tiles = C.board.map((b, i) => {
    const [x, z] = at(i), g = new THREE.Group();
    const body = new THREE.Mesh(box, lam({ color: new THREE.Color(TC[b.t]).multiplyScalar(0.62) }));
    const face = new THREE.Mesh(top, lam({ map: tex(192, (c, n) => {
      c.fillStyle = "#22352E"; c.fillRect(0, 0, n, n);
      c.fillStyle = TC[b.t]; c.fillRect(0, n - 20, n, 20);
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `64px ${EMOJI}`; c.fillText(ICON[b.t], n / 2, 70);
      c.fillStyle = "#E7EEE8"; c.font = `600 42px ${FONT}`; c.fillText(b.name, n / 2, 138);
    }) }));
    face.position.y = TH / 2 + 0.002;
    g.add(body, face); g.position.set(x, 0, z); scene.add(g);
    return { g, body };
  });

  // 棋盤中央：年齡
  const ageCv = document.createElement("canvas"); ageCv.width = 256; ageCv.height = 128;
  const ageTex = new THREE.CanvasTexture(ageCv); ageTex.colorSpace = THREE.SRGBColorSpace;
  const ageMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ageTex, transparent: true }));
  ageMesh.position.set(0, -TH / 2 + 0.005, -0.66); scene.add(ageMesh);
  let ageNow = null;
  function setAge(n) {
    if (n === ageNow) return; ageNow = n;
    const g = ageCv.getContext("2d"); g.clearRect(0, 0, 256, 128); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#E2C384"; g.font = `700 84px ${FONT}`; g.fillText(String(n), 100, 66);
    g.fillStyle = "#A9B8B0"; g.font = `600 34px ${FONT}`; g.fillText("歲", 186, 78);
    ageTex.needsUpdate = true; draw();
  }

  // 棋子：圓錐身體＋圓球頭
  const pawn = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.44, 24), lam({ color: 0xc9a35b })); cone.position.y = 0.22;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), lam({ color: 0xe2c384 })); ball.position.y = 0.5;
  pawn.add(cone, ball); scene.add(pawn);
  const BASE = TH / 2, BACK = -0.27;  // 棋子站在格子靠後的位置，不擋住格名
  let here = 0;

  // 骰子：六面各一張點數貼圖。材質順序是 +x −x +y −y +z −z，對應點數 3 4 1 6 2 5
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), [3, 4, 1, 6, 2, 5].map((v) => lam({ map: tex(96, (g, n) => {
    g.fillStyle = "#F2F5F0"; g.fillRect(0, 0, n, n);
    g.fillStyle = v === 1 ? "#C0453F" : "#0F1A17"; for (const [px, py] of PIPS[v]) { g.beginPath(); g.arc(n / 2 + px * 26, n / 2 + py * 26, v === 1 ? 13 : 9, 0, 7); g.fill(); }
  }) })));
  const UP = { 1: [0, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 6: [Math.PI, 0] };  // 讓該點數朝上的 [rotation.x, rotation.z]
  const DIE = [0, 0.35 - TH / 2, 0.7];
  die.position.set(...DIE); die.visible = false; scene.add(die);

  // 金幣：一組小圓片，賺錢時從棋子噴出來
  const coinGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 14), coinMat = lam({ color: 0xe2c384, emissive: 0x6b5320 });
  const coins = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(coinGeo, coinMat); m.visible = false; scene.add(m); return m; });

  const draw = () => renderer.render(scene, cam);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.position.copy(HOME); cam.lookAt(LOOK); cam.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(resize).observe(stage);

  // 補間動畫：有動畫才重繪。等待擲骰時棋子會輕輕浮動（約每秒 30 格，分頁不在前景就停）
  const tw = []; let raf = 0, idle = false, last = 0;
  function tick(now) {
    raf = 0;
    for (const a of [...tw]) { const k = Math.min(1, Math.max(0, (now - a.t0) / a.d)); a.f(k); if (k >= 1) { tw.splice(tw.indexOf(a), 1); a.done(); } }
    const bob = idle && !tw.length && !document.hidden;
    if (bob) pawn.position.y = BASE + Math.abs(Math.sin(now / 420)) * 0.07;
    if (tw.length || now - last > 32) { draw(); last = now; }
    if (tw.length || bob) raf = requestAnimationFrame(tick);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const anim = (d, f, delay = 0) => new Promise((done) => { tw.push({ t0: performance.now() + delay, d, f, done }); go(); });
  document.addEventListener("visibilitychange", go);
  const ease = (k) => 1 - (1 - k) ** 3, lerp = (a, b, k) => a + (b - a) * k;
  const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;  // 稍微衝過頭再回來
  function place(i) { here = i; const [x, z] = at(i); pawn.position.set(x, BASE, z + BACK); draw(); }
  function flash(i, hex) {  // 格子亮一下再暗回去
    const m = tiles[i].body.material; m.emissive.set(hex);
    return anim(520, (k) => { m.emissiveIntensity = 1 - k; });
  }
  function gain(n = 9, from = pawn.position) {  // 金幣往上噴
    coins.slice(0, n).forEach((c, i) => {
      const a = Math.random() * 6.28, r = 0.25 + Math.random() * 0.75, h = 1.4 + Math.random() * 1.2, sp = 6 + Math.random() * 8;
      const x0 = from.x, y0 = from.y + 0.4, z0 = from.z;
      anim(760, (k) => { c.visible = k > 0 && k < 1; c.position.set(x0 + Math.cos(a) * r * k, y0 + h * 4 * k * (1 - k) + k * 0.6, z0 + Math.sin(a) * r * k);
        c.rotation.set(k * sp, 0, k * sp * 0.7); c.scale.setScalar(k < 0.75 ? 1 : (1 - k) * 4); }, i * 28);
    });
  }
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", draw);

  return { resize, place, setAge, gain,
    idle(on) { idle = on; if (on) go(); else { pawn.position.y = BASE; draw(); } },
    skip() { for (const a of tw) a.t0 = -1e9; },
    async move({ d, from, to }) {
      die.visible = true;
      const [rx, rz] = UP[d], x0 = die.rotation.x % (2 * Math.PI), z0 = die.rotation.z % (2 * Math.PI);
      await anim(700, (k) => { const e = ease(k);  // 骰子：邊翻邊彈跳，最後停在擲出的點數
        die.rotation.set(lerp(x0, rx + Math.PI * 4, e), lerp(0, Math.PI * 2, e), lerp(z0, rz + Math.PI * 2, e));
        die.position.y = DIE[1] + Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) * 1.5; });
      die.rotation.set(rx, 0, rz);
      for (let i = from; i !== to; ) {  // 棋子：一格一格跳
        const j = (i + 1) % RING.length, [ax, az] = at(i), [bx, bz] = at(j);
        await anim(170, (k) => pawn.position.set(lerp(ax, bx, k), BASE + Math.sin(k * Math.PI) * 0.38, lerp(az, bz, k) + BACK));
        i = j;
      }
      here = to;
      const t = tiles[to].g;  // 落地：格子下沉回彈並亮一下
      flash(to, TC[C.board[to].t]);
      await anim(260, (k) => { const y = -Math.sin(k * Math.PI) * 0.09; t.position.y = y; pawn.position.y = BASE + y; });
    },
    loss() {  // 所在格子閃紅，棋子抖一下
      flash(here, 0xe5484d);
      const x = at(here)[0];
      anim(360, (k) => { pawn.position.x = x + Math.sin(k * Math.PI * 6) * 0.07 * (1 - k); });
    },
    async intro() {  // 開場：格子一塊塊掉下來、鏡頭拉近、棋子落下
      pawn.visible = false; ageMesh.visible = false; die.visible = false;
      tiles.forEach((t, i) => { t.g.position.y = 9; anim(520, (k) => { t.g.position.y = lerp(9, 0, back(k)); }, i * 70); });
      const far = new THREE.Vector3(0, 15, 11);
      await anim(1500, (k) => { cam.position.lerpVectors(far, HOME, ease(k)); cam.lookAt(LOOK); });
      pawn.visible = true; ageMesh.visible = true;
      const [x, z] = at(here);
      await anim(420, (k) => pawn.position.set(x, BASE + (1 - back(k)) * 3, z + BACK));
      cam.position.copy(HOME); cam.lookAt(LOOK); tiles.forEach((t) => (t.g.position.y = 0)); place(here);
    },
    async win() {  // 獲勝：金幣雨＋鏡頭繞一圈
      for (let i = 0; i < 3; i++) setTimeout(() => gain(14, new THREE.Vector3((i - 1) * 1.1, 0.2, 0)), i * 260);
      await anim(1900, (k) => { const a = ease(k) * Math.PI * 2; cam.position.set(Math.sin(a) * HOME.z, HOME.y, Math.cos(a) * HOME.z); cam.lookAt(LOOK); });
      cam.position.copy(HOME); cam.lookAt(LOOK); draw();
    } };
}
/** 平面棋盤版：格子與骰子點數由流程函式更新；開場用 CSS 讓格子依序出現。 */
const plain = { resize() {}, place() {}, setAge() {}, idle() {}, skip() {}, gain() {}, loss() {}, async move() {}, async win() {},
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
  $("gm-roll").onclick = onRoll;
  $("gm-hold").onclick = () => { if (!busy) holdings(); };
  $("gm-card").onclick = (e) => { const b = e.target.closest("button[data-o]"); if (b && !b.disabled) onOption(b.dataset.o); };
  $("gm-meter").onclick = () => { const st = $("gm-st"); st.hidden = !st.hidden; $("gm-meter").setAttribute("aria-expanded", String(!st.hidden)); hud(true); };
  $("gm-result").onclick = (e) => { if (e.target.id === "gm-again") start(null); else if (e.target.id === "gm-tolearn") location.href = "learn.html"; };
  intro();
}
init();

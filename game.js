// 理財桌遊「自由之路」的畫面：流程與介面（一般網頁元素）＋ three.js 棋盤（棋盤、棋子、骰子）。
// 規則全部在 game-rules.js（純計算，Node 也能跑）；卡片與數值在 game/cards.json；進修題目用 learn/questions.json。
// 沒有 WebGL 或「減少動態」時不載入 three，棋盤改用 .gm-cells（CSS 格線）。進度存 localStorage sv.game。
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const SVQ = window.SV_Q || "", OPT = window.SV_OPT || { cache: "no-cache" };
const KEY = "sv.game";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 無痕模式：不存檔 */ } };

// 格子種類的顏色與名稱。這些顏色只用在桌遊，和估值／漲跌的顏色語意無關。
const TC = { start: "#E7EEE8", opp: "#C9A35B", want: "#B58BB0", shock: "#E58A8C", market: "#9AA79F", quiz: "#86C9A6", repay: "#E58A8C" };
const TAG = { opp: "機會", want: "誘惑", shock: "意外", market: "市場", quiz: "進修", repay: "卡債" };
// 12 格繞 4×4 的外圈一圈：[欄, 列]，從左上角順時針
const RING = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]];

let G, C, QZ = [], S = null, view = null, kick = () => null, ready = null, busy = false;
const fmt = (n) => G.fmt(n), sign = (n) => (n >= 0 ? "+" : "−") + fmt(Math.abs(n));

function show(id) { for (const k of ["gm-intro", "gm-play", "gm-result"]) $(k).hidden = k !== id; }
function save() { const o = load(); o.s = S && !S.over ? S : null; store(o); }

/* ── 開始畫面 ──────────────────────────────────────────────── */
function intro() {
  closeCard();
  const o = load();
  $("gm-resume").hidden = !o.s;
  $("gm-best").textContent = o.best?.age ? `最佳紀錄：${o.best.age} 歲財務自由` : o.best?.pct ? `最佳紀錄：被動收入達到支出的 ${o.best.pct}%` : "";
  show("gm-intro");
}
async function start(saved) {
  await kick();
  S = saved || G.newGame(C);
  show("gm-play");
  $("gm-st").hidden = true; $("gm-meter").setAttribute("aria-expanded", "false");
  cells(); hud(); view.resize(); view.place(S.pos);
  $("gm-die").textContent = ""; $("gm-msg").textContent = saved ? "接著上次的進度。" : "按「擲骰子」開始。每走一格過一季。";
  next();
}

/* ── 狀態列與收支表 ─────────────────────────────────────────── */
function hud() {
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), n = G.net(S, C);
  $("gm-age").textContent = Math.floor(G.age(S, C));
  $("gm-lap").textContent = Math.min(C.rules.laps, G.lap(S));
  $("gm-cash").textContent = fmt(S.cash);
  $("gm-pas").textContent = fmt(pas); $("gm-exp").textContent = fmt(exp);
  $("gm-pct").textContent = `${pct}%　${$("gm-st").hidden ? "看收支表" : "收起"}`;
  $("gm-fill").style.width = Math.min(100, pct) + "%";
  $("gm-net").textContent = `每月結餘 ${sign(n)}`;
  if (!$("gm-st").hidden) statement();
}
function statement() {
  const A = (id) => C.assets.find((x) => x.id === id), own = Object.entries(S.assets).filter(([, h]) => h.n);
  const row = (k, v, sub) => `<dt>${esc(k)}${sub ? `<small>${esc(sub)}</small>` : ""}</dt><dd>${v}</dd>`;
  const cp = G.cardPay(S, C);
  $("gm-st").innerHTML = `
    <h3>每月收入</h3><dl>${row("薪水", fmt(S.salary), "要上班才有")}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(h.n * h.income), "被動收入：不用工作也會進來")).join("") || row("被動收入", "0", "還沒有會幫你賺錢的資產")}</dl>
    <h3>每月支出</h3><dl>${row("生活費", fmt(S.base))}
      ${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay), `還剩 ${l.left} 個月`)).join("")}
      ${cp ? row("卡債利息", fmt(cp), `欠 ${fmt(S.card)} 元，年利率 ${Math.round(C.rules.cardRate * 100)}%`) : ""}</dl>
    <dl class="tot">${row("每月結餘（收入 − 支出）", sign(G.net(S, C)))}</dl>
    <h3>資產（你擁有的）</h3><dl>${row("現金", fmt(S.cash))}
      ${own.map(([id, h]) => row(`${A(id).name} × ${h.n}`, fmt(h.n * h.value), A(id).loan ? `已扣掉房貸 ${fmt(h.n * A(id).loan)} 元` : "現在賣掉能拿到的錢")).join("")}</dl>
    ${S.card || S.loans.length ? `<h3>負債（你欠的）</h3><dl>${S.card ? row("卡債", fmt(S.card)) : ""}${S.loans.map((l) => row(`分期：${l.name}`, fmt(l.pay * l.left))).join("")}</dl>` : ""}`;
}
function cells() {
  $("gm-cells").innerHTML = C.board.map((b, i) => `<div class="${i === S.pos ? "here" : ""}" style="grid-area:${RING[i][1] + 1}/${RING[i][0] + 1};--tc:${TC[b.t]}">${esc(b.name)}</div>`).join("");
}

/* ── 回合流程 ──────────────────────────────────────────────── */
function next() {
  save(); busy = false;
  if (S.over) return result();
  if (S.pending) return card();
  $("gm-roll").disabled = false; $("gm-roll").focus({ preventScroll: true });
}
async function onRoll() {
  if (busy || !S || S.over || S.pending) return;
  busy = true; $("gm-roll").disabled = true;
  const cash = S.cash, r = G.roll(S, C, QZ);
  $("gm-msg").textContent = "";
  await view.move(r);
  $("gm-die").textContent = r.d; cells(); hud();
  const diff = S.cash - cash, sq = C.board[S.pos];
  $("gm-msg").innerHTML = `擲出 <b>${r.d}</b>，過了 ${r.d} 季，現金 <b>${sign(diff)}</b> 元。停在「${esc(sq.name)}」。`;
  next();
}

function card() {
  const p = S.pending, c = p.card, el = $("gm-card");
  el.style.setProperty("--tc", TC[p.t]);
  $("gm-tag").textContent = TAG[p.t];
  $("gm-ct").textContent = p.t === "quiz" ? "這句話對嗎？" : c.name;
  $("gm-cb").innerHTML = `<p>${esc(p.t === "quiz" ? c.s : c.desc)}</p>${p.t === "quiz" ? `<p>答對就加薪 ${fmt(C.rules.quizRaise)} 元。</p>` : ""}`;
  const o = $("gm-opts");
  o.className = "gm-opts" + (p.t === "quiz" ? " two" : "");
  o.innerHTML = p.opts.filter((x) => !(x.id === "max" && x.off)).map((x) => `<button type="button" data-o="${esc(x.id)}"${x.off ? " disabled" : ""}>${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</button>`).join("");
  openCard();
}
function onOption(id) {
  if (id === "go") { closeCard(); return next(); }
  const out = G.choose(S, C, id);
  if (!out) return;
  hud();
  $("gm-cb").innerHTML = `<p class="res ${out.good === true ? "ok" : out.good === false ? "bad" : ""}">${esc(out.text)}</p>${out.learn ? `<p class="learn">${esc(out.learn)}</p>` : ""}`;
  $("gm-opts").className = "gm-opts";
  $("gm-opts").innerHTML = `<button type="button" class="go" data-o="go">繼續</button>`;
  $("gm-card").scrollTop = 0;
  $("gm-opts").firstChild.focus({ preventScroll: true });
}
function openCard() { const el = $("gm-card"); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); el.scrollTop = 0; el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true }); }
function closeCard() { const el = $("gm-card"); el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); }

/* ── 結算 ──────────────────────────────────────────────────── */
function result() {
  closeCard();
  const pas = G.passive(S), exp = G.expenses(S, C), pct = Math.floor((100 * pas) / exp), a = Math.floor(G.age(S, C));
  const o = load(); o.best = o.best || {}; o.s = null;
  if (S.over === "win") o.best.age = Math.min(o.best.age || 99, a); else o.best.pct = Math.max(o.best.pct || 0, Math.min(99, pct));
  store(o);
  const head = { win: [`${a}<small> 歲財務自由</small>`, "被動收入已經蓋過每月支出。從現在起，你不工作也活得下去，上班變成一種選擇。"],
    time: [`${pct}<small>% 的路</small>`, `49 歲了，被動收入達到每月支出的 ${pct}%，還沒完全自由。下次試試更早開始買資產，並避開分期。`],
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
async function make3d(canvas, stage) {
  const THREE = await import("three");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const STEP = 1.1, TH = 0.16, at = (i) => [(RING[i][0] - 1.5) * STEP, (RING[i][1] - 1.5) * STEP];
  const tex = (size, paint) => { const cv = document.createElement("canvas"); cv.width = cv.height = size; paint(cv.getContext("2d"), size);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; };

  // 格子：一塊薄方塊（側面用種類顏色）＋上面一張寫著格名的貼圖
  const box = new THREE.BoxGeometry(1, TH, 1), top = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  C.board.forEach((b, i) => {
    const [x, z] = at(i);
    const body = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(TC[b.t]).multiplyScalar(0.5) }));
    body.position.set(x, 0, z);
    const face = new THREE.Mesh(top, new THREE.MeshBasicMaterial({ map: tex(160, (g, n) => {
      g.fillStyle = "#1C2C27"; g.fillRect(0, 0, n, n);
      g.fillStyle = TC[b.t]; g.fillRect(0, n - 22, n, 22);
      g.fillStyle = "#E7EEE8"; g.font = `600 44px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(b.name, n / 2, n / 2 + 14);
    }) }));
    face.position.set(x, TH / 2 + 0.002, z);
    scene.add(body, face);
  });

  // 棋子：圓錐身體＋圓球頭
  const pawn = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.44, 24), new THREE.MeshBasicMaterial({ color: 0xc9a35b }));
  cone.position.y = 0.22;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe2c384 }));
  ball.position.y = 0.5;
  pawn.add(cone, ball); scene.add(pawn);
  const BASE = TH / 2;

  // 骰子：六面各一張點數貼圖。材質順序是 +x −x +y −y +z −z，對應點數 3 4 1 6 2 5
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), [3, 4, 1, 6, 2, 5].map((v) => new THREE.MeshBasicMaterial({ map: tex(96, (g, n) => {
    g.fillStyle = v % 2 ? "#E7EEE8" : "#D5DED7"; g.fillRect(0, 0, n, n);  // 相鄰面深淺不同，沒有燈光也看得出立體
    g.fillStyle = "#0F1A17"; for (const [px, py] of PIPS[v]) { g.beginPath(); g.arc(n / 2 + px * 26, n / 2 + py * 26, 9, 0, 7); g.fill(); }
  }) })));
  const UP = { 1: [0, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 6: [Math.PI, 0] };  // 讓該點數朝上的 [rotation.x, rotation.z]
  die.position.set(0, 0.35, 0); die.visible = false; scene.add(die);

  const draw = () => renderer.render(scene, cam);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.position.set(0, 7.9, 5.2); cam.lookAt(0, 0, 0.2); cam.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(resize).observe(stage);

  // 補間動畫：有動畫才重繪
  const tw = []; let raf = 0;
  function tick(now) {
    raf = 0;
    for (const a of [...tw]) { const k = Math.min(1, Math.max(0, (now - a.t0) / a.d)); a.f(k); if (k >= 1) { tw.splice(tw.indexOf(a), 1); a.done(); } }
    draw();
    if (tw.length) raf = requestAnimationFrame(tick);
  }
  const anim = (d, f) => new Promise((done) => { tw.push({ t0: performance.now(), d, f, done }); if (!raf) raf = requestAnimationFrame(tick); });
  const ease = (k) => 1 - (1 - k) ** 3, lerp = (a, b, k) => a + (b - a) * k;
  const BACK = -0.26;  // 棋子站在格子靠後的位置，不擋住格名
  function place(i) { const [x, z] = at(i); pawn.position.set(x, BASE, z + BACK); draw(); }
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", draw);

  return { resize, place,
    async move({ d, from, to }) {
      die.visible = true;
      const [rx, rz] = UP[d], x0 = die.rotation.x % (2 * Math.PI), z0 = die.rotation.z % (2 * Math.PI);
      await anim(620, (k) => { const e = ease(k);  // 骰子：邊翻邊跳，最後停在擲出的點數
        die.rotation.set(lerp(x0, rx + Math.PI * 4, e), lerp(0, Math.PI * 2, e), lerp(z0, rz + Math.PI * 2, e));
        die.position.y = 0.35 + Math.sin(k * Math.PI) * 0.9; });
      die.rotation.set(rx, 0, rz);
      for (let i = from; i !== to; ) {  // 棋子：一格一格跳
        const j = (i + 1) % RING.length, [ax, az] = at(i), [bx, bz] = at(j);
        await anim(170, (k) => pawn.position.set(lerp(ax, bx, k), BASE + Math.sin(k * Math.PI) * 0.35, lerp(az, bz, k) + BACK));
        i = j;
      }
    } };
}
/** 文字版棋盤：格子與骰子點數由流程函式更新，這裡不用做事。 */
const plain = { resize() {}, place() {}, async move() {} };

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
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  // three.js 等頁面載完、空檔時才抓（不跟首屏搶頻寬），按下開始時若還沒好就等它
  if (gl && !calm) kick = () => (ready ||= make3d($("gm-canvas"), $("gm-stage"))
    .then((v) => { view = v; document.body.classList.add("has3d"); })
    .catch((e) => { console.warn("3D 棋盤無法啟動，改用文字版", e); }));
  const later = () => setTimeout(kick, 1200);
  if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });

  $("gm-start").onclick = () => start(null);
  $("gm-resume").onclick = () => start(load().s);
  $("gm-quit").onclick = intro;
  $("gm-roll").onclick = onRoll;
  $("gm-opts").onclick = (e) => { const b = e.target.closest("button[data-o]"); if (b && !b.disabled) onOption(b.dataset.o); };
  $("gm-meter").onclick = () => { const st = $("gm-st"); st.hidden = !st.hidden; $("gm-meter").setAttribute("aria-expanded", String(!st.hidden)); hud(); };
  $("gm-result").onclick = (e) => { if (e.target.id === "gm-again") start(null); else if (e.target.id === "gm-tolearn") location.href = "learn.html"; };
  intro();
}
init();

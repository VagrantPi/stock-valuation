// 理財入門練習：是非滑卡。一回合 5 題；卡片用 three.js 畫（只有這一頁載入 three），
// 沒有 WebGL 或使用者設定「減少動態」時改用純文字卡（#lv-card），題庫與流程相同。
// 題庫：learn/questions.json；真實股票例子：data/summary.json；進度：localStorage sv.learn
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const SVQ = window.SV_Q || "", OPT = window.SV_OPT || { cache: "no-cache" };
const KEY = "sv.learn";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const store = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* 無痕模式：不記進度 */ } };
const TF = (v) => (v ? "對" : "錯");
const G = typeof GLOSSARY === "object" ? GLOSSARY : {};  // glossary.js 的全域名詞表

let DATA = null, SUM = null, view = null, ready = null, kick = () => null;
let st = null;       // 進行中的回合 { th, i, ans: [bool] }
let phase = "menu";  // menu | ask | busy | shown | result

/* ── 真實股票例子 ───────────────────────────────────────────── */
function example(q) {
  const e = q.ex, ss = SUM?.stocks?.filter((s) => s.fair > 0 && s.price > 0) || [];
  if (!e || !ss.length) return null;
  const by = (t) => (t === "max" ? ss.reduce((a, b) => (b.prem > a.prem ? b : a)) : t === "min" ? ss.reduce((a, b) => (b.prem < a.prem ? b : a)) : ss.find((s) => s.ticker === t));
  if (e.k === "yield") {
    const s = by(e.t);
    return s && s.yield > 0 ? { t: s.ticker, text: `${s.ticker} 現在的殖利率是 ${(s.yield * 100).toFixed(2)}%` } : null;
  }
  if (e.k === "trap") {
    const s = ss.find((x) => x.trap);
    return s ? { t: s.ticker, text: `${s.ticker} 目前就被這個網站標成「價值陷阱」` } : null;
  }
  if (e.k === "prem") {
    const s = by(e.t);
    if (!s) return null;
    const p = Math.round(Math.abs(s.prem) * 100);
    return { t: s.ticker, text: `${s.ticker} 現在的股價比估算的合理價${s.prem >= 0 ? "高" : "低"} ${p}%` };
  }
  return null;
}

/* ── 畫面：主題列表 ─────────────────────────────────────────── */
function show(id) { for (const k of ["lv-menu", "lv-play", "lv-result"]) $(k).hidden = k !== id; }

function menu() {
  phase = "menu"; st = null;
  const done = load().best || {};
  $("lv-themes").innerHTML = DATA.themes.map((t) => {
    const b = done[t.id];
    return `<button type="button" class="lv-th" data-t="${esc(t.id)}"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span>
      <em class="${b != null ? "done" : ""}">${b != null ? `最佳 ${b} / ${t.qs.length}` : `${t.qs.length} 題`}</em></button>`;
  }).join("");
  show("lv-menu");
}

/* ── 一回合 ────────────────────────────────────────────────── */
async function start(id) {
  const th = DATA.themes.find((t) => t.id === id);
  if (!th) return;
  await kick();
  st = { th, i: 0, ans: [] };
  $("lv-theme").textContent = th.name;
  show("lv-play");
  view.resize();
  ask();
}

function dots() {
  $("lv-dots").innerHTML = st.th.qs.map((q, k) =>
    `<i class="${k < st.ans.length ? (st.ans[k] === q.a ? "ok" : "bad") : k === st.i ? "cur" : ""}"></i>`).join("");
}

function ask() {
  const q = st.th.qs[st.i];
  phase = "ask";
  dots();
  $("lv-q").textContent = `第 ${st.i + 1} 題，共 ${st.th.qs.length} 題：${q.s}`;
  $("lv-a").hidden = true;
  $("lv-ans").hidden = false; $("lv-after").hidden = true;
  view.ask(q, st.i, st.th.qs.length);
}

function answer(val) {
  if (phase !== "ask") return;
  const q = st.th.qs[st.i], ok = val === q.a, ex = example(q);
  phase = "busy";
  st.ans.push(val);
  dots();
  $("lv-a").innerHTML = `<b class="${ok ? "ok" : "bad"}">${ok ? "✓ 答對了" : "✗ 答錯了"}</b>這句話是「${TF(q.a)}」的。${esc(q.why)}${ex ? `<span class="ex">例：${esc(ex.text)}</span>` : ""}`;
  $("lv-a").hidden = false;
  const term = q.term && G[q.term];
  $("lv-more").innerHTML =
    (term ? `<button type="button" data-g="${esc(q.term)}" class="glink">名詞：${esc(term.t)}</button>` : "") +
    (ex ? `<a href="stock.html#/${encodeURIComponent(ex.t)}">看 ${esc(ex.t)} 的估值</a>` : "");
  $("lv-next").textContent = st.i + 1 < st.th.qs.length ? "下一題" : "看結果";
  $("lv-ans").hidden = true; $("lv-after").hidden = false;
  view.reveal(q, ok, ex, () => { phase = "shown"; $("lv-next").focus({ preventScroll: true }); });
}

function next() {
  if (phase !== "shown") return;
  phase = "busy";
  view.leave(() => {
    st.i++;
    if (st.i < st.th.qs.length) ask(); else result();
  });
}

function result() {
  phase = "result";
  const qs = st.th.qs, n = qs.filter((q, k) => st.ans[k] === q.a).length;
  const o = load(); o.best = o.best || {};
  o.best[st.th.id] = Math.max(o.best[st.th.id] ?? 0, n);
  store(o);
  const idx = DATA.themes.indexOf(st.th), nx = DATA.themes[idx + 1];
  $("lv-result").innerHTML = `<h2>${esc(st.th.name)}</h2>
    <p class="lv-score" aria-label="答對 ${n} 題，共 ${qs.length} 題">${n}<small> / ${qs.length}</small></p>
    <p class="lv-lede">${n === qs.length ? "全對。這個主題的觀念你都有了。" : `答錯的 ${qs.length - n} 題再看一次解釋，下面每題都可以點名詞看更多。`}</p>
    <div class="lv-act">${nx ? `<button type="button" class="lv-go" data-t="${esc(nx.id)}">下一個主題：${esc(nx.name)}</button>` : `<button type="button" class="lv-go" data-home>去看合理價</button>`}</div>
    <div class="lv-more"><button type="button" data-t="${esc(st.th.id)}">再玩一次</button><button type="button" data-menu>換主題</button></div>
    <ol class="lv-rev">${qs.map((q, k) => {
      const ok = st.ans[k] === q.a, term = q.term && G[q.term];
      return `<li><i class="${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"}</i><b>${esc(q.s)}</b>
        <p>這句話是「${TF(q.a)}」的。${esc(q.why)}</p>${term ? `<button type="button" class="glink" data-g="${esc(q.term)}">名詞：${esc(term.t)}</button>` : ""}</li>`;
    }).join("")}</ol>`;
  show("lv-result");
  scrollTo(0, 0);
}

/* ── 3D 卡片（three.js）────────────────────────────────────── */
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
// 卡面顏色取自 CSS 變數（跟著淺色／深色主題），每次畫卡片前讀一次
const C = {};
const cssv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const syncC = () => Object.assign(C, { face: cssv("--raised"), ink: cssv("--ink"), ink2: cssv("--ink-2"), mut: cssv("--ink-mut"),
  brass: cssv("--brass-2"), ok: cssv("--ok"), bad: cssv("--bad"), rule: cssv("--axis") });

/** 中文逐字換行；英數與符號連在一起不拆；行首不放標點。 */
function wrap(g, text, maxW) {
  const out = []; let line = "";
  for (const tk of text.match(/[A-Za-z0-9$%.+\-−]+|[\s\S]/g) || []) {
    if (line && g.measureText(line + tk).width > maxW && !/^[，。、；：？！）」』％%]$/.test(tk)) { out.push(line); line = tk.trimStart(); }
    else line += tk;
  }
  if (line) out.push(line);
  return out;
}
function paintBase(g, W, H) {
  syncC();
  g.clearRect(0, 0, W, H);
  g.fillStyle = C.face; g.beginPath(); g.roundRect(0, 0, W, H, 30); g.fill();
  g.textBaseline = "middle";
}
function paintFront(cv, q, i, n) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  paintBase(g, W, H);
  g.textAlign = "left"; g.fillStyle = C.mut; g.font = `600 26px ${FONT}`;
  g.fillText(`第 ${i + 1} 題，共 ${n} 題`, 52, 78);
  g.font = `600 48px ${FONT}`; g.fillStyle = C.ink;
  const lines = wrap(g, q.s, W - 104), lh = 74, y0 = H / 2 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, k) => g.fillText(l, 52, y0 + k * lh));
  g.textAlign = "center"; g.fillStyle = C.brass; g.font = `600 28px ${FONT}`;
  g.fillText("這句話對嗎？", W / 2, H - 78);
}
function paintBack(cv, q, ok, ex) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  paintBase(g, W, H);
  g.textAlign = "left";
  g.fillStyle = ok ? C.ok : C.bad; g.font = `700 54px ${FONT}`;
  g.fillText(ok ? "✓ 答對了" : "✗ 答錯了", 52, 104);
  g.fillStyle = C.ink2; g.font = `500 30px ${FONT}`;
  g.fillText(`這句話是「${TF(q.a)}」的`, 52, 172);
  g.fillStyle = C.rule; g.fillRect(52, 216, W - 104, 2);
  g.fillStyle = C.ink; g.font = `500 37px ${FONT}`;
  let y = 282;
  for (const l of wrap(g, q.why, W - 104)) { g.fillText(l, 52, y); y += 58; }
  if (ex) {
    g.fillStyle = C.brass; g.font = `500 31px ${FONT}`; y += 26;
    for (const l of wrap(g, "例：" + ex.text, W - 104)) { g.fillText(l, 52, y); y += 48; }
  }
}

async function make3d(canvas, stage) {
  const THREE = await import("three");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: devicePixelRatio < 2, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const W = 3.2, H = 4.48, D = 0.07;  // 卡片比例 5:7，貼圖 640×896
  const face = () => {
    const cv = document.createElement("canvas"); cv.width = 640; cv.height = 896;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return { cv, tex };
  };
  const F = face(), B = face();
  const R = 0.19, sh = new THREE.Shape();  // 圓角矩形拉出厚度當卡片本體
  sh.moveTo(-W / 2 + R, -H / 2); sh.lineTo(W / 2 - R, -H / 2); sh.absarc(W / 2 - R, -H / 2 + R, R, -Math.PI / 2, 0);
  sh.lineTo(W / 2, H / 2 - R); sh.absarc(W / 2 - R, H / 2 - R, R, 0, Math.PI / 2);
  sh.lineTo(-W / 2 + R, H / 2); sh.absarc(-W / 2 + R, H / 2 - R, R, Math.PI / 2, Math.PI);
  sh.lineTo(-W / 2, -H / 2 + R); sh.absarc(-W / 2 + R, -H / 2 + R, R, Math.PI, Math.PI * 1.5);
  const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -D / 2);
  const faceGeo = new THREE.PlaneGeometry(W - 0.09, H - 0.09);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({ color: 0xc9a35b }));  // 黃銅邊
  const front = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: F.tex, transparent: true }));
  const back = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: B.tex, transparent: true }));
  front.position.z = D / 2 + 0.003; back.position.z = -D / 2 - 0.003; back.rotation.y = Math.PI;
  const card = new THREE.Group(); card.add(body, front, back);
  const underColor = () => (document.documentElement.dataset.theme === "light" ? 0xd8cfbd : 0x2c4037);
  const under = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({ color: underColor() }));  // 下一張的影子，做出一疊的感覺
  under.position.set(0, -0.3, -0.35); under.scale.setScalar(0.955);
  scene.add(under, card);

  let upp = 0.01;  // 每個螢幕像素對應的世界單位（拖曳換算用）
  const draw = () => renderer.render(scene, cam);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const t = Math.tan((cam.fov * Math.PI) / 360);
    cam.position.z = Math.max(H / 0.86 / (2 * t), W / 0.8 / (2 * t * cam.aspect));  // 卡片最多占高 86%、寬 80%
    cam.updateProjectionMatrix();
    upp = (2 * t * cam.position.z) / h;
    draw();
  }
  new ResizeObserver(resize).observe(stage);

  // 補間動畫：有動畫才跑 requestAnimationFrame，靜止時不重繪（省電）
  const tw = []; let raf = 0;
  const out = (k) => 1 - (1 - k) ** 3, back3 = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  function tick(now) {
    raf = 0;
    for (const a of [...tw]) {
      const k = Math.min(1, Math.max(0, (now - a.t0) / a.d));
      a.f(a.e(k));
      if (k >= 1) { tw.splice(tw.indexOf(a), 1); a.done?.(); }
    }
    draw();
    if (tw.length) raf = requestAnimationFrame(tick);
  }
  function anim(d, f, e = out, done) { tw.push({ t0: performance.now(), d, f, e, done }); if (!raf) raf = requestAnimationFrame(tick); }
  const lerp = (a, b, k) => a + (b - a) * k;

  const side = (dx) => { const k = Math.min(1, Math.abs(dx) / 90); $("lv-l").style.opacity = dx < 0 ? k : 0; $("lv-r").style.opacity = dx > 0 ? k : 0; };
  function pose(dx) {  // 拖曳中的姿勢：跟著手指平移並微微傾斜
    card.position.x = dx * upp; card.rotation.z = -dx * upp * 0.09; card.position.y = -Math.abs(dx) * upp * 0.06;
    side(dx);
  }

  // 拖曳／甩出：pointer events；放開時位移或速度夠大就算回答
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (phase === "shown") { next(); return; }
    if (phase !== "ask" || tw.length) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x0: e.clientX, dx: 0, v: 0, t: e.timeStamp, x: e.clientX };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = 0.6 * drag.v + 0.4 * ((e.clientX - drag.x) / dt); drag.t = e.timeStamp; drag.x = e.clientX;
    drag.dx = e.clientX - drag.x0;
    pose(drag.dx); draw();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, v } = drag; drag = null;
    const far = Math.min(110, stage.clientWidth * 0.24);
    if (e.type === "pointerup" && (Math.abs(dx) > far || (Math.abs(v) > 0.55 && Math.abs(dx) > 24))) answer(dx > 0);
    else anim(260, (k) => pose(lerp(dx, 0, k)), back3);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { F.tex.needsUpdate = B.tex.needsUpdate = true; draw(); });
  // 切換淺色／深色：用新顏色重畫目前的正反面
  let lastF = null, lastB = null;
  addEventListener("sv:theme", () => {
    under.material.color.setHex(underColor());
    if (lastF) { paintFront(F.cv, ...lastF); F.tex.needsUpdate = true; }
    if (lastB) { paintBack(B.cv, ...lastB); B.tex.needsUpdate = true; }
    draw();
  });

  return {
    resize,
    ask(q, i, n) {
      lastF = [q, i, n]; paintFront(F.cv, q, i, n); F.tex.needsUpdate = true;
      card.rotation.set(0, 0, 0); card.position.set(0, 0, 0); side(0);
      $("lv-tip").textContent = "左右滑動卡片，或按按鈕回答";
      anim(320, (k) => { card.position.y = lerp(-0.3, 0, k); card.position.z = lerp(-0.35, 0, k); card.scale.setScalar(lerp(0.955, 1, k)); });
    },
    reveal(q, ok, ex, done) {
      lastB = [q, ok, ex]; paintBack(B.cv, q, ok, ex); B.tex.needsUpdate = true;
      const x = card.position.x, y = card.position.y, z = card.rotation.z, dir = x < 0 ? -1 : 1;
      side(0);
      anim(520, (k) => {  // 回到中間同時翻面
        card.position.x = lerp(x, 0, k); card.position.y = lerp(y, 0, k); card.rotation.z = lerp(z, 0, k);
        card.rotation.y = lerp(0, Math.PI * dir, k); card.position.z = Math.sin(k * Math.PI) * 0.9;
      }, out, done);
    },
    leave(done) {
      anim(260, (k) => { card.position.y = lerp(0, H * 1.25, k * k); card.rotation.z = lerp(0, 0.12, k); }, (k) => k, done);
    },
  };
}

/** 文字版：內容都在 #lv-card（由流程函式更新），這裡不用做事。 */
const plain = { resize() {}, ask() {}, reveal(q, ok, ex, done) { done(); }, leave(done) { done(); } };

/* ── 啟動 ──────────────────────────────────────────────────── */
async function init() {
  const [qr, sr] = await Promise.all([
    window.SV_PRE?.questions || fetch("learn/questions.json" + SVQ, OPT).catch(() => null),
    window.SV_PRE?.summary || fetch("data/summary.json" + SVQ, OPT).catch(() => null),
  ]);
  if (!qr?.ok) { $("lv-themes").innerHTML = `<p class="muted">題庫載入失敗，請重新整理。</p>`; return; }
  DATA = await qr.json();
  try { SUM = sr?.ok ? await sr.json() : null; } catch { SUM = null; }  // 沒有股票資料時只是少了例子

  view = plain;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  // 選單先畫出來；three.js 等頁面載完、空檔時才抓（不跟首屏搶頻寬），按下主題時若還沒好就等它
  kick = () => (ready ||= make3d($("lv-canvas"), $("lv-stage"))
    .then((v) => { view = v; document.body.classList.add("has3d"); })
    .catch((e) => { console.warn("3D 卡片無法啟動，改用文字版", e); }));
  if (!gl || calm) kick = () => null;
  const later = () => setTimeout(kick, 1200);
  if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });

  $("lv-themes").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) start(b.dataset.t); };
  $("lv-result").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.t) start(b.dataset.t); else if ("menu" in b.dataset) menu(); else if ("home" in b.dataset) location.href = "fair.html";
  };
  $("lv-quit").onclick = menu;
  $("lv-no").onclick = () => answer(false);
  $("lv-yes").onclick = () => answer(true);
  $("lv-next").onclick = next;
  addEventListener("keydown", (e) => {
    if (document.body.classList.contains("gopen") || e.target.closest?.("dialog[open]")) return;
    if (phase === "ask" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); answer(e.key === "ArrowRight"); }
    else if (phase === "shown" && e.key === "ArrowRight") { e.preventDefault(); next(); }
  });
  menu();
}
init();

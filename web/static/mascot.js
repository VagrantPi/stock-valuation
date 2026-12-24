// 山雀小幫手：網站吉祥物（只放主網站頁面；學習頁與遊戲頁不載入）
// - 平常坐在右下角（手機在底部分頁列上方），點一下說一句話：白話小知識／推薦入門文章／啾／依頁面說話，隨機出現
// - 拖走＝趕走：小跑步到放開那個高度的視窗右緣躲起來，只露出頭；點頭會探出來，把頭往左拖出來就回到右下角
// - 存 localStorage：sv.bird（shijukara 白頰山雀／yamagara 赤腹山雀／shimaenaga 銀喉長尾山雀／off 不顯示）、
//   sv.mascot（{ h: 1 躲著, y: 躲的高度佔視窗高度的比例 }）
// - <html data-bird> 讓 settings.js 在設定面板加「山雀小幫手」；設定改了會發 sv:bird 事件
(() => {
  const root = document.documentElement;
  const BIRDS = ["shijukara", "yamagara", "shimaenaga"];
  const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  root.dataset.bird = BIRDS.includes(get("sv.bird")) || get("sv.bird") === "off" ? get("sv.bird") : "shijukara";

  // 三種鳥共用一副骨架，只換顏色（頭朝左，方便躲在右緣只露出頭）
  const PAL = {
    shijukara: { cap: "#1f2124", face: "#f8f6f0", bib: "#1f2124", belly: "#eceae2", back: "#8f9b52", wing: "#6c7782", bar: "#f1f1ea", tail: "#3d434a", tie: 1, nape: "#f8f6f0" },
    yamagara: { cap: "#1f2124", face: "#f2e2bd", bib: "#1f2124", belly: "#c4692f", back: "#7d8996", wing: "#68727d", bar: "", tail: "#5a636d", nape: "#f2e2bd" },
    shimaenaga: { cap: "#fbfaf6", face: "#fbfaf6", bib: "", belly: "#f6f3ee", back: "#2b2a2c", wing: "#2b2a2c", bar: "#e8e3dc", tail: "#2b2a2c", long: 1, scap: "#c99a94" },
  };
  // 圓圓胖胖：頭和身體幾乎是同一顆球，腳很短，尾巴只露一小截
  const svg = (b) => {
    const p = PAL[b];
    const tail = p.long
      ? `<path d="M86 62 L119 73 L117 78.5 L84 71 Z" fill="${p.tail}"/><path d="M88 66 L118 75.5" stroke="#f3efe8" stroke-width="1.2"/>`
      : `<path d="M86 62 L104 68 L101 74.5 L84 71 Z" fill="${p.tail}"/>`;
    return `<svg viewBox="0 0 120 100" aria-hidden="true" focusable="false">
      <defs><clipPath id="svb-c"><ellipse cx="57" cy="58" rx="33" ry="31"/></clipPath></defs>
      <ellipse class="sh" cx="57" cy="96" rx="29" ry="3.4"/>
      <g class="t">${tail}</g>
      <g class="lg" stroke="#7a736c" stroke-width="2.8" stroke-linecap="round" fill="none">
        <g class="l1"><path d="M48 86 L47.5 93.5 M47.5 93.5 L43 95 M47.5 93.5 L52 95"/></g>
        <g class="l2"><path d="M61 86 L61.5 93.5 M61.5 93.5 L57 95 M61.5 93.5 L66 95"/></g>
      </g>
      <g class="b">
        <ellipse cx="57" cy="58" rx="33" ry="31" fill="${p.belly}"/>
        <g clip-path="url(#svb-c)">
          <ellipse cx="78" cy="38" rx="32" ry="21" fill="${p.back}"/>
          ${p.scap ? `<ellipse cx="78" cy="57" rx="13" ry="6.5" fill="${p.scap}"/>` : ""}
          ${p.tie ? `<path d="M35 56 Q46 68 49 92 L57 92 Q55 67 45 54 Z" fill="${p.bib}"/>` : ""}
          <ellipse cx="46" cy="78" rx="18" ry="8" fill="#fff" opacity=".08"/>
        </g>
      </g>
      <g class="w">
        <path d="M58 55 Q74 46 88 60 Q80 72 62 70 Q53 64 58 55 Z" fill="${p.wing}"/>
        ${p.bar ? `<path d="M62 58 Q72 54 82 60" stroke="${p.bar}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : ""}
        <path d="M73 67 Q80 65 86 61.5 M69 69 Q76 68.5 82 66" stroke="rgba(0,0,0,.22)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      </g>
      <g class="h">
        <ellipse cx="40" cy="40" rx="23" ry="21" fill="${p.cap}"/>
        ${b === "yamagara" ? `<ellipse cx="31" cy="42" rx="12.5" ry="11.5" fill="${p.face}"/><ellipse cx="43" cy="50" rx="13" ry="7.5" fill="${p.face}"/>`
          : b === "shijukara" ? `<ellipse cx="40" cy="47" rx="16" ry="10" fill="${p.face}"/>` : ""}
        ${p.nape ? `<ellipse cx="56" cy="30" rx="3.8" ry="2.8" fill="${p.nape}"/>` : ""}
        ${p.bib ? `<ellipse cx="33" cy="59" rx="10" ry="5.5" fill="${p.bib}"/>` : ""}
        <g class="e"><circle cx="29" cy="41" r="${p.long ? 3.9 : 3.4}" fill="#121212"/><circle cx="27.8" cy="39.7" r="1.15" fill="#fff"/></g>
        <path d="${p.long ? "M18 44 L13.5 45.5 L18 47 Z" : "M18.5 42.5 L11.5 45 L18.5 47.5 Z"}" fill="#2b2622"/>
        <ellipse class="ck" cx="35" cy="51" rx="4" ry="2.4" fill="#f2a7a0" opacity=".55"/>
      </g>
    </svg>`;
  };

  const css = `
.svb { position: fixed; z-index: 45; right: 18px; bottom: 18px; width: 84px; height: 70px; padding: 0; margin: 0; border: 0; background: none;
  cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
.svb:focus-visible { outline: 2px solid var(--brass); outline-offset: 2px; border-radius: 12px; }
.svb.free { right: auto; bottom: auto; }
.svb.drag { cursor: grabbing; }
.svb .fl { width: 100%; height: 100%; transition: transform .15s; }
.svb.face-r .fl { transform: scaleX(-1); }
.svb svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 1px 1.5px rgba(40,30,20,.18)); }
:root[data-theme="dark"] .svb svg { filter: drop-shadow(0 0 1.2px rgba(255,255,255,.35)) drop-shadow(0 1px 2px rgba(0,0,0,.4)); }
.svb .sh { fill: rgba(40,30,20,.13); }
.svb.free .sh { opacity: 0; }
.svb .e { transform-box: fill-box; transform-origin: center; animation: svb-blink 4.8s infinite; }
.svb .h { transform-box: view-box; transform-origin: 48px 60px; transition: transform .3s; }
.svb .w { transform-box: view-box; transform-origin: 60px 60px; }
.svb .l1 { transform-box: view-box; transform-origin: 48px 86px; }
.svb .l2 { transform-box: view-box; transform-origin: 61px 86px; }
.svb.hid .h { transform: rotate(-10deg); }
.svb.tilt .h { animation: svb-tilt .9s ease; }
.svb.hop .fl { animation: svb-hop .5s ease; }
.svb.run .fl { animation: svb-bob .2s infinite alternate ease-in-out; }
.svb.run .l1 { animation: svb-leg .2s infinite alternate ease-in-out; }
.svb.run .l2 { animation: svb-leg .2s infinite alternate-reverse ease-in-out; }
.svb.drag .w { animation: svb-flap .14s infinite alternate ease-in-out; }
.svb.drag .lg { transform: translateY(-2px); }
.svb.slide { transition: left .35s cubic-bezier(.3,.7,.3,1); }
@keyframes svb-blink { 0%, 93%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.12); } }
@keyframes svb-tilt { 0% { transform: none; } 30%, 70% { transform: rotate(-16deg); } 100% { transform: none; } }
@keyframes svb-hop { 0%, 100% { translate: 0 0; } 40% { translate: 0 -14px; } 70% { translate: 0 0; } 82% { translate: 0 -3px; } }
@keyframes svb-bob { from { translate: 0 0; } to { translate: 0 -4px; } }
@keyframes svb-leg { from { transform: rotate(-28deg); } to { transform: rotate(24deg); } }
@keyframes svb-flap { from { transform: rotate(0); } to { transform: rotate(-24deg); } }
.svb-say { position: fixed; z-index: 46; max-width: min(280px, calc(100vw - 32px)); padding: 12px 14px; border-radius: 14px 14px 4px 14px;
  background: var(--raised); color: var(--ink); box-shadow: var(--shadow-md), inset 0 0 0 1px var(--ring);
  font-size: 14px; line-height: 1.55; opacity: 0; transform: translateY(6px) scale(.97); transform-origin: bottom right;
  transition: opacity .18s, transform .18s; pointer-events: none; }
.svb-say.on { opacity: 1; transform: none; pointer-events: auto; }
.svb-say p { margin: 0; }
.svb-say .k { display: block; font-size: 11.5px; font-weight: 700; color: var(--brass-2); letter-spacing: .04em; margin-bottom: 3px; }
.svb-say b { font-family: var(--serif); }
.svb-say .go { display: inline-block; margin-top: 8px; padding: 0; border: 0; background: none; font: inherit; font-size: 13.5px; font-weight: 700;
  color: var(--brass-2); cursor: pointer; text-decoration: none; }
.svb-say .go:hover { text-decoration: underline; }
.svb-say.chirp { font-family: var(--serif); font-size: 18px; padding: 8px 16px; }
@media (max-width: 720px) { .svb { right: 12px; bottom: calc(70px + env(safe-area-inset-bottom)); width: 72px; height: 60px; } }
@media (prefers-reduced-motion: reduce) {
  .svb .e, .svb.tilt .h, .svb.hop .fl, .svb.run .fl, .svb.run .l1, .svb.run .l2, .svb.drag .w { animation: none; }
  .svb.slide, .svb .h, .svb-say { transition: none; }
}
@media print { .svb, .svb-say { display: none !important; } }`;
  document.head.insertAdjacentHTML("beforeend", `<style id="svb-css">${css}</style>`);

  const el = document.createElement("button");
  el.type = "button";
  el.className = "svb";
  el.innerHTML = `<span class="fl"></span>`;
  const say = document.createElement("div");
  say.className = "svb-say";
  say.setAttribute("role", "status");
  say.setAttribute("aria-live", "polite");
  document.body.append(el, say);

  const NAME = { shijukara: "白頰山雀", yamagara: "赤腹山雀", shimaenaga: "銀喉長尾山雀" };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const PEEK = () => (el.offsetWidth * 0.42), OUT = () => (el.offsetWidth * 0.8);
  let st = { h: 0, y: 0.5 };
  try { st = { ...st, ...JSON.parse(get("sv.mascot", "{}")) }; } catch {}
  const save = () => put("sv.mascot", JSON.stringify({ h: st.h ? 1 : 0, y: +st.y.toFixed(3) }));

  function draw() {
    const b = root.dataset.bird;
    el.hidden = b === "off";
    if (b === "off") { closeSay(); return; }
    el.querySelector(".fl").innerHTML = svg(b);
    el.setAttribute("aria-label", st.h ? `${NAME[b]}躲在右邊，點一下讓牠探頭，按 Enter 讓牠回來` : `${NAME[b]}小幫手，點一下聽牠說話，拖走讓牠躲起來`);
  }

  // 躲的高度：避開頁首（上方 70px）與手機底部分頁列
  const topBound = () => 70;
  const botBound = () => innerHeight - el.offsetHeight - (matchMedia("(max-width: 720px)").matches ? 76 : 12);
  const clampY = (y) => Math.max(topBound(), Math.min(botBound(), y));
  function placeHidden(peek) {
    el.classList.add("free", "hid");
    el.style.top = clampY(st.y * innerHeight) + "px";
    el.style.left = innerWidth - (peek ? OUT() : PEEK()) + "px";
  }
  function placeSit() {
    el.classList.remove("free", "hid", "peek");
    el.style.left = el.style.top = "";
  }
  // 從現在的位置跑到新位置（FLIP：先量、換位置、再用 transform 從舊位置跑過去）
  function runTo(apply, done) {
    const a = el.getBoundingClientRect();
    el.classList.remove("slide");
    apply();
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left, dy = a.top - b.top, dist = Math.hypot(dx, dy);
    if (still.matches || dist < 3) { done?.(); return; }
    el.classList.toggle("face-r", dx < 0);
    el.style.transition = "none";
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    void el.offsetWidth;
    el.classList.add("run");
    const ms = Math.max(260, Math.min(1100, dist * 1.7));
    el.style.transition = `transform ${ms}ms cubic-bezier(.35,.1,.4,1)`;
    el.style.transform = "";
    let end = false;
    const fin = () => { if (end) return; end = true; el.classList.remove("run", "face-r"); el.style.transition = ""; done?.(); };
    el.addEventListener("transitionend", fin, { once: true });
    setTimeout(fin, ms + 80);
  }
  const hide = (y) => { st.h = 1; st.y = clampY(y) / innerHeight; save(); closeSay(); runTo(() => placeHidden(false)); draw(); };
  const comeBack = () => { st.h = 0; save(); runTo(placeSit, () => anim("hop")); draw(); };
  const anim = (c) => { if (still.matches) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 950); };

  // ── 說話 ──
  let sayT = 0;
  function closeSay() { say.classList.remove("on"); clearTimeout(sayT); }
  function show(html, cls = "") {
    say.className = "svb-say " + cls;
    say.innerHTML = html;
    const r = el.getBoundingClientRect();
    say.style.right = Math.max(12, innerWidth - r.right + 4) + "px";
    say.style.bottom = innerHeight - r.top + 6 + "px";
    say.style.left = "auto";
    requestAnimationFrame(() => say.classList.add("on"));
    clearTimeout(sayT);
    sayT = setTimeout(closeSay, 9000);
  }
  say.addEventListener("pointerenter", () => clearTimeout(sayT));
  say.addEventListener("pointerleave", () => { clearTimeout(sayT); sayT = setTimeout(closeSay, 4000); });
  document.addEventListener("pointerdown", (e) => { if (!say.contains(e.target) && !el.contains(e.target)) closeSay(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSay(); });

  const PAGE = {
    "pg-hm": ["股價每個交易日隔天早上更新，可以常回來看看。", "看不懂的話用「白話」說法；想看原始數字就切「專業」。", "第一次來？從「第 1 步」開始就好。"],
    "pg-ov": ["量尺上的針越靠左越便宜，越靠右越貴。", "標著「價值陷阱」的，看起來便宜，但體質分數偏低，要小心。", "合理價是幾種算法加權出來的，只是參考，不構成投資建議。"],
    "pg-stock": ["點上面不同的估值方法，可以看每一種是怎麼算的。", "看到不懂的名詞，點旁邊的「?」就有白話說明。", "合理價只是參考，不構成投資建議喔。"],
    "pg-cal": ["這裡有聯準會、物價、就業和財報的日子。", "大事當天股價常常動得比平常大，可以看看過去的反應。"],
    "pg-rl": ["從第一篇開始讀就好，一篇大約兩分鐘。", "讀過的文章會標「讀過了」，隨時可以回來複習。"],
    "pg-rd": ["往下捲慢慢看，圖會跟著變。", "最後有小測驗，答錯也沒關係。", "讀到一半想看別篇？右上角有「目錄」。"],
    "pg-pv": ["這頁寫了網站在你的瀏覽器裡存了什麼。", "設定和讀過紀錄都只存在你的瀏覽器裡。"],
  };
  const pageKey = () => Object.keys(PAGE).find((k) => document.body.classList.contains(k));

  let glossLoad = null;
  const gloss = () => (typeof GLOSSARY !== "undefined" ? Promise.resolve() : (glossLoad ||= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "glossary.js" + (window.SV_Q || ""); s.onload = ok; s.onerror = no; document.head.append(s);
  })));
  async function sayTip() {
    await gloss();
    const keys = Object.keys(GLOSSARY).filter((k) => GLOSSARY[k].one);
    const k = pick(keys), g = GLOSSARY[k];
    show(`<span class="k">白話小知識</span><p><b>${g.t}</b>：${g.one}</p><button type="button" class="go" data-g="${k}">看完整說明 →</button>`);
  }
  let artList = null;
  async function sayRead() {
    artList ||= fetch("read.html" + (window.SV_Q || ""), window.SV_OPT).then((r) => r.text()).then((t) =>
      [...new DOMParser().parseFromString(t, "text/html").querySelectorAll(".rl-list a[data-id]")].map((a) => ({ id: a.dataset.id, href: a.getAttribute("href"), t: a.querySelector("b")?.textContent || "" })));
    const list = await artList;
    let read = {};
    try { read = JSON.parse(get("sv.read", "{}")); } catch {}
    const here = location.pathname.split("/").pop();
    const left = list.filter((a) => !read[a.id] && a.href !== here);
    if (!list.length) throw 0;
    if (left.length) show(`<span class="k">今天讀一篇？</span><p>${read && Object.keys(read).length ? "接著讀這篇" : "先從這篇開始"}，大約兩分鐘：</p><a class="go" href="${left[0].href}">〈${left[0].t}〉→</a>`);
    else show(`<span class="k">讀完了！</span><p>入門文章你都讀過了，好厲害。要不要複習一篇？</p><a class="go" href="${pick(list).href}">隨便挑一篇 →</a>`);
  }
  const sayChirp = () => { anim("hop"); show(pick(["啾！", "啾啾～", "啾？", "（歪頭）"]), "chirp"); };
  const sayPage = () => { const k = pageKey(); if (!k) throw 0; anim("tilt"); show(`<p>${pick(PAGE[k])}</p>`); };
  let last = "";
  async function speak() {
    if (say.classList.contains("on")) { closeSay(); return; }
    const kinds = ["tip", "read", "chirp", "page"].filter((k) => k !== last);
    const k = pick(kinds); last = k;
    try { await ({ tip: sayTip, read: sayRead, chirp: sayChirp, page: sayPage })[k](); }
    catch { sayChirp(); }
  }
  say.addEventListener("click", (e) => {
    const g = e.target.closest("[data-g]");
    if (g && typeof openGlossary === "function") { e.preventDefault(); e.stopPropagation(); closeSay(); openGlossary(g.dataset.g); }
  }, true);

  let peekT = 0, hints = 0;
  function peek() {
    clearTimeout(peekT);
    el.classList.add("slide");
    placeHidden(true);
    anim("tilt");
    if (hints++ < 2) setTimeout(() => show(`<p>想要我回來，就把我往左拖出來。</p>`), 250);
    peekT = setTimeout(() => { if (st.h && !drag) placeHidden(false); }, 2600);
  }

  // ── 拖曳：移動超過 6px 才算拖，不然當成點一下 ──
  let down = null, drag = false;
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const r = el.getBoundingClientRect();
    down = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, id: e.pointerId };
    drag = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
  });
  el.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!drag && Math.hypot(dx, dy) < 6) return;
    if (!drag) {
      drag = true;
      clearTimeout(peekT); closeSay();
      el.classList.remove("slide", "hid");
      el.classList.add("free", "drag");
    }
    el.style.left = Math.min(innerWidth - 20, Math.max(-20, down.l + dx)) + "px";
    el.style.top = Math.min(innerHeight - 30, Math.max(0, down.t + dy)) + "px";
  });
  const up = (e) => {
    if (!down || e.pointerId !== down.id) return;
    const wasDrag = drag, moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null; drag = false;
    el.classList.remove("drag");
    if (!wasDrag) { if (e.type === "pointerup") st.h ? peek() : speak(); return; }
    const y = el.getBoundingClientRect().top;
    if (st.h) e.clientX < innerWidth - 110 ? comeBack() : hide(y);
    else moved > 50 ? hide(y) : (st.h = 0, runTo(placeSit));
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  // 鍵盤：Enter／空白鍵。坐著時說話，躲著時回來
  el.addEventListener("click", (e) => { if (e.detail === 0) st.h ? comeBack() : speak(); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());

  addEventListener("resize", () => { if (st.h && !drag) placeHidden(false); });
  addEventListener("sv:bird", draw);
  addEventListener("storage", (e) => { if (e.key === "sv.bird") { root.dataset.bird = e.newValue || "shijukara"; draw(); } });

  draw();
  if (st.h) placeHidden(false);
})();

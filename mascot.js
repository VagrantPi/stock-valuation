// 山雀小幫手：網站吉祥物（只放主網站頁面；學習頁與遊戲頁不載入）
// - 平常坐在右下角（手機在底部分頁列上方），點一下說一句話：白話小知識／推薦入門文章／啾／依頁面說話，隨機出現
// - 拖到哪裡放開就停在哪裡（換頁也記得）；拖到碰到左右邊緣會被吸過去，躲著只露出臉，點一下會探出來，拖出來就停在新位置
// - 沒人理牠時隨機輪流做一個小動作：散步、東張西望、啄地、伸展翅膀、抖毛、打瞌睡（躲著時只探頭和張望）
// - 存 localStorage：sv.bird（shimaenaga 銀喉長尾山雀，預設／shijukara 白頰山雀／yamagara 赤腹山雀／off 不顯示）、
//   sv.mascot（{ m: sit 右下角｜free 自己擺的位置｜hide 躲著, x: 中心佔視窗寬度的比例, y: 上緣佔視窗高度的比例, s: 躲在哪邊 l｜r }）
// - <html data-bird> 讓 settings.js 在設定面板加「山雀小幫手」；設定改了會發 sv:bird 事件
(() => {
  const root = document.documentElement;
  const BIRDS = ["shimaenaga", "shijukara", "yamagara"];
  const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  root.dataset.bird = BIRDS.includes(get("sv.bird")) || get("sv.bird") === "off" ? get("sv.bird") : BIRDS[0];

  // 三種鳥共用一個輪廓（頭窄肚子寬的雞蛋形，微微側身朝左看向頁面），平塗、沒有外框線；只換花色
  const BODY = "M45 10 C63 10 74 21 80 38 C85 51 92 57 91 70 C90 86 74 92 50 92 C25 92 10 86 10 68 C10 56 15 48 18 36 C22 20 30 10 45 10 Z";
  const CAP = `<path d="M0 0 H100 V25 Q72 18 50 21 Q32 24 10 34 V0 Z" fill="#2a2a2d"/>`;
  const SHORT = "M76 74 Q90 78 98 88 Q86 88 72 82 Z", LONG = "M74 72 Q96 76 112 92 Q92 88 70 80 Z";
  const PAL = {
    shimaenaga: { body: "#fffdf9", wing: "#3b3533", tail: "#3b3533", td: LONG,
      mark: `<ellipse cx="79" cy="52" rx="5" ry="2.8" transform="rotate(38 79 52)" fill="#dcaaa2"/>` },
    shijukara: { body: "#fffdf9", wing: "#7b8794", tail: "#4d555e", td: SHORT,
      mark: `<ellipse cx="90" cy="54" rx="17" ry="12" fill="#a8b162"/>${CAP}<path d="M39.5 45 Q45 43 50.5 44.5 Q48.5 56 47.5 93 L43.5 93 Q43 56 39.5 45 Z" fill="#2a2a2d"/>` },
    yamagara: { body: "#f8ecd3", wing: "#76828f", tail: "#5a636d", td: SHORT,
      mark: `<ellipse cx="50" cy="80" rx="50" ry="29" fill="#d27d3c"/>${CAP}<ellipse cx="42" cy="20" rx="5" ry="3.4" fill="#f8ecd3"/><ellipse cx="45" cy="46" rx="5" ry="2.8" fill="#2a2a2d"/>` },
  };
  let uid = 0;  // 同一頁可能有好幾隻，clipPath 的 id 不能重複
  const svg = (b) => {
    const id = `svb-c${uid++}`, p = PAL[b], wing = `<path d="M0 0 C9 2 13 13 9 25 C1 21 -4 10 0 0 Z" fill="${p.wing}"/>`;
    const foot = (x, y) => `<path d="M${x} ${y} v5 m-3 1.6 l3 -1.6 l3 1.6" fill="none" stroke="#B08636" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg viewBox="-6 0 124 102" aria-hidden="true" focusable="false">
      <defs><clipPath id="${id}"><path d="${BODY}"/></clipPath></defs>
      <ellipse class="sh" cx="50" cy="98.5" rx="28" ry="2.4"/>
      <g class="bd">
        <g class="lg"><g class="l1">${foot(40, 90)}</g><g class="l2">${foot(57, 91)}</g></g>
        <g class="br">
          <path d="${p.td}" fill="${p.tail}"/>
          <g class="wl"><g transform="translate(15 59) rotate(24) scale(-.62 .62)">${wing}</g></g>
          <path d="${BODY}" fill="${p.body}"/>
          <g clip-path="url(#${id})">${p.mark}</g>
          <g class="wr"><g transform="translate(74 56) rotate(-10)">${wing}</g></g>
          <g class="fc"><g class="f1"><g class="e"><circle cx="33" cy="35" r="2.9" fill="#2b2725"/><circle cx="55" cy="33" r="2.9" fill="#2b2725"/></g><path d="M41.5 37 L47 36.2 L44 41 Z" fill="#4a4541"/></g>
          <path class="f3" d="M30 34.5 Q33 37.5 36 34.5 M52 32.5 Q55 35.5 58 32.5" fill="none" stroke="#2b2725" stroke-width="2.3" stroke-linecap="round"/>
          <g class="f2"><path d="M30 35 Q33 31.5 36 35 M52 33 Q55 29.5 58 33" fill="none" stroke="#2b2725" stroke-width="2.3" stroke-linecap="round"/><path d="M41 36.5 L47.5 35.5 L44.5 38.5 Z M42 40 L47 39.3 L44.5 43 Z" fill="#4a4541"/></g>
          <ellipse cx="26" cy="42" rx="4" ry="2.4" fill="#f6b3ae" opacity=".7"/><ellipse cx="62" cy="40" rx="4" ry="2.4" fill="#f6b3ae" opacity=".7"/></g>
        </g>
      </g>
      <g class="zz" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M82 18 h7 l-7 8 h7"/><path d="M94 4 h9 l-9 10 h9"/></g>
    </svg>`;
  };

  const css = `
.svb { position: fixed; z-index: 45; right: 18px; bottom: 18px; width: 96px; height: 79px; padding: 0; margin: 0; border: 0; background: none;
  cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
.svb:focus-visible { outline: 2px solid var(--brass); outline-offset: 2px; border-radius: 12px; }
.svb.free { right: auto; bottom: auto; }
.svb.drag { cursor: grabbing; }
.svb .fl { width: 100%; height: 100%; transition: transform .15s; }
.svb.face-r .fl { transform: scaleX(-1); }
.svb svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 0 1px rgba(60,45,30,.4)) drop-shadow(0 1px 2px rgba(60,45,30,.16)); }
:root[data-theme="dark"] .svb svg { filter: drop-shadow(0 0 1.2px rgba(255,255,255,.35)) drop-shadow(0 1px 2px rgba(0,0,0,.4)); }
.svb .sh { fill: rgba(40,30,20,.13); }
.svb.free .sh { opacity: 0; }
.svb .e { transform-box: fill-box; transform-origin: center; animation: svb-blink 4.8s infinite; }
.svb .bd { transform-box: view-box; transform-origin: 56px 92px; transition: transform .3s; }
.svb .br { transform-box: view-box; transform-origin: 56px 92px; animation: svb-breath 3.6s infinite ease-in-out; }
.svb .wl, .svb .wr { transform-box: view-box; transition: transform .18s; }
.svb .wl { transform-origin: 15px 59px; }
.svb .wr { transform-origin: 74px 56px; }
.svb .l1 { transform-box: view-box; transform-origin: 46px 90px; }
.svb .l2 { transform-box: view-box; transform-origin: 63px 91px; }
.svb .f2, .svb .f3, .svb.joy .f1, .svb.nap .e { display: none; }
.svb.nap .f3 { display: inline; }
.svb.joy .f2 { display: inline; }
.svb.joy .wl { transform: rotate(104deg); }
.svb.joy .wr { transform: rotate(-108deg); }
.svb.hid .bd { transform: rotate(-9deg); }
.svb.run .bd { transform: rotate(-9deg); }
.svb.tilt .bd { animation: svb-tilt .9s ease; }
.svb.hop .fl { animation: svb-hop .5s ease; }
.svb.run .fl { animation: svb-bob .2s infinite alternate ease-in-out; }
.svb.run .l1 { animation: svb-leg .2s infinite alternate ease-in-out; }
.svb.run .l2 { animation: svb-leg .2s infinite alternate-reverse ease-in-out; }
/* 沒人理時的小動作 */
.svb.walk .fl { animation: svb-bob .34s infinite alternate ease-in-out; }
.svb.walk .bd { animation: svb-waddle .68s infinite ease-in-out; }
.svb.walk .l1 { animation: svb-leg .34s infinite alternate ease-in-out; }
.svb.walk .l2 { animation: svb-leg .34s infinite alternate-reverse ease-in-out; }
.svb.look .fc { animation: svb-look 3s ease-in-out; }
.svb.peck .br { transform-origin: 48px 90px; animation: svb-peck 2.4s ease-in-out; }
.svb.stretch .bd { animation: svb-lean-back 2.6s ease-in-out; }
.svb.stretch .wr { animation: svb-st-r 2.6s ease-in-out; }
.svb.stretch .wl { animation: svb-st-l 2.6s ease-in-out; }
.svb.fluff .br { animation: svb-fluff 1.2s ease-in-out; }
.svb.nap .br { animation: svb-snore 3s infinite ease-in-out; }
.svb.nap .bd { transform: rotate(-5deg); }
.svb.lean .bd { animation: svb-lean 2.8s ease-in-out; }
.svb .zz { opacity: 0; stroke: var(--ink-mut); }
.svb .zz path { transform-box: fill-box; transform-origin: center; }
.svb.nap .zz { opacity: 1; }
.svb.nap .zz path { animation: svb-z 3s infinite ease-out both; }
.svb.nap .zz path + path { animation-delay: .9s; }
.svb.face-r .zz path { scale: -1 1; }
.svb.drag .wl { animation: svb-flap-l .14s infinite alternate ease-in-out; }
.svb.drag .wr { animation: svb-flap-r .14s infinite alternate ease-in-out; }
.svb svg { transition: scale .15s; }
.svb.near svg { scale: 1.16 .86; }
/* 文章裡的演員（SVBird.actor）：位置大小由文章決定 */
.svb.act { position: absolute; right: auto; bottom: auto; z-index: auto; width: 96px; height: 79px; cursor: auto; touch-action: auto; pointer-events: none; }
.svb.push .bd { transform: rotate(-13deg); }
.svb.push .wl { transform: rotate(62deg); }
.svb.push .wr { transform: rotate(38deg); }
.svb.push.go .fl { animation: svb-bob .2s infinite alternate ease-in-out; }
.svb.push.go .l1 { animation: svb-leg .2s infinite alternate ease-in-out; }
.svb.push.go .l2 { animation: svb-leg .2s infinite alternate-reverse ease-in-out; }
.svb.fly .wl { animation: svb-flap-l .16s infinite alternate ease-in-out; }
.svb.fly .wr { animation: svb-flap-r .16s infinite alternate ease-in-out; }
.svb.fly .sh { opacity: 0; }
.svb:not(.act) { transition: opacity .35s, visibility .35s; }
.svb.away { opacity: 0; visibility: hidden; }
.svb.drag .lg { transform: translateY(-2px); }
.svb.slide { transition: left .35s cubic-bezier(.3,.7,.3,1); }
@keyframes svb-blink { 0%, 93%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.12); } }
@keyframes svb-tilt { 0% { transform: none; } 30%, 70% { transform: rotate(-11deg); } 100% { transform: none; } }
@keyframes svb-hop { 0%, 100% { translate: 0 0; } 40% { translate: 0 -14px; } 70% { translate: 0 0; } 82% { translate: 0 -3px; } }
@keyframes svb-bob { from { translate: 0 0; } to { translate: 0 -4px; } }
@keyframes svb-leg { from { transform: rotate(-28deg); } to { transform: rotate(24deg); } }
@keyframes svb-flap-l { from { transform: rotate(50deg); } to { transform: rotate(110deg); } }
@keyframes svb-flap-r { from { transform: rotate(-50deg); } to { transform: rotate(-115deg); } }
@keyframes svb-waddle { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
@keyframes svb-look { 0%, 100% { transform: none; } 18%, 42% { transform: translate(-7px, 0); } 60%, 84% { transform: translate(9px, -1px); } }
@keyframes svb-peck { 0%, 100% { transform: none; } 14%, 22% { transform: translate(0, 4px) rotate(-24deg); } 32% { transform: translate(0, 2px) rotate(-9deg); } 42%, 48% { transform: translate(0, 4px) rotate(-24deg); } 58% { transform: translate(0, 2px) rotate(-9deg); } 68%, 74% { transform: translate(0, 4px) rotate(-24deg); } 88% { transform: rotate(3deg); } }
@keyframes svb-lean-back { 0%, 100% { transform: none; } 25%, 70% { transform: rotate(6deg) scale(.97, 1.05); } }
@keyframes svb-st-r { 0%, 100% { transform: none; } 25%, 60% { transform: rotate(-112deg) scale(1.15); } 70% { transform: rotate(-96deg) scale(1.15); } }
@keyframes svb-st-l { 0%, 100% { transform: none; } 25%, 60% { transform: rotate(108deg) scale(1.15); } 70% { transform: rotate(92deg) scale(1.15); } }
@keyframes svb-fluff { 0%, 100% { transform: none; } 20% { transform: scale(1.09, 1.04) rotate(-4deg); } 32% { transform: scale(1.1, 1.04) rotate(4deg); } 44% { transform: scale(1.1, 1.04) rotate(-4deg); } 56% { transform: scale(1.09, 1.03) rotate(4deg); } 70% { transform: scale(1.06, 1.02) rotate(-2deg); } }
@keyframes svb-snore { 0%, 100% { transform: scale(1.02, .96); } 50% { transform: scale(1.04, 1.01); } }
@keyframes svb-lean { 0%, 100% { transform: rotate(-9deg); } 25%, 70% { transform: translate(-13px, 0) rotate(-16deg); } }
@keyframes svb-z { 0% { opacity: 0; translate: 0 6px; } 30% { opacity: 1; } 100% { opacity: 0; translate: 3px -8px; } }
@keyframes svb-breath { 0%, 100% { transform: none; } 50% { transform: scale(1.012, .982); } }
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
@media (max-width: 720px) { .svb { right: 12px; bottom: calc(70px + env(safe-area-inset-bottom)); width: 82px; height: 67px; } }
@media (prefers-reduced-motion: reduce) {
  .svb .e, .svb .br, .svb.tilt .bd, .svb.hop .fl, .svb.run .fl, .svb.run .l1, .svb.run .l2, .svb.drag .wl, .svb.drag .wr { animation: none; }
  .svb.act * { animation: none !important; }
  .svb.slide, .svb .bd, .svb .wl, .svb .wr, .svb-say { transition: none; }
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
  const PEEK = () => (el.offsetWidth * 0.52), OUT = () => (el.offsetWidth * 0.8);
  let st = { m: "sit", x: 0.5, y: 0.5, s: "r" };
  try {
    const o = JSON.parse(get("sv.mascot", "{}"));
    st = { ...st, ...o, m: ["sit", "free", "hide"].includes(o.m) ? o.m : o.h ? "hide" : "sit" };  // 舊格式 { h, y } 是躲在右邊
  } catch {}
  const save = () => put("sv.mascot", JSON.stringify({ m: st.m, x: +st.x.toFixed(3), y: +st.y.toFixed(3), s: st.s }));

  function draw() {
    const b = root.dataset.bird;
    el.hidden = b === "off";
    if (b === "off") { closeSay(); return; }
    el.querySelector(".fl").innerHTML = svg(b);
    el.setAttribute("aria-label", st.m === "hide" ? `${NAME[b]}躲在邊邊，點一下讓牠探頭，按 Enter 讓牠回到右下角` : `${NAME[b]}小幫手，點一下聽牠說話，可以拖到任何地方，拖到左右邊緣牠會躲起來`);
  }

  // 躲的高度：避開頁首（上方 70px）與手機底部分頁列
  const topBound = () => 70;
  const botBound = () => innerHeight - el.offsetHeight - (matchMedia("(max-width: 720px)").matches ? 76 : 12);
  const clampY = (y) => Math.max(topBound(), Math.min(botBound(), y));
  // 臉朝頁面中間：在左半邊時整隻翻面
  const face = () => { const r = el.getBoundingClientRect(); el.classList.toggle("face-r", r.left + r.width / 2 < innerWidth / 2); };
  function placeHidden(peek) {
    const show = peek ? OUT() : PEEK();
    el.classList.add("free", "hid");
    el.style.top = clampY(st.y * innerHeight) + "px";
    el.style.left = (st.s === "l" ? show - el.offsetWidth : innerWidth - show) + "px";
    el.classList.toggle("face-r", st.s === "l");
  }
  function placeFree() {
    el.classList.remove("hid");
    el.classList.add("free");
    el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, st.x * innerWidth - el.offsetWidth / 2)) + "px";
    el.style.top = Math.max(4, Math.min(botBound(), st.y * innerHeight)) + "px";
    face();
  }
  function placeSit() {
    el.classList.remove("free", "hid", "face-r");
    el.style.left = el.style.top = "";
  }
  const place = () => ({ sit: placeSit, free: placeFree, hide: () => placeHidden(false) })[st.m]();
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
    const fin = () => { if (end) return; end = true; el.classList.remove("run"); el.style.transition = ""; face(); done?.(); };
    el.addEventListener("transitionend", fin, { once: true });
    setTimeout(fin, ms + 80);
  }
  // 被吸走：身體拉長、加速衝出邊緣，再彈回來露出臉
  let busy = false;
  function suck(side, y) {
    st.m = "hide"; st.s = side; st.y = clampY(y) / innerHeight;
    save(); closeSay(); draw();
    if (still.matches) { placeHidden(false); return; }
    busy = true;
    const w = el.offsetWidth, dir = side === "l" ? -1 : 1, left = el.getBoundingClientRect().left;
    const dx = side === "l" ? -left - w * 1.4 : innerWidth - left + w * 0.4;
    el.querySelector(".fl").animate([{ scale: "1 1" }, { scale: "1.3 .75", offset: 0.4 }, { scale: "1.8 .3" }], { duration: 320, easing: "ease-in" });
    el.animate([{ translate: "0 0" }, { translate: `${-dir * 8}px 0`, offset: 0.25 }, { translate: `${dx}px 0` }], { duration: 320, easing: "cubic-bezier(.5,0,.9,.5)" })
      .finished.catch(() => {}).then(() => {
        placeHidden(false);
        el.animate([{ translate: `${dir * w * 0.6}px 0` }, { translate: `${dir * w * 0.6}px 0`, offset: 0.25 }, { translate: `${-dir * 9}px 0`, offset: 0.7 }, { translate: "0 0" }], { duration: 560, easing: "ease-out" });
        busy = false;
      });
  }
  const comeBack = () => { st.m = "sit"; save(); runTo(placeSit, () => anim("hop")); draw(); };
  const anim = (c) => { if (still.matches) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), 950); };

  // 說話時：瞇眼張嘴、舉翅膀跳一下，一會兒就放下
  let joyT = 0;
  const joy = () => { el.classList.add("joy"); clearTimeout(joyT); joyT = setTimeout(() => el.classList.remove("joy"), 1500); anim("hop"); };

  // ── 沒人理時的小動作：洗牌輪流播，中間隔 4～8 秒；點牠、拖牠、說話時停下 ──
  const ACTS = { look: 3000, peck: 2400, stretch: 2600, fluff: 1200, nap: 9000, lean: 2800 };  // walk 另外處理
  const DECK = ["walk", "look", "peck", "walk", "stretch", "fluff", "nap"];
  let isAway = false;
  let deck = ["peck", "walk"], lastAct = "", actEnd = 0, walk = null, over = false;
  const talking = () => say.classList.contains("on");
  const calm = () => !still.matches && !document.hidden && !el.hidden && !down && !busy && !walk && !isAway && !talking() && !/run|joy|hop/.test(el.className);
  const stopAct = () => { clearTimeout(actEnd); el.classList.remove(...Object.keys(ACTS)); };
  function doAct() {
    let a;
    if (st.m === "hide") a = lastAct === "lean" ? "look" : "lean";
    else {
      if (!deck.length) deck = DECK.map((k) => [Math.random(), k]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
      a = deck.pop();
      if (a === lastAct && deck.length) { deck.unshift(a); a = deck.pop(); }
    }
    lastAct = a;
    if (a === "walk") return startWalk();
    stopAct();
    el.classList.add(a);
    actEnd = setTimeout(stopAct, ACTS[a]);
    return ACTS[a];
  }
  // 散步：往空間大的那邊走一小段、停一下再走回來，所以不會離開你擺的位置
  function startWalk() {
    const r = el.getBoundingClientRect(), roomL = r.left - 14, roomR = innerWidth - r.right - 14, dir = roomL > roomR ? -1 : 1;
    const d = Math.min(Math.max(roomL, roomR), 50 + Math.random() * 60);
    if (d < 24) return 0;
    const go = d / 38 * 1000, rest = 1100, ms = go * 2 + rest, x = `${dir * d}px 0`;
    const an = el.animate([{ translate: "0 0" }, { translate: x, offset: go / ms }, { translate: x, offset: (go + rest) / ms }, { translate: "0 0" }], { duration: ms });
    walk = { an, go, rest, dir };
    an.onfinish = endWalk;
    walk.t = setInterval(stepWalk, 60);
    stepWalk();
    return ms;
  }
  // 滑鼠移到牠身上、按住、說話時先站住（比較好點），之後再接著走
  function stepWalk() {
    if (!walk) return;
    const { an, go, rest, dir } = walk;
    if (down || over || talking()) { if (an.playState === "running") an.pause(); el.classList.remove("walk"); return; }
    if (an.playState === "paused") an.play();
    const t = an.currentTime, out = t < go, back = t > go + rest;
    el.classList.toggle("walk", out || back);
    if (out || back) el.classList.toggle("face-r", (out ? dir : -dir) > 0);
  }
  function endWalk() {
    if (!walk) return;
    clearInterval(walk.t); walk.an.onfinish = null; walk.an.cancel(); walk = null;
    el.classList.remove("walk");
    if (st.m === "sit") el.classList.remove("face-r"); else if (st.m === "free") face();
  }
  (function idle(wait) { setTimeout(() => idle((calm() ? doAct() : 0) + 4000 + Math.random() * 4000), wait); })(4000);
  el.addEventListener("pointerenter", (e) => { over = e.pointerType === "mouse"; });
  el.addEventListener("pointerleave", () => { over = false; });

  // ── 說話 ──
  let sayT = 0;
  function closeSay() { say.classList.remove("on"); clearTimeout(sayT); }
  function show(html, cls = "") {
    say.className = "svb-say " + cls;
    say.innerHTML = html;
    stopAct();
    if (st.m !== "hide") joy();
    const r = el.getBoundingClientRect();
    // 泡泡放上面，上面放不下就放下面；鳥在左半邊時靠左對齊
    const L = r.left + r.width / 2 < innerWidth / 2, up = r.top > say.offsetHeight + 14;
    say.style.left = L ? Math.max(12, r.left + 4) + "px" : "auto";
    say.style.right = L ? "auto" : Math.max(12, innerWidth - r.right + 4) + "px";
    say.style.bottom = up ? innerHeight - r.top + 6 + "px" : "auto";
    say.style.top = up ? "auto" : r.bottom + 6 + "px";
    say.style.borderRadius = [up || !L ? 14 : 4, up || L ? 14 : 4, up && !L ? 4 : 14, up && L ? 4 : 14].map((v) => v + "px").join(" ");
    say.style.transformOrigin = `${up ? "bottom" : "top"} ${L ? "left" : "right"}`;
    requestAnimationFrame(() => say.classList.add("on"));
    clearTimeout(sayT);
    sayT = setTimeout(closeSay, 9000);
  }
  say.addEventListener("pointerenter", () => clearTimeout(sayT));
  say.addEventListener("pointerleave", () => { clearTimeout(sayT); sayT = setTimeout(closeSay, 4000); });
  document.addEventListener("pointerdown", (e) => { if (!say.contains(e.target) && !el.contains(e.target)) closeSay(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSay(); });

  const PAGE = {
    "pg-hm": ["股價每個交易日隔天早上更新，可以常回來看看。", "看不懂的話用「白話」說法；想看原始數字就切「專業」。", "第一次來？從最上面那篇文章開始讀就好。"],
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
  const sayChirp = () => { show(pick(["啾！", "啾啾～", "啾？", "（歪頭）"]), "chirp"); };
  const sayPage = () => { const k = pageKey(); if (!k) throw 0; show(`<p>${pick(PAGE[k])}</p>`); };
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
    clearTimeout(peekT); stopAct();
    el.classList.add("slide");
    placeHidden(true);
    anim("tilt");
    if (hints++ < 2) setTimeout(() => show(`<p>想要我出來，把我拖出來就好。</p>`), 250);
    peekT = setTimeout(() => { if (st.m === "hide" && !drag) placeHidden(false); }, 2600);
  }

  // ── 拖曳：移動超過 6px 才算拖，不然當成點一下 ──
  let down = null, drag = false;
  // 碰到左右邊緣（6px 內）就算靠邊；右下角的預設位置離邊 12px 以上，不會誤觸
  const edge = (x) => (x < 6 ? "l" : x + el.offsetWidth > innerWidth - 6 ? "r" : "");
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || busy) return;
    const r = el.getBoundingClientRect();
    down = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, id: e.pointerId };
    drag = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
    stopAct(); stepWalk();
  });
  el.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!drag && Math.hypot(dx, dy) < 6) return;
    if (!drag) {
      drag = true;
      clearTimeout(peekT); closeSay(); endWalk(); el.classList.remove("joy");
      el.classList.remove("slide", "hid");
      el.classList.add("free", "drag");
    }
    const w = el.offsetWidth, x = Math.min(innerWidth - w * 0.6, Math.max(-w * 0.4, down.l + dx));
    el.style.left = x + "px";
    el.style.top = Math.min(innerHeight - 30, Math.max(0, down.t + dy)) + "px";
    el.classList.toggle("near", !!edge(x));
    face();
  });
  const up = (e) => {
    if (!down || e.pointerId !== down.id) return;
    const wasDrag = drag, r = el.getBoundingClientRect();
    down = null; drag = false;
    el.classList.remove("drag", "near");
    if (!wasDrag) { if (e.type === "pointerup") st.m === "hide" ? peek() : speak(); return; }
    const x = parseFloat(el.style.left), side = edge(x);
    if (side) { suck(side, r.top); return; }
    st.m = "free"; st.x = (x + el.offsetWidth / 2) / innerWidth; st.y = parseFloat(el.style.top) / innerHeight;
    save(); placeFree(); draw(); anim("hop");
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  // 鳥一移開，瀏覽器會以為在拖鳥底下的連結（例如股票卡片），因而中斷我們的拖曳
  document.addEventListener("dragstart", (e) => { if (down) e.preventDefault(); }, true);
  // 鍵盤：Enter／空白鍵。坐著時說話，躲著時回來
  el.addEventListener("click", (e) => { if (e.detail === 0) st.m === "hide" ? comeBack() : speak(); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());

  addEventListener("resize", () => { if (!drag && !busy) place(); });
  addEventListener("sv:bird", draw);
  addEventListener("storage", (e) => { if (e.key === "sv.bird") { root.dataset.bird = e.newValue || BIRDS[0]; draw(); } });

  draw();
  place();

  // ── 給入門文章用：故事裡的山雀，和設定選的同一種（選「不顯示」時用預設那種，因為牠是插圖的一部分） ──
  const actors = new Set();
  const paint = (a) => { a.querySelector(".fl").innerHTML = svg(root.dataset.bird === "off" ? BIRDS[0] : root.dataset.bird); };
  addEventListener("sv:bird", () => actors.forEach(paint));
  window.SVBird = {
    actor(cls = "") {
      const a = document.createElement("span");
      a.className = "svb act " + cls;
      a.setAttribute("aria-hidden", "true");
      a.innerHTML = `<span class="fl" style="display:block"></span>`;
      paint(a); actors.add(a);
      return a;
    },
    // 播一次動作（joy 說話的臉、hop 跳、tilt 歪頭、look 張望…），ms 後拿掉
    play(a, c, ms = 1200) { a.classList.remove(c); void a.offsetWidth; a.classList.add(c); clearTimeout(a["_" + c]); a["_" + c] = setTimeout(() => a.classList.remove(c), ms); },
    // 暫時離開右下角（故事裡已經有一隻），不改存的位置
    away(on) { isAway = !!on; if (on) { closeSay(); stopAct(); endWalk(); } el.classList.toggle("away", isAway); },
  };
})();

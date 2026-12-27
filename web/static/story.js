// 入門文章「滿版場景」共用工具（第 2 篇起；第 1 篇〈複利〉寫在自己頁面裡）。各篇場景自己畫，這裡只放每篇都要的：
// 數學與 SVG 小工具、停留節奏、山雀演員、起伏的山、開頭 banner 尺寸、小測驗旁的山雀。要在 mascot.js、read.js 之後載入。
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, f) => a + (b - a) * f, sm = (f) => f * f * (3 - 2 * f);
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  const still = () => window.SVRead?.still();
  /** 場景的段落位置：整數（文字在閱讀位置）附近停住，中間才移動；最後一段用等速，適合逐年的動作。n＝段數 */
  const hold = (u, n) => { const k = Math.min(n - 1, Math.floor(u)), f = u - k; return k + (k === n - 1 ? clamp((f - .1) / .8) : sm(clamp((f - .14) / .72))); };
  /** 依段落位置在每段的數值之間內插 */
  const at = (arr, u) => { const k = Math.min(arr.length - 2, Math.floor(u)); return mix(arr[k], arr[k + 1], u - k); };
  /** 開頭 banner 的大小（和 read.css 的 --bw、--bh 一致） */
  const banner = (W, m) => (m ? { w: W - 28, h: Math.min((W - 28) * .62, innerHeight * .5) } : { w: Math.min(960, W - 40), h: Math.min(960, W - 40) * .5625 });
  const mobile = () => matchMedia("(max-width: 720px)").matches;
  /** 起伏的山：寬 w、高 amp，底到 bottom，y=0 是地平線 */
  const hill = (w, amp, k, ph, bottom) => { let d = `M0 ${bottom}`; for (let x = 0; x <= w + 20; x += 20) d += `L${x} ${(-amp * (.55 + .3 * Math.sin(x / k + ph) + .25 * Math.sin(x / k * 2.3 + ph * 2))).toFixed(1)}`; return d + `L${w + 20} ${bottom}Z`; };
  /** 場景裡的山雀：put(腳的中間 x, 腳底 y, 寬, 朝右)、pose(動作 class) */
  function actor(parent, before) {
    const b = window.SVBird.actor(); parent.insertBefore(b, before || null);
    let last = "";
    return {
      el: b,
      put(x, y, w, right) { b.style.width = w + "px"; b.style.height = w * 102 / 124 + "px"; b.style.transform = `translate(${x - w * .5}px, ${y - w * .8}px)`; b.classList.toggle("face-r", !!right); },
      pose(p) { if (p === last) return; b.classList.remove("push", "joy", "tilt", "look", "lean", "go", "fly", "peck"); last = p; if (p) b.classList.add(p); },
      play: (c, ms) => window.SVBird.play(b, c, ms),
    };
  }
  /** 小測驗旁的山雀：答對舉翅膀跳、答錯歪頭 */
  function quizPal() {
    const q = document.querySelector(".rd-quiz"); if (!q) return;
    const b = window.SVBird.actor("qz-pal"); q.classList.add("rd-pal"); q.append(b);
    q.addEventListener("click", (e) => {
      const t = e.target.closest(".rd-opts button"); if (!t || b.dataset.done) return;
      b.dataset.done = 1;
      if (t.dataset.ok) { window.SVBird.play(b, "joy", 1800); window.SVBird.play(b, "hop", 600); } else window.SVBird.play(b, "tilt", 950);
    });
  }
  const txt = (p, cls, a = {}, t = "") => { const e = el("text", { class: cls, ...a }, p); e.textContent = t; return e; };
  /** 固定畫面的外框（第 3 篇起）：天空、太陽、兩層山、地面、上方數字、說明、圖例和節奏都在這裡，各篇只畫自己的東西。
   *  o.ground＝[桌機, 收尾, 手機]（地平線占畫面高度的比例）；o.low＝手機橫放時的收尾；o.sun＝太陽 x（0～1，不放就省略）
   *  o.init(c)＝建立圖形，放進 c.g；o.layout(c)＝改尺寸時重算；o.draw(c)＝每次捲動，回傳 [數字 key, 數字 html]，沒變就不重寫
   *  c：W H m（手機）bn（banner 尺寸）u（段落位置）uc（鏡頭用的位置，最後一段很快移到中間再停）v（最後一段的進度 0～1）n E
   *     gy（地平線）cx（可用範圍中心）cw（可用寬度，避開文字那一側）zone(w)＝開場→內文→收尾的寬度內插 */
  function scene(o) {
    const $ = (i) => document.getElementById(i), fig = document.querySelector(".rd-sc.full .rd-fig"), svg = fig.querySelector("svg"), cap = fig.querySelector(".rd-cap");
    const num = cap.querySelector(".rd-num"), note = cap.querySelector(".rd-note"), leg = fig.querySelector(".rd-legend"), steps = [...document.querySelectorAll(".rd-step")], n = steps.length, left = steps[0].dataset.side === "l";
    svg.classList.add("st-sc");
    const sun = o.sun !== undefined && el("circle", { class: "sun" }, svg), m1 = el("path", { class: "m1" }, svg), m2 = el("path", { class: "m2" }, svg), gd2 = el("path", { class: "gd2" }, svg), gd = el("path", { class: "gd" }, svg);
    const c = { fig, cap, n, steps, g: el("g", {}, svg), W: 0, H: 0 };
    let U = -1, E = 0, ready = false;
    o.init(c); c.bird = o.bird === false ? null : actor(fig, cap);
    function layout() {
      const W = c.W = fig.clientWidth, H = c.H = fig.clientHeight; if (!W || !H) return;
      const m = c.m = mobile(), bn = c.bn = banner(W, m);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const pad = Math.max(W * .05, W / 2 - 600), card = Math.min(400, W * .4), a = m ? 14 : pad * .8, b = m ? W - 14 : W - pad - card - 34;
      c.main = left && !m ? [W - b, W - a] : [a, b]; c.capB = m ? 104 : H < 520 ? 92 : H * .05 + 142;
      const [d, e, mo] = o.ground || [.76, .66, .8];
      c.g0 = bn.h * .84; c.g1 = H * (m ? mo : d); c.g2 = H * (m ? mo : H < 520 ? o.low || Math.min(e, .58) : e);
      m1.setAttribute("d", hill(W * 1.4, H * .34, W / 5 + 60, o.seed || 3, H)); m2.setAttribute("d", hill(W * 1.6, H * .19, W / 7 + 40, (o.seed || 3) * 2.3, H));
      ready = true; o.layout?.(c); if (U >= 0) draw(U);
    }
    function draw(raw) {
      U = raw; if (!ready) return;
      const { W, H, m } = c, u = c.u = still() ? Math.round(raw) : hold(raw, n); c.E = E;
      const uc = c.uc = u > n - 1 ? n - 1 + sm(clamp((u - n + 1) / .3)) : u; c.v = clamp(u - n + 1);
      c.zone = (a, b, z) => (uc < 1 ? mix(a, b, sm(uc)) : uc > n - 1 ? mix(b, z, uc - n + 1) : b);
      const mc = (c.main[0] + c.main[1]) / 2, mw = c.main[1] - c.main[0];
      c.cx = c.zone(W / 2, mc, W / 2); c.cw = c.zone(c.bn.w * .9, mw, m ? mw : Math.min(W * .86, Math.max(mw, 860)));
      const gy = c.gy = c.zone(mix(c.g0, c.g1, E), c.g1, c.g2);
      if (sun) { sun.setAttribute("cx", W * o.sun); sun.setAttribute("cy", H * mix(m ? .3 : .2, .36, u / n)); sun.setAttribute("r", Math.min(W, H) * .07); }
      m1.setAttribute("transform", `translate(0 ${gy + 4})`); m2.setAttribute("transform", `translate(0 ${gy + 4})`);
      if (c.lg !== gy + W) { c.lg = gy + W; gd2.setAttribute("d", `M0 ${gy - 5}Q${W * .3} ${gy - 13} ${W * .55} ${gy - 3}T${W} ${gy - 6}V${H}H0Z`); gd.setAttribute("d", `M0 ${gy}H${W}V${H}H0Z`); }
      const [key, html] = o.draw(c);
      cap.style.left = c.cx + "px"; cap.style.opacity = leg.style.opacity = clamp((u - .45) / .3);
      if (num.dataset.y !== String(key)) { num.dataset.y = key; num.innerHTML = html; }
      const k = clamp(Math.round(u) - 1, 0, n - 1); note.style.opacity = clamp(1.3 - Math.abs(u - Math.round(u)) * 6);
      if (note.dataset.k !== String(k)) { note.dataset.k = k; note.innerHTML = steps[k].dataset.note; }
    }
    new ResizeObserver(layout).observe(fig); layout();
    addEventListener("rd:progress", (e) => { E = e.detail.e; draw(e.detail.u); });
    if (c.bird) { setInterval(() => { if (U < .1 && !still() && !document.hidden) c.bird.play("tilt", 950); }, 3800); window.SVBird.away(true); }
    quizPal();
    c.redraw = () => { if (U >= 0) draw(U); };   // 資料晚到時重畫
    return c;
  }
  // ── 道具（SVG 字串，原點在底部中間；顏色固定，深淺色都看得清楚） ──
  const props = {
    egg: "M0-26C12-26 19-9 19 3 19 16 10 22 0 22S-19 16-19 3C-19-9-12-26 0-26Z",
    /** 早餐店正面（第二季共用）：500×200，左上角是原點 */
    shop: `<rect y="58" width="500" height="142" fill="#F6EAD0"/><rect width="500" height="34" rx="5" fill="#80591A"/><circle cx="250" cy="17" r="13" fill="#FFFDF8"/><circle cx="250" cy="17" r="6.5" fill="#F0B93A"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 50} 34h50v24a25 25 0 0 1-50 0Z" fill="${i % 2 ? "#FFFDF8" : "#C0693F"}"/>`).join("")}<rect x="40" y="98" width="250" height="66" rx="5" fill="#F7D994"/><path d="M123 98v66M207 98v66" stroke="#B08636" stroke-width="5"/><rect x="28" y="164" width="274" height="10" rx="4" fill="#80591A"/><rect x="350" y="96" width="92" height="104" rx="5" fill="#B08636"/><rect x="362" y="108" width="68" height="40" rx="4" fill="#F7D994"/><circle cx="364" cy="160" r="4.5" fill="#F3DFAE"/>`,
    basketBack: '<path d="M-50-52Q0-140 50-52" fill="none" stroke="#80591A" stroke-width="6"/>',
    basket: '<path d="M-58-50H58L46-6Q44 0 36 0H-36Q-44 0-46-6Z" fill="#B08636"/><path d="M-55-36H55M-51-19H51M-28-50-22 0M0-50V0M28-50 22 0" stroke="#80591A" stroke-width="4" opacity=".55"/><rect x="-62" y="-57" width="124" height="13" rx="6.5" fill="#80591A"/>',
  };
  /** 插圖穿插的文章：每張插圖捲進畫面時回報進度 p（0＝剛從下面露出，1＝到畫面中間偏上），往回捲會倒退。
   *  「減少動態」時直接給 1。draw(p) 只在進度變了、而且插圖在畫面附近時呼叫 */
  const arts = [];
  let raf = 0;
  function tick() {
    raf = 0;
    const H = innerHeight;
    for (const a of arts) {
      const r = a.el.getBoundingClientRect(), p = still() ? 1 : a.range ? a.range(r, H) : clamp((H * .92 - r.top) / (r.height * .5 + H * .4));
      if (p !== a.p && (a.p === undefined || r.bottom > -200 && r.top < H + 200)) { a.p = p; a.draw(p); }
    }
  }
  const queue = () => { raf ||= requestAnimationFrame(tick); };
  function scrub(el, draw, range) {
    if (!arts.length) { addEventListener("scroll", queue, { passive: true }); addEventListener("resize", queue); addEventListener("load", queue); }
    arts.push({ el, draw, range }); queue();
  }
  /** 把山雀放進插圖：座標用插圖 SVG 的單位（w、h＝viewBox），x、y＝腳的位置，s＝寬 */
  function perch(box, w, h, cls) {
    const b = window.SVBird.actor(cls); box.append(b);
    b.style.height = "auto"; b.style.aspectRatio = "124 / 102";
    let last = "";
    return { el: b, put(x, y, s, right) { b.style.width = `${s / w * 100}%`; b.style.left = `${(x - s / 2) / w * 100}%`; b.style.top = `${(y - s * .8) / h * 100}%`; b.classList.toggle("face-r", !!right); },
      pose(p) { if (p === last) return; b.classList.remove("push", "go", "joy", "look", "fly", "tilt"); last = p; if (p) b.classList.add(...p.split(" ")); } };
  }
  window.SVStory = { scene, txt, props, scrub, perch, clamp, mix, sm, el, still, hold, at, banner, mobile, hill, actor, quizPal };
})();

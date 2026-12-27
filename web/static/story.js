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
  window.SVStory = { scrub, perch, clamp, mix, sm, el, still, hold, at, banner, mobile, hill, actor, quizPal };
})();

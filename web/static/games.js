// 學習頁的遊戲入口。清單在 games.json（主網站維護；各遊戲 session 交素材後由主網站更新）。
// - 桌機（≥721px）：Steam「為您推薦」式橫式封面格。滑鼠移上去：截圖像投影片輪播（交叉淡入＋慢慢放大、底部進度條），
//   旁邊浮出說明卡；鍵盤停到某格時只顯示說明卡、不輪播；「減少動態」時不輪播也不放大。
// - 手機（≤720px）：紅果式。第一個遊戲整張直式海報，其餘排成兩欄海報格。
// 素材缺了都有替代：沒有 poster → 文字版直式封面；沒有 wide → 海報模糊當底、清楚的海報置中；沒有 shots → 不輪播。
// html() 不碰 DOM：learn.html 裡先寫好的標記就是用它產生的（node 直接 require 這個檔），沒有 JS 也看得到、畫面不跳。
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const tags = (g) => [g.kind, g.minutes ? `約 ${g.minutes} 分鐘` : "", g.players || ""].filter(Boolean);

  /** 沒有海報時的文字版直式封面（600×900，深色底＋襯線大字＋量尺刻度；圖上的字只有遊戲名） */
  function tposter(g) {
    const ch = [...g.name], n = Math.ceil(ch.length / 4), per = Math.ceil(ch.length / n);  // 每行最多 4 字、各行字數平均（7 字→4＋3）
    const lines = Array.from({ length: n }, (_, i) => ch.slice(i * per, i * per + per).join(""));
    const fs = lines.length === 1 ? 128 : 120, base = 800, ticks = [];
    for (let i = 0; i <= 40; i++) {
      const x = 48 + i * 12.6, t = i % 10 === 0 ? 26 : i % 5 === 0 ? 16 : 8;
      ticks.push(`<line x1="${x}" y1="${base}" x2="${x}" y2="${base - t}" stroke-opacity="${i % 10 ? 0.45 : 0.9}"/>`);
    }
    return `<svg viewBox="0 0 600 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(g.name)}">`
      + `<rect width="600" height="900" fill="${esc(g.tone || "#17302A")}"/>`
      + `<g opacity=".08" fill="none" stroke="#fff">${Array.from({ length: 8 }, (_, i) => `<circle cx="520" cy="120" r="${40 + i * 52}"/>`).join("")}</g>`
      + `<text x="48" y="120" fill="#E2C384" font-family="Archivo, sans-serif" font-weight="700" font-size="22" letter-spacing="5">GAME</text>`
      + lines.map((l, i) => `<text x="44" y="${270 + i * (fs + 18)}" fill="#FBF6EA" font-family="'Noto Serif TC', serif" font-weight="700" font-size="${fs}">${esc(l)}</text>`).join("")
      + `<g stroke="#E2C384" stroke-width="1.6"><line x1="48" y1="${base}" x2="552" y2="${base}" stroke-width="2"/>${ticks.join("")}</g>`
      + `</svg>`;
  }
  const lz = (lazy) => (lazy ? ' loading="lazy"' : "");
  const art = (g, cls, lazy) => g.poster
    ? `<img class="${cls}" src="${esc(g.poster)}" alt="" width="900" height="1350"${lz(lazy)}>`
    : `<span class="${cls} gx-svg">${tposter(g)}</span>`;
  /** 橫式封面的主圖：橫式主視覺＞海報（模糊底＋置中）＞文字版封面 */
  const keyArt = (g, lazy) => g.wide
    ? `<img class="gx-wide" src="${esc(g.wide)}" alt=""${lz(lazy)}>`
    : (g.poster ? `<img class="gx-bg" src="${esc(g.poster)}" alt=""${lz(lazy)}>` : "") + art(g, "gx-main", lazy);

  /** 桌機：一格橫式封面（整格是連結；說明文字給 aria-describedby，畫面上的說明卡另外浮出） */
  function cap(g, i) {
    const n = g.shots?.length || 0;  // 進度條一段一張截圖（封面不進輪播）
    return `<a class="gx-cap" href="${esc(g.href)}" data-i="${i}" style="--tone:${esc(g.tone || "#17302A")}" aria-describedby="gx-d${i}">`
      + `<span class="gx-cv"><span class="gx-s on">${keyArt(g, i > 2)}</span><b class="gx-cn"${g.wide || g.poster ? "" : " hidden"}>${esc(g.name)}</b>`
      + (n ? `<span class="gx-pg">${"<i></i>".repeat(n)}</span>` : "") + `</span>`
      + `<span class="gx-cb"><small>${esc(tags(g).slice(0, 2).join("・"))}</small><i>開始玩</i></span>`
      + `<span class="gx-d" id="gx-d${i}">${esc(g.desc || g.tag)}</span></a>`;
  }
  /** 手機：第一個遊戲的整張直式海報（標題用網頁字壓在下方） */
  function feat(g) {
    const small = (g.hook ? `${g.kind}「${g.name}」` : g.kind) + (g.minutes ? `，一局約 ${g.minutes} 分鐘` : "");
    return `<div class="gx-feat" style="--tone:${esc(g.tone || "#17302A")}"><a class="gx-media" href="${esc(g.href)}" aria-label="開始玩${esc(g.name)}">`
      + `<span class="gx-m">${art(g, "gx-main", false)}</span>`
      + `<span class="gx-ov"><b>${esc(g.hook || g.name)}</b>${g.hook && g.tag ? `<span>${esc(g.tag)}</span>` : ""}<small>${esc(small)}</small><i>開始玩</i></span></a></div>`;
  }
  function html(list) {
    return `<div class="gx-caps">${list.map(cap).join("")}</div>` + feat(list[0])
      + (list.length > 1 ? `<div class="gx-grid">${list.slice(1).map((g) =>
        `<a href="${esc(g.href)}">${art(g, "gx-gp", true)}<b>${esc(g.name)}</b><small>${esc(tags(g).slice(0, 2).join("・"))}</small></a>`).join("")}</div>` : "");
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { html }; return; }

  // ---- 以下只在瀏覽器 ----
  const root = document.getElementById("gx");
  if (!root) return;
  const canHover = matchMedia("(hover: hover) and (min-width: 721px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const SLIDE = 1800, PLAY_DELAY = 350, POP_DELAY = 250;
  let list = [], pop = null, cur = null, showT = 0, hideT = 0;

  function popEl() {
    if (!pop) { pop = document.createElement("div"); pop.className = "gx-pop"; pop.setAttribute("aria-hidden", "true"); document.body.appendChild(pop); }
    return pop;
  }
  /** 說明卡放在封面右邊；右邊放不下就放左邊。小三角對準封面上緣附近 */
  function place(a) {
    const r = a.getBoundingClientRect(), p = popEl(), w = p.offsetWidth || 320, h = p.offsetHeight, gap = 14;
    const right = r.right + gap + w <= innerWidth - 8;
    p.classList.toggle("lft", !right);
    p.style.setProperty("--dx", right ? "-8px" : "8px");
    p.style.left = `${right ? r.right + gap : Math.max(8, r.left - gap - w)}px`;
    const top = Math.max(8, Math.min(r.top, innerHeight - h - 8));
    p.style.top = `${top}px`;
    p.style.setProperty("--ay", `${Math.max(14, Math.min(h - 26, r.top + 26 - top))}px`);
  }
  function showPop(a) {
    clearTimeout(hideT);
    const p = popEl(), g = list[a.dataset.i], open = p.classList.contains("show");
    if (cur === a && open) return;
    p.innerHTML = `<h3>${esc(g.name)}</h3>${g.tag ? `<div class="m">${esc([g.hook, g.tag].filter(Boolean).join("："))}</div>` : ""}`
      + `<p>${esc(g.desc || g.tag)}</p><ul>${tags(g).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    cur = a; place(a);
    if (!open) { void p.offsetWidth; p.classList.add("show"); }  // 先套用起始位移，再淡入滑出；格子之間移動時直接換內容，不重播
  }
  function hidePop() { hideT = setTimeout(() => { pop?.classList.remove("show"); cur = null; }, 80); }

  /** 輪播：主圖 → 每張截圖 → 回主圖。截圖第一次移上去才載入 */
  function go(a, k) {
    a._k = k;  // k = -1：回到封面
    a._c.classList.toggle("on", k < 0);
    a._s.forEach((s, j) => s.classList.toggle("on", j === k));
    a._b.forEach((b, j) => { b.className = j < k ? "done" : j === k ? "cur" : ""; });
  }
  function start(a) {
    const g = list[a.dataset.i];
    if (still.matches || !g.shots?.length) return;
    if (!a._s) {
      const cn = a.querySelector(".gx-cn");
      for (const src of g.shots) {
        const s = document.createElement("span");
        s.className = "gx-s"; s.innerHTML = `<img class="gx-wide" src="${esc(src)}" alt="">`;
        cn.before(s);
      }
      a._c = a.querySelector(".gx-s"); a._s = [...a.querySelectorAll(".gx-s")].slice(1); a._b = [...a.querySelectorAll(".gx-pg i")];
    }
    a.classList.add("play"); go(a, 0);
    a._t = setInterval(() => go(a, (a._k + 1) % a._s.length), SLIDE);
  }
  function stop(a) {
    clearTimeout(a._d); clearInterval(a._t);
    a.classList.remove("play");
    if (a._s) { go(a, -1); a._b.forEach((b) => { b.className = ""; }); }
  }

  function bind() {
    for (const a of root.querySelectorAll(".gx-cap")) {
      a.addEventListener("mouseenter", () => {
        if (!canHover.matches) return;
        clearTimeout(showT); clearTimeout(hideT);
        if (pop?.classList.contains("show")) showPop(a); else showT = setTimeout(() => showPop(a), POP_DELAY);
        a._d = setTimeout(() => start(a), PLAY_DELAY);
      });
      a.addEventListener("mouseleave", () => { clearTimeout(showT); stop(a); hidePop(); });
      a.addEventListener("focus", () => { if (matchMedia("(min-width: 721px)").matches) showPop(a); });
      a.addEventListener("blur", hidePop);
    }
    addEventListener("scroll", () => { if (cur && pop?.classList.contains("show")) place(cur); }, { passive: true });
    addEventListener("resize", () => { pop?.classList.remove("show"); cur = null; });
  }

  fetch("games.json" + (window.SV_Q || ""), window.SV_OPT)
    .then((r) => (r.ok ? r.json() : null))
    .then((all) => {
      list = (all || []).filter((g) => g.show);
      if (!list.length) return;
      root.innerHTML = html(list);
      bind();
    })
    .catch(() => {});  // 清單載入失敗就留著 HTML 裡寫好的標記
})();

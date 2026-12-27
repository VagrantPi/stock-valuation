// 學習頁的遊戲入口。清單在 games.json（主網站維護；各遊戲 session 交素材後由主網站更新）。
// - 桌機（≥721px）：上方一排 tag 按鈕＋類型、時間兩個下拉篩選；下面是 2:3 直式海報牆，依頁面寬度填滿。
//   精選遊戲（featured，沒指定就第一個）是 2 欄 × 2 列的大卡，其他小卡自動填滿空位。
//   卡片滿版圖，遊戲名、副標、tag、類型・時間、開始玩疊在左下。滑鼠移上去輪播截圖（橫的截圖完整放在上半部、背後模糊鋪滿；上方進度條）；
//   「減少動態」時不輪播也不放大。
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

  /** 遊戲卡的圖：橫式主視覺＞直式海報（裁成橫的）＞第一張截圖＞文字版封面 */
  const capArt = (g, lazy) => g.wide || g.poster ? keyArt(g, lazy)
    : g.shots?.length ? `<img class="gx-wide" src="${esc(g.shots[0])}" alt=""${lz(lazy)}>` : art(g, "gx-main", lazy);
  const span = (m) => (m == null ? "" : m <= 10 ? "short" : "long");
  /** 桌機：一張遊戲卡，滿版圖＋左下疊字（整張是連結） */
  function cap(g, i) {
    const n = g.shots?.length || 0;  // 進度條一段一張截圖（封面不進輪播）
    const sub = [g.hook, g.tag].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join("");  // 副標：hook、tag 各一行
    const lb = g.labels || [];
    return `<a class="gx-cap${g._big ? " gx-big" : ""}" href="${esc(g.href)}" data-i="${i}" data-labels="${esc(lb.join("|"))}" data-kind="${esc(g.kind)}" data-span="${span(g.minutes)}" style="--tone:${esc(g.tone || "#17302A")}">`
      + `<span class="gx-cv"><span class="gx-s on">${capArt(g, i > 3)}</span>` + (n ? `<span class="gx-pg">${"<i></i>".repeat(n)}</span>` : "") + `</span>`
      + `<span class="gx-tx"><b class="gx-cn">${esc(g.name)}</b>${sub ? `<span class="gx-sub">${sub}</span>` : ""}`
      + (lb.length ? `<span class="gx-lb">${lb.map((t) => `<i>${esc(t)}</i>`).join("")}</span>` : "")
      + `<span class="gx-ft"><small>${esc(tags(g).slice(0, 2).join("・"))}</small><span class="gx-go">開始玩</span></span></span></a>`;
  }
  /** 桌機的篩選列：tag 按鈕＋類型、時間兩個下拉（要有 JS 才顯示） */
  function bar(list) {
    const uniq = (a) => [...new Set(a)];
    const labels = uniq(list.flatMap((g) => g.labels || [])), kinds = uniq(list.map((g) => g.kind).filter(Boolean));
    const spans = uniq(list.map((g) => span(g.minutes)).filter(Boolean));
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    return `<div class="gx-fb"><div class="gx-chips" role="group" aria-label="依 tag 篩選">`
      + [["", "全部"], ...labels.map((t) => [t, t])].map(([v, t]) => `<button type="button" data-label="${esc(v)}" aria-pressed="${v ? "false" : "true"}">${esc(t)}</button>`).join("")
      + `</div><div class="gx-sel"><select data-f="kind" aria-label="類型">${opt("", "所有類型")}${kinds.map((k) => opt(k, k)).join("")}</select>`
      + `<select data-f="span" aria-label="時間">${opt("", "不限時間")}${spans.includes("short") ? opt("short", "10 分鐘內") : ""}${spans.includes("long") ? opt("long", "10 分鐘以上") : ""}</select></div></div>`;
  }
  /** 手機：第一個遊戲的整張直式海報（標題用網頁字壓在下方） */
  function feat(g) {
    const small = (g.hook ? `${g.kind}「${g.name}」` : g.kind) + (g.minutes ? `，一局約 ${g.minutes} 分鐘` : "");
    return `<div class="gx-feat" style="--tone:${esc(g.tone || "#17302A")}"><a class="gx-media" href="${esc(g.href)}" aria-label="開始玩${esc(g.name)}">`
      + `<span class="gx-m">${art(g, "gx-main", false)}</span>`
      + `<span class="gx-ov"><b>${esc(g.hook || g.name)}</b>${g.hook && g.tag ? `<span>${esc(g.tag)}</span>` : ""}<small>${esc(small)}</small><i>開始玩</i></span></a></div>`;
  }
  function html(list) {
    const fi = Math.max(0, list.findIndex((g) => g.featured));
    list = list.map((g, i) => ({ ...g, _big: i === fi }));  // 只有一個遊戲時也用大卡，不然整頁只剩一張小卡
    return bar(list) + `<div class="gx-caps">${list.map(cap).join("")}</div><p class="gx-empty" hidden>沒有符合條件的遊戲。</p>` + feat(list[0])
      + (list.length > 1 ? `<div class="gx-grid">${list.slice(1).map((g) =>
        `<a href="${esc(g.href)}">${art(g, "gx-gp", true)}<b>${esc(g.name)}</b><small>${esc(tags(g).slice(0, 2).join("・"))}</small></a>`).join("")}</div>` : "");
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { html }; return; }

  // ---- 以下只在瀏覽器 ----
  const root = document.getElementById("gx");
  if (!root) return;
  const canHover = matchMedia("(hover: hover) and (min-width: 721px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const SLIDE = 1800, PLAY_DELAY = 350;
  let list = [];

  /** 輪播：只播截圖（封面不進輪播），移開才回到封面。截圖第一次移上去才載入 */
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
      const pg = a.querySelector(".gx-pg");
      for (const src of g.shots) {
        const s = document.createElement("span");
        s.className = "gx-s gx-shot"; s.innerHTML = `<img class="gx-sb" src="${esc(src)}" alt=""><img class="gx-sf" src="${esc(src)}" alt="">`;  // 橫的截圖：模糊鋪滿當底，清楚的完整放上半部
        pg.before(s);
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

  /** 小卡不多、塞得進大卡旁邊兩列時，改成由上往下填（大卡右邊先排滿一欄兩張），不會留下半排空洞 */
  function layout() {
    const grid = root.querySelector(".gx-caps");
    if (!grid) return;
    grid.classList.remove("gx-col");
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const vis = [...grid.children].filter((a) => !a.hidden), big = vis.some((a) => a.classList.contains("gx-big"));
    grid.classList.toggle("gx-col", big && cols > 2 && vis.length - 1 <= 2 * (cols - 2));
  }
  function filter() {
    const on = root.querySelector(".gx-chips [aria-pressed=true]")?.dataset.label || "";
    const f = {};
    root.querySelectorAll(".gx-sel select").forEach((s) => { f[s.dataset.f] = s.value; });
    let n = 0;
    for (const a of root.querySelectorAll(".gx-cap")) {
      const ok = (!on || a.dataset.labels.split("|").includes(on)) && (!f.kind || a.dataset.kind === f.kind) && (!f.span || a.dataset.span === f.span);
      a.hidden = !ok; n += ok;
    }
    root.querySelector(".gx-empty").hidden = n > 0;
    layout();
  }
  function bind() {
    root.classList.add("js");
    for (const a of root.querySelectorAll(".gx-cap")) {
      a.addEventListener("mouseenter", () => { if (canHover.matches) a._d = setTimeout(() => start(a), PLAY_DELAY); });
      a.addEventListener("mouseleave", () => stop(a));
    }
    root.querySelectorAll(".gx-chips button").forEach((b) => b.addEventListener("click", () => {
      root.querySelectorAll(".gx-chips button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      filter();
    }));
    root.querySelectorAll(".gx-sel select").forEach((s) => s.addEventListener("change", filter));
    layout();
    addEventListener("resize", layout);
  }

  fetch("games.json" + (window.SV_Q || ""), window.SV_OPT)
    .then((r) => (r.ok ? r.json() : null))
    .then((all) => {
      const dev = new URLSearchParams(location.search).get("dev") === "1";  // 開發中的遊戲（dev: true）只在 learn.html?dev=1 出現
      list = (all || []).filter((g) => g.show || (dev && g.dev));
      if (!list.length) return;
      root.innerHTML = html(list);
      bind();
    })
    .catch(() => {});  // 清單載入失敗就留著 HTML 裡寫好的標記
})();

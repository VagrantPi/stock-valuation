// 學習頁的遊戲入口。清單在 games.json（主網站維護；各遊戲 session 交素材後由主網站更新）。
// - 桌機（≥721px）：Steam 式精選大圖。左邊大圖、右邊名稱／短句／截圖／標籤／開始玩，下面一排縮圖切換（不自動輪播）。
// - 手機（≤720px）：紅果式。第一個遊戲整張直式海報，其餘排成兩欄海報格。
// 素材缺了都有替代：沒有 poster → 文字版直式封面；沒有 wide → 海報模糊當底、清楚的海報置中；沒有 shots → 不顯示截圖列。
// learn.html 已先寫好第一個遊戲的同一份標記（沒有 JS 也看得到、畫面不跳），這裡載入清單後整段重畫。
(() => {
  const root = document.getElementById("gx");
  if (!root) return;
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
  const art = (g, cls, lazy = true) => g.poster
    ? `<img class="${cls}" src="${esc(g.poster)}" alt="" width="900" height="1350"${lazy ? ' loading="lazy"' : ""}>`
    : `<span class="${cls} gx-svg">${tposter(g)}</span>`;

  /** 精選區左邊的大圖：指定的截圖＞橫式主視覺＞海報（模糊底＋置中） */
  function media(g, src) {
    // 手機版一律用直式海報（.gx-main）；桌機有橫式圖時蓋在上面（.gx-wide），沒有時用模糊底＋置中海報
    if (src) return `<img class="gx-wide" src="${esc(src)}" alt="">`;
    return (g.poster ? `<img class="gx-bg" src="${esc(g.poster)}" alt="">` : "") + art(g, "gx-main", false)
      + (g.wide ? `<img class="gx-wide" src="${esc(g.wide)}" alt="">` : "");
  }
  function feat(g) {
    const small = (g.hook ? `${g.kind}「${g.name}」` : g.kind) + (g.minutes ? `，一局約 ${g.minutes} 分鐘` : "");
    const keyArt = g.wide || g.poster;
    const shots = g.shots?.length ? `<div class="gx-shots" role="group" aria-label="遊戲畫面">${[keyArt, ...g.shots].filter(Boolean).slice(0, 4)
      .map((s, i) => `<button type="button" data-src="${i ? esc(s) : ""}" aria-label="${i ? `遊戲畫面 ${i}` : "主視覺"}"${i ? "" : ' aria-pressed="true"'}><img src="${esc(s)}" alt="" loading="lazy"></button>`).join("")}</div>` : "";
    return `<a class="gx-media" href="${esc(g.href)}" aria-label="開始玩${esc(g.name)}"><span class="gx-m">${media(g)}</span>`
      + `<span class="gx-ov"><b>${esc(g.hook || g.name)}</b>${g.hook && g.tag ? `<span>${esc(g.tag)}</span>` : ""}<small>${esc(small)}</small><i>開始玩</i></span></a>`
      + `<div class="gx-info"><small class="gx-kind">${esc(g.kind)}</small><h2>${esc(g.name)}</h2>${g.tag || g.hook ? `<p>${esc([g.hook, g.tag].filter(Boolean).join("："))}</p>` : ""}${shots}`
      + `<ul class="gx-tags">${tags(g).map((t) => `<li>${esc(t)}</li>`).join("")}</ul><a class="gx-play" href="${esc(g.href)}">開始玩</a></div>`;
  }

  function render(list) {
    let cur = 0;
    root.innerHTML = `<div class="gx-feat" id="gx-feat" role="tabpanel"${list.length > 1 ? ' aria-labelledby="gx-t0"' : ""} style="--tone:${esc(list[0].tone || "#17302A")}">${feat(list[0])}</div>`
      + (list.length > 1 ? `<div class="gx-tabs" role="tablist" aria-label="選擇遊戲">${list.map((g, i) =>
        `<button type="button" role="tab" id="gx-t${i}" aria-controls="gx-feat" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${art(g, "gx-ti")}<b>${esc(g.name)}</b><small>${esc(g.kind)}</small></button>`).join("")}</div>`
        + `<div class="gx-grid">${list.slice(1).map((g) =>
          `<a href="${esc(g.href)}">${art(g, "gx-gp")}<b>${esc(g.name)}</b><small>${esc(tags(g).slice(0, 2).join("・"))}</small></a>`).join("")}</div>` : "");
    const fe = document.getElementById("gx-feat"), tabs = [...root.querySelectorAll('[role="tab"]')];
    function pick(i, focus) {
      cur = (i + list.length) % list.length;
      fe.style.setProperty("--tone", list[cur].tone || "#17302A");
      fe.innerHTML = feat(list[cur]);
      fe.setAttribute("aria-labelledby", `gx-t${cur}`);
      tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === cur); t.tabIndex = k === cur ? 0 : -1; });
      if (focus) tabs[cur].focus();
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(i));
      t.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); pick(cur + d, true); }
      });
    });
    // 截圖縮圖：換左邊大圖（第一張回到主視覺）
    fe.addEventListener("click", (e) => {
      const b = e.target.closest(".gx-shots button");
      if (!b) return;
      fe.querySelector(".gx-m").innerHTML = media(list[cur], b.dataset.src || null);
      fe.querySelectorAll(".gx-shots button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    });
  }

  fetch("games.json" + (window.SV_Q || ""), window.SV_OPT)
    .then((r) => (r.ok ? r.json() : null))
    .then((all) => { const list = (all || []).filter((g) => g.show); if (list.length) render(list); })
    .catch(() => {});  // 清單載入失敗就留著 HTML 裡寫好的第一個遊戲
})();

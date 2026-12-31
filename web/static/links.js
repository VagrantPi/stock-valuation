// 文章的關鍵字小卡與反向連結（像筆記軟體的雙向連結）。資料由 scripts/build_links.mjs 產生在 links-data.js。
// 只在 <main data-links="N"> 的文章啟用：N＝最多標幾個字。每個詞只標第一次；故事捲動的前幾段不標，免得打斷。
(() => {
  const rd = document.querySelector(".rd[data-links]"), D = window.SVLinks, A = window.SVArticles;
  if (!rd || !D || !A) return;
  const id = rd.dataset.id, max = +rd.dataset.links || 4, art = (x) => A.list.find((a) => a.id === x), esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const zones = rd.querySelectorAll(".rd-step:last-child > div, .rd-after .rd-card p, .rd-after .rd-card li, .rd-next p, .rd-deep p, .rd-deep li");
  const words = D.terms.filter((t) => t.main !== id).flatMap((t) => t.m.map((w) => [w, t])).sort((a, b) => b[0].length - a[0].length), used = new Set();
  let n = 0;
  for (const z of zones) {
    const w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (let node of nodes) {
      if (node.parentElement.closest("a, button, .rd-q, .rd-src, [id]:not(.rd-card):not(main)")) continue;
      while (n < max) {
        let best = null; for (const [t, k] of words) { if (used.has(k.id)) continue; const i = node.data.indexOf(t); if (i >= 0 && (!best || i < best.i)) best = { i, t, k }; }
        if (!best) break;
        const hit = node.splitText(best.i), rest = hit.splitText(best.t.length), b = document.createElement("button");
        b.type = "button"; b.className = "kw"; b.dataset.k = best.k.id; b.setAttribute("aria-haspopup", "dialog"); b.textContent = best.t; hit.replaceWith(b); used.add(best.k.id); n++; node = rest;
      }
    }
  }

  // ── 小卡：手機從下面滑出，桌機出現在字的下方 ──
  const card = document.createElement("div"); card.className = "kw-card"; card.setAttribute("role", "dialog"); card.hidden = true; document.body.append(card);
  let from = null;
  const close = (focus) => { if (card.hidden) return; card.classList.remove("on"); card.hidden = true; from?.classList.remove("on"); if (focus) from?.focus({ preventScroll: true }); from = null; };
  function open(b) {
    close(); from = b; b.classList.add("on");
    const t = D.terms.find((x) => x.id === b.dataset.k), main = t.main && art(t.main), also = D.seen[t.id].filter((x) => x !== t.main && x !== id).map(art).filter(Boolean).slice(0, 3), row = (a) => `<li><a href="${a.href}">${esc(a.title)}</a></li>`;
    card.setAttribute("aria-label", t.t);
    card.innerHTML = `<button type="button" class="kw-x" aria-label="關閉">×</button><b>${esc(t.t)}</b><p>${esc(t.one)}</p>${main ? `<h4>專門講它的文章</h4><ul>${row(main)}</ul>` : ""}${also.length ? `<h4>${main ? "也有提到" : "這些文章提到它"}</h4><ul>${also.map(row).join("")}</ul>` : ""}`;
    card.hidden = false;
    if (matchMedia("(max-width: 720px)").matches) card.style.cssText = "";
    else { const r = b.getBoundingClientRect(), w = 340; card.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left - 16)) + scrollX + "px"; const below = r.bottom + 10 + card.offsetHeight < innerHeight; card.style.top = (below ? r.bottom + 10 : Math.max(8, r.top - 10 - card.offsetHeight)) + scrollY + "px"; }
    requestAnimationFrame(() => card.classList.add("on")); card.querySelector(".kw-x").focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".kw"); if (b) { b === from ? close() : open(b); return; }
    if (e.target.closest(".kw-x")) close(true); else if (!e.target.closest(".kw-card")) close();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });

  // ── 反向連結：哪些文章提到這篇在講的東西，附上那句話 ──
  const B = (D.back[id] || []).filter(([x]) => art(x));
  if (B.length) {
    const s = document.createElement("section"); s.className = "rd-back2";
    s.innerHTML = `<h2>這些文章也提到「${esc(D.terms.find((t) => t.main === id).t)}」</h2><ul>${B.slice(0, 5).map(([x, q, k]) => { const w = k && D.terms.find((t) => t.id === k).m.find((v) => q.includes(v)); return `<li><a href="${art(x).href}"><b>${esc(art(x).title)}</b><span>${w ? esc(q).replace(esc(w), `<mark>${esc(w)}</mark>`) : esc(q)}</span></a></li>`; }).join("")}</ul>`;
    const more = rd.querySelector(".rd-more"); more ? more.before(s) : rd.append(s);
  }
})();

// 入門文章（報導者式捲動故事）共用框架：
// - 追蹤目前捲到哪一段（.rd-step[data-step]），標上 .on，並發 rd:step 事件（detail: { el, i }）讓該篇自己的腳本換圖
// - 滿版場景（.rd-sc.full）：另外發 rd:progress（detail.u：連續的段落位置，0＝開場、1＝第一段的圖演完、1.5＝第一二段中間…），
//   讓場景跟著捲動連續變化；.rd-step[data-side] 決定文字在左 l／中 c／右 r。同一篇固定一邊，只有最後的重點換成置中（一直換邊會覺得晃）
// - 小測驗（.rd-quiz：button[data-ok="1"] 是正解，答完顯示 .rd-why）
// - 讀過紀錄：捲到 .rd-after（文章最後）就記在 localStorage 的 sv.read（{ 文章 id: 時間 }），目錄頁用來標「讀過了」
// - 回目錄：.rd-back（開頭）和 .rd-nav（結尾：上一篇、全部入門文章）寫在 HTML；讀到一半的「目錄」按鈕 .rd-toc 由這裡產生
// 沒有 JS 時文字照常全部看得到；「減少動態」由各篇自己讀 SVRead.still() 決定要不要跑過場。
(() => {
  const rd = document.querySelector(".rd");
  if (!rd) return;
  rd.classList.add("js");
  const steps = [...rd.querySelectorAll(".rd-step")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let cur = -1;
  function set(i) {
    if (i === cur || i < 0) return;
    cur = i;
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
    dispatchEvent(new CustomEvent("rd:step", { detail: { el: steps[i], i } }));
  }
  // 判定線在畫面 55%～65% 之間：桌機在文字卡中段，手機剛好在黏住的圖下方
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && set(steps.indexOf(e.target))),
    { rootMargin: "-55% 0px -35% 0px" });
  if (!rd.querySelector(".rd-sc.full")) steps.forEach((s) => io.observe(s));   // 滿版場景由下面的 tick 判斷
  // 一開始還沒捲到任何一段時，先顯示第一段的圖
  requestAnimationFrame(() => cur < 0 && set(0));

  // 資料報導的圖：捲到一半進畫面時畫出來（只畫一次）
  const figs = rd.querySelectorAll(".rd-data figure");
  if (figs.length) { const fo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); fo.unobserve(e.target); } }), { threshold: .45 }); figs.forEach((f) => fo.observe(f)); }

  const full = rd.querySelector(".rd-sc.full");
  if (full) {
    const items = [full, ...full.querySelectorAll(".rd-step")];
    let S = [], P = [], Y = [], h = 0, raf = 0;
    // 文字卡是一疊 sticky 卡片：第 k 張捲到 Y[k] 時停住，之後一直留著，等下一張疊上來。
    // S[k]＝第 k 段的圖演完時的捲動高度，取停留的 76% 處：配合 story.js hold() 的停留節奏，新卡快疊好時圖才開始動、演完再停一下讓人讀
    const measure = () => {
      const H = innerHeight, m = matchMedia("(max-width: 720px)").matches, box = full.querySelector(".rd-steps"), last = items.length - 1;
      const cards = items.slice(1).map((x) => x.firstElementChild);
      full.style.removeProperty("--ch");
      full.style.setProperty("--ch", Math.max(...cards.map((c) => c.offsetHeight)) + "px");
      const end = full.getBoundingClientRect().bottom + scrollY - H;
      // sticky 的元素量不到原本的位置，從容器頂端一段一段加
      let at = box.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(box).paddingTop);
      Y = [full.getBoundingClientRect().top + scrollY];
      for (let k = 1; k <= last; k++) {
        const cs = getComputedStyle(items[k]);
        if (k > 1) at += parseFloat(cs.marginTop);
        Y[k] = at - (cs.position === "sticky" ? parseFloat(cs.top) : H * 0.93 - cards[k - 1].offsetHeight);   // 桌機收尾那張停在畫面下方：整張露出來的那一刻
        at += items[k].offsetHeight;
      }
      h = cards[0].offsetHeight;
      const center = items[last].dataset.side === "c";
      P = Y.map((y, k) => (k ? [y, (k < last ? Y[k + 1] : end) - y] : 0));   // 文字停住的起點與長度（進度線用）
      S = Y.map((y, k) => (!k ? y : k === last && center ? end - (m ? 0 : H * 0.12) : y + P[k][1] * (k === last - 1 && center && !m ? (H < 700 ? 0.8 : 0.9) : 0.76)));   // 手機：下一張卡片露出來之前就演完
      tick();
    };
    const tick = () => {
      raf = 0;
      const y = scrollY;
      let k = 0;
      while (k < S.length - 2 && y >= S[k + 1]) k++;
      // 開頭：場景從 banner 大小放大到滿版（頁首捲出畫面時剛好放滿）
      const e = still.matches ? 1 : Math.max(0, Math.min(1, y / Math.max(1, S[0])));
      full.style.setProperty("--e", e.toFixed(4));
      const f = Math.max(0, Math.min(1, (y - S[k]) / (S[k + 1] - S[k]))), u = k + f;
      const m = matchMedia("(max-width: 720px)").matches, last = items.length - 1, side = !m && items[last].dataset.side === "c";
      let on = 1, deep = 0;
      for (let n = last; n; n--) {
        const c = items[n].firstElementChild, [a, l] = P[n];
        c.style.setProperty("--p", Math.max(0, Math.min(1, (y - a) / Math.max(1, l))).toFixed(3));
        if (y >= a - h * .5) on = Math.max(on, n);
        if (side && n === last) continue;
        // deep＝上面疊了幾張（新卡蓋上來的途中是小數）：每疊一張就往上露出 6px、縮小一點，超過兩張就看不到
        c.style.transform = deep ? `translateY(${(-6 * Math.min(deep, 2)).toFixed(2)}px) scale(${(1 - .035 * Math.min(deep, 2)).toFixed(4)})` : "";
        // 桌機：下方的收尾文字整張出現後，旁邊這疊淡出，鏡頭才移到中間。先藏掉下面幾張，免得字透出來疊在一起
        const o = side ? Math.max(0, Math.min(1, 1 - (y - P[last][0]) / (innerHeight * .09))) : 1;
        c.style.opacity = o < 1 ? o : "";
        c.style.visibility = deep > 2 || !o || (o < 1 && n < last - 1) ? "hidden" : "";
        deep += Math.max(0, Math.min(1, 1 - (a - y) / Math.max(1, h)));
      }
      set(on - 1);
      dispatchEvent(new CustomEvent("rd:progress", { detail: { u, e } }));
    };
    addEventListener("scroll", () => { raf ||= requestAnimationFrame(tick); }, { passive: true });
    addEventListener("resize", measure);
    addEventListener("load", measure);
    document.fonts?.ready.then(measure);
    requestAnimationFrame(measure);
  }

  rd.querySelectorAll(".rd-quiz").forEach((q) => q.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || q.classList.contains("done")) return;
    q.classList.add("done");
    q.querySelectorAll(".rd-opts button").forEach((x) => { x.disabled = true; if (x.dataset.ok === "1") x.classList.add("rd-right"); });
    if (b.dataset.ok !== "1") b.classList.add("rd-wrong");
    const why = q.querySelector(".rd-why");
    if (why) { why.hidden = false; why.firstElementChild.textContent = b.dataset.ok === "1" ? "答對了。" : "差一點。"; }
  }));

  const id = rd.dataset.id, end = rd.querySelector(".rd-after");
  if (id && end) new IntersectionObserver((es, o) => {
    if (!es.some((e) => e.isIntersecting)) return;
    try { const r = JSON.parse(localStorage.getItem("sv.read") || "{}"); if (!r[id]) { r[id] = Date.now(); localStorage.setItem("sv.read", JSON.stringify(r)); } } catch {}
    o.disconnect();
  }).observe(end);

  // 讀到一半也回得去目錄：文章開頭捲出畫面後，右上角出現「目錄」；看得到結尾的連結時收起來
  const back = rd.querySelector(".rd-back"), nav = rd.querySelector(".rd-nav");
  if (back) {
    const a = document.createElement("a"), top = rd.querySelector(".rd-head") || back, seen = new Set([top]);
    a.className = "rd-toc off"; a.href = back.getAttribute("href"); a.textContent = "目錄"; a.setAttribute("aria-label", "回全部入門文章");
    rd.append(a);
    const o = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      a.classList.toggle("off", seen.size > 0);
    });
    [top, nav].forEach((x) => x && o.observe(x));
  }

  // 分享：手機跳系統分享，其他複製網址
  const by = rd.querySelector(".rd-by");
  if (by) {
    const b = document.createElement("button"), label = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V20h14v-7.5"/></svg>`;
    b.type = "button"; b.className = "rd-share"; b.innerHTML = label + "分享";
    b.onclick = async () => {
      const url = location.origin + location.pathname, title = rd.querySelector(".rd-head h2").textContent;
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { navigator.share({ title, url }).catch(() => {}); return; }
      try { await navigator.clipboard.writeText(url); b.innerHTML = label + "已複製網址"; } catch { b.innerHTML = label + url; }
      setTimeout(() => (b.innerHTML = label + "分享"), 2200);
    };
    by.append(b);
  }
  // 延伸閱讀：這篇之後還沒讀的三篇（不含這篇和結尾已經連過去的下一篇）
  const A = window.SVArticles, nextHref = rd.querySelector(".rd-next a")?.getAttribute("href");
  if (A && id) {
    const me = A.list.findIndex((a) => a.id === id), r = A.read(), ok = (a) => a.id !== id && a.href !== nextHref;
    const order = [...A.list.slice(me + 1), ...A.list.slice(0, me)].filter(ok), more = [...order.filter((a) => !r[a.id]), ...order.filter((a) => r[a.id])];
    const m = document.createElement("section");
    m.className = "rd-more";
    m.innerHTML = `<h2>延伸閱讀</h2><div>${more.slice(0, 3).map((a) => A.card(a)).join("")}</div>`;
    rd.append(m);
  }

  window.SVRead = { still: () => still.matches };
})();

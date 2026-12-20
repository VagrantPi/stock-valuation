// 入門文章（報導者式捲動故事）共用框架：
// - 追蹤目前捲到哪一段（.rd-step[data-step]），標上 .on，並發 rd:step 事件（detail: { el, i }）讓該篇自己的腳本換圖
// - 小測驗（.rd-quiz：button[data-ok="1"] 是正解，答完顯示 .rd-why）
// - 讀過紀錄：捲到 .rd-after（文章最後）就記在 localStorage 的 sv.read（{ 文章 id: 時間 }），目錄頁用來標「讀過了」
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
  steps.forEach((s) => io.observe(s));
  // 一開始還沒捲到任何一段時，先顯示第一段的圖
  requestAnimationFrame(() => cur < 0 && set(0));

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

  window.SVRead = { still: () => still.matches };
})();

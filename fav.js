// 我關注的股票：唯一的存取點（合理價卡片、個股頁、行事曆共用；跨裝置同步也只透過這裡）。
// 存 localStorage「sv.fav」：{ v:1, items: { 代號: { on: true|false, t: 毫秒時間 } } }
// 取消關注也留下紀錄（on:false）：同步合併時每檔取時間較新的一筆，刪除才不會被另一台裝置加回來。
// 有變動就發 window 事件「sv:fav」（detail.local=true 表示是這台裝置上按的，同步模組據此決定要不要上傳）。
window.FAV = (() => {
  const KEY = "sv.fav";
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || "{}"); return d && d.items ? d : { v: 1, items: {} }; } catch { return { v: 1, items: {} }; } };
  let doc = read();
  const save = (local) => {
    try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch {}
    dispatchEvent(new CustomEvent("sv:fav", { detail: { local } }));
  };
  // 別的分頁改了也跟上
  addEventListener("storage", (e) => { if (e.key === KEY) { doc = read(); dispatchEvent(new CustomEvent("sv:fav", { detail: { local: false } })); } });

  const has = (t) => !!doc.items[t]?.on;
  const list = () => Object.keys(doc.items).filter(has).sort();
  function toggle(t, on = !has(t)) { doc.items[t] = { on, t: Date.now() }; save(true); return on; }
  /** 合併遠端資料（同一格式）：每檔取時間較新的。回傳是否有變動。 */
  function merge(remote) {
    let changed = false;
    for (const [k, r] of Object.entries(remote?.items || {})) {
      const l = doc.items[k];
      if (r && typeof r.t === "number" && (!l || r.t > l.t)) { doc.items[k] = { on: !!r.on, t: r.t }; changed = true; }
    }
    if (changed) save(false);
    return changed;
  }
  const snapshot = () => JSON.parse(JSON.stringify(doc));
  const onchange = (cb) => addEventListener("sv:fav", (e) => cb(e.detail || {}));

  // 星號按鈕：自畫 SVG（不用 emoji），黃銅色；data-fav 放代號。點擊統一在這裡處理（卡片是 <a>，要擋掉換頁）。
  const STAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>`;
  const button = (t) => `<button type="button" class="fav${has(t) ? " on" : ""}" data-fav="${t}" aria-pressed="${has(t)}" aria-label="關注 ${t}" title="關注（行事曆可以只看關注的股票）">${STAR}</button>`;
  const paint = () => document.querySelectorAll("[data-fav]").forEach((b) => { const on = has(b.dataset.fav); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    toggle(b.dataset.fav);
  }, true);
  onchange(paint);

  return { has, list, toggle, merge, snapshot, onchange, button };
})();

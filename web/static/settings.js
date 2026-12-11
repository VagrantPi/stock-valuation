// 設定（三頁共用）：目前只有「漲跌顏色」——台股習慣紅漲綠跌、美股習慣綠漲紅跌。
// 存 localStorage；<head> 內聯腳本在第一次繪製前就套上 <html data-updown>，所以不會閃。
// 桌面：頁尾「設定」；手機：底部分頁列第三格「設定」。改了會發 sv:updown 事件，讓圖表重畫。
(() => {
  const KEY = "sv.updown", root = document.documentElement;
  const GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
  const NAME = { tw: "台股習慣", us: "美股習慣" };
  const opt = (v, desc, up, down) => `<label class="st-opt"><input type="radio" name="ud" value="${v}">
      <span><b>${NAME[v]}</b><span class="muted">${desc}</span></span>
      <span class="eg" aria-hidden="true"><span style="color:${up}">+2.1%</span><span style="color:${down}">−1.4%</span></span></label>`;

  const dlg = document.createElement("dialog");
  dlg.className = "settings";
  dlg.setAttribute("aria-labelledby", "st-title");
  dlg.innerHTML = `<div class="st-head"><h3 id="st-title">設定</h3><button class="gclose" type="button" aria-label="關閉設定">×</button></div>
    <form class="st-body" method="dialog">
      <fieldset><legend>股價漲跌的顏色</legend>
        ${opt("tw", "紅色是漲、綠色是跌", "#F2554F", "#2DB57A")}
        ${opt("us", "綠色是漲、紅色是跌", "#2DB57A", "#F2554F")}
      </fieldset>
      <p class="muted" style="margin:6px 0 16px">只影響股價漲跌。估值的便宜／合理／偏貴固定用藍／沙／橙，不會和漲跌混淆。</p>
      <div style="text-align:right"><button class="st-done">完成</button></div>
    </form>`;
  document.body.append(dlg);

  const cur = () => (root.dataset.updown === "us" ? "us" : "tw");
  const label = () => document.querySelectorAll("[data-ud-name]").forEach((e) => (e.textContent = NAME[cur()]));
  dlg.querySelector(".gclose").onclick = () => dlg.close();
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });  // 點遮罩關閉
  dlg.addEventListener("change", (e) => {
    root.dataset.updown = e.target.value;
    try { localStorage.setItem(KEY, e.target.value); } catch {}
    label();
    dispatchEvent(new Event("sv:updown"));
  });
  const open = () => { dlg.querySelector(`input[value="${cur()}"]`).checked = true; dlg.showModal(); };

  // 桌面頁尾
  const foot = document.createElement("footer");
  foot.className = "foot";
  foot.innerHTML = `<button type="button" data-settings>${GEAR}設定</button><span>漲跌顏色：<span data-ud-name></span></span>`;
  const tabbar = document.querySelector(".tabbar");
  tabbar ? tabbar.before(foot) : document.body.append(foot);
  // 手機底部分頁列
  if (tabbar) tabbar.insertAdjacentHTML("beforeend", `<button type="button" data-settings>${GEAR}設定</button>`);
  document.querySelectorAll("[data-settings]").forEach((b) => (b.onclick = open));
  label();
})();

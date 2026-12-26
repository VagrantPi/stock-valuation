// 設定（各頁共用）：「漲跌顏色」與「外觀」（淺色／深色／跟著手機，只在網站頁面出現）——台股習慣紅漲綠跌、美股習慣綠漲紅跌。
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
        ${opt("tw", "紅色是漲、綠色是跌", "var(--ud-red)", "var(--ud-green)")}
        ${opt("us", "綠色是漲、紅色是跌", "var(--ud-green)", "var(--ud-red)")}
      </fieldset>
      <p class="muted" style="margin:6px 0 16px">只影響股價漲跌。估值的便宜／合理／偏貴固定用藍／沙／橙，不會和漲跌混淆。</p>
      ${root.dataset.themePref ? `<fieldset class="st-theme"><legend>外觀</legend><div class="seg" role="radiogroup" aria-label="外觀">
        <label><input type="radio" name="th" value="light"><span>淺色</span></label>
        <label><input type="radio" name="th" value="dark"><span>深色</span></label>
        <label><input type="radio" name="th" value="auto"><span>跟著手機</span></label></div></fieldset>` : ""}
      ${root.dataset.mode ? `<fieldset class="st-theme st-mode"><legend>說法</legend><div class="seg" role="radiogroup" aria-label="說法">
        <label><input type="radio" name="md" value="plain"><span>白話</span></label>
        <label><input type="radio" name="md" value="pro"><span>專業</span></label></div>
        <p class="muted" style="margin:-8px 0 16px">白話：用生活用語講重點。專業：顯示原始數字、美債殖利率和合理價的變化。</p></fieldset>` : ""}
      ${root.dataset.bird ? `<fieldset class="st-theme st-bird"><legend>山雀小幫手</legend><div class="seg" role="radiogroup" aria-label="山雀小幫手">
        <label><input type="radio" name="bd" value="shimaenaga"><span>長尾</span></label>
        <label><input type="radio" name="bd" value="shijukara"><span>白頰</span></label>
        <label><input type="radio" name="bd" value="yamagara"><span>赤腹</span></label>
        <label><input type="radio" name="bd" value="off"><span>不顯示</span></label></div>
        <p class="muted" style="margin:-8px 0 16px">右下角的小鳥：點牠會說話，也可以拖到任何地方放；拖到左右邊緣，牠會躲起來只露出臉。</p></fieldset>` : ""}
      <fieldset><legend>安裝成 App</legend><div class="st-install" id="st-install"></div></fieldset>
      <div style="text-align:right"><button class="st-done">完成</button></div>
    </form>`;
  document.body.append(dlg);

  const cur = () => (root.dataset.updown === "us" ? "us" : "tw");
  const label = () => document.querySelectorAll("[data-ud-name]").forEach((e) => (e.textContent = NAME[cur()]));
  dlg.querySelector(".gclose").onclick = () => dlg.close();
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });  // 點遮罩關閉
  // 外觀（只有網站頁面有：<head> 設了 data-theme-pref 才算；遊戲頁自己的 data-theme 不受影響）：淺色／深色／跟著手機，存 sv.theme
  const TKEY = "sv.theme", dark = matchMedia("(prefers-color-scheme: dark)");
  const themePref = () => { try { return localStorage.getItem(TKEY) || "light"; } catch { return "light"; } };
  function applyTheme() {
    const t = themePref() === "auto" ? (dark.matches ? "dark" : "light") : themePref();
    if (root.dataset.theme === t) return;
    root.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#0F1A17" : "#F0EBE1";
    dispatchEvent(new Event("sv:theme"));
  }
  if (root.dataset.themePref) dark.addEventListener("change", () => themePref() === "auto" && applyTheme());
  // 說法（白話／專業）：只有 <head> 設了 data-mode 的頁面才有（目前只有首頁），存 sv.mode，改了發 sv:mode 讓頁面重畫。
  // 頁首放一個「白話｜專業」小開關（在外觀按鈕左邊），設定面板也有同一個選項。
  const MKEY = "sv.mode", MODES = { plain: "白話", pro: "專業" };
  function setMode(m) {
    if (!MODES[m] || root.dataset.mode === m) return;
    root.dataset.mode = m;
    try { localStorage.setItem(MKEY, m); } catch {}
    dispatchEvent(new Event("sv:mode"));
  }
  if (root.dataset.mode) {
    const hdr = document.querySelector("header");
    if (hdr) {
      const g = document.createElement("div");
      g.className = "seg mdbtn"; g.setAttribute("role", "group"); g.setAttribute("aria-label", "說法：白話或專業");
      g.innerHTML = Object.entries(MODES).map(([k, v]) => `<button type="button" data-m="${k}">${v}</button>`).join("");
      const sync = () => g.querySelectorAll("button").forEach((x) => { const on = x.dataset.m === root.dataset.mode; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      g.onclick = (e) => { const m = e.target.closest("button")?.dataset.m; if (m) setMode(m); };
      sync(); addEventListener("sv:mode", sync);
      hdr.append(g);
    }
  }
  // 右上角快速切換（太陽／月亮）：新外觀從按鈕的位置以圓形向外擴散蓋過舊畫面（View Transitions）。
  // 不支援的瀏覽器或「減少動態效果」時直接切換。點了就記成明確的淺色／深色（不再跟著手機）。
  if (root.dataset.themePref) {
    const hdr = document.querySelector("header");
    if (hdr) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "thbtn";
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><g class="sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g><path class="moon" d="M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.3 8.3 0 1 0 10.8 10.8z"/></svg>`;
      const lab = () => { const d = root.dataset.theme === "dark"; b.setAttribute("aria-label", d ? "切換成淺色" : "切換成深色"); b.title = b.getAttribute("aria-label"); };
      lab(); addEventListener("sv:theme", lab);
      b.onclick = () => {
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        const go = () => { try { localStorage.setItem(TKEY, next); } catch {} root.dataset.themePref = next; applyTheme(); };
        if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
        const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(go).ready.then(() => root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 560, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
      };
      hdr.append(b);
    }
  }
  dlg.addEventListener("change", (e) => {
    if (e.target.name === "md") return setMode(e.target.value);
    if (e.target.name === "bd") { try { localStorage.setItem("sv.bird", e.target.value); } catch {} root.dataset.bird = e.target.value; dispatchEvent(new Event("sv:bird")); return; }
    if (e.target.name === "th") { try { localStorage.setItem(TKEY, e.target.value); } catch {} root.dataset.themePref = e.target.value; applyTheme(); return; }
    if (e.target.name !== "ud") return;
    root.dataset.updown = e.target.value;
    try { localStorage.setItem(KEY, e.target.value); } catch {}
    label();
    dispatchEvent(new Event("sv:updown"));
  });
  // 安裝成 App：Android／桌面 Chrome 用瀏覽器的安裝提示；iPhone Safari 只能從「分享 → 加入主畫面」
  let promptEv = null;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function install() {
    const box = dlg.querySelector("#st-install");
    if (standalone()) box.innerHTML = `<p>已經是 App 模式，可以從主畫面直接開啟。</p>`;
    else if (promptEv) {
      box.innerHTML = `<p>安裝後會出現在主畫面，用獨立視窗開啟（沒有網址列），第二次開啟更快。</p>
        <button type="button" class="st-done st-inst">安裝到主畫面</button>`;
      box.querySelector(".st-inst").onclick = async () => { promptEv.prompt(); await promptEv.userChoice; promptEv = null; install(); };
    } else if (ios) box.innerHTML = `<p>在 Safari 點下方的「分享」<b aria-hidden="true">⬆︎</b>，往下選「加入主畫面」。從主畫面開啟就是獨立 App，沒有網址列。</p>`;
    else box.innerHTML = `<p>用手機的 Chrome 或 Safari 開這個網址就能安裝；桌面版 Chrome 可點網址列右側的安裝圖示。</p>`;
  }
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptEv = e; install(); });
  addEventListener("appinstalled", () => { promptEv = null; install(); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  const open = () => { dlg.querySelector(`input[value="${cur()}"]`).checked = true;
    const th = dlg.querySelector(`input[name="th"][value="${themePref()}"]`); if (th) th.checked = true;
    const mi = dlg.querySelector(`input[name="md"][value="${root.dataset.mode}"]`); if (mi) mi.checked = true;
    const bi = dlg.querySelector(`input[name="bd"][value="${root.dataset.bird}"]`); if (bi) bi.checked = true; install(); dlg.showModal(); };

  // 桌面頁尾
  const foot = document.createElement("footer");
  foot.className = "foot";
  foot.innerHTML = `<button type="button" data-settings>${GEAR}設定</button><span>漲跌顏色：<span data-ud-name></span></span>`;
  const tabbar = document.querySelector(".tabbar");
  tabbar ? tabbar.before(foot) : document.body.append(foot);
  // 標誌來源只在有公司標誌的頁面顯示（桌遊與學習頁沒有）
  // 免責與資料時效：桌面、手機都顯示（網站會分享給別人看）
  foot.insertAdjacentHTML("afterend", `<p class="disc">研究與學習用途，不構成投資建議。股價為前一個交易日收盤價，非即時報價。${document.body.matches(".pg-gm, .pg-lv") ? "" : `<br><span class="credit">公司標誌來自 Simple Icons（CC0），商標屬各公司所有。</span>`}</p>`);
  // 手機底部分頁列
  if (tabbar) tabbar.insertAdjacentHTML("beforeend", `<button type="button" data-settings>${GEAR}設定</button>`);
  document.querySelectorAll("[data-settings]").forEach((b) => (b.onclick = open));
  label();
})();

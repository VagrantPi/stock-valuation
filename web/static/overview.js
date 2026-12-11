// 總覽頁：讀 data/summary.json（build_summary.mjs 用詳情頁同一份估值引擎算好），畫成卡片。
// 市場、分組、排序、篩選存 localStorage；目前顯示順序存 sessionStorage，詳情頁的 ◀ ▶ 照這個順序切換。

const $ = (id) => document.getElementById(id);
const MOBILE = matchMedia("(max-width: 720px)");  // 手機：精簡列＋排序篩選放底部抽屜
const fmt = (x, d = 2) => (x == null || !isFinite(x) ? "—" : x.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
const pct = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : "") + (x * 100).toFixed(d) + "%");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// level：-2 明顯低於合理價 … +2 明顯高於（同詳情頁 verdict 的 ±10%／±30% 門檻）
const LV = { "-2": "明顯便宜", "-1": "偏便宜", 0: "合理", 1: "偏貴", 2: "明顯偏貴" };
const BUCKET = { cheap: ["便宜", (l) => l != null && l < 0], fair: ["合理", (l) => l === 0], exp: ["偏貴", (l) => l != null && l > 0] };
const KEY = "sv.overview";
const st = Object.assign({ market: "US", group: "", sort: "cheap", div: false, notrap: false, bucket: "" },
                         JSON.parse(localStorage.getItem(KEY) || "{}"));
let S = null, q = "";

const save = () => localStorage.setItem(KEY, JSON.stringify(st));
const week = (s) => (s.prevClose ? s.price / s.prevClose - 1 : null);
const SORT = {
  cheap: (a, b) => (a.prem ?? Infinity) - (b.prem ?? Infinity),
  hold: (a, b) => (b.hold.n ? b.hold.score / b.hold.n : -1) - (a.hold.n ? a.hold.score / a.hold.n : -1) || (a.prem ?? Infinity) - (b.prem ?? Infinity),
  week: (a, b) => (week(b) ?? -Infinity) - (week(a) ?? -Infinity),
  ticker: (a, b) => a.ticker.localeCompare(b.ticker),
};

/** 落點條：對數刻度上的便宜／合理／昂貴三區＋現價（同詳情頁大落點條的畫法）。 */
function gauge(s) {
  if (!(s.fair > 0)) return `<div class="mg-none muted">此股目前無法算綜合合理價</div>`;
  const vals = [s.cheap, s.exp, s.price];
  const lo = Math.log(Math.min(...vals) * 0.85), hi = Math.log(Math.max(...vals) * 1.12);
  const x = (v) => (((Math.log(v) - lo) / (hi - lo)) * 100).toFixed(2) + "%";
  return `<div class="mg">
    <div class="g-z g-cheap" style="left:0;width:${x(s.cheap)}"></div>
    <div class="g-z g-fair" style="left:${x(s.cheap)};width:calc(${x(s.exp)} - ${x(s.cheap)})"></div>
    <div class="g-z g-exp" style="left:${x(s.exp)};right:0"></div>
    <div class="mg-now" style="left:${x(s.price)}"></div>
  </div>
  <div class="mg-ticks"><span>便宜 $${fmt(s.cheap, 0)}</span><span>合理 $${fmt(s.fair, 0)}</span><span>昂貴 $${fmt(s.exp, 0)}</span></div>`;
}

/** 近 52 週小走勢：股價（白）vs 綜合合理價（藍虛線），共用同一個 y 軸。mini＝手機精簡列用（不含圖例）。 */
function spark(s, mini = false) {
  const pts = s.spark, W = mini ? 64 : 200, H = mini ? 24 : 40;
  const ys = pts.flat().filter((v) => v != null && v > 0);
  if (pts.length < 2 || !ys.length) return "";
  const lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const path = (k) => {
    let d = "", pen = false;
    pts.forEach((p, i) => {
      const v = p[k];
      if (v == null || !(v > 0)) { pen = false; return; }
      d += `${pen ? "L" : "M"}${((i / (pts.length - 1)) * W).toFixed(1)},${(H - 2 - ((v - lo) / span) * (H - 4)).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const svg = `<svg class="spark${mini ? " mini" : ""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="近一年股價與合理價走勢">
    <path d="${path(1)}" class="sp-fair"/><path d="${path(0)}" class="sp-price"/></svg>`;
  if (mini) return svg;
  return svg + `
    <div class="sp-leg muted"><span><i class="lp"></i>股價</span><span><i class="lf"></i>合理價</span><span>近 1 年</span></div>`;
}

/** 手機精簡列：代號／名稱、近 1 年小走勢、股價＋週漲跌、結論＋相對合理價。 */
function row(s) {
  const w = week(s), lv = s.level;
  return `<a class="sr" href="stock.html#/${encodeURIComponent(s.ticker)}">
    <div class="sr-l"><b>${esc(s.ticker)}</b>${s.trap ? `<i class="sr-trap" title="價值陷阱">⚠</i>` : ""}<span>${esc(s.name)}</span></div>
    <div class="sr-m">${spark(s, true)}</div>
    <div class="sr-p"><b>$${fmt(s.price)}</b><span class="${w > 0 ? "pos" : w < 0 ? "neg" : "muted"}">${pct(w, 1)}</span></div>
    <div class="sr-v"><span class="vchip lv${lv ?? "x"}">${lv == null ? "無法判斷" : LV[lv]}</span><span class="${lv < 0 ? "pos" : lv > 0 ? "neg" : "mid"}">${s.fair > 0 ? pct(s.prem, 0) : "—"}</span></div>
  </a>`;
}

function card(s) {
  const w = week(s), lv = s.level;
  const holdCls = s.hold.n ? (s.hold.score / s.hold.n >= 0.67 ? "pos" : s.hold.score / s.hold.n >= 0.34 ? "mid" : "neg") : "";
  const fCls = !s.f || s.f.n < 5 ? "" : s.f.score / s.f.n >= 0.7 ? "pos" : s.f.score / s.f.n >= 0.45 ? "mid" : "neg";
  return `<a class="sc" href="stock.html#/${encodeURIComponent(s.ticker)}">
    <div class="sc-head">
      <div><b class="sc-tk">${esc(s.ticker)}</b> <span class="sc-name">${esc(s.name)}</span>
        <div class="sc-tags"><span>${esc(s.group)}</span>${s.type ? `<span>${esc(s.type)}</span>` : ""}</div></div>
      <span class="vchip lv${lv ?? "x"}">${lv == null ? "無法判斷" : LV[lv]}</span>
    </div>
    <div class="sc-price">
      <div><span class="sc-p">$${fmt(s.price)}</span> <span class="${w > 0 ? "pos" : w < 0 ? "neg" : "muted"} sc-w">${pct(w, 1)}</span><div class="muted">較上週</div></div>
      <div class="sc-rel">${s.fair > 0 ? `<span class="muted">相對合理價</span><b class="${lv < 0 ? "pos" : lv > 0 ? "neg" : "mid"}">${pct(s.prem, 0)}</b>` : ""}</div>
    </div>
    ${gauge(s)}
    ${spark(s)}
    <div class="sc-foot">
      <span>長期持有${Q("hold")} <b class="${holdCls}">${s.hold.score}/${s.hold.n}</b></span>
      <span>體質${Q("fscore")} <b class="${fCls}">${s.f ? `${s.f.score}/${s.f.n}` : "—"}</b></span>
      <span>殖利率${Q("yield")} <b>${s.yield > 0 ? (s.yield * 100).toFixed(2) + "%" : "不配息"}</b></span>
    </div>
    ${s.trap ? `<div class="sc-trap">⚠ 價值陷阱${Q("trap")}：合理價遠高於股價，但體質轉弱</div>` : ""}
    ${s.peak && !s.trap ? `<div class="sc-note muted">盈餘處於高峰${Q("peak")}，本益比類方法已改用正常化 EPS</div>` : ""}
  </a>`;
}

function render() {
  const mk = S.stocks.filter((s) => s.market === st.market);
  // 市場切換
  $("market").innerHTML = Object.entries(S.markets).map(([k, n]) => {
    const c = S.stocks.filter((s) => s.market === k).length;
    return `<button data-m="${k}" class="${k === st.market ? "on" : ""}">${n} <span class="n">${c}</span></button>`;
  }).join("");
  // 分組標籤（只列這個市場有的組；組不存在就回「全部」）
  const groups = S.groups.filter((g) => mk.some((s) => s.group === g));
  for (const s of mk) if (!groups.includes(s.group)) groups.push(s.group);  // 設定檔漏列的組也顯示
  if (st.group && !groups.includes(st.group)) st.group = "";
  $("groups").innerHTML = [["", "全部", mk.length], ...groups.map((g) => [g, g, mk.filter((s) => s.group === g).length])]
    .map(([k, n, c]) => `<button data-g="${esc(k)}" class="${k === st.group ? "on" : ""}">${esc(n)} <span class="n">${c}</span></button>`).join("");
  $("sort").value = st.sort; $("div").checked = st.div; $("notrap").checked = st.notrap;

  // 篩選（摘要列的便宜／合理／偏貴之外）
  const needle = q.trim().toLowerCase();
  const base = mk.filter((s) => (!st.group || s.group === st.group) && (!st.div || s.yield > 0) && (!st.notrap || !s.trap) &&
    (!needle || s.ticker.toLowerCase().includes(needle) || s.name.toLowerCase().includes(needle)));
  $("sum").innerHTML = Object.entries(BUCKET).map(([k, [n, f]]) =>
    `<button data-b="${k}" class="b-${k} ${st.bucket === k ? "on" : ""}"><b>${base.filter((s) => f(s.level)).length}</b> 檔${n}</button>`).join("") +
    `<span class="muted">相對綜合合理價${Q("mix")}：±10% 內算合理${st.bucket ? "｜再點一次取消篩選" : "｜點擊可篩選"}</span>`;
  const shown = base.filter((s) => !st.bucket || BUCKET[st.bucket][1](s.level)).sort(SORT[st.sort]);

  // 清單：選「全部」時依分組分段，段內照排序；選了某組就一整片
  let html = "";
  if (!mk.length) html = `<div class="ov-empty"><b>${esc(S.markets[st.market])}尚未追蹤任何股票。</b><br>要加入時在 config/watchlist.json 的 stocks 加上代號並設定 market: "${esc(st.market)}"。</div>`;
  else if (!shown.length) html = `<div class="ov-empty">沒有符合條件的股票。</div>`;
  else {
    const [box, tpl] = MOBILE.matches ? ["sr-list", row] : ["sc-grid", card];
    if (st.group) html = `<div class="${box}">${shown.map(tpl).join("")}</div>`;
    else for (const g of groups) {
      const xs = shown.filter((s) => s.group === g);
      if (xs.length) html += `<h2>${esc(g)} <span class="n">${xs.length}</span></h2><div class="${box}">${xs.map(tpl).join("")}</div>`;
    }
  }
  $("list").innerHTML = html;
  // 詳情頁 ◀ ▶ 的順序＝畫面上的順序
  const order = [...document.querySelectorAll("#list .sc, #list .sr")].map((a) => decodeURIComponent(a.getAttribute("href").split("#/")[1]));
  sessionStorage.setItem("sv.order", JSON.stringify(order));
  // 手機「排序・篩選」按鈕：顯示目前排序與啟用中的篩選數
  const nOn = [st.div, st.notrap, !!needle].filter(Boolean).length;
  $("optbtn").innerHTML = `排序・篩選<span class="muted">${$("sort").selectedOptions[0].text}${nOn ? `｜${nOn} 項篩選` : ""}</span>`;
  save();
}

/** 手機／桌面排版切換：手機把市場切換搬到標題列、搜尋框搬進底部抽屜；桌面放回原位。 */
function layout() {
  const mob = MOBILE.matches;
  if (mob) { document.querySelector("header").append($("market")); $("opts").querySelector(".opthead").after($("search")); }
  else { $("bar1").prepend($("market")); $("bar1").append($("search")); sheet(false); }
}
function sheet(open) { document.body.classList.toggle("sheet-open", open); }

async function init() {
  const r = await fetch("data/summary.json", { cache: "no-cache" });
  if (!r.ok) { $("status").textContent = "還沒有總覽資料：請先跑 node scripts/build_summary.mjs"; return; }
  S = await r.json();
  if (!S.markets[st.market]) st.market = "US";
  const latest = S.stocks.map((s) => s.date).sort().at(-1);
  $("status").textContent = `${S.stocks.length} 檔｜股價為 ${latest || "—"} 當週｜整理於 ${S.built}`;
  $("market").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.market = b.dataset.m; st.group = ""; st.bucket = ""; render(); } };
  $("groups").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.group = b.dataset.g; render(); } };
  $("sum").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.bucket = st.bucket === b.dataset.b ? "" : b.dataset.b; render(); } };
  $("sort").onchange = (e) => { st.sort = e.target.value; render(); };
  $("div").onchange = (e) => { st.div = e.target.checked; render(); };
  $("notrap").onchange = (e) => { st.notrap = e.target.checked; render(); };
  $("search").oninput = (e) => { q = e.target.value; render(); };
  $("optbtn").onclick = () => sheet(true);
  $("optclose").onclick = $("optmask").onclick = () => sheet(false);
  MOBILE.addEventListener("change", () => { layout(); render(); });
  layout();
  render();
}
init();

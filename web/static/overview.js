// 合理價頁（fair.html，原本的總覽）：讀 data/summary.json（build_summary.mjs 用詳情頁同一份估值引擎算好），畫成卡片。
// 市場、分組、排序、篩選存 localStorage；目前顯示順序存 sessionStorage，詳情頁的 ◀ ▶ 照這個順序切換。

const $ = (id) => document.getElementById(id);
const MOBILE = matchMedia("(max-width: 720px)");  // 手機：精簡列＋排序篩選放底部抽屜
const fmt = (x, d = 2) => (x == null || !isFinite(x) ? "—" : x.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
const pct = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : "") + (x * 100).toFixed(d) + "%");
/** "2026-12-10" → "12/10（三）"：股價日期是美東交易日 */
const mdw = (d) => { const t = new Date(d + "T00:00:00Z"); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}（${"日一二三四五六"[t.getUTCDay()]}）`; };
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
  <div class="mg-ticks"><span class="pos"><i>便宜 </i>$${fmt(s.cheap, 0)}</span><span class="mid"><i>合理 </i>$${fmt(s.fair, 0)}</span><span class="neg"><i>昂貴 </i>$${fmt(s.exp, 0)}</span></div>`;
}

/** 近 52 週小走勢：股價（白）vs 綜合合理價（藍虛線），共用同一個 y 軸。 */
function spark(s) {
  const pts = s.spark, W = 200, H = 40;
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
  const svg = `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="近一年股價與合理價走勢">
    <path d="${path(1)}" class="sp-fair"/><path d="${path(0)}" class="sp-price"/></svg>`;
  return svg + `
    <div class="sp-leg muted"><span><i class="lp"></i>股價</span><span><i class="lf"></i>合理價</span><span>近 1 年</span></div>`;
}

/** 手機精簡列：左邊代號／名稱；右邊股價＋結論，下面是卡片同款迷你量尺（指針＝股價）與便宜／合理／昂貴三個價格。
    週漲跌與走勢只在桌面卡片和個股頁，手機列保持寬鬆。 */
function row(s) {
  const lv = s.level;
  return `<a class="sr" href="stock.html#/${encodeURIComponent(s.ticker)}">
    <div class="sr-l">${LOGO(s)}<b>${esc(s.ticker)}</b>${s.trap || s.est ? `<em class="sr-mk">${s.trap ? `<i class="sr-trap" title="價值陷阱">⚠</i>` : ""}${s.est ? `<i class="est" title="上市未滿一年、尚無年報，財報數字為年化暫估">暫估</i>` : ""}</em>` : ""}<span>${esc(s.name)}</span></div>
    <div class="sr-r">
      <div class="sr-top"><b>$${fmt(s.price)}</b><span class="vchip lv${lv ?? "x"}">${lv == null ? "無法判斷" : LV[lv]}</span>${s.fair > 0 ? `<span class="${zcls(s)}">${pct(s.prem, 0)}</span>` : ""}${FAV.button(s.ticker)}</div>
      ${gauge(s)}
    </div>
  </a>`;
}

function card(s) {
  const w = week(s), lv = s.level;
  const holdCls = s.hold.n ? (s.hold.score / s.hold.n >= 0.67 ? "ok" : s.hold.score / s.hold.n >= 0.34 ? "so" : "bad") : "";
  const fCls = !s.f || s.f.n < 5 ? "" : s.f.score / s.f.n >= 0.7 ? "ok" : s.f.score / s.f.n >= 0.45 ? "so" : "bad";
  return `<a class="sc" href="stock.html#/${encodeURIComponent(s.ticker)}">
    <div class="sc-head">
      <div class="sc-id">${LOGO(s)}<div class="sc-nm"><b class="sc-tk">${esc(s.ticker)}</b><span class="sc-name" title="${esc(s.name)}">${esc(s.name)}</span></div></div>
      <span class="vchip lv${lv ?? "x"}">${lv == null ? "無法判斷" : LV[lv]}</span>${FAV.button(s.ticker)}
    </div>
    <div class="sc-tags"><span>${esc(s.group)}</span>${s.type ? `<span>${esc(s.type)}</span>` : ""}${s.est ? `<b class="est" title="上市未滿一年、尚無年報，財報數字為年化暫估">暫估（前三季年化）</b>` : ""}</div>
    <div class="sc-price">
      <div><span class="sc-p">$${fmt(s.price)}</span> <span class="${w > 0 ? "up" : w < 0 ? "down" : "muted"} sc-w">${pct(w, 1)}</span><div class="muted">較上週</div></div>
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
    ${s.peak && !s.trap ? `<div class="sc-note muted">盈餘處於高峰${Q("peak")}：最近賺得特別多，本益比改用平常賺的錢來算</div>` : ""}
  </a>`;
}

/* ── 主視覺：全體量尺 ──────────────────────────────────────────
   每檔股票＝一根指針，位置是「股價 ÷ 綜合合理價」（對數刻度，0 在合理價）。
   色帶與詳情頁 verdict 同門檻：±10% 內合理、±30% 外「明顯」。 */
const RZ = [0.7, 0.9, 1.1, 1.3];
const SWARM = 10;  // 超過這個檔數改用點陣分布（每檔一個點，只標最便宜／最貴各 3 檔），否則標籤會疊滿
let RL = null, firstPaint = true;

function hero(base, shown) {
  const xs = base.filter((s) => s.fair > 0 && s.price > 0);
  const none = base.length - xs.length;
  $("hero").hidden = !base.length;
  if (!base.length) return;
  const nC = xs.filter((s) => s.level < 0).length, nE = xs.filter((s) => s.level > 0).length;
  $("headline").innerHTML = !xs.length ? "這些股票目前都算不出合理價"
    : nC ? `${xs.length} 檔裡，<span class="big">${nC}</span> 檔股價低於合理價`
    : `${xs.length} 檔裡，目前沒有一檔低於合理價${nE ? `，<span class="big">${nE}</span> 檔偏貴` : ""}`;
  $("herosub").innerHTML = `${xs.length > SWARM ? "每個點" : "每根指針"}是一檔股票，位置是股價相對綜合合理價${Q("mix")}的高低；±10% 內算合理。${none ? `另有 ${none} 檔算不出合理價，未列在量尺上。` : ""}`;
  RL = { xs, keep: new Set(shown.map((s) => s.ticker)) };
  drawRuler();
}

function drawRuler() {
  const el = $("ruler"), { xs, keep } = RL;
  if (!xs.length) { el.innerHTML = ""; return; }
  const rs = xs.map((s) => s.price / s.fair);
  const lo = Math.log(Math.min(0.6, ...rs) / 1.1), hi = Math.log(Math.max(1.6, ...rs) * 1.1);
  const X = (r) => ((Math.log(r) - lo) / (hi - lo)) * 100;
  const edges = [Math.exp(lo), ...RZ, Math.exp(hi)];
  const bands = edges.slice(0, -1).map((a, i) => `<i class="z${i}" style="left:${X(a)}%;width:${X(edges[i + 1]) - X(a)}%"></i>`).join("");
  // 刻度：依重要性挑，太擠的丟掉（0＝合理價一定留）
  const gap = MOBILE.matches ? 13 : 6, kept = [];
  for (const p of [0, -0.3, 0.3, -0.5, 1, -0.1, 0.1, 2, -0.75, 0.5, 3, 5, 10, 20]) {
    const x = X(1 + p);
    if (x > 2 && x < 98 && kept.every((k) => Math.abs(k[1] - x) >= gap)) kept.push([p, x]);
  }
  const ticks = kept.map(([p, x]) => `<span class="${p ? "" : "zero"}" style="left:${x}%">${p ? pct(p, 0) : "合理價"}</span>`).join("");
  const intro = firstPaint && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (xs.length > SWARM) { swarm(el, xs, X, keep, bands, ticks, intro); firstPaint = false; return; }
  const from = intro ? X(1) : null;
  const pins = xs.map((s) => pin(s, X(s.price / s.fair), from, keep)).join("");
  const dots = xs.map((s) => `<i style="left:${from ?? X(s.price / s.fair)}%" data-x="${X(s.price / s.fair)}"></i>`).join("");
  if (intro) el.classList.add("intro");  // 先加再放內容，標籤一開始就是隱藏的
  el.innerHTML = `<div class="rl-pins">${pins}</div><div class="rl-bar" aria-hidden="true">${bands}</div>` +
    `<div class="rl-dots" aria-hidden="true">${dots}</div><div class="rl-ticks" aria-hidden="true">${ticks}</div>`;
  lanes(el);
  firstPaint = false;
  if (intro) {  // 只有第一次載入：指針從「合理價」滑到實際位置，由左到右錯開；標籤等指針到位才淡入，避免移動中疊在一起
    setTimeout(() => el.classList.remove("intro"), 900 + xs.length * 60);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      [...el.querySelectorAll(".pin")].sort((a, b) => a.dataset.x - b.dataset.x)
        .forEach((a, k) => { a.style.transitionDelay = `${k * 60}ms`; a.style.left = a.dataset.x + "%"; });
      el.querySelectorAll(".rl-dots i").forEach((d) => (d.style.left = d.dataset.x + "%"));
    }));
  }
}

const zcls = (s) => (s.level < 0 ? "pos" : s.level > 0 ? "neg" : "mid");
function pin(s, x, from, keep) {
  return `<a class="pin${keep.has(s.ticker) ? "" : " dim"}" href="stock.html#/${encodeURIComponent(s.ticker)}" data-x="${x}"
        style="left:${from ?? x}%" title="${esc(s.name)}：股價 $${fmt(s.price)}，合理價 $${fmt(s.fair)}">
      <span class="lb">${LOGO(s)}<b>${esc(s.ticker)}</b><span class="${zcls(s)}">${pct(s.prem, 0)}</span></span><span class="stem"></span></a>`;
}

/** 點陣分布（>SWARM 檔）：每檔一個點、同位置往上堆；只有最便宜／最貴各 3 檔掛標籤（從畫面上剩下的股票裡挑），
    其他點滑過／點一下看提示框，再點一下進個股頁。太高時縮小點徑。 */
function swarm(el, xs, X, keep, bands, ticks, intro) {
  const W = el.clientWidth, mob = MOBILE.matches, maxH = mob ? 84 : 112;
  const ps = xs.map((s) => ({ s, x: X(s.price / s.fair) })).sort((a, b) => a.x - b.x);
  let d = mob ? 9 : 11, sp, H;
  for (;;) {  // 由左到右放點：跟同一層已放的點水平距離不夠就往上一層
    sp = d + 2; const lv = [];
    for (const p of ps) {
      p.px = Math.min(Math.max((p.x / 100) * W, d / 2), W - d / 2);
      let k = 0;
      while (lv[k] != null && p.px - lv[k] < sp) k++;
      lv[k] = p.px; p.k = k;
    }
    H = lv.length * sp;
    if (H <= maxH || d <= 5) break;
    d--;
  }
  if (H > maxH) for (const p of ps) p.k = Math.min(p.k, Math.floor(maxH / sp) - 1);  // 極端擠：最上層重疊
  H = Math.min(H, maxH);
  const pool = ps.filter((p) => keep.has(p.s.ticker)), use = pool.length ? pool : ps;
  const tag = new Set([...use.slice(0, 3), ...use.slice(-3)].map((p) => p.s.ticker));
  const dots = ps.map((p) => {
    const s = p.s, top = H - p.k * sp - d;
    return (tag.has(s.ticker) ? `<b class="sw-line" style="left:${p.px}px;height:${top + d / 2}px"></b>` : "") +
      `<a class="sw ${zcls(s)}${keep.has(s.ticker) ? "" : " dim"}${tag.has(s.ticker) ? " tag" : ""}" href="stock.html#/${encodeURIComponent(s.ticker)}"
        data-t="${esc(s.ticker)}" style="left:${p.px}px;top:${top}px;width:${d}px;height:${d}px"
        aria-label="${esc(s.ticker)} ${esc(s.name)}：相對合理價 ${pct(s.prem, 0)}"></a>`;
  }).join("");
  const pins = ps.filter((p) => tag.has(p.s.ticker)).map((p) => pin(p.s, (p.px / W) * 100, null, keep)).join("");
  el.classList.remove("intro");
  el.innerHTML = `<div class="rl-pins">${pins}</div><div class="rl-swarm${intro ? " in" : ""}" style="height:${H + 4}px">${dots}</div>` +
    `<div class="rl-bar" aria-hidden="true">${bands}</div><div class="rl-ticks" aria-hidden="true">${ticks}</div><div class="sw-tip" role="tooltip" hidden></div>`;
  lanes(el);
  const tip = el.querySelector(".sw-tip"), by = Object.fromEntries(xs.map((s) => [s.ticker, s]));
  let cur = null, touch = false;
  const show = (a) => {
    const s = by[a.dataset.t]; cur = a;
    tip.innerHTML = `${LOGO(s)}<div><b>${esc(s.ticker)}</b> <span class="${zcls(s)}">${pct(s.prem, 0)}</span><br>` +
      `<span class="muted">${esc(s.name)}｜$${fmt(s.price)}／合理 $${fmt(s.fair)}</span></div>`;
    tip.hidden = false;
    const box = el.getBoundingClientRect(), r = a.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(r.left - box.left + r.width / 2 - w / 2, 0), W - w) + "px";
    tip.style.top = r.top - box.top - tip.offsetHeight - 8 + "px";
  };
  const hide = () => { tip.hidden = true; cur = null; };
  const sw = el.querySelector(".rl-swarm");
  sw.onpointerdown = (e) => { touch = e.pointerType !== "mouse"; };
  sw.onpointerover = (e) => { const a = e.target.closest(".sw"); if (a && !touch) show(a); };
  sw.onpointerleave = () => { if (!touch) hide(); };
  sw.onfocusin = (e) => { const a = e.target.closest(".sw"); if (a) show(a); };
  sw.onfocusout = hide;
  sw.onclick = (e) => {  // 觸控：第一下顯示提示，同一點再點一下才進個股頁
    const a = e.target.closest(".sw");
    if (a && touch && cur !== a) { e.preventDefault(); show(a); }
  };
}

/** 標籤分層：依最終位置由左到右排，跟前一層重疊就往上一層；靠邊的標籤往內推，不超出畫面。 */
function lanes(el) {
  const W = el.clientWidth, LH = 34, GAP = 8, ends = [];
  const pins = [...el.querySelectorAll(".pin")].sort((a, b) => a.dataset.x - b.dataset.x);
  for (const a of pins) {
    const lb = a.querySelector(".lb"), w = lb.offsetWidth, c = (a.dataset.x / 100) * W;
    const left = Math.min(Math.max(c - w / 2, 0), W - w);
    lb.style.transform = `translateX(${(left - (c - w / 2)).toFixed(1)}px)`;
    let k = ends.findIndex((e) => e + GAP <= left);
    if (k < 0) k = ends.push(0) - 1;
    ends[k] = left + w;
    a.querySelector(".stem").style.height = 10 + k * LH + "px";
  }
  const lh = pins[0]?.querySelector(".lb").offsetHeight || 28;
  el.querySelector(".rl-pins").style.height = 10 + (ends.length - 1) * LH + lh + "px";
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
    `<button data-b="${k}" class="b-${k} ${st.bucket === k ? "on" : ""}" aria-pressed="${st.bucket === k}"><b>${base.filter((s) => f(s.level)).length}</b>檔${n}</button>`).join("") +
    `<span class="hint">${st.bucket ? "再點一次取消篩選" : "點按鈕只看該區的股票"}</span>`;
  const shown = base.filter((s) => !st.bucket || BUCKET[st.bucket][1](s.level)).sort(SORT[st.sort]);
  hero(base, shown);

  // 清單：一整片照排序（分組用上方標籤切換，每張卡也標了所屬分組；分段會讓少量股票留下大片空白）
  let html = "";
  if (!mk.length) html = `<div class="ov-empty"><b>${esc(S.markets[st.market])}尚未追蹤任何股票。</b><br>要加入時在 config/watchlist.json 的 stocks 加上代號並設定 market: "${esc(st.market)}"。</div>`;
  else if (!shown.length) html = `<div class="ov-empty"><b>沒有符合條件的股票。</b><br>試著取消上方的篩選或清空搜尋。</div>`;
  else {
    const [box, tpl] = MOBILE.matches ? ["sr-list", row] : ["sc-grid", card];
    html = `<h2>${esc(st.group || "全部")} <span class="n">${shown.length} 檔，${esc($("sort").selectedOptions[0].text)}</span></h2><div class="${box}">${shown.map(tpl).join("")}</div>`;
  }
  $("list").innerHTML = html;
  // 詳情頁 ◀ ▶ 的順序＝畫面上的順序
  const order = [...document.querySelectorAll("#list .sc, #list .sr")].map((a) => decodeURIComponent(a.getAttribute("href").split("#/")[1]));
  sessionStorage.setItem("sv.order", JSON.stringify(order));
  // 手機「排序・篩選」按鈕：顯示目前排序與啟用中的篩選數
  const nOn = [st.div, st.notrap, !!needle].filter(Boolean).length;
  $("optbtn").innerHTML = `排序與篩選<span class="muted">${$("sort").selectedOptions[0].text}${nOn ? `｜${nOn} 項篩選` : ""}</span>`;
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
  const r = await (window.SV_PRE?.summary || fetch("data/summary.json" + (window.SV_Q || ""), window.SV_OPT || { cache: "no-cache" }).catch(() => null));
  if (!r?.ok) { $("status").textContent = "還沒有合理價資料：請先跑 node scripts/build_summary.mjs"; return; }
  S = await r.json();
  if (!S.markets[st.market]) st.market = "US";
  const latest = S.stocks.map((s) => s.date).sort().at(-1);
  // 分享給別人看：明確標出是哪天的收盤、不是即時報價、多久更新（舊資料沒有 priceDate 時退回「當週」）
  $("status").innerHTML = `${S.stocks.length} 檔｜<span class="alert">${S.priceDate ? `美股 ${mdw(S.priceDate)}收盤，非即時` : `股價為 ${esc(latest || "—")} 當週`}</span>｜整理於 ${esc(S.built)}`;
  $("asof").textContent = `${S.priceDate ? `股價是美股 ${mdw(S.priceDate)}的收盤價` : `股價是 ${latest || "—"} 當週最新收盤價`}，不是即時報價；每個交易日隔天早上 8 點前（台灣時間）更新。`;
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
  let rz = 0;
  addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => RL && drawRuler()); });
  layout();
  render();
}
init();

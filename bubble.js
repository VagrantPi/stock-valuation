// 泡沫時光旅人的外殼：存檔、音效、彈窗、設定、開場同意。規則在 bubble-deal.js，牌桌在 bubble-deal-ui.js，文字在 bubble-text.js。
import { createDeal } from "./bubble-deal-ui.js?v=202701021437";
import { scene } from "./bubble-art.js?v=202701021437";
import { clean, decode, link } from "./bubble-share.js?v=202701021437";
import { TEXT as C, SOURCES, CHECKED } from "./bubble-text.js?v=202701021437";

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);

// ───────── 存檔（沿用試玩版的鍵，只留用得到的欄位）─────────
const KEY = "sv.bubble", SET = { sfx: true, buzz: true, still: null, big: false };
let D = { v: 1, ok: false, set: { ...SET }, deal: { n: 0, win: 0, best: 0, tut: 0, name: "", seen: [], styles: [], lv: [0, 0, 0, 0, 0, 0] } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.v === 1) D = { v: 1, ok: !!o.ok, set: Object.fromEntries(Object.keys(SET).map((k) => [k, o.set?.[k] ?? SET[k]])), deal: { ...D.deal, ...o.deal } }; } catch {}
D.deal.name = clean(D.deal.name); if (!Array.isArray(D.deal.seen)) D.deal.seen = []; D.deal.lv = [0, 1, 2, 3, 4, 5].map((i) => Math.max(0, Math.min(3, Math.floor(+D.deal.lv?.[i]) || 0))); D.deal.styles = Array.isArray(D.deal.styles) ? [...new Set(D.deal.styles)].filter((i) => Number.isInteger(i) && i >= 0 && i < 7) : [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
const sysStill = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => D.set.still ?? sysStill.matches;
const applySet = () => { document.body.classList.toggle("bigtext", D.set.big); document.body.classList.toggle("still", still()); };

// ───────── 音效（合成）─────────
let AC;
const SFX = { tap: [[420, 0, .04, .12]], gain: [[523, 0, .1, .14], [784, .06, .16, .14]], haz: [[311, 0, .16, .22], [294, .12, .22, .2]], out: [[220, 0, .06, .3], [440, .06, .12, .18]], crash: [[82, 0, .4, .7], [61, .06, .5, .6]], stamp: [[90, 0, .18, .6], [523, .14, .25, .18], [659, .24, .3, .18]] };
function sfx(n) {
  if (!D.set.sfx) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); const t0 = AC.currentTime;
    for (const [f, at, d, v, type = "triangle"] of SFX[n]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v * .6, t0 + at); g.gain.exponentialRampToValueAtTime(.001, t0 + at + d); o.connect(g).connect(AC.destination); o.start(t0 + at); o.stop(t0 + at + d); }
  } catch {}
}
const buzz = (p) => { if (D.set.buzz) navigator.vibrate?.(p); };

// ───────── 彈窗 ─────────
let sheetEsc = null, back = null;
function sheet(html, onEsc = closeSheet) {
  if ($("scrim").hidden) back = document.activeElement;
  $("sheet").innerHTML = html; $("scrim").hidden = false; $("bb").inert = true; sheetEsc = onEsc; $("sheet").scrollTop = 0;
  const h = $("sheet").querySelector("h2"); if (h) { h.id = "sh-t"; $("sheet").setAttribute("aria-labelledby", "sh-t"); }
  $("sheet").querySelectorAll("[data-x]").forEach((b) => (b.onclick = closeSheet)); $("sheet").focus({ preventScroll: true });
}
function closeSheet() { $("scrim").hidden = true; $("bb").inert = false; sheetEsc = null; if (back?.isConnected) back.focus({ preventScroll: true }); }
const isOpen = () => !$("scrim").hidden;
/** 問一句話；btns：[[文字, 回傳值, 樣式]]。escV：按 Esc 時的回傳值（沒給就不能用 Esc 關）。 */
const ask = (html, btns, escV) => new Promise((res) => {
  const end = (v) => { closeSheet(); res(v); };
  sheet(html + `<div class="btns">${btns.map((b, i) => `<button type="button" class="btn ${b[2] ?? (i ? "" : "pri")}" data-i="${i}">${b[0]}</button>`).join("")}</div>`, escV === undefined ? null : () => end(escV));
  $("sheet").querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => end(btns[+b.dataset.i][1])));
});
const about = () => ask(`<h2>${C.CM03}</h2>${[C.CM04, C.AB05, C.AB06, C.AB07, C.AB08, C.CM09, C.CM10].map((t) => `<p>${t}</p>`).join("")}<p><a href="privacy.html" target="_blank" rel="noopener">${C.CM16}</a></p>`, [[C.CM11, 0]], 0);
document.addEventListener("click", (e) => { if (e.target.closest("[data-about]")) about(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) sheetEsc?.(); });
const DISC = `<p class="disc"><span>${C.CM01.replace(" ⓘ", "")}</span><button type="button" data-about aria-label="${C.CM02}">ⓘ</button></p>`;
const list = (a) => `<ul class="src">${a.map((s) => `<li><a href="${s.u}" target="_blank" rel="noopener noreferrer">${s.t}</a></li>`).join("")}</ul>`;
const sources = () => ask(`<h2>${C["ND-src"]}</h2><p>${C["ND-srcp"]}</p><p>${C["ND-real"]}</p>${["ND-e0", "ND-e3", "ND-e4", "ND-e1", "ND-e5"].map((e, i) => `<h3>${C[e]}</h3>${list(SOURCES[i])}`).join("")}<p class="sm">${C.SRCD.replace("{d}", CHECKED)}</p>`, [[C.CM11, 0]], 0);
function settings() {
  const S = D.set, chk = (k, id, small = "", off = false) => `<label class="set"><span>${C[id]}${small ? `<small>${small}</small>` : ""}</span><input type="checkbox" data-k="${k}" ${S[k] ? "checked" : ""} ${off ? "disabled" : ""}></label>`;
  return new Promise((res) => {
    const end = () => { closeSheet(); res(); };
    sheet(`<h2>${C.CM14}</h2>${chk("sfx", "ST14", C.ST27)}${chk("buzz", "ST16", navigator.vibrate ? "" : C.ST17, !navigator.vibrate)}<label class="set"><span>${C.ST18}</span><select data-k="still">${[["null", "ST19"], ["true", "ST06"], ["false", "ST07"]].map(([v, t]) => `<option value="${v}" ${String(S.still) === v ? "selected" : ""}>${C[t]}</option>`).join("")}</select></label>${chk("big", "ST20")}
      <div class="btns"><button type="button" class="btn pri" id="st-x">${C.CM11}</button><button type="button" class="lk" id="st-ab">${C.CM15}</button></div>`, end);
    $("sheet").querySelectorAll("[data-k]").forEach((i) => (i.onchange = () => { S[i.dataset.k] = i.type === "checkbox" ? i.checked : JSON.parse(i.value); save(); applySet(); }));
    $("st-x").onclick = end; $("st-ab").onclick = async () => { await about(); await settings(); res(); };
  });
}

// ───────── 挑戰朋友 ─────────
/** 貼文只寫每一波的結果，不寫第幾張崩盤，朋友才有得玩。連結另外帶，Threads 會接成附件。 */
function share({ G, title, rows, vs, era }) {
  const fill = (id, v) => C[id].replace(/\{(\w+)\}/g, (_, k) => v[k]), base = location.origin + location.pathname, url = () => link(base, G, D.deal.name);
  const text = [fill("ND-x0", { t: title }), ...(era ? [era] : []), ...rows.map(([y, x]) => fill(x === null ? "ND-x2" : "ND-x1", { y, x })), ...(vs ? [fill("ND-x4", { a: vs[0], b: vs[1] })] : []), C["ND-x3"]].join("\n"), all = () => `${text}\n${url()}`;
  sheet(`<h2>${C["ND-sh"]}</h2><p>${C["ND-sh1"]}</p><label class="sh-n"><span>${C["ND-sh2"]}</span><input id="sh-n" autocomplete="off" enterkeyhint="done" value="${D.deal.name}"></label><label class="sh-n"><span>${C["ND-sh3"]}</span><textarea id="sh-x" readonly rows="${rows.length + (vs ? 5 : 4) + (era ? 1 : 0)}"></textarea></label>
    <div class="btns"><a class="btn pri" id="sh-go" target="_blank" rel="noopener">${C["ND-sh4"]}</a><button type="button" class="btn" id="sh-c">${C["ND-sh5"]}</button>${navigator.share ? `<button type="button" class="btn" id="sh-o">${C["ND-sh8"]}</button>` : ""}<button type="button" class="lk" data-x>${C.CM11}</button></div><p class="sm" id="sh-m" role="status"></p>`);
  const put = () => { $("sh-x").value = all(); $("sh-go").href = `https://www.threads.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`; }; put();
  $("sh-n").oninput = (e) => { D.deal.name = clean(e.target.value); save(); put(); }; $("sh-n").onchange = (e) => (e.target.value = D.deal.name);
  $("sh-c").onclick = async () => { try { await navigator.clipboard.writeText(all()); $("sh-m").textContent = C["ND-sh6"]; } catch { $("sh-x").select(); $("sh-m").textContent = C["ND-sh7"]; } };
  if ($("sh-o")) $("sh-o").onclick = () => navigator.share({ text, url: url() }).catch(() => {});
}

/** 稱號收集：拿過的亮起來，還沒拿到的只有名字。 */
const album = (a) => ask(`<h2>${C["ND-got2"]}</h2><ul class="alb">${a.map(([t, on]) => `<li class="${on ? "on" : ""}">${on ? "✓ " : ""}${t}</li>`).join("")}</ul><p>${C["ND-got3"]}</p>`, [[C.CM11, 0]], 0);

// ───────── 教學的亮框 ─────────
let lit = null;
/** 壓暗畫面，只留 holes 亮著；rings 那幾塊再加跳動的青色框。 */
function light(rings, holes) {
  lit = [rings, holes]; const b = $("bb").getBoundingClientRect(), m = $("mask");
  const box = (e) => { const r = e.getBoundingClientRect(), x = Math.max(3, r.left - b.left - 4), y = Math.max(3, r.top - b.top - 4), x2 = Math.min(b.width - 3, r.right - b.left + 4), y2 = Math.min(b.height - 3, r.bottom - b.top + 4); return r.width ? `M${x} ${y}H${x2}V${y2}H${x}z` : ""; };
  m.children[0].setAttribute("d", `M0 0H${b.width}V${b.height}H0z` + [...new Set([...rings, ...holes])].map(box).join("")); m.children[1].setAttribute("d", rings.map(box).join("")); m.removeAttribute("hidden");
}
const hush = () => { lit = null; $("mask").setAttribute("hidden", ""); };
addEventListener("resize", () => { if (lit) light(...lit); });

// ───────── 開始 ─────────
const show = (s) => { document.body.dataset.scr = s; hush(); $("load").hidden = true; };
const deal = createDeal({ $, show, sfx, buzz, isOpen, still, light, hush, settings, sources, share, album, disc: DISC, saved: () => D.deal, speed: Math.min(8, +Q.get("speed") || 1),
  onTaught: () => { D.deal.tut = 1; save(); }, next: (k) => (Q.get("seed") ? `${Q.get("seed").replace(/[^a-z0-9]/g, "").slice(0, 8)}${k}` : Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("")),
  // 玩過的牌再玩一次不算紀錄，也記下來提醒「你玩過」
  onEnd: ({ win, x, seed, again, style, lv, stars }) => { const d = D.deal; if (lv != null && !again) d.lv[lv] = Math.max(d.lv[lv], stars); d.fresh = !again && !d.styles.includes(style); if (d.fresh) d.styles.push(style); if (!again) { d.n++; d.win += +win; d.best = Math.max(d.best, x); } d.seen = [seed, ...d.seen.filter((s) => s !== seed)].slice(0, 30); save(); } });
applySet(); sysStill.addEventListener("change", applySet);
if (!D.ok) {
  show("home"); $("s-home").innerHTML = `<h1 class="logo">${C.HM01}</h1>${scene("home")}`;
  while (!(await ask(`<h2>${C.FI01}</h2><p>${C.FI02}</p><p>${C.FI03}</p>`, [[C.FI05, 1], [C.FI04, 0, ""]]))) await about();
  D.ok = true; save();
}
const chal = decode(Q.get("f"), Q.get("n"));
// 有戰帖先打戰帖；還沒過第一關的人直接開第一關；其他人先看關卡
if (chal) deal.play({ chal: { ...chal, again: D.deal.seen.includes(chal.seed) } }); else if (!D.deal.lv[0]) deal.play({ lv: 0 }); else deal.menu();

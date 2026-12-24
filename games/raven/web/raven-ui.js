// 「渡鴉的預言」的畫圖與格式：金額文字、路上的意外、行情小圖、重播圖。只回傳字串，不管流程。毯子本身在 raven-weave.js。
import { YARN } from "./raven-weave.js";
import { pathAt } from "./raven-rules.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ── 數字（07 §5.2） ── */
/** 金額：≥ 1 萬「10.3 萬」、1 千到 1 萬「8 千」、更小「0.07 萬」、0「0」。 */
export function money(n) {
  const a = Math.abs(n), sign = n < 0 ? "−" : "";
  if (a < 50) return "0";
  if (a >= 9950) return sign + (a / 10000).toFixed(1).replace(/\.0$/, "") + " 萬";
  if (a >= 950) return sign + Math.round(a / 1000) + " 千";
  return sign + (a / 10000).toFixed(2) + " 萬";
}
/** 狀態列用：固定小數一位，數字跳動時不晃。 */
export const wan = (n) => (Math.abs(n) < 50 ? "0" : (n < 0 ? "−" : "") + (Math.abs(n) / 10000).toFixed(1) + " 萬");
export const mon = (x) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(1);
export const pct = (r) => Math.round(Math.abs(r) * 100);
export const trend = (r) => (Math.abs(r) < 0.005 ? "持平" : (r > 0 ? "▲" : "▼") + pct(r) + "%");

/* ── 路上的意外 ── */
const NIGHT = "#111827", WOOL = "#EFE4CC", MUTE = "#B9B4A6", GOLD = "#DDB548", BLUE = "#6C9CC4";
// 意外圖示也是織目點陣：#＝深色，其他字母＝YARN 的毛線色
export const ICON = {
  漁船補破洞: ["......#......", ".....w#......", "....ww#ww....", "...www#www...", "......#......", "#############", ".####rr#####.", "..###rr####..", "...#######..."],
  斧頭崩口: ["..bbb........", ".bbbbbo......", "bbbbbboo.....", ".bb.bbo......", "..b...oo.....", ".......oo....", "........oo...", ".........oo..", "..........oo."],
  風寒: ["....bbb......", "...b...b.....", ".......b.....", "bbbbbbb......", ".............", "bbbbbbbbbb...", "..........b..", ".......b..b..", "........bb..."],
  鄰村婚宴送禮: ["...rr.rr.....", "..r..r..r....", "...rrrrr.....", ".####r####...", ".yyyyryyyy...", ".yyyyryyyy...", ".rrrrrrrrr...", ".yyyyryyyy...", ".yyyyryyyy..."],
  漁獲歉收: ["..........r..", "...####..r.#.", ".#######r.##.", "##b####r####.", ".#####r##.##.", "...##r##...#.", "....r........", "...r.........", "............."],
};
const pixels = (name) => (ICON[name] || []).map((row, j) => [...row].map((c, i) => (c === "." ? "" : `<path d="M${i - 6.5} ${j - 4.5}h1.04v1.04h-1.04z" fill="${c === "#" ? NIGHT : c === "w" ? "#fff" : YARN[c]}"/>`)).join("")).join("");
/** 沿路走的意外：一塊織片＋金額標籤。 */
export const token = (name, label) => `<path d="M-19 -17H19V17H-19Z" fill="${WOOL}" stroke="${NIGHT}" stroke-width="3"/><path d="M-19 -15H19M-19 15H19" stroke="${YARN.r}" stroke-width="3" stroke-dasharray="4 3"/><g transform="scale(2.3)">${pixels(name)}</g>
  <g transform="translate(0 27)"><path d="M-25 -9H25V9H-25Z" fill="${NIGHT}"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="700" fill="${WOOL}">${esc(label)}</text></g>`;
export const icon = (name) => `<svg class="ic" viewBox="-8 -6 16 12" width="32" height="24" aria-hidden="true">${pixels(name)}</svg>`;
/** 從毯子垂到洛基按鈕的脫線：x 範圍 [a,b]，從 y0 到 y1。 */
export function threads(a, b, y0, y1) {
  const w = b - a, col = ["r", "w", "r", "y", "w", "r", "b"];
  return Array.from({ length: 11 }, (_, i) => { const k = ((i * 37) % 97) / 97, x = i % 3 ? b - w * 0.24 * k : a + w * 0.2 * k, e = x + (k - 0.5) * 14, y = y0 + ((i * 53) % 60); return `<path d="M${x} ${y}C${x + 16 * (k - 0.4)} ${y + 50} ${e - 18 * (k - 0.5)} ${y1 - 50} ${e} ${y1 - 1}" fill="none" stroke="${YARN[col[i % 7]]}" stroke-width="${1.6 + k}" stroke-linecap="round"/>`; }).join("");
}

/* ── 行情小圖 ── */
/** 今年到 t 為止的走勢（235×56）。 */
export function spark(path, t, soldAt) {
  const w = 230, h = 56, lo = Math.min(-0.12, ...path), hi = Math.max(0.12, ...path), y = (v) => 5 + ((hi - v) / (hi - lo)) * (h - 10), pts = [];
  for (let i = 0; i <= 60 && i / 60 <= t; i++) pts.push(`${((i / 60) * w).toFixed(1)},${y(path[i]).toFixed(1)}`);
  const now = pathAt(path, t); pts.push(`${(t * w).toFixed(1)},${y(now).toFixed(1)}`);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${y(0)}H${w}" stroke="#46536b" stroke-width="1" stroke-dasharray="3 4"/><polyline points="${pts.join(" ")}" fill="none" stroke="${WOOL}" stroke-width="2" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>
  ${soldAt == null ? "" : `<path d="M${soldAt * w} ${y(pathAt(path, soldAt)) - 3}l-5 -8h10z" fill="${WOOL}"/>`}<circle cx="${t * w}" cy="${y(now)}" r="3.2" fill="${GOLD}"/></svg>`;
}

/* ── 重播圖（R1、R2、R2b） ── */
/**
 * d：{ kind, year（賣出那年）, at（賣出落在那一年的幾成，0～1）, got（賣得的錢）, pts:[[年, 同一批牛羊的價值]…], endLabel, diff }。
 * 年 n 的點代表第 n 年年底。
 */
export function replayChart(d, L) {
  const w = 340, h = 200, l = 26, r = 62, t = 30, b = 28, x0 = d.pts[0][0], x1 = d.pts.at(-1)[0];
  const vals = [...d.pts.map((p) => p[1]), d.got], lo = Math.min(...vals) * 0.72, hi = Math.max(...vals) * 1.05;
  const X = (v) => l + ((v - x0) / (x1 - x0 || 1)) * (w - l - r), Y = (v) => t + ((hi - v) / (hi - lo)) * (h - t - b);
  const sx = X(d.year - 1 + d.at), sy = Y(d.got), after = d.pts.filter((p) => p[0] >= d.year && X(p[0]) > sx + 1), before = d.pts.filter((p) => p[0] < d.year);
  const line = (ps) => ps.map(([a, v]) => `${X(a).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  const end = d.pts.at(-1), ex = X(end[0]), ey = Y(end[1]), s0 = `${sx.toFixed(1)},${sy.toFixed(1)}`, held = d.kind === "R2";
  const labelY = Math.abs(ey - sy) < 30 ? (ey <= sy ? ey - 12 : ey + 14) : ey;
  return `<svg class="rp" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(d.alt)}">
  ${d.pts.map(([a]) => `<path d="M${X(a)} ${t - 6}V${h - b}" stroke="#35425a" stroke-width="1"/><text x="${X(a)}" y="${h - 9}" text-anchor="middle" font-size="11" fill="${MUTE}">${esc(L.yearN(a))}</text>`).join("")}
  ${held ? `<polygon points="${s0} ${line(after)} ${ex},${sy}" fill="#33507A"/><path d="M${sx} ${sy}H${ex}" stroke="${WOOL}" stroke-width="2.4"/>` : ""}
  <polyline points="${line(before)} ${s0}" fill="none" stroke="${WOOL}" stroke-width="2.4" stroke-linejoin="miter"/>
  <polyline class="after" points="${s0} ${line(after)}" fill="none" stroke="${held ? BLUE : WOOL}" stroke-width="2.4" stroke-linejoin="miter" ${held ? 'stroke-dasharray="5 5"' : ""}/>
  <path d="M${sx} ${sy - 4}l-6 -9h12z" fill="${WOOL}"/><text x="${Math.min(sx + (end[1] > d.got ? -8 : 8), w - 128)}" y="${end[1] > d.got ? sy + 20 : sy - 10}" font-size="12" font-weight="700" fill="${WOOL}">${esc(L.sold)} ${esc(money(d.got))}</text>
  <circle cx="${ex}" cy="${ey}" r="4" fill="${held ? BLUE : WOOL}"/><text x="${ex + 8}" y="${labelY + 4}" font-size="12" font-weight="700" fill="${WOOL}">${esc(money(end[1]))}</text></svg>`;
}

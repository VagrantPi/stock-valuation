// 「渡鴉的預言」的畫圖與格式：金額文字、峽灣地圖（SVG 佔位圖）、行情小圖、重播圖。只回傳字串或改傳進來的元素，不管流程。
// 美術是佔位圖：木雕線條＋織毯色塊。不畫牛角盔、符文字母、盾牌、錢幣；洛基只畫影子（SPEC §6）。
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

/* ── 地圖 ── */
export const W = 360;
export const ROUTES = [
  { name: "峽灣海面", x: 47, tint: "#2D5A86" }, { name: "森林", x: 136, tint: "#3D5C48" },
  { name: "雪原", x: 225, tint: "#C9DCE6" }, { name: "山路", x: 313, tint: "#5E5144" },
];
const INK = "#2B2520", WOOL = "#F3ECDD", BIRCH = "#FBF8F1";
export const homeY = (H) => H - 58;
const roadD = (x, H) => {
  const y0 = 122, y1 = homeY(H) - 22, end = 180 + (x - 180) * 0.2;
  return `M${x} ${y0} C${x} ${y0 + (y1 - y0) * 0.62} ${end + (x - 180) * 0.35} ${y1 - (y1 - y0) * 0.3} ${end} ${y1}`;
};

/** 路線紋理：波浪、樹、雪花、鋸齒石（不只靠顏色辨識）。 */
function texture(i, x, y, k) {
  if (i === 0) return `<path d="M${x - 9} ${y}q4.5 -5 9 0t9 0" fill="none" stroke="#2D5A86" stroke-width="1.6" opacity=".75"/>`;
  if (i === 1) return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -13L7 -2H3L9 7H-9L-3 -2H-7Z" fill="#3D5C48" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="M0 7v4" stroke="${INK}" stroke-width="2"/></g>`;
  if (i === 2) return `<g transform="translate(${x} ${y}) scale(${k})" stroke="#6E8FA3" stroke-width="1.4" stroke-linecap="round"><path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-10 7L-3 -8L1 -1L4 -5L10 7Z" fill="#8C7C6B" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="M-5.6 -2.5L-3 -8L-.6 -3.8L-3 -1.6Z" fill="${BIRCH}"/></g>`;
}

/** 整張地圖的底圖。H＝高度（寬固定 360）；wolf＝0～1，狼離太陽多近。 */
export function mapSvg(H, { wolf = 0, sheep = 0, sacks = 0 } = {}) {
  const hy = homeY(H), mid = 122;
  const bands = ROUTES.map((r, i) => {
    const x0 = i * 90, spots = [];
    for (let y = mid + 6, n = 0; y < hy - 44; y += 25, n++) {
      const squeeze = 1 - 0.45 * ((y - mid) / (hy - mid)), dx = n % 2 ? 27 : -27;
      spots.push(texture(i, 180 + (r.x + dx - 180) * squeeze + (n % 3) * 2, y, 0.95));
    }
    return `<path d="M${x0} 96H${x0 + 90}V${hy + 10}H${x0}Z" fill="${r.tint}" opacity="${i === 2 ? 0.55 : 0.13}"/>${spots.join("")}`;
  }).join("");
  const roads = ROUTES.map((r, i) => `<path d="${roadD(r.x, H)}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round" opacity=".5"/><path d="${roadD(r.x, H)}" fill="none" stroke="#E9DDC4" stroke-width="14" stroke-linecap="round"/><path id="rv-rd${i}" d="${roadD(r.x, H)}" fill="none" stroke="#B9A78A" stroke-width="1.4" stroke-dasharray="2 9" stroke-linecap="round"/>`).join("");
  const weave = Array.from({ length: 19 }, (_, i) => `<path d="M${i * 20 - 10} ${H - 5}l10 -7l10 7l-10 7z" fill="${i % 2 ? "#A9743B" : "#2D5A86"}"/>`).join("");
  const wx = 70 + 105 * wolf;
  return `<rect width="${W}" height="${H}" fill="${WOOL}"/>
  <rect width="${W}" height="48" fill="#C3D3DA"/>
  <path d="M0 96V62L34 40L58 58L96 34L128 60L166 44L198 62L240 32L276 58L312 38L360 66V96Z" fill="#8FA3AB" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M34 40L45 48L38 51L31 47L24 47ZM96 34L108 44L100 47L93 43L84 42ZM240 32L252 42L243 46L236 41L227 41ZM312 38L323 46L314 49L302 46Z" fill="${BIRCH}"/>
  <g><circle cx="200" cy="20" r="10" fill="#D9B03C" stroke="${INK}" stroke-width="1.3"/><path d="M200 4v4M200 32v4M184 20h4M212 20h4M189 9l3 3M208 28l3 3M211 9l-3 3M189 31l3 -3" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/></g>
  <g transform="translate(${wx} 21)"><path d="M-17 5C-14 -3 -5 -5 3 -4L8 -9L9 -4L16 -1L10 2L6 3L8 10H5L1 4L-7 4L-9 10H-12L-11 3L-17 5L-24 1Z" fill="#4B4A52" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/><circle cx="9.5" cy="-1.6" r=".9" fill="${WOOL}"/></g>
  ${bands}${roads}
  <path d="M0 ${hy + 8}Q90 ${hy - 10} 180 ${hy - 6}T360 ${hy + 6}V${H}H0Z" fill="${BIRCH}" stroke="${INK}" stroke-width="1.3"/>
  ${weave}
  <g id="rv-house" transform="translate(180 ${hy})">${house()}</g>
  <g id="rv-sacks" transform="translate(94 ${hy + 24})">${sacksSvg(sacks)}</g>
  <g id="rv-sheep" transform="translate(238 ${hy + 22})">${sheepSvg(sheep)}</g>
  <g id="rv-tokens"></g>`;
}
const house = () => `<path d="M-38 30V4H38V30Z" fill="#A9743B" stroke="${INK}" stroke-width="1.8"/><path d="M-27 5V29M-16 5V29M16 5V29M27 5V29" stroke="${INK}" stroke-width="1" opacity=".55"/>
  <path d="M-49 7Q-24 -17 0 -23Q24 -17 49 7L43 10Q20 -9 0 -13Q-20 -9 -43 10Z" fill="#3D5C48" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="M-30 -5q6 -6 12 -8M10 -14q9 3 16 9" stroke="${BIRCH}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <path d="M-9 30V15Q0 6 9 15V30Z" fill="#5E3B22" stroke="${INK}" stroke-width="1.5"/><circle cx="5" cy="22" r="1.2" fill="#D9B03C"/>
  <g transform="translate(20 -20)"><path d="M-10 2C-6 -5 1 -7 6 -6L13 -4L7 -1C6 4 0 6 -4 5L-14 8Z" fill="${INK}"/><circle cx="6" cy="-3.6" r=".9" fill="${WOOL}"/><path d="M-2 5v4M2 5v4" stroke="${INK}" stroke-width="1.2"/></g>`;
/** 糧袋（預備金；不畫錢）。n＝0～6。 */
export const sacksSvg = (n) => `<path d="M-38 12H38" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>` + Array.from({ length: n }, (_, i) => {
  const row = i < 4 ? 0 : 1, x = row ? -9 + (i - 4) * 19 : -28 + i * 19, y = row ? -7 : 8;
  return `<path transform="translate(${x} ${y})" d="M-8 3Q-10 -8 -3 -10L-4 -13H4L3 -10Q10 -8 8 3Z" fill="#D8C29A" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`;
}).join("");
/** 羊（牛羊群）。n＝0～8。 */
export const sheepSvg = (n) => `<path d="M-14 14V2M96 14V2M-14 6H96M-14 11H96" stroke="#5E5144" stroke-width="1.8" stroke-linecap="round"/>` + Array.from({ length: n }, (_, i) => {
  const x = -2 + (i % 4) * 25 + (i > 3 ? 9 : 0), y = i > 3 ? -9 : 4;
  return `<g transform="translate(${x} ${y})"><path d="M-3 5v5M4 5v5" stroke="${INK}" stroke-width="1.5"/><path d="M-8 1a4 4 0 0 1 3 -6a5 5 0 0 1 9 0a4 4 0 0 1 3 7a4 4 0 0 1 -5 4a6 6 0 0 1 -7 0a4 4 0 0 1 -3 -5z" fill="${BIRCH}" stroke="${INK}" stroke-width="1.2"/><path d="M6 -4q6 0 5 5q-4 2 -6 -1z" fill="${INK}"/></g>`;
}).join("");

const ICON = {
  漁船補破洞: `<path d="M-9 0H9L6 6H-6Z" fill="#A9743B" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="M0 0V-9L6 -2" fill="none" stroke="${INK}" stroke-width="1.3"/><circle cx="-2" cy="3" r="1.8" fill="${INK}"/>`,
  斧頭崩口: `<path d="M-6 8L4 -7" stroke="#A9743B" stroke-width="3" stroke-linecap="round"/><path d="M0 -7L8 -9L9 0L6 -2L5 1L3 -2Z" fill="#8FA3AB" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`,
  風寒: `<path d="M-8 -3H3a3 3 0 1 0 -3 -3M-8 1H7a3 3 0 1 1 -3 3M-8 5H-1" fill="none" stroke="#2D5A86" stroke-width="1.8" stroke-linecap="round"/>`,
  鄰村婚宴送禮: `<path d="M-8 -1H8V8H-8Z" fill="#D8C29A" stroke="${INK}" stroke-width="1.3"/><path d="M0 -1V8M-9 -1H9" stroke="#6A4C78" stroke-width="2"/><path d="M0 -2q-6 -7 -6 -2t6 2q6 -7 6 -2t-6 2" fill="none" stroke="#6A4C78" stroke-width="1.6"/>`,
  漁獲歉收: `<path d="M-8 0Q0 -7 6 0Q0 7 -8 0ZM6 0L10 -4V4Z" fill="#C9DCE6" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="M-5 7L7 -7" stroke="${INK}" stroke-width="1.6"/>`,
};
/** 沿路走的意外：被霜霧托著的圖示＋金額標籤。 */
export const token = (name, label) => `<ellipse cy="10" rx="17" ry="6" fill="#C9DCE6" opacity=".9"/><circle r="15" fill="${BIRCH}" stroke="${INK}" stroke-width="1.5"/>${ICON[name] || ""}
  <g transform="translate(0 24)"><rect x="-23" y="-8" width="46" height="16" rx="4" fill="${INK}"/><text y="4" text-anchor="middle" font-size="12" font-weight="700" fill="${BIRCH}">${esc(label)}</text></g>`;
export const icon = (name) => `<svg viewBox="-12 -12 24 24" width="22" height="22" aria-hidden="true">${ICON[name] || ""}</svg>`;

/** 洛基：一縷影子。 */
export const lokiShade = `<svg class="wisp" viewBox="0 0 20 44" width="16" height="36" aria-hidden="true"><path d="M10 43C2 35 15 30 9 22C3 14 14 11 10 1C20 9 11 15 15 22C20 31 11 34 10 43Z" fill="#8A93A3"/></svg>`;

/* ── 行情小圖 ── */
/** 今年到 t 為止的走勢（235×56）。 */
export function spark(path, t, soldAt) {
  const w = 230, h = 56, lo = Math.min(-0.12, ...path), hi = Math.max(0.12, ...path), y = (v) => 5 + ((hi - v) / (hi - lo)) * (h - 10), pts = [];
  for (let i = 0; i <= 60 && i / 60 <= t; i++) pts.push(`${((i / 60) * w).toFixed(1)},${y(path[i]).toFixed(1)}`);
  const now = pathAt(path, t); pts.push(`${(t * w).toFixed(1)},${y(now).toFixed(1)}`);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${y(0)}H${w}" stroke="#B9A78A" stroke-width="1" stroke-dasharray="3 4"/><polyline points="${pts.join(" ")}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  ${soldAt == null ? "" : `<path d="M${soldAt * w} ${y(pathAt(path, soldAt)) - 3}l-5 -8h10z" fill="${INK}"/>`}<circle cx="${t * w}" cy="${y(now)}" r="3.2" fill="#3D5C48"/></svg>`;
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
  ${d.pts.map(([a]) => `<path d="M${X(a)} ${t - 6}V${h - b}" stroke="#DCCFB6" stroke-width="1"/><text x="${X(a)}" y="${h - 9}" text-anchor="middle" font-size="11" fill="#5E5144">${esc(L.yearN(a))}</text>`).join("")}
  ${held ? `<polygon points="${s0} ${line(after)} ${ex},${sy}" fill="#E3D6BD"/><path d="M${sx} ${sy}H${ex}" stroke="${INK}" stroke-width="2.4"/>` : ""}
  <polyline points="${line(before)} ${s0}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <polyline class="after" points="${s0} ${line(after)}" fill="none" stroke="${held ? "#2D5A86" : INK}" stroke-width="2.4" stroke-linejoin="round" ${held ? 'stroke-dasharray="5 5"' : ""}/>
  <path d="M${sx} ${sy - 4}l-6 -9h12z" fill="${INK}"/><text x="${Math.min(sx + (end[1] > d.got ? -8 : 8), w - 128)}" y="${end[1] > d.got ? sy + 20 : sy - 10}" font-size="12" font-weight="700" fill="${INK}">${esc(L.sold)} ${esc(money(d.got))}</text>
  <circle cx="${ex}" cy="${ey}" r="4" fill="${held ? "#2D5A86" : INK}"/><text x="${ex + 8}" y="${labelY + 4}" font-size="12" font-weight="700" fill="${INK}">${esc(money(end[1]))}</text></svg>`;
}

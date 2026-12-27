/** 卸貨版的規則（2026-12-27）：5 箱貨在船上，點一下卸一箱＝賣一份，卸下的不能再上船。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0.1 節。
 *  船高就是一箱的價錢。來推的人變少（連續兩小群）＝快沒有人接手了；中途也可能只是少一群又恢復。
 *  閃電＝黑天鵝：沒有預兆，船直接墜落，還在船上的貨變 0。 */
import { rngOf } from "./bubble-rules.js";
export const DT = .05, START = 100, BOXES = 5, GOAL = [600, 1000, 1500];  // GOAL 三顆星要落袋幾點（本錢 500）
export const RUN = 2.2, PUSH = .3;
export const C = { waves: [2, 6], n: [7, 10], gap: [.4, .7], rest: [1.5, 2.2], thin: [1, 2], slow: [.9, 1.3], lull: .25, end: [2.6, 3.4], up: [.04, .064], sag: [.045, .06], swan: .25, from: 13 };

/** swan：null＝照機率，true／false＝指定（第一趟一定沒有、第二趟一定有）。men 每人 {x 跑到船下的時間, w 第幾群, thin 是不是小群}。 */
export function flight(seed, swan = null) {
  const r = rngOf(seed, "box"), of = ([a, b]) => a + r() * (b - a), int = ([a, b]) => a + Math.floor(r() * (b - a + 1)), up = of(C.up), sag = of(C.sag), big = int(C.waves), men = [], kinds = [];
  for (let i = 0; i < big; i++) { kinds.push(0); if (i && i < big - 1 && r() < C.lull) kinds.push(1); } kinds.push(1, 1);
  let t = 1.4; kinds.forEach((thin, w) => { const n = int(thin ? C.thin : C.n); for (let i = 0; i < n; i++) { men.push({ x: +t.toFixed(3), w, thin }); if (i < n - 1) t += of(thin ? C.slow : C.gap); } if (w < kinds.length - 1) t += of(C.rest); });
  let end = t + of(C.end); const fade = men.find((m) => m.w === kinds.length - 2).x, hit = r(), at = r(), dark = swan ?? hit < C.swan;
  if (dark) end = Math.min(fade - RUN, C.from) + at * Math.max(0, fade - RUN - C.from);  // 閃電只在人還很多的時候打，這樣才真的沒有預兆
  const p = [START]; let l = 0;
  for (let k = 0; (k + 1) * DT <= end; k++) { const a = k * DT + 1e-6, on = men.filter((m) => a >= m.x && a < m.x + PUSH).length; l = Math.max(-.2, l + (on ? on * up / PUSH : -sag) * DT); p.push(START * Math.exp(l)); }
  return { seed, men, end, p, swan: dark, fade, top: Math.max(...p) };
}
export const coming = (F, t) => F.men.filter((m) => m.x > t && m.x - RUN <= t).length;
export const quiet = (F, t) => { const m = F.men.filter((q) => q.x <= t).at(-1); return m ? Math.max(0, t - m.x - PUSH) : 0; };
export const newGame = (F) => ({ F, k: 0, sold: [], over: false });
export const price = (G) => Math.round(G.F.p[G.k]);
export const left = (G) => BOXES - G.sold.length;
export function sell(G) { if (G.over || !left(G)) return false; G.sold.push({ k: G.k, x: price(G) }); return true; }
export function tick(G) { if (G.over) return; if (G.k + 1 < G.F.p.length) G.k++; else G.over = true; }
export const score = (G) => G.sold.reduce((s, b) => s + b.x, 0);
export const stars = (G) => GOAL.filter((g) => score(G) >= g).length;

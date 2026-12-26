/** 飛船版的規則（2026-12-27）：按住＝在船上，放開＝下船。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0 節。
 *  船高就是花價：每跑來一個人，船就被推高一點；沒有人來，船慢慢往下掉；太久沒有人來就墜落。
 *  一局的船高在開始前就排好，玩家只決定什麼時候在船上，所以同一個種子每次都一樣。 */
import { rngOf } from "./bubble-rules.js";
export const DT = .05, RUN = 2.2, START = 100;  // 一格幾秒；跑者從路口跑到船下要幾秒（＝玩家能提早看到多久）
export const STAR = [.3, .65, .85];  // 賺到「每一波從第一個人推到最後一個人」總和的幾成
const PUSH = .3;  // 一個人推幾秒

/** 排一局：at 每個人跑到船下的時間、end 墜落的時間、p 每一格的船高。 */
export function flight(seed) {
  const r = rngOf(seed, "ship"), at = [], wave = [], waves = 5 + Math.floor(r() * 3), sag = .055 + r() * .02; let t = 1.2;
  for (let w = 0; w < waves; w++) {
    const n = 6 + Math.floor(r() * 6); for (let i = 0; i < n; i++) { at.push(+t.toFixed(3)); if (!i) wave.push([at.at(-1), 0]); wave.at(-1)[1] = at.at(-1) + PUSH; t += .4 + r() * .4; }
    t += 2.2 + r() * 1.4;
  }
  const last = at.at(-1), end = last + 3.8 + r() * .8, p = [START], up = at.map(() => .054 + r() * .024); let l = 0;
  for (let k = 0; (k + 1) * DT <= end; k++) { const a = k * DT; let d = -sag * DT; at.forEach((x, i) => { if (a >= x && a < x + PUSH - 1e-9) d += up[i] / PUSH * DT + sag * DT; }); l = Math.max(-.2, l + d); p.push(START * Math.exp(l)); }
  return { seed, at, end, p, best: wave.reduce((s, [a, b]) => s + p[Math.round(b / DT)] - p[Math.round(a / DT)], 0) };
}
/** 現在路上看得到幾個人正在跑來。 */
export const coming = (F, t) => F.at.filter((x) => x > t && x - RUN <= t).length;
/** 距離上一個人推船過了幾秒（越久越危險，用來讓船搖晃）。 */
export const quiet = (F, t) => { const x = F.at.filter((a) => a <= t).at(-1); return x === undefined ? 0 : Math.max(0, t - x - PUSH); };
export const newGame = (F) => ({ F, k: 0, on: false, score: 0, lost: 0, over: false, fell: false });
/** 走一格：在船上時，船升多少就多多少、降多少就少多少（最低 0）。墜落時還在船上就歸零。 */
export function tick(G) {
  if (G.over) return; const { p } = G.F, d = G.k + 1 < p.length ? p[G.k + 1] - p[G.k] : null;
  if (d === null) { G.over = true; G.fell = G.on; if (G.on) { G.lost = G.score; G.score = 0; } return; }
  G.k++; if (G.on) G.score = Math.max(0, G.score + d);
}
export const need = (F, n) => Math.ceil(F.best * STAR[n - 1]);
export const stars = (G) => STAR.filter((x) => G.score >= G.F.best * x).length;

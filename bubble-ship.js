/** 飛船版的規則（2026-12-27）：按住＝在船上，放開＝下船。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0 節。
 *  船高就是價錢：每跑來一個人，船就被推高一點；沒有人來，船往下掉；太久沒有人來就墜落。
 *  三關操作相同，只差來的人：0＝一般；1＝有人借錢買，推得用力，但路一空就全部鬆手；2＝一波比一波多、快，最快的那波之後就停了。
 *  一局的船高在開始前就排好，玩家只決定什麼時候在船上，所以同一個種子每次都一樣。 */
import { rngOf } from "./bubble-rules.js";
export const DT = .05, START = 100;  // DT 一格幾秒
const PUSH = .3;  // 一個人推幾秒
/** waves 幾波；n 第一波幾個人、more 每波多幾個；gap 前後兩人隔幾秒；rest 兩波之間、end 墜落前路上空幾秒（end 一定比 rest 長）；
 *  run 從路口跑到船下幾秒（＝能提早看到多久）；fast 每波變快的倍率；up 一個人推高多少；sag 沒人推時每秒掉多少、tire 每波多掉的倍率；
 *  loan 借錢的比例、let 每個借錢的人鬆手掉多少；star 賺到「每一波從第一個人推到最後一個人」總和的幾成。 */
export const LEVELS = [
  { year: 1637, waves: [5, 7], n: [6, 11], more: 0, gap: [.4, .8], rest: [2.4, 3.4], end: [3.8, 4.4], run: 2.2, fast: .95, up: [.05, .073], sag: [.055, .075], tire: 1, loan: 0, let: 0, star: [.3, .8, .85] },
  { year: 1929, waves: [5, 7], n: [6, 10], more: 0, gap: [.4, .75], rest: [1.6, 2.3], end: [2.8, 3.3], run: 2, fast: .95, up: [.05, .07], sag: [.06, .08], tire: 1, loan: .6, let: .035, star: [.42, .79, .84] },
  { year: 1990, waves: [6, 7], n: [4, 5], more: 2, gap: [.36, .6], rest: [1.4, 1.9], end: [2.3, 2.7], run: 1.9, fast: .9, up: [.045, .056], sag: [.07, .085], tire: 1.45, loan: 0, let: 0, star: [.4, .74, .8] }];

/** 排一局：men 每個人 {x 跑到船下的時間, run 跑幾秒, w 第幾波, loan 借錢}、end 墜落的時間、p 每一格的船高、free 每波借錢的人鬆手的時間。 */
export function flight(seed, no = 0) {
  const c = LEVELS[no], r = rngOf(seed, "ship", no), of = ([a, b]) => a + r() * (b - a), int = ([a, b]) => a + Math.floor(r() * (b - a + 1)), waves = int(c.waves), sag = of(c.sag), men = [], span = [], free = []; let t = c.run - 1;
  for (let w = 0; w < waves; w++) {
    const n = Math.round(int(c.n) + c.more * w), k = c.fast ** w, a = t;
    for (let i = 0; i < n; i++) { const loan = r() < c.loan; men.push({ x: +t.toFixed(3), run: c.run * k, w, loan, up: of(c.up) * (loan ? 1.35 : 1) }); if (i < n - 1) t += of(c.gap) * k; }
    span.push([a, t + PUSH]); free.push(t + PUSH); t += w < waves - 1 ? of(c.rest) : 0;
  }
  const end = t + of(c.end), p = [START]; let l = 0;
  for (let k = 0; (k + 1) * DT <= end; k++) {
    const a = k * DT + 1e-6, on = men.filter((m) => a >= m.x && a < m.x + PUSH), w = men.filter((m) => m.x <= a).at(-1)?.w ?? 0; let d = on.length ? 0 : -sag * c.tire ** w * DT; for (const m of on) d += m.up / PUSH * DT;
    if (c.let && a >= free[w] && a < free[w] + .25) d -= men.filter((m) => m.w === w && m.loan).length * c.let / .25 * DT;
    l = Math.max(-.2, l + d); p.push(START * Math.exp(l));
  }
  const at = (x) => p[Math.min(p.length - 1, Math.round(x / DT))];
  return { seed, no, men, end, p, free, star: c.star, best: span.reduce((s, [a, b]) => s + Math.max(0, at(b) - at(a)), 0) };
}
/** 現在路上看得到幾個人正在跑來。 */
export const coming = (F, t) => F.men.filter((m) => m.x > t && m.x - m.run <= t).length;
/** 船下有幾個借錢的人在推；鬆手後就走了。 */
export const loans = (F, t) => F.men.filter((m) => m.loan && m.x <= t && t < F.free[m.w]).length;
/** 距離上一個人推船過了幾秒（越久越危險，用來讓船搖晃）。 */
export const quiet = (F, t) => { const m = F.men.filter((q) => q.x <= t).at(-1); return m ? Math.max(0, t - m.x - PUSH) : 0; };
/** 還沒出發的人剩幾成（第 3 關車站門口的人潮）。 */
export const left = (F, t) => F.men.filter((m) => m.x - m.run > t).length / F.men.length;
export const newGame = (F) => ({ F, k: 0, on: false, score: 0, lost: 0, over: false, fell: false });
/** 走一格：在船上時，船升多少就多多少、降多少就少多少（最低 0）。墜落時還在船上就歸零。 */
export function tick(G) {
  if (G.over) return; const { p } = G.F, d = G.k + 1 < p.length ? p[G.k + 1] - p[G.k] : null;
  if (d === null) { G.over = true; G.fell = G.on; if (G.on) { G.lost = G.score; G.score = 0; } return; }
  G.k++; if (G.on) G.score = Math.max(0, G.score + d);
}
export const need = (F, n) => Math.ceil(F.best * F.star[n - 1]);
export const stars = (G) => G.F.star.filter((x) => G.score >= G.F.best * x).length;

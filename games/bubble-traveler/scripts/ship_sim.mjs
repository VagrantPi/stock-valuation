// 飛船版模擬：三關都要「看懂這一關」明顯贏過「只看路上有沒有人」和亂按。沒達標會失敗。
import * as R from "../web/bubble-ship.js";
import { rngOf } from "../web/bubble-rules.js";
const N = +process.env.N || 2000;
/** 每一波何時上、何時下，加上人的誤差。 */
const waves = (b, l) => (r, F) => { const W = []; for (const m of F.men) (W[m.w] ||= []).push(m); const S = W.map((a) => [b(a[0], r), l(a.at(-1), r)]); return (F, t) => S.some(([a, z]) => t >= a && t < z); };
const plans = {
  // 看懂：看到最後一個人後面沒有人了，就在他推船前後下船；新的一波跑近了才上
  "看懂，反應 0.3 秒": waves((m, r) => m.x - .7 + r() * .7, (m, r) => m.x - .3 + r() * .5), "看懂，反應 0.8 秒": waves((m, r) => m.x - .8 + r() * 1.2, (m, r) => m.x - .7 + r() * 1.1),
  // 只看路上：有人就上、路空了才下
  "只看路上，反應 0.3 秒": waves((m, r) => m.x - m.run + .3 + r() * .2, (m, r) => m.x + .3 + r() * .2), "只看路上，反應 0.8 秒": waves((m, r) => m.x - m.run + .8 + r() * .2, (m, r) => m.x + .8 + r() * .2),
  "一直按著": () => () => true, "都不按": () => () => false, ...Object.fromEntries([10, 20, 30, 40].map((s) => [`按 ${s} 秒就放`, () => (F, t) => t < s])),
  "亂按": (r) => { let on = false, n = 0; return (F, t) => { if (t >= n) { on = !on; n = t + .4 + r() * 1.6; } return on; }; } };
let bad = 0;
for (const [name, make] of Object.entries(plans)) { const A = [], txt = [];
  for (let no = 0; no < 3; no++) { const st = [0, 0, 0, 0], P = []; let fell = 0, sh = 0; for (let i = 0; i < N; i++) { const F = R.flight("s" + i, no), G = R.newGame(F), f = make(rngOf("s" + i, name), F); while (!G.over) { G.on = f(F, G.k * R.DT); R.tick(G); } st[R.stars(G)]++; fell += G.fell; sh += G.score / F.best; P.push(G.score / F.best); }
    A.push([1, 2, 3].map((n) => st.slice(n).reduce((x, y) => x + y, 0) / N * 100)); txt.push(`${A[no].map((x) => x.toFixed(0)).join("／")}（墜 ${(fell / N * 100).toFixed(0)}%，賺 ${(sh / N * 100).toFixed(0)}%${process.env.Q ? "，分布 " + (P.sort((x, y) => x - y), [.1, .3, .5, .7, .9].map((q) => (P[Math.floor(q * N)] * 100).toFixed(0))) : ""}）`); }
  const ok = /看懂.*0\.3/.test(name) ? A.every((a) => a[0] >= 95 && a[1] >= 60 && a[1] <= 90 && a[2] >= 10 && a[2] <= 45) : /看懂/.test(name) ? A.every((a) => a[0] >= 80 && a[1] >= 25 && a[1] <= 65) : /只看/.test(name) ? A.slice(1).every((a) => a[0] >= 50 && a[1] <= 25 && a[2] <= 5) : name === "亂按" ? A.every((a, i) => a[0] <= (i ? 15 : 20) && a[1] <= 5) : /一直|都不/.test(name) ? A.every((a) => !a[0]) : A.every((a) => a[1] <= 35);
  console.log(`${ok ? "✓" : "✗"} ${name}：${txt.join("　")}`); if (!ok) bad = 1; }
for (let no = 0; no < 3; no++) { const L = [], T = [], q = (a, x) => a.sort((m, n) => m - n)[Math.floor(x * (a.length - 1))].toFixed(0); for (let i = 0; i < 1000; i++) { const F = R.flight("s" + i, no); L.push(F.end); T.push(Math.max(...F.p)); } console.log(`第 ${no + 1} 關 秒數 ${[.05, .5, .95].map((x) => q(L, x)).join("／")}　最高 ${[.05, .5, .95, 1].map((x) => q(T, x)).join("／")}`); }
process.exit(bad);

// 飛船版模擬：看路上有沒有人跑來的人，要明顯贏過不看的人。沒達標會失敗。
import * as R from "../web/bubble-ship.js";
import { rngOf } from "../web/bubble-rules.js";
const N = 2000, late = (f, s) => { const q = []; return (F, t) => { q.push(f(F, t)); return q.length > s / R.DT ? q.shift() : true; }; };
const see = (F, t) => R.coming(F, t) > 0, plans = {
  "看路上，反應 0.3 秒": () => late(see, .3), "看路上，反應 0.8 秒": () => late(see, .8), "看路上，反應 1.5 秒": () => late(see, 1.5),
  "船開始掉才下、升了才上": () => { let was = 100, h = []; return (F, t) => { const p = F.p[Math.round(t / R.DT)]; h.push(p); const o = h.length > 14 ? h.at(-8) : 100; const r = p >= o; return r; }; },
  "人快到才上、最後一個推完就下": () => late((F, t) => F.at.some((x) => x > t && x - t < .9), .25),
  "一直按著": () => () => true, "都不按": () => () => false, ...Object.fromEntries([10, 20, 30, 40].map((s) => [`按 ${s} 秒就放`, () => (F, t) => t < s])),
  "亂按": (r) => { let on = false, n = 0; return (F, t) => { if (t >= n) { on = !on; n = t + .4 + r() * 1.6; } return on; }; } };
let bad = 0; const len = [];
for (const [name, make] of Object.entries(plans)) { const st = [0, 0, 0, 0]; let fell = 0, sh = 0;
  for (let i = 0; i < N; i++) { const F = R.flight("s" + i), G = R.newGame(F), f = make(rngOf("s" + i, name)); while (!G.over) { G.on = f(F, G.k * R.DT); R.tick(G); } st[R.stars(G)]++; fell += G.fell; sh += G.score / F.best; if (name === "都不按") len.push(F.end, 0); }
  const a = [1, 2, 3].map((n) => st.slice(n).reduce((x, y) => x + y, 0) / N * 100), ok = /0\.3/.test(name) ? a[1] >= 80 : /0\.8|1\.5/.test(name) ? a[0] >= 90 && a[1] >= 50 : /人快到/.test(name) ? a[2] >= 40 : name === "亂按" ? a[0] <= 20 : /一直|都不/.test(name) ? !a[0] : /^按/.test(name) ? a[1] <= 35 : true;
  console.log(`${ok ? "✓" : "✗"} ${name}：一星以上 ${a.map((x) => x.toFixed(0)).join("／")}　墜落 ${(fell / N * 100).toFixed(0)}%　平均賺到 ${(sh / N * 100).toFixed(0)}%`); if (!ok) bad = 1; }
const L = len.filter(Boolean).sort((a, b) => a - b); console.log("一局幾秒", [.05, .5, .95].map((q) => L[Math.floor(q * L.length)].toFixed(0)).join("／"), "最高", Math.max(...Array.from({ length: 300 }, (_, i) => Math.max(...R.flight("s" + i).p))).toFixed(0));
process.exit(bad);

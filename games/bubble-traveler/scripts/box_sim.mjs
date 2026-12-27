// 卸貨版模擬：先卸幾箱、再看訊號收尾，要比「全部等訊號」穩，也要贏過固定價錢和亂按。沒達標會失敗。
import * as R from "../web/bubble-box.js";
import { rngOf } from "../web/bubble-rules.js";
const N = +process.env.N || 3000; if (process.env.T) { const o = JSON.parse(process.env.T); Object.assign(R.C, o); if (o.goal) R.GOAL.splice(0, 3, ...o.goal); }
/** 玩家看得到的：最近 3.2 秒跑到船下、加上現在路上看得到的人數。人少了一陣子＝小群。 */
const near = (F, t) => F.men.filter((m) => m.x > t - 3.2 && m.x - R.RUN <= t).length;
/** 看訊號：人變少後先當作可能只是休息，第二次又少才全賣；lag 反應時間。 */
const signal = (lag) => { let since = null, n = 0, busy = false; return (F, t) => { const c = t < 6 ? 9 : near(F, t - lag); if (c >= 7) { busy = true; if (n && c >= 8) n = 0; since = null; } if (c <= 4 && busy) { busy = false; since = t; n++; } return { thin: since !== null, long: since !== null && t - since > 3.2 }; }; };
const plans = {
  "先卸兩箱，再看訊號": (r) => { const s = signal(.5 + r() * .5), a = 135 + r() * 30, b = 180 + r() * 40; return (G, t, p) => { const q = s(G.F, t), n = G.sold.length; return q.long || (n < 1 && p >= a) || (n < 2 && p >= b) || (q.thin && n < 3); }; },
  "先卸三箱，再看訊號": (r) => { const s = signal(.5 + r() * .5), a = [130 + r() * 30, 170 + r() * 30, 220 + r() * 40]; return (G, t, p) => s(G.F, t).long || p >= (a[G.sold.length] ?? 1e9); },
  "全部等訊號": (r) => { const s = signal(.5 + r() * .5); return (G, t) => s(G.F, t).long; },
  ...Object.fromEntries([150, 200, 250, 300, 400].map((x) => [`到 ${x} 全賣`, () => (G, t, p) => p >= x])),
  "每 6 秒賣一箱": () => (G, t) => t > 6 * (G.sold.length + 1), "亂按": (r) => { let n = r() * 12; return (G, t) => t > n && ((n = t + r() * 12), true); }, "一開始全賣": () => () => true, "一直等": () => () => false };
const sum = {}; let bad = 0;
for (const [name, make] of Object.entries(plans)) { const st = [0, 0, 0, 0], sw = [0, 0]; let tot = 0;
  for (let i = 0; i < N; i++) { const F = R.flight("s" + i), G = R.newGame(F), f = make(rngOf("s" + i, name)); let next = 0; while (!G.over) { const t = G.k * R.DT; if (t >= next && R.left(G) && f(G, t, R.price(G))) { R.sell(G); next = t + .25; } R.tick(G); } st[R.stars(G)]++; tot += R.score(G); if (F.swan) { sw[0]++; if (R.score(G) >= 250) sw[1]++; } }
  const c = [1, 2, 3].map((n) => st.slice(n).reduce((x, y) => x + y, 0) / N * 100), s = sum[name] = { c, avg: tot / N, sw: sw[1] / sw[0] * 100 };
  console.log(`${name}：${c.map((x) => x.toFixed(0)).join("／")}　平均落袋 ${s.avg.toFixed(0)}　遇到閃電還保住一半本錢 ${s.sw.toFixed(0)}%`); }
const T = [], E = []; let n2 = 0; for (let i = 0; i < 2000; i++) { const F = R.flight("s" + i, false); T.push(F.top); E.push(F.end); } const q = (a, x) => a.sort((m, n) => m - n)[Math.floor(x * (a.length - 1))].toFixed(0); console.log(`秒數 ${[.05, .5, .95].map((x) => q(E, x)).join("／")}　最高 ${[.05, .25, .5, .75, .95].map((x) => q(T, x)).join("／")}`);
const A = sum["先卸兩箱，再看訊號"], B = sum["先卸三箱，再看訊號"], W = sum["全部等訊號"], M = sum["亂按"], fix = Object.entries(sum).filter(([k]) => /全賣$/.test(k)).map(([, v]) => v), must = (ok, t) => { console.log(`${ok ? "✓" : "✗"} ${t}`); if (!ok) bad = 1; };
must(A.c[0] >= 75 && A.c[1] >= 35 && A.c[1] <= 75 && A.c[2] >= 8 && A.c[2] <= 35, "看懂：一星 ≥75、二星 35–75、三星 8–35");
must(A.sw >= W.sw + 40 && B.sw >= W.sw + 40, "有先卸的人，遇到閃電保住本錢的機會多 40 個百分點以上"); must(A.c[0] >= W.c[0] + 5, "先卸兩箱的一星比全部等訊號多"); must(W.c[2] > A.c[2], "全部等訊號比較容易三星（有取捨）");
must(fix.every((x) => x.avg < A.avg), "固定價錢全賣的平均落袋都比看懂低"); must(M.c[1] <= A.c[1] - 15 && M.c[2] <= 5, "亂按二星比看懂少 15 以上、三星 ≤5"); must(!sum["一直等"].c[0] && !sum["一開始全賣"].c[0], "一直等、一開始全賣都沒有星");
process.exit(bad);

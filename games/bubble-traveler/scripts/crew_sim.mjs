// 船員版模擬：走勢要夠多樣；看得懂船上的人要明顯撐比較久。沒達標會失敗。
import * as R from "../web/bubble-crew.js";
import { rngOf } from "../web/bubble-rules.js";
const N = +process.env.N || 1500; if (process.env.T) Object.assign(R.C, JSON.parse(process.env.T));
const share = (S, k) => S.men.filter((m) => m.k === k).length / S.men.length, exits = (S, s, lag = .5) => S.log.filter((q) => q.t > S.t - s - lag && q.t <= S.t - lag).length;
/** 開始一個拉一個走，而且已經比最高點低：借錢的人多就更早反應。 */
const panic = (S, lag) => exits(S, 1.2, lag) >= (share(S, 1) > .3 ? 2 : 3) && R.price(S) < Math.exp(S.hi) * 93;
const read = (lag, late) => (S, B) => panic(S, lag) || R.price(S) >= [135, 170, 220, 290, 380][5 - B.n] || S.t - S.hiT > late;
const plans = { "看人": read(.5, 4.5), "看人，慢一拍": read(1, 5.5), "只等訊號，不先卸": (S) => panic(S, .5) || S.t - S.hiT > 4.5,
  ...Object.fromEntries([110, 120, 135, 150, 200].map((x) => [`到 ${x} 全賣`, (S) => R.price(S) >= x])), ...Object.fromEntries([5, 8, 12].map((x) => [`${x} 秒全賣`, (S) => S.t > x])), "每 3 秒賣一箱": (S, B) => S.t > 3 * (6 - B.n),
  "亂按": (S, B, r) => r() < .012, "一開船就全賣": () => true, "一直等": () => false };
const res = {}; const q = (a, x) => [...a].sort((m, n) => m - n)[Math.floor(x * (a.length - 1))];
for (const [name, sell] of Object.entries(plans)) { const T = [];
  for (let i = 0; i < N; i++) { const run = R.newRun("s" + i), r = rngOf("s" + i, name); for (;;) { const S = R.ship("s" + i, run.trip), B = R.board(run); let next = 0; while (!S.over && B.n) { R.step(S); if (S.t >= next && !S.over && sell(S, B, r)) { R.unload(B, S); next = S.t + .25; } } if (!R.land(run, B) || run.trip >= 30) break; } T.push(run.trip); }
  res[name] = T; console.log(`${name}：撐幾趟 ${[.1, .5, .9].map((x) => q(T, x)).join("／")}　平均 ${(T.reduce((a, b) => a + b) / N).toFixed(1)}`); }
const cs = {}, top = [], end = [], dip = []; for (let i = 0; i < N; i++) { const S = R.ship("s" + i, i % 8); while (!S.over && S.t < 120) R.step(S); const c = R.cause(S); cs[c] = (cs[c] || 0) + 1; top.push(Math.exp(S.hi) * 100); end.push(S.t); let h = 0, low = 0, d = 0; for (const p of S.line) { if (p > h) { if (low > .12) d++; h = p; low = 0; } low = Math.max(low, 1 - p / h); } dip.push(d); }
console.log("怎麼垮的 %", Object.entries(cs).map(([k, v]) => `${k} ${(v / N * 100).toFixed(0)}`).join("　"), `｜秒數 ${[.05, .5, .95].map((x) => q(end, x).toFixed(0)).join("／")}　最高 ${[.05, .25, .5, .75, .95].map((x) => q(top, x).toFixed(0)).join("／")}　大跌 12% 後又創新高：${(dip.filter((x) => x).length / N * 100).toFixed(0)}%`);
if (process.env.J) { console.log("J" + JSON.stringify({ T: process.env.T, a: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, +(v.reduce((x, y) => x + y) / N).toFixed(2)])), m: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, q(v, .5)])), cs, dip: dip.filter((x) => x).length / N })); process.exit(0); }
const avg = (n) => res[n].reduce((a, b) => a + b) / N; let fail = 0; const must = (ok, t) => { console.log(`${ok ? "✓" : "✗"} ${t}`); if (!ok) fail = 1; };
must(avg("看人") >= 5 && avg("看人") <= 13, "看人平均 5–13 趟"); must(avg("看人") >= avg("亂按") * 1.5, "看人至少是亂按的 1.5 倍"); must(avg("看人") >= avg("只等訊號，不先卸") * 1.15, "先卸幾箱勝過只等訊號 15% 以上");
must(Object.keys(res).filter((k) => /全賣$|賣一箱$/.test(k)).every((k) => avg("看人") >= avg(k) * 1.15), "勝過每一種固定招 15% 以上"); must(avg("看人，慢一拍") >= avg("亂按") * 1.25, "慢一拍也比亂按好 25%"); must(Object.values(cs).every((v) => v / N <= .45) && Object.keys(cs).length >= 4, "至少四種垮法，沒有一種超過 45%"); must(dip.filter((x) => x).length / N >= .2, "兩成以上會大跌後又創新高");
process.exit(fail);

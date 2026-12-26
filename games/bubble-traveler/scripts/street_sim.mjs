// 街上版模擬：看對線索的人要明顯贏過用舊招、固定價錢、只看漲跌和亂按的人。沒達標會失敗。
import * as R from "../web/bubble-street.js";
import { rngOf } from "../web/bubble-rules.js";
const N = +process.env.N || 3000, W = (S) => R.wants(S).length, all = (f, S) => { while (f(S)); };
/** 三關各自的線索：要崩了嗎。 */
export const danger = [(S) => W(S) <= 6, (S) => R.loans(S) >= W(S), (S) => !S.gate];
const cue = (d) => (S) => { if (d(S)) { S.quit = S.hold > 0 || S.quit; all(R.sell, S); } else if (!S.quit || W(S) >= 8) { S.quit = false; all(R.buy, S); } };
const once = (stop) => (S) => { if (!S.done && !S.beat) all(R.buy, S); if (!S.done && stop(S)) { all(R.sell, S); S.done = !S.hold; } };
const last = (S) => S.line.at(-1) / (S.line.at(-2) || S.line[0]);
const plans = {
  "看對線索": (S) => cue(danger[S.no])(S), "看線索但慢一拍": (S) => { const d = danger[S.no](S), was = S.was; S.was = d; if (was) R.sell(S); else if (!d) R.buy(S); },
  "第 1 關的打法": cue(danger[0]),
  ...Object.fromEntries([130, 160, 200, 250, 300, 400].map((x) => [`漲到 ${x} 就賣`, once((S) => S.price >= x)])),
  ...Object.fromEntries([10, 20, 28, 35].map((x) => [`等 ${x} 拍就賣`, once((S) => S.beat >= x)])),
  "一跌就賣、一漲就買": (S) => (last(S) < 1 ? all(R.sell, S) : all(R.buy, S)), "大跌就賣、一漲就買": (S) => (last(S) < .9 ? all(R.sell, S) : last(S) > 1 && all(R.buy, S)),
  "大跌就買、漲三成就賣": (S) => { if (last(S) < .9 || !S.beat) { all(R.buy, S); S.b = S.price; } else if (S.price >= S.b * 1.3) all(R.sell, S); },
  "亂按": (S, r) => { const x = r(); if (x < .25) R.buy(S); else if (x < .5) R.sell(S); }, "狂按": (S) => { if (S.beat % 2) all(R.sell, S); else all(R.buy, S); },
  "一直抱": once(() => false), "不動": () => {} };
let bad = 0;
for (const [name, f] of Object.entries(plans)) {
  const one = [], two = [], txt = []; for (let no = 0; no < 3; no++) { const st = [0, 0, 0, 0], beats = [], tops = []; let sh = 0;
    for (let i = 0; i < N; i++) { const S = R.newStreet(`g${i}`, no), r = rngOf(`g${i}`, name); while (!S.over) { f(S, r); R.step(S); } st[R.stars(S)]++; beats.push(S.beat); tops.push(Math.max(...S.line)); sh += R.gain(S) / R.best(S); }
    const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(p * (N - 1))]; one.push((N - st[0]) / N * 100); two.push((st[2] + st[3]) / N * 100);
    txt.push(`${one[no].toFixed(0)}/${two[no].toFixed(0)}/${(st[3] / N * 100).toFixed(0)}（${(sh / N * 100).toFixed(0)}%）`); if (name === "不動") txt[no] += ` 拍數 ${[.05, .5, .95].map((p) => q(beats, p))}　最高價 ${[.05, .5, .95].map((p) => q(tops, p))}`; }
  const ok = name === "看對線索" ? one.every((x) => x >= 80) && two.every((x) => x >= 55) : /慢一拍/.test(name) ? one.every((x) => x >= 80) && two.every((x) => x >= 35 && x <= 85) : name === "第 1 關的打法" ? two[1] <= 35 && two[2] <= 35 : /按/.test(name) ? one.every((x) => x <= 55) && two.every((x) => x <= 15) : /抱|不動/.test(name) ? one.every((x) => !x) : two.every((x) => x <= 35);
  console.log(`${ok ? "✓" : "✗"} ${name}：一星以上/二星以上/三星（平均賺到最佳的幾成）　${txt.join("　")}`); if (!ok) bad = 1;
}
process.exit(bad);

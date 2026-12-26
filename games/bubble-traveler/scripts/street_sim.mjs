// 街上版模擬：每關看對線索的人要明顯贏過用舊招和亂按的人。沒達標會失敗。
import * as R from "../web/bubble-street.js";
import { rngOf } from "../web/bubble-rules.js";
const N = 3000, W = (S) => R.wants(S).length, need = (S, n) => { while (S.sold.length + S.pending < n && R.ask(S)); };
/** 看對線索：危險越高賣越多。 */
const read = [
  (S) => W(S) <= 6 && need(S, 3),  // 想買的人快沒了
  (S) => W(S) - R.loans(S) <= 5 && need(S, 3),  // 借錢的人快追上想買的人
  (S) => { S.quiet = S.gate ? 0 : (S.quiet || 0) + 1; if (S.quiet >= 2) need(S, 3); }];  // 車站沒有人再來，多等一拍
const plans = { "看對線索": (S) => read[S.no](S), "剩 5 個就全賣": (S) => W(S) <= 5 && need(S, 3), ...Object.fromEntries([160, 180, 200, 220, 250, 300].map((x) => [`漲到 ${x} 就全賣`, (S) => S.price >= x && need(S, 3)])), "等 8 拍就全賣": (S) => S.beat >= 8 && need(S, 3), "亂按": (S, r) => r() < .22 && R.ask(S), "一開始就賣": (S) => need(S, 3), "一直等": () => {} };
let bad = 0;
for (const [name, f] of Object.entries(plans)) {
  const out = []; for (let no = 0; no < 3; no++) { let win = 0, st = [0, 0, 0, 0], sum = 0, beats = 0, top = 0, ppl = 0; for (let i = 0; i < N; i++) { const S = R.newStreet(`g${i}`, no), r = rngOf(`g${i}`, name); while (!S.over) { f(S, r); R.step(S); } const s = R.stars(S); st[s]++; win += s > 0; sum += R.share(S) * 100; beats += S.beat; top += S.top; ppl = Math.max(ppl, S.people.length); }
    const w = win / N * 100; out.push(w); console.log(`${name} 第 ${no + 1} 關：過關 ${w.toFixed(0)}%（一二三星 ${st.slice(1).map((x) => (x / N * 100).toFixed(0)).join("／")}）　平均賣到最高價 ${(sum / N).toFixed(0)}%　最高價 ${(top / N).toFixed(0)}　${(beats / N).toFixed(1)} 拍　最多 ${ppl} 人`); }
  // 舊招（第 1 關的打法）在第 2、3 關、固定價錢、固定時間都不能通吃
  const ok = name === "看對線索" ? out.every((w) => w >= 65 && w <= 90) : name.startsWith("剩") ? out[1] <= 35 && out[2] <= 35 : /漲到|等 8/.test(name) ? out.every((w) => w <= 40) : name === "亂按" ? out.every((w) => w <= 15) : out.every((w) => w <= 5);
  if (!ok) { bad = 1; console.error("  ✗ 沒達到目標"); }
}
process.exit(bad);

// 街上版模擬：看著人數決定的人，要明顯贏過亂按的人。沒達標會失敗。
import * as R from "../web/bubble-street.js";
import { rngOf } from "../web/bubble-rules.js";
const N = 3000, plans = {
  "看人數（剩 5 個就賣）": (S) => R.wants(S).length <= 5, "看人數（剩 3 個就賣）": (S) => R.wants(S).length <= 3, "貪到剩 1 個": (S) => R.wants(S).length <= 1, "一開始就賣": () => true, "過一半就賣": (S) => R.wants(S).length <= S.people.length / 2, "一直等": () => false,
  "亂按": (S, r) => r() < .15 };
let bad = 0;
for (const [name, f] of Object.entries(plans)) {
  let win = 0, crash = 0, sum = 0, beats = 0;
  for (let i = 0; i < N; i++) { const r = rngOf(`s${i}`, name); let t = 0; for (let no = 0; no < 3; no++) { const S = R.newStreet(`g${i}`, no); let on = false; while (!S.over && !S.sold) { on ||= f(S, r); R.step(S, on); } while (!S.over) R.step(S); beats += S.beat; t += S.sold?.x ?? 0; crash += !S.sold; } sum += t; win += t >= R.GOAL; }
  const w = win / N * 100; console.log(`${name}：過關 ${w.toFixed(0)}%　平均 ${(sum / N).toFixed(0)} 點　每條街沒賣掉 ${(crash / N / 3 * 100).toFixed(0)}%　每條街 ${(beats / N / 3).toFixed(1)} 拍`);
  if ((name.includes("剩 5") && w < 75) || (name === "亂按" && w > 40) || (/一直等|一開始/.test(name) && w)) { bad = 1; console.error("  ✗ 沒達到目標"); }
}
process.exit(bad);

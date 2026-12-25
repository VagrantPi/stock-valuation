// 塔防版的數字門檻：每種玩法玩很多局，沒過就以錯誤碼結束。用法：node scripts/td-sim.mjs [局數，預設 2000]
import * as R from "../web/raven-td-rules.js";
const N = +process.argv[2] || 2000, pct = (x) => (100 * x) / N;
/** plan(s)：每年年初要做的事。loki＝牛瘟那年聽洛基的。 */
export function play(seed, plan, loki) {
  const s = R.newGame(seed);
  for (;;) {
    if (loki && R.plagued(s)) R.lokiSell(s);
    plan(s); R.start(s); while (s.phase === "run") R.step(s, 0.05);
    if (s.phase === "over") return s; R.nextYear(s);
  }
}
/** 照清單蓋：錢夠就做下一個，不夠就等明年（還沒開放的先跳過）。 */
const order = (list) => (s) => { for (const [t, i] of list) {
  if (t === U) { if (s.year < R.CFG.up.from || !s.slots[i] || s.slots[i].big) continue; if (!R.upgrade(s, i)) break; continue; }
  if (s.slots[i] || s.year < R.CFG[t].from || (s.loki && t === H)) continue; if (!R.build(s, i, t)) break; } };
const G = "granary", H = "ranch", I = "insure", U = "up";
let r = 1; const rand = () => (r = (r * 48271) % 2147483647) / 2147483647;
const random = (s) => { for (let k = 0; k < 12; k++) { const i = Math.floor(rand() * 8), a = Math.floor(rand() * 4); if (a === 3) R.upgrade(s, i); else R.build(s, i, [G, H, I][a]); } };
/** 把順序配上位置：防守的照 d（好→差），牧場用 w；U＝擴建最早蓋的糧倉。 */
const place = (types, d, w) => { d = [...d]; w = [...w]; const out = [], gs = []; for (const t of types) { if (t === U) { if (gs.length) out.push([U, gs.shift()]); continue; } out.push([t, t === H ? w.shift() ?? d.pop() : d.shift() ?? w.shift()]); if (t === G) gs.push(out.at(-1)[1]); } return order(out); };
const MIX = [G, H, H, G, I, G, U, U, U, G, G], ONLY = [G, G, G, G, U, U, G, U, U, G, G, G], NICE = [5, 0, 2, 3, 4, 1], EDGE = [6, 7];
export const PLANS = {
  "什麼都不蓋": () => {}, "隨便亂蓋": random, "只蓋糧倉": place(ONLY, NICE, EDGE), "不蓋牧場": place([G, G, G, I, U, U, G, U, U, G, G, G], NICE, EDGE),
  "不買保險": place(MIX.filter((t) => t !== I), NICE, EDGE), "先全蓋牧場": place([H, H, H, H, H, G, G, G], NICE, EDGE), "搭配、位置好": place(MIX, NICE, EDGE), "搭配、位置差": place(MIX, [6, 7, 2, 0, 4, 3], [5, 1]),
};
const rate = (plan, loki) => { let win = 0, three = 0; r = 7; for (let k = 0; k < N; k++) { const s = play(1000 + k * 7919, plan, loki), n = R.stars(s); win += n > 0; three += n === 3; } return { win: pct(win), three: pct(three) }; };
if (process.argv[1].endsWith("td-sim.mjs")) {
  const o = Object.fromEntries(Object.entries(PLANS).map(([k, p]) => [k, rate(p)])); o["位置好、聽洛基全拆"] = rate(PLANS["搭配、位置好"], true);
  console.table(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { "過關%": v.win.toFixed(1), "三星%": v.three.toFixed(1) }])));
  const g = o["搭配、位置好"], checks = [["什麼都不蓋一定輸", o["什麼都不蓋"].win === 0], ["隨便亂蓋 ≤ 40", o["隨便亂蓋"].win <= 40], ["只蓋糧倉 ≤ 50、三星 ≤ 5", o["只蓋糧倉"].win <= 50 && o["只蓋糧倉"].three <= 5], ["先全蓋牧場 ≤ 30", o["先全蓋牧場"].win <= 30],
    ["位置好 ≥ 90、三星 ≥ 50", g.win >= 90 && g.three >= 50], ["位置差少 30 以上", g.win - o["搭配、位置差"].win >= 30], ["聽洛基三星少 30 以上", g.three - o["位置好、聽洛基全拆"].three >= 30]];
  for (const [n, ok] of checks) console.log(ok ? "✓" : "✗", n);
  process.exit(checks.every((c) => c[1]) ? 0 : 1);
}

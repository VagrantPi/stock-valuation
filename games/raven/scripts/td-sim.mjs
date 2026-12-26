// 塔防版的數字門檻：五關每種玩法玩很多局，沒過就以錯誤碼結束。用法：node scripts/td-sim.mjs [局數，預設 2000] [只跑第幾關]
import * as R from "../web/raven-td-rules.js";
import * as P1 from "./td-players.mjs";
/** plan(s)：每年年初要做的事。loki＝聽洛基的。 */
export function play(level, seed, plan, loki) {
  const s = R.newGame(level, seed);
  for (;;) {
    if (loki && R.lokiYear(s)) R.lokiSell(s);
    plan(s); R.start(s); while (s.phase === "run") R.step(s, 0.05);
    if (s.phase === "over") return s; R.nextYear(s);
  }
}
const G = "granary", H = "ranch", P = "pact", K = "comp", M = "charm", U = "up";
/** 照清單 [[蓋什麼, 哪塊地]] 蓋：錢夠就做下一個，不夠就等明年（還沒開放的先跳過）。聽過洛基就不再蓋牧場。 */
export const order = (list) => (s) => { for (const [t, i] of list) {
  if (t === U) { if (!R.open(s, U) || s.slots[i]?.type !== G || s.slots[i].big) continue; if (!R.upgrade(s, i)) break; continue; }
  if (s.slots[i] || !R.open(s, t) || (s.loki && t === H)) continue; if (!R.build(s, i, t)) break; } };
let r = 1; const rand = () => (r = (r * 48271) % 2147483647) / 2147483647;
const random = (s) => { const n = s.slots.length; for (let k = 0; k < 12; k++) { const i = Math.floor(rand() * n), t = [G, H, P, K, M, U][Math.floor(rand() * 6)]; if (t === U) R.upgrade(s, i); else R.build(s, i, t); } };
/** 普通玩家：大方向對，但每局隨機弄錯兩塊地、對調兩個順序。 */
const sloppy = (list, slots) => () => { const m = Array.from({ length: slots }, (_, i) => i), pick = (n) => Math.floor(rand() * n), swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
  swap(m, pick(slots), pick(slots)); const l = list.map(([t, i]) => [t, m[i]]), j = pick(l.length - 1); swap(l, j, j + 1); return order(l); };
/** 每關的玩法。好＝幾種合理的好打法，取最好的一種；差＝同樣的建築、換成顧得少的地。 */
export const PLANS = [
  null, null,  // 第 1、2 關每年狀況不同，沒有固定的好順序，見 checkVary
  { 好: [[[G, 5], [H, 3], [P, 7], [K, 4], [H, 6], [G, 1], [U, 5], [G, 0], [G, 2], [U, 1]], [[G, 5], [H, 3], [P, 7], [K, 4], [G, 1], [H, 6], [U, 5], [G, 0], [U, 1], [G, 2]], [[H, 3], [G, 5], [H, 6], [P, 7], [K, 4], [G, 0], [U, 5], [G, 2], [G, 1], [U, 0]]],
    差: [[G, 3], [H, 5], [P, 7], [K, 4], [H, 1], [G, 6], [U, 3], [G, 0], [G, 2], [U, 6]], 不買保險: [[G, 5], [H, 3], [H, 6], [G, 1], [U, 5], [G, 0], [G, 2], [U, 1], [G, 4], [U, 0], [U, 2]], 三種保險全買: [[G, 5], [H, 3], [P, 7], [K, 4], [M, 6], [G, 1], [U, 5], [G, 0], [G, 2], [U, 1]] },
  { 好: [[[G, 3], [H, 7], [H, 6], [G, 4], [P, 1], [K, 2], [U, 3], [U, 4], [G, 0], [G, 5]], [[G, 4], [H, 7], [H, 5], [G, 3], [K, 6], [P, 1], [U, 4], [U, 3], [G, 0], [G, 2]], [[G, 3], [H, 7], [G, 4], [H, 5], [K, 6], [P, 2], [U, 4], [U, 3], [G, 0], [G, 1]]],
    差: [[G, 7], [H, 3], [H, 4], [G, 6], [P, 1], [K, 2], [U, 7], [U, 6], [G, 5], [G, 0]], 只蓋糧倉: [[G, 3], [G, 4], [U, 3], [U, 4], [G, 0], [G, 2], [G, 1], [U, 0], [U, 2]] },
  { 好: [[[G, 4], [H, 7], [H, 5], [G, 3], [P, 8], [K, 6], [U, 4], [U, 3], [G, 0], [G, 2], [U, 0], [U, 2], [G, 1]], [[G, 4], [H, 7], [G, 3], [H, 5], [P, 8], [K, 6], [U, 4], [G, 0], [G, 2], [U, 3], [U, 0], [U, 2], [G, 1]], [[G, 4], [H, 7], [H, 5], [P, 8], [K, 6], [G, 3], [G, 1], [U, 4], [U, 3], [G, 0], [G, 2], [U, 0]]],
    差: [[G, 7], [H, 4], [H, 3], [G, 5], [P, 8], [K, 6], [U, 7], [U, 5], [G, 0], [G, 2], [U, 0], [U, 2], [G, 1]], 預備金少: [[G, 4], [H, 7], [H, 5], [H, 3], [P, 8], [K, 6], [H, 0], [U, 4], [H, 1], [H, 2]] },
];
export function rate(level, plan, { n = 2000, loki, flat, each } = {}) {
  let win = 0, three = 0; r = 7; const l = R.LEVELS[level], price = l.price; if (flat) l.price = 1;
  for (let k = 0; k < n; k++) { const x = R.stars(play(level, 1000 + k * 7919, each ? plan() : plan, loki)); win += x > 0; three += x === 3; }
  l.price = price; return { win: (100 * win) / n, three: (100 * three) / n };
}
/** 每年狀況不同的關卡（第 1、2 關）：會看預告的要贏，背順序的要輸。背順序＝隨機 600 張清單裡最好的一張，所以是「背得出來的上限」。 */
export function checkVary(i, n) {
  const m = Math.min(n, 300), f = (p, cash) => { const [win, three] = P1.rate(i, p, m, cash, 50000); return { win, three }; }, all = [6, 12].map((tau) => f(P1.smart({ tau }))).sort((a, b) => b.win + b.three - a.win - a.three), g = all[0];
  const both = (p, k = m, from = 50000) => [true, false].map((cash) => P1.rate(i, p, k, cash, from)).sort((a, b) => b[0] - a[0])[0], obj = ([win, three]) => ({ win, three });  // 付現、不付現取好的
  P1.reseed(77); const A = Array.from({ length: 600 }, () => { const l = P1.anyList(i); return [both(P1.blind(l), 12, 3e6)[0], l]; }).sort((a, b) => b[0] - a[0]), blind = obj(A.slice(0, 12).map(([, l]) => both(P1.blind(l))).sort((a, b) => b[0] - a[0])[0]);
  const o = { 什麼都不做: f(() => {}, false), 只付現修: f(() => {}), 無腦玩家: obj(both(P1.dumb)), 背好的固定順序: blind, 會看預告: g, 會看但常選錯: f(P1.smart({ tau: 6, slip: 0.35 })) }, cap = i ? 30 : 40;
  const c = [["什麼都不做、只付現都輸", -o.什麼都不做.win - o.只付現修.win], [`無腦、背順序過關 ≤ ${cap}`, cap - Math.max(blind.win, o.無腦玩家.win)], ["背順序三星 ≤ 10", 10 - blind.three], ["會看預告過關 ≥ 80", g.win - 80], ["會看預告三星 ≥ 25", g.three - 25], ["常選錯過關 ≥ 70", o.會看但常選錯.win - 70]];
  if (R.LEVELS[i].from.ranch) { o.不蓋牧場 = f(P1.smart({ farms: 0 })); o.聽洛基 = f((s) => { if (R.lokiYear(s)) R.lokiSell(s); P1.smart({ tau: 6 })(s); }); o.先全蓋牧場 = f((s) => { s.slots.forEach((_, k) => R.build(s, k, H)); });
    c.push(["不蓋牧場過關少 25", g.win - o.不蓋牧場.win - 25], ["聽洛基三星少 20", g.three - o.聽洛基.three - 20], ["先全蓋牧場 ≤ 10", 10 - o.先全蓋牧場.win]); }
  return { o, c };
}
/** 一關的全部玩法與門檻：[說明, 過不過, 差多少（負＝沒過）]。 */
export function check(i, n) {
  const { 好, ...rest } = PLANS[i], o = { 什麼都不蓋: rate(i, () => {}, { n: Math.min(n, 100) }), 隨便亂蓋: rate(i, random, { n }) };
  const all = 好.map((l) => [l, rate(i, order(l), { n })]).sort((a, b) => b[1].three + b[1].win - a[1].three - a[1].win), best = order(all[0][0]), g = (o.好 = all[0][1]);
  o.普通玩家 = rate(i, sloppy(all[0][0], R.LEVELS[i].slots.length), { n, each: true });
  for (const k in rest) o[k] = rate(i, order(rest[k]), { n });
  if (R.LEVELS[i].plague || R.LEVELS[i].winter) o.聽洛基 = rate(i, best, { n, loki: true });
  if (R.LEVELS[i].price) o.只蓋糧倉但物價不漲 = rate(i, order(rest.只蓋糧倉), { n, flat: true });
  const c = [["什麼都不蓋一定輸", -o.什麼都不蓋.win], ["亂蓋過關 ≤ 40", 40 - o.隨便亂蓋.win], [`好打法過關 ≥ ${i < 4 ? 90 : 80}`, g.win - (i < 4 ? 90 : 80)], [`好打法三星 ≥ ${i < 4 ? 50 : 35}`, g.three - (i < 4 ? 50 : 35)],
    ["普通玩家過關 ≥ 50", o.普通玩家.win - 50], ["位置差：過關或三星少 25", Math.max(g.win - o.差.win, g.three - o.差.three) - 25]];
  if (i === 2) c.push(["不買保險三星 ≤ 10", 10 - o.不買保險.three], ["三種全買比好打法三星少 10", g.three - o.三種保險全買.three - 10]);
  if (i === 3) c.push(["只蓋糧倉過關 ≤ 30", 30 - o.只蓋糧倉.win], ["只蓋糧倉：物價不漲時過關多 25", o.只蓋糧倉但物價不漲.win - o.只蓋糧倉.win - 25]);
  if (i === 4) c.push(["預備金少：過關少 25", g.win - o.預備金少.win - 25], ["聽洛基三星少 20", g.three - o.聽洛基.three - 20]);
  return { o, c, best: all[0][0] };
}
if (process.argv[1].endsWith("td-sim.mjs")) {
  const n = +process.argv[2] || 2000; let ok = true;
  R.LEVELS.forEach((l, i) => { if (process.argv[3] && +process.argv[3] !== i + 1) return; const { o, c } = (l.vary ? checkVary : check)(i, n); console.log(`第 ${i + 1} 關 ${l.id}`);
    console.table(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { "過關%": +v.win.toFixed(1), "三星%": +v.three.toFixed(1) }]))); for (const [t, x] of c) { console.log(x >= 0 ? "✓" : "✗", t); ok &&= x >= 0; } });
  process.exit(ok ? 0 : 1);
}

// 街上版規則測試：node --test scripts/street.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-street.js";
import { rngOf } from "../web/bubble-rules.js";
const SEEDS = Array.from({ length: 1000 }, (_, i) => `t${i}`), LV = [0, 1, 2];
const run = (seed, no, f = () => {}) => { const S = R.newStreet(seed, no), log = []; while (!S.over) { f(S); const x = { w: R.wants(S).length, l: R.loans(S), gate: S.gate, final: S.wave === S.plan.length - 1, wave: S.wave }; x.o = R.step(S); log.push(x); } return { S, log }; };
const hold = (S) => { while (R.buy(S)); };
/** 三關各自的線索。 */
const sign = [(x) => x.w <= 6, (x) => x.l >= x.w, (x) => !x.gate];
test("每關一定會崩盤、價錢變 0、長度合理、人數站得下且不重疊", () => { for (const s of SEEDS) for (const no of LV) { const { S } = run(s, no, (T) => assert.equal(new Set(T.people.map((p) => p.spot)).size, T.people.length)); assert.equal(S.price, 0); assert.ok(S.beat >= 24 && S.beat <= 75, `${no} 關 ${S.beat} 拍`); assert.ok(S.people.length <= 40); } });
test("每局都有休息和崩盤兩種下跌：大跌的次數等於波數", () => { for (const s of SEEDS) for (const no of LV) { const { S, log } = run(s, no); assert.ok(S.plan.length >= 3 && S.plan.length <= 5); assert.equal(log.filter((x) => x.o.dip).length, S.plan.length); } });
test("線索沒有假警報：休息的那幾波都不會亮，不管玩家有沒有買", () => { for (const s of SEEDS) for (const no of LV) for (const f of [undefined, hold]) for (const x of run(s, no, f).log) if (!x.final) assert.ok(!sign[no](x), `${s} 第 ${no + 1} 關 第 ${x.wave + 1} 波`); });
test("線索一定會在崩盤前至少 3 拍亮起，而且亮了就不會滅", () => { for (const s of SEEDS) for (const no of LV) { const { log } = run(s, no, hold), i = log.findIndex(sign[no]); assert.ok(i >= 0 && log.length - i >= 3, `${s} 第 ${no + 1} 關 ${log.length - i}`); assert.ok(log.slice(i).every(sign[no]), `${s} 第 ${no + 1} 關`); } });
test("買賣照當時的價錢立刻成交；錢不夠、滿 3 份、手上沒有都不行", () => { const S = R.newStreet("a", 0); assert.ok(!R.sell(S)); assert.ok(R.buy(S) && R.buy(S) && R.buy(S)); assert.equal(S.cash, 100); assert.ok(!R.buy(S)); assert.ok(R.sell(S)); assert.equal(S.cash, 200); S.price = 201; assert.ok(!R.buy(S)); S.cash = 999; assert.ok(R.buy(S)); assert.equal(S.hold, 3); assert.ok(!R.buy(S)); });
test("沒有人想買就賣不掉；沒有人在賣就買不到", () => { const S = R.newStreet("a", 0); R.buy(S); S.people.forEach((p) => (p.st = "has")); assert.ok(!R.sell(S)); S.people.forEach((p) => (p.st = "want")); assert.ok(!R.buy(S)); });
test("崩盤後不能再買賣，手上的份數記成沒賣掉", () => { for (const no of LV) { const { S } = run("b", no, hold); assert.equal(S.lost, S.hold); assert.ok(S.lost > 0 && !R.sell(S) && !R.buy(S)); assert.ok(R.gain(S) < 0); assert.equal(R.stars(S), 0); } });
test("事後最佳不會輸給任何亂玩的結果", () => { for (const s of SEEDS) for (const no of LV) { const r = rngOf(s, "any"), { S } = run(s, no, (T) => { if (r() < .4) R.buy(T); if (r() < .4) R.sell(T); }); assert.ok(R.best(S) >= R.gain(S)); } });
test("事後最佳：手算得出來的例子", () => { assert.equal(R.best({ line: [100, 200, 0] }), 300); assert.equal(R.best({ line: [100, 200, 100, 150, 0] }), 450); assert.equal(R.best({ line: [100, 80, 0] }), 0); });
test("有賺就 1 顆星，沒賺 0 顆，2、3 顆看賺到最佳的幾成", () => { const S = (g) => ({ line: [100, 200, 0], cash: R.CASH + g }); assert.deepEqual([-5, 0, 1, 104, 105, 164, 165, 300].map((g) => R.stars(S(g))), [0, 0, 1, 1, 2, 2, 3, 3]); });
test("「借」只在第 2 關出現；崩盤時沒有人想買", () => { for (const s of SEEDS) for (const no of LV) { const { S } = run(s, no, (T) => no !== 1 && assert.equal(R.loans(T), 0)); assert.equal(R.wants(S).length, 0); } });
test("同一個種子結果相同，換種子會不同", () => { for (const no of LV) { assert.deepEqual(run("a", no, hold).S, run("a", no, hold).S); assert.ok(new Set(SEEDS.slice(0, 50).map((s) => run(s, no).S.beat)).size > 8); } });

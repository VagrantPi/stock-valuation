// 街上版規則測試：node --test scripts/street.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-street.js";
const SEEDS = Array.from({ length: 1000 }, (_, i) => `t${i}`), LV = [0, 1, 2];
const run = (seed, no, f = () => {}) => { const S = R.newStreet(seed, no), log = []; while (!S.over) { f(S); const w = R.wants(S).length, l = R.loans(S), gate = S.gate, flow = S.flow; log.push({ w, l, gate, flow, price: S.price, o: R.step(S) }); } return { S, log }; };
test("每關一定會崩盤、價錢變 0、長度合理、人數站得下", () => { for (const s of SEEDS) for (const no of LV) { const { S } = run(s, no); assert.equal(S.price, 0); assert.ok(S.beat >= 5 && S.beat <= 45, `${no} 關 ${S.beat} 拍`); assert.ok(S.people.length <= 42, `${S.people.length} 人`); assert.equal(R.stars(S), 0); } });
test("第 1 關：想買的人用完才崩", () => { for (const s of SEEDS) for (const x of run(s, 0).log) assert.equal(x.o.crash, x.w === 0); });
test("第 2 關：借錢的人不比想買的人少，才會因為小跌崩盤", () => { for (const s of SEEDS) { const { S, log } = run(s, 1), x = log.at(-1); assert.ok(x.l >= x.w); assert.equal(S.why, x.l ? "loan" : "empty"); for (const y of log.slice(0, -1)) if (y.o.dip) assert.ok(y.l < y.w && y.o.out.length === y.l); } });
test("第 2 關：借錢的人越多，崩盤時剩下的買家越多", () => { const a = [], b = []; for (const s of SEEDS) { const { S, log } = run(s, 1); (S.q > .85 ? a : S.q < .65 ? b : []).push(log.at(-1).w); } const m = (x) => x.reduce((p, q) => p + q, 0) / x.length; assert.ok(m(a) > m(b) + 1, `${m(a)}／${m(b)}`); });
test("第 3 關：車站還有人要來就不會崩；崩盤時人潮已經停了", () => { for (const s of SEEDS) for (const x of run(s, 2).log) if (x.o.crash) assert.ok(x.w === 0 && x.gate === 0); });
test("第 3 關：車站空了就是真的停了，不會再有人來（沒有假警報）", () => { for (const s of SEEDS) { const { log } = run(s, 2), i = log.findIndex((x) => x.gate === 0); assert.ok(i > 0 && log.slice(i).every((x) => x.gate === 0 && !x.o.come.length)); } });
test("手上 3 份，各只能賣一次，賣價就是當時的價錢", () => { for (const s of SEEDS) for (const no of LV) { const { S } = run(s, no, (T) => { for (let i = 0; i < 9; i++) R.ask(T); }); assert.equal(S.sold.length, 3); assert.ok(!R.ask(S)); for (const x of S.sold) assert.ok(x.x >= 90 && x.x <= S.top); assert.ok(R.share(S) > 0 && R.share(S) <= 1); } });
test("星數看賣到最高價的幾成；沒賣掉的算 0", () => { const S = { sold: [{ x: 200 }, { x: 200 }], top: 200 }; assert.equal(R.stars(S), 1); S.sold.push({ x: 200 }); assert.equal(R.stars(S), 3); assert.equal(R.stars({ sold: [], top: 300 }), 0); });
test("同一個種子結果相同，換種子會不同", () => { const f = (T) => T.beat === 6 && R.ask(T); for (const no of LV) { assert.deepEqual(run("a", no, f).S, run("a", no, f).S); assert.ok(new Set(SEEDS.slice(0, 50).map((s) => run(s, no).S.beat)).size > 3); } });

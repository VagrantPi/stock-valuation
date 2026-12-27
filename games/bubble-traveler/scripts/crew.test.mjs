// 船員版規則測試：node --test scripts/crew.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-crew.js";
const go = (s, t) => { const S = R.ship(s, t); let n = 0; while (!S.over && n++ < 4000) R.step(S); return S; }, L = Array.from({ length: 600 }, (_, i) => [`t${i}`, i % 10]);
test("每趟都會結束，而且不會太短或太長", () => { for (const [s, t] of L) { const S = go(s, t); assert.ok(S.over && S.t > 2 && S.t < 90, `${s} ${S.t}`); } });
test("第 1 趟只有賺就跑的人、沒有閃電；第 2 趟才有借錢的；第 3 趟才有跟風的", () => { for (const [s] of L.slice(0, 200)) { const a = go(s, 0), b = R.ship(s, 1); assert.ok(!a.swan && a.log.every((q) => q.k === 0)); assert.ok(b.men.every((m) => m.k < 2)); } });
test("船高只由人數決定：來一個升、走一個掉", () => { for (const [s, t] of L.slice(0, 200)) { const S = R.ship(s, t), n0 = S.men.length; while (!S.over) { R.step(S); assert.ok(Math.abs(S.l - (S.men.length - n0) * R.C.up) < 1e-6); } } });
test("三種人各照自己的理由走", () => { for (const [s, t] of L.slice(0, 200)) for (const q of go(s, t).log) assert.ok(q.why === "bored" || q.why === ["take", "loan", "herd"][q.k]); });
test("錢：付船票、分 5 箱；賣掉的不會再變；墜落後不能賣；付不出船票就結束", () => { const run = R.newRun("a"), B = R.board(run), S = R.ship("a", 0); assert.equal(B.box * 5, 500 - R.fee(0)); R.unload(B, S); assert.equal(B.cash, 92); for (let i = 0; i < 9; i++) R.unload(B, S); assert.equal(B.cash, 460); assert.equal(B.n, 0); const K = R.newRun("b"), D = R.board(K), Z = go("b", 0); assert.equal(R.unload(D, Z), false); assert.equal(R.land(K, D), false); assert.equal(K.trip, 1); });
test("同一個種子結果相同；不同趟走勢不同", () => { assert.deepEqual(go("a", 3).line, go("a", 3).line); assert.notDeepEqual(go("a", 3).line, go("a", 4).line); });

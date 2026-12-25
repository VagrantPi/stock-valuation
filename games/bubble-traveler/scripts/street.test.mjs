// 街上版規則測試：node --test scripts/street.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-street.js";
const SEEDS = Array.from({ length: 1000 }, (_, i) => `t${i}`);
const run = (seed, no, f) => { const S = R.newStreet(seed, no), log = []; while (!S.over) log.push([R.wants(S).length, S.price, R.step(S, f(S))]); return { S, log }; };
test("每條街一定會走到崩盤，價錢變 0，拍數不會太長", () => { for (const s of SEEDS) for (const no of [0, 1, 2]) { const { S } = run(s, no, () => false); assert.equal(S.price, 0); assert.equal(S.sold, null); assert.ok(!S.people.some((p) => p.st === "away" || p.st === "want")); assert.ok(S.beat >= 5 && S.beat <= 22, `${S.beat}`); } });
test("有人想買就不會崩盤；崩盤前那一拍想買的人是 0", () => { for (const s of SEEDS) for (const no of [0, 1, 2]) for (const [w, , o] of run(s, no, () => false).log) assert.equal(o.crash, w === 0); });
test("賣掉的價錢就是當時的價錢，只賣得出一次", () => { for (const s of SEEDS) { const { S, log } = run(s, 1, (T) => R.wants(T).length <= 5); if (!S.sold) continue; assert.equal(log.filter((x) => x[2].me !== null).length, 1); assert.ok(S.sold.x >= R.START && S.sold.x <= S.top); } });
test("想買的人夠多時，第一次喊就賣得掉", () => { for (const s of SEEDS) { const S = R.newStreet(s, 0); assert.notEqual(R.step(S, true).me, null); } });
test("同一個種子結果相同", () => assert.deepEqual(run("a", 2, (T) => T.beat > 4).S, run("a", 2, (T) => T.beat > 4).S));

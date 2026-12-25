// 故事版規則測試：node --test scripts/tale.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../web/bubble-tale.js";
const run = (seed, decide, first = false) => { const T = S.newTale({ seed, first }); while (!T.over) { const c = S.askOne(T, S.around(T)[0]); decide(T, c) ? S.sell(T) : S.wait(T); } return T; };
const SEEDS = Array.from({ length: 2000 }, (_, i) => `t${i}`);

test("四種結局都走得到", () => { const got = new Set(SEEDS.flatMap((s) => [130, 200, 260, 999].map((x) => S.ending(run(s, (T) => S.now(T) >= x))))); assert.deepEqual([...got].sort(), ["crash", "early", "extra", "ticket"]); });
test("一直等一定崩盤，而且最晚在第 7 天", () => { for (const s of SEEDS) { const T = run(s, () => false); assert.equal(S.ending(T), "crash"); assert.equal(T.day, T.crash); assert.ok(T.crash >= 3 && T.crash <= S.DAYS + 1); } });
test("崩盤前每天都漲，價錢看不出哪天崩", () => { for (const s of SEEDS) { const T = S.newTale({ seed: s }); for (let d = 1; d <= S.DAYS; d++) assert.ok(T.price[d] > T.price[d - 1]); } });
test("賣掉以後不會再變，也不會是崩盤", () => { const T = run("a", (t) => t.day === 2); assert.equal(T.sold.x, T.price[2]); assert.notEqual(S.ending(T), "crash"); });
test("同一個種子結果相同", () => assert.deepEqual(run("same", (T) => S.now(T) > 200), run("same", (T) => S.now(T) > 200)));
test("昨天問過的人今天不在，一天只能問一個", () => { const T = S.newTale({ seed: "q" }); S.askOne(T, "k"); assert.throws(() => S.askOne(T, "an")); S.wait(T); assert.ok(!S.around(T).includes("k")); assert.throws(() => S.askOne(T, "k")); });
test("線索和真正的風險同方向：轉弱後說轉弱的比例高很多", () => {
  const n = { good: [0, 0], weak: [0, 0] }; for (const s of SEEDS) run(s, (T, c) => { const g = n[T.day >= T.weak ? "weak" : "good"]; g[0]++; g[1] += c.weak; return false; });
  assert.ok(n.weak[1] / n.weak[0] > .75 && n.good[1] / n.good[0] < .25, JSON.stringify(n)); });
test("第一次玩：第 5 天崩盤，前一天的線索一定說轉弱，湊得到船票", () => { for (const s of SEEDS.slice(0, 200)) { const T = S.newTale({ seed: s, first: true }); assert.equal(T.crash, 5); assert.ok(T.price[4] >= S.TICKET); for (let d = 1; d < 5; d++) { assert.equal(S.askOne(T, S.around(T)[0]).weak, d >= 4); S.wait(T); } } });
test("同一個人同一種話最多說三次，句子夠用", () => { for (const s of SEEDS) for (const c of run(s, () => false).asked) assert.ok(c.n < 3); });

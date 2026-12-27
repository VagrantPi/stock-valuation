// 卸貨版規則測試：node --test scripts/box.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-box.js";
const S = Array.from({ length: 500 }, (_, i) => `t${i}`), G0 = (p) => R.newGame({ p, top: Math.max(...p) });
test("沒有閃電的一趟 14–70 秒、船高合理", () => { for (const s of S) { const F = R.flight(s, false); assert.ok(F.end > 14 && F.end < 70, `${s} ${F.end}`); assert.ok(Math.min(...F.p) >= 80 && F.top < 3000); } });
test("墜落前最後兩群都是小群，而且之後路上空了最久", () => { for (const s of S) { const F = R.flight(s, false), w = F.men.at(-1).w; assert.ok(F.men.filter((m) => m.w >= w - 1).every((m) => m.thin)); const last = F.end - F.men.at(-1).x; for (let i = 1; i < F.men.length; i++) assert.ok(F.men[i].x - F.men[i - 1].x < last); } });
test("閃電在人變少以前就打，所以沒有預兆；大約四分之一的機會", () => { let n = 0; for (const s of S) { const F = R.flight(s, true); assert.ok(F.end <= F.fade - R.RUN + 1e-6, s); n += R.flight(s).swan; } assert.ok(n > 90 && n < 165, String(n)); });
test("賣掉的錢不會再變；墜落時船上的貨變 0；最多賣 5 箱；墜落後不能賣", () => { const G = G0([100, 200, 300]); R.sell(G); R.tick(G); R.sell(G); assert.equal(R.score(G), 300); R.tick(G); R.tick(G); assert.ok(G.over); assert.equal(R.score(G), 300); assert.equal(R.sell(G), false); const K = G0([100, 100]); for (let i = 0; i < 7; i++) R.sell(K); assert.equal(R.score(K), 500); assert.equal(R.left(K), 0); assert.equal(R.stars(K), 0); });
test("同一個種子結果相同", () => { assert.deepEqual(R.flight("a"), R.flight("a")); assert.notEqual(R.flight("a").end, R.flight("b").end); });

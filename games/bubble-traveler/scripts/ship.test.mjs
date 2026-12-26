// 飛船版規則測試：node --test scripts/ship.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-ship.js";
const SEEDS = Array.from({ length: 1000 }, (_, i) => `t${i}`), fly = (F, f) => { const G = R.newGame(F); while (!G.over) { G.on = f(G.k * R.DT, G); R.tick(G); } return G; };
test("一局 30–75 秒，船高合理", () => { for (const s of SEEDS) { const F = R.flight(s); assert.ok(F.end > 30 && F.end < 75, `${F.end}`); assert.ok(Math.min(...F.p) >= 80 && Math.max(...F.p) < 1300); } });
test("墜落前路上一定空了至少 3.5 秒；墜落前沒有任何空檔比它更久", () => { for (const s of SEEDS) { const { at, end } = R.flight(s), last = end - at.at(-1); assert.ok(last >= 3.5); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] < 4.5 && at[i] - at[i - 1] < last + .75); } });
test("有人推的時候船會升，路上空了船會掉", () => { for (const s of SEEDS.slice(0, 200)) { const F = R.flight(s), P = (t) => F.p[Math.round(t / R.DT)]; for (const x of F.at) assert.ok(P(x + .3) > P(x)); assert.ok(F.p.at(-1) < P(F.at.at(-1) + .3)); } });
test("一直按著會墜落歸零；都不按是 0 點；都沒有星", () => { for (const s of SEEDS) { const F = R.flight(s), a = fly(F, () => true), b = fly(F, () => false); assert.ok(a.fell && a.score === 0 && a.lost > 0 && !R.stars(a)); assert.ok(!b.fell && b.score === 0 && !R.stars(b)); } });
test("路上有人才上船就不會墜落，至少一顆星", () => { for (const s of SEEDS) { const F = R.flight(s), G = fly(F, (t) => R.coming(F, t) > 0); assert.ok(!G.fell && R.stars(G) >= 1); } });
test("分數只在船上時跟著船高變，最低 0", () => { const G = R.newGame({ p: [100, 120, 90, 95], best: 50 }); G.on = true; R.tick(G); assert.equal(G.score, 20); R.tick(G); assert.equal(G.score, 0); G.on = false; R.tick(G); assert.equal(G.score, 0); R.tick(G); assert.ok(G.over && !G.fell); });
test("同一個種子結果相同，換種子會不同", () => { assert.deepEqual(R.flight("a"), R.flight("a")); assert.ok(new Set(SEEDS.slice(0, 50).map((s) => R.flight(s).end.toFixed(1))).size > 30); });

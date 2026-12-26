// 飛船版規則測試：node --test scripts/ship.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-ship.js";
const SEEDS = Array.from({ length: 500 }, (_, i) => `t${i}`), LV = [0, 1, 2], each = (f, list = SEEDS) => { for (const no of LV) for (const s of list) f(R.flight(s, no), no, s); };
const fly = (F, f) => { const G = R.newGame(F); while (!G.over) { G.on = f(G.k * R.DT, G); R.tick(G); } return G; }, P = (F, t) => F.p[Math.min(F.p.length - 1, Math.round(t / R.DT))];
test("每關 22–62 秒，船高合理", () => each((F, no) => { assert.ok(F.end > 22 && F.end < 62, `${no} ${F.end}`); assert.ok(Math.min(...F.p) >= 80 && Math.max(...F.p) < 2000); }));
test("墜落前路上空的時間，比同一局任何空檔都長", () => each((F) => { const last = F.end - F.men.at(-1).x; for (let i = 1; i < F.men.length; i++) assert.ok(F.men[i].x - F.men[i - 1].x < last - .3); }));
test("有人推的時候船會升，路上空了船會掉", () => each((F) => { for (const m of F.men) { const k = Math.ceil(m.x / R.DT); assert.ok(F.p[k + 5] > F.p[k]); } assert.ok(F.p.at(-1) < P(F, F.men.at(-1).x + .3)); }, SEEDS.slice(0, 100)));
test("只有第 2 關有人借錢；借的人越多，路空時掉越多", () => { const a = [], b = []; each((F, no) => { if (no !== 1) return assert.ok(!F.men.some((m) => m.loan)); F.free.forEach((t, w) => { const n = R.loans(F, t - .01), d = 1 - P(F, t + .25) / P(F, t); (n >= 6 ? a : n <= 3 ? b : []).push(d); assert.equal(R.loans(F, t + .01), 0); }); }); const m = (x) => x.reduce((p, q) => p + q, 0) / x.length; assert.ok(m(a) > m(b) + .08, `${m(a)} ${m(b)}`); });
test("每波都比前一波快；第 3 關最後一波人最多、最快、提早看到的時間約 1 秒", () => each((F, no) => { const W = []; for (const m of F.men) (W[m.w] ||= []).push(m); for (let i = 1; i < W.length; i++) assert.ok(W[i][0].run < W[i - 1][0].run); if (no === 2) { assert.ok(W.at(-1).length > W[0].length && W.at(-1)[0].run > .9 && W.at(-1)[0].run < 1.3); } }));
test("一直按著會墜落歸零；都不按是 0 點；都沒有星", () => each((F) => { const a = fly(F, () => true), b = fly(F, () => false); assert.ok(a.fell && a.score === 0 && !R.stars(a)); assert.ok(!b.fell && b.score === 0 && !R.stars(b)); }));
test("路上有人才上船就不會墜落，至少一顆星（反應 0.3 秒）", () => each((F, no, s) => { const G = fly(F, (t) => R.coming(F, t) > 0 || R.coming(F, t - .3) > 0); assert.ok(!G.fell && R.stars(G) >= 1, `${no} ${s}`); }));
test("分數只在船上時跟著船高變，最低 0", () => { const G = R.newGame({ p: [100, 120, 90, 95], best: 50, star: [.3, .6, .9] }); G.on = true; R.tick(G); assert.equal(G.score, 20); R.tick(G); assert.equal(G.score, 0); G.on = false; R.tick(G); assert.equal(G.score, 0); R.tick(G); assert.ok(G.over && !G.fell); });
test("同一個種子結果相同，換種子會不同", () => { for (const no of LV) { assert.deepEqual(R.flight("a", no), R.flight("a", no)); assert.ok(new Set(SEEDS.slice(0, 50).map((s) => R.flight(s, no).end.toFixed(1))).size > 25); } });

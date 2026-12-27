// 精簡牌桌規則測試：node --test scripts/deal.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-deal.js";
const S = Array.from({ length: 800 }, (_, i) => `t${i}`);
const play = (seed, f, each = () => 0) => { const G = R.newGame(seed); while (G.wave < G.waves - 1) { R.open(G); while (!G.W.over) { const n = G.W.in.length, h0 = G.W.held, e = R.flip(G); each(G, e, n, h0); if (!G.W.over) R.choose(G, G.W.in.includes(0) && f(G)); } } return G; };
test("第一張一定是好消息；好消息由在場的人平分", () => { for (const s of S) play(s, (G) => G.W.held > 14, (G, e, n, h0) => { if (G.W.i === 1) assert.ok(e.v); if (e.v) assert.equal(G.W.held, h0 + Math.floor(e.v / n)); }); });
test("同一種警訊第一次亮燈、第二次才崩盤；不同種不會崩盤", () => { for (const s of S) { let lit = new Set(), w = -1; play(s, () => false, (G, e) => { if (G.wave !== w) { w = G.wave; lit = new Set(); } if (e.h === undefined) return assert.ok(!e.crash); assert.equal(e.crash, lit.has(e.h)); lit.add(e.h); }); } });
test("崩盤時還在場的人這一波拿 0；出場的人收下的不會再變", () => { for (const s of S) { const G = R.newGame(s); while (G.wave < G.waves - 1) { const b = [...G.bank], W = R.open(G); while (!W.over) { R.flip(G); if (!W.over) R.choose(G, W.in.includes(0) && W.held > 20); } for (const p of [0, 1, 2, 3]) assert.equal(G.bank[p] - b[p], W.out[p]?.x || 0); } } });
test("一直抱的人一定拿 0 點，除非沒崩盤", () => { for (const s of S) { const G = play(s, () => false); assert.equal(G.bank[0], 0); } });
test("對手只看檯面：同樣的局面、換掉還沒翻的牌順序，選擇不變", () => { for (const s of S.slice(0, 200)) { const a = R.newGame(s), b = R.newGame(s); R.open(a); R.open(b); b.W.deck = [b.W.deck[0], ...b.W.deck.slice(1).reverse()]; R.flip(a); R.flip(b); assert.deepEqual(R.choose(a, false), R.choose(b, false)); } });
test("崩盤過的警訊下一波少一張", () => { for (const s of S.slice(0, 200)) { const G = R.newGame(s), W = R.open(G); while (!W.over) { R.flip(G); if (!W.over) R.choose(G, false); } assert.equal(R.open(G).deck.length, R.GOOD.length + R.KINDS * R.COPIES - (W.crash === null ? 0 : 1)); } });
test("事後看的最高點數不會比實際收下的少；同種子結果相同", () => { for (const s of S) { const G = play(s, (g) => g.W.held > 12), o = G.W.out[0]; if (!o.crash) assert.ok(R.best(G) >= o.x, `${s} ${R.best(G)} ${o.x}`); } assert.deepEqual(play("a", (G) => G.W.held > 9).bank, play("a", (G) => G.W.held > 9).bank); });
test("練習波：照著教就收下 10 點，沒走的老K、阿凡歸零", () => { const G = R.practice(); R.flip(G); assert.equal(G.W.held, 2); R.choose(G, false); R.flip(G); assert.deepEqual(R.choose(G, false), [1]); R.flip(G); assert.equal(G.W.held, 10); assert.deepEqual(R.choose(G, true), [0]); assert.ok(R.flip(G).crash); assert.deepEqual(G.bank, [10, 2, 0, 0]); });

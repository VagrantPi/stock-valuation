// 規則與教學牌序的測試：node --test games/bubble-traveler/scripts/rules.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-rules.js";
import { decide, AGENTS, TABLES } from "../web/bubble-bots.js";
import { LESSONS, lessonOdds, lessonLeft } from "../web/bubble-tutorial.js";
import { verdict, concept } from "../web/bubble-settle.js";
const B = (v) => ({ k: "b", v }), H = (v) => ({ k: "h", v }), Rl = (era) => ({ k: "r", v: R.RELICS[era], era });
const eq = assert.deepEqual;
/** 照劇本打一波：exits[i]＝第幾張後出場（null＝不出場）。 */
function run(cards, exits, stops = []) {
  const G = R.startWave(R.newGame({ seed: "t", n: exits.length, fixed: [cards], waves: 1 }), stops);
  while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.inside.filter((i) => exits[i] === G.flips)); }
  return G;
}

test("牌組：利多 15 張總和 222 再加 1 張 20 點，主角警訊 4 張、其他 3 張，紀念品每波加 1", () => {
  assert.equal(R.BULLS.length, 15); assert.equal(R.BULLS.reduce((a, b) => a + b), 222);
  const G = R.newGame({ seed: 1 }); eq([...R.FOCUS].sort(), [0, 1, 2, 3, 4]);
  for (let w = 0; w < 5; w++) {
    R.startWave(G); const n = (f) => G.order.filter(f).length;
    assert.equal(n((c) => c.k === "b"), 16); G.haz.forEach((c, h) => assert.equal(n((x) => x.k === "h" && x.v === h), c + (R.FOCUS[w] === h ? 1 : 0)));
    while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, []); }
  }
  assert.equal(R.startWave(R.newGame({ seed: 1 })).order.length, 33);
});
test("下一張那列：三類加起來等於剩下的牌，會崩盤的張數和真正的機率一致", () => {
  for (let s = 0; s < 100; s++) { const G = R.startWave(R.newGame({ seed: "look" + s })); while (!G.over) { const o = R.outlook(R.remaining(G), G.seen); assert.equal(o.good + o.safe + o.crash, G.order.length - G.flips); assert.ok(Math.abs(o.crash / o.n - R.crashChance(G)) < 1e-9); R.flip(G); if (!G.over) R.resolve(G, []); } }
  LESSONS.forEach((L) => L.cards.slice(0, -1).forEach((_, j) => { const seen = [0, 0, 0, 0, 0]; for (const c of L.cards.slice(0, j + 1)) if (c.k === "h") seen[c.v]++; const o = R.outlook(lessonLeft(L, j + 1), seen); assert.ok(Math.abs(o.crash / o.n - lessonOdds(L, j + 1)) < 1e-9); }));
  const o = R.outlook(lessonLeft(LESSONS[0], 4), [1, 0, 0, 0, 0]); eq([o.n, o.crash], [27, 2]);  // 基本練習的台詞 NL-5 寫死這兩個數字
});
test("出場鍵寫的點數一定拿得到，只剩自己時剛好等於", () => {
  for (let s = 0; s < 300; s++) { const G = R.startWave(R.newGame({ seed: "sure" + s })), at = 2 + (s % 7); while (!G.over) { R.flip(G); if (G.over) break; const m = R.exitMin(G, 0), solo = G.inside.length === 1, go = G.flips === at; R.resolve(G, G.inside.filter((i) => (i ? G.flips >= i + (s % 5) : go))); if (go) { assert.ok(G.w.took[0] >= m); if (solo) assert.equal(G.w.took[0], m); break; } } }
});
test("判斷回顧：每種評語", () => {
  const F = [B(3), B(3), B(3), B(3)], kind = (cards, exits) => R.review(run(cards, exits).log[0], 0).kind;
  assert.equal(kind([B(40), H(0), H(0), ...F], [2, 2, 2, 2]), "good");               // 有 10 點，剩 5 張有 1 張會崩盤、利多很小
  assert.equal(kind([B(40), H(0), B(3), H(0), B(3), B(3)], [3, 3, 3, 3]), "lucky");
  assert.equal(kind([B(40), H(0), H(0), ...F], [null, null, null, null]), "paid");
  assert.equal(kind([B(4), H(0), H(0), B(40), B(40)], [null, null, null, null]), "unlucky");
  assert.equal(kind([B(4), H(0), B(40), H(0), B(40)], [2, 2, 2, 2]), "early");
  assert.equal(kind([B(4), H(0), H(0), B(40), B(40)], [2, 2, 2, 2]), "dodge");
  assert.equal(kind([B(40), H(0), H(0), B(40)], [2, 2, 2, 2]), "even");              // 平均多 5、平均失去 5
  assert.equal(kind([B(40), H(0), H(0), B(40)], [null, null, null, null]), "evenbad");
  for (let s = 0; s < 300; s++) { const G = R.startWave(R.newGame({ seed: "rv" + s })); while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.inside.filter((i) => G.flips === 1 + ((s + i * 5) % 12))); } const r = R.review(G.log[0], 0); assert.ok(r.kind && r.n > 0 && Number.isFinite(r.up)); }
});
test("平分與零頭：除不盡進零頭，同時出場的人平分零頭，再除不盡的留著", () => {
  const G = run([B(11), B(7), B(3), H(0), H(0)], [1, 1, 2, null]);
  // 11÷4＝2 餘 3；兩人出場各拿 2+1，零頭剩 1；7÷2＝3 餘 1；第三人 2+3+2＝7
  eq(G.bank, [3, 3, 7, 0]);
});
test("崩盤：同種第二張，在場帳面歸零、這種警訊永久少一張", () => {
  const G = run([B(20), H(2), H(1), H(2)], [2, null, null, null]);
  eq(G.bank, [5, 0, 0, 0]); eq(G.haz, [3, 3, 2, 3, 3]); eq(G.crash, { type: 2, at: 4, hit: [1, 2, 3] });
});
test("紀念品：單獨出場才拿得到；兩人一起出場拿不到；波結束沒拿走就消失", () => {
  eq(run([Rl(0), B(4), H(0), H(0)], [2, null, null, null]).bank, [6, 0, 0, 0]);
  const G = run([Rl(0), B(4), H(0), H(0)], [2, 2, null, null]);
  eq(G.bank, [1, 1, 0, 0]); eq(G.vanished.map((r) => r.era), [0]);
});
test("紀念品：沒翻到的留到下一波，翻到沒人拿的不再出現，拿走的不再出現", () => {
  for (let s = 0; s < 60; s++) {
    const G = R.newGame({ seed: "relic" + s }); const gone = new Set();
    for (let w = 0; w < 5; w++) {
      R.startWave(G); const inDeck = G.order.filter((c) => c.k === "r").map((c) => c.era);
      assert.ok(inDeck.includes(w)); for (const e of inDeck) assert.ok(!gone.has(e));
      eq([...inDeck].sort(), [...Array(w + 1).keys()].filter((e) => !gone.has(e)));
      while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.flips === 6 + w ? [s % 4] : []); }
      for (const c of G.order.slice(0, G.flips)) if (c.k === "r") gone.add(c.era);
    }
  }
});
test("停利單：帳面到了自動出場，和同一刻選出場的人一起算零頭", () => {
  const G = run([B(42), B(3), H(0), H(0)], [null, 1, null, null], [10]);
  eq(G.bank, [11, 11, 0, 0]);  // 42÷4＝10 餘 2，兩人各分 1
  eq(G.log[0].events[0].stops, [0]);
});
test("牌堆翻完：在場的人一起出場、平分零頭，不拿紀念品", () => {
  const G = run([B(9), Rl(0)], [null, null, null, null]);
  eq(G.bank, [2, 2, 2, 2]); assert.equal(G.crash, null);
});
test("同分：並列第一都算贏", () => eq(R.winners([5, 9, 9, 1]), [1, 2]));
test("亂數：同一個種子結果相同，和呼叫順序無關", () => {
  const G = () => R.startWave(R.newGame({ seed: 7 })); eq(G().order, G().order);
  const g = G(); R.flip(g); R.flip(g);
  const once = [1, 2, 3].map((i) => decide(g, i, AGENTS.k, "k" + i)), back = [3, 2, 1].map((i) => decide(g, i, AGENTS.k, "k" + i)).reverse();
  eq(once, back);
});
test("老K 不看真正的牌序：只換剩餘牌的順序，決定不變", () => {
  for (let s = 0; s < 40; s++) {
    const g = R.startWave(R.newGame({ seed: "peek" + s })); let n = 0;
    while (!g.over && n < 5) {
      const a = decide(g, 0, AGENTS.k, "k"), o = g.order;
      g.order = [...o.slice(0, g.flips), ...o.slice(g.flips).reverse()]; assert.equal(decide(g, 0, AGENTS.k, "k"), a); g.order = o;
      R.flip(g); if (!g.over) R.resolve(g, []); n++;
    }
  }
});
test("事後最佳：和真的在那一張出場的結果相同，而且是最大的", () => {
  for (let s = 0; s < 80; s++) {
    const mk = (k) => { const G = R.startWave(R.newGame({ seed: "best" + s })); while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.inside.filter((i) => (i === 0 ? G.flips === k : G.flips === 2 + ((s + i * 3) % 7)))); } return G; };
    const w = mk(null).log[0], b = R.best(w, 0); let max = 0;
    for (let k = 1; k < w.order.length; k++) { const t = mk(k).bank[0]; assert.equal(R.takeAt(w.order, 4, 0, w.exits, k), t, `種子 ${s} 第 ${k} 張`); max = Math.max(max, t); }
    assert.equal(b.take, max);
  }
});

// ── 教學 5 關：和定稿 01-numbers §8 的表逐格核對 ──
const TAKE = [[5, 8, 6, 9], [5, 3, 7, 6, 17], [4, 10, 15, 15, 12], [3, 14, 19, 19, 26, 11, 12], [null, null, null, null, 22, 21]];
const ODDS = [[0, 0, 7.1, 7.4], [0, 6.9, 7.1, 14.8, 15.4], [0, 0, 0, 7.4, 7.7], [0, 0, 0, 7.4, 7.7, 16, 16.7], [0, 0, 7.1, 7.4, 7.7, 16]];
LESSONS.forEach((L, i) => {
  const go = (k, stop = null) => run(L.cards, [k, ...L.bots.map((b) => b[1])], [stop]);
  test(`教學第 ${i + 1} 關：每個出場點與崩盤率`, () => {
    TAKE[i].forEach((v, j) => { if (v !== null) assert.equal(go(j + 1).bank[0], v, `第 ${j + 1} 張`); });
    assert.equal(go(null).bank[0], 0); assert.equal(go(null).crash.at, L.cards.length);
    eq(ODDS[i].map((_, j) => +(lessonOdds(L, j + 1) * 100).toFixed(1)), ODDS[i]);
  });
});
test("教學第 5 關：每個停利單設定值", () => {
  const L = LESSONS[4];
  for (const [s, v] of [[5, 10], [10, 16], [15, 16], [20, 22], [21, 22], [22, 0], [25, 0], [30, 0]]) assert.equal(run(L.cards, [null, ...L.bots.map((b) => b[1])], [s]).bank[0], v, `停利 ${s}`);
});
test("三桌各跑 200 局：分數不為負、每波都結束", () => {
  for (const ids of Object.values(TABLES)) for (let s = 0; s < 200; s++) {
    const who = ["an", ...ids], G = R.newGame({ seed: "x" + s });
    for (let w = 0; w < 5; w++) { R.startWave(G); while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.inside.filter((i) => decide(G, i, AGENTS[who[i]], who[i] + i))); } }
    assert.equal(G.log.length, 5); assert.ok(G.bank.every((b) => b >= 0 && Number.isInteger(b)));
    G.log.forEach((w) => w.took.forEach((t, i) => assert.ok(t >= 0 && (w.exits[i] !== null || t === 0))));
  }
});

test("結算挑句子：任何出場點都不會壞（帳面 0 點就出場時沒有觀念句）", () => {
  const w = run([H(0), B(8), H(0)], [1, null, null, null]).log[0]; assert.equal(concept(w, 0, { used: [], terms: [], sign: "", relic: "" }), null);
  for (let s = 0; s < 400; s++) for (const at of [1, 2, 3, 5, 8, null]) {
    const G = R.startWave(R.newGame({ seed: "c" + s })); while (!G.over) { R.flip(G); if (!G.over) R.resolve(G, G.inside.filter((i) => (i ? G.flips >= i * 3 + (s % 4) : at === G.flips))); }
    verdict(G.log[0], 0); const c = concept(G.log[0], 0, { used: [], terms: [], sign: "x", relic: "y" }); assert.ok(c === null || c.id);
  }
});

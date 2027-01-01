// 牌桌規則測試：node --test scripts/deal.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/bubble-deal.js";
import * as S2 from "../web/bubble-share.js";
const S = Array.from({ length: 800 }, (_, i) => `t${i}`);
const play = (seed, f, each = () => 0) => { const G = R.newGame(seed); while (G.wave < G.waves - 1) { R.open(G); while (!G.W.over) { const n = G.W.in.length, h0 = G.W.held, e = R.flip(G); each(G, e, n, h0); if (!G.W.over) R.choose(G, G.W.in.includes(0) && f(G)); } } return G; };
test("第一張一定是好消息；好消息由在場的人平分", () => { for (const s of S) play(s, (G) => G.W.held > 14, (G, e, n, h0) => { if (G.W.i === 1) assert.ok(e.v); if (e.v) assert.equal(G.W.held, h0 + Math.floor(e.v / n)); }); });
test("同一種警訊第一次亮燈、第二次才崩盤；不同種不會崩盤", () => { for (const s of S) { let lit = new Set(), w = -1; play(s, () => false, (G, e) => { if (G.wave !== w) { w = G.wave; lit = new Set(); } if (e.h === undefined) return assert.ok(!e.crash); assert.equal(e.crash, lit.has(e.h)); lit.add(e.h); }); } });
test("崩盤時還在場的人這一波拿 0；出場的人收下的不會再變", () => { for (const s of S) { const G = R.newGame(s); while (G.wave < G.waves - 1) { const b = [...G.bank], W = R.open(G); while (!W.over) { R.flip(G); if (!W.over) R.choose(G, W.in.includes(0) && W.held > 20); } for (const p of [0, 1, 2, 3]) assert.equal(G.bank[p] - b[p], W.out[p]?.x || 0); } } });
test("一直抱的人一定拿 0 點，除非沒崩盤", () => { for (const s of S) { const G = play(s, () => false); assert.equal(G.bank[0], 0); } });
test("對手只看檯面：同樣的局面、換掉還沒翻的牌順序，選擇不變", () => { for (const s of S.slice(0, 200)) { const a = R.newGame(s), b = R.newGame(s); R.open(a); R.open(b); b.W.deck = [b.W.deck[0], ...b.W.deck.slice(1).reverse()]; R.flip(a); R.flip(b); assert.deepEqual(R.choose(a, false), R.choose(b, false)); } });
const decks = (s, f, ghost = null) => { const G = R.newGame(s), out = []; G.ghost = ghost; while (G.wave < G.waves - 1) { R.open(G); out.push(JSON.stringify(G.W.deck)); while (!G.W.over) { R.flip(G); if (!G.W.over) R.choose(G, G.W.in.includes(0) && f(G)); } } return [out, G]; };
test("同一個種子三波的牌永遠一樣，不管誰怎麼選", () => { for (const s of S) { const a = decks(s, () => true)[0]; assert.deepEqual(decks(s, () => false)[0], a); assert.deepEqual(decks(s, (G) => G.W.held > 12, [1, 1, 1])[0], a); } });
test("上一波會崩的那種警訊，下一波少一張", () => { for (const s of S.slice(0, 200)) { const [d] = decks(s, () => true); d.forEach((t, i) => assert.equal(JSON.parse(t).length, R.GOOD.length + R.KINDS * R.COPIES - i)); } });
test("戰帖：朋友照他當時的張數走，抱到崩盤的也一樣", () => { for (const s of S) { const [, A] = decks(s, (G) => G.W.held * R.lit(G) > 40), at = S2.times(A), [, B] = decks(s, () => false, at); assert.deepEqual(S2.times(B, 3), at); B.log.forEach((o, w) => assert.equal(!!o[3].crash, at[w] === 0)); } });
test("挑戰連結來回一致；亂改的連結不會被當成挑戰", () => {
  const [, G] = decks("abc1234", (g) => g.W.held > 12), u = new URL(S2.link("https://x.test/bubble.html", G, " 小明 ")), c = S2.decode(u.searchParams.get("f"), u.searchParams.get("n")); assert.deepEqual(c, { seed: "abc1234", at: S2.times(G), name: "小明" });
  for (const f of [null, "", "1-abc", "2-abc-1-1-1", "1-ABC-1-1-1", "1-a<b-1-1-1", "1-abc-1-1-99", "1-abc-1-1", "1-abc-1-1-1-1", "1-abcdefghijklm-1-1-1", "1-abc--1-1-1"]) assert.equal(S2.decode(f, ""), null, String(f));
  assert.equal(S2.clean('<img src=x onerror=alert(1)>'), "img sr"); assert.equal(S2.clean("&\"'`\u202e\u200b"), ""); assert.equal(S2.clean(null), ""); assert.equal([...S2.clean("一二三四五六七八")].length, 6);
});
test("發出去的連結不能失效：規則版本 1 的牌固定不變（這條壞了，就把 bubble-share.js 的 VER 加 1）", () => { assert.equal(R.rngOf(decks("pin", () => true)[0].join("|"))(), 0.514213808812201); });
test("事後看的最高點數不會比實際收下的少；同種子結果相同", () => { for (const s of S) { const G = play(s, (g) => g.W.held > 12), o = G.W.out[0]; if (!o.crash) assert.ok(R.best(G) >= o.x, `${s} ${R.best(G)} ${o.x}`); } assert.deepEqual(play("a", (G) => G.W.held > 9).bank, play("a", (G) => G.W.held > 9).bank); });
test("練習波：照著教就收下 10 點，沒走的老K、阿凡歸零", () => { const G = R.practice(); R.flip(G); assert.equal(G.W.held, 2); R.choose(G, false); R.flip(G); assert.deepEqual(R.choose(G, false), [1]); R.flip(G); assert.equal(G.W.held, 10); assert.deepEqual(R.choose(G, true), [0]); assert.ok(R.flip(G).crash); assert.deepEqual(G.bank, [10, 2, 0, 0]); });
test("每局由種子抽三位不同的對手，七位都會上場；練習波固定原本三位", () => { const seen = new Set(); for (const s of S) { const c = R.newGame(s).cast; assert.equal(new Set(c).size, 3); c.forEach((x) => { assert.ok(R.CAST.includes(x)); seen.add(x); }); assert.deepEqual(R.newGame(s).cast, c); } assert.equal(seen.size, 7); assert.deepEqual(R.practice().cast, ["an", "k", "fan"]); });
test("個性和名字下面寫的一樣：阿樂從不先走、阿衡第三盞燈才走、小反在別人剛走時幾乎不走", () => { let g = 0, n = 0; for (const s of S) { const G = R.newGame(s, 3, ["le", "heng", "anti"]); while (G.wave < 2) { R.open(G); while (!G.W.over) { R.flip(G); if (G.W.over) break; const left = G.W.left.at(-1)?.length, k = R.lit(G), was = [...G.W.in], go = R.choose(G, false); assert.ok(!go.includes(1)); if (was.includes(2)) assert.equal(go.includes(2), k >= 3); if (left && was.includes(3) && was.length > 1) { n++; g += go.includes(3); } } } } assert.ok(g / n < .08); });

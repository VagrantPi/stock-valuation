// 規則與解題器的單元測試：node --test games/yueyuetou/scripts/rules.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../web/yue-rules.js";
import * as L from "../web/yue-learn.js";
import { jobsOf, metWant, metAll } from "../web/yue-jobs.js";
import { solve, planMoves, applyStep, solutionSig } from "../web/yue-solver.js";

const LV = JSON.parse(readFileSync(new URL("../web/yue/levels.json", import.meta.url)));
const g = (t) => { const seen = {}; return t.split(" ").map((f) => { seen[f] = (seen[f] || 0) + 1; return f + " ab"[seen[f]]; }); };
const why = (t) => R.checkGroup(g(t)).why, ok = (t) => R.checkGroup(g(t)).ok;
const B = (board, hand, ice) => { const all = g([...board, hand].join(" ")); let i = 0; const cut = (t) => t.split(" ").map(() => all[i++]); return R.newBoard({ board: board.map(cut), hand: cut(hand), ice }); };
const faces = (P) => P.board.map((x) => x.t.map(R.face).join(" "));

test("牌組：106 張、每張編號不重複", () => { const d = R.deck(); assert.equal(d.length, 106); assert.equal(new Set(d).size, 106); });
test("順子：同公會連號 3 張以上，1 不接 13", () => {
  assert.ok(ok("s1 s2 s3")); assert.ok(ok("c11 c12 c13")); assert.ok(ok("s1 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 s12 s13"));
  assert.equal(why("s1 s2"), "few"); assert.equal(why("s1 f2 s3"), "suit"); assert.equal(why("s1 s2 s4"), "seq"); assert.equal(why("s12 s13 s1"), "wrap"); assert.equal(why("s13 s1 s2"), "wrap");
});
test("同數群：公會不重複、最多 4 張", () => {
  assert.ok(ok("s7 f7 m7")); assert.ok(ok("s7 f7 m7 c7")); assert.equal(why("s7 f7 s7"), "dup"); assert.equal(why("s7 s7 s7"), "dup"); assert.equal(why("s7 f7 m7 c7 J"), "many"); assert.equal(why("s7 f7 m7 c10"), "mix"); assert.equal(why("m2 c3 m4"), "suit");
});
test("金幣補位：代表的牌、點數、不能當 13 後面的 1", () => {
  const c = R.checkGroup(g("m6 J m8")); assert.deepEqual(c.as[1], { s: "m", n: 7 }); assert.equal(c.pts, 21);
  assert.equal(R.checkGroup(g("s3 c3 J")).pts, 9); assert.equal(R.checkGroup(g("s3 c3 J")).as[2].s, null); assert.equal(R.checkGroup(g("s3 c3 m3 J")).as[3].s, "f");
  assert.ok(ok("J s2 s3")); assert.equal(ok("J s1 s2"), false); assert.equal(ok("s12 s13 J"), false); assert.ok(ok("J s12 s13")); assert.equal(ok("s7 f7 J J J"), false);
  assert.deepEqual(R.arrange(g("s12 s13 J")).map(R.face), ["J", "s12", "s13"]); assert.deepEqual(R.arrange(g("s4 J s2")).map(R.face), ["s2", "J", "s4"]);
});
test("放牌：順序放反會自動排好；從順子中間拿走會分成兩組；同數群不分", () => {
  const P = B(["f1 f2 f3 f4 f5 f6 f7", "s9 f9 m9 c9"], "s4 m4 s3");
  assert.equal(R.place(P, ["f4a"], { fresh: true }), null); assert.deepEqual(faces(P), ["f1 f2 f3", "f5 f6 f7", "s9 f9 m9 c9", "f4"]);
  R.place(P, ["f9a"], { fresh: true }); assert.ok(faces(P).includes("s9 m9 c9"));
  R.place(P, ["s4a"], { near: "f4a", side: "R" }); R.place(P, ["m4a"], { near: "f4a", side: "L" }); assert.ok(faces(P).includes("m4 f4 s4"));
  const Q = B(["m2 m3 m4"], "s2 s1 s3"); R.place(Q, ["s2a"], { fresh: true }); R.place(Q, ["s1a"], { near: "s2a", side: "R" }); R.place(Q, ["s3a"], { near: "s1a", side: "R" }); assert.equal(faces(Q)[1], "s1 s2 s3");
});
test("插入重複牌再拆開（第 8 關的做法）；拿走插入的牌會接回去", () => {
  const P = B(["f3 f4 f5 f6 f7 f8"], "f5"); R.place(P, ["f5b"], { near: "f4a", side: "R" }); assert.equal(R.submit(P).ok, false);
  R.takeBack(P, "f5b"); assert.deepEqual(faces(P), ["f3 f4 f5 f6 f7 f8"]);
  R.place(P, ["f5b"], { near: "f4a", side: "R" }); assert.equal(R.split(P, "f5a"), null); assert.deepEqual(faces(P), ["f3 f4 f5", "f5 f6 f7 f8"]); assert.ok(R.submit(P).ok);
});
test("收回手牌：桌上原本的牌不行", () => {
  const P = B(["s1 s2 s3"], "s4"); assert.equal(R.takeBack(P, "s1a"), "notmine"); R.place(P, ["s4a"], { near: "s3a", side: "R" }); assert.equal(R.takeBack(P, "s4a"), null); assert.deepEqual(P.hand, ["s4a"]);
});
test("破冰：桌面鎖住，29 點不夠、30 點可以", () => {
  const P = B(["f6 f7 f8"], "f3 f4 f5 s6 m6 c6", true);
  assert.equal(R.place(P, ["f5a"], { near: "f6a", side: "L" }), "ice"); assert.equal(R.place(P, ["f8a"], { fresh: true }), "ice"); assert.equal(R.split(P, "f7a"), "ice");
  R.place(P, ["f3a", "f4a", "f5a"], { fresh: true }); assert.equal(R.icePts(P), 12); assert.equal(R.submit(P).why, "ice");
  R.place(P, ["s6a", "m6a", "c6a"], { fresh: true }); assert.equal(R.icePts(P), 30); assert.ok(R.submit(P).ok);
  const Q = B([], "s9 s10 s11", true); Q.board = []; R.place(Q, ["s9a", "s10a", "s11a"], { fresh: true }); assert.ok(R.submit(Q).ok); assert.equal(R.submit(Q, 31).why, "ice");
  const N = B([], "s2 s3 s4 s5 f5 m5 c5", true); R.place(N, ["s2a", "s3a", "s4a"], { fresh: true }); R.place(N, ["s5a", "f5a", "m5a", "c5a"], { fresh: true }); assert.equal(R.icePts(N), 29); assert.equal(R.submit(N).why, "ice");
});
test("金幣：含金幣的組不能拆、只能加牌；換下要用對的牌，換下的要用掉", () => {
  const P = B(["m6 J m8", "s10 f10 c10"], "m7 s3 c3 m9");
  assert.equal(R.place(P, ["m6a"], { fresh: true }), "joker"); assert.equal(R.place(P, ["Ja"], { fresh: true }), "joker"); assert.equal(R.split(P, "m8a"), "joker"); assert.equal(R.place(P, ["s3a"], { near: "Ja", side: "L" }), "joker");
  assert.equal(R.place(P, ["m9a"], { near: "m8a", side: "R" }), null); assert.equal(R.takeBack(P, "m9a"), null);
  assert.equal(R.swap(P, "s3a", "Ja"), "noswap"); assert.equal(R.swap(P, "m7a", "Ja"), null); assert.deepEqual(P.hold, ["Ja"]); assert.equal(R.submit(P).why, "hold");
  R.place(P, ["s3a", "c3a", "Ja"], { fresh: true }); assert.deepEqual(P.hold, []); assert.equal(R.takeBack(P, "Ja"), null); assert.deepEqual(P.hold, ["Ja"]);
  R.place(P, ["Ja"], { near: "c3a", side: "R" }); assert.equal(R.submit(P).why, "hand"); R.place(P, ["m9a"], { near: "m8a", side: "R" }); assert.ok(R.submit(P).ok);
});
test("換下同數群的金幣：缺兩個公會時任一個都行，已有的公會不行", () => {
  const P = B(["s3 c3 J"], "m3 s3"); assert.equal(R.canSwap(P, "s3b", "Ja"), false); assert.equal(R.canSwap(P, "m3a", "Ja"), true);
});
test("上一步、整回合重來（重來也能撤回）", () => {
  const P = B(["s1 s2 s3"], "s4 s5"); R.place(P, ["s4a"], { near: "s3a", side: "R" }); R.place(P, ["s5a"], { near: "s4a", side: "R" });
  R.undo(P); assert.deepEqual(P.hand, ["s5a"]); assert.ok(R.reset(P)); assert.equal(P.hand.length, 2); assert.equal(R.reset(P), false); R.undo(P); assert.deepEqual(P.hand, ["s5a"]); R.undo(P); assert.equal(R.undo(P), false);
});
test("沒有真的改變的動作不佔「上一步」", () => { const P = B(["s1 s2 s3"], "s4"); assert.equal(R.place(P, ["s3a"], { near: "s2a", side: "R" }), "same"); assert.equal(P.hist.length, 0); });

test("解題器：小盤面和暴力法一致", () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const brute = (ts) => { const out = new Set(); const rec = (left, gs) => { if (!left.length) { out.add(solutionSig(gs)); return; } const [t, ...o] = left; for (let m = 0; m < 1 << o.length; m++) { const c = [t, ...o.filter((_, i) => m >> i & 1)]; if (c.length < 3) continue; const a = R.arrange([...c].sort((x, y) => R.isJoker(x) - R.isJoker(y) || R.numOf(x) - R.numOf(y))); if (R.checkGroup(a).ok) rec(o.filter((_, i) => !(m >> i & 1)), [...gs, a]); } }; rec(ts, []); return out; };
  let some = 0;
  for (let k = 0; k < 250; k++) {
    const pool = R.deck().filter((t) => !R.isJoker(t) && R.numOf(t) <= 4), hand = []; while (hand.length < 9) { const t = pool.splice(rnd(pool.length), 1)[0]; hand.push(t); }
    if (k % 2) hand[8] = "Ja";
    const a = brute(hand), b = new Set(solve({ board: [], hand }, { ms: 5000 }).solutions.map((s) => s.sig));
    assert.deepEqual([...b].sort(), [...a].sort()); if (a.size) some++;
  }
  assert.ok(some > 10, `有解的盤面太少：${some}`);
});
for (const lv of LV) test(`第 ${lv.n} 關：有解、最少動 ${lv.moved} 組、文件的解法排得出來${lv.n <= 4 ? "、唯一解" : ""}`, () => {
  const r = solve(lv); assert.equal(r.timeout, false); assert.ok(r.solutions.length); assert.equal(r.min, lv.moved);
  if (lv.n <= 4) assert.ok(r.unique);
  const has = (s) => lv.solution.every((x) => s.groups.some((y) => solutionSig([y]) === [...x].sort().join(" ")));
  const doc = r.solutions.find(has); assert.ok(doc, "文件的解法不在解題器的答案裡");
  const steps = planMoves(lv, doc.groups); assert.ok(steps, "排不出步驟");
  const P = R.newBoard(lv); for (const s of steps) assert.equal(applyStep(P, s), null); assert.ok(R.submit(P).ok);
});

const QS = JSON.parse(readFileSync(new URL("../web/yue/questions.json", import.meta.url)));
test("出題：洗牌後正解不變、四個位置都會出現", () => {
  for (const q of QS) { const at = [0, 0, 0, 0]; for (let i = 0; i < 400; i++) { const d = L.deal(q); assert.equal(d.opts[d.a], q.opts[q.a]); assert.deepEqual([...d.opts].sort(), [...q.opts].sort()); at[d.a]++; } assert.ok(at.every((n) => n > 50), at.join()); }
});
test("出題：本章題輪完才重複；答錯的會回來、答對就移除", () => {
  for (const lv of [1, 2, 3, 4, 5, 6, 7, 8]) { const log = {}, n = QS.filter((q) => q.lv === lv).length, ids = Array.from({ length: n }, () => { const q = L.pickMain(QS, log, lv); assert.equal(q.lv, lv); L.record(log, q.id, true); return q.id; }); assert.equal(new Set(ids).size, n); }
  const log = {}; L.record(log, "lv01-b", false); for (let i = 0; i < 20; i++) assert.equal(L.pickReview(QS, log, 3, "lv03-a").id, "lv01-b"); L.record(log, "lv01-b", true);
  for (let i = 0; i < 50; i++) { assert.ok(L.pickReview(QS, log, 3, "lv03-a").lv < 3); const q = L.pickReview(QS, {}, 1, "lv01-a"); assert.ok(q.lv === 1 && q.id !== "lv01-a"); }
  L.record(log, "lv04-a", false); assert.notEqual(L.pickReview(QS, log, 2, "lv02-b").id, "lv04-a");  // 還沒學到的章不拿來複習
});
test("小實驗的計算", () => {
  assert.equal(L.longest([1, 1, 0, 1, 1, 1]), 3); assert.equal(L.longest([0, 0, 0, 0, 0, 0]), 0); assert.equal(L.longest([1, 1, 1, 1, 1, 1]), 6);
  const once = new Set(); for (let i = 0; i < 6; i++) { const r = L.buy(L.PRICES, i); once.add(r.once); assert.equal(r.each, 18); } assert.deepEqual([...once].sort((a, b) => a - b), [12, 18, 24]);
  assert.deepEqual(L.seasons({ s: 8, f: 0, m: 0, c: 0 }, ["f", "s", "c", "m"]), [0, 8, 0, 0]);
  assert.deepEqual(L.pay(5, [2, 3]), { rows: [{ fund: 2, plan: 0 }, { fund: 3, plan: 0 }], left: 0, plan: 5, took: 0 }); assert.equal(L.pay(3, [2, 3]).took, 2); assert.equal(L.pay(0, [2, 3]).plan, 5); assert.equal(L.pay(10, [2, 3]).plan, 0);
});

// ───────── 公會開工與委託（SPEC §4b）─────────
const XT = JSON.parse(readFileSync(new URL("../web/yue/story.json", import.meta.url))).extra;
const J = (...gs) => jobsOf(g(gs.join(" ")).reduce((a, t) => { if (a.n[a.i] === a.g[a.i]?.length) a.i++; (a.g[a.i] ||= []).push(t); if (a.g[a.i].length === a.n[a.i]) a.i++; return a; }, { i: 0, g: [], n: gs.map((x) => x.split(" ").length) }).g);
test("開工：合法的組才開工，順子算長度、同數群算公會；金幣能確定代表誰才算", () => {
  assert.deepEqual(J("s1 s2 s3 s4", "f5 f6", "s7 m7 c7").map(({ key, ...x }) => x), [{ kind: "run", suit: "s", n: 4 }, { kind: "set", suits: ["s", "m", "c"], num: 7 }]);
  assert.deepEqual(J("m6 J m8")[0].suit, "m"); assert.deepEqual(J("s3 c3 J")[0].suits, ["s", "c"]); assert.deepEqual(J("s3 c3 m3 J")[0].suits, ["s", "f", "m", "c"]);
});
test("四個公會對稱：互換公會，開工結果只換人", () => {
  const next = { s: "f", f: "m", m: "c", c: "s" }, turn = (t) => next[t[0]] + t.slice(1), order = (a) => ["s", "f", "m", "c"].filter((x) => a.includes(x));
  for (const l of LV) { const a = l.board.filter((b) => !b.some(R.isJoker)), p = jobsOf(a), q = jobsOf(a.map((b) => b.map(turn))); assert.deepEqual(q.map((j) => [j.kind, j.n, j.kind === "run" ? j.suit : j.suits]), p.map((j) => [j.kind, j.n, j.kind === "run" ? next[j.suit] : order(j.suits.map((s) => next[s]))])); }
});
for (const n of [5, 6, 7, 8]) test(`第 ${n} 關：加上委託只剩一種解，而且就是文件的解法；開局還沒全做到`, () => {
  const lv = LV[n - 1], fit = solve(lv).solutions.filter((s) => metAll(jobsOf(s.groups), lv.stages[0])); assert.equal(fit.length, 1);
  assert.ok(lv.solution.every((x) => fit[0].groups.some((y) => solutionSig([y]) === [...x].sort().join(" ")))); assert.equal(metAll(jobsOf(lv.board), lv.stages[0]), false);
});
test("委託：拆掉就取消", () => { const P = B(["s2 s3 s4"], "s5"); const w = { run: "s", n: 3 }; assert.ok(metWant(jobsOf(P.board.map((x) => x.t)), w)); R.place(P, ["s4a"], { fresh: true }); assert.equal(metWant(jobsOf(P.board.map((x) => x.t)), w), false); });
test("加場：只有兩種排法，正好是前後兩段委託；從第一段排得到第二段", () => {
  const r = solve(XT); assert.equal(r.solutions.length, 2); const [a, b] = XT.stages.map((w) => r.solutions.filter((s) => metAll(jobsOf(s.groups), w))); assert.equal(a.length, 1); assert.equal(b.length, 1); assert.notEqual(a[0], b[0]);
  const mid = { board: a[0].groups, hand: [] }, steps = planMoves(mid, b[0].groups), P = R.newBoard(XT); assert.ok(steps);
  for (const s of planMoves(XT, a[0].groups)) assert.equal(applyStep(P, s), null); for (const s of steps) assert.equal(applyStep(P, s), null);
  assert.ok(metAll(jobsOf(P.board.map((x) => x.t)), XT.stages[1])); assert.ok(R.submit(P).ok);
});
test("小實驗 8：比例跑掉", () => {
  assert.deepEqual(L.drift({ s: 4, f: 2, m: 2, c: 2 }, "s", "f"), { s: 7, f: 1, m: 2, c: 2 }); assert.deepEqual(L.share({ s: 4, f: 2, m: 2, c: 2 }), { s: 40, f: 20, m: 20, c: 20 }); assert.equal(L.share(L.drift({ s: 10, f: 0, m: 0, c: 0 }, "s")).s, 100);
});

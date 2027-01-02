// 解題器：列舉「桌面＋手牌」能分成哪些合法牌組，並算出要動幾組桌上的牌組。純計算，規則見 yue-rules.js。
// 「動」的定義（設計文件 01 §2）：原本同組的牌最後沒有全部留在同一組，或金幣被換下。接頭尾、補第 4 張不算動。
import { SUITS, isJoker, suitOf, numOf, face, checkGroup, newBoard, place, swap, submit } from "./yue-rules.js?v=202701021437";

const sig = (gs) => gs.map((g) => [...g].map(face).sort().join(" ")).sort().join("|");

/** 把 tiles 分成合法牌組的所有方法。cb(groups) 回傳 true 就停。keep：含金幣而不能拆的組（要整組留著）。 */
function partitions(tiles, keep, cb, deadline) {
  const left = new Set(tiles), nat = tiles.filter((t) => !isJoker(t)).sort((a, b) => numOf(a) - numOf(b) || SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)));
  const by = {}; for (const t of nat) (by[face(t)] ||= []).push(t);
  const jokers = tiles.filter(isJoker), out = [];
  const lockOf = {}; for (const k of keep) for (const t of k) lockOf[t] = k;
  const legal = (g) => g.every((t) => { const k = lockOf[t]; if (!k) return true; if (!k.every((x) => g.includes(x))) return false; const at = g.indexOf(k[0]); return checkGroup(g).kind === "set" || k.every((x, i) => g[at + i] === x); });
  const free = (f) => (by[f] || []).filter((t) => left.has(t));
  function* cands(t) {  // t 是剩下最小的牌：它一定是所在順子裡最小的真牌，或在同數群裡
    const s = suitOf(t), n = numOf(t), jk = jokers.filter((j) => left.has(j));
    function* run(g, next, js) {  // g 已排好、下一格是 next
      if (g.length >= 3) yield g;
      if (next > 13) return;
      for (const x of free(s + next)) yield* run([...g, x], next + 1, js);
      for (const j of js) yield* run([...g, j], next + 1, js.filter((x) => x !== j));
    }
    yield* run([t], n + 1, jk);
    for (const j of jk) if (n > 1) { const js = jk.filter((x) => x !== j); yield* run([j, t], n + 1, js); for (const j2 of js) if (n > 2) yield* run([j2, j, t], n + 1, []); }
    const others = SUITS.filter((x) => x !== s);
    function* set(g, i, js) {
      if (g.length >= 3) yield g;
      if (g.length === 4) return;
      for (let k = i; k < 3; k++) for (const x of free(others[k] + n)) yield* set([...g, x], k + 1, js);
      for (const j of js) yield* set([...g, j], 3, js.filter((x) => x !== j));
    }
    yield* set([t], 0, jk);
  }
  const rec = () => {
    if (deadline && Date.now() > deadline) return true;
    const t = nat.find((x) => left.has(x));
    if (!t) return left.size === 0 && cb(out.map((g) => [...g])) === true;
    for (const g of cands(t)) {
      if (!legal(g)) continue;
      for (const x of g) left.delete(x);
      out.push(g);
      const stop = rec();
      out.pop(); for (const x of g) left.add(x);
      if (stop) return true;
    }
    return false;
  };
  return rec();
}

/** 這個解法動了哪幾組桌上的牌組（回傳原本的組序號）。 */
export const movedGroups = (board, sol) => board.flatMap((b, i) => (sol.some((g) => b.every((t) => g.includes(t))) ? [] : [i]));

/**
 * 解一個盤面。回傳 { solutions: [{ groups, moved, sig }], min, unique, timeout }；同樣牌面的解只留動最少組的那個。
 * 破冰（ice）：桌面不能動，手牌自己要分得完，而且總和 ≥ 30。
 */
export function solve(lv, { ms = 2000, max = 5000 } = {}) {
  const t0 = Date.now(), deadline = t0 + ms, best = new Map();
  const add = (gs) => { const m = movedGroups(lv.board, gs), k = sig(gs), old = best.get(k); if (!old || m.length < old.moved.length) best.set(k, { groups: gs, moved: m, sig: k }); return best.size >= max; };
  let timeout = false;
  if (lv.ice) {
    timeout = partitions(lv.hand, [], (gs) => (gs.reduce((a, g) => a + checkGroup(g).pts, 0) >= 30 ? add([...lv.board.map((b) => [...b]), ...gs]) : false), deadline);
  } else {
    // 含金幣的組：每組分「留著」和「換下金幣」兩種情況；換下的前提是手上有金幣代表的那張牌
    const jg = lv.board.filter((b) => b.some(isJoker));
    const tryAll = (i, keep) => {
      if (i === jg.length) { timeout = partitions([...lv.board.flat(), ...lv.hand], keep, add, deadline) || timeout; return; }
      tryAll(i + 1, [...keep, jg[i]]);
      const P = newBoard({ board: [jg[i]], hand: lv.hand });
      for (const j of jg[i].filter(isJoker)) for (const h of lv.hand) if (swap(P, h, j) === null) { tryAll(i + 1, keep); return; }
    };
    tryAll(0, []);
  }
  const solutions = [...best.values()].sort((a, b) => a.moved.length - b.moved.length);
  return { solutions, min: solutions[0]?.moved.length ?? null, unique: solutions.length === 1, timeout, ms: Date.now() - t0 };
}

/**
 * 從開局排到解法 groups 的一步一步：回傳每一步 { ids, to, swap }（給解法示範用）；排不出來回傳 null。
 * 做法：每個目標組挑桌上重疊最多的組當底，其餘的牌依序接上去；沒有底的開新組。
 */
export function planMoves(lv, groups) {
  const P = newBoard(lv), steps = [];
  const jk = lv.board.flat().filter(isJoker);
  const goal = groups.map((g) => [...g]);
  for (const j of jk) {  // 先處理要換下的金幣
    const b = lv.board.find((x) => x.includes(j)), home = goal.find((g) => g.includes(j));
    if (b.every((t) => home.includes(t))) continue;
    const c = checkGroup(b).as[b.indexOf(j)];
    const h = P.hand.find((t) => !isJoker(t) && numOf(t) === c.n && (c.s ? suitOf(t) === c.s : true) && swap(P, t, j) === null);
    if (!h) return null;
    steps.push({ ids: [h], swap: j });
  }
  // 每個目標組的「底」：開局時重疊最多的桌上組；一段連續的牌才能當底
  const used = new Set(), base = new Map();
  const pairs = goal.flatMap((g, i) => P.board.map((b) => ({ i, b: b.t.join(), keep: b.t.filter((t) => g.includes(t)) }))).filter((x) => x.keep.length).sort((a, b) => b.keep.length - a.keep.length);
  for (const p of pairs) if (!base.has(p.i) && !used.has(p.b)) { base.set(p.i, p.keep); used.add(p.b); }
  // 中間抽走一張後左右兩段都可以當底（自動分成兩組）
  for (const p of pairs) if (!base.has(p.i) && p.keep.length === goal[p.i].length) base.set(p.i, p.keep);
  const order = goal.map((g, i) => i).sort((a, b) => (base.has(a) ? 1 : 0) - (base.has(b) ? 1 : 0));  // 先開新組（把牌從桌上拿走），再補其他組
  for (const i of order) {
    const g = goal[i]; let here = base.get(i) || null;
    if (!here) { const seed = g.find((t) => P.hand.includes(t)) || g[0]; if (place(P, [seed], { fresh: true })) return null; steps.push({ ids: [seed], to: { fresh: true } }); here = [seed]; }
    const done = new Set(here);
    while (done.size < g.length) {
      const k = g.findIndex((t, x) => !done.has(t) && (done.has(g[x - 1]) || done.has(g[x + 1])));
      if (k < 0) return null;
      const to = done.has(g[k - 1]) ? { near: g[k - 1], side: "R" } : { near: g[k + 1], side: "L" };
      if (place(P, [g[k]], to)) return null;
      steps.push({ ids: [g[k]], to }); done.add(g[k]);
    }
  }
  return submit(P).ok ? steps : null;
}
/** 照一步操作盤面 P（示範用）。 */
export const applyStep = (P, st) => (st.swap ? swap(P, st.ids[0], st.swap) : place(P, st.ids, st.to));
export { sig as solutionSig };

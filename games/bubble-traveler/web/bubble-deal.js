/** 規則：純計算，不碰畫面、不讀時間、不用 Math.random。規格見 ../SPEC.md。
 *  翻一張牌 → 好消息由在場的人平分（記著，還沒收下）；同一種警訊第二次就崩盤，在場的人這一波歸零 → 大家同時選續抱或出場。 */
/** 亂數只看傳進來的鍵（種子、波、角色），和呼叫順序無關：同一個種子每次都一樣。 */
export function rngOf(...keys) {
  let h = 2166136261;
  for (const c of keys.join("|")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const GOOD = [8, 8, 8, 12, 12, 12, 16, 16, 24, 24, 32, 32], KINDS = 5, COPIES = 3;
/** 大買家：翻出來就留在桌上，只有一個人出場時那個人多拿這些點；兩人以上同時走，誰都拿不到，繼續留著。（大家一起賣，就賣不到好價。） */
export const SCOOP = { n: 2, v: 15 };
const MEAN = GOOD.reduce((a, b) => a + b, 0) / GOOD.length;
/** 對手七人，每局由種子抽三位坐 1–3 號位；座位 0 是玩家。an 小安容易怕、k 老K會算、fan 阿凡愛跟風、le 阿樂從不先走、mei 梅姐賺了就走、anti 小反唱反調、heng 阿衡只看警訊。 */
export const CAST = ["an", "k", "fan", "le", "mei", "anti", "heng"];
/** 六關的同桌，由好應付到難；最後一關（現在）隨機抽。七個人都會出場。難度依 deal_sim.mjs 的各桌勝率排。 */
export const TABLES = [["an", "fan", "le"], ["fan", "mei", "anti"], ["an", "mei", "heng"], ["k", "le", "anti"], ["k", "fan", "heng"], null];
/** 桌上有大買家時，每個人每一張搶著走的機會；沒列的人不為所動。 */
export const WANT = { an: .3, k: .45, fan: .15, mei: .75, anti: .3 };
const draw3 = (seed) => { const r = rngOf(seed, "cast"), a = [...CAST]; return [0, 1, 2].map(() => a.splice(Math.floor(r() * a.length), 1)[0]); };
export const newGame = (seed, waves = 3, cast = draw3(seed)) => ({ seed, cast, waves, wave: -1, bank: [0, 0, 0, 0], copies: Array(KINDS).fill(COPIES), W: null, log: [], ghost: null });
/** 這副牌照順序翻下去，會崩在哪一種警訊。 */
const doom = (d) => { const s = new Set(); for (const c of d) if (c.h !== undefined) { if (s.has(c.h)) return c.h; s.add(c.h); } return null; };
/** 開一波：第一張一定是好消息。上一波那副牌會崩在哪一種，下一波就少一張；只看牌、不看有沒有人走光，所以同一個種子三波的牌永遠一樣（挑戰連結靠這個）。 */
export function open(G) {
  if (G.W) { const h = doom(G.W.deck); if (h !== null) G.copies[h]--; } G.wave++; const r = rngOf(G.seed, "deal", G.wave), d = [...GOOD.map((v) => ({ v })), ...G.copies.flatMap((n, h) => Array.from({ length: n }, () => ({ h }))), ...Array.from({ length: SCOOP.n }, () => ({ s: 1 }))];
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } const f = d.findIndex((c) => c.v); [d[0], d[f]] = [d[f], d[0]];
  G.W = { r, deck: d, i: 0, in: [0, 1, 2, 3], held: 0, pot: 0, got: null, lit: Array(KINDS).fill(false), crash: null, over: false, out: [null, null, null, null], left: [], hist: [], mood: [0, 1, 2, 3].map((p) => rngOf(G.seed, "mood", G.wave, p)()) }; return G.W;
}
/** 新手練習：固定五張牌。好消息 → 警訊亮燈（小安走）→ 好消息、人少分得多 → 大買家（只有你走，獨得）→ 同一種警訊再來，崩盤。 */
export function practice() { const G = newGame("practice", 1, ["an", "k", "fan"]), W = open(G); W.deck = [{ v: 8 }, { h: 1 }, { v: 24 }, { s: 1 }, { h: 1 }]; W.plan = [0, 2, 99, 99]; return G; }
/** 翻一張。回傳 {v, h, share, crash}。 */
export function flip(G) {
  const W = G.W, c = W.deck[W.i++]; let share = 0; if (c.s) W.pot += SCOOP.v; else if (c.v) { share = Math.floor(c.v / W.in.length); W.held += share; } else if (W.lit[c.h]) { W.crash = c.h; W.over = true; W.lost = W.held; for (const p of W.in) W.out[p] = { x: 0, at: W.i, k: lamps(W), crash: true }; G.log[G.wave] = W.out; } else W.lit[c.h] = true;
  const e = { ...c, share, crash: W.crash !== null, held: W.held, pot: W.pot, n: W.in.length }; W.hist.push(e); return e;
}
/** 下一張崩盤的機會。 */
export const risk = (G) => { const W = G.W, rest = W.deck.slice(W.i); return rest.length ? rest.filter((c) => c.h !== undefined && W.lit[c.h]).length / rest.length : 1; };
const lamps = (W) => W.lit.filter(Boolean).length;
/** 對手只看檯面上看得到的：亮幾盞燈、記著幾點、上一張誰走了。朋友的戰帖坐 3 號位，照他當時第幾張走；0＝抱到崩盤。 */
export function bot(G, p) {
  if (G.W.plan) return G.W.i >= G.W.plan[p]; if (p === 3 && G.ghost) { const t = G.ghost[G.wave]; return t > 0 && G.W.i >= t; } const W = G.W, k = lamps(W), n = W.in.length, m = W.mood[p], r = rngOf(G.seed, "bot", G.wave, W.i, p)();
  const gone = W.left.at(-1)?.length || 0;
  // 桌上有大買家：想搶的人會搶。阿樂、阿衡不為所動；梅姐最積極。
  if (W.pot && rngOf(G.seed, "pot", G.wave, W.i, p)() < (WANT[G.cast[p - 1]] ?? 0)) return true;
  switch (G.cast[p - 1]) {
    case "an": return W.held >= 9 + m * 9 || r < [0, .1, .3, .55, .8, 1][k];
    case "k": { const q = risk(G), gain = (1 - q) * .5 * MEAN / Math.max(1, n - .5); return q * W.held > gain * (.6 + m); }
    case "fan": return gone ? r < .35 + .2 * gone : r < [.02, .03, .08, .3, .6, 1][k];
    case "le": return false;
    case "mei": return W.held >= 10 + m * 6 || r < .06 * k;
    case "anti": return n === 1 ? r < .15 + .1 * k : gone ? r < .03 : W.i > 1 && r < .1 + .1 * k;
    case "heng": return k >= 3;
  }
}
/** 大家同時亮出選擇。me：玩家要不要出場。回傳這次走的座位。 */
export function choose(G, me) {
  const W = G.W, go = W.in.filter((p) => (p ? bot(G, p) : me)), s = go.length === 1 ? W.pot : 0; W.got = s ? { p: go[0], x: s } : null; W.pot -= s; for (const p of go) { W.out[p] = { x: W.held + s, s, at: W.i, k: lamps(W), after: !!W.left.at(-1)?.length }; G.bank[p] += W.held + s; } W.in = W.in.filter((p) => !go.includes(p)); W.left.push(go); if (!W.in.length || W.i >= W.deck.length) { W.over = true; for (const p of W.in) W.out[p] = { x: 0, at: W.i, k: lamps(W), crash: true }; G.log[G.wave] = W.out; } return go;
}
export const lit = (G) => lamps(G.W);
/** 名次：同分並列。 */
export const rank = (G, p = 0) => 1 + G.bank.filter((b) => b > G.bank[p]).length;
/** 事後看：你走了以後，同一副牌、還在場的人裡如果多一個你，崩盤前最多能記到幾點。 */
export function best(G) {
  const W = G.W, lamp = {}; let h = 0;
  for (let i = 0; i < W.deck.length; i++) { const c = W.deck[i]; if (c.s) continue; if (c.v) h += Math.floor(c.v / (1 + [1, 2, 3].filter((p) => !W.out[p] || W.out[p].at > i).length)); else if (lamp[c.h]) break; else lamp[c.h] = 1; }
  return h;
}

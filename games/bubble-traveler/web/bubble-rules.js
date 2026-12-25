/** 泡沫時光旅人：規則引擎。純計算，不碰畫面、不讀時間、不用 Math.random。規格見 ../SPEC.md。
 *  一波的推進：startWave → （flip → resolve）重複，直到 G.over。畫面、測試、模擬共用同一份。
 *  牌：{k:"b",v:點數} 利多、{k:"h",v:0–4} 警訊、{k:"r",v:點數,era:0–4} 紀念品。 */
export const BULLS = [3, 5, 6, 7, 9, 11, 13, 14, 15, 18, 19, 22, 23, 26, 31];
export const RELICS = [5, 7, 9, 11, 13];
export const HAZ = ["talk", "newbies", "detached", "leverage", "policy"];
export const WAVES = 5, HAZ_COPIES = 3;
/** 每一站的主角警訊（多 1 張），同時多 1 張 BONUS 點的利多：只加警訊的話，普通桌的勝率會掉 4 個百分點。 */
export const FOCUS = [2, 1, 3, 0, 4], BONUS = 20;
export const STOP = { min: 5, max: 60, prefill: 20 };
export const SCALE = BULLS.reduce((a, b) => a + b, 0) / 123;  // 機器人門檻用原版尺度寫，乘上這個

/** 亂數只看傳進來的鍵（種子、波、張數、角色），和呼叫順序無關：同一個種子每次都一樣。 */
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
export function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const sum = (a) => a.reduce((x, y) => x + y, 0);

/** fixed：教學用固定牌序，[[牌…]…]，第 i 波用第 i 組；n 人數。 */
export const newGame = ({ seed, n = 4, fixed = null, waves = WAVES }) => ({
  seed, n, fixed, waves, wave: -1, bank: Array(n).fill(0), haz: Array(HAZ.length).fill(HAZ_COPIES),
  relics: [], won: Array.from({ length: n }, () => []), log: [], over: true,
});

/** 這波的整副牌（還沒洗）。 */
export const composition = (haz, relics) => [
  ...BULLS.map((v) => ({ k: "b", v })), ...haz.flatMap((c, h) => Array.from({ length: c }, () => ({ k: "h", v: h }))), ...relics.map((r) => ({ k: "r", ...r })),
];

/** 這一站每種警訊有幾張（含主角警訊多的那張）。教學用固定牌序，沒有主角。 */
const copiesOf = (G) => G.haz.map((c, h) => c + (!G.fixed && FOCUS[G.wave] === h ? 1 : 0));

/** stops：每個人的停利單（數字或 null）。 */
export function startWave(G, stops = []) {
  G.wave++;
  if (!G.fixed) G.relics.push({ era: G.wave, v: RELICS[G.wave] });
  G.copies = copiesOf(G);
  G.order = G.fixed ? G.fixed[G.wave].slice() : shuffle([...composition(G.copies, G.relics), { k: "b", v: BONUS }], rngOf(G.seed, G.wave, "deck"));
  Object.assign(G, { flips: 0, inside: [...Array(G.n).keys()], gains: Array(G.n).fill(0), pot: 0, path: [], seen: Array(HAZ.length).fill(0), over: false, crash: null, justLit: false });
  G.stops = Array.from({ length: G.n }, (_, i) => stops[i] ?? null);
  G.w = { exits: Array(G.n).fill(null), took: Array(G.n).fill(0), peak: Array(G.n).fill(0), solo: null, crash: null, start: G.bank.slice(), events: [], asks: [] };
  return G;
}

/** 翻一張。回傳 {card, each, crash, last}；崩盤或翻完時這波已結束（G.over）。 */
export function flip(G) {
  const card = G.order[G.flips++], ev = { card, n: G.flips, each: 0, crash: false, last: false };
  G.justLit = false;
  if (card.k === "b") {
    ev.each = Math.floor(card.v / G.inside.length); ev.rest = card.v - ev.each * G.inside.length; G.pot += ev.rest;
    for (const i of G.inside) { G.gains[i] += ev.each; G.w.peak[i] = Math.max(G.w.peak[i], G.gains[i]); }
  } else if (card.k === "h") {
    if (++G.seen[card.v] === 2) {
      ev.crash = true; ev.hit = G.inside.slice(); ev.lost = G.inside.map((i) => G.gains[i]);
      G.crash = G.w.crash = { type: card.v, at: G.flips, hit: ev.hit };
      G.haz[card.v]--; for (const i of G.inside) G.gains[i] = 0;
      endWave(G); return ev;
    }
    G.justLit = true;
  } else G.path.push(card);
  if (G.flips === G.order.length) { ev.last = true; ev.exit = leave(G, G.inside.slice(), true); endWave(G); }
  return ev;
}

export const stopHit = (G, i) => G.stops[i] !== null && G.gains[i] >= G.stops[i];

/** 同時亮出決定：outs＝要出場的人（停利單到了的人自動加入）。 */
export function resolve(G, outs) {
  G.w.asks.push({ n: G.flips, inside: G.inside.slice(), sure: G.inside.map((i) => exitMin(G, i)) });
  const L = G.inside.filter((i) => outs.includes(i) || stopHit(G, i));
  const ev = L.length ? leave(G, L) : { who: [], each: 0, relics: [] };
  if (!G.inside.length) endWave(G);
  return ev;
}

function leave(G, L, end = false) {
  const each = Math.floor(G.pot / L.length); G.pot -= each * L.length;
  const relics = L.length === 1 && !end ? G.path : [];
  for (const i of L) {
    G.w.took[i] = G.gains[i] + each + (relics.length ? sum(relics.map((r) => r.v)) : 0);
    G.bank[i] += G.w.took[i]; G.w.exits[i] = G.flips;
  }
  if (relics.length) { G.won[L[0]].push(...relics); G.relics = G.relics.filter((r) => !relics.some((x) => x.era === r.era)); G.path = []; G.w.solo = { who: L[0], relics }; }
  G.inside = G.inside.filter((i) => !L.includes(i));
  const ev = { who: L, each, relics, at: G.flips, gains: L.map((i) => G.gains[i]), stops: L.filter((i) => stopHit(G, i)) };
  G.w.events.push(ev);
  return ev;
}

function endWave(G) {
  G.over = true;
  G.vanished = G.path; G.relics = G.relics.filter((r) => !G.path.some((x) => x.era === r.era));
  G.log.push({ ...G.w, wave: G.wave, order: G.order, flips: G.flips, gone: G.path, bank: G.bank.slice(), stops: G.stops, lit: G.seen.slice() });
}

/** 還沒翻的牌有哪些（排好序，看不出順序）。畫面上看得到的牌就推得出來，不是偷看。 */
const rank = { b: 0, h: 1, r: 2 };
export const remaining = (G) => G.order.slice(G.flips).sort((a, b) => rank[a.k] - rank[b.k] || a.v - b.v);

/** 現在出場至少拿到多少：零頭照「大家一起走」算；只剩自己時，零頭和紀念品全拿。 */
export function exitMin(G, i) {
  const n = G.inside.length;
  return G.gains[i] + Math.floor(G.pot / n) + (n === 1 ? sum(G.path.map((r) => r.v)) : 0);
}

/** 還沒翻的牌分三類：好消息、會崩盤（亮過的那幾種警訊）、沒事（第一張警訊、紀念品）。left：剩下的牌；seen：每種警訊亮過幾張。 */
export function outlook(left, seen) {
  const good = left.filter((c) => c.k === "b").length, crash = left.filter((c) => c.k === "h" && seen[c.v] === 1).length;
  return { n: left.length, good, crash, safe: left.length - good - crash };
}

/** 判斷回顧：這波每次決定時，「再看一張」平均多拿 up、平均失去 down（只看下一張的簡化算法）。
 *  lean：1 留著划算、-1 走比較划算、0 差不多。kind：
 *  出場 → lucky 前面冒過險但沒事／good 走得有理／early 走早了／dodge 走得保守但剛好躲過／even 都說得通；崩盤 → paid 冒險／unlucky 判斷合理／evenbad 都說得通。 */
export function review(w, me) {
  const A = w.asks.filter((a) => a.inside.includes(me)).map((a) => {
    const seen = {}; for (const c of w.order.slice(0, a.n)) if (c.k === "h") seen[c.v] = (seen[c.v] || 0) + 1;
    const left = w.order.slice(a.n), o = outlook(left, seen), x = a.sure[a.inside.indexOf(me)];
    const up = left.reduce((s, c) => s + (c.k === "b" ? Math.floor(c.v / a.inside.length) : 0), 0) / o.n, down = (o.crash / o.n) * x;
    return { at: a.n, out: w.exits[me] === a.n, x, ...o, up, down, lean: Math.abs(up - down) <= .2 * Math.max(up, down) ? 0 : up > down ? 1 : -1 };
  });
  const risky = A.filter((a) => !a.out && a.lean < 0), last = A.at(-1);
  if (w.exits[me] === null) return { ...last, kind: { 1: "unlucky", 0: "evenbad", "-1": "paid" }[last.lean], risky: risky.length };
  if (risky.length) return { ...risky.reduce((p, q) => (q.down - q.up > p.down - p.up ? q : p)), kind: "lucky", risky: risky.length };
  const dodge = w.exits[me] + 1 === crashAt(w.order);  // 走了之後下一張就崩盤：不說「走早了」
  return { ...last, kind: { 1: !last.out ? "good" : dodge ? "dodge" : "early", 0: "even", "-1": "good" }[last.lean], risky: 0 };
}

/** 下一張崩盤的機率。 */
export function crashChance(G) {
  const left = G.order.slice(G.flips);
  return left.length ? left.filter((c) => c.k === "h" && G.seen[c.v] === 1).length / left.length : 0;
}

/** 其他人的出場時機不變，我在第 k 張之後出場會拿到多少（k 超過最後一張＝沒出場）。 */
export function takeAt(order, n, me, exits, k) {
  let inside = [...Array(n).keys()], pot = 0, path = 0; const g = Array(n).fill(0), seen = {}, ex = exits.slice(); ex[me] = k;
  for (let j = 1; j <= order.length; j++) {
    const c = order[j - 1];
    if (c.k === "b") { const u = Math.floor(c.v / inside.length); pot += c.v - u * inside.length; for (const i of inside) g[i] += u; }
    else if (c.k === "h") { if ((seen[c.v] = (seen[c.v] || 0) + 1) === 2) return 0; }
    else path += c.v;
    if (j === order.length) break;                 // 翻完：在場的人一起出場，不拿紀念品
    const L = inside.filter((i) => ex[i] === j);
    if (L.length) {
      const each = Math.floor(pot / L.length); pot -= each * L.length;
      if (L.includes(me)) return g[me] + each + (L.length === 1 ? path : 0);
      if (L.length === 1) path = 0;
      inside = inside.filter((i) => !L.includes(i));
    }
  }
  return g[me] + Math.floor(pot / inside.length);
}
export function crashAt(order) {
  const seen = {};
  for (let j = 0; j < order.length; j++) if (order[j].k === "h" && (seen[order[j].v] = (seen[order[j].v] || 0) + 1) === 2) return j + 1;
  return null;
}
/** 事後最佳出場點：{at, take, crash}。同分取最早的一張。 */
export function best(w, me) {
  const crash = crashAt(w.order), end = crash ? crash - 1 : w.order.length; let at = 1, take = -1;
  for (let k = 1; k <= end; k++) { const t = takeAt(w.order, w.exits.length, me, w.exits, k); if (t > take) { take = t; at = k; } }
  return { at, take: Math.max(0, take), crash };
}
export const winners = (bank) => { const m = Math.max(...bank); return bank.flatMap((b, i) => (b === m ? [i] : [])); };
/** 我一直不出場的話，每一張翻完時的帳面（崩盤那張是 0）。 */
export function holdSeries(order, n, me, exits) {
  let inside = [...Array(n).keys()], g = 0; const seen = {}, out = [];
  for (let j = 1; j <= order.length; j++) {
    const c = order[j - 1];
    if (c.k === "b") g += Math.floor(c.v / inside.length);
    else if (c.k === "h" && (seen[c.v] = (seen[c.v] || 0) + 1) === 2) { out.push(0); break; }
    out.push(g); inside = inside.filter((i) => i === me || exits[i] !== j);
  }
  return out;
}
/** 翻完第 j 張後：亮了幾種警訊、下一張崩盤的機率。order 要是整副牌。 */
export function riskAt(order, j) {
  const seen = {}; for (const c of order.slice(0, j)) if (c.k === "h") seen[c.v] = (seen[c.v] || 0) + 1;
  const left = order.slice(j);
  return { lit: Object.keys(seen).length, p: left.length ? left.filter((c) => c.k === "h" && seen[c.v] === 1).length / left.length : 0 };
}

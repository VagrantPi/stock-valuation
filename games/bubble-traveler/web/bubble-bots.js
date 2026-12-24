/** 泡沫時光旅人：對手。純計算。門檻用原版尺度寫，內部乘 SCALE。
 *  對手只看公開資訊：帳面、帳戶、亮過的警訊、還沒翻的牌「有哪些」（不知道順序）。 */
import { BULLS, SCALE, rngOf, shuffle, remaining, stopHit } from "./bubble-rules.js";

export const AGENTS = {
  an: { type: "simple", lo: 3, hi: 9, warn: 2, panic: .35, eps: .08 },                       // 小安
  heng: { type: "simple", lo: 8, hi: 11, warn: 3, drop: 1, endgame: true },                  // 阿衡
  k: { type: "k", oppT: 11, risk: 0, tilt: .1 },                                             // 老K
  mei: { type: "simple", lo: 2, hi: 6, warn: 1, panic: .3, eps: .05 },                       // 梅姐
  fan: { type: "simple", lo: 5, hi: 12, warn: 2, panic: .2, eps: .03 },                      // 阿凡
  le: { type: "simple", lo: 14, hi: 28, panic: .05, eps: .02 },                              // 阿樂
};
export const TABLES = { easy: ["an", "mei", "fan"], mid: ["heng", "an", "fan"], hard: ["k", "heng", "le"] };

/** 這個人這一刻要不要出場（true＝出場）。a：參數；key：角色代號，亂數用。 */
export function decide(G, me, a, key) {
  if (stopHit(G, me)) return true;
  const r = rngOf(G.seed, G.wave, G.flips, key);
  if (a.timeout && G.wave >= 1 && r() < a.timeout) return false;
  if (a.type === "simple") return simple(G, me, a, r, key);
  if (a.type === "stop") return false;
  const d = kbot(G, me, a, r);
  return a.err && r() < a.err ? !d : d;
}

function simple(G, me, a, r, key) {
  const g = G.gains[me], lit = G.seen.filter(Boolean).length;
  if (a.endgame && G.wave === G.waves - 1) {
    const out = Math.max(-1, ...G.bank.filter((_, j) => !G.inside.includes(j)));
    if (G.bank[me] + g + Math.floor(G.pot / G.inside.length) <= out) return false;
  }
  if (a.panic && G.justLit && g > 0 && r() < a.panic) return true;
  if (a.eps && r() < a.eps) return true;
  const T = (a.lo + (a.hi - a.lo) * rngOf(G.seed, G.wave, "T", key)()) * SCALE - (a.drop || 0) * SCALE * lit;
  const want = (g >= T && (g > 0 || G.pot > 0 || G.path.length > 0)) || (a.warn != null && lit >= a.warn && (g > 0 || G.pot > 0));
  return want && !(a.hold && r() < a.hold);
}

const SAMPLES = 24, KMAX = 8, NOISE = .25;
/** 把剩下的牌重洗 24 次，試算「再抱 k 張就走」，k＝0 最好才出場。 */
function kbot(G, me, a, r) {
  const relic = G.path.reduce((s, c) => s + c.v, 0);
  if (!G.gains[me] && !G.pot && !relic) return false;
  const deck = remaining(G), last = G.wave === G.waves - 1, others = G.inside.filter((j) => j !== me);
  const res = Array.from({ length: KMAX + 1 }, () => []), win = Array(KMAX + 1).fill(0), Ts = Array(G.n).fill(0), got = Array(G.n);
  for (let s = 0; s < SAMPLES; s++) {
    shuffle(deck, r);
    for (const j of others) Ts[j] = Math.max(1, a.oppT * SCALE * (1 + NOISE * (2 * r() - 1)));
    for (let k = 0; k <= KMAX; k++) {
      got.fill(0); rollout(G, me, k, deck, Ts, relic, got); res[k].push(got[me]);
      if (last) {
        const mine = G.bank[me] + got[me]; let top = -1;
        for (let j = 0; j < G.n; j++) if (j !== me) top = Math.max(top, G.bank[j] + got[j]);
        win[k] += mine > top ? 1 : mine === top ? .5 : 0;
      }
    }
  }
  const total = res.map((x) => x.reduce((p, q) => p + q, 0));
  if (last) return total.every((t, k) => win[0] > win[k] || (win[0] === win[k] && total[0] >= t));
  const top = Math.max(...G.bank.filter((_, j) => j !== me)), unit = BULLS.reduce((p, q) => p + q, 0) / G.n * .4 + 1;
  const lam = Math.max(0, a.risk - a.tilt * ((top - G.bank[me]) / unit) * (G.wave + 1) / G.waves);
  const score = res.map((x, k) => { const m = total[k] / SAMPLES; return m - lam * Math.sqrt(x.reduce((p, q) => p + (q - m) ** 2, 0) / SAMPLES); });
  return score.every((v) => score[0] >= v);
}

function rollout(G, me, k, deck, Ts, relics, got) {
  let inside = G.inside.slice(), pot = G.pot; const g = G.gains.slice(), seen = G.seen.slice();
  const step = (mine) => {
    const L = inside.filter((j) => (j === me ? mine : g[j] >= Ts[j]));
    if (!L.length) return;
    const each = Math.floor(pot / L.length); pot -= each * L.length;
    for (const j of L) got[j] = g[j] + each;
    if (L.length === 1 && relics) { got[L[0]] += relics; relics = 0; }
    inside = inside.filter((j) => !L.includes(j));
  };
  step(k === 0);
  for (let i = 0; i < deck.length && inside.length; i++) {
    const c = deck[i];
    if (c.k === "b") { const u = Math.floor(c.v / inside.length); pot += c.v - u * inside.length; for (const j of inside) g[j] += u; }
    else if (c.k === "h") { if (++seen[c.v] >= 2) return; }   // 崩盤：還在場的人這波拿 0
    else relics += c.v;
    step(i + 1 >= k);
  }
  for (const j of inside) got[j] = g[j] + Math.floor(pot / inside.length);
}

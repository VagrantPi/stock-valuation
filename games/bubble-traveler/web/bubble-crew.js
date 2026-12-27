/** 船員版的規則（2026-12-27）：走勢不排好，由船下推船的人現場決定；帶 500 點一趟一趟飛，付不出船票就結束。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0.05 節。
 *  船高＝推船的人數。來一個人升一點，走一個人掉一點；人太少就墜落。三種人走的理由不同：
 *  0 賺就跑：賺到自己要的就走。1 借錢的：從高點掉一點就被迫走，一起走就垮。2 跟風的：看到別人走就跟著走。 */
import { rngOf } from "./bubble-rules.js";
export const DT = .05, RUN = 1.7, START = 500, BOXES = 5;
export const C = { n0: 12, floor: 7, up: .072, pool: [4, 36], rate: [.87, 1.82], mom: .3, tide: [.02, 2.9], turn: [2, 6.25], past: .56, near: .15, first: [.5, 1.6], take: [.1, 1], cut: [.16, .26], herd: [3, 5], bored: [5.7, 12.7], wait: [.25, 1.3], fee: 40, grow: 1.35, swan: [0, .08, .13] };
/** 第 trip 趟（從 0 起）的船：三種人的比例每趟重抽，越後面借錢的和跟風的越多。第 1 趟只有賺就跑的，第 2 趟才有借錢的，第 3 趟才有跟風的。 */
export function ship(seed, trip = 0) {
  const r = rngOf(seed, "crew", trip), of = ([a, b]) => a + r() * (b - a), bad = Math.min(1, trip / 7), w = [.25 + r(), trip < 1 ? 0 : (.1 + .5 * bad) * (.2 + 1.8 * r()), trip < 2 ? 0 : (.15 + .35 * bad) * (.2 + 1.8 * r())], sum = w[0] + w[1] + w[2], mix = w.map((x) => x / sum);
  const S = { seed, trip, r, of, mix, t: 0, l: 0, hi: 0, hiT: 0, men: [], run: [], log: [], line: [100], pool: Math.round(of(C.pool)), rate: of(C.rate), next: .4, tide: of(C.first), turn: of(C.turn), id: 0, over: false, swan: false, dark: r() < C.swan[Math.min(C.swan.length - 1, trip)] ? 4 + r() * 16 : null };
  for (let i = 0; i < C.n0; i++) { const m = man(S); m.l -= r() * Math.min(C.past, Math.max(0, m.take - C.near)); S.men.push(m); } return S;  // 開局的人早就上來了，有人已經賺了一些
}
function man(S) { const u = S.r(), k = u < S.mix[0] ? 0 : u < S.mix[0] + S.mix[1] ? 1 : 2; return { id: S.id++, k, l: S.l, hi: S.l, take: S.of(C.take), cut: S.of(C.cut), herd: Math.round(S.of(C.herd)), bored: S.of(C.bored), wait: S.of(C.wait), go: null }; }
export const price = (S) => 100 * Math.exp(S.l);
/** 走一格。log 記下每個走掉的人 {t, k 哪種人, why}。 */
export function step(S) {
  if (S.over) return; S.t += DT; const { t } = S;
  if (S.dark !== null && t >= S.dark) { S.over = S.swan = true; return; }
  const ago = S.line[Math.max(0, S.line.length - 1 - Math.round(2 / DT))], mom = Math.log(price(S) / ago) / C.up;  // 兩秒內淨增幾個人
  if (t >= S.turn) { S.tide = S.of(C.tide); S.turn = t + S.of(C.turn); }  // 人潮有起伏，所以中途會跌又回來
  if (t >= S.next && S.pool > 0) { const v = S.rate * S.tide * Math.max(.15, Math.min(2.2, 1 + mom * C.mom * .5)); S.pool--; S.run.push({ ...man(S), x: t + RUN }); S.next = t + (.4 + S.r() * 1.2) / v; }
  for (const m of S.run.filter((q) => q.x <= t)) { S.run.splice(S.run.indexOf(m), 1); S.l += C.up; m.l = m.hi = S.l; S.men.push(m); }
  if (S.l > S.hi + 1e-9) { S.hi = S.l; S.hiT = t; }
  const out = S.log.filter((q) => q.t > t - 1.6).length;
  for (const m of S.men) { m.hi = Math.max(m.hi, S.l); if (m.go !== null) continue;
    const why = m.k === 0 && S.l - m.l >= m.take ? "take" : m.k === 1 && m.hi - S.l >= m.cut ? "loan" : m.k === 2 && out >= m.herd ? "herd" : t - S.hiT > m.bored ? "bored" : null; if (why) { m.go = t + m.wait; m.why = why; } }
  for (const m of S.men.filter((q) => q.go !== null && q.go <= t)) { S.men.splice(S.men.indexOf(m), 1); S.l -= C.up; S.log.push({ t, k: m.k, why: m.why }); }
  S.line.push(price(S)); if (S.men.length <= C.floor) S.over = true;
}
/** 這艘船怎麼垮的：看最高點以後走掉的人。swan／loan 借錢的人一起走／herd 跟著別人走／empty 該來的都來了／none 沒有人接手。 */
export function cause(S) { if (S.swan) return "swan"; const a = S.log.filter((q) => q.t > S.hiT), f = (w) => a.filter((q) => q.why === w).length / Math.max(1, a.length); return f("loan") >= .35 ? "loan" : f("herd") >= .35 ? "herd" : S.pool <= 0 ? "empty" : "none"; }
export const fee = (trip) => Math.round(C.fee * C.grow ** trip / 5) * 5;
export const newRun = (seed) => ({ seed, trip: 0, cash: START });
/** 付船票，剩下的錢分成 5 箱全部上船。 */
export function board(R) { R.cash -= fee(R.trip); return { box: R.cash / BOXES, n: BOXES, cash: 0, sold: [] }; }
export const worth = (B, S) => Math.round(B.box * price(S) / 100);
export function unload(B, S) { if (S.over || !B.n) return false; const x = worth(B, S); B.n--; B.cash += x; B.sold.push({ i: S.line.length - 1, x }); return true; }
/** 一趟結束：帶著收下的錢去下一趟；付不出下一張船票就結束。 */
export function land(R, B) { R.cash = Math.round(B.cash); R.trip++; return R.cash - fee(R.trip) >= 5; }

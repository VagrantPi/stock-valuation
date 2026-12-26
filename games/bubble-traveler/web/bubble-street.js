/** 街上版的規則（2026-12-26 第三版）：400 點本錢，可以買也可以賣，最多拿 3 份。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0 節。
 *  價錢分幾波漲，每波最後會跌一次；最後一次跌完就崩盤。每關有一個看得到的線索，分得出「休息」和「崩盤」：
 *  0＝想買的人快沒了；1＝借錢的人比想買的人多；2＝車站沒有人再走出來。 */
import { rngOf } from "./bubble-rules.js";
export const START = 100, CASH = 400, LOTS = 3;
/** waves 幾波；rise 一波漲幾拍；rest／last 休息前／崩盤前剩幾個想買的人；up 每拍漲幅（每局不同）。
 *  波數、漲幅每局差很多，價錢和時間本身看不出高點；星星只跟同一局的最佳成績比，不可改回固定點數（會一招通吃）。 */
export const STREETS = [
  { year: 1637, waves: [3, 5], rise: [6, 11], rest: [8, 10], last: [6, 6], hi: 11, up: [.035, .1] },
  { year: 1929, waves: [3, 5], rise: [6, 11], rest: [7, 9], last: [7, 9], up: [.035, .1] },
  { year: 1990, waves: [3, 5], rise: [6, 11], rest: [7, 9], last: [10, 11], hi: 10, up: [.035, .1] }];
export const STAR = [0, .35, .55];  // 一星＝有賺；二、三星＝賺到這局最多能賺的幾成
const MAXHAS = 18;

export const wants = (S) => S.people.filter((p) => p.st === "want");
export const holders = (S) => S.people.filter((p) => p.st === "has");
export const sellers = (S) => holders(S).length;
export const loans = (S) => S.people.filter((p) => p.st === "has" && p.loan).length;
const int = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));
function join(S, r, st = "want") {
  const used = new Set(S.people.map((p) => p.spot)), free = [...Array(40).keys()].filter((i) => !used.has(i)); if (!free.length) return null;
  const p = { id: S.next++, spot: free[Math.floor(r() * free.length)], st, loan: false }; S.people.push(p); return p;
}
const leave = (S, p) => { S.people.splice(S.people.indexOf(p), 1); return p.id; };
export function newStreet(seed, no) {
  const c = STREETS[no], r = rngOf(seed, "street", no), n = int(r, c.waves);
  const S = { seed, no, people: [], next: 0, price: START, line: [START], beat: 0, over: false, cash: CASH, hold: 0, log: [], up: c.up[0] + r() * (c.up[1] - c.up[0]), gate: 0, why: null, wave: 0, t: 0, phase: "rise" };
  S.plan = Array.from({ length: n }, (_, i) => ({ n: int(r, c.rise), hi: (c.hi || 8) + Math.floor(r() * 4), end: int(r, i === n - 1 ? c.last : c.rest) }));
  for (let i = 0; i < 8; i++) join(S, r); for (let i = 0; i < 4; i++) join(S, r, "has"); if (no === 2) S.gate = 2;
  return S;
}
/** 買賣都照畫面上的價錢立刻成交。買要有人在賣，賣要有人想買。 */
export const canBuy = (S) => !S.over && S.hold < LOTS && S.cash >= S.price && sellers(S) > 0;
export const canSell = (S) => !S.over && S.hold > 0 && wants(S).length > 0;
export function buy(S) { if (!canBuy(S)) return false; const h = holders(S); leave(S, h.find((p) => !p.loan) || h[0]); S.cash -= S.price; S.hold++; S.log.push({ k: "buy", x: S.price, i: S.beat }); return true; }
export function sell(S) { if (!canSell(S)) return false; wants(S)[0].st = "has"; S.cash += S.price; S.hold--; S.log.push({ k: "sell", x: S.price, i: S.beat }); return true; }

/** 走一拍。回傳 {dip 這拍大跌, out 被迫賣掉的借錢人數, crash}。 */
export function step(S) {
  if (S.over) return null; S.beat++;
  const c = STREETS[S.no], r = rngOf(S.seed, "beat", S.no, S.beat), o = { dip: false, out: 0, crash: false }, W = () => wants(S).length;
  const w = S.plan[S.wave], final = S.wave === S.plan.length - 1;
  const crash = () => { S.over = o.crash = true; wants(S).forEach((p) => { p.st = "has"; });  // 崩盤：沒有人想買，全都改成想賣
    S.why = ["empty", "loan", "gate"][S.no]; S.price = 0; S.lost = S.hold; S.line.push(0); return o; };
  const enter = (n) => { for (let i = 0; i < n; i++) join(S, r); };
  const trade = (n, loan = 0) => { for (let i = 0; i < n; i++) { const a = wants(S); if (!a.length) return; const p = a[Math.floor(r() * a.length)]; p.st = "has"; p.loan = i < loan; const h = holders(S).filter((q) => q !== p && !q.loan); if (sellers(S) > MAXHAS && h.length) leave(S, h[Math.floor(r() * h.length)]); } };
  const move = (k) => { S.price = Math.max(1, Math.round(S.price * k)); S.line.push(S.price); return o; };
  S.t++;
  if (final && !S.no && !W() && (S.phase === "fall" || S.t > w.n / 2)) return crash();  // 第 1 關：沒有人接手
  if (S.phase === "rise") {
    // 想買的人先變多再變少，最後剩 w.end 個
    const half = Math.ceil(w.n / 2), goal = S.t <= half ? w.hi : Math.round(w.hi + (w.end - w.hi) * Math.min(1, (S.t - half) / (w.n - half - (final && !S.no ? 2 : 0))));
    if (S.no === 2) {
      enter(S.gate); trade(Math.max(1, Math.min(4, W() - goal))); S.gate = final && S.t >= w.n - 1 ? 0 : 1 + Math.floor(r() * 3);
    } else {
      const b = 1 + (r() < .5), stop = final && S.t > half; if (!stop) enter(Math.max(0, Math.min(4, goal + b - W())));
      const L = loans(S), most = final ? (S.t > half ? 12 : 2) : w.end - 4;
      trade(stop && S.no === 1 ? (W() > w.end ? 2 : 1) : Math.max(b, Math.min(3, W() - goal)), S.no === 1 ? Math.max(0, most - L) : 0);
    }
    const k = S.t === 1 && S.wave ? 1.12 + r() * .08 : r() < .14 ? .96 : 1 + S.up * (.6 + r() * .8);
    if (S.t >= w.n && (!final || S.no !== 1 || loans(S) >= W())) { S.phase = "fall"; S.t = 0; }
    return move(k);
  }
  // 跌：第一拍大跌，接著停一兩拍；不是最後一波就會有新的一波
  if (S.t === 1) {
    o.dip = true; S.rest = 1 + Math.floor(r() * 2);
    if (S.no === 1) { const L = holders(S).filter((p) => p.loan); if (!final) { o.out = L.length; L.forEach((p) => leave(S, p)); trade(Math.max(0, Math.min(L.length, W() - 1))); } }
    else if (S.no === 2) { enter(S.gate); S.gate = final ? 0 : 1 + Math.floor(r() * 2); }
    else if (final) trade(1);
    for (const p of holders(S).filter((q) => !q.loan).slice(0, final ? 0 : 5)) if (sellers(S) > 5) leave(S, p);
    return move(.76 + r() * .1);
  }
  if (final && S.no && S.t > 1 + S.rest) return crash();
  if (S.no === 2) { enter(S.gate); trade(1); S.gate = final ? 0 : 1 + Math.floor(r() * 2); } else if (final) trade(1, S.no === 1 ? 1 : 0);
  if (!final && S.t > S.rest) { S.phase = "rise"; S.wave++; S.t = 0; }
  return move(.97 + r() * .05);
}
export const gain = (S) => S.cash - CASH;
/** 同一局事後看最多能賺幾點：最多 3 份、不借錢。 */
export function best(S) {
  let m = [CASH, ...Array(LOTS).fill(-1)];
  for (const p of S.line) { if (!p) continue;
    for (let h = LOTS; h > 0; h--) if (m[h] >= 0) m[h - 1] = Math.max(m[h - 1], m[h] + p);
    for (let h = 0; h < LOTS; h++) if (m[h] >= p) m[h + 1] = Math.max(m[h + 1], m[h] - p); }
  return m[0] - CASH;
}
/** 要賺幾點才有第 n 顆星。 */
export const need = (S, n) => Math.max(1, Math.ceil(best(S) * STAR[n - 1]));
/** 0＝沒過關，1–3 顆星。 */
export const stars = (S) => [1, 2, 3].filter((n) => gain(S) >= need(S, n)).length;

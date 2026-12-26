/** 街上版的規則（2026-12-26 第二版）：手上 3 份，在還賣得掉的時候賣。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0 節。
 *  三關各有一條規則，也就是那個年代崩盤的原因：0＝想買的人用完；1＝借錢的人遇到小跌被迫一起賣；2＝車站不再有人進場。 */
import { rngOf } from "./bubble-rules.js";
export const START = 100, LOTS = 3;
/** want 一開始想買的人；up 每成交一次的漲幅；loan 借錢的比例；dip 小跌的機率（平常、借錢的人比想買的人多以後）；flow 人潮持續幾拍；rush 人潮停了以後一拍至少賣幾份。
 *  每局的人數和漲幅差很多，所以價錢本身看不出高點在哪；沒有固定的過關點數，不然「漲到那個數就賣」會一招通吃。 */
export const STREETS = [
  { year: 1637, want: [11, 25], up: [1.06, 1.13] },
  { year: 1929, want: [21, 37], up: [1.045, 1.14], loan: [.5, 1], dip: [.12, .5] },
  { year: 1990, want: [7, 10], up: [1.025, 1.075], flow: [4, 12], rush: 3 }];
export const STAR = [.6, .7, .8];  // 平均賣價是最高價的幾成：一、二、三顆星

export function newStreet(seed, no) {
  const c = STREETS[no], r = rngOf(seed, "street", no), pick = ([a, b]) => a + Math.floor(r() * (b - a + 1)), n = pick(c.want);
  const S = { seed, no, people: [], price: START, top: START, line: [START], beat: 0, over: false, sold: [], pending: 0, q: c.loan ? c.loan[0] + r() * (c.loan[1] - c.loan[0]) : 0, flow: c.flow ? pick(c.flow) : 0, up: c.up[0] + r() * (c.up[1] - c.up[0]), gate: 0, why: null };
  for (let i = 0; i < n; i++) S.people.push({ id: i, st: "want", loan: false });
  if (S.flow) S.gate = 2; return S;
}
export const wants = (S) => S.people.filter((p) => p.st === "want");
export const sellers = (S) => S.people.filter((p) => p.st === "has").length;
export const loans = (S) => S.people.filter((p) => p.st === "has" && p.loan).length;
/** 喊賣一份：下一拍和別人搶買家，沒搶到會繼續喊。 */
export function ask(S) { if (S.over || S.sold.length + S.pending >= LOTS) return false; S.pending++; return true; }
/** 走一拍。回傳 {come 進場的人, buy 買走的人, me 向玩家買的人, dip 小跌, out 被迫賣掉離開的人, crash}。 */
export function step(S) {
  if (S.over) return null; S.beat++;
  const c = STREETS[S.no], r = rngOf(S.seed, "beat", S.no, S.beat), o = { come: [], buy: [], me: [], dip: false, out: [], crash: false };
  const crash = (why) => { S.over = o.crash = true; S.why = why; S.price = 0; S.line.push(0); return o; };
  const pool = wants(S).map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  if (!pool.length && !S.gate) return crash(["empty", loans(S) ? "loan" : "empty", "gate"][S.no]);
  const take = (p) => { p.st = "has"; p.loan = r() < S.q; return p.id; };
  // 小跌：借錢的人全部要賣；想買的人接不完就崩盤，接得完就換人拿著
  const L = S.people.filter((p) => p.st === "has" && p.loan);
  if (c.dip && S.beat > 2 && r() < c.dip[+(L.length >= pool.length)]) {
    o.dip = true; if (L.length >= pool.length) return crash(L.length ? "loan" : "empty");
    for (const p of L) { p.st = "gone"; o.out.push(p.id); o.buy.push(take(pool.shift())); }
    S.price = Math.round(S.price * .96);
  } else {
    const left = pool.length / S.people.length, most = left > .6 ? 1 : left > .35 ? 2 : 3, k = !c.flow ? 1 + Math.floor(r() * most) : S.flow > 0 ? 1 + (r() < .35) : c.rush + Math.floor(r() * 3);
    const turns = [...Array(k).fill(0), ...Array(S.pending).fill(1)].map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (const mine of turns) { const p = pool.shift(); if (!p) break; if (mine) { S.sold.push({ x: S.price, beat: S.beat }); S.pending--; o.me.push(take(p)); } else o.buy.push(take(p)); S.price = Math.round(S.price * S.up); }
  }
  // 車站：門口的人這一拍走出來，再決定下一批；門口空了就是真的沒有人再來（不做假警報，照提示賣要過得了關）
  if (c.flow) { for (let i = 0; i < S.gate; i++) { const id = S.people.length; S.people.push({ id, st: "want", loan: false }); o.come.push(id); } S.flow--; S.gate = S.flow > 0 ? 1 + Math.floor(r() * 3) : 0; }
  S.top = Math.max(S.top, S.price); S.line.push(S.price); return o;
}
export const total = (S) => S.sold.reduce((a, s) => a + s.x, 0);
/** 賣到最高價的幾成（0–1）；沒賣掉的那份算 0。 */
export const share = (S) => total(S) / LOTS / S.top;
/** 0＝沒過關，1–3 顆星。 */
export const stars = (S) => STAR.filter((x) => share(S) >= x).length;

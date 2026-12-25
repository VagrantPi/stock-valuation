/** 街上版的規則（2026-12-26）：手上一朵花，在街上還有人想買的時候賣掉。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 0 節。
 *  每一拍有幾個想買的人買走花，價錢就跳高；想買的人沒了，下一拍崩盤。 */
import { rngOf } from "./bubble-rules.js";
export const GOAL = 600, START = 100, UP = 1.1;
/** 三條街：want 一開始想買的人；late 後來才走進來的人（最少、最多）；shy 嘴上說想買、輪到時卻搖頭的人（最少、最多）。 */
export const STREETS = [{ want: 13, late: [0, 0], shy: [0, 0] }, { want: 9, late: [3, 8], shy: [0, 0] }, { want: 15, late: [0, 3], shy: [2, 5] }];

export function newStreet(seed, no) {
  const c = STREETS[no], r = rngOf(seed, "street", no), pick = ([a, b]) => a + Math.floor(r() * (b - a + 1)), late = pick(c.late), shy = pick(c.shy);
  const people = Array.from({ length: c.want + late }, (_, id) => ({ id, st: id < c.want ? "want" : "away", shy: false }));
  for (let i = 0; i < shy; i++) people[Math.floor(r() * c.want)].shy = true;
  return { seed, no, people, price: START, top: START, beat: 0, over: false, sold: null, missed: 0 };
}
export const wants = (S) => S.people.filter((p) => p.st === "want");
export const sellers = (S) => S.people.filter((p) => p.st === "has").length;
/** 走一拍。selling＝玩家正在喊賣。回傳這一拍發生的事：{come 走進來, buy 買走花, no 搖頭離開, me 玩家賣給誰, miss 被搶先, crash}。 */
export function step(S, selling = false) {
  if (S.over) return null; S.beat++;
  const r = rngOf(S.seed, "beat", S.no, S.beat), out = { come: [], buy: [], no: [], me: null, miss: false, crash: false };
  const pool = wants(S).map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  if (!pool.length) { S.over = out.crash = true; S.price = 0; return out; }
  // 越多人在賣，搶得越快：一拍賣給 1 個，後來變 1–2 個、1–3 個
  const left = pool.length / S.people.length, most = left > .6 ? 1 : left > .35 ? 2 : 3, k = 1 + Math.floor(r() * most);
  const turn = selling && !S.sold ? Math.floor(r() * (k + 1)) : -1;  // 玩家排在第幾個賣
  for (let i = 0; i < k + (turn >= 0 ? 1 : 0); i++) {
    let p; while ((p = pool.shift()) && p.shy) { p.st = "no"; out.no.push(p.id); }
    if (!p) { if (i <= turn) { out.miss = true; S.missed++; } break; }
    p.st = "has"; if (i === turn) { S.sold = { x: S.price, left: wants(S).length }; out.me = p.id; } else out.buy.push(p.id);
    S.price = Math.round(S.price * UP);
  }
  S.top = Math.max(S.top, S.price);
  // 還有人沒走進來：慢慢進來；街上空了就一定進來，不會有人在路上就崩盤
  const away = S.people.filter((p) => p.st === "away"); if (away.length && (r() < .6 || !wants(S).length)) for (const p of away.slice(0, 1 + Math.floor(r() * 2))) { p.st = "want"; out.come.push(p.id); }
  return out;
}
export const total = (list) => list.reduce((a, s) => a + (s.sold?.x ?? 0), 0);

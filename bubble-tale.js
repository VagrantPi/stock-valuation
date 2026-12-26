/** 故事版的規則：一站最多 6 天，每天漲一次價、問一個人、決定賣或等。純計算，不碰畫面、不用 Math.random。規格見 ../SPEC.md 第 1 節。
 *  崩盤前 1–2 天，買氣就先轉弱（weak）。三個人的話會反映有沒有轉弱，但不保證準；價錢本身看不出來。 */
import { rngOf } from "./bubble-rules.js";
export const TICKET = 200, DEBT = 60, DAYS = 6, START = 100;
/** 每個人說對的機率。 */
export const TRUST = { heng: .9, k: .85, an: .8 };
/** 崩盤日的機率：第 3、4、5、6 天早上，或第 6 天之後（7）。 */
const CRASH = [[3, .05], [4, .12], [5, .28], [6, .3], [7, .25]];
const BASE = [0, 128, 158, 190, 226, 272, 318], NOISE = [0, 6, 8, 12, 12, 10, 14];

/** first：第一次玩，崩盤日固定在第 5 天（2 月 3 日，和史實同一天），線索也都說對。 */
export function newTale({ seed, first = false }) {
  const r = rngOf(seed, "tale"); let x = r(), crash = 7;
  for (const [d, p] of CRASH) { if ((x -= p) < 0) { crash = d; break; } }
  if (first) crash = 5;
  const weak = first ? 4 : Math.max(2, crash - (r() < .5 ? 1 : 2));
  const price = BASE.map((b, d) => (d ? b + Math.round((rngOf(seed, "price", d)() * 2 - 1) * NOISE[d]) : START));
  return { seed, first, crash, weak, price, day: 1, asked: [], sold: null, over: false };
}
export const now = (T) => T.price[T.day];
/** 今天可以問誰：昨天問過的人今天不在。 */
export const around = (T) => Object.keys(TRUST).filter((w) => T.asked[T.day - 2]?.who !== w);
/** 問一個人。回傳 {who, weak 他透露的是不是轉弱, n 這個人這種話第幾次說（挑句子用）}。 */
export function askOne(T, who) {
  if (T.asked[T.day - 1] || !around(T).includes(who)) throw new Error("今天不能問這個人");
  const truth = T.day >= T.weak, right = T.first || rngOf(T.seed, "clue", T.day, who)() < TRUST[who], weak = right ? truth : !truth;
  const c = { who, weak, day: T.day, n: T.asked.filter((a) => a.who === who && a.weak === weak).length };
  T.asked.push(c); return c;
}
export function sell(T) { T.sold = { day: T.day, x: now(T) }; T.over = true; return T.sold; }
/** 再等一天。回傳有沒有崩盤。 */
export function wait(T) { T.day++; if (T.day >= T.crash) T.over = true; return T.over; }
/** 結局：crash 沒賣掉、early 不夠買船票、ticket 夠買船票、extra 還多得出 60 點可以幫小安。 */
export const ending = (T) => (!T.sold ? "crash" : T.sold.x < TICKET ? "early" : T.sold.x < TICKET + DEBT ? "ticket" : "extra");

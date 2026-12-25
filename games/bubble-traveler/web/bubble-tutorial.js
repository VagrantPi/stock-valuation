/** 教學 5 關：固定牌序與對手出場時機（01-numbers §8）。純資料，不碰畫面。 */
import { composition, HAZ, HAZ_COPIES, RELICS } from "./bubble-rules.js";
const B = (v) => ({ k: "b", v }), H = (v) => ({ k: "h", v }), R = (era) => ({ k: "r", v: RELICS[era], era });

/** bots：[代號, 翻完第幾張後出場]。座位 0 是玩家。 */
export const LESSONS = [
  { era: 0, cards: [B(14), B(9), H(0), B(7), H(0)], bots: [["an", 3], ["heng", 3], ["k", 4]] },
  { era: 1, cards: [B(11), H(0), B(13), H(1), B(22), H(1)], bots: [["an", 2], ["heng", 4], ["k", 5]], odds: true },
  { era: 2, cards: [B(7), B(18), B(11), H(2), B(15), H(2)], bots: [["an", 5], ["heng", 5], ["k", 5]] },
  { era: 3, cards: [B(9), R(3), B(14), H(1), B(19), H(4), B(6), H(1)], bots: [["an", 6], ["heng", 6], ["k", 7]] },
  { era: 4, cards: [B(31), B(6), H(4), B(22), B(19), H(0), H(4)], bots: [["an", 3], ["heng", 5], ["k", 6]], stop: true },
];

/** 翻完第 i 張後，下一張崩盤的機率：用整副牌（利多 15、警訊 15、該時代紀念品 1）扣掉已翻開的牌。 */
export function lessonOdds(L, i) {
  const seen = Array(HAZ.length).fill(0); for (const c of L.cards.slice(0, i)) if (c.k === "h") seen[c.v]++;
  const total = composition(seen.map(() => HAZ_COPIES), [{ era: L.era, v: RELICS[L.era] }]).length;
  return seen.reduce((s, n) => s + (n === 1 ? HAZ_COPIES - 1 : 0), 0) / (total - i);
}

/** 教學時「下一張」那列用的剩餘牌：整副牌扣掉已翻開的（固定牌序本身只有幾張，不能直接數）。 */
export function lessonLeft(L, i) {
  const left = composition(Array(HAZ.length).fill(HAZ_COPIES), [{ era: L.era, v: RELICS[L.era] }]);
  for (const c of L.cards.slice(0, i)) left.splice(left.findIndex((x) => x.k === c.k && x.v === c.v), 1);
  return left;
}

/** 每關阿研說的話（文案編號，流程見定稿 08 §3）。
 *  start 開場、flip[n] 翻完第 n 張（tap 點一下繼續、ask 邊說邊等玩家決定）、reveal[n] 亮出後（只有你還在場時）、
 *  out(第幾張出場) 你出場後、crash 崩盤、peek(第幾張出場) 把崩盤那張翻開給你看、end(結果) 結算。
 *  每一句是 [編號, 要高亮的區塊]。 */
const none = () => [];
export const SCRIPT = [
  {  // 基本練習（必學的只有這關）：只教續抱／出場、警訊第二張崩盤、看「下一張」那列、出場才算收下。句子在 bubble-new.js
    start: [["NL-1", "road"]],
    flip: { 1: { ask: ["NL-2", "hold"] }, 2: { ask: ["NL-3", "gain"] }, 3: { ask: ["NL-4", "haz0"] }, 4: { ask: ["NL-5", "look"] } },
    reveal: {}, out: none, crash: [], peek: () => [["NL-6", "road"]], end: none,
  },
  {
    start: [["TS2-01", "haz", "TU24"]],
    flip: { 2: { ask: ["TS2-02", "odds"] }, 3: { ask: ["TS2-04b", "haz"] }, 4: { ask: ["TS2-05", "odds"] }, 5: { ask: ["TS2-06a", "odds"] } },
    reveal: { 2: [["TS2-03", "seats"], ["TS2-04", "haz0", null, "haz"]] },
    out: none, crash: [["TS2-07", "haz"]], peek: () => [["TS2-06b", "haz"]], end: () => [["TS2-08", "replay"]],
  },
  {
    start: [["TS3-01", "pot", "TU25"]],
    flip: { 1: { ask: ["TS3-02", "pot"] }, 2: { ask: ["TS3-03", "pot"] }, 3: { ask: ["TS3-05a", "pot"] }, 4: { ask: ["TS3-05c", "haz"] } },
    reveal: { 2: [["TS3-04", "pot", "TU32"]] },
    out: (n) => [[n === 2 ? "TS3-05e" : n === 5 ? "TS3-05d" : "TS3-05b", "gain"]], crash: [["TS3-06", "gain"]], peek: none, end: () => [["TS3-07", "note"]],
  },
  {
    start: [["TS4-01", "road"]],
    flip: { 2: { tap: [["TS4-03", "relic"], ["TS4-04", "seats"]], ask: ["TS4-05"] }, 3: { ask: ["TS4-05"] }, 4: { ask: ["TS4-06", "haz"] }, 5: { ask: ["TS4-06b", "relic"] }, 6: { ask: ["TS4-06c", "haz"] } },
    reveal: { 7: [["TS4-07b", "seats"]] },
    out: (n) => [n === 6 ? ["TS4-07c", "relic"] : n === 7 ? ["TS4-07d", "relic"] : ["TS4-07a", "bank"]], crash: [], peek: (n) => (n === 6 ? [["TS4-07c2", "seats"]] : []),
    end: (r) => [[r.solo ? "TS4-08" : "TS4-08b", "note"]],
  },
  {
    open: ["TS5-01", "TS5-02", "TS5-02b"], start: [["TS5-03", "timer"]], startOff: [["TS5-03b", "timer"]],
    flip: {}, reveal: {}, out: () => [["TS5-05", "gain"]], crash: [["TS5-05c", "gain"]], peek: (n) => [[n === 5 ? "TS5-06" : "TS5-06b", "road"]],
    end: (r) => [...(r.took ? [[r.took < r.best ? "TS5-07" : "TS5-07b", "replay"]] : []), ["TS5-08", "note"]],
  },
];
/** 重玩（阿研少說話）時：只留第一句與結尾一句。 */
export const brief = (s) => ({ ...s, start: s.start.slice(0, 1), startOff: s.startOff, flip: {}, reveal: {}, out: none, crash: [], peek: none, end: (r) => s.end(r).slice(-1) });
/** 略過說明：都不說。 */
export const mute = (s) => ({ ...s, open: null, start: [], startOff: [], flip: {}, reveal: {}, out: none, crash: [], peek: none, end: none });

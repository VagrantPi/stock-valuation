// 公會開工與委託（SPEC §4b）：純計算，不碰 DOM。四個公會完全對稱：換公會只換人，不換強度。
import { checkGroup, isJoker, suitOf, numOf, SUITS } from "./yue-rules.js?v=202701021437";

/** 桌上每一組合法的牌是一件工作。順子：{ kind:"run", suit, n 連幾個月 }；同數群：{ kind:"set", suits, num }。 */
export function jobsOf(groups) {
  return groups.flatMap((g) => {
    const c = checkGroup(g); if (!c.ok) return [];
    if (c.kind === "run") return [{ kind: "run", suit: suitOf(g.find((t) => !isJoker(t))), n: g.length, key: "run" + [...g].sort().join() }];
    const own = g.filter((t) => !isJoker(t)).map(suitOf), gold = g.length - own.length;  // 金幣代替還缺的公會；缺哪家不一定時就不指名
    const miss = SUITS.filter((s) => !own.includes(s)), suits = gold && miss.length === gold ? [...SUITS] : SUITS.filter((s) => own.includes(s));
    return [{ kind: "set", suits, num: numOf(g.find((t) => !isJoker(t))), key: "set" + [...g].sort().join() }];
  });
}
/** 一件委託做到幾組。run：這個公會連續至少 n 個月；set：這幾個公會都在同一組。 */
export const countWant = (jobs, w) => jobs.filter((j) => (w.run ? j.kind === "run" && j.suit === w.run && j.n >= w.n : j.kind === "set" && w.set.every((s) => j.suits.includes(s)))).length;
export const metWant = (jobs, w) => countWant(jobs, w) >= (w.times || 1);
export const metAll = (jobs, wants) => wants.every((w) => metWant(jobs, w));

// 固定策略玩一局（模擬與對照測試共用）；做法和 bs_engine.py 的固定策略相同。
import { readFileSync } from "node:fs";
import * as R from "../web/raven-rules.js";
export const cfg = JSON.parse(readFileSync(new URL("../web/raven/config.json", import.meta.url), "utf8"));
export const C = R.prepare(cfg);
/** st：config.strategies 的一項；loki：{ frac, back }，back＝賣出後隔幾年回場。lokiAt："end" 用年底價（同模擬）、"path" 用亮起那一刻的價格（同遊戲）。 */
export function play(level, st, { seed, weather, loki, lokiAt = "path" } = {}) {
  const s = R.newGame(C, { level, seed, weather });
  if (R.unlocked(s, C, "insurance")) for (const id of st.insure) R.toggleTower(s, C, id);
  let fear = 0, pending = false;
  for (;;) {
    R.startYear(s, C);
    if (loki && s.cur.lit) {
      const rel = lokiAt === "end" ? s.cur.ret : R.pathAt(s.cur.path, R.lokiTime(C, s.cur.path));
      R.lokiSell(s, C, loki.frac, rel); fear = s.year + loki.back; pending = true;
    }
    const w = s.year; R.settleYear(s, C);
    if (s.phase === "over") return { s, ...R.result(s, C) };
    R.nextYear(s);
    const target = st.reserve_target * s.living, invest = st.invest && R.unlocked(s, C, "invest");
    if (invest && w > fear) { R.move(s, C, "toReserve", Math.max(0, target - s.reserve)); R.move(s, C, "toHerd", s.pool); }
    else R.move(s, C, "toReserve", s.pool);
    if (pending && w >= fear && invest && !s.debt) { R.move(s, C, "fromReserve", Math.max(0, s.reserve - target)); R.move(s, C, "toHerd", s.pool); pending = false; }
  }
}

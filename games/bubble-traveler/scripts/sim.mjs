// 對戰勝率模擬，和定稿（design/sim/results/bots1222.md）比對：node games/bubble-traveler/scripts/sim.mjs [局數＝2000]
import * as R from "../web/bubble-rules.js";
import { decide, AGENTS, TABLES } from "../web/bubble-bots.js";
const N = +process.argv[2] || 2000, TOL = 4;
/** 測試用的玩家模型，不上桌。 */
const ME = {
  timid: { type: "simple", lo: 3, hi: 8, warn: 2, panic: .35, eps: .05, timeout: .08 },
  greedy: { type: "simple", lo: 10, hi: 22, panic: .1, eps: .03, hold: .2, timeout: .08 },
  normal: { type: "simple", lo: 9, hi: 14, warn: 3, drop: .5, panic: .05, eps: .01, endgame: true, timeout: .03 },
  expert: { type: "k", oppT: 11, risk: 0, tilt: .1, err: .01, timeout: .01 },
  random: { type: "simple", lo: 999, hi: 999, eps: .2 },
  stop21: { type: "stop", stop: 21 },
};
const WANT = {  // 定稿的勝率（同分平分）
  easy: { timid: 24, greedy: 80, normal: 86, expert: 91, random: 40, stop21: 92 },
  mid: { timid: 5, greedy: 50, normal: 48, expert: 67, random: 17, stop21: 70 },
  hard: { timid: 14, greedy: 16, normal: 11, expert: 26, random: 8, stop21: 17 },
};
let bad = 0; const got = {};
for (const [t, ids] of Object.entries(TABLES)) for (const [m, a] of Object.entries(ME)) {
  let w = 0, flips = 0; const ms = [];
  for (let s = 0; s < N; s++) {
    const seat = s % 4, who = ids.map((id) => [id, AGENTS[id]]); who.splice(seat, 0, ["me", a]);
    const G = R.newGame({ seed: `${t}${m}${s}` });
    for (let i = 0; i < R.WAVES; i++) {
      R.startWave(G, who.map(([, x]) => x.stop ?? null));
      while (!G.over) {
        R.flip(G); if (G.over) break;
        const outs = G.inside.filter((j) => { const t0 = performance.now(), d = decide(G, j, who[j][1], who[j][0]); if (who[j][0] === "k") ms.push(performance.now() - t0); return d; });
        R.resolve(G, outs);
      }
      flips += G.flips;
    }
    const win = R.winners(G.bank); if (win.includes(seat)) w += 1 / win.length;
  }
  const p = (100 * w) / N, want = WANT[t][m], ok = Math.abs(p - want) <= TOL; if (!ok) bad++;
  (got[t] ??= {})[m] = p; ms.sort((x, y) => x - y);
  console.log(`${ok ? "✓" : "✗"} ${t.padEnd(5)}${m.padEnd(8)} ${p.toFixed(1).padStart(5)}%  定稿 ${want}%  一局翻牌 ${(flips / N).toFixed(1)}${ms.length ? `  老K P95 ${ms[Math.floor(ms.length * .95)].toFixed(1)}ms` : ""}`);
}
console.log(`剛上手新手桌平均 ${((got.easy.timid + got.easy.greedy) / 2).toFixed(1)}%（定稿 52%）`);
if (bad) { console.error(`${bad} 格和定稿差超過 ${TOL} 個百分點`); process.exit(1); }

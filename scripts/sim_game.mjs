// 桌遊「自由之路」平衡模擬：用三種玩法各跑 N 局，看獲勝率、破產率與達成年齡。
// 用法：node scripts/sim_game.mjs [局數=10000]
// 目標：認真玩 55–70% 獲勝、亂花幾乎不會贏且常破產、隨機 10–25%。改 game/cards.json 數值後請重跑。
import { readFileSync } from "node:fs";
import * as G from "../web/static/game-rules.js";
const C = JSON.parse(readFileSync(new URL("../web/static/game/cards.json", import.meta.url)));
const Q = JSON.parse(readFileSync(new URL("../web/static/learn/questions.json", import.meta.url))).themes.flatMap((t) => t.qs);
const N = +process.argv[2] || 10000;
const on = (p) => p.opts.filter((o) => !o.off);
const STRAT = {
  "認真玩（盡量買資產、不分期、還卡債、題目全對）": (s, p) => ({ opp: on(p).some((o) => o.id === "max") ? "max" : on(p)[0].id, want: "skip", market: "hold", quiz: p.card.a ? "yes" : "no", repay: "pay", shock: "ok" })[p.t],
  "只買 1 份（保守、不分期、題目對一半）": (s, p, r) => ({ opp: on(p)[0].id, want: "skip", market: "hold", quiz: r() < 0.5 ? "yes" : "no", repay: "pay", shock: "ok" })[p.t],
  "亂花（誘惑都分期、不投資、不還債）": (s, p, r) => ({ opp: "skip", want: "loan", market: "hold", quiz: r() < 0.5 ? "yes" : "no", repay: "skip", shock: "ok" })[p.t],
  "隨機": (s, p, r) => { const o = on(p); return o[Math.floor(r() * o.length)].id; },
};
for (const [name, f] of Object.entries(STRAT)) {
  const cnt = { win: 0, time: 0, bust: 0 }; let ageSum = 0, prog = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const s = G.newGame(C, i * 7919 + 13); let x = i + 1; const r = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    while (!s.over) { G.roll(s, C, Q); turns++; while (s.pending) G.choose(s, C, f(s, s.pending, r)); }
    cnt[s.over]++; if (s.over === "win") ageSum += G.age(s, C); else prog += Math.min(1, G.progress(s, C));
  }
  const pc = (n) => (100 * n / N).toFixed(1).padStart(5) + "%";
  console.log(`${name}\n  獲勝 ${pc(cnt.win)}  時間到 ${pc(cnt.time)}  破產 ${pc(cnt.bust)}  平均獲勝年齡 ${(ageSum / (cnt.win || 1)).toFixed(1)}  未獲勝者平均進度 ${(100 * prog / ((N - cnt.win) || 1)).toFixed(0)}%  平均擲骰 ${(turns / N).toFixed(1)} 次`);
}
// 重現性：同一個種子要得到同一個結果
const run = () => { const s = G.newGame(C, 42); while (!s.over) { G.roll(s, C, Q); while (s.pending) G.choose(s, C, s.pending.opts.find((o) => !o.off).id); } return JSON.stringify(s); };
console.log("同種子可重現：", run() === run());

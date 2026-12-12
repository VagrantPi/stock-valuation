// 桌遊「自由之路」平衡模擬：用幾種玩法各跑 N 局，看獲勝率、破產率與達成年齡。
// 用法：node scripts/sim_game.mjs [局數=10000]
// 目標：認真且分散 55–70% 獲勝、亂花贏不了、隨機 10–25%、全押熱門投機股大多失敗。改 game/cards.json 數值後請重跑。
import { readFileSync } from "node:fs";
import * as G from "../web/static/game-rules.js";
const C = JSON.parse(readFileSync(new URL("../web/static/game/cards.json", import.meta.url)));
const Q = JSON.parse(readFileSync(new URL("../web/static/learn/questions.json", import.meta.url))).themes.flatMap((t) => t.qs);
const N = +process.argv[2] || 10000;
const on = (p) => p.opts.filter((o) => !o.off);
const buy = (p, big) => (big && on(p).some((o) => o.id === "max") ? "max" : on(p)[0].id);
const SOLID = ["telco", "retail", "bank", "index", "bond", "rent"], HOT = ["chip", "bio", "ship", "paper"];
const base = (r, ok = true) => ({ want: "skip", market: "ok", shock: "ok", repay: "pay", quizOk: ok });
const pickOpp = (set, big) => (s, p) => (set.includes(p.card.id) ? buy(p, big) : "skip");
// 每種玩法：{ opp(s,p) 機會卡怎麼選, sell(s) 擲骰前要賣哪些, 其餘選項 }
const STRAT = {
  "認真且分散（穩健資產盡量買、不碰投機、不分期）": { ...base(), opp: pickOpp(SOLID, true) },
  "認真但不賣（同上，另外小買熱門股）": { ...base(), opp: (s, p) => (SOLID.includes(p.card.id) ? buy(p, true) : p.card.id === "chip" ? buy(p, false) : "skip") },
  "看到什麼都盡量買": { ...base(), opp: (s, p) => buy(p, true) },
  "看到什麼都買，但賠 20% 就賣": { ...base(), opp: (s, p) => buy(p, true), sell: (s) => G.held(s).filter(([id, h]) => G.worth(s, id) < 0.8 * h.cost).map(([id]) => id) },
  "只追熱門與高殖利率（晶片、生技、航運、報業）": { ...base(), opp: pickOpp(HOT, true) },
  "每次只買 1 份": { ...base(), opp: (s, p) => buy(p, false) },
  "亂花（誘惑都分期、不投資、不還債）": { ...base(), opp: () => "skip", want: "loan", repay: "skip" },
  "隨機": null,
};
for (const [name, f] of Object.entries(STRAT)) {
  const cnt = { win: 0, time: 0, bust: 0 }; let ageSum = 0, prog = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const s = G.newGame(C, i * 7919 + 13); let x = i + 1; const r = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    while (!s.over) {
      if (f?.sell && !s.pending) for (const id of f.sell(s)) G.sell(s, C, id);
      G.roll(s, C, Q); turns++;
      while (s.pending) { const p = s.pending, o = on(p);
        const id = !f ? o[Math.floor(r() * o.length)].id : p.t === "opp" ? f.opp(s, p) : p.t === "quiz" ? (p.card.a ? "yes" : "no") : p.t === "want" && f.want === "loan" ? "loan" : f[p.t] || o[0].id;
        G.choose(s, C, o.some((z) => z.id === id) ? id : o[o.length - 1].id); }
    }
    cnt[s.over]++; if (s.over === "win") ageSum += G.age(s, C); else prog += Math.min(1, G.progress(s, C));
  }
  const pc = (n) => (100 * n / N).toFixed(1).padStart(5) + "%";
  console.log(`${name}\n  獲勝 ${pc(cnt.win)}  時間到 ${pc(cnt.time)}  破產 ${pc(cnt.bust)}  平均獲勝年齡 ${(ageSum / (cnt.win || 1)).toFixed(1)}  未獲勝者平均進度 ${(100 * prog / ((N - cnt.win) || 1)).toFixed(0)}%  平均擲骰 ${(turns / N).toFixed(1)} 次`);
}
// 重現性：同一個種子要得到同一個結果
const run = () => { const s = G.newGame(C, 42); while (!s.over) { G.roll(s, C, Q); while (s.pending) G.choose(s, C, s.pending.opts.find((o) => !o.off).id); } return JSON.stringify(s); };
console.log("同種子可重現：", run() === run());
// 牌堆：抽完一輪之前，同一張誘惑／意外／市場牌不會重複
{ const s = G.newGame(C, 7), seen = { want: [], shock: [], market: [] }; let ok = true;
  while (!s.over) { G.roll(s, C, Q); while (s.pending) { const p = s.pending; if (seen[p.t]) { const L = seen[p.t], size = C[p.t + "s"].length;
    if (L.slice(-(L.length % size)).includes(p.card.id) && L.length % size) ok = false; L.push(p.card.id); } G.choose(s, C, p.opts.find((o) => !o.off).id); } }
  console.log("牌堆抽完前不重複：", ok); }

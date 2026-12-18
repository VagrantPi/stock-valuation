// 單人模擬：各策略 × 答對率跑 N 局，和 SPEC §9 的基準比。用法（repo 根目錄）：
//   node games/chain-hunt/scripts/sim.mjs [局數，預設 3000]
import { readFileSync } from "node:fs";
import * as R from "../web/hunt-rules.js";
import { decide } from "../web/hunt-ai.js";

const load = (f) => JSON.parse(readFileSync(new URL("../web/hunt/" + f, import.meta.url), "utf8"));
const C = R.prepare(load("config.json"), load("cards.json"));
const N = Number(process.argv[2]) || 3000;
const SEED = 20261217, CAP = 60;

/** 跑一局單人，回傳 { rounds, achs }；超過 CAP 回合還沒 15 分算卡死。 */
export function playSolo(o, seed) {
  const s = R.newGame(C, { seed });
  for (let guard = 0; !s.over && s.round <= CAP && guard < 1000; guard++) {
    const r = R.apply(s, C, decide(s, C, o));
    if (!r.ok) throw new Error(`第 ${s.round} 回合不合法的行動：${r.err}`);
  }
  return { rounds: s.over ? s.result.rounds : Infinity, achs: s.players[0].achs, offered: s.achs };
}

const pct = (a, f) => Math.round((100 * a.filter(f).length) / a.length);
const q = (a, x) => a[Math.min(a.length - 1, Math.floor(x * a.length))];

const rows = [
  ["一般貪心", { style: "greedy", acc: 0.6 }, "24 | 14% | 63% | 93%"],
  ["一般貪心", { style: "greedy", acc: 0.8 }, "23 | 24% | 82% | 99%"],
  ["一般貪心", { style: "greedy", acc: 1.0 }, "22 |  —  |  —  |  — "],
  ["囤半導體", { style: "greedy", acc: 0.8, semi: "hoard" }, "— | 36% | — | —"],
  ["用心玩家", { style: "planner", acc: 0.8 }, "21 | 48% | — | —"],
  ["用心玩家", { style: "planner", acc: 1.0 }, "— | 64% | — | —"],
  ["用心＋不碰半導體", { style: "planner", acc: 0.8, semi: "avoid" }, "— | 32% | — | —"],
];

console.log(`單人模擬，每格 ${N} 局（種子 ${SEED} 起）\n`);
console.log("策略 | 答對 | 中位 | P25–P75 | 20 內 | 25 內 | 30 內 | 卡死 || 文件基準（中位 | 20 | 25 | 30）");
const achStat = {};
for (const [name, o, ref] of rows) {
  const res = Array.from({ length: N }, (_, i) => playSolo(o, SEED + i));
  const r = res.map((x) => x.rounds).sort((a, b) => a - b);
  console.log(`${name} | ${o.acc * 100}% | ${q(r, 0.5)} | ${q(r, 0.25)}–${q(r, 0.75)} | ${pct(r, (x) => x <= 20)}% | ${pct(r, (x) => x <= 25)}% | ${pct(r, (x) => x <= 30)}% | ${pct(r, (x) => x === Infinity)}% || ${ref}`);
  if (o.style === "greedy" && o.acc === 0.8 && !o.semi) for (const a of C.cfg.achievements.list) {
    const shown = res.filter((x) => x.offered.includes(a.id));
    achStat[a.name] = shown.length ? pct(shown, (x) => x.achs.includes(a.id)) : "—";
  }
}
console.log("\n成就取得率（一般貪心 80%，只算有翻開的局）：");
console.log(Object.entries(achStat).map(([k, v]) => `${k} ${v}%`).join("、"));
console.log("文件基準：晶片信仰者 12%、分散配置者 70%、科技供應鏈 21%、存股族 48%、原料到成品 49%、防禦型配置 50%");

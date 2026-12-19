// 對戰模擬：玩家策略 × 機器人難度，每組 N 局（先後手各半），和 SPEC §9 對戰表比。用法（repo 根目錄）：
//   node games/chain-hunt/scripts/duel.mjs [局數，預設 2000]
import { readFileSync } from "node:fs";
import * as R from "../web/hunt-rules.js";
import { decide, BOTS } from "../web/hunt-ai.js";

const load = (f) => JSON.parse(readFileSync(new URL("../web/hunt/" + f, import.meta.url), "utf8"));
const C = R.prepare(load("config.json"), load("cards.json"));
const N = Number(process.argv[2]) || 2000;
const SEED = 20261219, CAP = 60;

/** 跑一局對戰：玩家 0 用 me、玩家 1 用 bot。回傳 winner（0／1／null 平手／-1 卡死）與回合數。 */
export function playDuel(me, bot, seed, first) {
  const s = R.newGame(C, { seed, players: 2, first });
  const who = [me, bot];
  for (let guard = 0; !s.over && s.round <= CAP && guard < 3000; guard++) {
    const r = R.apply(s, C, decide(s, C, who[s.turn]));
    if (!r.ok) throw new Error(`第 ${s.round} 回合不合法的行動：${r.err}`);
  }
  return { winner: s.over ? s.winner : -1, rounds: s.round, scores: s.players.map((p) => R.score(s, C, p)) };
}

const players = [
  ["一般玩家", { style: "greedy", acc: 0.6 }, [70, 35, 7]],
  ["一般玩家", { style: "greedy", acc: 0.8 }, [83, 51, 14]],
  ["用心玩家", { style: "planner", acc: 0.8 }, [94, 77, 34]],
];
const diffs = ["easy", "normal", "hard"];

console.log(`對戰模擬，每組 ${N} 局（先後手各半，種子 ${SEED} 起）\n`);
console.log("玩家 | 答對 | " + diffs.map((d) => `對${BOTS[d].name}`).join(" | ") + " || 文件基準（簡易 | 普通 | 困難）");
for (const [name, o, ref] of players) {
  const cells = diffs.map((d) => {
    let win = 0, tie = 0, stuck = 0;
    for (let i = 0; i < N; i++) {
      const r = playDuel(o, BOTS[d], SEED + i, i % 2);
      if (r.winner === 0) win++; else if (r.winner === null) tie++; else if (r.winner === -1) stuck++;
    }
    return `${Math.round((100 * win) / N)}%${tie ? `（平 ${Math.round((100 * tie) / N)}%）` : ""}${stuck ? `（卡死 ${stuck}）` : ""}`;
  });
  console.log(`${name} | ${o.acc * 100}% | ${cells.join(" | ")} || ${ref.map((x) => x + "%").join(" | ")}`);
}

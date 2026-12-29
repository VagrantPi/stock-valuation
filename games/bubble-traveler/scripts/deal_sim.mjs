// 牌桌模擬（三波）：看亮幾盞燈、看記著幾點的人要贏過任何固定招；早走和一直抱都不能是必勝。沒達標會失敗。
import * as R from "../web/bubble-deal.js";
const N = +process.env.N || 20000; if (process.env.V) R.GOOD.splice(0, 99, ...JSON.parse(process.env.V));
const plans = { "看燈看點數": (G) => G.W.held * R.lit(G) > 55, "看燈看點數，最後一波再看比分": (G) => !(G.wave === G.waves - 1 && G.W.held <= Math.max(...G.bank.slice(1)) - G.bank[0]) && G.W.held * R.lit(G) > 45, "看懂但粗略": (G, r) => G.W.held * R.lit(G) > 55 * (.4 + r() * 1.2),
  ...Object.fromEntries([3, 6, 9, 12, 15, 20, 25].map((x) => [`記到 ${x} 就走`, (G) => G.W.held >= x])), ...Object.fromEntries([1, 2, 3, 4].map((x) => [`亮 ${x} 盞就走`, (G) => R.lit(G) >= x])), "固定 20 點，最後一波再看比分": (G) => G.W.held >= 20 && !(G.wave === G.waves - 1 && G.W.held <= Math.max(...G.bank.slice(1)) - G.bank[0]), "亂按": (G, r) => r() < .2, "一直抱": () => false };
const out = {}, st = { crash: 0, cards: 0, w: 0, top: 0 };
for (const [name, f] of Object.entries(plans)) { let win = 0, pts = 0; for (let i = 0; i < N; i++) { const G = R.newGame("s" + i), r = R.rngOf("s" + i, name); while (G.wave < G.waves - 1) { R.open(G); while (!G.W.over) { R.flip(G); if (!G.W.over) R.choose(G, G.W.in.includes(0) && f(G, r)); } if (name === "看懂但粗略") { st.w++; st.crash += G.W.crash !== null; st.cards += G.W.i; } } win += R.rank(G) === 1; pts += G.bank[0]; if (name === "看懂但粗略") G.bank.forEach((b, p) => ((st["b" + p] ||= 0), (st["b" + p] += (R.rank(G, p) === 1)))); }
  out[name] = win / N * 100; console.log(`${name}：第一 ${out[name].toFixed(0)}%　平均 ${(pts / N).toFixed(1)}`); }
console.log(`崩盤 ${(st.crash / st.w * 100).toFixed(0)}%　每波 ${(st.cards / st.w).toFixed(1)} 張　各座位第一 ${[0, 1, 2, 3].map((p) => (st["b" + p] / N * 100).toFixed(0)).join("／")}`);
let bad = 0; const must = (ok, t) => { console.log(`${ok ? "✓" : "✗"} ${t}`); if (!ok) bad = 1; }, fix = Object.entries(out).filter(([k]) => /就走$/.test(k)).map(([, v]) => v), me = out["看燈看點數"];
must(me >= 38 && me <= 60, "看懂的人第一 38–60%"); must(Math.max(...fix) <= me - 3, "任何固定招都少 3 個百分點以上"); must(out["記到 3 就走"] <= 28 && out["亮 1 盞就走"] <= 32, "很早就走不划算"); must(out["一直抱"] <= 12, "一直抱 ≤12%"); must(out["亂按"] <= me - 10, "亂按少 10 以上");
process.exit(bad);

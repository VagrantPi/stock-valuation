// 五關 × 固定策略，和定案的三星率（準備檔 sim/results/final1223.md）比；差超過 2 個百分點就以錯誤碼結束。
// 這裡用遊戲自己的亂數，洛基用「亮起那一刻」的價格成交，所以也驗證年中價格走勢（規格 V-9）。
// 用法（repo 根目錄）：node games/raven/scripts/sim.mjs [局數，預設 10000]
import { C, cfg, play } from "./play.mjs";
const N = Number(process.argv[2]) || 10000, SEED = 20261224;
const REF = {  // final1223.md 的三星率（%）
  "平衡(預備半年)": [99.6, 98.4, 95.2, 68.6, 83.6], "平衡(預備三個月)": [99.6, 95.5, 94.2, 76.1, 41.2], "全投資": [99.6, 6.8, 7.6, 72.2, 11.6],
  "全投資加保大": [99.6, 6.8, 93.5, 80.5, 22.3], "全存錢": [99.6, 100, 0, 2.6, 37.6], "全保險加存錢": [99.6, 100, 100, 0, 45],
  "全保險加平衡": [99.6, 98.4, 92.5, 59.2, 66], "預備半年不保險": [99.6, 98.4, 0.8, 68.9, 33], "平衡＋洛基賣一半": [null, 0.4, null, null, 6.2],
};
let bad = 0;
console.log(`三星率（%），每格 ${N} 局；括號是和定案的差（百分點）\n`);
for (const [name, ref] of Object.entries(REF)) {
  const loki = name.includes("洛基") ? { frac: 0.5, back: 1 } : null, st = cfg.strategies[loki ? "平衡(預備半年)" : name];
  const cells = ref.map((r, i) => {
    if (r == null) return "—";
    let n = 0; for (let k = 0; k < N; k++) n += play(i + 1, st, { seed: SEED + k * 13, loki }).three;
    const p = (100 * n) / N, d = p - r; if (Math.abs(d) > 2) bad++;
    return `${p.toFixed(1)}（${d >= 0 ? "+" : ""}${d.toFixed(1)}）`;
  });
  console.log(name.padEnd(10, "　"), cells.join(" ｜ "));
}
console.log(bad ? `\n✗ 有 ${bad} 格差超過 2 個百分點` : "\n✓ 全部在 2 個百分點內");
process.exit(bad ? 1 : 0);

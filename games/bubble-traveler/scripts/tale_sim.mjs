// 故事版的模擬：node games/bubble-traveler/scripts/tale_sim.mjs [局數＝3000]。目標：聽懂線索 ≥75% 買到船票、亂按 ≤45%、一直等 0%。
import * as S from "../web/bubble-tale.js";
import { rngOf } from "../web/bubble-rules.js";
const N = +process.argv[2] || 3000, goodAsk = (T) => S.around(T)[0];
const P = {
  "聽線索": (T) => { const x = S.now(T), w = T.asked.at(-1).weak, k = T.asked.filter((a) => a.weak).length; return x >= S.TICKET + S.DEBT || (x >= S.TICKET && w) || (x < S.TICKET && w && k > 1); },
  "到 200 就賣": (T) => S.now(T) >= S.TICKET, "不聽線索拚 260": (T) => S.now(T) >= S.TICKET + S.DEBT,
  "亂按": (T, r) => r() < .5, "一直等": () => false,
};
let bad = 0;
for (const [n, f] of Object.entries(P)) {
  const c = { crash: 0, early: 0, ticket: 0, extra: 0 };
  for (let i = 0; i < N; i++) { const T = S.newTale({ seed: "s" + i }), r = rngOf(i, n); while (!T.over) { const A = S.around(T); S.askOne(T, n === "聽線索" ? goodAsk(T) : A[Math.floor(r() * A.length)]); if (f(T, r)) S.sell(T); else S.wait(T); } c[S.ending(T)]++; }
  const p = (k) => Math.round((100 * c[k]) / N), ok = p("ticket") + p("extra");
  console.log(`${n}：買到船票 ${ok}%（其中多出 60 點 ${p("extra")}%）　太早賣 ${p("early")}%　崩盤 ${p("crash")}%`);
  if ((n === "聽線索" && ok < 75) || (n === "亂按" && ok > 45) || (n === "一直等" && ok)) { bad = 1; console.error("  ✗ 沒達到目標"); }
}
process.exit(bad);

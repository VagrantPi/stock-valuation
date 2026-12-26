/** 每波結算要說哪一句：純計算，不碰畫面。句子本身在 bubble/content.json。 */
import { best } from "./bubble-rules.js";

/** 事後最佳對照句：回傳 [{id, v}]，id 是句型編號。w：G.log 的一筆。 */
export function verdict(w, me) {
  const b = best(w, me), a = w.exits[me], s = w.stops[me];
  const v = { a, x: w.took[me], b: b.at, y: b.take, c: b.crash, p: w.peak[me], s }, out = [];
  const hit = w.events.some((e) => e.stops.includes(me));
  if (a === null) { if (s !== null) out.push("T-order-miss"); out.push(b.take ? "T-crash" : "X-zero"); }
  else if (hit) out.push("T-order-hit");
  else if (v.x === b.take) out.push("T-best");
  else if (!w.crash) out.push("T-nocrash");
  else out.push(a < b.at ? "T-early" : "T-late");
  if (w.solo?.who === me) out.push("T-solo");
  return { best: b, hit, lines: out.map((id) => ({ id, v })) };
}

/** 觀念 → 名詞卡（沒有名詞卡的觀念是 null）。 */
export const TERM = { unreal: "G01", real: "G02", tp: "G03", tpo: "G04", herd: "G05", crowd: "G06", bubble: "G07", crash: "G08", risk: null, sign: null };

/** 這波可以講的觀念句，依事件挑；ctx：used 這局用過的句子、terms 已收集的名詞、signs 兩字以上的警訊全名、relic 紀念品名。 */
export function concept(w, me, { used, terms, sign, relic }) {
  const out = w.exits[me] !== null, s = w.stops[me], ev = w.events.find((e) => e.who.includes(me)), hit = !!ev?.stops.includes(me), lit = w.lit.filter(Boolean).length, C = [];
  if (!out) {
    if (w.peak[me]) C.push(["unreal", 1]); C.push(["unreal", 2], ["crash", 1], ["crash", 2]);
    if (w.crash.hit.length === w.exits.length) C.push(["herd", 1]); if (w.crash.hit.length > 1) C.push(["herd", 2]);
    if (s !== null) C.push(["tpo", 2]);
  } else {
    if (hit) C.push(["tpo", 1], ["tpo", 3]); else if (ev.gains[0]) C.push(["tp", 1], ["tp", 2]);
    if (w.took[me]) C.push(["real", 1], ["real", 2]);
    if (w.solo?.who === me) C.push(["herd", 3]);
    if (ev.who.length > 1 && ev.each) C.push(["crowd", 1], ["crowd", 3]); if (ev.who.length === 1 && ev.each) C.push(["crowd", 2]);
  }
  if (lit > 1) C.push(["risk", 1], ["risk", 3], ["sign", 1], ["sign", 2]);
  if (w.lit[2]) C.push(["bubble", 1], ["bubble", 2]);
  if (!C.length) return null;  // 帳面 0 點就出場、警訊不到兩種：沒有觀念可講
  const id = ([k, n]) => `L-${k}-${n}`, fresh = C.filter((c) => !used.includes(id(c))), pool = fresh.length ? fresh : C;
  const pickd = pool.find(([k]) => TERM[k] && !terms.includes(TERM[k])) || pool.find(([k]) => !used.some((u) => u.startsWith(`L-${k}-`))) || pool[0];
  return { key: pickd[0], id: id(pickd), v: { peak: w.peak[me], x: pickd[0] === "tp" ? ev.gains[0] : w.took[me], s, k: lit, 徵兆: sign, item: relic } };
}

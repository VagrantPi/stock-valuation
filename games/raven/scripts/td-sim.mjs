// 塔防的數字門檻：每關 × 普通／困難，每種玩法玩很多局，沒過就以錯誤碼結束。
// 用法：node scripts/td-sim.mjs [局數，預設 300] [只跑第幾關] [從哪個種子開始，換一批沒調過的複驗用]；關數填 99 是「每種建築、每個二選一都有用」
import * as R from "../web/raven-td-rules.js";
import * as P from "./td-players.mjs";
/** 每關要教的事：不照做會怎樣。[說明, 一般人改成怎麼玩]；"loki"＝聽洛基的。第三章起兩條以上的是組合關，每條各少 10 就好。 */
export const LESSON = {
  home: [], herd: [["聽洛基賣光", "loki"]], roof: [["不蓋工具棚", { skip: ["shed"] }]], pact: [["不買保險", { skip: ["pact", "comp"] }]], basket: [["只押牧場", { skip: ["field", "ship"] }]],
  wolf: [["只存錢不投資", { farms: 0 }]], debt: [["不借糧硬撐", { loan: false }], ["借了不還", { lazy: true }]], deal: [["保險不升級", { skip: ["more", "less"] }]], fair: [["聽洛基追高", "loki"]], winter: [["聽洛基賣光", "loki"]],
  idle: [["錢全拿去投資不留", { farms: 4, keep: 0, goal: false }]], boat: [["沒把大筆支出留下來", { goal: false, farms: 4 }]], flock: [["第 4 年才開始投資", { late: 4 }]], cut: [["只看賺多少、不看抽成", { skip: ["field"] }]], feast: [["年年辦宴會", "loki"]],
  recipe: [["把錢交給洛基", "loki"]], notes: [["借貴的那張", { giant: true }]], sea: [["只押商船", { skip: ["ranch", "field"] }]], rest: [["只存錢不投資", { farms: 0 }]], heir: [["聽洛基賣光", "loki"]],
  tide: [["不留錢過少薪水的年頭", { farms: 4, keep: 0, goal: false }]], craft: [["不學手藝", { learn: false }]], swing: [["不看價錢就買", { blind: true }]], rain: [["不蓋工具棚", { skip: ["shed"] }], ["不留錢", { farms: 4, keep: 0, goal: false }]], slump: [["不看價錢就買", { blind: true }], ["聽洛基賣光", "loki"]],
  dud: [["留著賠錢的牧場", { dud: true }]], friend: [["借他一大筆", { lend: 1 }]], lease: [["不看住多久", { house: "wrong" }]], weed: [["留著賠錢的牧場", { dud: true }], ["只押牧場", { skip: ["field", "ship"] }]], far: [["留著賠錢的牧場", { dud: true }], ["聽洛基賣光", "loki"]],
  fog: [["看不清楚還只賭一條路", { bet: true }]], rates: [["借了不還", { lazy: true }]], baby: [["不留錢", { farms: 4, keep: 0, goal: false }]], mist: [["只賭一條路", { bet: true }], ["沒把大筆支出留下來", { goal: false, farms: 4 }]], port: [["借了不還", { lazy: true }], ["不留錢", { farms: 4, keep: 0, goal: false }]],
  cup: [["分期買金杯", "loki"]], gold: [["馬上花掉", "loki"]], climb: [["保費漲了也不調整", { skip: ["less"] }]], nest: [["年年辦宴會", "loki"], ["不留錢", { farms: 4, keep: 0, goal: false }]], storm: [["聽洛基賣光", "loki"], ["只賭一條路", { bet: true }]],
  aged: [["第 4 年才開始投資", { late: 4 }], ["只看賺多少、不看抽成", { skip: ["field"] }]], dock: [["沒把船錢留下來", { goal: "live", farms: 4, keep: 0 }], ["沒留停工的錢", { goal: "boat", farms: 4, keep: 0 }]], trick: [["把錢交給洛基", "loki"], ["借了不還", { lazy: true }]],
  late: [["只存錢不投資", { farms: 0 }], ["快退休才開始投資", { late: 5 }]], dark: [["只賭一條路", { bet: true }], ["聽洛基賣光", "loki"]], tabs: [["分期買金杯", "loki"], ["借他一大筆", { lend: 1 }]], busy: [["不學手藝", { learn: false }], ["不留錢", { farms: 4, keep: 0, goal: false }]],
  crash: [["聽洛基追高", "loki"], ["不看價錢就買", { blind: true }]], elder: [["保費漲了也不調整", { skip: ["less"] }], ["只存錢不投資", { farms: 0 }]], last: [["聽洛基賣光", "loki"], ["只賭一條路", { bet: true }]],
};
export function check(i, n, hard, from = 50000) {
  P.setHard(hard); const id = R.LEVELS[i].id, f = (p, { m = n, loki = false, cash = [true] } = {}) => cash.map((c) => { P.reseed(99); const [win, three] = P.rate(i, p, m, c, from, loki); return { win, three }; }).sort((a, b) => b.win - a.win)[0], both = { cash: [true, false] };
  P.reseed(77); const lists = Array.from({ length: 600 }, () => P.anyList(i)), blind = lists.map((l) => [f(P.blind(l), { m: 12 }).win, l]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, l]) => f(P.blind(l), both)).sort((a, b) => b.win - a.win)[0];
  const o = { 什麼都不做: f(() => {}, both), 無腦玩家: f(P.dumb, both), 背好的固定順序: blind, 一般人: f(P.casual()), 一般人常看錯路: f(P.casual({ slip: 0.3 })), 會仔細算的人: [2, 3].map((farms) => f(P.smart({ farms }), { m: Math.min(n, 150) })).sort((a, b) => b.win + b.three - a.win - a.three)[0] /* 投資蓋兩座或三座，會算的人兩種都會試 */ }, a = o.一般人, z = o.會仔細算的人;
  const cap = i ? (hard ? 30 : 40) : hard ? 40 : 50, c = [["什麼都不做（或只付現）都輸", -o.什麼都不做.win], [`無腦過關 ≤ ${cap}`, cap - o.無腦玩家.win], ["無腦三星 ≤ 10", 10 - o.無腦玩家.three]];
  if (hard) c.push(["仔細算：過關 ≥ 80", z.win - 80], ["仔細算：三星 ≥ 25", z.three - 25]);
  else c.push([`一般人過關 ≥ ${i ? 80 : 85}`, a.win - (i ? 80 : 85)], ["一般人三星 ≥ 20", a.three - 20], ["常看錯路過關 ≥ 60", o.一般人常看錯路.win - 60]);
  for (const [name, how] of LESSON[id]) { const x = (o[name] = how === "loki" ? f(P.casual(), { loki: true }) : f(P.casual(how))); const need = i >= 20 && LESSON[id].length > 1 ? 10 : 20; c.push([`${name}：過關或三星少 ${need}`, Math.max(a.win - x.win, a.three - x.three) - need]); }
  return { o, c };
}
/** 每種建築至少有一關、少了它就差 10 個百分點；每組二選一，兩邊各至少有一關比較好（差 3 以上）。先每關粗量，挑差最多的那一關換沒看過的局重量。 */
export function useful(n, from = 50000) {
  const best = {}, C = R.CFG, d = (a, b) => Math.max(a[0] - b[0], a[1] - b[1]), note = (k, at, f) => { const v = f(n, from); if (!(best[k]?.[0] >= v)) best[k] = [v, at, f]; };
  for (const hard of [false, true]) R.LEVELS.forEach((l, i) => {
    const at = `第 ${i + 1} 關${hard ? "困難" : "普通"}`, rate = (p, m, o) => { P.setHard(hard); P.reseed(99); return P.rate(i, p(), m, true, o); };
    for (const t of R.TYPES.filter((t) => l.from[t] && (i || t !== "granary"))) {
      if (t !== "granary" && t !== "charm") for (const who of ["casual", "smart"]) note(t, at, (m, o) => d(rate(() => P[who](), m, o), rate(() => P[who]({ skip: [t] }), m, o)));
      const [a, b] = Object.keys(C[t].forks || {}); if (b) for (const [x, y] of [[a, b], [b, a]]) note(C[t].kind === "insure" ? t + "." + x : x, at, (m, o) => d(rate(() => P.gift(t, x), m, o), rate(() => P.gift(t, y), m, o)));
    }
  });
  for (const x of Object.values(best)) x[0] = x[2](n * 4, from + 7e6); return best;
}
if (process.argv[1].endsWith("td-sim.mjs")) {
  const n = +process.argv[2] || 300, only = +process.argv[3] || 0, from = +process.argv[4] || 50000; let ok = true;
  R.LEVELS.forEach((l, i) => { if (only && only !== i + 1) return; for (const hard of [false, true]) { const { o, c } = check(i, n, hard, from); console.log(`第 ${i + 1} 關 ${l.id}　${hard ? "困難" : "普通"}　` + Object.entries(o).map(([k, v]) => `${k} ${Math.round(v.win)}/${Math.round(v.three)}`).join("・")); for (const [t, x] of c) { if (x < 0) console.log("  ✗", t, `差 ${(-x).toFixed(1)}`); ok &&= x >= 0; } } });
  if (!only || only === 99) for (const [k, [v, at]] of Object.entries(useful(Math.min(n, 100), from))) { const need = R.CFG[k] ? 10 : 3, good = v >= need; console.log(good ? "✓" : "✗", k, `最多差 ${Math.round(v)}（${at}）`); ok &&= good; }
  console.log(ok ? "門檻都過了" : "有門檻沒過"); process.exit(ok ? 0 : 1);
}

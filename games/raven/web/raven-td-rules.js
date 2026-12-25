// 「渡鴉的預言」塔防版的規則：純計算、不碰 DOM，狀態可以直接存成 JSON。數值都在 CFG（scripts/td-sim.mjs 的門檻要過）。
// 座標是抽象的棋盤：x 0～130、y 0（路口）～100（長屋門口），畫面大小怎麼變都不影響規則。
export const VERSION = 2;
export const CFG = {
  years: 6, house: 10, start: 9, salary: 6, plague: 5,
  // 糧倉：rate 每秒修多少、stock 一年的存糧、range 顧得到多遠；牧場：pay 每年生多少；保險：fee 每年保費；back 拆掉拿回幾成
  granary: { cost: 6, from: 1, rate: 6, stock: 60, range: 30, back: 0.5 },
  ranch: { cost: 4, from: 2, pay: 5, back: 1 }, rebound: [1, 2, 3],  // 牛瘟隔年牧場的收入是平常的幾倍，抽一個：去年少賺的不保證補回來
  insure: { cost: 3, from: 3, fee: 1, range: 30, back: 0.5 },
  up: { cost: 10, from: 4, mul: 2 },  // 擴建糧倉：修得快、存糧多，都乘 mul
  small: { hp: 11, grow: 1.025, speed: 9.7, dmg: 1 }, big: { hp: 88, grow: 1.075, speed: 4.2, dmg: 3 },
  waves: [[3, 0], [5, 0], [6, 1], [8, 1], [9, 1], [10, 3]],  // 每年 [小意外, 大意外]
  gap: 1.3,  // 兩件意外隔幾秒
};
export const ROADS = [
  { name: "峽灣海面", small: "漁船補破洞", pts: [[18, 0], [18, 35], [45, 62], [52, 100]] }, { name: "森林", small: "斧頭崩口", pts: [[50, 0], [50, 30], [45, 62], [52, 100]] },
  { name: "雪原", small: "風寒", pts: [[80, 0], [80, 30], [85, 62], [78, 100]] }, { name: "山路", small: "鄰村婚宴送禮", pts: [[112, 0], [112, 35], [85, 62], [78, 100]] },
];
export const SLOTS = [[34, 17], [65, 17], [96, 17], [20, 66], [110, 66], [65, 78], [27, 90], [103, 90]];

/** 路 r 在 y 的 x。 */
export function roadX(r, y) {
  const p = ROADS[r].pts; let i = 1; while (i < p.length - 1 && y > p[i][1]) i++;
  const [x0, y0] = p[i - 1], [x1, y1] = p[i]; return x0 + (x1 - x0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
}
export const covers = (slot, r, y, range) => Math.hypot(roadX(r, y) - SLOTS[slot][0], y - SLOTS[slot][1]) <= range;

function rng(s) { let a = s.seed >>> 0; s.seed = (a + 0x6d2b79f5) >>> 0; a = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
/** 這一年會來什麼：年初就排好，渡鴉照這張表預告。 */
function wave(s) {
  const [small, big] = CFG.waves[s.year - 1], out = [];
  // 四條路洗牌輪流來，不會整年都擠同一條（少看一點運氣）
  let bag = []; const road = () => { if (!bag.length) { bag = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
  for (let i = 0; i < small; i++) out.push({ road: road(), big: false });
  for (let i = 0; i < big; i++) out.splice(1 + Math.floor(rng(s) * out.length), 0, { road: road(), big: true });
  return out.map((e, i) => ({ ...e, at: 0.5 + i * CFG.gap, y: -1, hp: hp(e.big, s.year), max: hp(e.big, s.year), state: "wait" }));
}
const hp = (big, year) => { const c = big ? CFG.big : CFG.small; return Math.round(c.hp * c.grow ** (year - 1)); };

export function newGame(seed) {
  const s = { v: VERSION, seed: seed >>> 0, year: 1, money: CFG.start, house: CFG.house, slots: SLOTS.map(() => null), phase: "plan", t: 0, foes: [], loki: false, sold: 0, stats: { fixed: 0, covered: 0, lostSmall: 0, lostBig: 0, empty: 0 }, had: {} };
  s.foes = wave(s); return s;
}
export const plagued = (s) => s.year === CFG.plague;
export const canBuild = (s, i, type) => !s.slots[i] && s.year >= CFG[type].from && s.money >= CFG[type].cost && s.phase !== "over";
export function build(s, i, type) {
  if (!canBuild(s, i, type)) return false;
  s.money -= CFG[type].cost; s.had[type] = true;
  s.slots[i] = { type, stock: type === "granary" ? CFG.granary.stock : 0, big: false, ready: type === "insure", paid: true };
  return true;
}
export const canUp = (s, i) => s.slots[i]?.type === "granary" && !s.slots[i].big && s.year >= CFG.up.from && s.money >= CFG.up.cost && s.phase !== "over";
export function upgrade(s, i) { if (!canUp(s, i)) return false; s.money -= CFG.up.cost; s.slots[i].big = true; s.slots[i].stock += full(s.slots[i]) - CFG.granary.stock; return true; }
export const full = (b) => CFG.granary.stock * (b.big ? CFG.up.mul : 1);
/** 拆掉拿回多少：糧倉、保險塔一半；牧場平常拿回全部，牛瘟那年只剩一半。 */
export const refund = (s, i) => { const b = s.slots[i]; return b ? Math.floor(CFG[b.type].cost * (b.type === "ranch" && plagued(s) ? 0.5 : CFG[b.type].back)) : 0; };
export function sell(s, i) { const x = refund(s, i); if (s.slots[i]) { s.money += x; s.slots[i] = null; } return x; }
export const ranches = (s) => s.slots.flatMap((b, i) => (b?.type === "ranch" ? [i] : []));
/** 聽洛基的：牛瘟那年把牧場全拆了。 */
export function lokiSell(s) { s.sold = ranches(s).length; const got = ranches(s).reduce((a, i) => a + sell(s, i), 0); s.loki = true; return got; }

export function start(s) { if (s.phase === "plan") { s.phase = "run"; s.t = 0; } }
/** 走 dt 秒。回傳這一步發生的事：{ k: "fixed"｜"covered"｜"leak"｜"empty"｜"yearEnd"｜"over", … } */
export function step(s, dt) {
  if (s.phase !== "run") return [];
  const ev = []; s.t += dt;
  s.foes.forEach((f, i) => {
    if (f.state === "wait" && s.t >= f.at) { f.state = "walk"; f.y = 0; }
    if (f.state !== "walk") return;
    f.y += (f.big ? CFG.big : CFG.small).speed * dt;
    if (f.y >= 100) { f.state = "leak"; const d = (f.big ? CFG.big : CFG.small).dmg; s.house = Math.max(0, s.house - d); s.stats[f.big ? "lostBig" : "lostSmall"] += d; ev.push({ k: "leak", i, d }); }
  });
  s.slots.forEach((b, n) => {
    if (!b) return; b.on = -1;
    if (b.type === "ranch") return;
    // 先顧離長屋最近的；保險只接大意外
    let best = -1; s.foes.forEach((f, i) => { if (f.state === "walk" && (b.type === "granary" || f.big) && covers(n, f.road, f.y, CFG[b.type].range) && (best < 0 || f.y > s.foes[best].y)) best = i; });
    if (best < 0) return;
    const f = s.foes[best];
    if (b.type === "insure") { if (b.ready && b.paid) { b.ready = false; f.state = "covered"; s.stats.covered++; ev.push({ k: "covered", i: best, n }); } return; }
    if (b.stock <= 0) return;
    const x = Math.min(CFG.granary.rate * (b.big ? CFG.up.mul : 1) * dt, b.stock, f.hp); b.stock -= x; f.hp -= x; b.on = best;
    if (b.stock <= 1e-9) { b.stock = 0; s.stats.empty++; ev.push({ k: "empty", n }); }
    if (f.hp <= 1e-9) { f.hp = 0; f.state = "fixed"; s.stats.fixed++; ev.push({ k: "fixed", i: best, n }); }
  });
  if (s.house <= 0) { s.phase = "over"; ev.push({ k: "over" }); }
  else if (s.foes.every((f) => f.state !== "wait" && f.state !== "walk")) { s.phase = s.year >= CFG.years ? "over" : "done"; ev.push({ k: s.phase === "over" ? "over" : "yearEnd" }); }
  return ev;
}
/** 進下一年：領薪水、牧場生錢、糧倉補滿、付保費。回傳帳目給畫面講。 */
export function nextYear(s) {
  if (s.phase !== "done") return null;
  s.year++; const n = ranches(s).length, back = s.year === CFG.plague + 1;
  if (back) s.rebound = CFG.rebound[Math.floor(rng(s) * CFG.rebound.length)];
  const ranch = plagued(s) ? 0 : n * CFG.ranch.pay * (back ? s.rebound : 1); let fee = 0;
  s.money += CFG.salary + ranch;
  s.slots.forEach((b) => {
    if (b?.type === "granary") b.stock = full(b);
    if (b?.type === "insure") { b.ready = b.paid = s.money >= CFG.insure.fee; if (b.paid) { s.money -= CFG.insure.fee; fee += CFG.insure.fee; } }
    if (b) b.on = -1;
  });
  s.foes = wave(s); s.phase = "plan"; s.t = 0;
  return { salary: CFG.salary, ranch, fee, back: back && n > 0 };
}
export const stars = (s) => (s.house <= 0 ? 0 : s.house >= CFG.house * 0.8 ? 3 : s.house >= CFG.house / 2 ? 2 : 1);

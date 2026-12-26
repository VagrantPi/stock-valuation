// 「渡鴉的預言」塔防版的規則：純計算、不碰 DOM，狀態可以直接存成 JSON。五關的數值都在 LEVELS（scripts/td-sim.mjs 的門檻要過）。
// 座標是抽象的棋盤：x 0～130、y 0（路口）～100（長屋門口），畫面大小怎麼變都不影響規則。
export const VERSION = 5;
export const PLACE = {
  sea: { name: "峽灣海面", small: "漁船補破洞", big: "漁船大修" }, wood: { name: "森林", small: "斧頭崩口", big: "屋頂壓壞" },
  snow: { name: "雪原", small: "風寒", big: "病倒" }, hill: { name: "山路", small: "鄰村婚宴送禮", big: "誤傷鄰人" },
};
// 五關共用。糧倉：rate 每秒修多少、stock 一年的存糧、range 顧得到多遠；牧場：pay 每年生多少；back 拆掉拿回幾成
// 保險：只接 on 那條路的意外（big＝大意外），一年 times 次，fee 每年保費；up：擴建糧倉，修得快、存糧多，都乘 mul
export const CFG = {
  house: 10,
  granary: { cost: 6, rate: 6, stock: 60, range: 30, back: 0.5 }, ranch: { cost: 4, pay: 5, back: 1 }, rebound: [1, 2, 3],
  pact: { cost: 3, fee: 1, range: 30, back: 0.5, on: "snow", big: true, times: 1 }, comp: { cost: 3, fee: 1, range: 30, back: 0.5, on: "hill", big: true, times: 1 },
  charm: { cost: 4, fee: 2, range: 30, back: 0.5, on: "wood", big: false, times: 1 },
  up: { cost: 10, mul: 2 }, small: { speed: 9.7, dmg: 1 }, big: { speed: 4.2, dmg: 3 }, gap: 1.3,  // gap：兩件意外隔幾秒
};
const road = (k, ...pts) => ({ k, ...PLACE[k], pts });
// from：第幾年開放（沒寫＝這關沒有）；waves：每年 [小意外, 大意外]；bigOn：大意外走哪幾條路；hp／grow：[小, 大] 要修多少、每年變多少
// easy：普通難度蓋掉哪些數字；bigDmg：大意外扣幾格
// vary 的關卡，每塊空地只能顧一條路：有一塊能同時守兩條，擴建它就贏了，不用看預告（td.test.mjs 會擋）
// vary：每年狀況不同 { share 小意外有幾成走最忙的那條路, size 各年件數乘幾倍（每局洗牌） }，有這項的關卡：糧倉要花錢補（fill：補一整倉多少萬）、年初可以搬（move 萬）、意外可以付現修（save：1 萬修多少）
// price：物價每年漲幾倍；winter：大寒冬 { from 抽一年開始, len, pay 薪水剩幾成, fill 糧倉只補回幾成 }
export const LEVELS = [
  { id: "home", years: 4, start: 9, salary: 6, vary: { share: 1, size: [0.6, 1, 1.5] }, fill: 2, move: 1, save: 2, range: 26,
    easy: { salary: 8, fill: 1, move: 0, save: 3, bigDmg: 2, hp: [9, 17] }, from: { granary: 1, up: 2 }, bigOn: ["sea"], hp: [9, 20], grow: [1, 1.03], waves: [[5, 0], [7, 0], [8, 1], [9, 1]],
    roads: [road("sea", [24, 0], [24, 30], [34, 60], [55, 100]), road("wood", [106, 0], [106, 30], [96, 60], [75, 100])], slots: [[48, 30], [10, 41], [84, 21], [119, 54], [58, 54]] },
  { id: "herd", years: 6, start: 18, salary: 6, plague: 4, vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, fill: 4, move: 1, save: 2, range: 24,
    easy: { start: 24, salary: 4, move: 0, save: 3, bigDmg: 2, hp: [8, 14], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [6, 0], [8, 1], [9, 1], [11, 1], [13, 1]] }, from: { granary: 1, ranch: 2, up: 3 }, bigOn: ["sea", "wood", "snow"], hp: [9, 22], grow: [1.025, 1.075], waves: [[4, 0], [5, 0], [7, 1], [9, 1], [11, 1], [13, 2]],
    roads: [road("sea", [16, 0], [16, 40], [28, 70], [50, 100]), road("wood", [65, 0], [65, 30], [58, 60], [65, 100]), road("snow", [114, 0], [114, 40], [102, 70], [80, 100])], slots: [[80, 43], [30, 19], [9, 67], [97, 37], [118, 74], [51, 15], [83, 65]] },
  { id: "pact", years: 6, start: 13, salary: 4, from: { granary: 1, ranch: 1, up: 3, pact: 2, comp: 2, charm: 2 }, bigOn: ["snow", "hill"], hp: [14, 152], grow: [1.04, 1.09], waves: [[3, 0], [5, 2], [7, 2], [10, 2], [12, 1], [12, 1]],
    roads: [road("sea", [18, 0], [18, 35], [45, 62], [52, 100]), road("wood", [50, 0], [50, 30], [45, 62], [52, 100]), road("snow", [80, 0], [80, 30], [85, 62], [78, 100]), road("hill", [112, 0], [112, 35], [85, 62], [78, 100])], slots: [[34, 17], [65, 17], [96, 17], [20, 66], [110, 66], [65, 78], [27, 90], [103, 90]] },
  { id: "wolf", years: 7, start: 11, salary: 10, price: 1.13, from: { granary: 1, ranch: 1, up: 3, pact: 2, comp: 2 }, bigOn: ["snow", "hill"], hp: [13, 88], grow: [1.06, 1.035], waves: [[4, 0], [5, 0], [6, 1], [7, 2], [10, 0], [10, 1], [10, 2]],
    roads: [road("sea", [16, 0], [16, 25], [36, 45], [24, 70], [52, 100]), road("wood", [46, 0], [46, 20], [65, 42], [65, 100]), road("snow", [84, 0], [84, 20], [65, 42], [65, 100]), road("hill", [114, 0], [114, 25], [94, 45], [106, 70], [78, 100])], slots: [[31, 14], [65, 14], [99, 14], [49, 59], [81, 59], [14, 48], [116, 48], [14, 88]] },
  { id: "winter", years: 9, start: 10, salary: 7, winter: { from: [4, 5, 6], len: 3, pay: 0.7, fill: 0.4 }, from: { granary: 1, ranch: 1, up: 3, pact: 2, comp: 2 }, bigOn: ["snow", "hill"], hp: [12, 100], grow: [1.05, 1.005], waves: [[4, 0], [4, 0], [6, 1], [7, 1], [8, 0], [8, 1], [9, 2], [9, 3], [10, 2]],
    roads: [road("sea", [18, 0], [18, 30], [40, 55], [40, 75], [55, 100]), road("wood", [50, 0], [50, 25], [40, 55], [40, 75], [55, 100]), road("snow", [80, 0], [80, 25], [90, 55], [90, 75], [75, 100]), road("hill", [112, 0], [112, 30], [90, 55], [90, 75], [75, 100])], slots: [[34, 15], [65, 15], [96, 15], [65, 48], [65, 76], [20, 70], [110, 70], [24, 94], [106, 94]] },
];
/** 普通難度：第 1、2 關把 easy 蓋上去（只放寬數字，地圖和規則一樣）；其他關沒有分難度。 */
const EASY = LEVELS.map((l) => (l.easy ? { ...l, ...l.easy } : l));
export const rules = (s) => (s.hard ? LEVELS : EASY)[s.level];
const L = rules;

/** 路 r 在 y 的 x。 */
export function roadX(l, r, y) {
  const p = LEVELS[l].roads[r].pts; let i = 1; while (i < p.length - 1 && y > p[i][1]) i++;
  const [x0, y0] = p[i - 1], [x1, y1] = p[i]; return x0 + (x1 - x0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
}
export const covers = (l, slot, r, y, range = LEVELS[l].range || CFG.granary.range) => Math.hypot(roadX(l, r, y) - LEVELS[l].slots[slot][0], y - LEVELS[l].slots[slot][1]) <= range;
export const INSURE = ["pact", "comp", "charm"];

function rng(s) { let a = s.seed >>> 0; s.seed = (a + 0x6d2b79f5) >>> 0; a = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
/** 洗牌輪流抽：不會整年都擠同一條路（少看一點運氣）。 */
const dealer = (s, all) => { let bag = []; return () => { if (!bag.length) { bag = [...all]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); }; };
/** 這一年會來什麼：年初就排好，渡鴉照這張表預告。 */
function wave(s) {
  const l = L(s), out = [], a = dealer(s, l.roads.map((_, i) => i)), b = dealer(s, l.roads.flatMap((r, i) => (l.bigOn.includes(r.k) ? [i] : [])));
  let [small, big] = l.waves[s.year - 1]; const main = l.vary ? s.busy[s.year - 1] : -1;
  if (l.vary) { small = Math.round(small * s.size[s.year - 1]); if (s.size[s.year - 1] < 1) big = Math.max(0, big - 1); else if (s.size[s.year - 1] > 1) big++; }
  for (let i = 0; i < small; i++) out.push({ road: l.vary && i < small * l.vary.share ? main : a(), big: false });
  if (l.vary) for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  for (let i = 0; i < big; i++) out.splice(Math.min(1, out.length) + Math.floor(rng(s) * out.length), 0, { road: b(), big: true });
  const hp = (big) => Math.round(l.hp[+big] * (l.grow[+big] * (l.price || 1)) ** (s.year - 1));
  return out.map((e, i) => ({ ...e, at: 0.5 + i * CFG.gap, y: -1, hp: hp(e.big), max: hp(e.big), state: "wait" }));
}

export function newGame(level, seed, hard = false) {
  const l = rules({ level, hard }), s = { v: VERSION, level, hard: hard && !!LEVELS[level].easy, seed: seed >>> 0, year: 1, money: l.start, house: CFG.house, slots: l.slots.map(() => null), phase: "plan", t: 0, foes: [], loki: false, sold: 0, rebound: 0, stats: { fixed: 0, covered: 0, lostSmall: 0, lostBig: 0, empty: 0, fee: 0 }, had: {} };
  s.cold = l.winter ? l.winter.from[Math.floor(rng(s) * l.winter.from.length)] : l.plague || 0;  // 壞年頭從第幾年開始
  // vary：每年哪條路最忙（busy）、是平年還是荒年（size），整局抽好；每局的總量一樣，只有順序不同
  if (l.vary) { const a = dealer(s, l.roads.map((_, i) => i)), z = dealer(s, l.vary.size); s.busy = l.waves.map(a); s.size = l.waves.map((_, i) => (i ? z() : 1)); }
  s.foes = wave(s); return s;
}
const len = (s) => L(s).winter?.len || 1;
/** 壞年頭（牛瘟、大寒冬）：牧場沒收入。 */
export const plagued = (s) => s.cold > 0 && s.year >= s.cold && s.year < s.cold + len(s);
/** 大寒冬第幾年，0＝不是。 */
export const winter = (s) => (L(s).winter && plagued(s) ? s.year - s.cold + 1 : 0);
/** 洛基來的那一年：壞年頭的第一年。 */
export const lokiYear = (s) => s.cold > 0 && s.year === s.cold;
const priced = (s, n) => Math.round(n * (L(s).price || 1) ** (s.year - 1));
export const cost = (s, type) => priced(s, CFG[type].cost);
export const fee = (s, type) => priced(s, CFG[type].fee);
export const pay = (s) => priced(s, CFG.ranch.pay);
export const open = (s, type) => s.year >= (L(s).from[type] || Infinity);
export const canBuild = (s, i, type) => !s.slots[i] && open(s, type) && s.money >= cost(s, type) && s.phase !== "over";
export function build(s, i, type) {
  if (!canBuild(s, i, type)) return false;
  s.money -= cost(s, type); s.had[type] = (s.had[type] || 0) + 1;
  s.slots[i] = { type, stock: type === "granary" ? CFG.granary.stock : 0, big: false, left: CFG[type].times || 0 };
  return true;
}
export const canUp = (s, i) => s.slots[i]?.type === "granary" && !s.slots[i].big && open(s, "up") && s.money >= cost(s, "up") && s.phase !== "over";
export function upgrade(s, i) { if (!canUp(s, i)) return false; s.money -= cost(s, "up"); s.had.up = (s.had.up || 0) + 1; s.slots[i].big = true; s.slots[i].stock += full(s.slots[i]) - CFG.granary.stock; return true; }
export const full = (b) => CFG.granary.stock * (b.big ? CFG.up.mul : 1);
/** 補滿這座糧倉要多少錢。只有年初能補、能搬；開始後來不及準備的，只能付現修。 */
export const fillCost = (s, i) => { const b = s.slots[i]; return b?.type === "granary" && L(s).fill ? Math.ceil(((full(b) - b.stock) / CFG.granary.stock) * L(s).fill - 1e-9) : 0; };
export function fill(s, i) { const c = fillCost(s, i); if (!c || s.money < c || s.phase !== "plan") return false; s.money -= c; s.slots[i].stock = full(s.slots[i]); return true; }
/** 把糧倉 i 連糧食一起搬到空地 j。 */
export const canMove = (s, i) => s.slots[i]?.type === "granary" && L(s).move >= 0 && s.phase === "plan" && s.money >= L(s).move;
export function move(s, i, j) { if (!canMove(s, i) || s.slots[j]) return false; s.money -= L(s).move; s.slots[j] = s.slots[i]; s.slots[i] = null; return true; }
/** 付現金馬上修好一件走在路上的意外（save：1 萬能修多少；比先存糧貴）。 */
export const saveCost = (s, i) => (L(s).save && s.foes[i]?.state === "walk" ? Math.ceil(s.foes[i].hp / L(s).save) : 0);
export function save(s, i) { const c = saveCost(s, i); if (!c || s.money < c || s.phase !== "run") return false; s.money -= c; s.stats.saved = (s.stats.saved || 0) + 1; s.stats.cash = (s.stats.cash || 0) + c; s.foes[i].hp = 0; s.foes[i].state = "fixed"; return true; }
/** 拆掉拿回多少：糧倉、保險塔一半；牧場平常拿回全部，壞年頭只剩一半。 */
export const refund = (s, i) => { const b = s.slots[i]; return b ? Math.floor(cost(s, b.type) * (b.type === "ranch" && plagued(s) ? 0.5 : CFG[b.type].back)) : 0; };
export function sell(s, i) { const x = refund(s, i); if (s.slots[i]) { s.money += x; s.slots[i] = null; } return x; }
export const ranches = (s) => s.slots.flatMap((b, i) => (b?.type === "ranch" ? [i] : []));
/** 聽洛基的：把牧場全拆了。 */
export function lokiSell(s) { s.sold = ranches(s).length; const got = ranches(s).reduce((a, i) => a + sell(s, i), 0); s.loki = true; return got; }

export function start(s) { if (s.phase === "plan") { s.phase = "run"; s.t = 0; } }
/** 這座建築管不管這件意外。 */
const minds = (s, b, f) => b.type === "granary" || (L(s).roads[f.road].k === CFG[b.type].on && f.big === CFG[b.type].big);
/** 走 dt 秒。回傳這一步發生的事：{ k: "fixed"｜"covered"｜"leak"｜"empty"｜"yearEnd"｜"over", … } */
export function step(s, dt) {
  if (s.phase !== "run") return [];
  const ev = []; s.t += dt;
  s.foes.forEach((f, i) => {
    if (f.state === "wait" && s.t >= f.at) { f.state = "walk"; f.y = 0; }
    if (f.state !== "walk") return;
    f.y += (f.big ? CFG.big : CFG.small).speed * dt;
    if (f.y >= 100) { f.state = "leak"; const d = f.big ? L(s).bigDmg || CFG.big.dmg : CFG.small.dmg; s.house = Math.max(0, s.house - d); s.stats[f.big ? "lostBig" : "lostSmall"] += d; ev.push({ k: "leak", i, d }); }
  });
  s.slots.forEach((b, n) => {
    if (!b) return; b.on = -1;
    if (b.type === "ranch") return;
    // 先顧離長屋最近的
    let best = -1; s.foes.forEach((f, i) => { if (f.state === "walk" && minds(s, b, f) && covers(s.level, n, f.road, f.y, CFG[b.type].range) && (best < 0 || f.y > s.foes[best].y)) best = i; });
    if (best < 0) return;
    const f = s.foes[best];
    if (b.type !== "granary") { if (b.left > 0) { b.left--; f.state = "covered"; s.stats.covered++; ev.push({ k: "covered", i: best, n }); } return; }
    if (b.stock <= 0) return;
    const x = Math.min(CFG.granary.rate * (b.big ? CFG.up.mul : 1) * dt, b.stock, f.hp); b.stock -= x; f.hp -= x; b.on = best;
    if (b.stock <= 1e-9) { b.stock = 0; s.stats.empty++; ev.push({ k: "empty", n }); }
    if (f.hp <= 1e-9) { f.hp = 0; f.state = "fixed"; s.stats.fixed++; ev.push({ k: "fixed", i: best, n }); }
  });
  if (s.house <= 0) { s.phase = "over"; ev.push({ k: "over" }); }
  else if (s.foes.every((f) => f.state !== "wait" && f.state !== "walk")) { s.phase = s.year >= L(s).years ? "over" : "done"; ev.push({ k: s.phase === "over" ? "over" : "yearEnd" }); }
  return ev;
}
/** 進下一年：領薪水、牧場生錢、糧倉補滿、付保費。回傳帳目給畫面講。 */
export function nextYear(s) {
  if (s.phase !== "done") return null;
  s.year++; const n = ranches(s).length, back = s.cold > 0 && s.year === s.cold + len(s), w = L(s).winter, cold = winter(s);
  if (back) s.rebound = CFG.rebound[Math.floor(rng(s) * CFG.rebound.length)];
  const ranch = plagued(s) ? 0 : n * pay(s) * (back ? s.rebound : 1), salary = Math.round(priced(s, L(s).salary) * (cold ? w.pay : 1)); let paid = 0;
  s.money += salary + ranch;
  s.slots.forEach((b) => {
    if (b?.type === "granary" && !L(s).fill) b.stock = Math.min(full(b), b.stock + full(b) * (cold ? w.fill : 1));
    if (INSURE.includes(b?.type)) { const c = fee(s, b.type), ok = s.money >= c; b.left = ok ? CFG[b.type].times : 0; if (ok) { s.money -= c; paid += c; } }
    if (b) b.on = -1;
  });
  s.stats.fee += paid; s.foes = wave(s); s.phase = "plan"; s.t = 0;
  return { salary, ranch, fee: paid, back: back && n > 0 };
}
export const stars = (s) => (s.house <= 0 ? 0 : s.house >= CFG.house * 0.8 ? 3 : s.house >= CFG.house / 2 ? 2 : 1);

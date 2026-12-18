// 桌遊「自由之路」的規則：純計算，不碰畫面，瀏覽器（game.js）與 Node（scripts/sim_game.mjs）共用。
// 一條 80 格的路，一格＝半年（25 → 65 歲退休）；每走一格就結算六個月的收支。被動收入 ≥ 每月支出就獲勝；結局分十種（ending）。
// 路（格子種類與形狀）每局由 makeMap() 用亂數產生，存在 s.map。大環境事件和格子無關：時間到了就發生（timeline() 排好，存在 s.world）。
// 狀態是一個可以直接 JSON 存檔的物件；所有函式都直接修改它。卡片與數值在 game/cards.json。
export const VERSION = 11;  // 存檔格式版本：規則改到狀態結構時加 1，舊存檔會被丟棄

/** 可重現的亂數（mulberry32）：亂數狀態存在 s.rng，所以存檔後接續玩結果一致。 */
function rnd(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const noise = (s) => (rnd(s) + rnd(s) + rnd(s) - 1.5) * 2;  // 平均 0、標準差約 1
export const fmt = (n) => Math.round(n).toLocaleString("en-US");
/** 史實開局（mode.real）用的卡片：把 game/history.json 的資料蓋到 cards.json 上。其他開局直接回傳原本的 C。
 *  結果裡的 C.hist 就是史實資料；行情、大事件、標題都從那裡來，不用亂數。 */
export function edition(C, hist, level) {
  if (level === "first") return hist?.first ? firstEdition(edition(C, hist, "real")) : C;
  if (!hist || !C.modes.find((m) => m.id === level)?.real) return C;
  const K = hist.cards, over = (list, o) => list.map((x) => (o[x.id] ? { ...x, ...o[x.id] } : x));
  const assets = [...over(C.assets.filter((a) => !K.drop.includes(a.id)), K.assets), ...K.add];
  return { ...C, hist, assets, world: hist.events, wants: over(C.wants, K.wants), shocks: over(C.shocks, K.shocks),
    markets: [...C.markets.filter((m) => Object.keys(m.fx).every((k) => assets.some((a) => k.startsWith(a.id)))).map((m) => ({ ...m, years: K.marketYears[m.id] })), ...K.markets],
    stages: C.stages.map((g) => ({ ...g, scenes: g.scenes.map((z) => (K.spots[z.id] ? { ...z, spot: { ...z.spot, ...K.spots[z.id] } } : z)) })) };
}
/** 第 i 格（半年的結尾）是西元哪一年；不是史實開局就是 null。 */
export const yearAt = (C, i) => (C.hist ? C.hist.start + Math.max(0, Math.floor(((i - 1) * C.rules.months) / 12)) : null);
const A = (C, id) => C.assets.find((x) => x.id === id);

/** 牌堆：洗牌後依序抽，抽完才重洗，所以同一張牌不會一直重複出現。 */
function draw(s, key, list, ok = () => true) {
  for (let tries = 0; tries < 2; tries++) {
    const d = (s.decks[key] ||= []);
    if (!d.length) {
      for (const c of list) for (let i = 0; i < (c.w || 1); i++) d.push(c.id);
      for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    }
    while (d.length) { const id = d.pop(), c = list.find((x) => x.id === id); if (c && ok(c)) return c; }
  }
  return list.find(ok) || list[0];
}

/** 現在在第幾個人生階段（0 起算）。 */
/** 難度（cards.json 的 modes）：寒冬幾次、多久沒薪水、跌多少、意外多貴、銀行打幾折賣。 */
export const mode = (s, C) => C.modes.find((m) => m.id === s.mode) || C.modes[0];
export const stage = (s, C, i = s.steps) => Math.min(C.stages.length - 1, Math.floor(i / (C.rules.len / C.stages.length)));
const inStage = (s, C) => (c) => !c.stages || c.stages.includes(stage(s, C) + 1);  // 卡片的 stages 是 1 起算

/** 物價：誘惑與意外卡上的金額跟著每年的通貨膨脹變貴；說明文字裡的 {cost} 這類記號換成當時的金額。 */
const level = (s, C) => (1 + C.rules.inflate) ** ((s.steps * C.rules.months) / 12);
function priced(s, C, card, hard = 1) {  // hard：難度讓意外更貴（只有 cost）
  const k = level(s, C), c = { ...card, ...(card.cost ? { cost: card.cost * hard } : {}) };
  for (const [f, u] of [["cost", 1000], ["gain", 1000], ["pay", 100], ["keep", 100], ["baseUp", 100]]) if (c[f]) c[f] = Math.round((c[f] * k) / u) * u;
  c.desc = c.desc.replace(/\{(\w+)\}/g, (_, f) => fmt(c[f]));
  return c;
}

/** 依權重抽下一格的種類。before 是前面的格子；機會最多連 2 格、其他種類不連續；前 5 格都沒有機會就一定給機會。 */
function tile(s, w, before) {
  const [b, a] = before.slice(-2);
  if (before.length >= 5 && !before.slice(-5).includes("opp")) return "opp";
  const pool = Object.entries(w).filter(([k]) => !(k === a && (k !== "opp" || k === b)));
  let r = rnd(s) * pool.reduce((x, [, v]) => x + v, 0);
  for (const [k, v] of pool) { if (r < v) return k; r -= v; }
  return pool[0][0];
}
const pickOf = (s, list) => list[Math.floor(rnd(s) * list.length)];

/** 路的形狀：每個人生階段從四種走法抽一種。run 橫走幾格、up 往前幾格、turn 折返的機率。 */
const SHAPES = [
  { run: [2, 4], up: [1, 2], turn: 0.7 },  // 蛇行
  { run: [1, 2], up: [1, 1], turn: 0.1 },  // 階梯
  { run: [4, 4], up: [2, 3], turn: 1 },    // 繞大圈：每次都走到底再折返
  { run: [2, 3], up: [4, 6], turn: 0.5 },  // 長直路
];
/** 畫出路線：回傳 { xy 每格的 [欄, 列], forks }。欄 0–4，列越大越往前；折返時至少往前 2 列，所以路不會貼著自己。
 *  岔路從中間欄（2）直直往前時分開：左右兩條對稱、長度相同，走完再回到中間欄。 */
function route(C, s) {
  const N = C.rules.len, per = N / C.stages.length, xy = [[2, 0]], forks = [], R = ([a, b]) => a + Math.floor(rnd(s) * (b - a + 1));
  const skip = Math.floor(rnd(s) * C.stages.length), want = C.stages.map((_, g) => (g === skip ? 0 : g * per + (g ? 3 : 4) + Math.floor(rnd(s) * 3))).filter(Boolean);
  const shape = C.stages.map(() => pickOf(s, SHAPES));
  let x = 2, y = 0, dir = rnd(s) < 0.5 ? -1 : 1, first = true;
  const go = (dx, dy, n) => { for (; n > 0; n--) xy.push([(x += dx), (y += dy)]); }, room = (d) => (d > 0 ? 4 - x : x);
  while (xy.length <= N) {
    if (want.length && xy.length > want[0]) {  // 先回到中間欄，再分岔
      want.shift();
      if (x !== 2) { const d = x < 2 ? 1 : -1; go(0, 1, d === dir ? 1 : 2); go(d, 0, Math.abs(x - 2)); dir = d; }
      go(0, 1, 2);
      const wide = rnd(s) < 0.6 ? 2 : 1, k = wide === 2 ? R([2, 3]) : R([3, 4]), a = xy.length - 1, x0 = x, y0 = y;
      const side = (d) => [...Array.from({ length: wide }, (_, i) => [x0 + d * (i + 1), y0]), ...Array.from({ length: k }, (_, i) => [x0 + d * wide, y0 + i + 1]), ...Array.from({ length: wide - 1 }, (_, i) => [x0 + d * (wide - 1 - i), y0 + k])];
      const left = side(-1), right = side(1);
      xy.push(...left); y = y0 + k; xy.push([x0, y]);
      forks.push({ a, b: xy.length - 1, alt: { xy: right }, pick: null });
      go(0, 1, 2); dir = rnd(s) < 0.5 ? -1 : 1; first = true;
      continue;
    }
    const sh = shape[Math.min(shape.length - 1, Math.floor((xy.length - 1) / per))];
    if (!first) {
      let nd = rnd(s) < sh.turn ? -dir : dir; if (room(nd) < 1) nd = -nd;
      go(0, 1, Math.max(nd === dir ? 1 : 2, R(sh.up))); dir = nd;
    } else if (room(dir) < 1) dir = -dir;
    first = false;
    go(dir, 0, Math.min(room(dir), R(sh.run)));
  }
  xy.length = N + 1;
  return { xy, forks };
}
/** 產生這一局的路：
 *  t[i] 每格的種類、xy[i] 每格在格線上的 [欄, 列]；sc 每個階段是哪一種場景（cards.json scenes 的順序）；seed 沿路景物用的亂數種子；
 *  forks 岔路：第 a 格分開、第 b 格會合，t／xy 裡是第一條，alt 是另一條；way 是兩條路的名稱；pick 選了哪一條（null 還沒選）。
 *  保證：任意連續 6 格至少 1 個機會；每階段不算岔路至少 2 個進修、剛好 1 個地標（走到一定會停）。 */
export function makeMap(C, s) {
  const N = C.rules.len, G = C.stages.length, per = N / G;
  let m; do m = route(C, s); while (m.forks.length !== G - 1 || m.forks.some((f) => f.a < 7 || f.a % per < 2 || Math.floor(f.a / per) !== Math.floor((f.b + 1) / per)));
  const { xy, forks } = m, t = ["start"], inFork = (i) => forks.some((f) => i >= f.a && i <= f.b);
  for (const f of forks) { const one = Math.floor(rnd(s) * C.forks.length); f.way = [one, (one + 1 + Math.floor(rnd(s) * (C.forks.length - 1))) % C.forks.length]; }
  /** 填一條岔路：至少 2 格是這條路的主題，最後一格不是機會（會合的那格固定是機會）。 */
  const fill = (way, n, before) => {
    const key = way.key; let out;
    do { out = []; while (out.length < n) out.push(tile(s, way.w, [...before, ...out])); } while (out.at(-1) === "opp" || out.filter((k) => k === key).length < 2);
    return out;
  };
  for (let i = 1; i < N; i++) {
    const f = forks.find((z) => z.a + 1 === i);
    if (f) {
      const n = f.b - f.a - 1, [p, q] = f.way.map((w) => C.forks[w]); const main = fill(p, n, t); do f.alt.t = fill(q, n, t); while ([...f.alt.t].sort().join() === [...main].sort().join());  // 兩條的內容一定不同
      t.push(...main, "opp"); f.way = [p.name, q.name]; i = f.b; continue;
    }
    t.push(tile(s, C.stages[stage(s, C, i)].w, t));
  }
  for (let g = 0; g < G; g++) {
    const free = []; for (let i = Math.max(5, g * per + 3); i < (g + 1) * per - 1; i++) if (t[i] !== "opp" && !inFork(i)) free.push(i);
    const spot = pickOf(s, free); t[spot] = "spot";
    const quiz = () => { let n = 0; for (let i = g * per; i < (g + 1) * per; i++) if (t[i] === "quiz" && !inFork(i)) n++; return n; };
    while (quiz() < 2) {
      const ok = []; for (let i = Math.max(1, g * per); i < (g + 1) * per; i++) if (!["opp", "quiz", "spot"].includes(t[i]) && !inFork(i) && t[i - 1] !== "quiz" && t[i + 1] !== "quiz" && !forks.some((f) => f.b + 1 === i || f.a - 1 === i)) ok.push(i);
      if (!ok.length) return makeMap(C, s);  // 極少數排不下：整張重畫
      t[pickOf(s, ok)] = "quiz";
    }
  }
  t[N] = "goal";
  return { t, xy, forks, sc: C.stages.map((g) => Math.floor(rnd(s) * g.scenes.length)), seed: Math.floor(rnd(s) * 2 ** 30) };
}

/** 大環境的時間軸：第幾格（半年）發生什麼，按時間排好。寒冬平均分散、前 6 年沒有；其餘從 cards.json 的 world 抽，
 *  有 then 的是前後成對的兩件事（狂熱 → 退燒），中間會夾別的事。 */
function timeline(s, C) {
  if (C.hist) return C.hist.events.map((e) => ({ at: e.at, id: e.id }));
  const M = mode(s, C), K = M.slumps, pairs = C.world.filter((e) => e.then), tails = pairs.map((e) => e.then), single = C.world.filter((e) => !e.then && !tails.includes(e.id) && e.id !== "slump");
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const heads = mix([...pairs.map((e) => e.id), ...mix(single).slice(0, M.events - 2 * pairs.length).map((e) => e.id)]), rest = [], wait = [];
  for (const id of heads) { const due = wait.shift(); rest.push(id); if (due) rest.push(due); const e = pairs.find((x) => x.id === id); if (e) wait.push(e.then); }
  rest.push(...wait);
  const n = rest.length + K, cold = new Set(Array.from({ length: K }, (_, k) => Math.round(((k + 0.6) * n) / K))), gap = (C.rules.len - 12) / n, out = [];
  for (let i = 0; i < n; i++) out.push({ at: Math.round(7 + i * gap + rnd(s) * (gap - 5)), id: cold.has(i) || !rest.length ? "slump" : rest.shift() });
  return out;
}
const eventOf = (C, id) => C.world.find((e) => e.id === id);
/** 走過第 a 格之後到第 b 格為止的報紙標題：大事件發生前 omen 格會先有預兆；史實開局是當年的新聞。 */
const news = (s, C, a, b) => C.hist ? C.hist.news.filter((n) => n.at > a && n.at <= b) : s.world.flatMap((w) => { const i = w.at - C.rules.omen; return i > a && i <= b && w.at > b ? [{ at: i, text: eventOf(C, w.id).omen }] : []; });

/** 前世記憶的係數（cards.json memories 的 fx），沒有這項就用原本的值。 */
const mem = (s, C, key, def) => C.memories.find((m) => m.id === s.mem)?.fx?.[key] ?? def;
/** 卡債年利率。 */
export const rate = (s, C) => mem(s, C, "cardRate", C.rules.cardRate);
/** 重生時翻開的三張卡：{ birth 身世 id, mem 前世記憶 id 或 null }。ends：收集過的結局，只會抽到拿過的記憶。 */
export function deal(C, level, ends = [], seed = (Math.random() * 2 ** 31) | 0, must = null) {
  const s = { rng: seed | 0 }, mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const b = mix(C.births.filter((x) => x.mode === level)), m = mix(C.memories.filter((x) => ends.includes(x.id)));
  const k = b.findIndex((x) => x.id === must); if (k > 2) [b[2], b[k]] = [b[k], b[2]];  // 指定的挑戰需要某個身世：三張裡一定有它
  return b.slice(0, 3).map((x, i) => ({ birth: x.id, mem: m.length ? m[i % m.length].id : null }));
}
/** 開新的一局。life：deal() 的其中一張（不給就是沒有身世、沒有記憶的標準開局）。 */
export function newGame(C, seed = (Math.random() * 2 ** 31) | 0, level = C.modes[0].id, life = {}) {
  const s = { v: VERSION, mode: level, rng: seed | 0, pos: 0, steps: 0, cash: C.start.cash, salary: C.start.salary, base: C.start.expenses,
    px: {},       // 每種資產現在的行情：id → { value 每份價格, income 每份每月收入 }（沒持有也會變動）
    assets: {},   // 持有：id → { n 份數, cost 總成本, loan 房貸總額 }
    loans: [],    // 分期：{ name, pay 每月, left 剩幾個月 }
    card: 0,      // 卡債本金（循環利息）
    mood: 3,      // 心情 0–5：買誘惑會加、忍住不買會減，歸零就報復性消費（規則在 choose() 的 want）
    why: { snow: 0, loan: 0, shock: 0, hot: 0 },  // 卡債是怎麼來的（累計金額）：循環利息、分期與亂花、意外、借錢買股票。破產時決定是哪一種結局
    out: 0,       // 寒冬：還有幾格沒有薪水
    part: false,  // 寒冬時有沒有接臨時工（有的話領 partPay 成的薪水）
    warned: false,  // 這一波卡債銀行是不是已經打過電話
    perks: [],    // 買過的「投資自己」：health 醫療花費減半、salary 加薪、study 進修加薪更多
    decks: {}, pending: null, over: null, end: null, log: [] };  // end：結局 id（cards.json 的 endings）
  for (const a of C.assets) s.px[a.id] = { value: a.value, income: a.income };
  const B = C.births.find((x) => x.id === life.birth);
  for (const x of [B, C.memories.find((m) => m.id === life.mem)]) if (x) for (const [k, to] of [["cash", "cash"], ["salary", "salary"], ["base", "base"], ["mood", "mood"], ["card", "card"], ["out", "out"]]) s[to] += x[k] || 0;
  if (B) { s.birth = B.id; s.why.snow = s.card; if (B.loan) s.loans.push({ name: B.loan.name, pay: B.loan.pay, left: B.loan.months }); }
  s.mem = life.mem || null;
  s.ch = { owe: 0, sold: 0, buy: [] };  // 理財挑戰用的紀錄：新增卡債幾次、賣過幾次資產（含被銀行賣掉）、買過哪幾種。更新前的存檔沒有這個欄位，那一局就不算挑戰
  s.map = makeMap(C, s);
  s.world = timeline(s, C);
  s.next = 0;      // 下一件大事件是 s.world 的第幾件
  s.todo = false;  // 大事件處理完之後，還要處理腳下這一格
  if (C.hist) {
    s.q = 0;         // 已經過了幾季（history.json q 的位置）
    s.late = false;  // 大事件發生在半年的中間：後一季的行情等玩家決定之後才跑
    s.hs = {};       // 每個歷史關頭選了什麼（事件 id → PICKS 的代號），結算和朋友比較用
    s.bet = 0;       // 跟同事一起買台股的錢
    s.paper = [];    // 還沒給玩家看的報紙標題（基金分割）
    s.sh = { lv: 1, u: 0, pool: 0, d: 0, e: 0 };  // 對照組「同樣的錢都買指數、從不賣」：lv 指數漲到幾倍、u 對照組的份數、pool 玩家賣掉後還沒再投入的錢、d／e 玩家／對照組領到的配息
    for (const a of C.assets) if (a.rate) s.px[a.id].income = (a.value * C.hist.q[a.rate][0]) / 1200;
  }
  return s;
}

/* ── 從狀態算出來的數字 ─────────────────────────────────────── */
export const held = (s) => Object.entries(s.assets).filter(([, h]) => h.n > 0);
export const passive = (s) => held(s).reduce((a, [id, h]) => a + h.n * s.px[id].income, 0);
export const cardPay = (s, C) => Math.round((s.card * rate(s, C)) / 12);
export const expenses = (s, C) => s.base + s.loans.reduce((a, l) => a + l.pay, 0) + cardPay(s, C) + pledgePay(s, C);
/** 現在每個月實際領到的薪水（寒冬時沒有，接臨時工有一部分）。 */
export const wage = (s, C) => (s.out > 0 ? (s.part ? Math.round(s.salary * mem(s, C, "partPay", C.slump.partPay)) : 0) : s.salary);
export const net = (s, C) => wage(s, C) + passive(s) - expenses(s, C);
export const progress = (s, C) => passive(s) / expenses(s, C);
export const ageAt = (C, i) => C.start.age + (i * C.rules.months) / 12;  // 第 i 格是幾歲
export const age = (s, C) => ageAt(C, s.steps);
/** 一筆持股現在賣掉能拿到多少（出租套房要先還掉房貸）。 */
export const worth = (s, id) => { const h = s.assets[id]; return h ? h.n * s.px[id].value - (h.loan || 0) : 0; };
export const assetValue = (s) => held(s).reduce((a, [id]) => a + worth(s, id), 0);
/** 買一份要付多少現金（出租套房只付頭期款）。 */
export const price = (s, a) => Math.round(s.px[a.id].value * (a.loanPct ? 1 - a.loanPct : 1));
/** 卡片上顯示的數字：殖利率（%）與本益比（倍，虧損中的公司是 null）。 */
export function facts(s, C, a, k = 1) {  // k：這一次的行情倍數（quote），價格、殖利率、本益比都跟著它
  const p = s.px[a.id], yld = (p.income * 12) / (p.value * k) * 100;
  const yr = (i) => (i * C.rules.months) / 12, L = a.later, cut = L ? Math.min(s.steps, L.at) : s.steps;
  const pe = a.pe ? (a.pe * ((p.value * (p.sp || 1)) / (a.value * (p.e || 1)))) / (1 + (a.eg || 0)) ** yr(cut) / (L ? (1 + L.eg) ** yr(s.steps - cut) : 1) : null;
  return { price: Math.round(price(s, a) * k), income: Math.round(p.income), yld, pe: pe && pe * k };
}

function note(s, C, kind, text, good) { s.log.push({ age: age(s, C), kind, text, good }); }
/** 給剛寫進紀錄的決定補上：p 做完後的自由進度、d 這個決定讓進度變了多少（結算的回顧用）。 */
function mark(s, C, from, pr0) { const p = progress(s, C); for (let i = from; i < s.log.length; i++) { s.log[i].p = p; s.log[i].d = i === s.log.length - 1 ? p - pr0 : 0; } }
function spend(s, amt, why) {  // 付錢；現金不夠的部分變成卡債，並記下原因。回傳刷了多少
  s.cash -= amt;
  if (s.cash >= 0) return 0;
  const owe = -s.cash; s.card += owe; s.cash = 0; s.why[why] += owe; if (s.ch) s.ch.owe++;
  return owe;
}
function repay(s, k) {  // 還卡債：各種成因等比例減少，why 永遠是「現在還欠的錢」的組成
  k = Math.min(k, s.cash, s.card); if (k <= 0) return;
  const left = (s.card - k) / s.card; s.cash -= k; s.card -= k;
  for (const w in s.why) s.why[w] *= left;
}
/** 不工作的話，現金加資產（扣掉欠的錢）還能撐幾年。結算時分出退休的三種結局。 */
export function lasts(s, C) {
  const gap = expenses(s, C) - passive(s), own = s.cash + assetValue(s) - s.card - s.loans.reduce((a, l) => a + l.pay * l.left, 0);
  return gap <= 0 ? Infinity : Math.max(0, own / gap / 12);
}
function ending(s, C) {
  if (s.over === "bust") { const k = { snow: 1, loan: 1, shock: 2, hot: 2 };  // 意外與借錢押寶是起因、利息是後果，所以算重一點
    return Object.keys(k).reduce((m, x) => (s.why[x] * k[x] > s.why[m] * k[m] ? x : m)); }
  const a = age(s, C), y = lasts(s, C), [a1, a2] = C.rules.earlyAges, [y1, y2] = C.rules.lastYears;
  return s.over === "win" ? (a < a1 ? "legend" : a < a2 ? "early" : "free") : y >= y1 ? "comfy" : y >= y2 ? "thrifty" : "work";
}
/** 史實開局的對照組：投入新的錢就同時買指數；賣掉拿回的錢先記在 pool，再投入時不重複算。gone：被拿去還債的錢，對照組也少同樣多。 */
function put(s, amt) { const h = s.sh; if (!h) return; const k = Math.min(amt, h.pool); h.pool -= k; h.u += (amt - k) / h.lv; }
function took(s, amt, gone) { const h = s.sh; if (!h) return; if (gone) h.u = Math.max(0, h.u - amt / h.lv); else h.pool += amt; }
/** 史實開局的對照：{ mine 玩家的投資, index 同樣的錢全部買指數並抱著不動 }，都含一路領到的配息。 */
export const versus = (s) => (s.sh?.u ? { mine: assetValue(s) + s.sh.pool + s.sh.d, index: s.sh.u * s.sh.lv + s.sh.e } : null);
/** 銀行強制賣資產時打幾折。 */
const fire = (s, C) => mode(s, C).fire + mem(s, C, "fire", 0);
const off10 = (k) => +(k * 10).toFixed(1);  // 0.35 → 3.5 折
/** 卡債超過上限：銀行先把資產打折賣掉抵債（從每月收入最少的賣起），抵完還超過才破產。回傳發生了什麼（沒有就是空字串）。 */
function seize(s, C) {
  if (s.card <= C.rules.bustDebt) return "";
  const names = [], pr0 = progress(s, C), n0 = s.log.length, cut = fire(s, C);
  repay(s, s.card);
  for (const [id] of held(s).sort(([a], [b]) => s.px[a].income / s.px[a].value - s.px[b].income / s.px[b].value)) {
    if (s.card <= 0) break;
    const w = worth(s, id) * cut; if (w <= 0) continue;
    names.push(A(C, id).name); s.cash += w; took(s, w, true); delete s.assets[id]; repay(s, s.card);
  }
  if (!names.length) return "";
  if (s.ch) s.ch.sold++;
  note(s, C, "repay", `被銀行強制賣掉${names.join("、")}抵債`, false); mark(s, C, n0, pr0);
  return `卡債超過 ${fmt(C.rules.bustDebt)} 元，銀行用市價的 ${off10(cut)} 折強制賣掉你的${names.join("、")}來抵債。`;
}
function finish(s, C) {  // 回傳銀行強制賣資產的說明
  if (s.over || s.first) return "";  // 第一世只照劇本結束
  const said = seize(s, C);
  if (s.card > C.rules.bustDebt) s.over = "bust";
  else if (passive(s) >= expenses(s, C)) s.over = "win";
  else if (s.steps >= C.rules.len) s.over = "time";
  if (s.over) { s.pending = null; s.end = ending(s, C); }
  if (s.card < C.rules.bustDebt * 0.3) s.warned = false;
  return said;
}

/** 走一格（半年）：收支入帳、分期遞減、行情變動、調薪；進入新的人生階段時生活費增加。 */
function step(s, C) {
  const n = net(s, C), mo = C.rules.months;
  if (n >= 0) s.cash += n * mo;
  else { const pay = s.loans.reduce((a, l) => a + l.pay, 0); spend(s, -n * mo, s.out > 0 ? "shock" : pay > cardPay(s, C) ? "loan" : "snow"); }
  for (const l of s.loans) l.left -= mo;
  s.loans = s.loans.filter((l) => l.left > 0);
  if (C.hist) {
    s.sh.d += passive(s) * mo; s.sh.e += (s.sh.u * s.sh.lv * A(C, "index").income * mo) / A(C, "index").value;
    s.was = Object.fromEntries(held(s).map(([id, h]) => [id, { w: worth(s, id), i: h.n * s.px[id].income }]));  // 大事件卡要說這半年變了多少
    s.late = !!C.hist.events.find((e) => e.mid && e.at === s.steps + 1);
  }
  for (let q = s.late ? 1 : 0; q < mo / 3; q++) market(s, C);
  const g0 = stage(s, C); s.steps++; const g1 = stage(s, C);
  if (s.out > 0 && !--s.out) s.part = false;
  if (s.steps % C.rules.raiseEvery === 0) s.salary += C.rules.raise + (s.mood >= 4 ? C.rules.moodRaise : 0);  // 固定調薪；心情好的人多加一點
  if (g1 > g0) s.base += C.stages[g1].up;
  s.base *= 1 + (C.rules.inflate * mo) / 12;  // 物價每年上漲，同樣的生活越來越貴
}
/** 過一季：每種資產的價格與配息各自變動。 */
function market(s, C) {
  if (C.hist) return quarter(s, C);
  for (const a of C.assets) {
    const p = s.px[a.id];
    if (a.vol || a.grow) {
      let k = 1 + (a.grow || 0) / 4 + (a.vol || 0) * noise(s);
      for (const j of a.jumps || []) if (rnd(s) < j.p) k = j.f;  // 少數時候的暴漲或暴跌
      p.value = Math.max(a.value * 0.02, p.value * Math.max(0.3, k));
    }
    if (p.up) { p.value *= p.up.k; if (!--p.up.q) delete p.up; }  // 大跌之後慢慢回升
    cycle(s, C, a, p); high(p);
    if (a.incFollow) p.income = a.income * (p.value / a.value) ** a.incFollow;  // 配息跟著行情走（指數基金、景氣循環股）
    else if (a.incGrow) p.income *= 1 + a.incGrow / 4;
  }
}

/** 史實開局過一季：跟著真實的指數、房價與利率走；個別公司再加上自己的起伏。 */
function quarter(s, C) {
  const Q = C.hist.q, i = s.q++; s.sh.lv *= Q.sp[i];
  for (const a0 of C.assets) {
    const p = s.px[a0.id], a = a0.later && s.steps >= a0.later.at ? { ...a0, ...a0.later } : a0, j = a.jolt?.[i] || 1;
    if (a.track) p.value *= Math.max(0.3, 1 + a.beta * (Q[a.track][i] - 1) + (a.grow || 0) / 4 + (a.vol ? a.vol * noise(s) : 0)) * j;
    if (j !== 1) p.e = (p.e || 1) * j;  // 金融海嘯那幾季銀行的獲利也跟著少
    if (a.rate) p.income = (a.value * Q[a.rate][i]) / 1200;
    else if (a.incFollow) p.income = (a.income * ((p.value * (p.sp || 1)) / a.value) ** a.incFollow) / (p.sp || 1);
    else p.income *= (1 + (a.incGrow || 0) / 4) * j;
    high(p); p.avg = p.avg ? p.avg * 0.92 + p.value * 0.08 : p.value;  // 近年平均（約 3 年），史實開局用它判斷貴或便宜
    if (p.value >= 2 * a.value && !a.loanPct) {  // 漲成兩倍就 1 份拆成 2 份，一份的價格才不會貴到買不起
      p.value /= 2; p.income /= 2; p.hi /= 2; p.avg /= 2; p.sp = (p.sp || 1) * 2;
      if (s.assets[a.id]?.n) { s.assets[a.id].n *= 2; s.paper.push({ at: s.steps, text: `${a.name}漲太多，1 份拆成 2 份。總價值不變，你現在有 ${s.assets[a.id].n} 份` }); }
    }
  }
}

/** 這一次碰到的行情：個股、指數基金、套房有便宜／合理／偏貴（rules.quote 的 k 是價格倍數；套房只影響頭期款），配息不變，帳面價值照合理價算。
 *  一般開局看資產的冷熱（cycle()）：熱的時候報價偏貴，而且之後可能泡沫破裂；冷的時候便宜。史實開局看真實行情和近年平均（p.avg）差多少。債券、定存、第一世不套用。 */
export const QUOTES = { cheap: "便宜", fair: "合理", pricey: "偏貴" };
const HEAT = ["stock", "index", "rent"];
function quote(s, C, a) {
  const M = C.rules.quote; if (!M || s.first || !HEAT.includes(a.cat)) return { k: 1, id: "" };
  const p = s.px[a.id], avg = p.avg || p.value, i = C.hist ? (p.value > avg * M.hiR ? 2 : p.value < avg * M.loR ? 0 : 1) : (p.cy || 0) + 1;
  return { k: M.k[i], id: Object.keys(QUOTES)[i] };
}
/** 一般開局每季：資產的冷熱 p.cy（-1 冷、0 正常、1 熱），只影響機會卡上的報價。正常時有 hot 的機率變熱、cold 的機率變冷（從近期高點跌超過 dip 也會變冷）；
 *  熱的時候每季有 cool 的機率回到正常，冷的時候 thaw 的機率回到正常。 */
function cycle(s, C, a, p) {
  const M = C.rules.quote; if (!M || !HEAT.includes(a.cat)) return;
  const r = rnd(s), cy = p.cy || 0;
  if (cy === 1) { if (r < M.cool) p.cy = 0; }
  else if (cy === -1) { if (r < M.thaw) p.cy = 0; }
  else if (r < M.hot) p.cy = 1;
  else if (r < M.hot + M.cold || p.value < (p.hi || p.value) * (1 - M.dip)) p.cy = -1;
}
const high = (p) => { p.hi = Math.max((p.hi || p.value) * 0.97, p.value); };  // 近期高點：每季打 97 折，很久以前的高點慢慢不算數

/** 機會卡上的一檔：這一次的報價與選項（side 0 的選項代號是 one、max、all、debt；side 1 加上 "1"）。 */
function offer(s, C, a, side) {
  const R = C.rules, md = quote(s, C, a), pr = Math.round(price(s, a) * md.k), h = s.assets[a.id], card = a.later && s.steps >= a.later.at ? { ...a, ...a.later } : a;
  const can = Math.floor(s.cash / pr), keep = reserve(s, C), safe = Math.floor((s.cash - keep) / pr);
  const lend = a.cat === "stock" ? Math.floor(R.borrow / pr) : 0;  // 借錢買（預借現金，算進卡債）：只有個股有，離卡債上限太近就借不到
  const cap = (n) => (a.max ? Math.min(n, a.max - (h?.n || 0)) : n), most = cap(safe), all = cap(can), x = side ? String(side) : "";
  return { card, price: pr, fair: price(s, a), quote: md.id, facts: facts(s, C, a, md.k), own: h?.n || 0, opts: [
    { id: "one" + x, side, label: h?.n ? "加碼 1 份" : "買 1 份", sub: `${fmt(pr)} 元`, off: can < 1 },
    { id: "max" + x, side, label: `買 ${most} 份`, sub: `留 ${R.reserveMonths} 個月生活費`, off: most < 2, n: most },
    ...(all > Math.max(1, most) ? [{ id: "all" + x, side, label: `全押 ${all} 份`, sub: "幾乎不留現金", n: all }] : []),
    ...(lend && s.card + lend * pr * (1 + (R.borrowFee || 0)) <= R.bustDebt ? [{ id: "debt" + x, side, label: `借錢買 ${lend} 份`, sub: `卡債，年利率 ${Math.round(rate(s, C) * 100)}%，先收 ${Math.round((R.borrowFee || 0) * 100)}% 手續費`, n: lend }] : [])] };
}

const STOP = new Set(["spot"]);  // 走到一定停下來的格子
/** 擲骰並走到新格子。回傳 { d 點數, from, to, pays, seized 銀行強制賣資產的說明 }；pays 是每走一格的入帳：{ c 現金變化, owe 現金不夠而多出的卡債 }。
 *  格子要玩家決定的事放在 s.pending。走到地標一定停下來；大事件發生的那半年也會停，先處理大事件再處理格子。news 是這段路上看到的報紙標題。 */
export function roll(s, C, quiz = []) {
  if (s.over || s.pending) return null;
  const d = s.first ? C.hist.first.dice[s.next] : 1 + Math.floor(rnd(s) * 6), from = s.pos, pays = [], due = () => s.world[s.next]?.at === s.steps;
  for (let i = 0; i < d && s.steps < C.rules.len && (s.first || s.card <= C.rules.bustDebt) && !(i && (STOP.has(s.map.t[s.pos]) || due())); i++) { const c = s.cash, k = s.card; step(s, C); s.pos = s.steps; pays.push({ c: s.cash - c, owe: s.card - k }); }
  const seized = finish(s, C);
  if (!s.over) { if (due()) happen(s, C, eventOf(C, s.world[s.next++].id)); else land(s, C, quiz); }
  return { d, from, to: s.pos, pays, seized, news: s.over ? [] : [...news(s, C, from, s.pos), ...(s.paper || []).splice(0)].sort((a, b) => a.at - b.at) };
}

/** 大環境事件發生：先影響行情，再讓玩家決定怎麼應對。act 是應對方式：slump 失業、crash 大跌、hot 狂熱，其餘只是知道了。 */
function happen(s, C, e) {
  if (s.first) return scene(s, C, e);
  const M = mode(s, C), R = C.rules, opts = [];
  // 史實開局的行情已經在 step() 跑過了，這裡只算這半年差多少
  const hit = !C.hist ? shake(s, C, e.id === "slump" ? M.fx : e.fx, e.heal) : !e.act && !e.lay ? [] : held(s).filter(([id]) => s.was[id] && (e.act !== "hot" || id === e.asset)).map(([id, h]) => ({ id, name: A(C, id).name, dv: worth(s, id) - s.was[id].w, di: h.n * s.px[id].income - s.was[id].i }));
  s.todo = true;
  if (e.base) s.base *= e.base;
  if (e.id === "slump") return jobless(s, C, e, M.out, hit);
  if (e.lay && !s.out && rnd(s) < e.lay) return jobless(s, C, { ...e, desc: e.desc + e.laid }, M.out, hit);
  if (e.safe) e = { ...e, desc: e.desc + (s.out ? "" : e.safe) };
  if (e.bet) { const amt = Math.floor((s.cash * e.bet) / 1000) * 1000;
    s.pending = { t: "world", card: e, hit, opts: [{ id: "in", label: "跟著出錢", sub: `${fmt(amt)} 元，手上現金的一半`, amt, off: amt < 10000 }, { id: "no", label: "不跟" }] }; return; }
  const buy = (id) => { const a = A(C, id), n = Math.min((a.max || Infinity) - (s.assets[id]?.n || 0), Math.floor((s.cash - reserve(s, C)) / price(s, a))); return n > 0 ? [{ id: "add", label: `${held(s).some(([x]) => x === id) ? "加碼" : "買進"} ${n} 份`, sub: a.name, n, a: id }] : []; };
  const own = held(s).filter(([id]) => (e.act === "hot" ? id === e.asset : ["stock", "index"].includes(A(C, id).cat))).map(([id]) => id);
  if (e.act) opts.push({ id: "stay", label: own.length ? "抱著不動" : "先觀望" }, ...(own.length ? [{ id: "sell", label: own.every((id) => s.assets[id].n === 1) ? "賣掉" : "賣掉一半", sub: e.act === "hot" ? A(C, e.asset).name : "手上的股票與基金", ids: own }] : []), ...buy(e.act === "hot" ? e.asset : own.filter((id) => A(C, id).cat === "index" || s.px[id].income > 0).sort((a, b) => worth(s, b) - worth(s, a))[0] || "index"));  // 大跌時加碼手上最多的那一檔
  else opts.push({ id: "ok", label: "知道了" });
  s.pending = { t: "world", card: e, hit, opts };
}
/** 被裁員：接臨時工，或專心找工作。 */
function jobless(s, C, e, out, hit) {
  const mon = out * C.rules.months;
  s.pending = { t: "slump", card: { ...e, desc: e.desc.replace("{months}", mon) }, hit, out, opts: [
    { id: "part", label: "接臨時工", sub: `期間領 ${Math.round(mem(s, C, "partPay", C.slump.partPay) * 100)}% 薪水，心情 −2` }, { id: "wait", label: "專心找工作", sub: `${mon} 個月沒有薪水` }] };
}

/** 行情卡與大事件：fx 的 key 是資產 id 或 cat，加 Income 表示改配息。heal：跌掉的部分之後 2 年內會回升幾成。回傳受影響的持股。 */
function shake(s, C, fx, heal) {
  const hit = [];
  for (const a of C.assets) {
    const p = s.px[a.id], f = fx[a.id] ?? fx[a.cat], fi = fx[a.id + "Income"] ?? fx[a.cat + "Income"];
    const before = worth(s, a.id), inc = (s.assets[a.id]?.n || 0) * p.income;
    if (f) p.value *= f;
    if (f < 1 && heal) p.up = { q: 8, k: (1 + (1 / f - 1) * heal) ** (1 / 8) };
    if (fi) p.income *= fi;
    if (a.incFollow && f) p.income = a.income * (p.value / a.value) ** a.incFollow;
    if (s.assets[a.id]?.n && (f || fi)) hit.push({ id: a.id, name: a.name, dv: worth(s, a.id) - before, di: s.assets[a.id].n * p.income - inc });
  }
  return hit;
}
/** 「買 N 份」會留下的預備金：幾個月的支出，至少 reserve 元。 */
export const reserve = (s, C) => Math.max(C.rules.reserve, Math.ceil((C.rules.reserveMonths * expenses(s, C)) / 10000) * 10000);
function land(s, C, quiz) {
  const t = s.map.t[s.pos], R = C.rules, st = inStage(s, C), yr = yearAt(C, s.steps);
  if (t === "opp") {  // 一次給好幾檔（越後面的人生階段越多，rules.oppPick），只能買其中一檔：第一檔的選項代號照舊（one、max…），第 i 檔加上 i
    const ok = (x) => st(x) && (!x.max || (s.assets[x.id]?.n || 0) < x.max), got = [];
    for (let i = 0; i < (R.oppPick?.[stage(s, C)] || 2); i++) { const a = draw(s, "opp", C.assets, (x) => ok(x) && !got.includes(x)); if (got.includes(a)) break; got.push(a); }
    const two = got.map((a, i) => offer(s, C, a, i)), broke = two.every((d) => d.opts.every((o) => o.off));
    s.pending = { t, ...two[0], two, opts: [...two.flatMap((d) => d.opts), { id: "skip", label: broke ? "現金不夠，跳過" : two.length > 1 ? "都不買" : "不買" }] };
  } else if (t === "want") {
    const w = priced(s, C, draw(s, "want", C.wants, (x) => st(x) && !s.perks.includes(x.perk))); if (w.keep) w.keep = Math.round((w.keep * mem(s, C, "keep", 1)) / 100) * 100;
    const up = `心情 +${Math.min(w.joy, 5 - s.mood)}`;
    s.pending = { t, card: w, opts: [
      { id: "cash", label: "現金買", sub: `${fmt(w.cost)} 元，${up}`, off: s.cash < w.cost },
      { id: "loan", label: "分期買", sub: `每月 ${fmt(w.pay)} 元 × ${w.months} 期，${up}` },
      { id: "skip", label: "不買", sub: s.mood <= 1 ? "心情歸零：會報復性消費" : `心情 −1（剩 ${s.mood - 1} 顆）` }] };
  } else if (t === "shock") {
    s.pending = { t, card: priced(s, C, draw(s, "shock", C.shocks, (c) => st(c) && !(c.salaryMonths && s.out > 0)), mode(s, C).shock * mem(s, C, "shock", 1)), opts: [{ id: "ok", label: "知道了" }] };
  } else if (t === "market") {
    const m = draw(s, "market", C.markets, (x) => !x.years || (yr >= x.years[0] && yr <= x.years[1])), hit = shake(s, C, m.fx);
    s.pending = { t, card: m, hit, opts: [{ id: "ok", label: "知道了" }] };
  } else if (t === "quiz" && quiz.length) {
    const q = quiz[Math.floor(rnd(s) * quiz.length)];
    s.pending = { t, card: q, opts: [{ id: "no", label: "✕ 錯" }, { id: "yes", label: "✓ 對" }] };
  } else if (t === "spot") {
    const g = stage(s, C), c = C.stages[g].scenes[s.map.sc[g]].spot, lv = level(s, C);
    const big = (fx) => Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, k === "mood" || k === "perk" ? v : Math.round((v * lv) / 100) * 100]));
    s.pending = { t, card: c, opts: c.opts.map((o, i) => { const fx = big(o.fx || {}), cost = -(fx.cash || 0);
      return { ...o, id: "o" + i, fx, ...(o.luck ? { luck: { ...o.luck, win: big(o.luck.win), lose: big(o.luck.lose || {}) } } : {}), sub: [fxText(C, fx), o.luck && "結果看運氣"].filter(Boolean).join("，"), off: cost > 0 && s.cash < cost }; }) };
  } else after(s, C);
}
/** 事件處理完：先問卡債，再看前面是不是岔路（下一次擲骰可能走進去，所以要先選）。 */
function after(s, C) {
  offerRepay(s, C); if (!s.pending) offerFork(s);
}
function offerFork(s) {
  const k = s.map.forks.findIndex((f) => f.pick === null && s.pos + 6 > f.a); if (k < 0) return;
  const f = s.map.forks[k], n = (t) => { const c = {}; for (const x of t) c[x] = (c[x] || 0) + 1; return c; };
  s.pending = { t: "fork", k, card: { name: "前面有岔路", desc: "兩條路一樣長，遇到的事不一樣。選好之後就不能換了。" },
    opts: [[f.way[0], s.map.t.slice(f.a + 1, f.b)], [f.way[1], f.alt.t]].map(([name, t], i) => ({ id: "w" + i, label: name, count: n(t) })) };
}
/** 選岔路：t／xy 永遠是實際要走的那條；選第二條時和 alt 互換。 */
function takeFork(s, f, i) {
  f.pick = i; if (!i) return;
  const n = f.b - f.a - 1, t = s.map.t.splice(f.a + 1, n, ...f.alt.t), xy = s.map.xy.splice(f.a + 1, n, ...f.alt.xy);
  f.alt = { t, xy };
}
const fxText = (C, fx) => [fx.cash && (fx.cash > 0 ? `拿到 ${fmt(fx.cash)} 元` : `花 ${fmt(-fx.cash)} 元`), fx.salary && `月薪 ${fx.salary > 0 ? "+" : "−"}${fmt(Math.abs(fx.salary))}`, fx.base && `每月支出 ${fx.base > 0 ? "+" : "−"}${fmt(Math.abs(fx.base))}`,
  fx.mood && `心情 ${fx.mood > 0 ? "+" : "−"}${Math.abs(fx.mood)}`, fx.perk && C.perks[fx.perk]].filter(Boolean).join("，");
function offerRepay(s, C) {  // 有卡債又有現金：問要不要還；快到上限時銀行先打一次電話，可以賣資產還
  const lim = C.rules.bustDebt, own = Math.max(0, assetValue(s));
  if (s.card > lim * 0.6 && s.card > s.cash && !s.warned) {
    s.warned = true;
    s.pending = { t: "repay", card: { bank: true, name: "銀行來電", desc: `你的卡債已經 ${fmt(s.card)} 元，超過 ${fmt(lim)} 元，銀行就會用市價的 ${off10(fire(s, C))} 折賣掉你的資產。手上有現金 ${fmt(s.cash)} 元、資產 ${fmt(own)} 元，要先處理嗎？` },
      opts: [{ id: "pay", label: `用現金還 ${fmt(Math.min(s.card, s.cash))} 元`, amt: Math.min(s.card, s.cash), off: s.cash < 1000 },
        { id: "sell", label: "賣資產還債", sub: "照市價，從收入最少的賣", off: own < 1000 }, { id: "skip", label: "先不管" }] };
    return;
  }
  if (s.card <= 0 || s.cash < 1000) return;
  const amt = Math.min(s.card, s.cash);
  s.pending = { t: "repay", card: { name: "還卡債", desc: `你還有 ${fmt(s.card)} 元卡債，手上現金 ${fmt(s.cash)} 元。` },
    opts: [{ id: "pay", label: `還 ${fmt(amt)} 元`, amt }, { id: "skip", label: "先不還" }] };
}

const keepCalm = (s, C) => { const p = mem(s, C, "calm", 0); return p > 0 && rnd(s) < p; };
/** 進修答對加薪多少。 */
export const quizUp = (s, C) => C.rules.quizRaise + (s.perks.includes("study") ? C.rules.perkStudy : 0) + mem(s, C, "quiz", 0);

/** 玩家選了某個選項（quiz 是題庫：大事件之後腳下可能是進修格）。回傳 { text 發生了什麼, learn 學到什麼, good, cash 現金變化 }。 */
export function choose(s, C, id, quiz = []) {
  const p = s.pending;
  if (!p || s.over) return null;
  const o = p.opts.find((x) => x.id === id);
  if (!o || o.off) return null;
  if (s.first) return act(s, C, p, o);
  const d = p.t === "opp" && p.two ? p.two[o.side || 0] : p, c = d.card || p.card, R = C.rules, cash0 = s.cash, pas0 = passive(s), card0 = cardPay(s, C), pr0 = progress(s, C), n0 = s.log.length;
  let out = { text: "", learn: "", good: null };
  if (s.hs && c.after) s.hs[c.id] = pickCode(s, p, o);
  s.pending = null;
  if (p.t === "opp") {
    const n = id.startsWith("one") ? 1 : o.n || 0, kind = id.replace(/\d$/, "");
    if (n) {
      const h = (s.assets[c.id] ||= { n: 0, cost: 0, loan: 0 });
      const fee = kind === "debt" ? Math.round(n * d.price * (C.rules.borrowFee || 0)) : 0;  // 預借現金手續費：一借就收，馬上還也拿不回來
      if (kind === "debt") { s.card += n * d.price + fee; s.why.hot += n * d.price + fee; if (s.ch) s.ch.owe++; } else s.cash -= n * d.price;
      put(s, n * d.price); bought(s, c.id);
      h.n += n; h.cost += n * d.price;
      if (c.loanPct) h.loan += n * s.px[c.id].value * c.loanPct;
      const inc = n * s.px[c.id].income;
      out = { text: `${kind === "debt" ? "借錢" : ""}買了 ${n} 份${c.name}，花 ${fmt(n * d.price)} 元。${inc >= 1 ? `每月被動收入增加 ${fmt(inc)} 元。` : "它不配息，被動收入沒有增加。"}`, learn: c.learn, good: inc >= 1 ? true : null };
      const gap = Math.round(n * ((d.fair ?? d.price) - d.price));  // 和合理價差多少：偏貴時是負的
      if (d.quote === "pricey") { out.text += `買在偏貴的價格，帳面先少了 ${fmt(-gap)} 元。`; out.good = false; }
      else if (d.quote === "cheap") out.text += `買在便宜的價格，帳面先多了 ${fmt(gap)} 元。`;
      if (kind === "debt") { out.text += `多了 ${fmt(n * d.price + fee)} 元卡債（其中 ${fmt(fee)} 元是預借現金手續費），每月利息 ${fmt(cardPay(s, C) - card0)} 元。`; out.learn = C.borrowLearn; out.good = false; }
      note(s, C, "opp", `${kind === "debt" ? "借錢" : ""}買 ${n} 份${c.name}（${fmt(n * d.price)} 元${d.quote && d.quote !== "fair" ? "，" + QUOTES[d.quote] : ""}）`, kind === "debt" || d.quote === "pricey" ? false : null);
    } else { const names = (p.two || [p]).map((x) => x.card.name).join("、"); out = { text: `沒有買${names}。`, learn: c.learn, good: null }; if ((p.two || [p]).some((x) => s.cash >= x.price)) note(s, C, "opp", `沒有買${names}`, null); }
  } else if (p.t === "want") {
    if (id === "cash") { s.cash -= c.cost; s.fun++; out.text = `花 ${fmt(c.cost)} 元現金買了${c.name}。`; note(s, C, "want", `現金買${c.name}`, null); }
    else if (id === "loan") { s.loans.push({ name: c.name, pay: c.pay, left: c.months }); s.fun++; out.good = false;
      out.text = `分期買了${c.name}：接下來 ${c.months} 個月，每月支出多 ${fmt(c.pay)} 元（總共 ${fmt(c.pay * c.months)} 元，比現金價貴 ${fmt(c.pay * c.months - c.cost)} 元）。`; note(s, C, "want", `分期買${c.name}`, false); }
    else { out.text = `沒有買${c.name}，心情少一顆。`; out.good = true; }
    out.learn = C.wantLearn[id];
    if (id !== "skip") {
      s.mood = Math.min(5, s.mood + c.joy);
      if (c.keep) { s.base += c.keep; out.text += `之後每月開銷多 ${fmt(c.keep)} 元（${c.keepWhy}）。`; }  // 生活水準提高後，固定支出就回不去了
      if (c.perk) {  // 投資自己：留下長期的好處
        s.perks.push(c.perk); if (c.perk === "salary") s.salary += R.perkSalary;
        out.text += `從此${C.perks[c.perk]}。`; out.learn = c.learn; if (id === "cash") out.good = true;
      }
    } else if (note(s, C, "want", `忍住沒買${c.name}`, null), (s.mood > 1 && keepCalm(s, C) ? (out.text = `沒有買${c.name}，而且一點都不覺得可惜。`, s.mood) : --s.mood) <= 0) {  // 忍到心情歸零：報復性消費，花得比原本那樣東西還多
      const cost = Math.round(Math.min(c.cost, R.bingeCap) * R.bingeMult), owe = spend(s, cost, "loan");
      s.mood = 3;
      out = { text: `你忍了太久，心情歸零。某天晚上一口氣報復性消費，花掉 ${fmt(cost)} 元${owe ? `，其中 ${fmt(owe)} 元是刷卡借的` : ""}。心情回到 3 顆。`, learn: C.wantLearn.binge, good: false };
      note(s, C, "want", `報復性消費 ${fmt(cost)} 元`, false);
    }
  } else if (p.t === "shock") {
    if (c.gain) { s.cash += c.gain; out = { text: `現金增加 ${fmt(c.gain)} 元。`, learn: c.learn, good: true }; }
    else {
      if (c.baseUp) s.base += c.baseUp;
      const half = c.med && s.perks.includes("health"), cost = (c.cost || (c.salaryMonths || 0) * s.salary) * (half ? 0.5 : 1), owe = cost ? spend(s, cost, "shock") : 0;
      out = { text: c.baseUp ? `每月生活費從此多 ${fmt(c.baseUp)} 元。` : (half ? "你平常有在運動，恢復得快，花費減半。" : "") + (owe ? `要付 ${fmt(cost)} 元，現金不夠，刷卡借了 ${fmt(owe)} 元。` : `付了 ${fmt(cost)} 元。`),
        learn: c.learn || C.shockLearn[owe ? "card" : "ok"], good: owe || c.baseUp ? false : null };
      note(s, C, "shock", c.baseUp ? `${c.name}：每月支出增加` : owe ? `${c.name}：刷卡 ${fmt(owe)} 元` : `${c.name}：用現金撐過`, owe || c.baseUp ? false : true);
    }
  } else if (p.t === "slump") {
    s.out = p.out; s.part = id === "part"; if (s.part) s.mood = Math.max(1, s.mood - 2);
    const dv = p.hit.reduce((a, x) => a + x.dv, 0), gap = net(s, C);
    out = { text: `${s.part ? "你接了臨時工，先撐著。" : "你把時間都拿去找工作。"}${dv <= -1 ? `你的資產帳面少了 ${fmt(-dv)} 元。` : ""}接下來 ${s.out * R.months} 個月，每月結餘是 ${gap < 0 ? "−" : "+"}${fmt(Math.abs(gap))} 元。`, learn: c.learn, good: false };
    note(s, C, "slump", `${c.name}：${s.part ? "接臨時工撐著" : "專心找工作"}`, false);
  } else if (p.t === "world") {
    const dv = p.hit.reduce((a, x) => a + x.dv, 0), di = p.hit.reduce((a, x) => a + x.di, 0), say = [];
    if (Math.abs(dv) >= 1) say.push(`你的資產帳面${dv > 0 ? "多" : "少"}了 ${fmt(Math.abs(dv))} 元${Math.abs(di) >= 1 ? `，每月被動收入${di > 0 ? "增加" : "減少"} ${fmt(Math.abs(di))} 元` : ""}。`);
    if (id === "in") { s.cash -= o.amt; s.bet = o.amt; bought(s, "bet"); say.push(`你拿出 ${fmt(o.amt)} 元，和同事合買台股。`); }
    if (id === "no") say.push("你把錢留在手上。午休時間，只有你在吃便當。");
    if (c.pay) { if (s.bet) { const back = Math.round(s.bet * c.pay); s.cash += back; say.push(`你和同事合買的 ${fmt(s.bet)} 元，認賠出場只拿回 ${fmt(back)} 元。`); } else say.push("你沒有跟，所以沒有受傷。辦公室裡沒有人再聊股票了。"); }
    if (c.gain) { s.cash += c.gain; say.push(`你領到 ${fmt(c.gain)} 元的消費券。`); }
    if (c.cut && !s.out) { const amt = c.cut * s.salary, owe = spend(s, amt, "shock"); say.push(`公司放無薪假，少領 ${c.cut} 個月薪水（${fmt(amt)} 元）${owe ? `，其中 ${fmt(owe)} 元靠刷卡撐過` : ""}。`); }
    if (c.base) say.push(`每月生活費變成 ${fmt(s.base)} 元。`);
    if (id === "sell") for (const a of o.ids) say.push(sell(s, C, a, true).text);
    if (id === "add") { const a = A(C, o.a), pr = price(s, a), h = (s.assets[a.id] ||= { n: 0, cost: 0, loan: 0 }); s.cash -= o.n * pr; h.n += o.n; h.cost += o.n * pr; if (a.loanPct) h.loan += o.n * s.px[a.id].value * a.loanPct; put(s, o.n * pr); bought(s, a.id); say.push(`你買進 ${o.n} 份${a.name}，花 ${fmt(o.n * pr)} 元。`); }
    out = { text: say.join("") || (id === "stay" ? "你決定照原本的步調走。" : "這次對你沒有直接影響。"), learn: c.learns?.[id] || c.learn, good: dv + di * 100 >= 1 ? true : dv + di * 100 <= -1 || c.cut || c.base ? false : null };
    if (c.pay) { out.good = !s.bet; s.bet = 0; }
    if (id !== "sell") note(s, C, "world", `${c.name}${id === "add" ? `：${o.label}${A(C, o.a).name}` : id === "stay" ? "：沒有動作" : id === "in" ? "：跟著買" : id === "no" ? "：沒有跟" : ""}`, out.good);
  } else if (p.t === "market") {
    const dv = p.hit.reduce((a, x) => a + x.dv, 0), di = p.hit.reduce((a, x) => a + x.di, 0);
    out.text = !p.hit.length ? "你沒有受影響的資產。"
      : `你的${p.hit.map((x) => x.name).join("、")}帳面價值${dv >= 0 ? "增加" : "減少"} ${fmt(Math.abs(dv))} 元${Math.abs(di) >= 1 ? `，每月被動收入${di >= 0 ? "增加" : "減少"} ${fmt(Math.abs(di))} 元` : ""}。`;
    out.good = !p.hit.length ? null : dv + di * 100 >= 0;
    out.learn = c.learn;
  } else if (p.t === "quiz") {
    const ok = (id === "yes") === c.a, up = quizUp(s, C);
    if (ok) s.salary += up;
    out = { text: `${ok ? "答對了" : "答錯了"}，這句話是「${c.a ? "對" : "錯"}」的。${ok ? `進修有成，月薪增加 ${fmt(up)} 元。` : "這次沒有加薪。"}`, learn: c.why, good: ok };
    note(s, C, "quiz", ok ? `進修答對，加薪 ${fmt(up)} 元` : "進修答錯，沒有加薪", ok ? true : null);
  } else if (p.t === "repay") {
    if (id === "pay") { repay(s, o.amt); out = { text: `還了 ${fmt(o.amt)} 元卡債。`, learn: "先還利息最高的債，等於穩賺那個利率。", good: true }; note(s, C, "repay", `還卡債 ${fmt(o.amt)} 元`, true); }
    else if (id === "sell") {
      const names = [];
      for (const [aid] of held(s).sort(([a], [b]) => s.px[a].income / s.px[a].value - s.px[b].income / s.px[b].value)) {
        if (s.card <= 0) break; const w = worth(s, aid); if (w <= 0) continue;
        names.push(A(C, aid).name); s.cash += w; took(s, w, true); delete s.assets[aid]; repay(s, s.card);
      }
      if (s.ch && names.length) s.ch.sold++;
      out = { text: `賣掉${names.join("、")}還債，卡債剩 ${fmt(s.card)} 元。`, learn: "在還能自己決定賣什麼的時候先處理，比等到銀行強制賣掉好得多。", good: null };
      note(s, C, "repay", `賣掉${names.join("、")}還卡債`, null);
    } else out.text = c.bank ? "你掛掉了電話，卡債還在繼續生利息。" : "先不還卡債。";
  } else if (p.t === "fork") {
    const f = s.map.forks[p.k]; takeFork(s, f, +id[1]);
    out = { text: `走「${o.label}」。`, learn: "", good: null }; note(s, C, "fork", `岔路選了「${o.label}」`, null);
  } else if (p.t === "spot") {
    const give = (fx) => { if (fx.cash) { if (fx.cash < 0) spend(s, -fx.cash, "loan"); else s.cash += fx.cash; } s.salary += fx.salary || 0; s.base += fx.base || 0;
      if (fx.mood) s.mood = Math.max(1, Math.min(5, s.mood + fx.mood)); if (fx.perk && !s.perks.includes(fx.perk)) s.perks.push(fx.perk); };
    give(o.fx); out = { text: o.text, learn: o.learn || c.learn, good: o.good ?? null };
    if (o.luck) { const ok = rnd(s) < o.luck.p, fx = ok ? o.luck.win : o.luck.lose, got = fxText(C, fx); give(fx); out.text += (ok ? o.luck.yes : o.luck.no) + (got ? `（${got}）` : ""); out.good = ok; }
    note(s, C, "spot", `${c.name}：${o.label}`, out.good);
  }
  mark(s, C, n0, pr0);
  out.cash = s.cash - cash0; out.passive = passive(s) - pas0;
  const seized = finish(s, C); if (seized) { out.text += seized; out.good = false; }
  if (!s.over) { if (s.todo) { s.todo = false; if (s.late) { s.late = false; market(s, C); } land(s, C, quiz); } else if (p.t === "repay") offerFork(s); else if (p.t !== "fork") after(s, C); }
  return out;
}

/** 賣出持股（half＝賣一半，否則全部）。只能在擲骰前、沒有事件卡時賣。回傳 { text, pnl 賺賠, cash 拿回的現金 }。 */
export function sell(s, C, id, half = false) {
  const h = s.assets[id], a = A(C, id);
  if (!h?.n || s.pending || s.over || s.first) return null;  // 第一世的資產都押在銀行，不能自己賣
  const n = half ? Math.ceil(h.n / 2) : h.n, k = n / h.n, pr0 = progress(s, C), n0 = s.log.length;
  const got = Math.round(n * s.px[id].value - h.loan * k), cost = h.cost * k, pnl = got - cost, inc = n * s.px[id].income;
  if (s.ch) s.ch.sold++;
  s.cash += got; took(s, got); h.n -= n; h.cost -= cost; h.loan -= h.loan * k;
  if (!h.n) delete s.assets[id];
  const text = `賣出 ${n} 份${a.name}，拿回 ${fmt(got)} 元（${pnl >= 0 ? "賺" : "賠"} ${fmt(Math.abs(pnl))} 元）。${inc >= 1 ? `每月被動收入減少 ${fmt(inc)} 元。` : ""}`;
  note(s, C, "sell", `賣出 ${n} 份${a.name}：${pnl >= 0 ? "賺" : "賠"} ${fmt(Math.abs(pnl))} 元`, pnl >= 0);
  mark(s, C, n0, pr0);
  return { text, pnl, cash: got, passive: -inc };
}

/** 理財挑戰（條件與文案在 cards.json 的 challenges）。每一項回傳 { id, ok 完成, dead 這一局已經不可能, near 只差一點的文字 }。只看狀態，不影響遊戲。 */
const bought = (s, id) => { if (s.ch && !s.ch.buy.includes(id)) s.ch.buy.push(id); };
export const BASKET = 5;  // 雞蛋分籃要同時持有幾種
export function challenges(s, C) {
  if (!s.ch || s.first) return [];
  const win = s.over === "win", { owe, sold, buy } = s.ch, other = buy.filter((x) => x !== "index").length, kinds = held(s).length, v = versus(s), behind = v ? 1 - v.mine / v.index : 1;
  const T = {
    index: { ok: (win || s.end === "comfy") && buy.length > 0 && !other, dead: other > 0 },
    hold: { ok: win && !sold, dead: sold > 0, near: win && sold === 1 && "這一局只賣過 1 次資產" },
    broke: { ok: win, dead: s.birth !== "broke" },
    nocard: { ok: win && !owe, dead: owe > 0, near: win && owe === 1 && "這一局只欠過 1 次卡債" },
    basket: { ok: win && kinds >= BASKET, near: win && kinds === BASKET - 1 && `這一局自由時，手上有 ${kinds} 種資產` },
    beat: { ok: win && behind < 0, near: win && behind >= 0 && behind < 0.1 && `這一局的投資成果只比大盤少 ${Math.max(1, Math.round(behind * 100))}%` },
  };
  return C.challenges.filter((c) => C.modes.some((m) => !c.mode || m.id === c.mode)).map((c) => { const x = T[c.id], here = !c.mode || c.mode === s.mode; return { id: c.id, ok: here && !!x.ok, dead: !here || !!x.dead, near: (here && !x.ok && x.near) || "" }; });
}

/* ── 和朋友比選擇：史實開局的大事件每局都在同一年，把每個關頭選了什麼壓成一小段代碼放進分享連結 ── */
export const PICKS = { h: "抱著不動", n: "先觀望", s: "賣掉一半", x: "賣掉", a: "加碼", b: "買進", i: "跟著買", o: "沒有跟", p: "被裁員，接臨時工", w: "被裁員，專心找工作", k: "工作保住了", u: "本來就在找工作" };
function pickCode(s, p, o) {
  const own = p.opts.find((x) => x.id === "sell");
  return { stay: own ? "h" : "n", sell: o.label === "賣掉" ? "x" : "s", add: o.label?.startsWith("加碼") ? "a" : "b", in: "i", no: "o", part: "p", wait: "w", ok: s.out > 0 ? "u" : "k" }[o.id];
}
/** 要比較的歷史關頭（C 是史實開局的 C）。 */
export const moments = (C) => C.hist.events.filter((e) => e.after);
/** 真實的後來：從做決定的那一季季底開始算，不含股利；沒有行情資料的用事件自己的文字。 */
export function aftermath(C, e) {
  if (e.after.text) return `後來：${e.after.text}。`;
  const a = e.at * 2 - (e.mid ? 1 : 0), all = C.hist.q[e.after.k], b = Math.min(all.length, a + e.after.y * 4), k = all.slice(a, b).reduce((x, y) => x * y, 1) - 1;
  const at = (q) => `${C.hist.start + Math.floor((q - 1) / 4)}${[" 年 3 月底", " 年中", " 年 9 月底", " 年底"][(q - 1) % 4]}`;
  return `${at(a)}${b < a + e.after.y * 4 ? `到 ${at(b)}` : `起 ${e.after.y} 年`}，${{ sp: "S&P 500 ", ndx: "那斯達克", house: "美國房價" }[e.after.k]}${k < 0 ? "跌" : "漲"}了 ${Math.round(Math.abs(k) * 100)}%。`;
}
/** 名字：去掉控制與看不見的字元，最多 8 個字。 */
export const cleanName = (t) => [...String(t ?? "").replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 8).join("");
/** 代碼：版本 1＋身世＋結局＋第幾格（2 碼）＋自由進度（2 碼）＋每個關頭一碼（- 是還沒走到）＋「.名字」。身世與結局是清單裡的順序，所以 cards.json 只能往後加。 */
export function packRun(s, C, name = "") {
  const d = (v, w) => v.toString(36).padStart(w, "0"), real = C.births.filter((b) => b.mode === "real");
  return "1" + d(real.findIndex((b) => b.id === s.birth), 1) + d(C.endings.findIndex((e) => e.id === s.end), 1) + d(s.steps, 2) + d(Math.max(0, Math.min(999, Math.floor(100 * progress(s, C)))), 2)
    + moments(C).map((e) => s.hs[e.id] || "-").join("") + tag(name);
}
const tag = (name) => { const n = cleanName(name); return n && "." + btoa(String.fromCharCode(...new TextEncoder().encode(n))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const rename = (code, name) => code.split(".")[0] + tag(name);
/** 讀回代碼；網址可能被截斷或亂改，任何不合理都回傳 null。 */
export function readRun(code, C) {
  const ev = moments(C), m = new RegExp(`^1([0-9a-z])([0-9a-z])([0-9a-z]{2})([0-9a-z]{2})([-a-z]{${ev.length}})(?:\\.([\\w-]{1,48}))?$`).exec(typeof code === "string" ? code : ""); if (!m) return null;
  const [b, e, at, pct] = m.slice(1, 5).map((x) => parseInt(x, 36)), birth = C.births.filter((x) => x.mode === "real")[b], end = C.endings[e], pick = {};
  if (!birth || !end || at > C.rules.len || pct > 999) return null;
  for (const [i, x] of ev.entries()) { const c = m[5][i]; if (c === "-") continue;
    if (!(x.bet ? "io" : (x.act ? "hnsxab" : "ku") + (x.lay ? "pw" : "")).includes(c) || x.at > at) return null; pick[x.id] = c; }
  let name = ""; if (m[6]) try { name = cleanName(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(m[6].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))); } catch { return null; }
  return { code, name, birth: birth.id, end: end.id, over: end.over, a: Math.floor(ageAt(C, at)), pct, pick };
}

/* ── 重玩：排行榜的伺服器（worker/）用同一份規則把整局再跑一次，名次只認重玩的結果 ── */
/** 操作紀錄：r 擲骰、c<選項 id> 回應事件卡、s<資產 id> 全部賣出、h<資產 id> 賣一半。只記這三種會改變狀態的動作。 */
export const ACT_MAX = 400;  // 實測一局最多約 95 個
export function logAct(s, act) { if (s.rec && s.rec.acts.length < ACT_MAX) s.rec.acts.push(act); }
/** rec = { seed, mode, life: { birth, mem }, acts }；C 必須是那個開局的 C（史實開局要先 edition）。不合法就回傳 null，整局走完才回傳狀態。 */
export function replay(C, quiz, rec) {
  if (!rec || !Number.isInteger(rec.seed) || !Array.isArray(rec.acts) || rec.acts.length > ACT_MAX || !C.modes.some((m) => m.id === rec.mode)) return null;
  const life = rec.life || {}, b = life.birth == null ? null : C.births.find((x) => x.id === life.birth && x.mode === rec.mode);
  if ((life.birth != null && !b) || (life.mem != null && !C.memories.some((m) => m.id === life.mem))) return null;
  const s = newGame(C, rec.seed, rec.mode, { birth: b?.id, mem: life.mem ?? null });
  for (const a of rec.acts) {
    if (typeof a !== "string" || !a || s.over) return null;
    const k = a[0], id = a.slice(1);
    const ok = k === "r" ? !s.pending && roll(s, C, quiz) : k === "c" ? !!s.pending && choose(s, C, id, quiz) : k === "s" || k === "h" ? sell(s, C, id, k === "h") : null;
    if (!ok) return null;
  }
  return s.over ? s : null;
}

/** 伺服器重玩第一世（只有幸運局需要）：rec＝{ lucky, acts }；走完回傳狀態，否則 null。C 是 edition(…, "first")。 */
export function replayFirst(C, rec) {
  if (!rec || !Array.isArray(rec.acts) || rec.acts.length > ACT_MAX) return null;
  const s = firstLife(C, !!rec.lucky);
  for (const a of rec.acts) {
    if (typeof a !== "string" || !a || s.over) return null;
    const ok = a[0] === "r" ? !s.pending && roll(s, C) : a[0] === "c" ? !!s.pending && choose(s, C, a.slice(1)) : null;
    if (!ok) return null;
  }
  return s.over ? s : null;
}
/** 這一局（已結束）拿到的成就代號：結局 end:<id>、理財挑戰 ch:<id>、躲過第一世 first:escape。全站人數用同一組代號。 */
export function feats(s, C) {
  if (!s.over) return [];
  if (s.first) return s.end === "escape" ? ["first:escape"] : [];
  return [`end:${s.end}`, ...challenges(s, C).filter((x) => x.ok).map((x) => `ch:${x.id}`)];
}

/** 第一次財務自由（或已經完成過挑戰）之後才開放挑戰。 */
export const unlocked = (o) => Object.keys(o.done || {}).length > 0 || Object.values(o.best || {}).some((b) => b.age);
/** 結算時的「下一個目標」，只給一個：{ text, aim 挑戰 id, mode 開局 id }（後兩個可能沒有）。o：已經記入這一局的紀錄 { done, best, ends }。 */
export function nextGoal(s, C, o) {
  const done = o.done || {}, left = C.challenges.filter((c) => !done[c.id] && C.modes.some((m) => !c.mode || m.id === c.mode)), E = C.endings.find((e) => e.id === s.end);
  if (s.over !== "win") return { text: E.next.replace("{pct}", Math.max(0, Math.floor(100 * progress(s, C)))), aim: left.find((c) => c.id === s.aim)?.id };
  const st = challenges(s, C), near = left.find((c) => st.find((x) => x.id === c.id)?.near);  // 舊存檔沒有紀錄，st 是空的
  if (near) return { text: `${st.find((x) => x.id === near.id).near}。下次${near.fix}，就完成挑戰「${near.name}」。`, aim: near.id };
  const a = age(s, C), i = C.rules.earlyAges.findIndex((x) => a >= x && a - x <= 3), up = i >= 0 && C.endings.find((e) => e.id === ["legend", "early"][i]);
  if (up && !o.ends.includes(up.id)) { const h = Math.round((a - C.rules.earlyAges[i]) * 2) + 1;  // 要「不到」那個年紀，所以再早半年
    return { text: `你 ${Math.floor(a)} 歲自由，再早${h > 1 ? ` ${Math.floor(h / 2)} 年` : ""}${h % 2 ? "半" + (h > 1 ? "" : "年") : ""}，就是「${up.name}」。` }; }
  if (left.length) return { text: `換一種方法再贏一次。挑戰「${left[0].name}」：${left[0].rule}。`, aim: left[0].id };
  const m = C.modes.find((x) => !o.best[x.id]?.age);
  if (m) return { text: `「${m.name}」還沒有自由過：${m.desc}${/？$/.test(m.desc) ? "" : "。"}`, mode: m.id };
  return { text: `挑戰全部完成了。${mode(s, C).name}的最佳紀錄是 ${o.best[s.mode].age} 歲，還能再快嗎？` };
}

/** 結算時的稱號：看這一局做過的事，由上往下第一個符合的。 */
export function persona(s, C) {
  const times = (kind, head) => s.log.filter((l) => l.kind === kind && l.text.startsWith(head)).length;
  const own = held(s), val = (f) => own.filter(([id]) => f(A(C, id))).reduce((a, [id]) => a + worth(s, id), 0), all = val(() => true) || 1;
  const hot = ["chip", "bio", "ship", "paper", "tech"], a = Math.floor(age(s, C));
  const T = [
    [times("want", "分期買") >= 3, "分期付款收藏家", "每個月都只付一點點，加起來就變成很大一點。"],
    [times("want", "報復性消費") >= 2, "忍到爆炸的人", "平常太省，最後都在同一個晚上花光。"],
    [times("opp", "借錢買") >= 2, "借錢開槓桿的人", "賺的時候加倍開心，賠的時候加倍睡不著。"],
    [s.over === "bust", "卡債深淵探險家", "利息滾得比薪水快，這條路先到這裡。"],
    [times("opp", "買 ") + times("opp", "借錢買") === 0, "現金保管員", "錢都好好地放著，只是沒有請它們去工作。"],
    [s.over === "win" && a < 40, "提早下班的人", "別人還在趕捷運，你已經不用設鬧鐘了。"],
    [val((x) => hot.includes(x.id)) / all > 0.5, "追風的人", "哪裡熱門就往哪裡去，心臟要夠大顆。"],
    [times("sell", "賣出") >= 4, "快進快出的人", "手上的東西總是待不久。"],
    [(s.assets.rent?.n || 0) >= 2, "小鎮房東", "每個月都有人準時把房租交給你。"],
    [s.perks.length >= 2, "投資自己的人", "你最早買的資產，是你自己。"],
    [val((x) => x.cat === "index") / all > 0.4, "指數派信徒", "不選股，把整個市場都買下來。"],
    [own.length >= 5, "雞蛋分籃高手", "東邊不亮西邊亮，一家出事也不怕。"],
    [true, "穩穩走路的人", "沒有驚天動地，但一步一步都算數。"],
  ];
  const t = T.find((x) => x[0]);
  return { name: t[1], desc: t[2] };
}

/* ── 第一世：注定破產的序章（2005 年底 → 2009 年 3 月）──────────────
 * 資料在 history.json 的 first。骰子、事件、行情都固定，沒有亂數；選項都真的算錢，只影響撐多久、欠多少。
 * s.first＝{ peak 最高淨值, at 那是第幾格, left 最後還欠多少 }；s.pledge＝股票質押借款。
 * 「不管怎麼選都會破產」由 scripts/sim_game.mjs 窮舉全部選項證明，改數值後要重跑。 */
function firstEdition(R) {
  const F = R.hist.first;
  return { ...R, hist: { ...R.hist, events: F.events, news: [...R.hist.news.filter((n) => n.at < F.end), ...F.news] }, world: F.events, rules: { ...R.rules, raiseEvery: 999 },
    assets: [...R.assets.map((a) => (F.assets[a.id] ? { ...a, ...F.assets[a.id] } : a)), ...F.add] };
}
/** lucky：伺服器發的幸運票（約千分之一），咖啡那張卡會多一個「全部賣掉，還清借款」，選了就走 first.escape 的劇本（躲過）。
 *  s.first.out＝已經選了；躲過的結局是 s.over＝s.end＝"escape"，s.first.worth 是最後的淨資產。 */
export function firstLife(C, lucky = false) {
  const F = C.hist.first, s = newGame(C, F.seed, "first");
  Object.assign(s, { pos: F.start, steps: F.start, q: F.start * 2, cash: F.cash, salary: F.salary, base: F.base, mood: 5, pledge: F.pledge, first: { peak: 0, at: F.start, left: 0, lucky: !!lucky } });
  for (const f of s.map.forks) f.pick = 0;  // 序章不問岔路
  for (const [id, h] of Object.entries(F.own)) s.assets[id] = { loan: 0, ...h };
  for (const id in s.assets) { const a = A(C, id); s.px[id] = { value: a.value, income: a.income }; }
  top(s);
  return s;
}
/** 質押借款每個月的利息。 */
export const pledgePay = (s, C) => (s.pledge ? Math.round((s.pledge * C.hist.first.rate) / 12) : 0);
const stocks = (s, C) => held(s).map(([id]) => id).filter((id) => A(C, id).cat === "stock");
const stockValue = (s, C) => stocks(s, C).reduce((a, id) => a + worth(s, id), 0);
/** 第一世的質押狀況：{ value 股票市值, owe 借款, ratio 維持率 }。 */
export const pledge = (s, C) => (s.pledge > 0 ? { value: stockValue(s, C), owe: s.pledge, ratio: stockValue(s, C) / s.pledge } : null);
export const netWorth = (s) => s.cash + assetValue(s) - s.card - (s.pledge || 0);
function top(s) { const w = netWorth(s); if (w > s.first.peak) { s.first.peak = w; s.first.at = s.steps; } }
/** 賣掉大約 amt 元的股票（每檔照比例）還質押借款，回傳賣了多少。 */
function cutBack(s, C, amt) {
  const k = Math.min(1, amt / stockValue(s, C)); let got = 0;
  for (const id of stocks(s, C)) { const h = s.assets[id], n = Math.min(h.n, Math.ceil(h.n * k)); got += n * s.px[id].value; h.cost *= 1 - n / h.n; h.n -= n; if (!h.n) delete s.assets[id]; }
  const pay = Math.min(got, s.pledge); s.pledge -= pay; s.cash += got - pay;
  return got;
}
/** 賣掉 n 間套房：急著賣要打折，先還房貸，回傳拿回的現金。 */
function sellRooms(s, C, n) { const h = s.assets.rent, got = n * s.px.rent.value * C.hist.first.roomCut - (h.loan * n) / h.n; h.loan -= (h.loan * n) / h.n; h.cost -= (h.cost * n) / h.n; h.n -= n; if (!h.n) delete s.assets.rent; return got; }
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => fmt(o[k]));
const man = (x) => Math.round(x / 10000) * 10000;
function scene(s, C, e) {
  const F = C.hist.first, X = F.escape, V = stockValue(s, C), L = s.pledge, room = s.assets.rent?.n || 0;
  if (s.first.out) e = X.events.find((x) => x.of === e.id) || e;                    // 躲過的人，後面換成另一套劇本
  else if (s.first.lucky && e.id === X.at) e = { ...e, opts: [...e.opts, X.opt] };  // 幸運局才有的選項，外觀和其他選項一樣
  top(s);
  const more = Math.max(0, man((F.lend * V - L) / (1 - F.lend)));                 // 再借多少買股票，會剛好到銀行願意借的上限
  const short = Math.max(0, Math.ceil((L - V / F.call) / 10000) * 10000);          // 用現金補多少，維持率才回到門檻
  const hit = held(s).filter(([id]) => s.was[id]).map(([id, h]) => ({ id, name: A(C, id).name, dv: worth(s, id) - s.was[id].w, di: h.n * s.px[id].income - s.was[id].i }));
  const x = { more, half: man(more / 2), short, trim: man(V * F.trim), treat: F.treat, fee: man(L * F.fee), cut: man(V / 2), vacant: Math.min(2, room), help: X.help, owe: L, worth: V };
  if (e.lay) { s.out = 2; if (room) s.px.rent.income = (s.px.rent.income * (room - x.vacant) - F.vacant * x.vacant) / room; }  // 失業；空著的套房沒有房租，房貸照付
  s.pending = { t: e.lay ? "slump" : "world", card: { ...e, desc: fill(e.desc, x) }, hit: e.calm ? [] : hit, x, pledge: pledge(s, C),
    opts: e.opts.map((o) => ({ ...o, sub: o.sub && fill(o.sub, x), off: (o.id === "cash" && s.cash < short) || (o.id === "room" && !room) || (["more", "half"].includes(o.id) && x[o.id] < 50000) })) };
}
function act(s, C, p, o) {
  const x = p.x, F = C.hist.first, n0 = s.log.length, pr0 = progress(s, C), cash0 = s.cash, r = { ...x };
  if (o.id === "more" || o.id === "half") {
    const ids = stocks(s, C); let got = 0;
    for (const id of ids) { const n = Math.floor(x[o.id] / ids.length / s.px[id].value), h = s.assets[id], c = n * s.px[id].value; h.n += n; h.cost += c; got += c; }
    s.pledge += got; r.got = got;
  } else if (o.id === "treat") spend(s, F.treat, "loan");
  else if (o.id === "trim" || o.id === "cut") r.got = cutBack(s, C, x[o.id]);
  else if (o.id === "cash") { s.cash -= x.short; s.pledge -= x.short; }
  else if (o.id === "debt") { s.card += x.short; s.pledge -= x.short; }
  else if (o.id === "room") { r.got = sellRooms(s, C, 1); const pay = Math.min(Math.max(0, r.got), x.short); s.cash += r.got - pay; s.pledge -= pay; }
  else if (o.id === "wait") { s.card += x.fee; }
  else if (o.id === "exit") { r.got = cutBack(s, C, Infinity); s.first.out = true; }  // 隱藏選項：賣光股票還清質押
  else if (o.id === "lend") spend(s, x.help, "loan");
  else if (o.id === "live") { r.worth = s.first.worth = netWorth(s); }
  else if (o.id === "end") {  // 斷頭：股票照市價、套房打折，全部賣掉還債
    r.stock = cutBack(s, C, Infinity); r.room = s.assets.rent ? sellRooms(s, C, s.assets.rent.n) : 0; s.cash += r.room;
    r.left = s.first.left = s.pledge + s.card - s.cash; s.cash = 0; s.card = Math.max(0, r.left); s.pledge = 0;
  }
  let text = fill(o.text, r);
  const gap = p.card.call ? pledge(s, C) : null;
  if (gap && gap.ratio < F.call - 0.005) text += fill(F.still, { y: Math.ceil((gap.owe - gap.value / F.call) / 10000) * 10000 });
  r.ratio = s.pledge ? Math.round(100 * pledge(s, C).ratio) : 0;
  note(s, C, "world", `${p.card.name}：${o.label}`, o.good ?? null); mark(s, C, n0, pr0);
  s.pending = null; s.todo = false; top(s);
  if (s.late && o.id !== "end" && o.id !== "live") { s.late = false; market(s, C); }  // 2007 年 10 月的高點在半年中間，選完才跑第四季
  if (o.id === "end") { s.over = "bust"; s.end = "first"; }
  if (o.id === "live") s.over = s.end = "escape";
  return { text: text + (r.ratio && p.card.show ? `維持率現在是 ${r.ratio}%。` : ""), learn: o.learn || p.card.learn, good: o.good ?? null, cash: s.cash - cash0 };
}

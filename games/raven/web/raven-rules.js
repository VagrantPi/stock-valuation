// 「渡鴉的預言」的規則：純計算，不碰畫面。瀏覽器、scripts/ 的模擬與測試共用。規格見 ../SPEC.md。
// 狀態 s 是可以直接 JSON 存檔的物件；函式直接修改它。金額單位：元（config.json 是千元，prepare 時換算）。
//
// 一年：layout（分配去年剩下的錢）→ startYear → land 每件事 →（可選）loki → settleYear → 下一年 layout。
// 餘錢時點照模擬引擎：今年的意外先用「今年的餘錢」付，不夠才動糧窖 → 賣牛羊 → 向霜巨人借；剩下的錢明年年初才分配。
// 糧窖也付不出來的部分先記在 due，年底照年底價格賣牛羊；洛基賣得的錢進糧窖，所以會先拿來付 due。
export const VERSION = 1;  // 存檔格式版本：狀態結構改了就加 1

/** 可重現的亂數（mulberry32）。 */
export function rng(seed) {
  let a = seed | 0;
  return () => {
    let t = (a = (a + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const K = 1000, yuan = Math.round;

/** 把 config.json 換成元，整理成規則要用的物件 C。 */
export function prepare(cfg) {
  const e = cfg.economy, k = (o, keys) => ({ ...o, ...Object.fromEntries(keys.filter((x) => x in o).map((x) => [x, o[x] * K])) });
  return {
    cfg, eco: k(e, ["salary", "living", "debt_limit"]), mkt: cfg.market, loki: cfg.loki,
    ins: Object.fromEntries(Object.entries(cfg.insurance).map(([id, v]) => [id, k(v, ["premium", "deductible"])])),
    acc: cfg.recurring_accidents.map((a) => k(a, ["amount"])),
    treats: cfg.treats.items.filter((t) => t.mvp).map((t) => k(t, ["cost"])),
    levels: Object.fromEntries(cfg.levels.map((L) => [L.id, { ...L,
      inflation: L.inflation ?? e.inflation, raise: L.raise_rate ?? e.raise_rate,
      script: L.script.map((d) => ({ ...d, events: d.events.map((x) => k(x, ["amount"])) })) }])),
  };
}

/** 抽一局的「天氣」：每年的牛羊群報酬、發生哪幾件常見意外、腳本事件。開局就定好，玩家的決定不影響它。 */
export function drawWeather(C, lid, seed) {
  const L = C.levels[lid], r = rng(seed), script = {};
  for (const d of L.script) {
    const [a, b] = d.window, w = a + Math.floor(r() * (b - a + 1));
    if ("prob" in d && r() >= d.prob) continue;
    for (const ev of d.events) (script[w + (ev.offset || 0)] ||= []).push(ev);
  }
  return Array.from({ length: L.years }, (_, i) => {
    const events = script[i + 1] || [], crash = events.find((x) => x.type === "crash"), back = events.find((x) => x.type === "rebound");
    const g = C.mkt.mu + C.mkt.sigma * gauss(r);
    return { ret: crash ? -crash.drop : back ? back.set_return : g, hits: C.acc.filter((a) => r() < a.prob).map((a) => a.id), events };
  });
}

/** 開新局。opt：level、seed、weather（固定年表，格式同 drawWeather）。 */
export function newGame(C, opt = {}) {
  const level = opt.level || 2, seed = (opt.seed ?? Date.now()) | 0;
  return { v: VERSION, level, seed, weather: opt.weather || drawWeather(C, level, seed),
    year: 1, phase: "layout", salary: C.eco.salary, living: C.eco.living,
    pool: 0, reserve: 0, units: 0, basis: 0, price: 1, debt: 0, bought: 0, towers: [], happy: 0, treats: {},
    borrowedIn: null, lossIn: null, lossBy: null, bankrupt: false, cur: null, log: [] };
}

export const years = (s, C) => C.levels[s.level].years;
export const unlocked = (s, C, what) => C.levels[s.level].unlock.includes(what);
/** 這一年的生活費（布置時狀態還停在去年，要先算上今年的漲幅）。 */
export const livingNow = (s, C) => (s.phase === "layout" && s.year > 1 ? yuan(s.living * (1 + C.levels[s.level].inflation)) : s.living);
export const herdValue = (s, price = s.price) => yuan(s.units * price);
const herdNet = (s, C, price = s.price) => s.units * price * (1 - C.mkt.sell_fee);
export const netWorth = (s, C) => s.reserve + s.pool + herdNet(s, C, s.cur ? s.cur.now : s.price) - s.debt - (s.cur ? s.cur.due - s.cur.flow : 0);
const floor1 = (x) => Math.floor(x * 10 + 1e-9) / 10;
/** 全部家當夠幾個月（無條件捨去到小數一位，星等就用這個數判定）。 */
export const months = (s, C) => floor1(netWorth(s, C) / (livingNow(s, C) / 12));
export const reserveMonths = (s, C) => floor1(s.reserve / (livingNow(s, C) / 12));

// ── 年初布置 ──────────────────────────────────────────
/** 搬錢。kind：toReserve／fromReserve／toHerd／undoHerd（退回今年剛放的）／sellHerd。回傳實際搬了多少元。 */
export function move(s, C, kind, amount) {
  if (s.phase !== "layout") return 0;
  amount = Math.max(0, yuan(amount));
  if (kind === "toReserve") { const x = Math.min(amount, s.pool); s.pool -= x; s.reserve += x; return x; }
  if (kind === "fromReserve") { const x = Math.min(amount, s.reserve); s.reserve -= x; s.pool += x; return x; }
  if (!unlocked(s, C, "invest")) return 0;
  if (kind === "toHerd") { const x = Math.min(amount, s.pool); s.pool -= x; s.units += x / s.price; s.basis += x; s.bought += x; return x; }
  if (kind === "undoHerd") {
    const x = Math.min(amount, s.bought); s.pool += x; s.bought -= x; s.units -= x / s.price; s.basis -= x;
    if (s.units * s.price < 0.5) s.units = s.basis = 0;
    return x;
  }
  if (kind === "sellHerd") { const r = sell(s, C, amount / (s.price * (1 - C.mkt.sell_fee)), s.price, "layout"); s.pool += r.got; return r.got; }
  throw new Error("不認得的動作 " + kind);
}
/** 賣 u 份牛羊；賣價（扣手續費）低於平均買價＝賠錢賣，破三星。 */
function sell(s, C, u, price, by) {
  u = Math.min(u, s.units);
  if (u <= 0) return { got: 0, loss: false };
  const px = price * (1 - C.mkt.sell_fee), avg = s.basis / s.units, loss = px < avg - 1e-9;
  s.basis -= u * avg; s.units -= u;
  if (s.units * price < 0.5) s.units = s.basis = 0;
  if (loss && !s.lossIn) { s.lossIn = s.year; s.lossBy = by; }
  return { got: yuan(u * px), loss };
}
/** 蓋或拆保險塔（固定塔位）。保費算在當年收支裡，和模擬引擎相同。 */
export function toggleTower(s, C, id) {
  if (s.phase !== "layout" || !unlocked(s, C, "insurance") || !C.ins[id]) return false;
  s.towers = s.towers.includes(id) ? s.towers.filter((x) => x !== id) : [...s.towers, id];
  return true;
}
/** 第 1 關犒賞自己：先用可分配的錢，再用糧窖；同一樣再買幸福值乘上 repeat_decay（0＝只能買一次）。 */
export function buyTreat(s, C, id) {
  const t = C.treats.find((x) => x.id === id), n = s.treats[id] || 0;
  if (s.phase !== "layout" || s.level !== 1 || !t || (n && !t.repeat_decay) || s.pool + s.reserve < t.cost) return false;
  const p = Math.min(s.pool, t.cost); s.pool -= p; s.reserve -= t.cost - p;
  s.treats[id] = n + 1; s.happy += t.happy * t.repeat_decay ** n;
  return true;
}

// ── 這一年 ──────────────────────────────────────────
const STEPS = 60;
/**
 * 一年內的價格走勢（相對年初，STEPS+1 點）：終點＝年報酬。
 * 只有年報酬 ≤ −門檻 的年份才會跌破門檻，洛基亮起的年份因此和模擬（用年底價格判定）完全一致。
 * 會亮的年份在 DROP_BY 之前就跌到底，玩家才有時間決定要不要按。
 */
export function pricePath(C, seed, year, w) {
  const r = rng(seed * 31 + year * 7919), gate = C.loki.light_when_year_drop_at_least, end = w.ret;
  const crash = w.events.some((x) => x.type === "crash"), at = crash ? Math.round(STEPS * CRASH_T) : 0;
  const walk = [0]; for (let i = 1; i <= STEPS; i++) walk.push(walk[i - 1] + gauss(r) * 0.011);
  const out = walk.map((x, i) => {
    const noise = x - (walk[STEPS] * i) / STEPS;
    if (crash) return i < at ? Math.max(-0.05, noise) : end + noise * 0.5;
    if (end <= -gate) { const k = i / (STEPS * DROP_BY); return k < 1 ? end * k + noise * 0.6 : end - Math.abs(noise) * 0.5; }
    return (end * i) / STEPS + noise;
  });
  out[0] = 0; out[STEPS] = end;
  if (end > -gate) { const low = Math.min(end, -gate + 0.004); return out.map((x) => Math.max(x, low)); }
  return out;
}
const CRASH_T = 0.42, DROP_BY = 0.6;
/** 走勢在 t（0～1）的相對漲跌。 */
export function pathAt(path, t) {
  const x = Math.min(1, Math.max(0, t)) * STEPS, i = Math.floor(x);
  return i >= STEPS ? path[STEPS] : path[i] + (path[i + 1] - path[i]) * (x - i);
}
/** 洛基亮起的時刻（第一次跌到門檻），不會亮就回傳 null。 */
export function lokiTime(C, path) {
  const i = path.findIndex((x) => x <= -C.loki.light_when_year_drop_at_least + 1e-12);
  return i < 0 ? null : i / STEPS;
}

/** 開始這一年：沒分配的錢進糧窖，算好今年的收支、價格走勢與每件事抵達的時間。 */
export function startYear(s, C) {
  if (s.phase !== "layout") throw new Error("現在不是布置階段");
  const L = C.levels[s.level], w = s.weather[s.year - 1], income = s.salary;
  s.reserve += s.pool; s.pool = 0; s.bought = 0;
  if (s.year > 1) { s.living = yuan(s.living * (1 + L.inflation)); s.salary = yuan(s.salary * (1 + L.raise)); }
  const interest = yuan(s.reserve * C.eco.reserve_rate), debtInterest = yuan(s.debt * C.eco.card_rate);
  s.reserve += interest; s.debt += debtInterest;
  const premium = s.towers.reduce((a, id) => a + C.ins[id].premium, 0), path = pricePath(C, s.seed, s.year, w);
  const r = rng(s.seed * 17 + s.year * 104729);
  const small = [...w.hits.map((id) => C.acc.find((a) => a.id === id)), ...w.events.filter((x) => x.type === "accident")].map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const events = [
    ...small.map((a, i) => ({ type: "accident", name: a.name, route: a.route, amount: a.amount, insured_by: a.insured_by, t: 0.14 + (0.76 * (i + 0.5)) / small.length })),
    ...w.events.filter((x) => x.type === "crash").map((x) => ({ type: "crash", name: x.name, drop: x.drop, t: CRASH_T })),
    ...w.events.filter((x) => x.type === "income_loss").map((x) => ({ type: "income_loss", name: x.name, route: x.route, amount: x.amount, t: CRASH_T + 0.1 })),
    ...w.events.filter((x) => x.type === "rebound").map((x) => ({ type: "rebound", name: x.name, t: 0.3 })),
  ].sort((a, b) => a.t - b.t);
  s.cur = { income, living: s.living, premium, interest, debtInterest, incomeLoss: 0, flow: income - s.living - premium, due: 0,
    events, landed: 0, path, open: s.price, now: s.price, ret: w.ret, herdOpen: herdValue(s), lit: s.units > 0 && lokiTime(C, path) != null, loki: null,
    paid: { flow: 0, reserve: 0, herd: 0, loan: 0 }, insured: { n: 0, amount: 0 }, leaks: { n: 0, amount: 0 }, before: s.log.at(-1)?.months ?? 0 };
  if (s.cur.flow < 0) { const x = -s.cur.flow; s.cur.flow = 0; pay(s, x); }
  s.phase = "year";
  return s.cur;
}
/** 付一筆錢：今年的餘錢 → 糧窖 → 先欠著（年底賣牛羊或向霜巨人借）。回傳各付了多少。 */
function pay(s, amount) {
  const c = s.cur, flow = Math.min(amount, c.flow), reserve = Math.min(amount - flow, s.reserve), due = amount - flow - reserve;
  c.flow -= flow; s.reserve -= reserve; c.due += due; c.paid.flow += flow; c.paid.reserve += reserve;
  return { flow, reserve, due };
}
/** 下一件事抵達：回傳 { ev, cost（自己付的）, insured（保險付的）, paid }。沒有事了回傳 null。 */
export function land(s, C) {
  const c = s.cur, ev = c?.events[c.landed];
  if (!ev) return null;
  c.landed++;
  if (ev.type === "income_loss") {
    c.incomeLoss += ev.amount;
    const have = Math.min(c.flow, ev.amount); c.flow -= have;  // 收入變少：先少掉今年的餘錢，不算「付款」
    return { ev, cost: 0, insured: 0, paid: pay(s, ev.amount - have) };
  }
  if (ev.type !== "accident") return { ev, cost: 0, insured: 0, paid: null };
  const built = ev.insured_by && s.towers.includes(ev.insured_by), cost = built ? Math.min(ev.amount, C.ins[ev.insured_by].deductible) : ev.amount;
  const insured = ev.amount - cost;
  if (insured > 0) { c.insured.n++; c.insured.amount += insured; } else { c.leaks.n++; c.leaks.amount += cost; }
  return { ev, cost, insured, paid: pay(s, cost) };
}
/** 洛基的耳語：以相對年初 rel 的價格賣掉 frac 份（0.5／1）。一年一次。 */
export function lokiSell(s, C, frac, rel) {
  const c = s.cur;
  if (s.phase !== "year" || !c.lit || c.loki || s.units <= 0) return null;
  const price = c.open * (1 + rel), units = s.units * frac, r = sell(s, C, units, price, "loki");
  s.reserve += r.got;
  return (c.loki = { frac, price, units, got: r.got, loss: r.loss });
}
/** 年底結帳。回傳這一年的紀錄（也放進 s.log）。 */
export function settleYear(s, C) {
  while (land(s, C)) { /* 畫面沒播完的事一次結清 */ }
  const c = s.cur, L = C.levels[s.level];
  s.price = c.open * (1 + c.ret); c.now = s.price;
  let forced = null, repaid = 0;
  if (c.due > 0) {
    const x = Math.min(c.due, s.reserve); s.reserve -= x; c.due -= x; c.paid.reserve += x;  // 洛基賣得的錢在糧窖裡
    if (c.due > 0 && s.units > 0) {
      const units = Math.min(s.units, c.due / (s.price * (1 - C.mkt.sell_fee))), r = sell(s, C, units, s.price, "forced"), got = Math.min(r.got, c.due);
      c.due -= got; c.paid.herd += got; forced = { price: s.price, units, got, loss: r.loss };
    }
    if (c.due > 0) { s.debt += c.due; c.paid.loan += c.due; s.borrowedIn ??= s.year; c.due = 0; }
  }
  if (c.flow > 0 && s.debt > 0) { repaid = Math.min(c.flow, s.debt); s.debt -= repaid; c.flow -= repaid; }
  s.pool = c.flow; c.flow = 0;
  s.bankrupt = s.debt > C.eco.debt_limit;
  const rec = { year: s.year, price: s.price, open: c.open, ret: c.ret, herdOpen: c.herdOpen, herd: herdValue(s), reserve: s.reserve, pool: s.pool, debt: s.debt,
    income: c.income, incomeLoss: c.incomeLoss, living: c.living, premium: c.premium, interest: c.interest, debtInterest: c.debtInterest, repaid,
    paid: c.paid, insured: c.insured, leaks: c.leaks, lit: c.lit, loki: c.loki, forced, events: c.events.map((e) => e.name),
    crash: c.events.some((e) => e.type === "crash"), rebound: c.events.some((e) => e.type === "rebound") };
  s.cur = null; s.phase = "settle";
  rec.months = months(s, C); s.log.push(rec);
  if (s.bankrupt || s.year >= L.years) { s.reserve += s.pool; s.pool = 0; s.phase = "over"; }
  return rec;
}
export function nextYear(s) { if (s.phase === "settle") { s.year++; s.phase = "layout"; } }

/** 結算：星等與三個條件。 */
export function result(s, C) {
  const goal = C.levels[s.level].goal_months, m = months(s, C), one = !s.bankrupt, two = one && m >= goal;
  return { months: m, goal, one, two, three: two && !s.borrowedIn && !s.lossIn, stars: !one ? 0 : !two ? 1 : s.borrowedIn || s.lossIn ? 2 : 3 };
}

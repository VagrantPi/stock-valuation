// 桌遊「自由之路」的規則：純計算，不碰畫面，瀏覽器（game.js）與 Node（scripts/sim_game.mjs）共用。
// 一格＝一季，一圈 12 格＝3 年；每走一格就結算三個月的收支。被動收入 ≥ 每月支出就獲勝。
// 狀態是一個可以直接 JSON 存檔的物件；所有函式都直接修改它。卡片與數值在 game/cards.json。

/** 可重現的亂數（mulberry32）：亂數狀態存在 s.rng，所以存檔後接續玩結果一致。 */
function rnd(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, list, w = () => 1) => {
  let x = rnd(s) * list.reduce((a, c) => a + w(c), 0);
  for (const c of list) if ((x -= w(c)) < 0) return c;
  return list[list.length - 1];
};


export function newGame(C, seed = (Math.random() * 2 ** 31) | 0) {
  return { rng: seed | 0, pos: 0, steps: 0, cash: C.start.cash, salary: C.start.salary, base: C.start.expenses,
    assets: {},   // id → { n 份數, value 每份現值, income 每份每月收入 }
    loans: [],    // 分期：{ name, pay 每月, left 剩幾個月 }
    card: 0,      // 卡債本金（循環利息）
    fun: 0, pending: null, over: null, log: [] };
}

/* ── 從狀態算出來的數字 ─────────────────────────────────────── */
export const passive = (s) => Object.values(s.assets).reduce((a, x) => a + x.n * x.income, 0);
export const cardPay = (s, C) => Math.round((s.card * C.rules.cardRate) / 12);
export const expenses = (s, C) => s.base + s.loans.reduce((a, l) => a + l.pay, 0) + cardPay(s, C);
export const net = (s, C) => s.salary + passive(s) - expenses(s, C);
export const progress = (s, C) => passive(s) / expenses(s, C);
export const age = (s, C) => C.start.age + s.steps / 4;
export const lap = (s) => Math.floor(s.steps / 12) + 1;
/** 資產現值（出租套房算扣掉貸款後自己的部分）。 */
export const assetValue = (s) => Object.values(s.assets).reduce((a, x) => a + x.n * x.value, 0);

function note(s, C, kind, text, good) { s.log.push({ age: age(s, C), kind, text, good }); }
function spend(s, C, amt) {  // 付錢；現金不夠的部分變成卡債。回傳刷了多少
  s.cash -= amt;
  if (s.cash >= 0) return 0;
  const owe = -s.cash; s.card += owe; s.cash = 0;
  return owe;
}
function finish(s, C) {
  if (s.over) return;
  if (passive(s) >= expenses(s, C)) s.over = "win";
  else if (s.card > C.rules.bustDebt) s.over = "bust";
  else if (s.steps >= C.rules.laps * 12) s.over = "time";
  if (s.over) s.pending = null;
}

/** 過一季：收支入帳、分期遞減、會成長的資產增值。 */
function quarter(s, C, noSalary = false) {
  const n = net(s, C) - (noSalary ? s.salary : 0);
  if (n >= 0) s.cash += n * 3; else spend(s, C, -n * 3);
  for (const l of s.loans) l.left -= 3;
  s.loans = s.loans.filter((l) => l.left > 0);
  for (const a of C.assets) {
    const h = s.assets[a.id];
    if (!h || !a.grow) continue;
    const k = 1 + a.grow / 4;
    if (a.loan) h.value += (h.value + a.loan) * (k - 1);  // 房子：漲的是整間房價，貸款不變
    else { h.value *= k; h.income *= k; }
  }
  s.steps++;
  if (s.steps % 12 === 0) s.salary += C.rules.lapRaise;  // 每圈（3 年）調薪
}

/** 擲骰並走到新格子。回傳 { d 點數, from, to }；格子要玩家決定的事放在 s.pending。 */
export function roll(s, C, quiz = []) {
  if (s.over || s.pending) return null;
  const d = 1 + Math.floor(rnd(s) * 6), from = s.pos, end = C.rules.laps * 12;
  for (let i = 0; i < d && s.steps < end; i++) { quarter(s, C); s.pos = (s.pos + 1) % C.board.length; }
  finish(s, C);
  if (!s.over) land(s, C, quiz);
  return { d, from, to: s.pos };
}

const fmt = (n) => Math.round(n).toLocaleString("en-US");
function land(s, C, quiz) {
  const t = C.board[s.pos].t, R = C.rules;
  if (t === "opp") {
    const a = pick(s, C.assets.filter((x) => !x.max || (s.assets[x.id]?.n || 0) < x.max), (x) => x.w);
    const h = s.assets[a.id], price = a.loan ? a.lot : Math.round(h?.value || a.lot);  // 已持有的照現值加碼
    const can = Math.floor(s.cash / price), safe = Math.floor((s.cash - R.reserve) / price);
    const most = a.max ? Math.min(safe, a.max - (h?.n || 0)) : safe;
    s.pending = { t, card: a, price, opts: [
      { id: "one", label: "買 1 份", sub: `${fmt(price)} 元`, off: can < 1 },
      { id: "max", label: most > 1 ? `買 ${most} 份` : "多買幾份", sub: most > 1 ? `${fmt(most * price)} 元，留 ${fmt(R.reserve)} 元預備金` : "現金不夠", off: most < 2, n: most },
      { id: "skip", label: can < 1 ? "現金不夠，跳過" : "不買" }] };
  } else if (t === "want") {
    const w = pick(s, C.wants);
    s.pending = { t, card: w, opts: [
      { id: "cash", label: "現金買", sub: `${fmt(w.cost)} 元`, off: s.cash < w.cost },
      { id: "loan", label: "分期買", sub: `每月 ${fmt(w.pay)} 元 × ${w.months} 期` },
      { id: "skip", label: "不買" }] };
  } else if (t === "shock") {
    const k = pick(s, C.shocks);
    s.pending = { t, card: k, opts: [{ id: "ok", label: "知道了" }] };
  } else if (t === "market") {
    const m = pick(s, C.markets);
    for (const [id, h] of Object.entries(s.assets)) {
      const a = C.assets.find((x) => x.id === id), f = m.fx[id];
      if (f) h.value = a.loan ? Math.max(0, (h.value + a.loan) * f - a.loan) : h.value * f;
      if (m.fx[id + "Income"]) h.income = Math.round(h.income * m.fx[id + "Income"]);
    }
    const vol = ["growth", "index"].filter((id) => s.assets[id]?.n), got = vol.reduce((x, id) => x + s.assets[id].n * s.assets[id].value, 0);
    s.pending = { t, card: m, opts: vol.length
      ? [{ id: "hold", label: "繼續抱著" }, { id: "sell", label: "賣掉成長股與指數基金", sub: `換回 ${fmt(got)} 元現金`, got }]
      : [{ id: "hold", label: "知道了" }] };
  } else if (t === "quiz" && quiz.length) {
    const q = pick(s, quiz);
    s.pending = { t, card: q, opts: [{ id: "no", label: "✕ 錯" }, { id: "yes", label: "✓ 對" }] };
  } else if (s.card > 0) offerRepay(s);
}
function offerRepay(s) {  // 有卡債又有現金：問要不要還
  if (s.card <= 0 || s.cash < 1000) return;
  const amt = Math.min(s.card, s.cash);
  s.pending = { t: "repay", card: { name: "還卡債", desc: `你還有 ${fmt(s.card)} 元卡債，手上現金 ${fmt(s.cash)} 元。` },
    opts: [{ id: "pay", label: `還 ${fmt(amt)} 元`, amt }, { id: "skip", label: "先不還" }] };
}

/** 玩家選了某個選項。回傳 { text 發生了什麼, learn 學到什麼, good }。 */
export function choose(s, C, id) {
  const p = s.pending;
  if (!p || s.over) return null;
  const o = p.opts.find((x) => x.id === id);
  if (!o || o.off) return null;
  const c = p.card, R = C.rules;
  let out = { text: "", learn: "", good: null };
  s.pending = null;
  if (p.t === "opp") {
    const n = id === "one" ? 1 : id === "max" ? o.n : 0;
    if (n) {
      const h = (s.assets[c.id] ||= { n: 0, value: c.loan ? c.lot : c.lot, income: c.income });
      s.cash -= n * p.price; h.n += n;
      out = { text: `買了 ${n} 份${c.name}，每月被動收入增加 ${fmt(n * h.income)} 元。`, learn: c.learn, good: true };
      note(s, C, "opp", `買 ${n} 份${c.name}`, true);
    } else out = { text: `沒有買${c.name}。`, learn: c.learn, good: null };
  } else if (p.t === "want") {
    if (id === "cash") { s.cash -= c.cost; s.fun++; out.text = `花 ${fmt(c.cost)} 元現金買了${c.name}。`; note(s, C, "want", `現金買${c.name}`, null); }
    else if (id === "loan") { s.loans.push({ name: c.name, pay: c.pay, left: c.months }); s.fun++; out.good = false;
      out.text = `分期買了${c.name}：接下來 ${c.months} 個月，每月支出多 ${fmt(c.pay)} 元（總共 ${fmt(c.pay * c.months)} 元）。`; note(s, C, "want", `分期買${c.name}`, false); }
    else { out.text = `沒有買${c.name}。`; out.good = true; }
    out.learn = C.wantLearn[id];
  } else if (p.t === "shock") {
    const cost = c.cost || c.salaryMonths * s.salary, owe = spend(s, C, cost);
    out = { text: owe ? `要付 ${fmt(cost)} 元，現金不夠，刷卡借了 ${fmt(owe)} 元。` : `付了 ${fmt(cost)} 元。`, learn: C.shockLearn[owe ? "card" : "ok"], good: owe ? false : null };
    note(s, C, "shock", owe ? `${c.name}：刷卡 ${fmt(owe)} 元` : `${c.name}：用現金撐過`, owe ? false : true);
  } else if (p.t === "market") {
    if (id === "sell") {
      for (const k of ["growth", "index"]) delete s.assets[k];
      s.cash += Math.round(o.got);
      out.text = `賣掉成長股與指數基金，拿回 ${fmt(o.got)} 元現金。`; note(s, C, "market", `${c.name}：賣出股票`, null);
    } else out.text = c.name + "。";
    out.learn = c.learn;
  } else if (p.t === "quiz") {
    const ok = (id === "yes") === c.a;
    if (ok) s.salary += R.quizRaise;
    out = { text: `${ok ? "答對了" : "答錯了"}，這句話是「${c.a ? "對" : "錯"}」的。${ok ? `進修有成，月薪增加 ${fmt(R.quizRaise)} 元。` : "這次沒有加薪。"}`, learn: c.why, good: ok };
    if (ok) note(s, C, "quiz", `進修答對，加薪 ${fmt(R.quizRaise)} 元`, true);
  } else if (p.t === "repay") {
    if (id === "pay") { s.cash -= o.amt; s.card -= o.amt; out = { text: `還了 ${fmt(o.amt)} 元卡債。`, learn: "先還利息最高的債，等於穩賺那個利率。", good: true }; note(s, C, "repay", `還卡債 ${fmt(o.amt)} 元`, true); }
    else out.text = "先不還卡債。";
  }
  finish(s, C);
  if (!s.over && p.t !== "repay") offerRepay(s);
  return out;
}

export { fmt };

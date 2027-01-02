// 「產業鏈尋寶」的電腦玩家：模擬（scripts/sim.mjs）與對戰機器人共用。純計算，不碰畫面。
// 兩種打法（SPEC §9）：
//   greedy：一般玩家。買得起就買「分數＋折扣價值＋成就進度」最高的卡；買不起就朝最划算的目標拿代幣。
//   planner：用心玩家。用「價值 ÷ 預估花費回合（含答錯風險）」挑目標；算成就；第 8 回合起相信新聞，浪潮前把半導體二、三級卡放進觀察清單鎖價。
import * as R from "./hunt-rules.js?v=202701021437";

/** 對戰機器人（SPEC §8）：acc = 1 − 研究失誤率；blunder 看走眼機率；snipe 會搶你下回合買得起的高分卡；w 覆寫打法權重。 */
export const BOTS = {
  easy: { name: "實習生小安", style: "greedy", acc: 0.6, blunder: 0.5 },  // 文件寫 30% 亂選；我們的「看走眼」較溫和，0.5 才對上勝率表
  normal: { name: "研究員阿衡", style: "greedy", acc: 0.8 },
  hard: { name: "分析師老K", style: "planner", acc: 0.9, snipe: true, w: { ach: 3 } },  // 成就權重加重（掃過 disc／ach），對用心玩家勝率才對上
};

export const STYLES = {
  greedy: { disc: 0.35, ach: 1.0, plan: false },
  planner: { disc: 0.5, ach: 1.6, plan: true },
};

/** 市場和觀察清單裡看得到的卡：[{ id, watch }]。 */
function visible(s, p) {
  const out = [];
  for (const t of [1, 2, 3]) for (const id of s.market[t]) if (id) out.push({ id, watch: false });
  for (const w of p.watch) out.push({ id: w.id, watch: true });
  return out;
}

/** 還差幾個代幣（現金可抵）：{ need: {產業: 差幾個}, total }。 */
function missing(s, C, id, p) {
  const at = R.where(s, id, p), c = R.cost(s, C, id, at?.from === "watch" && at.locked);
  const need = {}; let total = 0, cashOnly = 0;
  for (const [k, v] of Object.entries(c)) {
    const m = Math.max(0, v - R.discount(C, p, k) - p.hand[k]);
    if (m) { need[k] = m; total += m; cashOnly += Math.max(0, m - s.supply[k]); }
  }
  const cashRoute = R.has(s, "watch") && p.watch.length < C.cfg.watchLimit ? s.supply.cash : 0;  // 還能靠觀察清單拿到的現金
  if (cashOnly > p.hand.cash + cashRoute) return { need, total: Infinity };  // 供應區不夠，現金也補不起：買不到
  return { need, total: Math.max(0, total - p.hand.cash) };
}

/** 一張卡對玩家的價值。 */
function value(s, C, id, p, o) {
  const c = C.byId[id], w = { ...STYLES[o.style], ...o.w };
  let v = R.cardPts(s, C, id);
  if (c.ind === "semi" && !s.wave && w.plan && s.round >= 8) v += C.cfg.wave.bonus[c.tier];  // 相信新聞：浪潮會加分
  // 折扣價值：這個產業的折扣能讓看得到的其他卡少付幾個
  let save = 0;
  for (const x of visible(s, p)) if (x.id !== id) {
    const need = C.byId[x.id].cost[c.ind] || 0;
    if (need > R.discount(C, p, c.ind)) save += 1;
  }
  v += w.disc * save / 3;
  // 成就進度：還沒被拿走、這張卡能推進的成就
  for (const aid of s.achs) {
    if (aid in s.achTaken) continue;
    const a = C.cfg.achievements.list.find((x) => x.id === aid);
    const have = R.discount(C, p, c.ind);
    if (a.anyK) { if (have < a.n) v += w.ach * 0.5; continue; }
    const need = ((s.tutorial && a.tutorialNeed) || a.need)[c.ind];
    if (need && have < need) {
      const left = Object.entries((s.tutorial && a.tutorialNeed) || a.need).reduce((n, [k, x]) => n + Math.max(0, x - R.discount(C, p, k)), 0);
      v += w.ach * 3 / left;
    }
  }
  if (o.semi === "hoard" && c.ind === "semi") v += 2;
  return v;
}

/**
 * 決定這一步要做什麼。o：{ style: "greedy"|"planner", acc: 答對率, semi: "hoard"|"avoid"|undefined, blunder: 亂選機率, snipe: 搶卡 }
 * 回傳行動物件（買二、三級卡會附上依 acc 擲骰的 correct）。
 */
export function decide(s, C, o) {
  const p = R.me(s), w = { ...STYLES[o.style], ...o.w };
  if (s.pending) return discardFor(s, C, p, o);
  let cards = visible(s, p).filter((x) => !(o.semi === "avoid" && C.byId[x.id].ind === "semi"));
  if (o.blunder && R.rnd(s) < o.blunder) cards = shuffled(s, cards).slice(0, 3);  // 看走眼：只看到隨機幾張
  if (o.snipe && s.players.length > 1) { const a = snipe(s, C, p, o); if (a) return a; }

  // 用心玩家：第 8～11 回合把半導體二、三級卡放進觀察清單鎖價
  if (w.plan && o.semi !== "avoid" && R.has(s, "wave") && !s.wave && s.round >= 8 && p.watch.length < C.cfg.watchLimit) {
    const lock = s.market[3].concat(s.market[2]).find((id) => id && C.byId[id].ind === "semi");
    if (lock) return { type: "watch", id: lock };
  }

  const rated = rate(s, C, p, o, cards);
  const buyable = rated.filter((x) => R.canBuy(s, C, x.id, p));
  if (buyable.length && (!w.plan || best(rated).m.total === 0 || best(buyable).v >= 1)) {
    return buy(s, C, best(buyable, w.plan ? "score" : "v").id, o);
  }
  const goal = goalOf(rated);
  if (!goal) return R.autoAction(s, C);
  return takeFor(s, C, p, goal, rated);
}

/** 搶卡：對手下回合買得起的 3 分以上市場卡，自己買得起就先買走；買不起而對手已 6 分以上，就放進觀察清單。 */
function snipe(s, C, p, o) {
  const q = s.players.find((x) => x !== p);
  const hot = [3, 2, 1].flatMap((t) => s.market[t]).filter((id) => id && R.cardPts(s, C, id) >= 3 && R.canBuy(s, C, id, q))
    .sort((a, b) => R.cardPts(s, C, b) - R.cardPts(s, C, a));
  if (!hot.length) return null;
  const mine = hot.find((id) => R.canBuy(s, C, id, p));
  if (mine) return buy(s, C, mine, o);
  if (R.score(s, C, q) >= 6 && R.has(s, "watch") && p.watch.length < C.cfg.watchLimit) return { type: "watch", id: hot[0] };
  return null;
}

/** 幫候選卡打分：v 價值、m 缺口、score（用心玩家是價值 ÷ 預估回合）。 */
function rate(s, C, p, o, cards) {
  const w = { ...STYLES[o.style], ...o.w };
  return cards.map((x) => {
    const m = missing(s, C, x.id, p), tier = C.byId[x.id].tier;
    const v = value(s, C, x.id, p, o);
    const tries = tier >= 2 ? 1 / o.acc : 1;
    return { ...x, v, m, score: w.plan ? v / (Math.ceil(m.total / 3) + tries) : v / (m.total + 1) };
  });
}
/** 目前想買的目標（買得到的卡裡分數最高的，可能已經買得起）。 */
const goalOf = (rated) => best(rated.filter((x) => x.m.total < Infinity), "score") || best(rated);

const best = (a, k = "score") => a.reduce((m, x) => (!m || x[k] > m[k] ? x : m), null);
function shuffled(s, a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R.rnd(s) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

function buy(s, C, id, o) {
  const a = { type: "buy", id };
  if (C.byId[id].tier >= 2) a.correct = R.rnd(s) < o.acc;
  return a;
}

/** 朝目標拿代幣：缺的產業優先；缺 2 個以上且能拿 2 個就拿 2 個；剩的名額給其他候選卡也缺的產業。 */
function takeFor(s, C, p, goal, rated) {
  const need = goal.m.need;
  const big = Object.keys(need).find((k) => need[k] >= 2 && s.supply[k] >= C.cfg.take2MinLeft);
  if (big && Object.keys(need).length === 1) return { type: "take2", ind: big };
  const want = {};
  for (const x of rated.sort((a, b) => b.score - a.score).slice(0, 4)) for (const [k, v] of Object.entries(x.m.need)) want[k] = (want[k] || 0) + v * (x === goal ? 10 : 1);
  const n = R.take3Count(s, C);
  const inds = R.takeable(s, C).sort((a, b) => (want[b] || 0) - (want[a] || 0) || s.supply[b] - s.supply[a]).slice(0, n);
  if (big && !(need[inds[1]] > 0)) return { type: "take2", ind: big };  // 只缺一種最划算
  if (!inds.some((k) => need[k]) && R.has(s, "watch") && p.watch.length < C.cfg.watchLimit && s.supply.cash > 0) {  // 缺的代幣拿不到：放觀察清單換現金
    const other = goal.watch ? best(rated.filter((x) => !x.watch && x.id !== goal.id), "v") : goal;
    if (other) return { type: "watch", id: other.id };
  }
  return { type: "take3", inds };
}

/** 退回：先保住目標要用的代幣（成本扣掉折扣），其他依候選卡需要程度，從最用不到的退。 */
function discardFor(s, C, p, o) {
  const rated = rate(s, C, p, o, visible(s, p).filter((x) => !(o.semi === "avoid" && C.byId[x.id].ind === "semi")));
  const goal = goalOf(rated), keep = {}, want = {};
  if (goal) {
    const at = R.where(s, goal.id, p);
    for (const [k, v] of Object.entries(R.cost(s, C, goal.id, at?.from === "watch" && at.locked))) keep[k] = Math.max(0, v - R.discount(C, p, k));
  }
  for (const x of rated.sort((a, b) => b.score - a.score).slice(0, 4)) for (const [k, v] of Object.entries(R.cost(s, C, x.id))) want[k] = (want[k] || 0) + Math.max(0, v - R.discount(C, p, k));
  const hand = { ...p.hand }, toks = {};
  for (let left = s.pending.discard; left > 0; left--) {
    const extra = (k) => hand[k] - (keep[k] || 0);
    const k = [...C.inds].filter((x) => hand[x] > 0).sort((a, b) => (extra(b) > 0) - (extra(a) > 0) || (want[a] || 0) - (want[b] || 0) || extra(b) - extra(a))[0] || "cash";
    hand[k]--; toks[k] = (toks[k] || 0) + 1;
  }
  return { type: "discard", toks };
}

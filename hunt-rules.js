// 「產業鏈尋寶」的規則：純計算，不碰畫面。瀏覽器、scripts/sim.mjs、機器人共用。規格見 ../SPEC.md。
// 狀態 s 是可以直接 JSON 存檔的物件；函式直接修改它。卡片與數值在 hunt/cards.json、hunt/config.json。
// 一個回合：apply(行動) →（手上超過上限時 apply discard）→ 自動 endTurn。答題由呼叫端處理，買二、三級卡時傳入 correct。
export const VERSION = 1;  // 存檔格式版本：狀態結構改了就加 1

/** 可重現的亂數（mulberry32），狀態存在 s.rng。 */
export function rnd(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 把設定與卡片整理成規則要用的物件 C。 */
export function prepare(cfg, cards) {
  return { cfg, cards, byId: Object.fromEntries(cards.map((c) => [c.id, c])), inds: cfg.industries.map((i) => i.id) };
}

/**
 * 開新局。opt：seed、players（1 單人／2 對戰）、first（先手是第幾位）、tutorial（教學局：成就門檻改 tutorialNeed）、
 * off（這局關掉的機制："watch" 觀察清單、"achs" 成就、"wave" AI 浪潮；新手前兩局用）、
 * market／decks（固定牌序：{1:[id…],2:[…],3:[…]}，市場每級 3 張、牌堆從頭抽）、achs（指定翻開的成就）。
 */
export function newGame(C, opt = {}) {
  const { cfg } = C, n = opt.players || 1;
  const s = { v: VERSION, rng: (opt.seed ?? Date.now()) | 0, round: 1, turn: opt.first || 0, first: opt.first || 0,
    tutorial: !!opt.tutorial, off: [...(opt.off || [])], wave: false, over: false, lastRound: false, pending: null, winner: null, log: [] };
  s.supply = Object.fromEntries(C.inds.map((i) => [i, cfg.supply.perIndustry]));
  s.supply.cash = cfg.supply.cash;
  s.decks = {}; s.market = {};
  for (const t of [1, 2, 3]) {
    const ids = opt.decks?.[t] ? [...opt.decks[t]] : shuffle(s, C.cards.filter((c) => c.tier === t).map((c) => c.id));
    s.market[t] = ids.splice(0, cfg.marketPerTier);
    s.decks[t] = ids;
  }
  const list = cfg.achievements.list.map((a) => a.id);
  if (opt.achs) s.achs = [...opt.achs];
  else {
    const always = cfg.achievements.always;
    s.achs = [...always, ...shuffle(s, list.filter((id) => !always.includes(id))).slice(0, cfg.achievements.reveal - always.length)];
    s.achs.sort((a, b) => list.indexOf(a) - list.indexOf(b));  // 依表上順序（同回合符合多張時拿前面的）
  }
  if (s.off.includes("achs")) s.achs = [];  // 照樣洗牌（同 seed 的牌序不變），只是不翻成就
  s.achTaken = {};  // 成就 id → 拿到的玩家
  s.players = Array.from({ length: n }, () => ({ hand: Object.fromEntries([...C.inds, "cash"].map((k) => [k, 0])), owned: [], watch: [], achs: [], wrong: 0, right: 0 }));
  return s;
}

export const me = (s) => s.players[s.turn];
export const handCount = (p) => Object.values(p.hand).reduce((a, b) => a + b, 0);
/** 玩家在某產業的折扣（持有該產業幾家）。 */
export const discount = (C, p, ind) => p.owned.filter((id) => C.byId[id].ind === ind).length;

/** 卡片目前的成本：浪潮後半導體多 extraCost，浪潮前放進觀察清單的（locked）維持原價。 */
export function cost(s, C, id, locked = false) {
  const c = C.byId[id], out = { ...c.cost };
  if (s.wave && !locked && c.ind === "semi") for (const [k, v] of Object.entries(C.cfg.wave.extraCost)) out[k] = (out[k] || 0) + v;
  return out;
}
/** 卡片目前的分數（浪潮後半導體加分，已持有的也算）。 */
export const cardPts = (s, C, id) => C.byId[id].pts + (s.wave && C.byId[id].ind === "semi" ? C.cfg.wave.bonus[C.byId[id].tier] : 0);
export function score(s, C, p) {
  return p.owned.reduce((a, id) => a + cardPts(s, C, id), 0) + p.achs.length * C.cfg.achievements.points;
}

/** 找卡片在哪：{ from: "market", tier, slot } 或 { from: "watch", i, locked }；找不到回傳 null。 */
export function where(s, id, p = me(s)) {
  for (const t of [1, 2, 3]) { const slot = s.market[t].indexOf(id); if (slot >= 0) return { from: "market", tier: t, slot }; }
  const i = p.watch.findIndex((w) => w.id === id);
  return i >= 0 ? { from: "watch", i, locked: p.watch[i].locked } : null;
}

/** 買這張卡要付什麼：{ pay: {產業: n}, cash: n, short: 還差幾個 }。 */
export function price(s, C, id, p = me(s)) {
  const at = where(s, id, p), need = cost(s, C, id, at?.from === "watch" && at.locked);
  const pay = {}; let cash = 0;
  for (const [k, v] of Object.entries(need)) {
    const owe = Math.max(0, v - discount(C, p, k)), use = Math.min(owe, p.hand[k]);
    if (use) pay[k] = use;
    cash += owe - use;
  }
  return { pay, cash, short: Math.max(0, cash - p.hand.cash) };
}
export const canBuy = (s, C, id, p = me(s)) => price(s, C, id, p).short === 0;

/** 「拿 3 個」能拿的產業：供應區有的產業；不足 3 個時能拿幾個拿幾個。 */
export const takeable = (s, C) => C.inds.filter((i) => s.supply[i] > 0);
export const take3Count = (s, C) => Math.min(3, takeable(s, C).length);

/** 行動不合法時回傳原因（字串），合法回傳 null。 */
export function illegal(s, C, a) {
  const { cfg } = C, p = me(s);
  if (s.over) return "這局已經結束";
  if (s.pending && a.type !== "discard") return "先把手上代幣退回到上限";
  switch (a.type) {
    case "take3": {
      const set = new Set(a.inds);
      if (set.size !== a.inds.length) return "要選不同產業";
      if (a.inds.length !== take3Count(s, C)) return `要選 ${take3Count(s, C)} 個產業`;
      if (a.inds.some((i) => !C.inds.includes(i) || s.supply[i] <= 0)) return "供應區沒有這個產業的代幣";
      return null;
    }
    case "take2":
      if (!C.inds.includes(a.ind)) return "不能拿現金";
      return s.supply[a.ind] >= cfg.take2MinLeft ? null : `這個產業剩 ${cfg.take2MinLeft} 個以上才能拿 2 個`;
    case "watch": {
      if (!has(s, "watch")) return "這局還沒開放觀察清單";
      if (p.watch.length >= cfg.watchLimit) return `觀察清單最多 ${cfg.watchLimit} 家`;
      const at = where(s, a.id, p);
      return at?.from === "market" ? null : "只能把市場上的公司加入觀察清單";
    }
    case "buy": {
      if (!where(s, a.id, p)) return "市場和觀察清單裡沒有這家公司";
      if (!canBuy(s, C, a.id, p)) return "代幣不夠";
      if (C.byId[a.id].tier >= 2 && typeof a.correct !== "boolean") return "二、三級公司要先答題";
      return null;
    }
    case "discard": {
      if (!s.pending) return "不用退回";
      const n = Object.values(a.toks).reduce((x, y) => x + y, 0);
      if (n !== s.pending.discard) return `要退回 ${s.pending.discard} 個`;
      return Object.entries(a.toks).every(([k, v]) => v >= 0 && p.hand[k] >= v) ? null : "手上沒有那麼多";
    }
  }
  return "沒有這個行動";
}

function refill(s, tier, slot) {
  s.market[tier][slot] = s.decks[tier].shift() ?? null;
}
const take = (s, p, k, n = 1) => { s.supply[k] -= n; p.hand[k] += n; };

/**
 * 執行行動，回傳結果 { ok, err?, ...細節 }。
 * a：{type:"take3", inds} ｜ {type:"take2", ind} ｜ {type:"watch", id} ｜ {type:"buy", id, correct?} ｜ {type:"discard", toks}
 * 行動做完若手上超過上限，s.pending = {discard: n}，要再 apply discard 才結束回合。
 */
export function apply(s, C, a) {
  const err = illegal(s, C, a);
  if (err) return { ok: false, err };
  const p = me(s), who = s.turn, res = { ok: true, type: a.type, who };
  if (a.type === "take3") for (const i of a.inds) take(s, p, i);
  else if (a.type === "take2") take(s, p, a.ind, 2);
  else if (a.type === "watch") {
    const at = where(s, a.id, p);
    p.watch.push({ id: a.id, locked: !s.wave });
    refill(s, at.tier, at.slot);
    res.cash = s.supply.cash > 0;
    if (res.cash) take(s, p, "cash");
  } else if (a.type === "buy") {
    const tier = C.byId[a.id].tier;
    res.quiz = tier >= 2;
    if (res.quiz) a.correct ? p.right++ : p.wrong++;
    if (res.quiz && !a.correct) res.missed = true;  // 答錯：購買取消、代幣不扣、回合結束
    else {
      const at = where(s, a.id, p), { pay, cash } = price(s, C, a.id, p);
      for (const [k, v] of Object.entries(pay)) { p.hand[k] -= v; s.supply[k] += v; }
      p.hand.cash -= cash; s.supply.cash += cash;
      p.owned.push(a.id);
      if (at.from === "market") refill(s, at.tier, at.slot); else p.watch.splice(at.i, 1);
      res.paid = { ...pay, ...(cash ? { cash } : {}) };
    }
  } else if (a.type === "discard") {
    for (const [k, v] of Object.entries(a.toks)) { p.hand[k] -= v; s.supply[k] += v; }
    s.pending = null;
  }
  s.log.push({ r: s.round, who, a: { ...a }, missed: !!res.missed });
  const extra = handCount(p) - C.cfg.handLimit;
  if (extra > 0) { s.pending = { discard: extra }; res.discard = extra; return res; }
  Object.assign(res, endTurn(s, C));
  return res;
}

/** 成就條件是否達成（看持有公司的產業分布）。 */
export function achMet(s, C, achId, p) {
  const a = C.cfg.achievements.list.find((x) => x.id === achId);
  const cnt = Object.fromEntries(C.inds.map((i) => [i, discount(C, p, i)]));
  if (a.anyK) return C.inds.filter((i) => cnt[i] >= a.n).length >= a.anyK;
  const need = (s.tutorial && a.tutorialNeed) || a.need;
  return Object.entries(need).every(([k, v]) => cnt[k] >= v);
}

/** 星等：單人用了幾回合（stars = [3 星上限, 2 星, 1 星]）。 */
export const stars = (C, rounds) => C.cfg.stars.filter((x) => rounds <= x).length;

/** 這局有沒有開放某個機制（"watch"／"achs"／"wave"）。 */
export const has = (s, f) => !s.off?.includes(f);

function startWave(s, C) {
  s.wave = true;
  s.log.push({ r: s.round, event: "wave" });
}

/** 回合結束：成就（一回合最多一張）→ 勝負 → 換人／換回合（第 wave.round 回合開始時觸發 AI 浪潮）。 */
function endTurn(s, C) {
  const p = me(s), res = {};
  const got = s.achs.find((id) => !(id in s.achTaken) && achMet(s, C, id, p));
  if (got) { s.achTaken[got] = s.turn; p.achs.push(got); res.ach = got; }
  const win = C.cfg.winScore;
  if (s.players.length === 1) {
    if (score(s, C, p) >= win) { s.over = true; res.over = true; s.result = { rounds: s.round, stars: stars(C, s.round) }; return res; }
  } else if (score(s, C, p) >= win) s.lastRound = true;
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn === s.first) {
    if (s.lastRound) { s.over = true; res.over = true; s.result = duelResult(s, C); return res; }
    s.round++;
    if (s.round === C.cfg.wave.round && !s.wave && has(s, "wave")) { startWave(s, C); res.wave = true; }
  }
  return res;
}

/** 對戰結算：高分者勝；同分比公司數少者勝；再同就平手（winner = null）。 */
function duelResult(s, C) {
  const sc = s.players.map((p) => score(s, C, p));
  const rank = s.players.map((p, i) => i).sort((a, b) => sc[b] - sc[a] || s.players[a].owned.length - s.players[b].owned.length);
  const [a, b] = rank, tie = sc[a] === sc[b] && s.players[a].owned.length === s.players[b].owned.length;
  s.winner = tie ? null : a;
  return { rounds: s.round, scores: sc, winner: s.winner };
}

/** 超時自動行動：拿供應區剩最多的 3 個產業（同數照產業順序）。 */
export function autoAction(s, C) {
  const inds = [...takeable(s, C)].sort((a, b) => s.supply[b] - s.supply[a] || C.inds.indexOf(a) - C.inds.indexOf(b));
  return { type: "take3", inds: inds.slice(0, 3) };
}

/**
 * 挑一題：同一局問過的題（asked）不再出；上一局答錯過的（wrong）優先；都問過就從頭再輪。
 * 回傳題目物件，或 null（這張卡沒有題目）。
 */
export function pickQuestion(s, qs, cardId, asked = [], wrong = []) {
  const all = qs.filter((q) => q.card === cardId);
  if (!all.length) return null;
  const fresh = all.filter((q) => !asked.includes(q.id)), pool = fresh.length ? fresh : all;
  const pri = pool.filter((q) => wrong.includes(q.id)), from = pri.length ? pri : pool;
  return from[Math.floor(rnd(s) * from.length)];
}

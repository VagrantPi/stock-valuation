// 「月月投」的規則：純計算，不碰畫面。瀏覽器、測試、解題器共用。規格見 ../SPEC.md。
// 牌的編號：公會字母＋數字＋第幾副，例如 "s5a"；萬用金幣是 "Ja"、"Jb"。
//   s 魔晶工坊（半導體）、f 金庫商會（金融）、m 礦山鍛冶場（傳產原物料）、c 市集食堂（民生消費）
// 盤面 P 可以直接 JSON 存檔；動作函式回傳 null（成功）或不能做的原因代碼（文字在 yue/copy.json）。
export const SUITS = ["s", "f", "m", "c"];
export const isJoker = (id) => id[0] === "J";
export const suitOf = (id) => id[0];
export const numOf = (id) => parseInt(id.slice(1), 10);
/** 去掉第幾副：兩張一樣的牌比對用。 */
export const face = (id) => (isJoker(id) ? "J" : id.slice(0, -1));
export const PTS_JOKER = 30;

/** 一整副牌：4 公會 × 1–13 × 2，加 2 枚萬用金幣，共 106 張。 */
export function deck() {
  const out = [];
  for (const k of ["a", "b"]) { for (const s of SUITS) for (let n = 1; n <= 13; n++) out.push(s + n + k); out.push("J" + k); }
  return out;
}

/**
 * 檢查一組牌（順子要照位置由小到大排）。回傳 { ok, kind: "run"|"set"|null, as, pts, why }。
 * as：每張牌代表的 { s, n }；金幣在同數群裡代表「還沒出現的公會」，有兩種可能時 s 是 null。
 * why：few 不到 3 張、suit 順子不同公會、mix 同數群數字不同、seq 沒連號、dup 同數群公會重複、many 同數群超過 4 張、wrap 13 接 1。
 */
export function checkGroup(ids) {
  const bad = (why) => ({ ok: false, kind: null, as: null, pts: 0, why });
  if (ids.length < 3) return bad("few");
  const nat = ids.filter((t) => !isJoker(t));
  const suits = new Set(nat.map(suitOf)), nums = new Set(nat.map(numOf));
  if (suits.size === 1) {  // 先當順子看：位置決定金幣代表幾月
    const at = ids.findIndex((t) => !isJoker(t)), start = numOf(ids[at]) - at, end = start + ids.length - 1;
    if (start >= 1 && end <= 13 && ids.every((t, i) => isJoker(t) || numOf(t) === start + i)) {
      const s = suitOf(nat[0]);
      return { ok: true, kind: "run", as: ids.map((_, i) => ({ s, n: start + i })), pts: ((start + end) * ids.length) / 2, why: null };
    }
  }
  if (nums.size === 1) {
    if (suits.size < nat.length) return bad("dup");
    if (ids.length > 4) return bad("many");
    const n = numOf(nat[0]), left = SUITS.filter((s) => !suits.has(s)), jokers = ids.length - nat.length;
    let k = 0;
    return { ok: true, kind: "set", as: ids.map((t) => (isJoker(t) ? { s: left.length === jokers ? left[k++] : null, n } : { s: suitOf(t), n })), pts: n * ids.length, why: null };
  }
  if (suits.size > 1) {  // 看玩家比較像在排哪一種：同數字的牌比較多就當同數群
    const top = (a) => Math.max(...a.map((x) => a.filter((y) => y === x).length));
    const n = top(nat.map(numOf));
    return bad(n >= 2 && n >= top(nat.map(suitOf)) ? "mix" : "suit");
  }
  return bad(nums.has(13) && nums.has(1) ? "wrap" : "seq");
}

/** 沒照順序放、但排一下就合法時，幫忙排好；排不出來就原樣回傳。金幣優先補中間的洞，再接後面，最後接前面。 */
export function arrange(ids) {
  if (ids.length < 3 || checkGroup(ids).ok) return ids;
  const nat = ids.filter((t) => !isJoker(t)).sort((a, b) => numOf(a) - numOf(b)), jk = ids.filter(isJoker), out = [];
  for (const t of nat) {
    const last = out.length ? numOf(nat[nat.indexOf(t) - 1]) : null;
    if (last != null) for (let n = last + 1; n < numOf(t) && jk.length; n++) out.push(jk.shift());
    out.push(t);
  }
  while (jk.length && numOf(nat[nat.length - 1]) + jk.length <= 13) out.push(jk.shift());
  const r = [...jk, ...out];
  return checkGroup(r).ok ? r : ids;
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const snap = (P) => clone({ board: P.board, hand: P.hand, hold: P.hold, out: P.out, nid: P.nid });

/** 盤面：board 桌上的組、hand 手牌、hold 換下待用的金幣、out 這回合換下過的金幣、hist 上一步的快照、start 這回合的開頭。
 * 開一個盤面。lv：{ board: [[牌…]…], hand: [牌…], ice: 是否要先破冰（桌面鎖住） }。 */
export function newBoard(lv) {
  const P = { board: lv.board.map((t, i) => ({ id: i + 1, t: [...t] })), hand: [...lv.hand], hold: [], out: [], nid: lv.board.length + 1, ice: !!lv.ice, hist: [] };
  P.start = snap(P);
  return P;
}
export const groupOf = (P, id) => P.board.find((g) => g.t.includes(id)) || null;
/** 這張牌是這回合開始時就在桌上的。 */
export const wasOnBoard = (P, id) => P.start.board.some((g) => g.t.includes(id));
/** 原本就含金幣、而且金幣還沒被換下的組：回傳這組原本的牌；不是就回傳 null。 */
function coreOf(P, g) {
  const s = P.start.board.find((x) => x.t.some((t) => isJoker(t) && !P.out.includes(t) && g.t.includes(t)));
  return s ? s.t.filter((t) => g.t.includes(t)) : null;
}
/** 這張牌現在能不能拿起來；不能就回傳原因：ice 桌面鎖住、joker 含金幣的組不能拆。 */
export function lockedWhy(P, id) {
  if (!wasOnBoard(P, id)) return null;
  if (P.ice) return "ice";
  const g = groupOf(P, id), core = g && coreOf(P, g);
  return core?.includes(id) ? "joker" : null;
}
const sameNum = (ids) => new Set(ids.filter((t) => !isJoker(t)).map(numOf)).size <= 1;

/** 從目前的位置拿掉一張牌。桌上從中間拿走時，左右自動變成兩組（剩下的仍合法、或是同數群就不分）。 */
function lift(P, id) {
  for (const k of ["hand", "hold"]) { const i = P[k].indexOf(id); if (i >= 0) { P[k].splice(i, 1); return; } }
  const gi = P.board.findIndex((g) => g.t.includes(id)), g = P.board[gi], i = g.t.indexOf(id);
  const L = g.t.slice(0, i), R = g.t.slice(i + 1), rest = [...L, ...R];
  if (!rest.length) P.board.splice(gi, 1);
  else if (!L.length || !R.length || checkGroup(rest).ok || sameNum(rest)) g.t = rest;
  else { g.t = L; P.board.splice(gi + 1, 0, { id: P.nid++, t: R }); }
}

/**
 * 放牌。ids：要放的牌（手牌、暫放的金幣或桌上的牌）；to：{ fresh: true } 開新組，或 { near: 牌, side: "L"|"R" } 放在某張牌旁邊。
 */
export function place(P, ids, to) {
  for (const id of ids) { const w = lockedWhy(P, id); if (w) return w; }
  if (!to.fresh) {
    if (ids.includes(to.near)) return "same";
    const g = groupOf(P, to.near);
    if (!g) return "same";
    if (P.ice && g.t.some((t) => wasOnBoard(P, t))) return "ice";
  }
  const before = snap(P);
  if (to.fresh) {
    for (const id of ids) lift(P, id);
    const t = [...ids].sort((a, b) => isJoker(a) - isJoker(b) || numOf(a) - numOf(b));
    P.board.push({ id: P.nid++, t: arrange(t) });
  } else {
    const g = groupOf(P, to.near);
    for (const id of ids) { if (g.t.includes(id)) g.t.splice(g.t.indexOf(id), 1); else lift(P, id); }  // 同一組裡換位置不算拆
    const h = groupOf(P, to.near), i = h.t.indexOf(to.near) + (to.side === "R" ? 1 : 0), core = coreOf(P, h);
    h.t.splice(i, 0, ...ids);
    h.t = core ? h.t : arrange(h.t);
    if (core) {  // 含金幣的組：原本的牌要維持連在一起、順序不變
      const at = h.t.indexOf(core[0]);
      if (!core.every((t, k) => h.t[at + k] === t)) {
        if (checkGroup(h.t).kind !== "set") { Object.assign(P, before); return "joker"; }
      }
    }
  }
  if (sameBoard(before, P)) return "same";
  P.hist.push(before);
  return null;
}
const sameBoard = (a, b) => JSON.stringify([a.board.map((g) => g.t), a.hand, a.hold]) === JSON.stringify([b.board.map((g) => g.t), b.hand, b.hold]);

/** 從這張牌開始拆開：它和右邊的牌移到新的一組。 */
export function split(P, id) {
  const g = groupOf(P, id), i = g.t.indexOf(id);
  if (P.ice && g.t.some((t) => wasOnBoard(P, t))) return "ice";
  if (i === 0) return "same";
  const core = coreOf(P, g);
  if (core && g.t.slice(0, i).some((t) => core.includes(t)) && g.t.slice(i).some((t) => core.includes(t))) return "joker";
  P.hist.push(snap(P));
  P.board.splice(P.board.indexOf(g) + 1, 0, { id: P.nid++, t: g.t.splice(i) });
  return null;
}

/** 收回手牌（只有這回合放上桌的手牌可以；換下的金幣回到暫放格）。 */
export function takeBack(P, id) {
  if (P.hand.includes(id) || P.hold.includes(id)) return "same";
  const mine = P.start.hand.includes(id);
  if (!mine && !(isJoker(id) && !lockedWhy(P, id))) return "notmine";
  if (P.ice && !mine) return "ice";
  const before = snap(P);
  lift(P, id);
  P[mine ? "hand" : "hold"].push(id);
  if (mine) P.hand.sort((a, b) => P.start.hand.indexOf(a) - P.start.hand.indexOf(b));
  P.hist.push(before);
  return null;
}

/** 這張手牌能不能換下桌上的這枚金幣：換完那組仍合法，而且換上的是金幣代表的那張牌。 */
export function canSwap(P, id, joker) {
  if (P.ice || isJoker(id) || !P.hand.includes(id) || !isJoker(joker)) return false;
  const g = groupOf(P, joker); if (!g) return false;
  const c = checkGroup(g.t); if (!c.ok) return false;
  const a = c.as[g.t.indexOf(joker)];
  return a.n === numOf(id) && (a.s ? a.s === suitOf(id) : !c.as.some((x) => x.s === suitOf(id)));
}
/** 用手牌換下桌上的金幣，金幣進「要用掉」暫放格。 */
export function swap(P, id, joker) {
  if (!canSwap(P, id, joker)) return "noswap";
  P.hist.push(snap(P));
  const g = groupOf(P, joker);
  g.t[g.t.indexOf(joker)] = id;
  P.hand.splice(P.hand.indexOf(id), 1);
  P.hold.push(joker); P.out.push(joker);
  return null;
}

export function undo(P) { const h = P.hist.pop(); if (!h) return false; Object.assign(P, h); return true; }
/** 整回合重來（也可以被「上一步」撤回）。 */
export function reset(P) {
  if (sameBoard(P, P.start)) return false;
  P.hist.push(snap(P));
  Object.assign(P, clone(P.start));
  return true;
}

/** 破冰目前存了幾點：這回合用手牌組成、而且合法的組。 */
export const icePts = (P) => P.board.filter((g) => !g.t.some((t) => wasOnBoard(P, t))).reduce((a, g) => a + checkGroup(g.t).pts, 0);

/** 按「完成」：殘局要手牌全部放上桌、換下的金幣用掉、每組合法、破冰滿 30。 */
export function submit(P, iceNeed = 30) {
  const bad = P.board.map((g) => ({ id: g.id, why: checkGroup(g.t).why })).filter((x) => x.why);
  const played = P.start.hand.length - P.hand.length;
  const why = bad.length ? "bad" : P.hold.length ? "hold" : P.out.length && played < 1 ? "swap" : P.ice && icePts(P) < iceNeed ? "ice" : P.hand.length ? "hand" : null;
  return { ok: !why, why, bad, handLeft: P.hand.length };
}

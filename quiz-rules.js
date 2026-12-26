// 「深夜股海猜謎王」的規則：純計算，不碰畫面。瀏覽器與 scripts/*.mjs 共用。規格見 ../SPEC.md。
// 狀態 s 是可以直接 JSON 存檔的物件；函式直接修改它。數值在 quiz/config.json。
export const VERSION = 1;  // 存檔格式版本：狀態結構改了就加 1

/** 新的一輪（還沒進任何一章）。 */
export function newRun(C) {
  return { v: VERSION, ch: 0, lv: 0, cash: C.start, chCash: C.start, items: {}, chItems: {}, streak: 0, best: 0, res: {}, cleared: [], busts: 0 };
}

/** 進入第 n 章：補底、補道具，記下進章時的本金與道具（歸零時回到這裡）。 */
export function enterChapter(s, C, n) {
  s.ch = n; s.lv = 0;
  if (C.floorChapters.includes(n) && s.cash < C.floor) s.cash = C.floor;
  delete s.items.cut2;  // 刪去兩個只在第一章當教學，不帶走
  for (const [k, v] of Object.entries(C.itemGrant[String(n)] || {})) s.items[k] = Math.min(C.itemMax, (s.items[k] || 0) + v);
  s.chCash = s.cash; s.chItems = { ...s.items };
}

/** 關卡開頭發的道具（例：一-3 發「刪去兩個」）。 */
export function grant(s, C, g) {
  for (const [k, v] of Object.entries(g || {})) s.items[k] = Math.min(C.itemMax, (s.items[k] || 0) + v);
}

/** 用掉一個道具；沒有就回傳 false。 */
export function useItem(s, k) {
  if (!(s.items[k] > 0)) return false;
  s.items[k]--;
  return true;
}

/**
 * 記一題的結果。
 * kind：normal（錯扣 wrong）、partial（扣 loss，0 也算對）、luck（不扣本金，只計連擊）、stake（對加錯扣 stake）、boss（不扣本金）。
 * 回傳 { delta 本金變化, bust 是否歸零（已經把本金與關卡退回進章時）, streak }。
 */
export function answer(s, C, { id, ok, kind = "normal", loss = 0, stake = 0 }) {
  let delta = 0;
  if (kind === "normal") delta = ok ? 0 : -C.wrong;
  else if (kind === "partial") delta = -loss;
  else if (kind === "stake") delta = ok ? stake : -stake;
  s.cash = Math.max(0, s.cash + delta);
  s.streak = ok ? s.streak + 1 : 0;
  s.best = Math.max(s.best, s.streak);
  if (id && kind !== "luck") s.res[id] = !!ok;  // 答對率：每題記最近一次的結果（重打可以改寫）
  const bust = s.cash <= 0;
  if (bust) restartChapter(s);
  return { delta, bust, streak: s.streak };
}

/** 本金歸零：從這章第 1 關重來，本金與道具回到進章時。 */
export function restartChapter(s) {
  s.cash = s.chCash; s.items = { ...s.chItems }; s.lv = 0; s.streak = 0; s.busts++;
}

/** 信心下注能押的金額（上限為目前本金）；本金不到最小押注時，只能押剩下的全部。 */
export function stakes(s, C) {
  const list = C.stake.map((v) => ({ v, ok: v <= s.cash }));
  return list.some((x) => x.ok) ? list : [{ v: s.cash, ok: true }];
}

/** 滑桿猜數字的扣分：bands.mode＝abs（差幾個百分點）或 rel（誤差占正解的百分比）；steps＝[[誤差上限, 扣多少]…]，都超過扣 else。 */
export function sliderLoss(bands, guess, ans) {
  const d = bands.mode === "rel" ? (Math.abs(guess - ans) / Math.abs(ans)) * 100 : Math.abs(guess - ans);
  for (const [lim, loss] of bands.steps) if (d <= lim + 1e-9) return loss;
  return bands.else;
}

/** 天平配置的扣分：落在建議區間 [lo, hi] 內不扣；離區間幾個百分點，照 bands.steps 扣（steps 同滑桿）。 */
export const rangeLoss = (bands, guess, lo, hi) => sliderLoss({ ...bands, mode: "abs" }, Math.max(lo - guess, guess - hi, 0), 0);

/** 拖曳分類的扣分：每放錯一筆扣 C.sortWrong，每回合最多扣 C.sortCap。 */
export const classifyLoss = (C, wrong) => Math.min(wrong * C.sortWrong, C.sortCap);

/** 排序：順序完全正確才算對。 */
export const sortOk = (order, items) => order.length === items.length && order.every((x, i) => x === items[i]);

/** 一題的倒數秒數：不短於 minSec。 */
export const seconds = (C, sec) => Math.max(C.minSec, sec);

/* ── Boss 反駁戰 ─────────────────────────────────────────── */
export const newBoss = (C, hp = C.bossHp) => ({ hp, max: hp, lives: C.bossLives, i: 0 });  // 喵董連發：hp = 題數
/** 一回合結果；回傳 "win"／"lose"／null（繼續）。 */
export function bossHit(b, ok) {
  if (ok) b.hp--; else b.lives--;
  b.i++;
  return b.hp <= 0 ? "win" : b.lives <= 0 ? "lose" : null;
}

/** 喵董連發第 i 題（從 0 起算）的秒數：start 秒起，每 every 題少 1 秒，最短 min 秒。 */
export const rapidSec = (C, i) => Math.max(C.rapid.min, C.rapid.start - Math.floor(i / C.rapid.every));

/* ── 錯題回顧：回到第 n 章重玩 ───────────────────────────── */
/** 先記下目前的進度，再從第 n 章第 1 關開始（本金照進章規則補底）。重玩的答題結果會改寫答對率。 */
export function startReplay(s, C, n) {
  if (!s.back) s.back = { ch: s.ch, lv: s.lv, cash: s.cash, chCash: s.chCash, items: { ...s.items }, chItems: { ...s.chItems } };
  enterChapter(s, C, n);
}
/** 重玩完一章：回到重玩前的進度（本金、道具不受重玩影響）。 */
export function endReplay(s) {
  Object.assign(s, s.back);
  delete s.back;
}

/* ── 配對 ─────────────────────────────────────────────────── */
/** 配錯扣秒數後剩下的秒數。 */
export const matchMiss = (C, left) => Math.max(0, left - C.matchPenaltySec);

/* ── 結算 ─────────────────────────────────────────────────── */
export function accuracy(s) {
  const v = Object.values(s.res);
  return v.length ? v.filter(Boolean).length / v.length : 0;
}
export function title(s, C) {
  const a = accuracy(s);
  return C.titles.find((t) => a >= t.min - 1e-9).name;
}

/** 關卡過完：前進到下一關；回傳 true＝這章結束。 */
export function nextLevel(s, levels) {
  s.lv++;
  if (s.lv < levels) return false;
  if (!s.cleared.includes(s.ch)) s.cleared.push(s.ch);
  return true;
}

/**
 * 一關的出題順序：每次重洗，讓玩家背不了順序。
 * 前 keepFirst 題（教學輪）留在最前面；有 turn 的題目（第五章反轉回合）留在最後。回傳原本的題號陣列。
 */
export function dealOrder(qs, keepFirst = 0, rnd = Math.random) {
  const idx = qs.map((_, i) => i);
  const head = idx.slice(0, keepFirst), rest = idx.slice(keepFirst);
  const last = rest.filter((i) => qs[i].turn), mid = rest.filter((i) => !qs[i].turn);
  return [...head, ...shuffle(mid, rnd), ...last];
}

/** 洗牌（Math.random；只用在畫面排列，不影響計分）。 */
export function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

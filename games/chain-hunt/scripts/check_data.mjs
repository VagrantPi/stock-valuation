// 檢查 web/hunt/ 的資料檔是否符合 SPEC.md。用法（repo 根目錄）：node games/chain-hunt/scripts/check_data.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../web/hunt/', import.meta.url));
const load = (f) => JSON.parse(readFileSync(dir + f, 'utf8'));
const cfg = load('config.json');
const cards = load('cards.json');
const qs = load('questions.json');
const terms = load('terms.json');

const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const inds = cfg.industries.map((i) => i.id);
const termSet = new Set(terms.map((t) => t.term));

// 卡片
check(cards.length === 54, `卡片要 54 張，現在 ${cards.length}`);
check(new Set(cards.map((c) => c.id)).size === cards.length, '卡片 id 重複');
check(new Set(cards.map((c) => c.name)).size === cards.length, '卡片名稱重複');
const perTier = { 1: 4, 2: 3, 3: 2 };
for (const ind of inds) for (const t of [1, 2, 3]) {
  const n = cards.filter((c) => c.ind === ind && c.tier === t).length;
  check(n === perTier[t], `${ind} ${t} 級要 ${perTier[t]} 張，現在 ${n}`);
}
const ptsRange = { 1: [0, 1], 2: [1, 3], 3: [3, 5] };
const semiPts = { 1: 0, 2: 1, 3: 2 };
const demand = Object.fromEntries(inds.map((i) => [i, 0]));
for (const c of cards) {
  check(inds.includes(c.ind), `${c.name} 產業 ${c.ind} 不存在`);
  if (c.ind === 'semi') check(c.pts === semiPts[c.tier], `${c.name} 半導體 ${c.tier} 級應為 ${semiPts[c.tier]} 分`);
  else {
    const [lo, hi] = ptsRange[c.tier];
    check(c.pts >= lo && c.pts <= hi, `${c.name} 分數 ${c.pts} 超出 ${c.tier} 級範圍 ${lo}～${hi}`);
    check(!c.cost[c.ind], `${c.name} 不可用自己產業的代幣`);
  }
  for (const [k, v] of Object.entries(c.cost)) {
    check(inds.includes(k) && Number.isInteger(v) && v > 0, `${c.name} 成本 ${k}:${v} 不合法`);
    demand[k] += v;
  }
  for (const f of ['real', 'code', 'intro', 'biz', 'chain', 'life']) check(c[f] && !c[f].includes('待查'), `${c.name} 小卡欄位 ${f} 缺資料`);
}
const wantDemand = { elec: 53, fin: 53, mat: 53, cons: 55, bio: 47, semi: 47 };
for (const i of inds) check(demand[i] === wantDemand[i], `${i} 成本加總 ${demand[i]}，應為 ${wantDemand[i]}`);

// 題目
const cardIds = new Set(cards.map((c) => c.id));
check(new Set(qs.map((q) => q.id)).size === qs.length, '題目 id 重複');
for (const q of qs) {
  check(cardIds.has(q.card), `${q.id} 對應的卡 ${q.card} 不存在`);
  check(q.opts.length === 4 && q.opts.every(Boolean), `${q.id} 要 4 個選項`);
  check(new Set(q.opts).size === 4, `${q.id} 選項重複`);
  check([0, 1, 2, 3].includes(q.ans), `${q.id} 正解不合法`);
  check(q.q && q.explain, `${q.id} 缺題幹或解說`);
  for (const t of q.terms) check(termSet.has(t), `${q.id} 名詞「${t}」不在名詞卡`);
}
for (const c of cards) {
  const n = qs.filter((q) => q.card === c.id).length;
  if (c.tier === 1) check(n === 0, `${c.name} 一級不考題，卻有 ${n} 題`);
  else check(n >= 2, `${c.name} ${c.tier} 級至少 2 題，現在 ${n}`);
}

// 設定
check(terms.length === 32, `名詞卡要 32 張，現在 ${terms.length}`);
for (const c of cards) for (const t of c.terms || []) check(termSet.has(t), `${c.name} 小卡名詞「${t}」不在名詞卡`);
const achIds = cfg.achievements.list.map((a) => a.id);
check(achIds.length === 6, '成就要 6 張');
for (const a of cfg.achievements.always) check(achIds.includes(a), `固定成就 ${a} 不存在`);
for (const a of cfg.achievements.list) for (const k of Object.keys(a.need || {})) check(inds.includes(k), `成就 ${a.id} 產業 ${k} 不存在`);
for (const r of [8, 9, 10, 11]) check(cfg.news[r], `缺第 ${r} 回合新聞`);
// 對手台詞：三個難度、每種情境都要有；20 字內；不出現評價或買賣建議
const SITU = ['start', 'take', 'buy', 'snipe', 'watch', 'miss', 'ach', 'lostAch', 'youBig', 'youBuy', 'idle', 'wave', 'win', 'lose', 'tie'];
for (const b of ['easy', 'normal', 'hard']) for (const s of SITU) {
  const lines = cfg.botLines?.[b]?.[s];
  check(Array.isArray(lines) && lines.length > 0, `對手台詞 ${b}.${s} 缺`);
  for (const l of lines || []) {
    check([...l].length <= 20, `對手台詞太長（${[...l].length} 字）：${l}`);
    check(!/值得買|看好|低估|高估|推薦|必漲|穩賺|買進|賣出|快買/.test(l), `對手台詞有評價或買賣建議：${l}`);
  }
}
// 阿研的教學台詞（單人）：每種情境都要有；30 字內；同樣不出現評價或買賣建議
for (const s of ['start', 'take', 'buy', 'big', 'miss', 'watch', 'limit', 'wave', 'ach', 'idle', 'general']) {
  const lines = cfg.coachLines?.[s];
  check(Array.isArray(lines) && lines.length > 0, `阿研台詞 ${s} 缺`);
  for (const l of lines || []) {
    check([...l].length <= 30, `阿研台詞太長（${[...l].length} 字）：${l}`);
    check(!/值得買|看好|低估|高估|推薦|必漲|穩賺|買進|賣出|快買/.test(l), `阿研台詞有評價或買賣建議：${l}`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} 個問題：\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.log(`✓ 資料檢查通過：卡片 ${cards.length}、題目 ${qs.length}、名詞 ${terms.length}、成就 ${achIds.length}`);

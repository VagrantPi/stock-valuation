// 資料檢查：題數、答案在選項內、說話的人都在角色表、字數上限。用法（repo 根目錄）：node games/night-quiz/scripts/check_data.mjs
import { readFileSync, existsSync } from 'node:fs';
import { scan } from './build_art.mjs';

const dir = new URL('../web/quiz/', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const C = load('config.json'), story = load('story.json');
const KL = existsSync(new URL('kline.json', dir)) ? load('kline.json') : null;
const COUNT = { 1: 25, 2: 23, 3: 25, 4: 32, 5: 25, 6: 30 };  // SPEC：每章題數（配對每組算一題、Boss 每回合算一題）
const err = [];
const who = (w, where) => { if (w && !C.cast[w]) err.push(`${where}：說話的人 ${w} 不在 config.cast`); };
const MAXLEN = 30;  // SPEC：每格約 30 字以內（手機一行半），超過要拆成兩格
const lines = (ls, where) => (ls || []).forEach(([w, t], i) => { who(w, `${where}#${i}`); if (!t) err.push(`${where}#${i}：沒有台詞`); else if ([...t].length > MAXLEN) err.push(`${where}#${i}：超過 ${MAXLEN} 字（${[...t].length}）`); });
// 答題反應：角色要在角色表、ok／no 至少 2 句、每句不超過上限
for (const [k, set] of Object.entries(C.react || {})) {
  if (k.startsWith('_')) continue;
  if (!C.cast[k]) err.push(`react：${k} 不在 config.cast`);
  for (const kind of ['ok', 'no']) if (!(set[kind]?.length >= 2)) err.push(`react.${k}.${kind}：至少要 2 句`);
  for (const [kind, ls] of Object.entries(set)) ls.forEach((t, i) => [...t].length > MAXLEN && err.push(`react.${k}.${kind}#${i}：超過 ${MAXLEN} 字`));
}
// 圖片清單要跟實際檔案一致（換圖後忘了跑 build_art.mjs 會被擋）；背景名稱不帶副檔名，清單裡有 .webp/.jpg/.svg 任一個就算有
const MF = load('img/manifest.json'), REAL = scan();
for (const f of new Set([...Object.keys(MF), ...Object.keys(REAL)]))
  if (MF[f]?.h !== REAL[f]?.h || MF[f]?.size !== REAL[f]?.size) err.push(`img/manifest.json 跟實際檔案不一致：${f}（換圖後要跑 node games/night-quiz/scripts/build_art.mjs）`);
const img = (b, where) => { if (b && !['.webp', '.jpg', '.svg'].some((e) => MF[b + e])) err.push(`${where}：缺圖 img/${b}（清單裡沒有）`); };

for (const [k, seg] of Object.entries(story)) {
  if (k.startsWith('_') || k === 'credits') continue;  // 製作名單是 [職稱, 名字]，不是台詞
  lines(seg.lines, k); img(seg.bg, k);
  seg.lines.forEach((l, i) => l[2] && img(l[2], `${k}#${i}`));
}
for (const ch of C.chapters) {
  const d = load(ch.file);
  let n = 0;
  if (ch.before && !story[ch.before]) err.push(`第 ${ch.n} 章：劇情 ${ch.before} 不存在`);
  if (ch.after && !story[ch.after]) err.push(`第 ${ch.n} 章：劇情 ${ch.after} 不存在`);
  if (d.levels.length !== 5) err.push(`第 ${ch.n} 章：應有 5 關，實際 ${d.levels.length}`);
  for (const lv0 of d.levels) {
    let lv = lv0;
    const at = `${lv.id}`;
    lines(lv.intro, `${at} 開場`); lines(lv.outro, `${at} 結尾`); lines(lv.win, `${at} 獲勝`); lines(lv.lose, `${at} 落敗`);
    img(lv.bg, at);
    if (!lv.sec) err.push(`${at}：沒有倒數秒數`);
    (lv.speakers || []).forEach((k) => who(k, `${at} 說話者`));
    const qs = lv.qs || lv.pairs || [];
    n += lv.type === 'classify' ? qs.reduce((t, r) => t + r.items.length, 0) : qs.length;  // 拖曳分類每一筆算一題
    qs.forEach((q, i) => {
      const w = `${at} 第 ${i + 1} 題`;
      lv = q.t ? { ...lv0, type: q.t } : lv0;  // 混合關卡：每題自己的題型
      if (!q.why && lv.type !== 'classify') err.push(`${w}：沒有解說`);
      if (lv.type === 'tf' && ![0, 1].includes(q.a)) err.push(`${w}：是非答案要是 0 或 1`);
      if (lv.type === 'mc' && !(q.opts?.length === 4 && q.a >= 0 && q.a < 4)) err.push(`${w}：四選一要 4 個選項且答案在範圍內`);
      if (lv.type === 'tri' && !(lv.opts?.length === 3 && q.a >= 0 && q.a < 3)) err.push(`${w}：三選一答案不在範圍內`);
      if (lv.type === 'boss' && !(q.ok && q.no?.length === 3)) err.push(`${w}：反駁戰要 1 個正解 + 3 個錯誤選項`);
      if (lv.type === 'match' && !(q.l && q.r)) err.push(`${w}：配對缺左欄或右欄`);
      if (lv.type === 'stake' && !(q.opts?.length === 4 && q.a >= 0 && q.a < 4)) err.push(`${w}：下注題要 4 個選項且答案在範圍內`);
      if (lv.type === 'sort' && !(q.items?.length >= 3 && new Set(q.items).size === q.items.length)) err.push(`${w}：排序至少 3 張且不能重複`);
      if (lv.type === 'slider' && !(q.min <= q.a && q.a <= q.max && lv.bands?.steps)) err.push(`${w}：滑桿正解要在範圍內，關卡要有 bands`);
      if (lv.type === 'kline' && !(KL?.items[q.d] && [0, 1].includes(q.a) && q.label)) err.push(`${w}：K 線缺資料（kline.json 沒有 ${q.d}）或答案`);
      if (lv.type === 'kline' && KL?.items[q.d] && (KL.items[q.d].chg >= 0 ? 0 : 1) !== q.a) err.push(`${w}：K 線答案和實際漲跌不符`);
      if (lv.type === 'swipe' && !(lv.opts?.length === 2 && [0, 1].includes(q.a))) err.push(`${w}：滑卡答案要是 0 或 1`);
      if (lv.type === 'spot' && !(q.parts?.[q.a])) err.push(`${w}：找破綻的答案段落不存在`);
      if (lv.type === 'classify' && !(lv.bins?.length && q.items?.every((it) => it.t && it.why && it.a >= 0 && it.a < lv.bins.length))) err.push(`${w}：拖曳分類每筆要有名稱、解說，答案在框的範圍內`);
      if (lv.type === 'balance' && !(lv.bands?.steps && 0 <= q.lo && q.lo <= q.hi && q.hi <= 100)) err.push(`${w}：天平區間要在 0～100 內，關卡要有 bands`);
      if (lv.type === 'slider' && q.bars && !q.bars.every((r) => r.length === 2 && r[1] >= 0)) err.push(`${w}：長條圖資料要是 [年, 金額]`);
      if (lv.type === 'slider' && q.start != null && !(q.min <= q.start && q.start <= q.max)) err.push(`${w}：滑桿起始值要在範圍內`);
      if (lv.type === 'boss' && q.turn != null && i !== qs.length - 1) err.push(`${w}：反轉回合要放最後一回合`);
      if (lv0.type === 'mix' && !['kline', 'slider', 'spot', 'swipe'].includes(q.t)) err.push(`${w}：混合關卡的題型 ${q.t} 還沒支援`);
      if (lv.type === 'final' && !([0, 1].includes(q.a) && q.q.length <= 20)) err.push(`${w}：喵董連發答案要是 0 或 1，題目不超過 20 字`);
      if (q.by && !(q.by.length === 3 && q.by.every((k) => C.cast[k]))) err.push(`${w}：by 要是 3 個角色表裡的人`);
      if (lv.type === 'liar' && !(q.says?.length === 3 && q.a >= 0 && q.a < 3)) err.push(`${w}：誰在說謊要 3 句且答案在範圍內`);
    });
    if (lv.type === 'boss' && qs.length !== C.bossHp) err.push(`${at}：反駁戰要 ${C.bossHp} 回合`);
  }
  if (n !== COUNT[ch.n]) err.push(`第 ${ch.n} 章：題數 ${n}，SPEC 是 ${COUNT[ch.n]}`);
  else console.log(`第 ${ch.n} 章：${n} 題 OK`);
}
if (err.length) { console.error(err.join('\n')); process.exit(1); }
console.log('資料檢查通過');

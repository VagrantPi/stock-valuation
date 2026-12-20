// 冒煙測試：用 Playwright 從標題自動打到「製作中」畫面，途中故意本金歸零一次、輸一次 Boss 戰，console 不能有錯誤。
// 用法（repo 根目錄）：node games/night-quiz/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]
//   網址預設 http://127.0.0.1:8788/quiz.html；給截圖資料夾就在幾個畫面存截圖（預設 390x844，等動畫跑完才拍）。
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const URL_ = process.argv[2] || 'http://127.0.0.1:8788/quiz.html';
const SHOT = process.argv[3];
const [VW, VH] = (process.argv[4] || '390x844').split('x').map(Number);
const dir = new URL('../web/quiz/', import.meta.url);
const C = JSON.parse(readFileSync(new URL('config.json', dir), 'utf8'));
// 題目文字 → 正解文字
const ANS = new Map(), PAIR = new Map();
for (const ch of C.chapters) {
  const d = JSON.parse(readFileSync(new URL(ch.file, dir), 'utf8'));
  for (const lv of d.levels) {
    for (const q of lv.qs || []) {
      ANS.set(q.q, lv.type === 'tf' ? ['對', '錯'][q.a] : lv.type === 'tri' ? lv.opts[q.a] : lv.type === 'boss' ? q.ok : q.opts[q.a]);
    }
    for (const p of lv.pairs || []) PAIR.set(p.l, p.r);
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL_);
await page.evaluate(() => localStorage.removeItem('sv.quiz'));
await page.reload();

let wrongLeft = 10;   // 先連錯 10 題 → 本金歸零
let bossWrong = 3;    // 第一次 Boss 戰錯 3 次 → 重打
const seen = { bust: 0, bossLose: 0, card: 0 };
const shots = new Set();
const shot = async (name) => { if (SHOT && !shots.has(name)) { shots.add(name); await page.waitForTimeout(450); await page.screenshot({ path: `${SHOT}/${name}.png` }); } };

for (let step = 0; step < 2000; step++) {
  const st = await page.evaluate(() => {
    const vis = (id) => { const e = document.getElementById(id); return e && !e.hidden; };
    const scr = document.getElementById('nq-screen');
    return {
      screen: !scr.hidden ? scr.className + '|' + scr.innerText.slice(0, 80) : '',
      dlg: vis('nq-dlg'), why: vis('nq-why'),
      opts: [...document.querySelectorAll('.nq-opt:not(:disabled)')].map((b) => b.innerText.replace(/^\d\s*/, '').trim()),
      q: document.querySelector('.nq-q')?.innerText || '', says: document.querySelector('.nq-says')?.innerText.split('\n').pop() || '',
      chips: document.querySelectorAll('.nq-chip:not(:disabled)').length,
      items: [...document.querySelectorAll('#nq-items button')].map((b) => b.dataset.k),
    };
  });
  if (st.screen.includes('製作中')) { await shot('end'); break; }
  if (st.screen) {
    if (st.screen.includes('本金歸零')) seen.bust++;
    if (st.screen.includes('card')) { seen.card++; await shot('chapter-card'); }
    if (st.screen.includes('title')) await shot('title');
    if (st.screen.includes('開始之前')) await shot('disclaimer');
    if (st.screen.includes('通關')) await shot('chapter-result');
    const b = await page.$('#nq-screen .nq-btn');
    await (b ? b.click({ timeout: 2000 }) : page.click('#nq-screen', { timeout: 2000 })).catch(() => {});  // 畫面可能剛好切走
    await page.waitForTimeout(150); continue;
  }
  if (st.why) { await shot('why'); await page.click('#nq-why'); await page.waitForTimeout(80); continue; }
  if (st.dlg) {
    const txt = await page.innerText('#nq-dlg');
    if (txt.includes('再來一次')) seen.bossLose++;
    await shot('dialog'); await page.click('#nq-dlg'); await page.waitForTimeout(40); continue;
  }
  if (st.chips) {
    await shot('match');
    for (const [l, r] of PAIR) {
      const lb = page.locator('.nq-chip[data-l]:not(:disabled)', { hasText: l });
      if (!(await lb.count())) continue;
      await lb.first().click();
      await page.locator('.nq-chip[data-r]:not(:disabled)', { hasText: r }).first().click();
    }
    continue;
  }
  if (st.opts.length) {
    const key = st.says || st.q;
    const right = ANS.get(key);
    if (!right) throw new Error('找不到題目的答案：' + key);
    if (st.items.includes('cut2')) { await shot('item'); await page.click('#nq-items [data-k="cut2"]'); continue; }
    let pick = right;
    if (st.says && bossWrong > 0) { pick = st.opts.find((o) => o !== right); bossWrong--; await shot('boss'); }
    else if (!st.says && wrongLeft > 0) { pick = st.opts.find((o) => o !== right); wrongLeft--; }
    else await shot(st.says ? 'boss' : 'question');
    const exact = new RegExp('^' + pick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
    await page.locator('.nq-opt:not(:disabled)').filter({ has: page.locator('span', { hasText: exact }) }).first().click();
    await page.waitForTimeout(60);
    continue;
  }
  await page.waitForTimeout(100);
}

const save = await page.evaluate(() => JSON.parse(localStorage.getItem('sv.quiz')));
await browser.close();
const fail = [];
if (!save?.run?.cleared?.includes(1)) fail.push('第一章沒有通關');
if (seen.bust < 1) fail.push('沒有觸發本金歸零');
if (seen.bossLose < 1) fail.push('沒有觸發 Boss 落敗');
if (errors.length) fail.push('console 錯誤：\n' + errors.join('\n'));
console.log(`通關章節 ${save?.run?.cleared}；本金 ${save?.run?.cash}；歸零 ${seen.bust} 次；Boss 落敗 ${seen.bossLose} 次；答對率 ${Math.round(Object.values(save?.run?.res || {}).filter(Boolean).length / Object.keys(save?.run?.res || {}).length * 100)}%`);
if (fail.length) { console.error('失敗：\n' + fail.join('\n')); process.exit(1); }
console.log('冒煙測試通過');

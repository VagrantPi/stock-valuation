// 冒煙測試：用 Playwright 從標題自動打到全破，途中故意本金歸零一次、輸一次 Boss 戰、輸一次喵董連發（再從錯題回顧回去重玩），
// 也走過結局、製作名單與分享圖；console 不能有錯誤。
// 用法（repo 根目錄）：node games/night-quiz/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]
//   網址預設 http://127.0.0.1:8788/quiz.html；給截圖資料夾就在幾個畫面存截圖（預設 390x844，等動畫跑完才拍）。
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const URL_ = process.argv[2] || 'http://127.0.0.1:8788/quiz.html';
const SHOT = process.argv[3];
const [VW, VH] = (process.argv[4] || '390x844').split('x').map(Number);
const dir = new URL('../web/quiz/', import.meta.url);
const C = JSON.parse(readFileSync(new URL('config.json', dir), 'utf8'));
// 題目文字 → 正解文字（各題型各一張表）
const ANS = new Map(), PAIR = new Map(), SORT = new Map(), SLIDE = new Map(), SPOT = new Map(), LIAR = new Map(), SWIPE = new Map(), CLS = new Map(), BAL = new Map();
for (const ch of C.chapters) {
  const d = JSON.parse(readFileSync(new URL(ch.file, dir), 'utf8'));
  for (const lv of d.levels) {
    for (const q of lv.qs || []) {
      const t = q.t || lv.type;  // 混合關卡每題自己的題型
      if (t === 'sort') SORT.set(q.q, q.items);
      else if (t === 'slider') SLIDE.set(q.q, q.a);
      else if (t === 'spot') SPOT.set(q.parts.join('').replace(/\s/g, ''), q.parts[q.a]);
      else if (t === 'swipe') SWIPE.set(q.q.replace(/\s/g, ''), q.a);
      else if (t === 'classify') for (const it of q.items) CLS.set(it.t, lv.bins[it.a]);
      else if (t === 'balance') BAL.set(q.q.replace(/\s/g, ''), Math.round((q.lo + q.hi) / 10) * 5);
      else if (t === 'liar') for (const x of q.says) LIAR.set(x, q.says[q.a]);
      else if (t === 'kline') continue;  // 猜漲跌不影響本金，一律猜「漲」
      else ANS.set(q.q, t === 'tf' || t === 'final' ? ['對', '錯'][q.a] : t === 'tri' ? lv.opts[q.a] : t === 'boss' ? q.ok : q.opts[q.a]);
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
let finalWrong = 3;   // 第一次喵董連發錯 3 次 → 輸 → 錯題回顧 → 回最終章重玩
const seen = { bust: 0, bossLose: 0, card: 0, finalLose: 0, replay: 0, credits: 0, share: 0, done: false };
const shots = new Set();
const shot = async (name) => { if (SHOT && !shots.has(name)) { shots.add(name); await page.waitForTimeout(450); await page.screenshot({ path: `${SHOT}/${name}.png` }); } };

for (let step = 0; step < 6000; step++) {
  const st = await page.evaluate(() => {
    const vis = (id) => { const e = document.getElementById(id); return e && !e.hidden; };
    const scr = document.getElementById('nq-screen');
    return {
      screen: !scr.hidden ? scr.className + '|' + scr.innerText.slice(0, 80) : '',
      dlg: vis('nq-dlg'), why: vis('nq-why'),
      opts: [...document.querySelectorAll('.nq-opt:not(:disabled)')].map((b) => b.innerText.replace(/^\d\s*/, '').trim()),
      q: document.querySelector('.nq-q')?.innerText || '', says: document.querySelector('.nq-says')?.innerText.split('\n').pop() || '',
      chips: document.querySelectorAll('.nq-match .nq-chip:not(:disabled)').length,
      bins: !!document.querySelector('.nq-bin') && !document.querySelector('.nq-panel .nq-ok').disabled,
      bal: !!document.querySelector('.nq-bal input:not(:disabled)'),
      items: [...document.querySelectorAll('#nq-items button')].map((b) => b.dataset.k),
      sort: !!document.querySelector('.nq-sort li') && !document.querySelector('.nq-panel .nq-ok').disabled,
      slide: !!document.querySelector('.nq-slide input:not(:disabled)'),
      toks: document.querySelectorAll('.nq-tok:not(:disabled)').length,
      chart: !!document.querySelector('.nq-chart') && !!document.querySelector('.nq-opt:not(:disabled)'),
      boss: vis('nq-boss') ? document.getElementById('nq-boss').innerText : '',
      msg: document.querySelector('.nq-msg p')?.innerText.replace(/\s/g, '') || '',
    };
  });
  if (st.screen.includes('製作名單') || st.screen.includes('主持')) { seen.credits++; await shot('credits'); await page.click('#nq-screen'); await page.waitForTimeout(150); continue; }
  if (st.screen.includes('章製作中')) { await shot('end'); break; }
  if (st.screen.includes('錯題回顧')) {
    if (st.screen.includes('全系列')) {  // 全破後的結算：試一次分享圖，再回標題結束
      await shot('final-review');
      await page.click('#nq-screen [data-a="share"]');
      await page.waitForSelector('#nq-share .nq-shareimg', { timeout: 10000 }); seen.share++;
      await shot('share'); await page.click('#nq-share [data-s="close"]');
      await page.click('#nq-screen [data-a="title"]'); seen.done = true; break;
    }
    seen.finalLose++; await shot('lose-review');
    const back = await page.$('#nq-screen [data-ch]');
    if (back) { seen.replay++; await back.click(); } else await page.click('#nq-screen [data-a="again"]');
    await page.waitForTimeout(150); continue;
  }
  if (st.screen.includes('全系列答對率')) { await shot('result'); await page.click('#nq-screen [data-go]'); await page.waitForTimeout(150); continue; }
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
  if (st.why) {  // 喵董連發的一行解說會自己消失，不用點
    await shot('why');
    if (!(await page.$('#nq-why.quick'))) await page.click('#nq-why', { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(80); continue;
  }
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
      await page.locator('.nq-chip[data-r]:not(:disabled)', { hasText: new RegExp('^' + r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click();  // 完全相同（「活存」也是「…（活存或短期定存）」的一部分）
    }
    continue;
  }
  if (st.bins) {  // 拖曳分類：第一筆用滑鼠拖（測手勢），其餘用「點一筆、再點框」
    await shot('classify');
    const names = await page.$$eval('.nq-pool .nq-chip', (xs) => xs.map((x) => x.innerText.trim()));
    for (const [k, t] of names.entries()) {
      const bin = page.locator('.nq-bin', { has: page.locator('b', { hasText: CLS.get(t) }) });
      const chip = page.locator('.nq-pool .nq-chip', { hasText: t }).first();
      if (k === 0) {
        const a = await chip.boundingBox(), b = await bin.boundingBox();
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
        await page.mouse.move(a.x + 30, a.y + 30, { steps: 3 }); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 }); await page.mouse.up();
      } else { await chip.click(); await bin.click({ position: { x: 20, y: 10 } }); }
    }
    await shot('classify-done');
    await page.click('.nq-panel .nq-ok'); await page.waitForTimeout(80); continue;
  }
  if (st.bal) {
    await shot('balance');
    const v = BAL.get(st.msg);
    if (v == null) throw new Error('找不到天平題：' + st.msg);
    await page.$eval('.nq-bal input', (el, x) => { el.value = x; el.dispatchEvent(new Event('input')); }, v);
    await page.click('.nq-panel .nq-ok'); await page.waitForTimeout(80); continue;
  }
  if (st.sort) {  // 排序：點兩張交換，直到順序正確；第一輪故意不排直接送出（練習輪不扣本金）
    await shot('sort');
    const want = SORT.get(st.q);
    if (!want) throw new Error('找不到排序題：' + st.q);
    for (let i = 0; i < want.length; i++) {
      const cur = await page.$$eval('.nq-sort li span', (xs) => xs.map((x) => x.innerText));
      const j = cur.indexOf(want[i]);
      if (j !== i) { await page.click(`.nq-sort li[data-i="${j}"]`); await page.click(`.nq-sort li[data-i="${i}"]`); }
    }
    await page.click('.nq-panel .nq-ok'); await page.waitForTimeout(80); continue;
  }
  if (st.slide) {
    await shot(SLIDE.get(st.q) > 1000 ? 'slider-money' : 'slider');
    const a = SLIDE.get(st.q);
    if (a == null) throw new Error('找不到滑桿題：' + st.q);
    await page.$eval('.nq-slide input', (el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, a);
    await page.click('.nq-panel .nq-ok'); await page.waitForTimeout(80); continue;
  }
  if (st.toks) {
    await shot('spot');
    const want = SPOT.get(st.msg);
    if (!want) throw new Error('找不到找破綻題：' + st.msg);
    if (wrongLeft > 0) { await page.locator('.nq-tok:not(:disabled)').filter({ hasNotText: want }).first().click(); wrongLeft--; }
    await page.locator('.nq-tok', { hasText: want }).first().click(); await page.waitForTimeout(60); continue;
  }
  if (st.chart) { await shot('kline'); await page.locator('.nq-opt:not(:disabled)', { hasText: '漲' }).first().click(); await page.waitForTimeout(60); continue; }
  if (st.q.startsWith('這題你有多少把握')) { await shot('stake'); await page.locator('.nq-opt:not(:disabled)').last().click(); await page.waitForTimeout(60); continue; }
  if (st.msg && st.opts.length) {  // 滑卡：用拖曳的（測手勢），往正解那一邊甩
    await shot('swipe');
    const want = SWIPE.get(st.msg);
    if (want == null) throw new Error('找不到滑卡題：' + st.msg);
    const box = await page.locator('.nq-swipe .nq-msg').boundingBox();
    const dir = want ? 1 : -1, x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dir * 60, y, { steps: 4 }); await page.mouse.move(x + dir * 180, y, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(80); continue;
  }
  if (st.opts.length) {
    if (st.q.startsWith('三句話裡只有一句錯')) {
      await shot('liar');
      const say = await page.$$eval('.nq-opt span', (xs) => xs.map((x) => x.lastChild.textContent));
      const right = LIAR.get(say[0]);
      await page.locator('.nq-opt:not(:disabled)', { hasText: right }).first().click(); await page.waitForTimeout(60); continue;
    }
    const key = st.says || st.q;
    const right = ANS.get(key);
    if (!right) throw new Error('找不到題目的答案：' + key);
    if (st.items.includes('cut2')) { await shot('item'); await page.click('#nq-items [data-k="cut2"]'); continue; }
    let pick = right;
    if (st.says && bossWrong > 0) { pick = st.opts.find((o) => o !== right); bossWrong--; await shot('boss'); }
    else if (st.boss.includes('/ 10') && finalWrong > 0) { pick = st.opts.find((o) => o !== right); finalWrong--; await shot('final-boss'); }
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
for (const ch of C.chapters) if (!save?.run?.cleared?.includes(ch.n)) fail.push(`第 ${ch.n} 章沒有通關`);
if (!seen.done) fail.push('沒有走到全破後的結算');
if (seen.finalLose < 1 || seen.replay < 1) fail.push('沒有走過喵董連發落敗與錯題回顧重玩');
if (seen.credits < 1) fail.push('沒有播製作名單');
if (seen.share < 1) fail.push('分享圖沒有產生');
if (save?.run?.back) fail.push('重玩結束後沒有回到原本的進度');
if (seen.bust < 1) fail.push('沒有觸發本金歸零');
if (seen.bossLose < 1) fail.push('沒有觸發 Boss 落敗');
if (errors.length) fail.push('console 錯誤：\n' + errors.join('\n'));
console.log(`通關章節 ${save?.run?.cleared}；本金 ${save?.run?.cash}；歸零 ${seen.bust} 次；Boss 落敗 ${seen.bossLose} 次；答對率 ${Math.round(Object.values(save?.run?.res || {}).filter(Boolean).length / Object.keys(save?.run?.res || {}).length * 100)}%`);
if (fail.length) { console.error('失敗：\n' + fail.join('\n')); process.exit(1); }
console.log('冒煙測試通過');

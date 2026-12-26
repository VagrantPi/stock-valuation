// 規則單元測試。用法（repo 根目錄）：node --test games/night-quiz/scripts/rules.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../web/quiz-rules.js';

const C = JSON.parse(readFileSync(new URL('../web/quiz/config.json', import.meta.url), 'utf8'));

test('開局本金 10 萬，一般題答錯扣 1 萬，答對不扣', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 1);
  assert.equal(s.cash, 100000);
  assert.equal(R.answer(s, C, { id: 'a', ok: false }).delta, -10000);
  assert.equal(R.answer(s, C, { id: 'b', ok: true }).delta, 0);
  assert.equal(s.cash, 90000);
});

test('本金歸零：回到進章時的本金與道具，從第 1 關重來', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 1);
  R.grant(s, C, { cut2: 1 }); s.lv = 3;
  for (let i = 0; i < 9; i++) R.answer(s, C, { id: 'q' + i, ok: false });
  assert.equal(s.cash, 10000);
  const r = R.answer(s, C, { id: 'q9', ok: false });
  assert.ok(r.bust);
  assert.equal(s.cash, 100000); assert.equal(s.lv, 0); assert.deepEqual(s.items, {});
});

test('開章補底：第 2～5 章不足 5 萬補到 5 萬，最終章不補', () => {
  const s = R.newRun(C); s.cash = 30000;
  R.enterChapter(s, C, 2); assert.equal(s.cash, 50000);
  s.cash = 30000; R.enterChapter(s, C, 6); assert.equal(s.cash, 30000);
});

test('道具：刪去兩個不帶到第二章；延長與查證每種最多存 3 個', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 1); R.grant(s, C, { cut2: 1 });
  R.enterChapter(s, C, 2); assert.equal(s.items.cut2, undefined); assert.equal(s.items.plus5, 1);
  for (const n of [3, 4, 5, 6]) R.enterChapter(s, C, n);
  assert.equal(s.items.plus5, 3); assert.equal(s.items.hint, 3);
  assert.ok(R.useItem(s, 'hint')); assert.equal(s.items.hint, 2);
  s.items.hint = 0; assert.equal(R.useItem(s, 'hint'), false);
});

test('信心下注：對加回押注、錯扣押注；押注上限為目前本金', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 2); s.cash = 25000;
  assert.deepEqual(R.stakes(s, C).map((x) => x.ok), [true, true, false]);
  R.answer(s, C, { id: 'x', ok: true, kind: 'stake', stake: 20000 }); assert.equal(s.cash, 45000);
  R.answer(s, C, { id: 'y', ok: false, kind: 'stake', stake: 10000 }); assert.equal(s.cash, 35000);
});

test('K 線題不扣本金也不算進答對率，只計連擊', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 2);
  R.answer(s, C, { id: 'k', ok: false, kind: 'luck' });
  assert.equal(s.cash, 100000); assert.equal(Object.keys(s.res).length, 0); assert.equal(s.streak, 0);
});

test('喵董連發：血量等於題數，要全部答對過才贏；錯 3 次輸', () => {
  let b = R.newBoss(C, 10);
  assert.equal(b.max, 10);
  for (let i = 0; i < 9; i++) assert.equal(R.bossHit(b, true), null);
  R.bossHit(b, false); R.bossHit(b, false);  // 錯兩題：不扣喵董的血，題目放回去再出
  assert.equal(b.hp, 1);
  assert.equal(R.bossHit(b, true), 'win');
  b = R.newBoss(C, 10);
  R.bossHit(b, false); R.bossHit(b, false);
  assert.equal(R.bossHit(b, false), 'lose');
});

test('Boss：5 格血答對扣一格，錯 3 次輸', () => {
  let b = R.newBoss(C);
  for (let i = 0; i < 4; i++) assert.equal(R.bossHit(b, true), null);
  assert.equal(R.bossHit(b, true), 'win');
  b = R.newBoss(C);
  R.bossHit(b, false); R.bossHit(b, true); R.bossHit(b, false);
  assert.equal(R.bossHit(b, false), 'lose');
});

test('配對配錯扣 3 秒，不低於 0', () => {
  assert.equal(R.matchMiss(C, 20), 17); assert.equal(R.matchMiss(C, 2), 0);
});

test('稱號門檻：85% 以上猜謎王、60～85% 冷靜投資人、以下見習生', () => {
  const s = R.newRun(C);
  const set = (ok, n) => { s.res = {}; for (let i = 0; i < n; i++) s.res[i] = i < ok; };
  set(17, 20); assert.equal(R.title(s, C), '股海猜謎王');
  set(12, 20); assert.equal(R.title(s, C), '冷靜投資人');
  set(11, 20); assert.equal(R.title(s, C), '猜謎見習生');
});

test('答對率每題記最近一次（重打可以改寫）', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 1);
  R.answer(s, C, { id: 'a', ok: false }); R.answer(s, C, { id: 'a', ok: true });
  assert.equal(R.accuracy(s), 1);
});

test('信心下注：本金不到 1 萬時只能押剩下的全部', () => {
  const s = R.newRun(C); s.cash = 5000;
  assert.deepEqual(R.stakes(s, C), [{ v: 5000, ok: true }]);
});

test('滑桿：第二章差 5 點內不扣、5～15 點扣 5 千、超過扣 1 萬', () => {
  const b = { mode: 'abs', steps: [[5, 0], [15, 5000]], else: 10000 };
  assert.equal(R.sliderLoss(b, 43, 38), 0); assert.equal(R.sliderLoss(b, 33, 38), 0);
  assert.equal(R.sliderLoss(b, 53, 38), 5000); assert.equal(R.sliderLoss(b, 54, 38), 10000);
});

test('滑桿：第四章誤差 15% 內不扣、15～40% 扣 5 千、超過扣 1 萬', () => {
  const b = { mode: 'rel', steps: [[15, 0], [40, 5000]], else: 10000 };
  assert.equal(R.sliderLoss(b, 115, 100), 0); assert.equal(R.sliderLoss(b, 60, 100), 5000); assert.equal(R.sliderLoss(b, 59, 100), 10000);
});

test('排序：完全一致才算對', () => {
  assert.ok(R.sortOk(['a', 'b', 'c'], ['a', 'b', 'c']));
  assert.ok(!R.sortOk(['a', 'c', 'b'], ['a', 'b', 'c']));
});

test('天平配置：區間內不扣、差 10 點內扣 5 千、再遠扣 1 萬', () => {
  const b = { steps: [[0, 0], [10, 5000]], else: 10000 };
  assert.equal(R.rangeLoss(b, 70, 70, 90), 0); assert.equal(R.rangeLoss(b, 90, 70, 90), 0);
  assert.equal(R.rangeLoss(b, 60, 70, 90), 5000); assert.equal(R.rangeLoss(b, 100, 70, 90), 5000);
  assert.equal(R.rangeLoss(b, 55, 70, 90), 10000);
});

test('拖曳分類：每錯一筆扣 3 千，每回合最多扣 1 萬', () => {
  assert.equal(R.classifyLoss(C, 0), 0); assert.equal(R.classifyLoss(C, 3), 9000); assert.equal(R.classifyLoss(C, 6), 10000);
});

test('喵董連發：第 1、2 題 8 秒，每兩題少 1 秒，第 7 題起 5 秒', () => {
  assert.deepEqual([...Array(10).keys()].map((i) => R.rapidSec(C, i)), [8, 8, 7, 7, 6, 6, 5, 5, 5, 5]);
});

test('錯題回顧：重玩第 2 章後回到重玩前的進度，答對率留下重玩結果', () => {
  const s = R.newRun(C); R.enterChapter(s, C, 6); s.lv = 4; s.cash = 30000; s.res['2-1-0'] = false;
  R.startReplay(s, C, 2);
  assert.equal(s.ch, 2); assert.equal(s.lv, 0); assert.equal(s.cash, 50000);  // 重玩照進章規則補底
  s.res['2-1-0'] = true; s.cash = 0;
  R.endReplay(s);
  assert.equal(s.ch, 6); assert.equal(s.lv, 4); assert.equal(s.cash, 30000); assert.equal(s.back, undefined);
  assert.equal(s.res['2-1-0'], true);
});

test('出題順序：每次重洗，教學輪留最前、反轉回合留最後，題號不重不漏', () => {
  const qs = [{}, {}, {}, {}, { turn: '反轉' }];
  const seen = new Set();
  for (let n = 0; n < 200; n++) {
    const o = R.dealOrder(qs, 1);
    assert.deepEqual([...o].sort(), [0, 1, 2, 3, 4]);
    assert.equal(o[0], 0); assert.equal(o[4], 4);
    seen.add(o.join(','));
  }
  assert.ok(seen.size > 1, '順序要會變');
});

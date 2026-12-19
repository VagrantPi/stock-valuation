// 規則單元測試。用法（repo 根目錄）：node --test games/chain-hunt/scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../web/hunt-rules.js';

const load = (f) => JSON.parse(readFileSync(new URL('../web/hunt/' + f, import.meta.url), 'utf8'));
const C = R.prepare(load('config.json'), load('cards.json'));
const QS = load('questions.json');
const id = (name) => C.cards.find((c) => c.name === name).id;
const ok = (s, a) => { const r = R.apply(s, C, a); assert.ok(r.ok, r.err); return r; };
const no = (s, a, msg) => { const r = R.apply(s, C, a); assert.equal(r.ok, false); if (msg) assert.match(r.err, msg); };
/** 把某張卡放進市場第 tier 級第 0 格（從牌堆或別的格子搬過來）。 */
function put(s, cardId) {
  const t = C.byId[cardId].tier;
  for (const k of [1, 2, 3]) { s.market[k] = s.market[k].map((x) => (x === cardId ? null : x)); s.decks[k] = s.decks[k].filter((x) => x !== cardId); }
  s.market[t][0] = cardId;
}
const give = (s, toks, p = R.me(s)) => { for (const [k, v] of Object.entries(toks)) { p.hand[k] += v; s.supply[k] -= v; } };

test('開局：市場每級 3 張、牌堆、成就含晶片信仰者、供應區', () => {
  const s = R.newGame(C, { seed: 1 });
  for (const t of [1, 2, 3]) assert.equal(s.market[t].length, 3);
  assert.deepEqual([s.decks[1].length, s.decks[2].length, s.decks[3].length], [21, 15, 9]);
  assert.equal(s.achs.length, 3);
  assert.ok(s.achs.includes('chip'));
  assert.equal(s.supply.semi, 5); assert.equal(s.supply.cash, 3);
  assert.deepEqual(R.newGame(C, { seed: 1 }).market, s.market, '同種子同牌序');
});

test('拿 3 個：要不同產業、要剛好 3 個；拿完換下一回合', () => {
  const s = R.newGame(C, { seed: 2 });
  no(s, { type: 'take3', inds: ['semi', 'semi', 'fin'] }, /不同/);
  no(s, { type: 'take3', inds: ['semi', 'fin'] }, /3 個/);
  ok(s, { type: 'take3', inds: ['semi', 'fin', 'bio'] });
  assert.equal(R.me(s).hand.semi, 1); assert.equal(s.supply.semi, 4); assert.equal(s.round, 2);
});

test('拿 2 個：該產業剩 4 個以上才行，不能拿現金', () => {
  const s = R.newGame(C, { seed: 3 });
  ok(s, { type: 'take2', ind: 'mat' });
  assert.equal(s.supply.mat, 3);
  no(s, { type: 'take2', ind: 'mat' }, /4 個以上/);
  no(s, { type: 'take2', ind: 'cash' });
});

test('剩不到 3 個產業時能拿幾個拿幾個', () => {
  const s = R.newGame(C, { seed: 4 });
  for (const i of ['semi', 'elec', 'fin', 'mat']) s.supply[i] = 0;
  no(s, { type: 'take3', inds: ['cons', 'bio', 'semi'] });
  ok(s, { type: 'take3', inds: ['cons', 'bio'] });
});

test('買一級：照成本付代幣、放回供應區、同格補牌', () => {
  const s = R.newGame(C, { seed: 5 }), c = id('華邦店');  // 晶圓 3
  put(s, c); give(s, { semi: 3 });
  const next = s.decks[1][0];
  ok(s, { type: 'buy', id: c });
  const p = s.players[0];
  assert.deepEqual(p.owned, [c]); assert.equal(p.hand.semi, 0); assert.equal(s.supply.semi, 5);
  assert.equal(s.market[1][0], next);
});

test('折扣：持有同產業公司，買卡時該產業少付；不夠的用現金補', () => {
  const s = R.newGame(C, { seed: 6 }), p = s.players[0];
  p.owned.push(id('華邦店'));  // 半導體折扣 1
  const c = id('華說');  // 晶圓 1、原料 1、專利 1
  put(s, c);
  assert.deepEqual(R.price(s, C, c), { pay: {}, cash: 2, short: 2 });
  give(s, { mat: 1, cash: 1 });
  assert.deepEqual(R.price(s, C, c), { pay: { mat: 1 }, cash: 1, short: 0 });
  ok(s, { type: 'buy', id: c });
  assert.equal(p.hand.cash, 0); assert.equal(s.supply.cash, 3);
});

test('買二級：沒答題不能買；答錯則購買取消、代幣不扣、回合結束', () => {
  const s = R.newGame(C, { seed: 7 }), c = id('連電');  // 晶圓 4、資金 1
  put(s, c); give(s, { semi: 4, fin: 1 });
  no(s, { type: 'buy', id: c }, /答題/);
  const r = ok(s, { type: 'buy', id: c, correct: false });
  assert.ok(r.missed); assert.equal(s.players[0].hand.semi, 4); assert.equal(s.round, 2);
  assert.equal(s.market[2][0], c, '卡還在市場');
  ok(s, { type: 'buy', id: c, correct: true });
  assert.deepEqual(s.players[0].owned, [c]);
  assert.deepEqual([s.players[0].right, s.players[0].wrong], [1, 1]);
});

test('代幣不夠不能買', () => {
  const s = R.newGame(C, { seed: 8 }), c = id('華邦店');
  put(s, c); give(s, { semi: 2 });
  no(s, { type: 'buy', id: c }, /不夠/);
});

test('手上超過 10 個要退回，退完才換回合', () => {
  const s = R.newGame(C, { seed: 9 });
  give(s, { semi: 3, elec: 3, fin: 3 });
  const r = ok(s, { type: 'take3', inds: ['mat', 'cons', 'bio'] });
  assert.equal(r.discard, 2); assert.equal(s.round, 1);
  no(s, { type: 'take2', ind: 'mat' }, /退回/);
  no(s, { type: 'discard', toks: { semi: 1 } }, /2 個/);
  ok(s, { type: 'discard', toks: { semi: 2 } });
  assert.equal(R.handCount(s.players[0]), 10); assert.equal(s.round, 2); assert.equal(s.supply.semi, 4);
});

test('觀察清單：從市場拿、補牌、拿 1 現金；現金沒了就不拿；上限 3 張', () => {
  const s = R.newGame(C, { seed: 10 }), p = s.players[0];
  s.supply.cash = 1;
  const a = s.market[3][0], next = s.decks[3][0];
  const r = ok(s, { type: 'watch', id: a });
  assert.ok(r.cash); assert.equal(p.hand.cash, 1); assert.equal(s.market[3][0], next);
  assert.ok(!s.market[3].includes(a));
  no(s, { type: 'watch', id: a }, /市場上/);
  const r2 = ok(s, { type: 'watch', id: s.market[3][1] });
  assert.equal(r2.cash, false); assert.equal(p.hand.cash, 1);
  ok(s, { type: 'watch', id: s.market[2][0] });
  no(s, { type: 'watch', id: s.market[2][1] }, /最多 3/);
});

test('AI 浪潮：第 12 回合開始時觸發；半導體加分；沒買的漲 2 晶圓；浪潮前觀察的鎖原價', () => {
  const s = R.newGame(C, { seed: 11 }), p = s.players[0];
  const t1 = id('華邦店'), t3 = id('台績電'), mk = id('聯發哥'), lk = id('連電');
  p.owned.push(t1, t3);
  put(s, mk);
  p.watch.push({ id: lk, locked: true });
  s.market[2] = s.market[2].filter((x) => x !== lk); s.decks[2] = s.decks[2].filter((x) => x !== lk);
  s.round = 11;
  assert.equal(R.score(s, C, p), 2);
  const before = R.cost(s, C, mk);
  const r = ok(s, { type: 'take3', inds: ['fin', 'mat', 'cons'] });
  assert.ok(r.wave); assert.equal(s.round, 12); assert.ok(s.wave);
  assert.equal(R.score(s, C, p), 2 + 1 + 2, '一級 +1、三級 +2');
  assert.equal(R.cost(s, C, mk).semi, before.semi + 2);
  assert.deepEqual(R.cost(s, C, lk, true), C.byId[lk].cost, '鎖價');
  ok(s, { type: 'watch', id: s.market[1][0] });
  assert.equal(p.watch.at(-1).locked, false, '浪潮後才觀察的不鎖價');
});

test('成就：半導體 3 家拿晶片信仰者；一回合最多一張；教學局 2 家', () => {
  const s = R.newGame(C, { seed: 12, achs: ['chip', 'techchain'] }), p = s.players[0];
  p.owned.push(id('華邦店'), id('創益'), id('華說'), id('維創'));  // 半導體 2、電子 2，都 0 分
  const c = id('瑞育'); put(s, c); give(s, { cons: 1 });  // 晶圓 2、零件 1、通路 1，折扣後只付通路 1
  ok(s, { type: 'buy', id: c });
  assert.deepEqual(p.achs, ['chip'], '兩張都符合，只拿表上較前的一張');
  ok(s, { type: 'take3', inds: ['fin', 'mat', 'cons'] });
  assert.deepEqual(p.achs, ['chip', 'techchain'], '下一回合再拿另一張');
  assert.equal(R.score(s, C, p), 6);
});

test('教學局晶片信仰者門檻 2 家', () => {
  const s = R.newGame(C, { seed: 13, tutorial: true, achs: ['chip'] }), p = s.players[0];
  p.owned.push(id('華邦店'), id('連電'));
  assert.ok(R.achMet(s, C, 'chip', p));
  assert.ok(!R.achMet(R.newGame(C, { seed: 13, achs: ['chip'] }), C, 'chip', p));
});

test('單人：到 15 分當回合結算，回合數決定星等', () => {
  assert.deepEqual([20, 21, 25, 26, 30, 31].map((r) => R.stars(C, r)), [3, 2, 2, 1, 1, 0]);
  const s = R.newGame(C, { seed: 14 }), p = s.players[0];
  p.owned.push(id('宏海'), id('台素化'), id('藥花藥'));  // 5+5+5
  s.round = 21;
  const r = ok(s, { type: 'take3', inds: ['fin', 'mat', 'cons'] });
  assert.ok(r.over); assert.deepEqual(s.result, { rounds: 21, stars: 2 });
  no(s, { type: 'take3', inds: ['fin', 'mat', 'cons'] }, /結束/);
});

test('對戰：共用供應區；有人到 15 分把這一輪走完；同分比公司數少者勝', () => {
  const s = R.newGame(C, { seed: 15, players: 2 });
  ok(s, { type: 'take2', ind: 'semi' });
  assert.equal(s.turn, 1); assert.equal(s.round, 1);
  no(s, { type: 'take2', ind: 'semi' }, /4 個以上/);
  ok(s, { type: 'take3', inds: ['fin', 'mat', 'cons'] });
  assert.equal(s.turn, 0); assert.equal(s.round, 2);
  const [a, b] = s.players;
  a.owned.push(id('宏海'), id('台素化'), id('藥花藥'));
  b.owned.push(id('宏海'), id('台素化'), id('通一'), id('中剛'), id('華邦店'));  // 5+5+4+0+0 = 14
  const r = ok(s, { type: 'take3', inds: ['fin', 'mat', 'bio'] });
  assert.ok(!r.over); assert.ok(s.lastRound);
  b.owned.push(id('泉家'));  // 15 分，但公司數 6 > 3
  ok(s, { type: 'take3', inds: ['elec', 'mat', 'bio'] });
  assert.ok(s.over); assert.equal(s.winner, 0);
});

test('先後手：second 先手時由他開始，輪完他才算一輪', () => {
  const s = R.newGame(C, { seed: 16, players: 2, first: 1 });
  assert.equal(s.turn, 1);
  ok(s, { type: 'take3', inds: ['fin', 'mat', 'bio'] });
  assert.equal(s.round, 1);
  ok(s, { type: 'take3', inds: ['fin', 'mat', 'bio'] });
  assert.equal(s.round, 2); assert.equal(s.turn, 1);
});

test('超時自動拿：供應區剩最多的 3 個產業', () => {
  const s = R.newGame(C, { seed: 17 });
  s.supply.semi = 2; s.supply.fin = 3;
  assert.deepEqual(R.autoAction(s, C).inds, ['elec', 'mat', 'cons']);
});

test('挑題：同局問過的不再出、答錯過的優先、都問過再輪', () => {
  const s = R.newGame(C, { seed: 18 }), c = id('連電');
  const ids = QS.filter((q) => q.card === c).map((q) => q.id);
  assert.equal(ids.length, 2);
  for (let i = 0; i < 20; i++) assert.equal(R.pickQuestion(s, QS, c, [ids[0]]).id, ids[1]);
  for (let i = 0; i < 20; i++) assert.equal(R.pickQuestion(s, QS, c, [], [ids[1]]).id, ids[1]);
  assert.ok(ids.includes(R.pickQuestion(s, QS, c, ids).id));
  assert.equal(R.pickQuestion(s, QS, id('華邦店')), null);
});

test('狀態可以 JSON 存檔，讀回來接著玩結果一樣', () => {
  const s = R.newGame(C, { seed: 19 });
  ok(s, { type: 'take3', inds: ['semi', 'fin', 'bio'] });
  const t = JSON.parse(JSON.stringify(s));
  assert.equal(R.pickQuestion(s, QS, id('連電')).id, R.pickQuestion(t, QS, id('連電')).id);
  ok(s, { type: 'take2', ind: 'mat' }); ok(t, { type: 'take2', ind: 'mat' });
  assert.deepEqual(s, t);
});

test('新手分局：off 關掉觀察清單與 AI 浪潮；成就照常；牌序和完整規則同 seed 一樣', () => {
  const s = R.newGame(C, { seed: 5, off: ['watch', 'wave'] }), full = R.newGame(C, { seed: 5 });
  assert.deepEqual(s.market, full.market);
  assert.equal(s.achs.length, 3);
  assert.equal(R.has(s, 'watch'), false);
  no(s, { type: 'watch', id: s.market[1][0] }, /還沒開放/);
  s.round = C.cfg.wave.round - 1;
  ok(s, { type: 'take3', inds: ['semi', 'elec', 'fin'] });
  assert.equal(s.round, C.cfg.wave.round);
  assert.equal(s.wave, false);
  const t = R.newGame(C, { seed: 5, off: ['achs'] });
  assert.deepEqual(t.achs, []);
});

test('新手教學劇本：照固定牌序 7 回合走完，第 5 回合晶圓免付，第 7 回合達成晶片信仰者 4 分', () => {
  const T = load('tutorial.json');
  const s = R.newGame(C, { seed: 1, tutorial: true, decks: T.decks, achs: T.achs, off: T.off });
  let last;
  for (const [i, a] of T.script.entries()) {
    assert.equal(s.round, i + 1);
    if (a.type === 'buy') assert.ok(R.canBuy(s, C, a.id), `第 ${i + 1} 回合買不起 ${a.id}`);
    if (a.id === 'elec11') assert.equal(R.price(s, C, a.id).pay.semi || 0, 0, '華說的晶圓應該被折扣抵掉');
    last = ok(s, a);
    assert.ok(!s.pending, `第 ${i + 1} 回合手上超過上限`);
  }
  assert.equal(last.ach, 'chip');
  assert.equal(R.score(s, C, R.me(s)), 4);
  assert.equal(s.market[1][0], 'semi13', '買走華邦店後同一格補上瑞育');
  assert.ok(QS.find((q) => q.id === T.question && q.card === 'semi22' && q.diff === 1));
});

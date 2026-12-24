// 規則單元測試。用法（repo 根目錄）：node --test games/raven/scripts/rules.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as R from "../web/raven-rules.js";
import { C, cfg, play } from "./play.mjs";
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const T = read("../web/raven/tables.json"), big = new URL("out/fixture.json", import.meta.url);
const quiet = (n, over = {}) => Array.from({ length: n }, (_, i) => ({ ret: 0, hits: [], events: [], ...(over[i + 1] || {}) }));
const crash = { type: "crash", name: "牛瘟", drop: 0.3 }, short = { type: "income_loss", name: "漁獲歉收", route: "峽灣海面", amount: 120000 };

test("和 bs_engine.py 同一批天氣：星等相同 ≥ 99.5%，月數差 ≤ 0.1", () => {
  const F = existsSync(big) ? read("out/fixture.json") : read("fixture.json");
  let n = 0, same = 0;
  for (const lid in F) for (const g of F[lid]) for (const k in g.res) {
    const loki = k.endsWith("＋洛基") ? { frac: 0.5, back: 1 } : null;
    const r = play(+lid, cfg.strategies[k.replace("＋洛基", "")], { seed: g.seed, weather: g.weather, loki, lokiAt: "end" });
    n++; same += r.stars === g.res[k][1];
    assert.ok(Math.abs(r.months - g.res[k][0]) < 0.11, `第 ${lid} 關 ${k} 種子 ${g.seed}：${r.months} 對 ${g.res[k][0]}`);
  }
  assert.ok(same / n >= 0.995, `${same}/${n}`);
});

test("紙上年表 A／B／C：平衡 23.6／21.5／22.9 個月三星，全押二星", () => {
  for (const [k, m] of [["A", 23.6], ["B", 21.5], ["C", 22.9]]) {
    const r = play(2, cfg.strategies["平衡(預備半年)"], { seed: 1, weather: T[k] });
    // 引擎把最後一年的餘錢也買成牛羊再扣 0.5% 賣出費，遊戲最後一年後不布置所以不扣（差約 0.014 個月），捨去到 0.1 時可能多一格
    assert.ok(r.months - m > -0.01 && r.months - m < 0.11, `年表 ${k}：${r.months}`); assert.equal(r.stars, 3);
    assert.equal(play(2, cfg.strategies["全投資加保大"], { seed: 1, weather: T[k] }).stars, 2);
  }
});

test("價格走勢：終點等於年報酬；跌破 −10% 若且唯若年報酬 ≤ −10%", () => {
  for (let i = 0; i < 4000; i++) {
    const ret = -0.35 + (0.7 * i) / 4000, w = { ret, events: i % 7 ? [] : [crash] };
    if (w.events.length && ret > -0.1) continue;
    const p = R.pricePath(C, i, 1 + (i % 10), w);
    assert.equal(p[0], 0); assert.equal(p.at(-1), ret);
    assert.equal(R.lokiTime(C, p) != null, ret <= -0.1, `報酬 ${ret}`);
    if (ret <= -0.1) assert.ok(R.lokiTime(C, p) <= 0.65, "洛基要留得出 6 秒給玩家按");
    assert.ok(Math.min(...p) > -0.5);
  }
});

test("第 1 年沒有錢可分配；意外先用今年的餘錢付，不動糧窖", () => {
  const s = R.newGame(C, { level: 2, seed: 1, weather: quiet(10, { 1: { hits: ["boat", "wedding"] } }) });
  assert.equal(s.pool + s.reserve, 0);
  R.startYear(s, C);
  assert.deepEqual(R.land(s, C).paid.reserve, 0);
  const rec = R.settleYear(s, C);
  assert.equal(rec.paid.flow, 20000); assert.equal(s.pool, 80000);
});

test("付款順序：今年的餘錢 → 糧窖 → 賣牛羊 → 霜巨人", () => {
  const s = R.newGame(C, { level: 2, seed: 1, weather: quiet(10, { 2: { ret: -0.3, hits: ["wedding"], events: [crash, short] } }) });
  R.startYear(s, C); R.settleYear(s, C); R.nextYear(s);
  R.move(s, C, "toReserve", 10000); R.move(s, C, "toHerd", 1e9);
  assert.equal(s.basis, 90000);
  R.startYear(s, C); const rec = R.settleYear(s, C);
  // 收入 40 − 生活費 30.6 − 歉收 12 − 婚宴 1.2 ＝ 缺 3.8 萬；糧窖 1 萬加利息 120 元，其餘賣牛羊
  assert.equal(rec.paid.reserve, 10120); assert.equal(rec.paid.herd, 27880); assert.equal(rec.paid.loan, 0);
  assert.ok(rec.forced.loss); assert.equal(s.lossIn, 2); assert.equal(s.lossBy, "forced"); assert.equal(s.reserve, 0);
});

test("都不夠就借糧：利息 15%，有餘錢先還，超過 60 萬破產", () => {
  const s = R.newGame(C, { level: 3, seed: 1, weather: quiet(10, { 1: { events: [{ type: "accident", name: "誤傷鄰人", route: "山路", amount: 400000, insured_by: "liability" }] } }) });
  R.startYear(s, C); R.settleYear(s, C);
  assert.equal(s.debt, 300000); assert.equal(s.borrowedIn, 1);
  R.nextYear(s); R.startYear(s, C); const rec = R.settleYear(s, C);
  assert.equal(rec.debtInterest, 45000); assert.equal(rec.repaid, 94000); assert.equal(s.debt, 251000);
  const b = R.newGame(C, { level: 3, seed: 1, weather: quiet(10, { 1: { events: [{ type: "accident", name: "x", route: "山路", amount: 800000 }] } }) });
  R.startYear(b, C); R.settleYear(b, C);
  assert.equal(b.phase, "over"); assert.equal(R.result(b, C).stars, 0);
});

test("保險塔：擋下只付自付額；低於自付額照樣漏", () => {
  const ev = (amount) => ({ type: "accident", name: "病倒請草藥師", route: "雪原", amount, insured_by: "medical" });
  const s = R.newGame(C, { level: 3, seed: 1, weather: quiet(10, { 1: { events: [ev(150000), ev(5000)] } }) });
  assert.ok(R.toggleTower(s, C, "medical")); R.startYear(s, C);
  const a = [R.land(s, C), R.land(s, C)].sort((x, y) => y.ev.amount - x.ev.amount);
  assert.deepEqual([a[0].cost, a[0].insured, a[1].cost, a[1].insured], [15000, 135000, 5000, 0]);
  assert.equal(R.toggleTower(s, C, "medical"), false, "年度中不能拆");
  assert.equal(R.toggleTower(R.newGame(C, { level: 2, seed: 1 }), C, "medical"), false, "第 2 關沒有保險塔");
});

test("洛基：一年一次、錢進糧窖、賠錢賣破三星；沒有牛羊不亮", () => {
  const s = R.newGame(C, { level: 2, seed: 3, weather: quiet(10, { 2: { ret: -0.3, events: [crash] } }) });
  R.startYear(s, C); assert.equal(s.cur.lit, false); R.settleYear(s, C); R.nextYear(s);
  R.move(s, C, "toHerd", 1e9); R.startYear(s, C); assert.ok(s.cur.lit);
  const before = s.reserve, r = R.lokiSell(s, C, 0.5, -0.3);
  assert.equal(r.got, Math.round(50000 * 0.7 * 0.995)); assert.equal(s.reserve - before, r.got); assert.ok(r.loss); assert.equal(s.lossBy, "loki");
  assert.equal(R.lokiSell(s, C, 0.5, -0.3), null);
});

test("退回不收費；布置時賣牛羊扣 0.5%；搬錢不會變多", () => {
  const s = R.newGame(C, { level: 2, seed: 1, weather: quiet(10) });
  R.startYear(s, C); R.settleYear(s, C); R.nextYear(s);
  R.move(s, C, "toHerd", 50000); assert.equal(R.move(s, C, "undoHerd", 999999), 50000); assert.equal(s.pool, 100000); assert.equal(s.units, 0);
  R.move(s, C, "toHerd", 50000); R.startYear(s, C); R.settleYear(s, C); R.nextYear(s);
  assert.equal(R.move(s, C, "undoHerd", 10000), 0, "去年放的不能退回");
  const p = s.pool, got = R.move(s, C, "sellHerd", 10000); assert.equal(got, 10000); assert.equal(s.pool, p + 10000);
  assert.ok(Math.abs(R.herdValue(s) - (50000 - 10000 / 0.995)) <= 1);
  for (const v of [s.pool, s.reserve, s.units]) assert.ok(v >= 0);
});

test("狀態可以 JSON 存檔，讀回來結果一樣", () => {
  const a = R.newGame(C, { level: 5, seed: 9 }); R.startYear(a, C); R.land(a, C);
  const b = JSON.parse(JSON.stringify(a)); R.settleYear(a, C); R.settleYear(b, C); assert.deepEqual(a, b);
});

test("犒賞自己：先用可分配再用糧窖，再買減半，雕花船首只能買一次", () => {
  const s = R.newGame(C, { level: 1, seed: 1, weather: quiet(5) }); assert.equal(R.buyTreat(s, C, "skald"), false);
  R.startYear(s, C); R.settleYear(s, C); R.nextYear(s);
  assert.ok(R.buyTreat(s, C, "skald") && R.buyTreat(s, C, "skald")); assert.equal(s.happy, 4.5);
  assert.ok(R.buyTreat(s, C, "prow")); s.pool = 1e6; assert.equal(R.buyTreat(s, C, "prow"), false);
});

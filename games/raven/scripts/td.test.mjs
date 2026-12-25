// 塔防版規則單元測試。用法（repo 根目錄）：node --test games/raven/scripts/td.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/raven-td-rules.js";
import { play, order, PLANS } from "./td-sim.mjs";
const C = R.CFG, V = R.LEVELS, at = (level, year = 1, money = 99) => Object.assign(R.newGame(level, 1), { year, money });
const run = (s) => { const ev = []; R.start(s); while (s.phase === "run") ev.push(...R.step(s, 0.05)); return ev; };
/** 只放一件意外，走指定的路。 */
const foe = (s, k, big, hp = 5) => { const road = V[s.level].roads.findIndex((r) => r.k === k); s.foes = [{ road, big, at: 0, y: -1, hp, max: hp, state: "wait" }]; return s; };
const HOME = 0, HERD = 1, PACT = 2, WOLF = 3, WINTER = 4, good = (l) => order(PLANS[l].好[0]);

test("每關的資料完整：年數和波次一樣長、每塊空地顧得到路、離路夠遠、彼此不重疊", () => V.forEach((l, k) => {
  assert.equal(l.waves.length, l.years); assert.ok(l.bigOn.every((b) => l.roads.some((r) => r.k === b)));
  l.slots.forEach(([x, y], i) => { let seen = 0, gap = 99; l.roads.forEach((_, r) => { for (let q = 0; q <= 100; q++) { if (R.covers(k, i, r, q)) seen++; if (Math.abs(q - y) <= 10) gap = Math.min(gap, Math.abs(R.roadX(k, r, q) - x)); } });
    assert.ok(seen > 10, `${l.id} ${i} 顧不到路`); assert.ok(gap >= 13, `${l.id} ${i} 離路 ${gap}`); l.slots.forEach(([a, b], j) => assert.ok(i === j || Math.abs(a - x) >= 16 || Math.abs(b - y) >= 21, `${l.id} ${i} ${j} 重疊`)); });
}));
test("什麼都不蓋，五關都輸", () => V.forEach((_, k) => { for (let i = 0; i < 100; i++) assert.equal(R.stars(play(k, i, () => {})), 0); }));
test("錢不夠、還沒開放、這關沒有、已經有東西的地都蓋不了", () => {
  assert.equal(R.build(at(HOME, 1, C.granary.cost - 1), 0, "granary"), false); assert.equal(R.build(at(HOME, 4), 0, "ranch"), false);
  assert.equal(R.build(at(HERD, 1), 0, "ranch"), false); assert.equal(R.build(at(HERD, 2), 0, "ranch"), true);
  const s = at(PACT, 3); R.build(s, 0, "granary"); const m = s.money; assert.equal(R.build(s, 0, "ranch"), false); assert.equal(s.money, m);
});
test("糧倉只修得到範圍內的路，修多少就少多少存糧", () => {
  const near = foe(at(PACT), "sea", false), far = foe(at(PACT), "hill", false); for (const s of [near, far]) R.build(s, 0, "granary");
  assert.equal(run(near).filter((e) => e.k === "fixed").length, 1); assert.ok(Math.abs(near.slots[0].stock - (C.granary.stock - 5)) < 1e-6); assert.equal(near.house, C.house);
  assert.ok(run(far).some((e) => e.k === "leak")); assert.equal(far.house, C.house - C.small.dmg); assert.equal(far.slots[0].stock, C.granary.stock);
});
test("保險只接自己那條路、那一種意外，一年一次；隔年付得起保費才恢復", () => {
  const s = foe(at(PACT, 3), "snow", true, 999); s.foes.push({ ...s.foes[0], at: 1 }); R.build(s, 2, "pact");
  const ev = run(s); assert.equal(ev.filter((e) => e.k === "covered").length, 1); assert.equal(ev.filter((e) => e.k === "leak").length, 1);
  const m = s.money, a = R.nextYear(s); assert.equal(a.fee, C.pact.fee); assert.equal(s.money, m + V[PACT].salary - C.pact.fee); assert.equal(s.slots[2].left, 1);
  s.phase = "done"; s.money = -99; R.nextYear(s); assert.equal(s.slots[2].left, 0);
  for (const [type, k, big, slot, ok] of [["pact", "snow", false, 2, 0], ["pact", "hill", true, 2, 0], ["comp", "hill", true, 2, 1], ["charm", "wood", false, 1, 1], ["charm", "wood", true, 1, 0], ["charm", "snow", false, 1, 0]]) {
    const t = foe(at(PACT, 3), k, big); R.build(t, slot, type); assert.equal(run(t).filter((e) => e.k === "covered").length, ok, `${type} ${k} ${big}`); }
});
test("牛瘟那年牧場沒收入、拆掉只拿一半；隔年拿平常的 1～3 倍", () => {
  const p = V[HERD].plague, s = foe(at(HERD, p - 1), "sea", false); R.build(s, 6, "ranch"); assert.equal(R.refund(s, 6), C.ranch.cost); run(s);
  assert.equal(R.nextYear(s).ranch, 0); assert.ok(R.plagued(s) && R.lokiYear(s)); assert.equal(R.refund(s, 6), Math.floor(C.ranch.cost / 2));
  foe(s, "sea", false); run(s); const a = R.nextYear(s); assert.equal(a.ranch, C.ranch.pay * s.rebound); assert.ok(a.back);
  const seen = new Set(); for (let k = 0; k < 100; k++) seen.add(play(HERD, k * 7919, good(HERD)).rebound); assert.deepEqual([...seen].sort(), C.rebound);
});
test("聽洛基：牧場全拆，隔年沒有收入", () => {
  const s = at(HERD, 4); R.build(s, 6, "ranch"); R.build(s, 5, "ranch"); s.year = 5; s.money = 0;
  assert.equal(R.lokiSell(s), 2 * Math.floor(C.ranch.cost / 2)); assert.equal(s.sold, 2); assert.equal(R.ranches(s).length, 0);
  foe(s, "sea", false); run(s); assert.equal(R.nextYear(s).ranch, 0);
});
test("擴建：開放後才能、只能一次、存糧上限變多", () => {
  const y = V[HERD].from.up, s = at(HERD, y - 1); R.build(s, 0, "granary"); assert.equal(R.upgrade(s, 0), false); s.year = y; assert.equal(R.upgrade(s, 0), true); assert.equal(s.slots[0].stock, C.granary.stock * 2); assert.equal(R.upgrade(s, 0), false);
});
test("追日的狼：價錢、薪水、牧場收入每年一起漲，糧倉存量不變；其他關不漲", () => {
  const a = at(WOLF, 1), b = at(WOLF, 7), k = V[WOLF].price ** 6; assert.equal(R.cost(b, "granary"), Math.round(C.granary.cost * k)); assert.equal(R.pay(b), Math.round(C.ranch.pay * k));
  R.build(a, 0, "granary"); R.build(b, 0, "granary"); assert.equal(a.slots[0].stock, b.slots[0].stock); assert.equal(R.cost(at(HERD, 6), "granary"), C.granary.cost);
});
test("大寒冬：第 4～6 年開始、連三年；牧場停、薪水少、糧倉只補回一部分，過後恢復", () => {
  const w = V[WINTER].winter, seen = new Set(); for (let i = 0; i < 100; i++) seen.add(R.newGame(WINTER, i * 7919).cold); assert.deepEqual([...seen].sort(), w.from);
  const s = at(WINTER, 3); s.cold = 4; R.build(s, 0, "granary"); R.build(s, 7, "ranch"); const next = () => { foe(s, "sea", false, 1); run(s); s.slots[0].stock = 0; return R.nextYear(s); };
  for (let n = 1; n <= 3; n++) { const a = next(); assert.equal(R.winter(s), n); assert.equal(R.lokiYear(s), n === 1); assert.equal(a.ranch, 0); assert.equal(a.salary, Math.round(V[WINTER].salary * w.pay)); assert.ok(Math.abs(s.slots[0].stock - C.granary.stock * w.fill) < 1e-6); }
  const a = next(); assert.equal(R.winter(s), 0); assert.ok(a.back && a.ranch >= C.ranch.pay); assert.equal(s.slots[0].stock, C.granary.stock);
});
test("預告就是今年會來的；同一個種子結果一樣；存檔往返不影響", () => V.forEach((l, k) => {
  const plan = good(k), a = play(k, 42, plan), b = play(k, 42, (s) => { Object.assign(s, JSON.parse(JSON.stringify(s))); plan(s); });
  assert.deepEqual(a, b); const s = R.newGame(k, 7); assert.equal(s.foes.length, l.waves[0][0] + l.waves[0][1]); assert.ok(s.foes.every((f) => f.state === "wait"));
}));

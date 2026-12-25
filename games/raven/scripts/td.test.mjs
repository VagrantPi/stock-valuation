// 塔防版規則單元測試。用法（repo 根目錄）：node --test games/raven/scripts/td.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/raven-td-rules.js";
import { play, PLANS } from "./td-sim.mjs";
const C = R.CFG, at = (year, money = 99) => Object.assign(R.newGame(1), { year, money });
const run = (s) => { const ev = []; R.start(s); while (s.phase === "run") ev.push(...R.step(s, 0.05)); return ev; };
/** 只放一件意外，走指定的路。 */
const foe = (s, road, big, hp = 5) => { s.foes = [{ road, big, at: 0, y: -1, hp, max: hp, state: "wait" }]; return s; };

test("什麼都不蓋一定輸", () => { for (let i = 0; i < 200; i++) assert.equal(R.stars(play(i, () => {})), 0); });
test("錢不夠、還沒開放、已經有東西的地都蓋不了", () => {
  assert.equal(R.build(at(1, C.granary.cost - 1), 0, "granary"), false);
  for (const t of ["ranch", "insure"]) { assert.equal(R.build(at(C[t].from - 1), 0, t), false); assert.equal(R.build(at(C[t].from), 0, t), true); }
  const s = at(3); R.build(s, 0, "granary"); const m = s.money; assert.equal(R.build(s, 0, "ranch"), false); assert.equal(s.money, m);
});
test("糧倉只修得到範圍內的路，修多少就少多少存糧", () => {
  const near = foe(at(1), 0, false), far = foe(at(1), 3, false); for (const s of [near, far]) R.build(s, 0, "granary");
  assert.equal(run(near).filter((e) => e.k === "fixed").length, 1); assert.ok(Math.abs(near.slots[0].stock - (C.granary.stock - 5)) < 1e-6); assert.equal(near.house, C.house);
  assert.ok(run(far).some((e) => e.k === "leak")); assert.equal(far.house, C.house - C.small.dmg); assert.equal(far.slots[0].stock, C.granary.stock);
});
test("每塊空地都顧得到至少一條路", () => { for (let i = 0; i < R.SLOTS.length; i++) assert.ok([0, 1, 2, 3].some((r) => { for (let y = 0; y < 100; y++) if (R.covers(i, r, y, C.granary.range)) return true; }), `空地 ${i}`); });
test("保險塔一年只接一次大意外，不管小意外；隔年付得起保費才恢復", () => {
  const s = foe(at(3), 0, true, 999); s.foes.push({ ...s.foes[0], at: 1 }); R.build(s, 0, "insure");
  const ev = run(s); assert.equal(ev.filter((e) => e.k === "covered").length, 1); assert.equal(ev.filter((e) => e.k === "leak").length, 1);
  const m = s.money, a = R.nextYear(s); assert.equal(a.fee, C.insure.fee); assert.equal(s.money, m + C.salary - C.insure.fee); assert.ok(s.slots[0].ready);
  const t = foe(at(3), 0, false); R.build(t, 0, "insure"); assert.ok(run(t).some((e) => e.k === "leak")); assert.ok(t.slots[0].ready);
});
test("牛瘟那年牧場沒收入、拆掉只拿一半；隔年拿平常的 1～3 倍", () => {
  const s = foe(at(C.plague - 1), 0, false); R.build(s, 7, "ranch"); assert.equal(R.refund(s, 7), C.ranch.cost); run(s);
  assert.equal(R.nextYear(s).ranch, 0); assert.ok(R.plagued(s)); assert.equal(R.refund(s, 7), Math.floor(C.ranch.cost / 2));
  foe(s, 0, false); run(s); const a = R.nextYear(s); assert.equal(a.ranch, C.ranch.pay * s.rebound); assert.ok(a.back);
  const seen = new Set(); for (let k = 0; k < 200; k++) seen.add(play(k * 7919, PLANS["搭配、位置好"]).rebound); assert.deepEqual([...seen].sort(), C.rebound);
});
test("聽洛基：牧場全拆，隔年沒有收入", () => {
  const s = at(C.plague); s.year = 4; R.build(s, 6, "ranch"); R.build(s, 7, "ranch"); s.year = 5; s.money = 0;
  assert.equal(R.lokiSell(s), 2 * Math.floor(C.ranch.cost / 2)); assert.equal(s.sold, 2); assert.equal(R.ranches(s).length, 0);
  foe(s, 0, false); run(s); assert.equal(R.nextYear(s).ranch, 0);
});
test("擴建：第 4 年開放、只能一次、存糧上限變多", () => {
  const s = at(3); R.build(s, 0, "granary"); assert.equal(R.upgrade(s, 0), false); s.year = 4; assert.equal(R.upgrade(s, 0), true); assert.equal(s.slots[0].stock, C.granary.stock * 2); assert.equal(R.upgrade(s, 0), false);
});
test("預告就是今年會來的；同一個種子結果一樣；存檔往返不影響", () => {
  const plan = PLANS["搭配、位置好"], a = play(42, plan), b = play(42, (s) => { Object.assign(s, JSON.parse(JSON.stringify(s))); plan(s); });
  assert.deepEqual(a, b); const s = R.newGame(7); assert.equal(s.foes.length, C.waves[0][0] + C.waves[0][1]); assert.ok(s.foes.every((f) => f.state === "wait"));
});

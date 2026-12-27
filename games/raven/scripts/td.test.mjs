// 塔防版規則單元測試。用法（repo 根目錄）：node --test games/raven/scripts/td.test.mjs
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../web/raven-td-rules.js";
import { smart, play, setHard } from "./td-players.mjs";
const C = R.CFG, V = R.LEVELS, L = Object.fromEntries(V.map((l, i) => [l.id, i])), at = (level, year = 1, money = 99) => Object.assign(R.newGame(level, 1, true), { year, money });
const run = (s) => { const ev = []; R.start(s); while (s.phase === "run") ev.push(...R.step(s, 0.05)); return ev; }, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} 應該是 ${b}`);
/** 第 l 關、顧得到路 k 的第一塊空地。 */
const land = (l, k, type) => { const r = V[l].roads.findIndex((x) => x.k === k); return V[l].slots.findIndex((_, i) => { let n = 0; for (let y = 5; y < 90; y++) n += R.sees(l, i, r, y, type); return n > 15; }); };
/** 只放一件意外，走指定的路。 */
const foe = (s, k, big, hp = 5) => { const road = V[s.level].roads.findIndex((r) => r.k === k); s.foes = [{ road, big, at: 0, y: -1, hp, max: hp, state: "wait" }]; return s; };
/** 直接放一座（不管錢和開放年份）。 */
const put = (s, i, type, tier = 0, fork = "") => { const b = s.slots[i] = { type, tier, fork, stock: 0, left: 0, paid: C[type].cost }; b.stock = R.full(b); b.left = R.stat(b, "times"); return b; };
const next = (s) => { foe(s, V[s.level].roads[0].k, false, 0.1); s.house = 10; run(s); return R.nextYear(s); };
setHard(true);

test("每關的資料完整：年數和波次一樣長、每塊空地顧得到路、離路夠遠、彼此不重疊", () => V.forEach((l, k) => {
  assert.equal(l.waves.length, l.years); assert.ok(l.bigOn.every((b) => l.roads.some((r) => r.k === b)));
  l.slots.forEach(([x, y], i) => { let seen = 0, gap = 99; l.roads.forEach((_, r) => { for (let q = 0; q <= 100; q++) { if (R.covers(k, i, r, q)) seen++; if (Math.abs(q - y) <= 10) gap = Math.min(gap, Math.abs(R.roadX(k, r, q) - x)); } });
    assert.ok(seen > 10, `${l.id} ${i} 顧不到路`); assert.ok(gap >= 13, `${l.id} ${i} 離路 ${gap}`); l.slots.forEach(([a, b], j) => assert.ok(i === j || Math.abs(a - x) >= 16 || Math.abs(b - y) >= 21, `${l.id} ${i} ${j} 重疊`)); });
}));
test("什麼都不蓋，每關都輸", () => V.forEach((_, k) => { for (let i = 0; i < 100; i++) assert.equal(R.stars(play(k, i, () => {})), 0); }));
test("錢不夠、還沒開放、這關沒有、已經有東西的地都蓋不了", () => {
  assert.equal(R.build(at(L.home, 1, C.granary.cost - 1), 0, "granary"), false); assert.equal(R.build(at(L.home, 4), 0, "ranch"), false);
  assert.equal(R.build(at(L.herd, 1), 0, "ranch"), false); assert.equal(R.build(at(L.herd, 2), 0, "ranch"), true);
  const s = at(L.pact, 3); R.build(s, 0, "granary"); const m = s.money; assert.equal(R.build(s, 0, "ranch"), false); assert.equal(s.money, m);
});
test("九種建築都有名目：三類都有，除了護身符都能二選一", () => { assert.equal(R.TYPES.length, 9); assert.deepEqual([...new Set(R.TYPES.map((t) => C[t].kind))], R.KINDS); assert.deepEqual(R.TYPES.filter((t) => Object.keys(C[t].forks || {}).length !== 2), ["charm"]); });
test("糧倉只修得到範圍內的路，修多少就少多少存糧；快手倉比較省", () => {
  const i = land(L.pact, "wood"); for (const [k, tier, fork, left] of [["wood", 0, "", 5], ["wood", 1, "swift", 5 * C.granary.forks.swift.mul.use], ["hill", 0, "", 0]]) {
    const s = foe(at(L.pact), k, false), b = put(s, i, "granary", tier, fork), f = R.full(b), ev = run(s); near(f - b.stock, left); assert.equal(ev.some((e) => e.k === "fixed"), left > 0); assert.equal(s.house, C.house - (left ? 0 : C.small.dmg)); }
});
test("保險只接自己那條路、那一種意外，一年一次；隔年付得起保費才恢復", () => {
  const i = land(L.pact, "snow", "pact"), s = foe(at(L.pact, 3), "snow", true, 999); s.foes.push({ ...s.foes[0], at: 1 }); put(s, i, "pact");
  const ev = run(s); assert.equal(ev.filter((e) => e.k === "covered").length, 1); assert.equal(ev.filter((e) => e.k === "leak").length, 1);
  assert.equal(R.nextYear(s).fee, C.pact.fee); assert.equal(s.slots[i].left, 1); s.phase = "done"; s.money = -99; R.nextYear(s); assert.equal(s.slots[i].left, 0);
  for (const [type, k, big, ok] of [["pact", "snow", false, 0], ["comp", "hill", true, 1], ["comp", "hill", false, 0], ["charm", "wood", false, 1], ["charm", "wood", true, 0]]) { const t = foe(at(L.pact, 3), k, big); put(t, land(L.pact, k, type), type); assert.equal(run(t).filter((e) => e.k === "covered").length, ok, `${type} ${k} ${big}`); }
});
test("保險二選一：加保一年接兩次；自付額保費便宜，剩下的一小部分自己修，不會再接同一件", () => {
  const i = land(L.deal, "snow", "pact"), a = foe(at(L.deal, 3), "snow", true, 999); a.foes.push({ ...a.foes[0], at: 1 }); put(a, i, "pact", 0, "more"); assert.equal(run(a).filter((e) => e.k === "covered").length, 2);
  const b = foe(at(L.deal, 3), "snow", true, 40); put(b, i, "pact", 0, "less"); const ev = run(b); assert.equal(ev.filter((e) => e.k === "covered").length, 1); near(b.foes[0].hp, 40 * C.pact.forks.less.set.ded); assert.equal(b.foes[0].state, "leak");
  assert.ok(R.fee(b, b.slots[i]) < R.fee(a, a.slots[i]) / 2); const s = at(L.deal, 1); put(s, i, "pact"); assert.deepEqual(R.ups(s, i), []); s.year = V[L.deal].from.deal; assert.deepEqual(R.ups(s, i), ["more", "less"]);
});
test("工具棚：意外變小、變慢；保養費付不出來就停", () => {
  const i = land(L.roof, "wood"), time = (type) => { const s = foe(at(L.roof), "wood", true, 40); if (type) put(s, i, type); run(s); return [s.t, s.foes[0].hp]; }, [t0] = time(), [t1, hp] = time("shed"); assert.ok(t1 > t0 + 1); near(hp, 40 * (1 - C.shed.cut));
  const s = at(L.roof); put(s, i, "shed"); s.money = 0; next(s); assert.ok(s.slots[i].left > 0); s.money = -99; next(s); assert.equal(s.slots[i].left, 0);
});
test("冰窖：每年自己長回一部分，補不了也搬不動", () => {
  const s = at(L.wolf), b = put(s, 0, "ice"); b.stock = 0; assert.equal(R.fillCost(s, 0), 0); assert.equal(R.canMove(s, 0), false); next(s); near(b.stock, R.full(b) * C.ice.grow); next(s); next(s); near(b.stock, R.full(b));
});
test("牛瘟那年牧場沒收入、拆掉只拿一半，混養還有一半；隔年抽倍數", () => {
  const s = at(L.herd, V[L.herd].bad.from[0] - 1); put(s, 0, "ranch"); assert.equal(R.refund(s, 0), C.ranch.cost); assert.equal(next(s).got.ranch, 0); assert.ok(R.plagued(s) && R.lokiYear(s)); assert.equal(R.refund(s, 0), Math.floor(C.ranch.cost / 2));
  const a = next(s); assert.equal(a.got.ranch, C.ranch.pay * s.rebound); assert.ok(a.back && C.rebound.includes(s.rebound));
  const m = at(L.herd, V[L.herd].bad.from[0] - 1), b = put(m, 0, "ranch", 1, "mix"); assert.equal(next(m).got.ranch, Math.round(R.stat(b, "pay") * 0.5));
});
test("三種投資：麥田壞年頭照樣有收成；商船每年抽倍數，船隊不會抽到 0", () => {
  const s = at(L.basket, 1); s.cold = 2; put(s, 0, "field"); assert.equal(next(s).got.field, Math.round(C.field.pay * C.field.bad));
  for (const [fork, rolls] of [["", C.ship.rolls], ["fleet", C.ship.forks.fleet.set.rolls]]) { const seen = new Set(); for (let k = 0; k < 60; k++) { const x = Object.assign(R.newGame(L.basket, k * 7919, true), { cold: 9 }), b = put(x, 0, "ship", fork ? 1 : 0, fork); next(x); seen.add(b.roll); } assert.deepEqual([...seen].sort(), [...new Set(rolls)].sort()); }
});
test("每種建築不管升到哪一步，每個數字都算得出來，過一年錢不會壞掉", () => { for (const t of R.TYPES) for (const [tier, fork] of [[0, ""], ...(C[t].up ? [[1, ""]] : []), ...Object.keys(C[t].forks || {}).map((f) => [C[t].up ? 1 : 0, f])]) {
  const s = at(L.winter, 2), b = put(s, 0, t, tier, fork); for (const k of ["pay", "rate", "stock", "fee", "use", "bad", "grow"]) assert.ok(Number.isFinite(R.stat(b, k)), `${t} ${tier} ${fork} ${k}`); for (let n = 0; n < 5; n++) { next(s); assert.ok(Number.isFinite(s.money), `${t} ${tier} ${fork}`); } } });
test("市集：商船一年比一年貴、賺得多，崩跌那年沒收入、只剩兩成", () => {
  const f = V[L.fair].bad.boom, s = Object.assign(at(L.fair, 1), { cold: 4 }); put(s, 0, "ship"); assert.equal(R.cost(s, "ship"), C.ship.cost); assert.equal(next(s).got.ship, Math.round(C.ship.pay * f.pay)); next(s); assert.equal(R.cost(s, "ship"), Math.round(C.ship.cost * f.price ** 2)); assert.ok(R.lokiYear(s));
  s.money = 20; const spent = R.lokiBuy(s); assert.ok(spent > 0 && s.money < R.cost(s, "ship")); assert.equal(next(s).got.ship, 0); assert.equal(R.cost(s, "ship"), C.ship.cost); assert.equal(R.refund(s, 0), 0);
});
test("借糧：馬上拿到錢、每年滾三成、有上限；沒還完，過關時拆長屋", () => {
  const s = at(L.debt, 1, 0), n = V[L.debt].loan; assert.equal(n.rate, 0.3); assert.deepEqual(V[L.debt].easy.loan, n); while (R.borrow(s)); assert.equal(s.debt, n.max); assert.equal(s.money, n.max); assert.equal(R.repay(s), n.lot); const d = s.debt; assert.equal(next(s).interest, Math.ceil(d * n.rate)); assert.equal(s.debt, d + Math.ceil(d * n.rate));
  s.year = V[L.debt].years; s.house = 10; foe(s, "sea", false, 0.1); const ev = run(s); assert.equal(ev.find((e) => e.k === "debt").d, R.debtHit(s)); assert.equal(s.house, 10 - 1 - Math.ceil(s.debt / n.per)); assert.equal(R.canBorrow(at(L.home)), false);
});
test("聽洛基：投資全拆，隔年沒有收入", () => {
  const s = at(L.herd, V[L.herd].bad.from[0], 0); put(s, 0, "ranch"); put(s, 1, "ranch"); assert.equal(R.lokiSell(s), 2 * Math.floor(C.ranch.cost / 2)); assert.equal(s.sold, 2); assert.equal(R.of(s, "invest").length, 0); assert.deepEqual(next(s).got, {});
});
test("升級：先擴建再二選一，只能選一種，要開放、要夠錢", () => {
  const f = V[L.herd].from, s = at(L.herd, f.up - 1); put(s, 0, "granary"); assert.equal(R.upgrade(s, 0, "up"), false); s.year = f.up; assert.equal(R.upgrade(s, 0, "vault"), false); assert.equal(R.upgrade(s, 0, "up"), true); assert.equal(s.slots[0].stock, C.granary.stock * C.granary.up.mul.stock);
  s.year = f.fork; assert.deepEqual(R.ups(s, 0), ["vault", "swift"]); s.money = 0; assert.equal(R.upgrade(s, 0, "vault"), false); s.money = 50; assert.equal(R.upgrade(s, 0, "vault"), true); assert.equal(s.slots[0].stock, R.full(s.slots[0])); assert.deepEqual(R.ups(s, 0), []);
});
test("追日的狼：價錢、薪水、投資收入每年一起漲，存糧不變；其他關不漲", () => {
  const b = at(L.wolf, 5), k = V[L.wolf].price ** 4; assert.equal(R.cost(b, "granary"), Math.round(C.granary.cost * k)); put(b, 0, "field"); assert.equal(next(b).got.field, Math.round(C.field.pay * k * V[L.wolf].price)); assert.equal(R.full(put(b, 1, "granary")), C.granary.stock); assert.equal(R.cost(at(L.herd, 6), "granary"), C.granary.cost);
});
test("大寒冬：連三年牧場停、薪水少、補糧變貴，過後恢復", () => {
  const w = V[L.winter].bad, s = at(L.winter, 3); s.cold = 4; put(s, 0, "granary").stock = 0; put(s, 1, "ranch"); const c = R.fillCost(s, 0);
  for (let n = 1; n <= 3; n++) { const a = next(s); assert.equal(R.winter(s), n); assert.equal(R.lokiYear(s), n === 1); assert.equal(a.got.ranch, 0); assert.equal(a.salary, Math.round(V[L.winter].salary * w.pay)); assert.equal(R.fillCost(s, 0), Math.ceil(c * w.fill)); }
  const a = next(s); assert.equal(R.winter(s), 0); assert.ok(a.back && a.got.ranch >= C.ranch.pay);
});
test("同一個種子結果一樣；存檔往返不影響", () => V.forEach((_, k) => {
  const plan = smart(), a = play(k, 42, plan, false), b = play(k, 42, (s) => { Object.assign(s, JSON.parse(JSON.stringify(s))); plan(s); }, false); assert.deepEqual(a, b); assert.ok(R.newGame(k, 7, true).foes.every((f) => f.state === "wait"));
}));
test("小意外都走最忙的路，每局各年的忙閒總量一樣", () => V.forEach((l, k) => { for (let i = 0; i < 30; i++) { const s = R.newGame(k, i * 7919, true);
  if (l.years - 1 === l.vary.size.length) assert.deepEqual([...s.size.slice(1)].sort(), [...l.vary.size].sort()); if (l.vary.share === 1) assert.ok(s.foes.filter((f) => !f.big).every((f) => f.road === s.busy[0])); assert.ok(new Set(s.busy).size > 1); } }));
test("補糧要錢、不會自動補；搬家連糧食一起；都只能在年初", () => {
  const s = at(L.herd), l = V[L.herd], b = put(s, 1, "granary"); b.stock = 20; next(s); assert.ok(b.stock <= 20); b.stock = 20; s.money = 50; const c = R.fillCost(s, 1); assert.equal(c, Math.ceil(((C.granary.stock - 20) / C.granary.stock) * l.fill)); assert.equal(R.move(s, 1, 3), true); assert.equal(s.slots[3].stock, 20); assert.equal(s.slots[1], null);
  assert.equal(R.fill(s, 3), true); assert.equal(s.money, 50 - l.move - c); assert.equal(R.fill(s, 3), false); s.slots[3].stock = 1; R.start(s); assert.equal(R.fill(s, 3), false); assert.equal(R.move(s, 3, 0), false);
});
test("付現修：錢夠、意外在路上才行，比先補糧貴", () => V.forEach((l, k) => {
  const s = foe(at(k), l.roads[0].k, false, 9); assert.equal(R.save(s, 0), false); R.start(s); R.step(s, 0.05); const c = R.saveCost(s, 0), m = s.money; assert.equal(c, Math.ceil(9 / l.save)); assert.ok(l.save * 2 < C.granary.stock / l.fill, l.id);
  s.money = c - 1; assert.equal(R.save(s, 0), false); s.money = m; assert.equal(R.save(s, 0), true); assert.equal(s.money, m - c); assert.equal(s.foes[0].state, "fixed");
}));
test("每塊空地只顧一條路，每條路至少兩塊地", () => V.forEach((l, k) => { const own = l.slots.map((_, i) => { const c = l.roads.map((_, r) => { let n = 0; for (let y = 0; y <= 100; y++) n += R.covers(k, i, r, y); return n; }); assert.ok(c.filter((n) => n > 8).length === 1, `${l.id} ${i} 顧得到兩條路：${c}`); return c.indexOf(Math.max(...c)); });
  l.roads.forEach((_, r) => assert.ok(own.filter((x) => x === r).length >= 2, `${l.id} 第 ${r} 條路空地太少`)); }));
test("每關都有普通和困難；普通搬家不用錢", () => { assert.ok(V.every((l) => l.easy)); const s = at(L.home); s.hard = false; put(s, 0, "granary"); s.money = 0; assert.equal(R.move(s, 0, 3), true); assert.equal(s.money, 0); });

// ── 第二章的新規則 ──
test("停工：薪水是 0、牧場也停，生活費照付，付不出就拆長屋；洛基不來", () => {
  const { bad } = V[L.idle], go = (money) => { const s = at(L.idle, bad.from[0] - 1); s.cold = bad.from[0]; put(s, 0, "ranch"); const a = next(s); Object.assign(s, { money, house: C.house }); return [s, a]; };
  const [s, a] = go(bad.live + 3); assert.equal(a.salary, 0); assert.equal(a.got.ranch, 0); assert.equal(R.lokiYear(s), false); assert.equal(R.goalDue(s), bad.live); assert.equal(R.start(s), 0); assert.equal(s.money, 3); assert.equal(s.house, C.house);
  const [t] = go(bad.live - bad.per * 2); assert.equal(R.start(t), 2); assert.equal(t.money, 0); assert.equal(t.house, C.house - 2); assert.equal(R.start(t), 0);
});
test("新船：只有那一年要付，付不夠每少一份拆一格", () => {
  const { goal } = V[L.boat]; assert.equal(R.goalDue(at(L.boat, goal.year - 1)), 0); assert.equal(R.goalDue(at(L.boat, goal.year + 1)), 0);
  const s = at(L.boat, goal.year, goal.cost - goal.per - 1); assert.equal(R.start(s), 2); assert.equal(s.stats.goal, 2); assert.equal(s.money, 0);
});
test("老羊圈：放越久生越多，拆掉重蓋從頭算", () => {
  const s = at(L.flock, 1), { age } = V[L.flock]; s.cold = 99; put(s, 0, "ranch"); const pay = (k) => Math.round(C.ranch.pay * (1 + age * k)); for (const k of [0, 1, 2]) assert.equal(next(s).got.ranch, pay(k)); assert.ok(pay(2) > pay(0));
  R.sell(s, 0); s.money = 99; R.build(s, 0, "ranch"); assert.equal(next(s).got.ranch, pay(0));
});
test("抽成：牧場生得比麥田多，扣掉抽成反而比較少", () => {
  const s = at(L.cut, 1, 0); put(s, 0, "ranch"); const a = next(s), t = at(L.cut, 1, 0); put(t, 0, "field"); const b = next(t);
  assert.ok(a.got.ranch > b.got.field); assert.equal(b.cut, 0); assert.ok(a.got.ranch - a.cut < b.got.field); assert.equal(s.money, a.salary + a.got.ranch - a.cut);
});
test("宴會：先拿禮金，之後每年都要花；不答應就沒事", () => {
  const { feast, raise, salary } = V[L.feast], s = at(L.feast, feast.year, 20); assert.ok(R.lokiYear(s)); R.lokiYes(s); assert.equal(s.money, 20 + feast.gift); const a = next(s); assert.equal(a.feast, feast.cost); assert.equal(a.salary, salary + raise.add); assert.equal(s.money, 20 + feast.gift + a.salary - feast.cost);
  s.money = 0; s.foes = []; assert.ok(next(s).feast <= feast.cost && s.money >= 0); assert.equal(next(at(L.feast, 2)).feast, 0);
});
test("祕方：第一次真的還兩倍，第二次全沒了", () => {
  const { scam } = V[L.recipe], s = at(L.recipe, scam.year, 20); assert.equal(R.lokiYes(s), scam.ask); assert.equal(s.money, 20 - scam.ask); const a = next(s); assert.equal(a.gain, scam.ask * 2); assert.ok(R.lokiYear(s)); const m = s.money; assert.equal(R.lokiYes(s), m); assert.equal(s.money, 0); assert.equal(s.lost, m); assert.equal(next(s).gain, 0); assert.equal(R.lokiYear(s), false);
});
test("兩張借據：各記各的，利息不同，沒還清一起算；只有一張的關借不到便宜的", () => {
  const { loan, cheap } = V[L.notes], s = at(L.notes, 1, 0); assert.ok(R.borrow(s, "cheap") && R.borrow(s)); assert.equal(s.money, cheap.lot + loan.lot); assert.equal(next(s).interest, Math.ceil(cheap.lot * cheap.rate) + Math.ceil(loan.lot * loan.rate)); assert.equal(R.debtHit(s), Math.ceil((s.debt + s.soft) / loan.per));
  s.money = 99; const d = s.debt; R.repay(s, "cheap"); assert.equal(s.debt, d); while (R.repay(s, "cheap")); while (R.repay(s)); assert.equal(R.debtHit(s), 0); while (R.borrow(s, "cheap")); assert.ok(s.soft <= cheap.max); assert.equal(R.canBorrow(at(L.debt, 1), "cheap"), false);
});
test("同一片海：風暴那兩年薪水變少、商船沒收入，麥田照常", () => {
  const { bad, salary } = V[L.sea], s = at(L.sea, bad.from[0] - 1); s.cold = bad.from[0]; put(s, 0, "ship"); put(s, 1, "field"); for (let k = 0; k < bad.len; k++) { const a = next(s); assert.equal(a.got.ship, 0); assert.equal(a.got.field, C.field.pay); assert.equal(a.salary, Math.round(salary * bad.pay)); } assert.equal(next(s).salary, salary);
});
test("放下斧頭：第 retire 年起沒有薪水", () => { const { retire, salary } = V[L.rest]; assert.equal(next(at(L.rest, retire - 2)).salary, salary); assert.equal(next(at(L.rest, retire - 1)).salary, 0); });
test("傳下去：壞年頭來兩次，洛基兩次都來", () => { for (let k = 0; k < 20; k++) { const s = R.newGame(L.heir, k * 7919, true), l = V[L.heir], y = []; for (s.year = 1; s.year <= l.years; s.year++) if (R.plagued(s)) y.push([s.year, R.lokiYear(s)]); assert.equal(y.filter((x) => x[1]).length, 2); assert.ok(y.length >= 3 && s.cold2 >= s.cold + l.bad.len); } });

/* ── 第三章的規則 ── */
const L3 = (id, year = 1, money = 99) => at(L[id], year, money);
test("薪水忽高忽低：每年照抽到的倍數發；生活費第 2 年起年年要付，付不夠就拆長屋", () => {
  const l = V[L.tide]; for (const k of [0, 2]) { const s = L3("tide"); s.luck[1] = k; const a = next(s); assert.equal(a.salary, l.salary * k); assert.equal(R.goalDue(s), l.live.each); s.money = 0; const h = s.house; assert.equal(R.start(s), Math.ceil(l.live.each / l.live.per)); assert.equal(s.house, h - Math.ceil(l.live.each / l.live.per)); }
  assert.equal(R.goalDue(L3("tide")), 0);
});
test("學手藝：付一次、只能學一次，隔年起薪水變多", () => {
  const l = V[L.craft], s = L3("craft"); assert.equal(R.canLearn(L3("craft", 1, l.learn.cost - 1)), false); assert.equal(R.learn(s), true); assert.equal(s.money, 99 - l.learn.cost); assert.equal(R.learn(s), false); assert.equal(next(s).salary, l.salary + l.learn.add);
});
test("投資的價錢每年不同：第 1 年最貴，壞年頭最便宜，別的建築不受影響", () => {
  for (let i = 0; i < 20; i++) { const s = R.newGame(L.slump, i, true), sw = V[L.slump].swing; assert.equal(R.tag(s), Math.max(...sw)); assert.equal(R.cost(s, "ranch"), Math.round(C.ranch.cost * Math.max(...sw))); assert.equal(R.cost(s, "granary"), C.granary.cost); s.year = s.cold; assert.equal(R.tag(s), Math.min(...sw)); }
});
test("快塌的牧場：每年生一點、付很多，不能升級，拆掉只拿回一點", () => {
  const l = V[L.dud], s = L3("dud"); assert.ok(s.slots[0].dud); assert.deepEqual(R.ups(s, 0), []); const a = next(s); assert.equal(a.got.ranch, l.dud.pay); assert.equal(a.fee, l.dud.fee); const m = s.money; assert.equal(R.sell(s, 0), l.dud.back); assert.equal(s.money, m + l.dud.back); assert.equal(next(s).fee, 0);
});
test("朋友借錢：借了就少幾件小意外，錢不一定還；不借就什麼都沒有", () => {
  const l = V[L.friend].lend, back = new Set(); for (let i = 0; i < 40; i++) { const s = Object.assign(R.newGame(L.friend, i, true), { year: l.year, money: 50 }); assert.ok(R.lendYear(s)); assert.ok(R.lend(s, 0)); assert.equal(s.money, 50 - l.ask[0]); assert.equal(R.lendYear(s), false); back.add(next(s).home); assert.equal(s.friend, l.help); }
  assert.deepEqual([...back].sort((a, b) => a - b), [0, l.ask[0]]); const s = L3("friend", l.year, 1); assert.equal(R.lend(s, 1), false); assert.ok(R.lend(s, -1)); assert.equal(s.money, 1); assert.equal(s.friend, undefined);
});
test("房子：住幾年付幾年房租，買下就不用再付", () => {
  const l = V[L.lease].rent, s = L3("lease"); assert.ok(l.stay.includes(s.stay)); assert.equal(R.goalDue(s), l.each); assert.ok(R.own(s)); assert.equal(s.money, 99 - l.buy); assert.equal(R.goalDue(s), 0); assert.equal(R.own(s), false); const t = L3("lease"); t.year = t.stay + 1; assert.equal(R.goalDue(t), 0);
});

/* ── 第四章的規則 ── */
test("起霧：從說好的那年起只看得到一條路，看得到的那條每年換", () => {
  const f = V[L.fog].fog.from, n = V[L.fog].roads.length, seen = new Set(); for (let i = 0; i < 20; i++) { const s = R.newGame(L.fog, i, true); for (let y = 1; y <= V[L.fog].years; y++) { s.year = y; const open = [...Array(n).keys()].filter((r) => !R.hidden(s, r)); assert.equal(open.length, y < f ? n : 1); if (y >= f) seen.add(open[0]); } }
  assert.equal(seen.size, n); assert.equal(R.hidden(L3("tide", 3), 0), false);
});
test("利息中途變高：說好的那年起，欠的錢照新的利率滾", () => {
  const l = V[L.rates], owe = (y) => { const s = L3("rates", y); s.debt = 10; next(s); return s.debt; }; assert.equal(owe(1), 10 + Math.ceil(10 * l.loan.rate)); assert.equal(owe(l.rise.year - 1), 10 + Math.ceil(10 * l.rise.rate));
});
test("多一口人：說好的那年起年年多付，付不夠就拆長屋", () => {
  const k = V[L.baby].kid; assert.equal(R.goalDue(L3("baby", k.year - 1)), 0); for (const y of [k.year, V[L.baby].years]) { const s = L3("baby", y, 0); assert.equal(R.goalDue(s), k.each); assert.equal(R.start(s), Math.ceil(k.each / k.per)); }
});
test("金杯：分期每年都付、總價比付現貴，付現只付一次；兩種鄰居都會來幫忙", () => {
  for (const hard of [false, true]) { const p = R.rules({ level: L.cup, hard }).plan; assert.ok(p.each * (V[L.cup].years - p.year) > p.price * 1.2, "分期要明顯比較貴"); }
  const p = V[L.cup].plan, a = L3("cup", p.year), b = L3("cup", p.year); assert.ok(R.lokiYear(a)); R.lokiYes(a); assert.equal(a.money, 99); assert.equal(next(a).plan, p.each); assert.equal(next(a).plan, p.each);
  assert.ok(R.cup(b)); assert.equal(b.money, 99 - p.price); assert.equal(next(b).plan, 0); assert.equal(a.friend, b.friend); assert.equal(R.cup(L3("cup", p.year, p.price - 1)), false);
});
test("意外之財：那年多一筆錢；聽洛基的就花光，長屋最多補到滿", () => {
  const g = V[L.gold].gold, s = L3("gold", g.year - 1, 0); assert.equal(next(s).gold, g.sum); assert.ok(R.lokiYear(s)); s.house = 5; const m = s.money; R.lokiYes(s); assert.equal(s.money, m - Math.min(m, g.sum)); assert.equal(s.house, 6); s.money = 50; s.house = C.house; R.lokiYes(s); assert.equal(s.house, C.house); assert.equal(next(s).gold, 0);
});
test("保費每年漲，別的費用不漲", () => {
  const s = L3("climb"), b = { type: "pact", tier: 0, fork: "" }, one = R.fee(s, b); s.year = 5; assert.ok(R.fee(s, b) > one * 1.5); assert.equal(R.fee(s, { type: "shed", tier: 0, fork: "" }), C.shed.fee);
});
test("規則發出的每種事件都有音效（少一個，畫面就會卡住）", () => {
  const read = (f) => readFileSync(new URL(`../web/${f}.js`, import.meta.url), "utf8"), sound = read("raven-td-sound");
  for (const [, k] of read("raven-td-rules").matchAll(/ev\.push\(\{ k: "(\w+)"/g)) if (k !== "over") assert.match(sound, new RegExp(`\\b${k}: \\(\\) =>`), k);
});
test("第五章：朋友和金杯的幫忙可以加在一起；兩筆準備各付各的；新船和停工不會同一年", () => {
  let s = at(L.tabs, 2); R.lokiYes(s); const one = s.friend; s.year = 3; assert.ok(R.lend(s, 0)); assert.equal(s.friend, one + R.rules(s).lend.help);
  for (const hard of [true, false]) { const l = R.rules({ level: L.dock, hard }); assert.ok(!l.bad.from.includes(l.goal.year)); }
  s = at(L.dock, V[L.dock].goal.year); s.cold = 5; assert.equal(R.goalDue(s), V[L.dock].goal.cost); s.year = 5; assert.equal(R.goalDue(s), V[L.dock].bad.live);
});

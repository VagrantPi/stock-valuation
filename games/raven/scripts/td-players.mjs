// 模擬玩家：一般人（casual，憑直覺）、仔細算的人（smart，在腦中試算一整年）、無腦照蓋（dumb，不看預告）、背順序（blind）。td-sim.mjs 用來量「要不要動腦、會不會太難」。
import * as R from "../web/raven-td-rules.js";
const G = "granary", C = R.CFG;
let hard = true; export const setHard = (x) => (hard = x);
let r = 1; export const reseed = (n) => (r = n), rand = () => (r = (r * 48271) % 2147483647) / 2147483647;
/** 跑完這一年。意外快進門時付現修；大的優先，錢要留給還在路上的大意外。cash＝false 就完全不付現。 */
export function run(s, cash = true, dt = 0.05) {
  R.start(s);
  while (s.phase === "run") {
    R.step(s, dt); if (!cash) continue;
    s.foes.forEach((f, i) => { if (f.state !== "walk" || f.y < 88) return; const big = s.foes.reduce((a, g, j) => a + (g.big && g.state === "walk" && j !== i ? R.saveCost(s, j) : 0), 0); if (f.big || s.money - R.saveCost(s, i) >= Math.min(big, 8)) R.save(s, i); });
  }
}
const roads = (s) => R.LEVELS[s.level].roads, kinds = (s, k) => R.TYPES.filter((t) => C[t].kind === k && R.open(s, t)), ids = (s) => s.slots.map((_, i) => i), years = (s) => R.LEVELS[s.level].years;
/** 起霧那年：看不到的路，小意外可能全走其中一條。每種可能都想一遍再平均。 */
function guess(s) {
  const fog = roads(s).flatMap((_, q) => (R.hidden(s, q) ? [q] : [])); if (!fog.length || s.foes.some((f) => !f.big && !fog.includes(f.road))) return think(s);
  const all = fog.map((q) => { const c = structuredClone(s); c.foes.forEach((f) => { if (!f.big) f.road = q; }); return think(c); }); return { d: all.reduce((a, g) => a + g.d, 0) / all.length, at: new Set(all.flatMap((g) => [...g.at])) };
}
/** 照預告在腦中想一遍：只知道每條路幾件、不知道順序，所以打散再跑。回傳會被扣幾格、是哪幾條路。 */
function think(s) {
  const c = structuredClone(s), n = c.foes.length; for (let i = n - 1; i > 0; i--) { const j = (i * 7 + s.year * 3) % (i + 1), a = c.foes[i], b = c.foes[j]; for (const k of ["road", "big", "hp", "max"]) [a[k], b[k]] = [b[k], a[k]]; }
  c.house = 999; c.money = 999; c.debt = c.soft = 0; R.start(c); c.money = 0; run(c, false, 0.12); return { d: 999 - c.house, at: new Set(c.foes.flatMap((f) => (f.state === "leak" ? [f.road] : []))) };
}
/** 一步：[做什麼, 哪塊地, 搬去哪]。做什麼＝fill、move、borrow、repay、升級的代號，或要蓋的建築。 */
export const act = (s, [k, i, j]) => (k === "fill" ? R.fill(s, i) : k === "move" ? R.move(s, i, j) : k === "borrow" ? R.borrow(s, i) : k === "repay" ? R.repay(s, i) > 0 : k === "sell" ? R.sell(s, i) >= 0 : k === "learn" ? R.learn(s) : k === "own" ? R.own(s) : k === "lend" ? R.lend(s, i) : k === "cup" ? R.cup(s) : k === "loki" ? R.lokiYes(s) >= 0 : C[k] ? R.build(s, i, k) : R.upgrade(s, i, k));
/** 投資一年平均生多少（壞年頭先當沒有；扣掉抽成，放久會長大的算到中途）。 */
const yields = (s, b) => { const l = R.rules(s), x = R.stat(b, "pay") * (l.boost?.[b.type] || 1) * (1 - (l.cut?.[b.type] || 0)) * (1 + (l.age || 0) * ((b.age || 0) + (l.years - s.year) / 2)), rolls = b.type === "ship" && R.stat(b, "rolls"); return x * (rolls ? rolls.reduce((a, v) => a + v, 0) / rolls.length : 1); };
const near = (s, i, q, type) => { let n = 0; for (let y = 0; y < 100; y += 2) n += R.sees(s.level, i, q, y, type); return n; };
/** 這塊地顧得到多少路。 */
export const reach = (s, i) => roads(s).reduce((a, _, q) => a + near(s, i, q), 0);
/** 有閒錢就投資：keep 留多少；fear 商船打幾折（一般人怕賭運氣）；most 最多幾座；划算（回得了本）才做；spread＝先挑還沒有的種類。log 記下做了什麼。 */
function invest(s, todo, { keep = 3, most = 3, spread = true, skip = [], fear = 1, late = 0, blind = false, ok = () => true }) {
  const left = years(s) - s.year; if (left < 1 || (R.plagued(s) && !(s.tag && !blind)) || (!blind && left > 1 && R.tag(s) > 1.2) || s.year < late || (s.loki && !["feast", "scam", "plan", "gold"].some((k) => R.LEVELS[s.level][k]))) return;
  for (let k = 0; k < 4; k++) {
    const own = R.of(s, "invest"), c = [];
    if (own.length < most) for (const t of kinds(s, "invest")) { if (skip.includes(t)) continue; const i = ids(s).filter((i) => !s.slots[i] && ok(i)).sort((a, b) => reach(s, a) - reach(s, b))[0]; if (i === undefined) continue; const v = yields(s, { type: t, tier: 0, fork: "" }) * (t === "ship" ? fear : 1) * left - R.cost(s, t) * 0.3; c.push([v / R.cost(s, t) - (spread ? 9 * own.filter((j) => s.slots[j].type === t).length : 0), R.cost(s, t), [t, i]]); }
    for (const i of own) for (const u of R.ups(s, i)) { const b = s.slots[i], v = (yields(s, { ...b, ...(u === "up" ? { tier: 1 } : { fork: u }) }) - yields(s, b)) * (left - 0.5) - R.upCost(s, i, u); if (v > 0 && !skip.includes(u)) c.push([v / R.upCost(s, i, u), R.upCost(s, i, u), [u, i]]); }
    c.sort((a, b) => b[0] - a[0]); const p = c.find((x) => x[0] > 0 && s.money - x[1] >= keep); if (!p || !todo(p[2])) return;
  }
}
/** 後面章節的規則：先處理賠錢的牧場和來借錢的朋友；補好糧倉之後再想學手藝、買房子。 */
const first = (s, todo, { dud = false, lend = 0 }) => { if (!dud) s.slots.forEach((b, i) => b?.dud && todo(["sell", i])); if (R.lendYear(s)) todo(["lend", R.canLend(s, lend) ? lend : lend > 0 && R.canLend(s, 0) ? 0 : -1]); };
const then = (s, todo, { learn = true, house = "think" }) => {
  const l = R.rules(s), left = years(s) - s.year; if (learn && R.canLearn(s) && s.money >= l.learn.cost + 1 && l.learn.add * left > l.learn.cost) todo(["learn"]);
  if (R.renting(s)) { const good = l.rent.each * (s.stay - s.year + 1) > l.rent.buy; if (R.canOwn(s) && (house === "think" ? good : !good)) todo(["own"]); }
};
/** on＝"boat" 只留大筆支出、"live" 只留停工那年的生活費。先講明的大筆支出：之前第 2 年起照比例把錢留下來不動，那年不夠就先賣投資。停工那年的生活費也一樣。 */
const saving = (plan, on, log) => (s) => {
  const boat = R.rules(s).goal?.year >= s.year, g = R.rules(s).goal, due = R.goalDue(s); if (!on || on === (boat ? "live" : "boat") || (!due && !(g && s.year < g.year))) return plan(s);
  for (const i of R.of(s, "invest")) if (s.money < due && act(s, ["sell", i])) log?.push([s.year, "sell", i]);
  const h = Math.min(s.money, due || Math.ceil((g.cost * (s.year - 1)) / (g.year - 1))); s.money -= h; plan(s); s.money += h;
};
/** 借哪一張：有便宜的先借便宜的；giant＝偏要借貴的。 */
const which = (s, giant) => (R.LEVELS[s.level].cheap && !giant ? "cheap" : undefined);
/** 仔細算的人：每次挑「少扣一格最便宜」的一步，划算才做；剩的錢投資。tau＝願意花多少萬少扣一格；slip＝幾成機率選到第二好的；skip＝不用哪些建築或升級；loan＝要不要借。 */
export const smart = ({ tau = 6, keep: hold, slip = 0, farms = 3, skip = [], spread = true, loan = true, lazy = false, goal = true, log, ...more } = {}) => saving((s) => {
  const todo = (a) => act(s, a) && (log?.push([s.year, ...a]), true), last = s.year === years(s), keep = hold ?? (R.rules(s).kid?.each || 2); first(s, todo, more);
  for (let k = 0; k < 9; k++) {
    const g = guess(s), now = g.d; if (!now) break; const c = [], m = s.money, on = (i, t) => [...g.at].some((q) => near(s, i, q, t) > 3);
    const add = (f) => { if (skip.includes(f[0])) return; const x = structuredClone(s); if (!act(x, f)) return; const d = now - guess(x).d; if (d > 0) c.push([(m - x.money + 0.2) / d, f]); };
    s.slots.forEach((b, i) => {
      if (!b) { for (const t of [...kinds(s, "reserve"), ...kinds(s, "insure")]) if (on(i, t)) add([t, i]); return; }
      if (C[b.type].kind === "invest") return; if (on(i, b.type)) { add(["fill", i]); for (const u of R.ups(s, i)) add([u, i]); }
      if (R.movable(b)) s.slots.forEach((e, j) => { if (!e && on(j, b.type)) add(["move", i, j]); });
    });
    c.sort((a, b) => a[0] - b[0]); const p = c[slip && c.length > 1 && rand() < slip ? 1 : 0];
    if (p && (last || p[0] <= tau)) { todo(p[1]); continue; } if (loan && !last && now >= 3 && s.money < 6 && R.canBorrow(s, which(s))) { todo(["borrow", which(s)]); continue; } break;
  }
  // 自付額：剩下的自己修得了，就換便宜的保費
  if (!last && !skip.includes("less")) for (const i of R.of(s, "insure")) if (R.ups(s, i).includes("less") && s.money >= 3) { const x = structuredClone(s); if (R.upgrade(x, i, "less") && guess(x).d <= guess(s).d && (R.fee(s, s.slots[i]) - R.fee(x, x.slots[i])) * (years(s) - s.year) > R.upCost(s, i, "less")) todo(["less", i]); }
  if (!lazy || last) while (s.debt && s.money - Math.min(s.debt, 5) >= (last ? 0 : keep)) if (!todo(["repay"])) break;
  if (!lazy || last) while (s.soft && s.money - Math.min(s.soft, 5) >= (last ? 0 : keep)) if (!todo(["repay", "cheap"])) break;
  then(s, todo, more); if (!last) invest(s, todo, { keep, most: farms, skip, spread, fear: 0.6, blind: more.blind });
}, goal, log);
/** 一般人：只憑直覺，不在腦中試算。看哪條路最忙，那裡沒糧倉就搬或蓋，有就補滿；特別忙就多顧一座；有大意外的路買保險或蓋糧倉；剩的錢投資，還很多就再加蓋、升級。slip＝幾成機率那一年看錯路。 */
export const casual = ({ slip = 0.1, skip = [], spread = true, farms = 2, charm = false, loan = true, lazy = false, keep, late = 0, goal = true, giant = false, bet = false, log, ...more } = {}) => saving((s) => {
  const todo = (a) => !skip.includes(a[0]) && act(s, a) && (log?.push([s.year, ...a]), true), dim = roads(s).map((_, q) => R.hidden(s, q)), n = roads(s).map((_, q) => (dim[q] ? 0 : s.foes.filter((f) => f.road === q).length)), big = roads(s).map((_, q) => !dim[q] && s.foes.some((f) => f.road === q && f.big));
  // 起霧：看得到的那條不忙，忙的就在霧裡。bet＝只賭一條，不然兩條都顧
  const blur = dim.some(Boolean) && !s.foes.some((f) => !f.big && !dim[f.road]) ? dim.flatMap((d, q) => (d ? [q] : [])) : []; if (blur.length) n[blur[Math.floor(rand() * blur.length)]] = 5;
  first(s, todo, more);
  const top = rand() < slip ? Math.floor(rand() * n.length) : n.indexOf(Math.max(...n)), can = (t) => !skip.includes(t) && R.open(s, t);
  const on = (q) => ids(s).filter((i) => near(s, i, q) >= 8), guards = (b) => b?.type === G || b?.type === "ice", mine = (q) => on(q).filter((i) => guards(s.slots[i])), free = (q) => on(q).filter((i) => !s.slots[i]).sort((a, b) => near(s, b, q) - near(s, a, q))[0];
  const guard = (q, want) => { for (let k = mine(q).length; k < want && free(q) !== undefined; k++) { const from = ids(s).findIndex((i) => s.slots[i]?.type === G && !mine(q).includes(i) && !mine(top).includes(i)); if (!(from >= 0 && todo(["move", from, free(q)])) && !(q !== top && can("ice") && todo(["ice", free(q)])) && !todo([G, free(q)])) break; } for (const i of mine(q)) todo(["fill", i]); };
  const better = (list) => { for (const i of list) { const u = R.ups(s, i).filter((x) => !skip.includes(x)); if (u.length && todo([u[Math.floor(rand() * u.length)], i])) return true; } return false; };
  if (loan && R.canBorrow(s, which(s, giant)) && s.year < years(s) && !mine(top).length && s.money < R.cost(s, G)) todo(["borrow", which(s, giant)]);
  if (R.LEVELS[s.level].loan && !lazy) while (s.debt && s.money >= Math.min(5, s.debt) + 4) if (!todo(["repay"])) break;
  if (!lazy) while (s.soft && s.money >= Math.min(5, s.soft) + 4) if (!todo(["repay", "cheap"])) break;
  guard(top, 1); if (!bet) for (const q of blur) if (q !== top) guard(q, 1); if (n[top] >= 8 && !better(mine(top))) guard(top, 2);
  big.forEach((b, q) => { if (!b) return; const t = kinds(s, "insure").find((t) => C[t].big && C[t].on === roads(s)[q].k && !skip.includes(t)); if (t && !s.slots.some((x) => x?.type === t)) { const i = ids(s).filter((i) => !s.slots[i] && near(s, i, q, t) > 5).sort((a, b) => reach(s, a) - reach(s, b))[0]; if (i !== undefined) todo([t, i]); } const j = ids(s).find((i) => s.slots[i]?.left && s.slots[i].type === t), many = s.foes.filter((f) => f.big && f.road === q).length > 1;
    if (j !== undefined && t) { const up = R.rules(s).climb, u = many && !up ? "more" : "less"; if (s.money >= 5 && (many || up || s.house >= 7) && R.ups(s, j).includes(u)) todo([u, j]); if (!R.stat(s.slots[j], "ded") && (!many || s.slots[j].left > 1)) return; } if (q !== top) guard(q, 1); });
  if (charm && R.open(s, "charm") && !s.slots.some((x) => x?.type === "charm")) { const i = ids(s).find((i) => !s.slots[i] && near(s, i, roads(s).findIndex((q) => q.k === "wood"), "charm") > 5); if (i !== undefined) todo(["charm", i]); }
  const worst = big.some(Boolean) ? big.indexOf(true) : top, hut = ids(s).find((i) => s.slots[i]?.type === "shed");  // 工具棚放在大意外會走的路
  if (can("shed") && s.money >= 5 && !on(worst).includes(hut) && free(worst) !== undefined) todo(hut === undefined ? ["shed", free(worst)] : ["move", hut, free(worst)]);
  then(s, todo, more);
  invest(s, todo, { blind: more.blind, keep: keep ?? (R.rules(s).bad?.live || R.rules(s).live?.each || R.rules(s).kid?.each || 3), most: farms, skip, spread, fear: 0.6, late, ok: (i) => !on(top).includes(i) || on(top).filter((j) => !s.slots[j]).length > 1 });
  // 錢還很多：最忙的路升級、多顧一座，再顧別條路
  for (const q of n.map((_, q) => q).sort((a, b) => n[b] - n[a])) { if (s.money >= 12) better(on(q).filter((i) => s.slots[i] && C[s.slots[i].type].kind !== "invest")); if (s.money >= 12) guard(q, mine(q).length + 1); }
  if (s.money >= 12) better(R.of(s, "insure"));
}, goal, log);
/** 無腦玩家：每年補滿，投資固定兩座，有錢就升級，不然就在顧得最多路的空地加蓋糧倉。 */
export const dumb = (s) => { ids(s).forEach((i) => R.fill(s, i)); while (s.debt && R.repay(s)); while (s.soft && R.repay(s, "cheap")); const by = ids(s).sort((a, b) => reach(s, b) - reach(s, a)), inv = kinds(s, "invest");
  for (let k = 0; k < 12; k++) { const free = by.filter((i) => !s.slots[i]), own = R.of(s, "invest").length; if (free.length && s.slots.some((b) => b?.type === G) && inv.length && own < 2) { if (!R.build(s, free.at(-1), inv[own % inv.length])) return; continue; }
    if (!by.some((i) => s.slots[i] && C[s.slots[i].type].kind === "reserve" && R.ups(s, i).some((u) => R.upgrade(s, i, u))) && !(free.length && R.build(s, free[0], G))) return; } };
/** 不看預告：每年先補滿全部糧倉，再照同一張清單 [[蓋什麼或升級, 哪塊地]] 做。 */
export const blind = (list) => (s) => { ids(s).forEach((i) => R.fill(s, i)); while (s.debt && R.repay(s)); for (const [k, i] of list) { if (C[k]) { if (s.slots[i] || !R.open(s, k)) continue; if (!R.build(s, i, k)) break; } else { const u = R.ups(s, i); if (!u.length || (u.includes("up") !== (k === "up"))) continue; if (!R.upgrade(s, i, u[k === "b" ? 1 : 0])) break; } } };
/** 隨機產生一張清單，拿來找「背得出來的最好順序」。 */
export function anyList(l) {
  const lv = R.LEVELS[l], from = R.TYPES.filter((t) => lv.from[t] && t !== "charm"), inv = from.filter((t) => C[t].kind === "invest"), sup = from.filter((t) => t !== G && C[t].kind !== "invest"), any = (a) => a[Math.floor(rand() * a.length)], h = inv.length ? Math.floor(rand() * 4) : 0, out = [];
  lv.slots.map((_, i) => i).sort(() => rand() - 0.5).forEach((i, k) => out.push([k < h ? any(inv) : sup.length && rand() < 0.35 ? any(sup) : G, i])); out.sort(() => rand() - 0.5);
  for (const [, i] of [...out]) { out.splice(out.findIndex((x) => x[1] === i) + 1 + Math.floor(rand() * 4), 0, ["up", i]); if (rand() < 0.5) out.push([rand() < 0.5 ? "a" : "b", i]); } return out;
}
/** 一般人，但第 2 年起送他一座 type，而且每座都免費升到底、選 fork 那一邊：用來比二選一哪邊划算（玩家自己很少買，只看「准不准買」量不出來）。 */
export const gift = (type, fork) => { const base = casual(), c = C[type]; return (s) => {
  if (s.year >= Math.max(2, R.LEVELS[s.level].from[type]) && !s.slots.some((b) => b?.type === type)) {
    const free = ids(s).filter((i) => !s.slots[i]), q = type === "shed" && s.foes.find((f) => f.big)?.road || s.busy[s.year - 1], i = c.kind === "invest" ? free.sort((a, b) => reach(s, a) - reach(s, b))[0] : c.kind === "insure" ? free.find((i) => roads(s).some((_, r) => near(s, i, r, type) > 5)) : free.sort((a, b) => near(s, b, q) - near(s, a, q))[0];
    if (i !== undefined) { const b = s.slots[i] = { type, tier: 0, fork: "", stock: 0, left: 0, paid: c.cost, on: -1 }; b.stock = R.full(b); b.left = R.stat(b, "times"); }
  }
  if (s.year > 1) for (const b of s.slots) if (b?.type === type && !b.fork) { const w = R.full(b), t = R.stat(b, "times"); b.tier = c.up ? 1 : 0; b.fork = fork; b.stock += R.full(b) - w; if (b.left) b.left += R.stat(b, "times") - t; }
  base(s);
}; };
/** loki＝聽洛基的。 */
export function play(level, seed, plan, cash = true, loki = false) { const s = R.newGame(level, seed, hard); for (;;) { if (loki && R.lokiYear(s)) act(s, ["loki"]); plan(s); run(s, cash); if (s.phase === "over") return s; R.nextYear(s); } }
/** 回傳 [過關%, 三星%, 平均每局有幾座做了二選一]。 */
export function rate(level, plan, n, cash, from = 1000, loki = false) { let w = 0, t = 0, k2 = 0; for (let k = 0; k < n; k++) { const s = play(level, from + k * 7919, plan, cash, loki), x = R.stars(s); k2 += s.slots.filter((b) => b?.fork).length; w += x > 0; t += x === 3; } return [(100 * w) / n, (100 * t) / n, k2 / n]; }

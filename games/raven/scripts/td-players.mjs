// 模擬玩家：會看路口預告的（smart）和不看的（blind，照背好的順序）。td-sim.mjs 用來量「要不要動腦」。
import * as R from "../web/raven-td-rules.js";
const G = "granary", H = "ranch";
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
/** 照預告在腦中想一遍：只知道每條路幾件、不知道順序，所以打散再跑。回傳會被扣幾格。 */
function guess(s) {
  const c = structuredClone(s), n = c.foes.length; for (let i = n - 1; i > 0; i--) { const j = (i * 7 + s.year * 3) % (i + 1), a = c.foes[i], b = c.foes[j]; [a.road, b.road] = [b.road, a.road]; [a.big, b.big] = [b.big, a.big]; [a.hp, b.hp] = [b.hp, a.hp]; [a.max, b.max] = [b.max, a.max]; }
  c.house = 999; c.money = 0; run(c, false, 0.12); return 999 - c.house;
}
/** 一步：[做什麼, 哪塊地, 搬去哪]。 */
export const act = (s, [k, i, j]) => (k === "fill" ? R.fill(s, i) : k === "up" ? R.upgrade(s, i) : k === "move" ? R.move(s, i, j) : R.build(s, i, k));
/** 會看預告：每次挑「少扣一格最便宜」的一步（補糧、蓋、擴建、搬），划算才做；剩的錢蓋牧場。tau＝願意花多少萬少扣一格；slip＝幾成機率選到第二好的。 */
export const smart = ({ tau = 5, keep = 2, slip = 0, farms = 2, log } = {}) => (s) => {
  const todo = (a) => act(s, a) && (log?.push([s.year, ...a]), true), last = s.year === R.LEVELS[s.level].years;
  for (let k = 0; k < 9; k++) {
    const now = guess(s); if (!now) break; const c = [], m = s.money;
    const add = (f) => { const x = structuredClone(s); if (!act(x, f)) return; const d = now - guess(x); if (d > 0) c.push([(m - x.money + 0.2) / d, f]); };
    s.slots.forEach((b, i) => {
      if (b?.type === G) { add(["fill", i]); add(["up", i]); s.slots.forEach((e, j) => { if (!e) add(["move", i, j]); }); }
      if (!b) add([G, i]);
    });
    c.sort((a, b) => a[0] - b[0]); const p = c[slip && c.length > 1 && rand() < slip ? 1 : 0]; if (!p || (!last && p[0] > tau)) break; todo(p[1]);
  }
  if (last || s.loki) return; const far = s.slots.map((b, i) => i).filter((i) => !s.slots[i]).sort((a, b) => reach(s.level, a) - reach(s.level, b));
  const plagueNext = R.LEVELS[s.level].plague === s.year + 1 || R.plagued(s);
  if (!plagueNext) while (R.ranches(s).length < farms && far.length > 1 && s.money - R.cost(s, H) >= keep && todo([H, far.shift()]));
};
/** 這塊地顧得到多少路。 */
export const reach = (l, i) => { let n = 0; R.LEVELS[l].roads.forEach((_, r) => { for (let y = 0; y < 100; y += 2) n += R.covers(l, i, r, y); }); return n; };
/** 不看預告：每年先補滿全部糧倉，再照同一張清單蓋。 */
export const blind = (list) => (s) => { s.slots.forEach((_, i) => R.fill(s, i)); for (const [t, i] of list) { if (t === "up") { if (!R.open(s, "up") || s.slots[i]?.type !== G || s.slots[i].big) continue; if (!R.upgrade(s, i)) break; continue; } if (s.slots[i] || !R.open(s, t)) continue; if (!R.build(s, i, t)) break; } };
/** 一般人：只憑直覺，不在腦中試算。看哪條路最忙，那裡沒糧倉就搬或蓋，有就補滿；特別忙就多顧一座；再顧有大意外的路；剩的錢養牛羊（最多兩座），還很多就再加蓋。slip＝幾成機率那一年看錯路。 */
export const casual = ({ slip = 0.1 } = {}) => (s) => {
  const l = R.LEVELS[s.level], n = l.roads.map((_, r) => s.foes.filter((f) => f.road === r).length), big = l.roads.map((_, r) => s.foes.some((f) => f.road === r && f.big));
  const top = rand() < slip ? Math.floor(rand() * n.length) : n.indexOf(Math.max(...n)), sees = (i, r) => { let c = 0; for (let y = 0; y < 100; y += 2) c += R.covers(s.level, i, r, y); return c; };
  const on = (r) => s.slots.map((_, i) => i).filter((i) => sees(i, r) >= 8), mine = (r) => on(r).filter((i) => s.slots[i]?.type === G), free = (r) => on(r).filter((i) => !s.slots[i]).sort((a, b) => sees(b, r) - sees(a, r))[0];
  const guard = (r, want) => { for (let k = mine(r).length; k < want && free(r) !== undefined; k++) { const from = s.slots.findIndex((b, i) => b?.type === G && !mine(r).includes(i) && !mine(top).includes(i)); if (!(from >= 0 && R.move(s, from, free(r))) && !R.build(s, free(r), G)) break; } for (const i of mine(r)) R.fill(s, i); };
  guard(top, 1); if (n[top] >= 8) { if (!mine(top).some((i) => R.upgrade(s, i))) guard(top, 2); } big.forEach((b, r) => { if (b && r !== top) guard(r, 1); });
  if (!R.plagued(s) && s.year < l.years) for (const i of s.slots.map((_, i) => i).filter((i) => !s.slots[i] && !on(top).includes(i))) if (R.ranches(s).length < 2 && s.money - R.cost(s, H) >= 3) R.build(s, i, H);
  // 錢還很多：最忙的路多顧一座、擴建，再顧別條路
  for (const r of n.map((_, r) => r).sort((a, b) => n[b] - n[a])) { if (s.money >= 12) mine(r).some((i) => R.upgrade(s, i)); if (s.money >= 12) guard(r, mine(r).length + 1); }
};
/** 無腦玩家：每年補滿，有錢就擴建，不然就在顧得最多路的空地加蓋，牧場固定兩座。 */
export const dumb = (s) => { s.slots.forEach((_, i) => R.fill(s, i)); const by = s.slots.map((_, i) => i).sort((a, b) => reach(s.level, b) - reach(s.level, a));
  for (let k = 0; k < 12; k++) { const free = by.filter((i) => !s.slots[i]); if (free.length && s.slots.some((b) => b?.type === G) && R.open(s, H) && R.ranches(s).length < 2) { if (!R.build(s, free.at(-1), H)) return; continue; }
    if (!by.some((i) => R.upgrade(s, i)) && !(free.length && R.build(s, free[0], G))) return; } };
/** 隨機產生一張清單，拿來找「背得出來的最好順序」。 */
export function anyList(l) { const n = R.LEVELS[l].slots.length, idx = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5), h = R.LEVELS[l].from.ranch ? Math.floor(rand() * 4) : 0, out = []; idx.forEach((i, k) => out.push([k < h ? H : G, i])); out.sort(() => rand() - 0.5); for (const [t, i] of [...out]) if (t === G) out.splice(out.findIndex((x) => x[1] === i) + 1 + Math.floor(rand() * 4), 0, ["up", i]); return out; }
export function play(level, seed, plan, cash = true) { const s = R.newGame(level, seed, hard); for (;;) { plan(s); run(s, cash); if (s.phase === "over") return s; R.nextYear(s); } }
export function rate(level, plan, n, cash, from = 1000) { let w = 0, t = 0; for (let k = 0; k < n; k++) { const x = R.stars(play(level, from + k * 7919, plan, cash)); w += x > 0; t += x === 3; } return [(100 * w) / n, (100 * t) / n]; }

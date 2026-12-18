// 桌遊「自由之路」平衡模擬：用幾種玩法各跑 N 局，看獲勝率、破產率與達成年齡。
// 用法：node games/free-road/scripts/sim_game.mjs [局數=10000]
// 目標（普通／天崩開局）：認真且分散（會比較殖利率）破產 5–10%／15–20%、獲勝 50–62%／42–52%（衝刺以後機會卡出三檔，會比較的人更吃香），不比較的 25–35%／18–28%；一般新手破產 55–65%／75–85%；亂花贏不了且過半破產；十種結局都要能自然出現；
// 史實開局：認真且分散破產 5–15%；知道歷史、崩盤前賣光的獲勝率最多比抱著不動高 15 個百分點。
// 機會卡一次出兩到三檔：會比較（挑殖利率高）的人要比只看第一檔的人高至少 8 個百分點。
// 留半年到一年生活費的人，破產率要低於全押的人（否則遊戲會教錯觀念）；誘惑「量入為出」要比「永遠不買」好。改 game/cards.json 數值後請重跑。
import { readFileSync } from "node:fs";
import * as G from "../web/game-rules.js";
const C0 = JSON.parse(readFileSync(new URL("../web/game/cards.json", import.meta.url))), C = C0;
const H = JSON.parse(readFileSync(new URL("../web/game/history.json", import.meta.url)));  // 史實開局
const Q = JSON.parse(readFileSync(new URL("../../../web/static/learn/questions.json", import.meta.url))).themes.flatMap((t) => t.qs);
const N = +process.argv[2] || 10000;
const on = (p) => p.opts.filter((o) => !o.off), has = (p, id) => on(p).some((o) => o.id === id);
// 機會卡一次出好幾檔（p.two，越後面的人生階段越多），選項 id 後面接 ""／"1"／"2"… 表示第幾檔；只能買其中一檔
const sides = (p) => p.two || [p], X = (i) => (i ? String(i) : "");
const take = (p, i, how) => { const x = X(i); return how === "all" && has(p, "all" + x) ? "all" + x : how !== "one" && has(p, "max" + x) ? "max" + x : has(p, "one" + x) ? "one" + x : "skip"; };
const buy = (p, big, i = 0) => take(p, i, big ? "max" : "one");  // 只看第一檔
const yl = (d) => (d.facts.income * 12) / d.facts.price;  // 用這次的出價算殖利率，偏貴的自然比較低
// 認真的人會比較：兩檔都在名單內，挑殖利率高的
const pickOpp = (set, big, how = big ? "max" : "one") => (s, p) => { const c = sides(p).map((d, i) => [d, i]).filter(([d]) => set.includes(d.card.id)).sort((a, b) => yl(b[0]) - yl(a[0])); return c.length ? take(p, c[0][1], how) : "skip"; };
const SOLID = ["telco", "retail", "bank", "index", "bond", "rent"], HOT = ["chip", "bio", "ship", "paper", "tech"];
// 誘惑怎麼選：量入為出＝投資自己的卡付得起就買；純享受的只在心情 ≤ 2、價格不高、買完還有預備金時用現金買
const wise = (s, p) => { const c = p.card, ok = s.cash >= c.cost + C.rules.reserve; return ok && (c.perk || (s.mood <= 2 && c.cost <= 100000)) ? "cash" : "skip"; };
// 岔路：認真的人選機會、進修、平安多的；亂花的人選誘惑多的。地標：認真的人選長期有好處的（加薪、降支出、健康），其餘選第一個
const road = (p, f) => { const v = f.want === "loan" ? { want: 2 } : { opp: 2, quiz: 2, calm: 1, shock: -1, want: -1 };
  const sc = p.opts.map((o) => Object.entries(o.count).reduce((a, [k, n]) => a + (v[k] || 0) * n, 0)); return sc[1] > sc[0] ? "w1" : "w0"; };
const spot = (p, f) => (f.want === "loan" ? on(p).at(-1) : on(p).find((o) => !o.luck) || on(p)[0]).id;
const base = (r, ok = true) => ({ want: wise, market: "ok", shock: "ok", slump: "part", repay: "pay", quizOk: ok });
// 每種玩法：{ opp(s,p) 機會卡怎麼選, sell(s) 擲骰前要賣哪些, 其餘選項 }
const STRAT = {
  "認真且分散（穩健資產盡量買、不碰投機、不分期）": { ...base(), opp: pickOpp(SOLID, true) },
  "認真但不比較（兩檔只看第一檔，穩健就買）": { ...base(), opp: (s, p) => (SOLID.includes(p.card.id) ? buy(p, true) : "skip") },
  "同上，但全押（幾乎不留現金）": { ...base(), opp: pickOpp(SOLID, true, "all") },
  "同上，但留一年生活費": { ...base(), months: 12, opp: (s, p) => { const id = pickOpp(SOLID, true)(s, p); return id.startsWith("max") ? id : "skip"; } },
  "一般新手（邊玩邊學：隨手挑一檔買、一半誘惑會買、偶爾分期、進修對八成）": { ...base(), rand: true, opp: (s, p, r) => { const i = Math.floor(r() * sides(p).length); return r() > 0.75 ? "skip" : take(p, i, r() < 0.3 ? "all" : r() < 0.6 ? "max" : "one"); },
    want: (s, p, r) => (has(p, "cash") && r() < 0.5 ? "cash" : r() < 0.3 ? "loan" : "skip") },
  "認真且分散，但誘惑永遠不買（忍到報復性消費）": { ...base(), opp: pickOpp(SOLID, true), want: "skip" },
  "認真且分散，但誘惑全部用現金買": { ...base(), opp: pickOpp(SOLID, true), want: "cash" },
  "認真且分散，另外小買熱門股": { ...base(), opp: (s, p) => { const id = pickOpp(SOLID, true)(s, p); return id !== "skip" ? id : pickOpp(["chip"], false)(s, p); } },
  "認真且分散，但一大跌就賣掉一半": { ...base(), opp: pickOpp(SOLID, true), world: "sell" },
  "認真且分散，大跌時加碼": { ...base(), opp: pickOpp(SOLID, true), world: (s, p) => (p.card.act === "crash" ? "add" : "stay") },
  "知道歷史：2000 年與 2008 年崩盤前把股票基金賣光": { ...base(), real: true, opp: pickOpp(SOLID, true), sell: (s) => ([29, 30, 31, 45, 46, 47].includes(s.steps) ? G.held(s).map(([id]) => id).filter((id) => ["telco", "retail", "bank", "index"].includes(id)) : []) },
  "看到什麼都盡量買": { ...base(), opp: (s, p) => buy(p, true) },
  "看到什麼都買，但賠 20% 就賣": { ...base(), opp: (s, p) => buy(p, true), sell: (s) => G.held(s).filter(([id, h]) => G.worth(s, id) < 0.8 * h.cost).map(([id]) => id) },
  "只追熱門與高殖利率（晶片、生技、航運、報業）": { ...base(), opp: pickOpp(HOT, true) },
  "每次只買 1 份": { ...base(), opp: (s, p) => buy(p, false) },
  "亂花（誘惑都分期、不投資、不還債）": { ...base(), opp: () => "skip", want: "loan", repay: "skip" },
  "分期照買、只買 1 份投資、有錢就還": { ...base(), opp: (s, p) => buy(p, false), want: "loan" },
  "借錢追熱門股（能借就借，不還債）": { ...base(), repay: "skip", opp: (s, p) => { const i = sides(p).findIndex((d) => HOT.includes(d.card.id)); return i < 0 ? "skip" : p.opts.some((o) => o.id === "debt" + X(i)) ? "debt" + X(i) : buy(p, true, i); } },
  "隨機": null,
};
const BIRTH = (M) => C0.births.filter((b) => b.mode === M.id);
const R0 = C0.rules.reserveMonths, WIN = {}, all = {}, nameOf = (id) => C0.endings.find((e) => e.id === id)?.name || "？" + id;
for (const M of C0.modes) for (const [name, f] of Object.entries(STRAT)) {
  const C = G.edition(C0, H, M.id); if (f?.real && !M.real) continue;
  if (name === Object.keys(STRAT)[0]) console.log(`\n━━ ${M.name} ━━`);
  const cnt = { win: 0, time: 0, bust: 0 }; const end = {}; let ageSum = 0, prog = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const s = G.newGame(C, i * 7919 + 13, M.id, { birth: BIRTH(M)[i % BIRTH(M).length].id }); C.rules.reserveMonths = f?.months || R0; let x = i + 1; const r = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    while (!s.over) {
      if (f?.sell && !s.pending) for (const id of f.sell(s)) G.sell(s, C, id);
      G.roll(s, C, Q); turns++;
      while (s.pending) { const p = s.pending, o = on(p);
        const id = !f ? o[Math.floor(r() * o.length)].id : p.t === "opp" ? f.opp(s, p, r) : f.rand && ["fork", "spot", "slump", "world"].includes(p.t) ? o[Math.floor(r() * o.length)].id : p.t === "fork" ? road(p, f) : p.t === "spot" ? spot(p, f) : p.t === "quiz" ? (p.card.a === (!f.rand || r() < 0.8) ? "yes" : "no") : p.t === "want" ? (typeof f.want === "function" ? f.want(s, p, r) : f.want) : typeof f[p.t] === "function" ? f[p.t](s, p) : f[p.t] || o[0].id;
        G.choose(s, C, o.some((z) => z.id === id) ? id : p.t === "world" ? o[0].id : o[o.length - 1].id, Q); }
    }
    cnt[s.over]++; end[s.end] = (end[s.end] || 0) + 1; all[s.end] = (all[s.end] || 0) + 1; if (s.over === "win") ageSum += G.age(s, C); else prog += Math.min(1, G.progress(s, C));
  }
  WIN[M.id + name] = (100 * cnt.win) / N;
  const pc = (n) => (100 * n / N).toFixed(1).padStart(5) + "%";
  console.log(`${name}\n  獲勝 ${pc(cnt.win)}  時間到 ${pc(cnt.time)}  破產 ${pc(cnt.bust)}  平均獲勝年齡 ${(ageSum / (cnt.win || 1)).toFixed(1)}  未獲勝者平均進度 ${(100 * prog / ((N - cnt.win) || 1)).toFixed(0)}%  平均擲骰 ${(turns / N).toFixed(1)} 次`);
  console.log("  " + C.endings.filter((e) => end[e.id]).map((e) => `${nameOf(e.id)} ${(100 * end[e.id] / N).toFixed(1)}%`).join("、"));
}
console.log("自然出現過的結局：", C0.endings.filter((e) => all[e.id]).length, "／", C0.endings.length, C0.endings.filter((e) => !all[e.id]).map((e) => e.name).join("、"));
C0.rules.reserveMonths = R0;
// 機會卡二選一：會比較的人要明顯贏過只看第一檔的人（至少 8 個百分點），否則「買就對了」
{ const [k0, k1] = Object.keys(STRAT); console.log("比較兩檔的差距：", C0.modes.map((M) => `${M.name} ${(WIN[M.id + k0] - WIN[M.id + k1]).toFixed(1)}`).join("、"), C0.modes.filter((M) => M.id !== "real").every((M) => WIN[M.id + k0] - WIN[M.id + k1] >= 8) ? "無問題" : "差距不足"); }
// 重現性：同一個種子要得到同一條路、同一個結果；不同種子的路不同
const run = (seed = 42) => { const s = G.newGame(C, seed); while (!s.over) { G.roll(s, C, Q); while (s.pending) G.choose(s, C, s.pending.opts.find((o) => !o.off).id, Q); } return JSON.stringify(s); };
console.log("同種子可重現：", run() === run());
// 地圖：1,000 張，兩條岔路都走過，都要符合限制（機會最多連 2、其他不連續、每 6 格有機會、每階段 ≥2 進修＋1 地標、路不重疊不出界、相鄰格相連、不貼著自己、岔路等長且內容不同）
{ const M = 1000, N = C.rules.len, per = N / C.stages.length, bad = {}, seen = new Set(), shapes = new Set(), combo = new Set(); const fail = (k) => (bad[k] = (bad[k] || 0) + 1);
  for (let i = 0; i < M; i++) {
    const mode = C.modes[i % 2], m = G.newGame(C, i * 31 + 1, mode.id).map; seen.add(JSON.stringify(m.t)); shapes.add(JSON.stringify(m.xy)); combo.add(m.sc + "");
    if (m.forks.length !== 3) fail("岔路數");
    const seq = (t) => { for (let j = 2; j < N; j++) if (t[j] === t[j - 1] && (t[j] !== "opp" || t[j] === t[j - 2])) fail("連續同種");
      for (let j = 1; j + 6 <= N; j++) if (!t.slice(j, j + 6).includes("opp")) fail("6 格沒有機會"); };
    const line = (xy) => xy.forEach(([x, y], j) => { if (x < 0 || x > 4 || y < 0) fail("出界"); if (j && Math.abs(x - xy[j - 1][0]) + Math.abs(y - xy[j - 1][1]) !== 1) fail("不相連"); });
    const alt = { t: [...m.t], xy: [...m.xy] };
    for (const f of m.forks) { const n = f.b - f.a - 1; if (f.alt.t.length !== n || f.alt.xy.length !== n) fail("岔路不等長"); if ([...f.alt.t].sort() + "" === m.t.slice(f.a + 1, f.b).sort() + "") fail("岔路內容相同"); if (f.way[0] === f.way[1]) fail("岔路同名");
      alt.t.splice(f.a + 1, n, ...f.alt.t); alt.xy.splice(f.a + 1, n, ...f.alt.xy); }
    const w = G.newGame(C, i * 31 + 1, mode.id).world; if (w.filter((e) => e.id === "slump").length !== mode.slumps || w.length !== mode.slumps + mode.events) fail("大事件數量"); if (w.some((e, j) => e.at < 5 || e.at > N - 3 || (j && e.at - w[j - 1].at < 4))) fail("大事件間隔");
    if (w.find((e) => e.id === "slump").at < 12 || C.world.some((e) => e.then && w.findIndex((x) => x.id === e.id) > w.findIndex((x) => x.id === e.then))) fail("大事件順序");
    for (const { t, xy } of [m, alt]) { if (t.length !== N + 1 || xy.length !== N + 1 || t[0] !== "start" || t[N] !== "goal") fail("長度或頭尾"); seq(t); line(xy); }
    for (let g = 0; g < C.stages.length; g++) { const z = m.t.slice(g * per, (g + 1) * per); if (z.filter((k, j) => k === "quiz" && !m.forks.some((f) => g * per + j > f.a && g * per + j < f.b)).length < 2) fail("進修不足"); if (z.filter((k) => k === "spot").length !== 1) fail("地標數"); }
    // 貼著自己：所有格子（含另一條岔路）中相鄰的，必須是同一條路上連續的兩格
    const id = new Map(), ok = new Set(), key = (p) => p + ""; for (const { xy } of [m, alt]) xy.forEach((p, j) => { id.set(key(p), p); if (j) { ok.add(key(p) + "|" + key(xy[j - 1])); ok.add(key(xy[j - 1]) + "|" + key(p)); } });
    if (id.size !== N + 1 + m.forks.reduce((a, f) => a + f.b - f.a - 1, 0)) fail("重疊");
    for (const [x, y] of id.values()) for (const [dx, dy] of [[1, 0], [0, 1]]) { const q = [x + dx, y + dy] + ""; if (id.has(q) && !ok.has([x, y] + "|" + q)) fail("貼著自己"); }
  }
  console.log(`地圖 ${M} 張：格子不同的 ${seen.size} 張、路線形狀不同的 ${shapes.size} 張、場景組合 ${combo.size} 種；違反限制：`, Object.keys(bad).length ? bad : "無"); }
// 逐格入帳：每一步的現金變化加起來要等於這次擲骰的現金變化
{ const s = G.newGame(C, 9); let ok = true;
  while (!s.over) { const c = s.cash, r = G.roll(s, C, Q); if (!r.seized && Math.abs(r.pays.reduce((a, p) => a + p.c, 0) - (s.cash - c)) > 1e-6) ok = false; while (s.pending) G.choose(s, C, s.pending.opts.find((o) => !o.off).id, Q); }
  console.log("逐格入帳總和等於現金變化：", ok); }
// 史實開局：行情每局相同且等於真實數字；大事件與標題都出現一次、時間正確；存檔續玩結果一樣；資料引用的卡片都存在
{ const R = G.edition(C0, H, "real"), bad = {}, fail = (k) => (bad[k] = (bad[k] || 0) + 1), N = R.rules.len, mul = (k, a, b) => H.q[k].slice(a, b).reduce((x, y) => x * y, 1);
  if (Object.values(H.q).some((v) => v.length !== N * 2)) fail("季數");
  for (const [k, a, b, want] of [["sp", 11, 12, -0.23], ["sp", 61, 71, -0.46], ["ndx", 61, 71, -0.74], ["sp", 91, 97, -0.48], ["sp", 140, 141, -0.2], ["sp", 148, 151, -0.25]]) if (Math.abs(mul(k, a, b) - 1 - want) > 0.01) fail(`${k} ${a} 季跌幅`);
  for (const e of [...H.events, ...H.news]) { if (!e.src?.length) fail("沒有來源"); const y = +(e.when || e.text).match(/\d{4}/)[0]; if (y !== G.yearAt(R, e.at) && !(e.id === "tw1" && y === 1990)) fail(`年份不合：${e.name || e.text}`); }
  for (const [k, o] of [["assets", H.cards.assets], ["wants", H.cards.wants], ["shocks", H.cards.shocks]]) for (const id in o) if (!C0[k].some((x) => x.id === id)) fail(`沒有這張卡：${id}`);
  const play = (seed, reload) => { let s = G.newGame(R, seed, "real"); const ev = [], nw = []; s.cash = 1e12;
    while (!s.over) { s.base = 1e8; s.card = 0; if (reload) s = JSON.parse(JSON.stringify(s)); const r = G.roll(s, R, Q); nw.push(...r.news.filter((n) => n.src).map((n) => n.text));
      while (s.pending) { const p = s.pending; if (p.card.when) ev.push(p.card.id); if (reload) s = JSON.parse(JSON.stringify(s)); G.choose(s, R, (p.opts.find((o) => ["stay", "skip", "no"].includes(o.id)) || on(p)[0]).id, Q); } }
    return { s, ev, nw }; };
  let done = 0;
  for (let i = 1; i <= 300; i++) { const { s, ev, nw } = play(i); if (s.steps < N) continue;
    if (s.q !== N * 2 || Math.abs(s.sh.lv / mul("sp", 0, 160) - 1) > 1e-9) fail("行情沒跑完"); const x = s.px.index; if (Math.abs((x.value * x.sp) / R.assets.find((a) => a.id === "index").value / s.sh.lv - 1) > 1e-9) fail("指數基金不等於 S&P 500");
    if (ev.join() !== H.events.map((e) => e.id).join()) fail("大事件"); done++; if (nw.length < H.news.length - 3 || nw.join() !== H.news.slice(0, nw.length).map((n) => n.text).join()) fail("標題");  // 最後一次擲骰就退休，那幾格的標題不會顯示
    if (i < 30 && JSON.stringify(play(i, true).s) !== JSON.stringify(s)) fail("存檔續玩"); }
  console.log("史實開局檢查：", Object.keys(bad).length ? bad : `無問題（走完 ${done} 局）`); }
// 第一世（注定破產的序章）：窮舉全部選項，每一條路都要破產、賣光後仍欠錢、2009 年以前不會結束、離自由只差一點但到不了；存檔續玩結果一樣
{ const F = G.edition(C0, H, "first"), bad = {}, fail = (k) => (bad[k] = (bad[k] || 0) + 1), left = []; let top = 0;
  const go = (s, n) => {
    top = Math.max(top, G.progress(s, F));
    if (s.over) { if (s.over !== "bust" || n !== F.hist.first.events.length) fail("提早結束"); if (s.first.left < 1e6) fail("欠太少"); left.push(s.first.left); return; }
    G.roll(s, F, Q); const p = s.pending; if (p?.card.id !== F.hist.first.events[n].id) return fail("事件順序"); top = Math.max(top, G.progress(s, F));
    if (p.card.call && p.pledge.ratio >= F.hist.first.call) fail("沒有追繳"); if (G.sell(s, F, "bank")) fail("可以自己賣");
    for (const o of on(p)) { const z = JSON.parse(JSON.stringify(s)), r = G.choose(z, F, o.id, Q); if (/NaN|undefined|\{/.test(p.card.desc + o.label + (o.sub || "") + r.text)) fail("文字沒填好"); go(z, n + 1); } };
  const s0 = G.firstLife(F), p0 = G.progress(s0, F); if (p0 < 0.85 || p0 > 0.95) fail("起始進度"); go(s0, 0); if (top >= 1) fail("自由了");
  console.log(`第一世檢查（${left.length} 種選法全部走過）：`, Object.keys(bad).length ? bad : `無問題；起始進度 ${Math.round(p0 * 100)}%、最高 ${(top * 100).toFixed(1)}%，最後欠 ${G.fmt(Math.min(...left))}～${G.fmt(Math.max(...left))} 元`);
  // 幸運局（隱藏選項）：沒選隱藏選項的路照樣破產；選了的每一條路都撐到 2009 年 3 月、淨資產大於 0、沒有卡債；伺服器重玩結果一樣
  const X = F.hist.first.escape, safe = [], lost = [], bad2 = {}, no = (k) => (bad2[k] = (bad2[k] || 0) + 1);
  const walk = (s, acts) => {
    if (s.over) { const r = G.replayFirst(F, { lucky: true, acts }); if (!r || r.end !== s.end) no("重玩對不上");
      if (s.end === "escape") { if (!s.first.out || s.first.worth <= 0 || s.card > 0 || s.steps !== F.hist.first.end) no("躲過了但撐不住"); safe.push(s.first.worth); if (G.feats(s, F).join() !== "first:escape") no("成就代號"); }
      else { if (s.first.out) no("選了還是破產"); if (s.first.left < 1e6) no("欠太少"); lost.push(s.first.left); } return; }
    G.roll(s, F, Q); const p = s.pending, n = p.opts.filter((o) => o.id === X.opt.id).length;
    if (n !== (!s.first.out && p.card.id === X.at ? 1 : 0)) no("隱藏選項出現的位置");
    for (const o of on(p)) { const z = JSON.parse(JSON.stringify(s)), r = G.choose(z, F, o.id, Q); if (/NaN|undefined|\{/.test(p.card.desc + o.label + (o.sub || "") + r.text)) no("文字沒填好"); walk(z, [...acts, "r", "c" + o.id]); } };
  walk(G.firstLife(F, true), []);
  if (!safe.length) no("沒有躲過的路"); if (G.replayFirst(F, { lucky: false, acts: ["r", "cexit"] })) no("一般局也能選隱藏選項");
  console.log(`第一世幸運局（躲過 ${safe.length} 種、破產 ${lost.length} 種）：`, Object.keys(bad2).length ? bad2 : `無問題；躲過的人最後有 ${G.fmt(Math.min(...safe))}～${G.fmt(Math.max(...safe))} 元`); }
// 理財挑戰：用適合的玩法各跑一輪，成功率要在 8%～65%（做得到，但不是隨便玩就過）；再逐一檢查每種動作有沒有被正確記錄
{ const n = Math.min(N, 3000), PLAN = { hold: ["real", SOLID, "add"], index: ["normal", ["index"], "add"], broke: ["hard", SOLID, "stay", "broke"], nocard: ["hard", SOLID, "stay"], basket: ["real", SOLID, "add"], beat: ["real", SOLID, "add"] }, bad = [], rate = [];
  for (const c of C0.challenges) { const [m, ids, w, birth] = PLAN[c.id], R = G.edition(C0, H, m), bs = C0.births.filter((b) => b.mode === m); let ok = 0;
    for (let i = 0; i < n; i++) { const s = G.newGame(R, i * 7919 + 13, m, { birth: birth || bs[i % bs.length].id });
      while (!s.over) { G.roll(s, R, Q); while (s.pending) { const p = s.pending, o = on(p), add = p.opts.find((z) => z.id === "add");
        const id = p.t === "opp" ? pickOpp(ids, true)(s, p) : p.t === "want" ? wise(s, p) : p.t === "fork" ? road(p, {}) : p.t === "spot" ? spot(p, {}) : p.t === "quiz" ? (p.card.a ? "yes" : "no") : p.t === "slump" ? "part" : p.t === "repay" ? "pay" : p.t === "world" ? (w === "add" && p.card.act === "crash" && add && !add.off && ids.includes(add.a) ? "add" : has(p, "no") ? "no" : "stay") : "ok";
        G.choose(s, R, o.some((z) => z.id === id) ? id : p.t === "world" ? o[0].id : o.at(-1).id, Q); } }
      ok += G.challenges(s, R).find((x) => x.id === c.id).ok; }
    const k = (100 * ok) / n; rate.push(`${c.name} ${k.toFixed(1)}%`); if (k < 8 || k > 65) bad.push(`${c.name}成功率`); }
  const P = (t, o, card = {}, x = {}) => ({ t, card: { id: "bank", name: "測試", ...card }, opts: [{ id: "go", ...o }], hit: [], ...x });
  const test = (name, want, f, m = "normal") => { const R = G.edition(C0, H, m), s = G.newGame(R, 5, m, { birth: C0.births.find((b) => b.mode === m).id }); s.cash = 1e6; f(s, R); const got = JSON.stringify(s.ch); if (got !== JSON.stringify(want)) bad.push(`${name}：${got}`); };
  const Z = (owe, sold, buy) => ({ owe, sold, buy }), pick = (s, R, p) => { p.opts[0].id = p.pick || p.opts[0].id; s.pending = p; G.choose(s, R, p.opts[0].id, Q); }, hold = (s) => (s.assets.bank = { n: 4, cost: 4e4, loan: 0 });
  test("買進", Z(0, 0, ["bank"]), (s, R) => pick(s, R, { ...P("opp", { n: 2 }), price: 100, pick: "max" }));
  test("借錢買", Z(1, 0, ["bank"]), (s, R) => pick(s, R, { ...P("opp", { n: 2 }), price: 100, pick: "debt" }));
  test("意外刷卡", Z(1, 0, []), (s, R) => { s.cash = 10; pick(s, R, { ...P("shock", {}, { id: "x", cost: 5000 }), pick: "ok" }); });
  test("意外用現金", Z(0, 0, []), (s, R) => pick(s, R, { ...P("shock", {}, { id: "x", cost: 5000 }), pick: "ok" }));
  test("分期不算卡債", Z(0, 0, []), (s, R) => pick(s, R, { ...P("want", {}, { pay: 100, months: 12, cost: 1000, joy: 1 }), pick: "loan" }));
  test("主動賣", Z(0, 1, []), (s, R) => { hold(s); G.sell(s, R, "bank", true); });
  test("大事件賣", Z(0, 1, []), (s, R) => { hold(s); pick(s, R, { ...P("world", { ids: ["bank"] }), pick: "sell" }); });
  test("大事件加碼", Z(0, 0, ["index"]), (s, R) => pick(s, R, { ...P("world", { a: "index", n: 1, label: "加碼" }), pick: "add" }));
  test("合買台股", Z(0, 0, ["bet"]), (s, R) => pick(s, R, { ...P("world", { amt: 1000 }), pick: "in" }), "real");
  test("賣資產還債", Z(0, 1, []), (s, R) => { hold(s); s.card = 1000; pick(s, R, { ...P("repay", {}), pick: "sell" }); });
  test("銀行強制賣", Z(0, 1, []), (s, R) => { hold(s); s.cash = 0; s.card = R.rules.bustDebt + 1; pick(s, R, { ...P("market", {}), pick: "ok" }); });
  { const s = G.newGame(C0, 5, "hard", { birth: "family" }); if (!s.card || s.ch.owe || G.challenges(s, C0).find((x) => x.id === "nocard").dead) bad.push("開局自帶的卡債被算進去"); delete s.ch; if (G.challenges(s, C0).length) bad.push("舊存檔不該算挑戰"); s.over = "win"; s.end = "free"; if (!G.nextGoal(s, C0, { best: {}, ends: [] }).text) bad.push("舊存檔沒有下一個目標"); }
  for (let i = 0; i < 200; i++) if (!G.deal(C0, "hard", [], i, "broke").some((x) => x.birth === "broke")) { bad.push("沒有發到指定的身世"); break; }
  console.log(`理財挑戰檢查（${n} 局）：${rate.join("、")}；`, bad.length ? bad : "無問題"); }
// 和朋友比選擇：隨機玩 1,000 局，分享代碼壓縮再讀回要完全一樣、每個走過的歷史關頭都有記到；亂改代碼不會出錯；「後來」的漲跌和季資料另外算的相同
{ const R = G.edition(C0, H, "real"), ev = G.moments(R), bs = C0.births.filter((b) => b.mode === "real"), bad = {}, fail = (k) => (bad[k] = (bad[k] || 0) + 1), seen = {}, names = ["", "小明", "名字超過八個字會被截斷", "<b>x</b>"]; let code, far = 0;
  for (let i = 0; i < 1000; i++) { const s = G.newGame(R, i * 31 + 7, "real", { birth: bs[i % bs.length].id }); let x = i + 1; const r = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    while (!s.over) { G.roll(s, R, Q); while (s.pending) { const o = on(s.pending), sk = i % 10 === 0 && s.pending.t === "opp" && o.find((y) => y.id === "skip"); G.choose(s, R, (sk || o[Math.floor(r() * o.length)]).id, Q); } }  // 每 10 局有 1 局不買機會卡：大事件時手上沒有股票的選法（先觀望、買進）才遇得到
    code = G.packRun(s, R, names[i % 4]); const q = G.readRun(code, R), want = ev.filter((e) => s.hs[e.id]).map((e) => e.id + s.hs[e.id]).join();
    if (!q || ev.filter((e) => q.pick[e.id]).map((e) => e.id + q.pick[e.id]).join() !== want || q.birth !== s.birth || q.end !== s.end || q.name !== G.cleanName(names[i % 4])) fail("代碼來回不一致");
    for (const e of ev) { if (e.at < s.steps && !s.hs[e.id]) fail("漏記 " + e.id); if (s.hs[e.id]) (seen[e.id] ||= new Set()).add(s.hs[e.id]); }
    for (let k = 0; k < 20; k++) { const t = [...code]; t[Math.floor(r() * t.length)] = String.fromCharCode(33 + Math.floor(r() * 90)); const z = G.readRun((k % 4 ? t : t.slice(0, Math.floor(r() * t.length))).join(""), R); if (z && [...z.name].length > 8) fail("名字太長"); far++; } }
  for (const e of ev) { const need = e.bet ? "io" : (e.act ? "hnsab" : "k") + (e.lay ? "pw" : ""); if ([...need].some((c) => !seen[e.id]?.has(c))) fail("沒遇到所有選擇 " + e.id); }
  for (const [id, k, a, b] of [["c87", "sp", 12, 24], ["dot1", "ndx", 60, 72], ["dot2", "ndx", 64, 76], ["hs", "house", 86, 106], ["leh", "sp", 96, 108], ["cov", "sp", 141, 153], ["inf", "sp", 150, 160]]) { let v = 1; for (let i = a; i < b; i++) v *= H.q[k][i]; if (!G.aftermath(R, ev.find((e) => e.id === id)).includes(`${v < 1 ? "跌" : "漲"}了 ${Math.round(Math.abs(v - 1) * 100)}%`)) fail("後來的漲跌 " + id); }
  console.log(`和朋友比選擇檢查（${ev.length} 個關頭、亂改 ${far} 次）：`, Object.keys(bad).length ? bad : "無問題"); }
// 排行榜重玩：三種開局各 1,000 局，隨機選選項、偶爾賣股，記下的操作用 replay() 重跑要得到完全相同的狀態；改掉任一步就不能得到同樣的結果（伺服器 worker/ 靠這個驗證名次）
{ let bad = 0, most = 0, same = 0, n = 0, r0 = 11; const r = () => ((r0 = (r0 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (const m of ["normal", "hard", "real"]) { const R = G.edition(C0, H, m);
    for (let i = 0; i < 1000; i++, n++) {
      const seed = (r() * 2 ** 31) | 0, life = G.deal(R, m, ["work", "early", "bust"], seed)[i % 3], s = G.newGame(R, seed, m, life); s.rec = { seed, mode: m, life, acts: [] };
      while (!s.over) { if (r() < 0.05 && G.held(s).length) { const [id, h] = G.held(s)[0], half = h.n > 1 && r() < 0.5; if (G.sell(s, R, id, half)) G.logAct(s, (half ? "h" : "s") + id); }
        G.roll(s, R, Q); G.logAct(s, "r"); while (s.pending) { const o = on(s.pending), id = o[Math.floor(r() * o.length)].id; G.choose(s, R, id, Q); G.logAct(s, "c" + id); } }
      most = Math.max(most, s.rec.acts.length); const { rec, ...a } = s, z = G.replay(R, Q, rec); if (!z || JSON.stringify(z) !== JSON.stringify(a)) bad++;
      const t = [...rec.acts], k = Math.floor(r() * t.length); t[k] = t[k] === "r" ? "cskip" : "r"; const y = G.replay(R, Q, { ...rec, acts: t }); if (y && JSON.stringify(y) === JSON.stringify(a)) same++; } }
  console.log(`排行榜重玩檢查（${n} 局，最多 ${most} 個操作，上限 ${G.ACT_MAX}）：`, bad || same || most > G.ACT_MAX / 2 ? { 重玩不同: bad, 改過仍相同: same } : "無問題"); }

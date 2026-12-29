// 塔防版冒煙測試：Playwright＋假時鐘，第一次玩，從封面、序章、教學一路打贏每一關到每章的結局；再把每種建築和升級都點一遍、輸一局、續玩、舊存檔升級、圖鑑、設定。
// 用法：node td-smoke.mjs [網址] [截圖資料夾] [寬x高]；網址預設 http://127.0.0.1:8797/raven-td.html
import { chromium } from "playwright";
import * as M from "./td-players.mjs";
import * as R from "../web/raven-td-rules.js";
import { LEVELS, CFG, stars as starsOf } from "../web/raven-td-rules.js";
const URL_ = process.argv[2] || "http://127.0.0.1:8797/raven-td.html", SHOT = process.argv[3], [W, H] = (process.argv[4] || "390x844").split("x").map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [], bad = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.clock.install();
const shots = new Set();
const shot = async (n) => {
  if (shots.has(n)) return; shots.add(n);
  await page.evaluate(() => Promise.allSettled([...document.querySelectorAll(".land")].flatMap((e) => e.getAnimations().map((x) => x.finished))));  // 等換章的捲動結束
  const p = await page.evaluate(() => { const out = [], dlg = document.querySelector("dialog[open]"), b = (e) => e.getBoundingClientRect(), rv = b(document.getElementById("rv"));
    if (document.documentElement.scrollWidth > innerWidth) out.push("橫向捲動");
    for (const e of (dlg || document).querySelectorAll("button")) { const r = b(e); if (!r.width) continue; const n = e.getAttribute("aria-label") || e.innerText;
      if (r.left < rv.left - 1 || r.right > rv.right + 1 || (!dlg && r.bottom > innerHeight + 1)) out.push("超出畫面 " + n);
      if ((r.height < 43.5 || r.width < 43.5) && e.id !== "cm") out.push(`太小 ${n} ${r.width}×${r.height}`); if (e.scrollWidth > e.clientWidth + 1) out.push("字被切 " + n); }
    const note = document.getElementById("note"); if (note.scrollWidth > note.clientWidth + 1 || note.scrollHeight > note.clientHeight + 1) out.push("提示被切 " + note.innerText);
    const s = [...document.querySelectorAll(".slot")].map(b), hit = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
    s.forEach((a, i) => { s.slice(i + 1).forEach((c) => { if (hit(a, c)) out.push("空地重疊 " + i); }); for (const r of document.querySelectorAll(".road")) if (hit(a, b(r))) out.push("路牌壓到空地 " + i); });
    const pop = document.getElementById("pop"), sel = document.querySelector(".slot.sel"); const nodes = [...document.querySelectorAll(".node")].map(b), cap = document.querySelector("#intro .cap"); nodes.forEach((a, i) => nodes.slice(i + 1).forEach((c) => { if (hit(a, c)) out.push("關卡節點重疊 " + i); })); if (cap && (b(cap).bottom > innerHeight + 1 || cap.scrollHeight > cap.clientHeight + 1)) out.push("說明文字超出畫面"); const pic = document.querySelector("#intro canvas"); if (pic && b(pic).height < 150) out.push("圖太矮 " + b(pic).height);
    if (pop && hit(b(pop), b(sel))) out.push("選單蓋住選到的空地");
    const chart = document.querySelector(".world .pic"), signs = [...document.querySelectorAll(".sign")].map(b).filter((r) => r.width); if (chart) { const t = b(document.querySelector(".tabs")); if (Math.abs(t.right - b(chart).right) > 2 || Math.abs(t.bottom - b(chart).top) > 2) out.push("章節分頁沒貼在地圖上緣"); if (!signs.length === innerWidth >= 1000) out.push("地圖路牌該有沒有或不該有"); if (signs.some((r) => nodes.some((c) => c.width && hit(r, c)))) out.push("路牌壓到關卡"); if (document.querySelector(".ghost")) out.push("換章後舊地圖沒拿掉"); }
    // 桌面（1000px 以上）：地圖佔滿左邊、右欄 400px，選單不蓋住地圖、不用捲動
    if (innerWidth >= 1000 && !document.getElementById("intro")) { const m = b(document.getElementById("map")), h = document.getElementById("shop"), x = b(document.querySelector(".rv-site")); if (Math.abs(m.width - (innerWidth - 400)) > 2 || Math.abs(m.bottom - innerHeight) > 2 || Math.abs(m.top - x.bottom) > 2) out.push(`地圖沒佔滿左邊 ${m.width}×${m.height}`);
      if (pop && hit(b(pop), m)) out.push("選單蓋住地圖"); if (h.scrollHeight > h.clientHeight + 1) out.push("右欄要捲動"); if (dlg && (b(dlg).left < m.right - 2 || (dlg.className !== "codex" && dlg.scrollHeight > dlg.clientHeight + 1))) out.push("抽屜不在右欄或要捲動"); }
    return out; });
  if (p.length) bad.push(`${n}：${p.join("；")}`);
  if (SHOT) await page.screenshot({ path: `${SHOT}/${W}-${n}.png` });
};
const st = () => page.evaluate(() => { const q = (x) => document.querySelector(x), g = q("#dlg"), save = JSON.parse(localStorage.getItem("sv.raven-td") || "null");
  return { dlg: g.open ? g.className + "|" + g.innerText : "", intro: q("#intro")?.className || "", cap: q("#intro .cap")?.innerText || "", spot: q("#spot")?.dataset.k || "", tip: q("#spot .tip")?.innerText || "", run: !!q("[data-act=pause]"), year: parseInt(q("#year").textContent.slice(2)) || 0, money: parseInt(q("#money")?.textContent), save }; });
let saved = false, taps = 0, chars = 0, first = null, speedOk = false; const spots = [], told = [], read = new Set(), reading = (x) => { if (x && !read.has(x)) { read.add(x); chars += x.replace(/\s/g, "").length; } };
const click = (sel) => { taps++; return page.locator(sel).first().click({ timeout: 3000 }); }, tick = () => page.waitForTimeout(60);
const introOk = async (n) => { if (await page.evaluate(() => getComputedStyle(document.getElementById("intro")).opacity !== "1")) bad.push(`開場 ${n}：半透明，後面的畫面透出來`);
  if (W >= 1000 && await page.evaluate(() => { const c = document.querySelector("#intro canvas"); return Math.abs(c.clientWidth - (innerWidth - 400)) > 5 || Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.03; })) bad.push(`開場 ${n}：大圖沒佔滿左邊或變形`); };
/** 點空地 i，在選單裡選 k（種類多的時候要先選類別）。 */
async function pick(i, k, name) {
  await click(`.slot[data-i="${i}"]`); await shot(name); const kind = page.locator(`#pop [data-b="kind-${CFG[k]?.kind}"]`);
  if (CFG[k] && await kind.count()) { await kind.click(); taps++; await shot(`${name}-${CFG[k].kind}`); } await click(`#pop [data-b="${k}"]`);
}
/** 一路玩到回地圖（或 stop 說停）。lv 只用來取截圖名字。 */
async function game(lv, list, { stop, name = "L" + (lv + 1), then = "map" } = {}) {
  list = list.map((x) => [...x]); let rec = null, n = 0;
  for (let i = 0; i < 9000; i++) {
    const x = await st(); if (stop?.(x)) return rec; reading(x.dlg.replace(/^[^|]*\|/, "")); if (x.intro !== "world") reading(x.cap); reading(x.tip);
    if (x.dlg) {
      if (x.dlg.startsWith("lend")) { await shot(name + "-lend"); const k = list.findIndex((a) => a[0] === x.year && a[1] === "lend"), v = k < 0 ? -1 : list.splice(k, 1)[0][2]; await click(`#dlg [data-act="lend${v}"]`); await tick(); continue; }
      if (x.dlg.startsWith("loki")) { await shot(name + "-loki"); await click('#dlg [data-act="no"]'); continue; }
      rec = x.save.records.at(-1); await shot(name + "-end" + (rec.stars ? "" : "-lose")); await click(`#dlg [data-act="${then}"]`); await tick(); if (then === "again") return rec; continue;
    }
    if (x.intro === "world") return rec;
    if (x.intro) { await introOk(name + n); const id = x.intro === "cover" ? "cover" : "s" + String(told.length).padStart(2, "0") + "-" + (await page.locator("#intro .cap").getAttribute("data-pic")); if (x.intro === "story") told.push(x.cap); await shot(id); n++; await click(x.intro === "cover" ? "#intro .go" : "#intro .cap"); continue; }
    if (x.spot) {
      spots.push(x.spot); await shot("spot-" + x.spot);
      const w = await page.evaluate(() => { const b = (e) => e.getBoundingClientRect(), g = b(document.querySelector("#spot .ring")), t = b(document.querySelector("#spot .tip")), out = [];
        if (t.bottom > g.top && t.top < g.bottom) out.push("說明蓋住亮的地方"); if (t.top < 0 || t.bottom > innerHeight || t.left < 0 || t.right > innerWidth) out.push("說明超出畫面"); if (g.width < 20) out.push("亮的地方太小"); return out; });
      if (w.length) bad.push(`聚光燈 ${x.spot}：${w.join("；")}`);
      const r = await page.locator("#spot .ring").boundingBox();
      if (["slot", "granary", "up", "shift"].includes(x.spot)) { taps++; await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); if (x.spot === "up" || x.spot === "shift") { await shot("pop-" + x.spot); await page.keyboard.press("Escape"); } } else await click("#spot .tip");
      await tick(); continue;
    }
    if (x.run) {
      if (!first) first = { 點幾下: taps, 讀幾個字: chars };
      if (!speedOk && x.save.taught.includes("save")) { speedOk = true; const seen = []; for (let j = 0; j < 9; j++) { await click('[data-act="fast"]'); seen.push(parseInt((await page.locator('[data-act="fast"]').innerText()).replace(/\D/g, ""))); } if (seen.join() !== "2,3,4,5,1,2,3,4,5") errors.push("加速順序不對：" + seen); taps -= 9; }
      if (name === "lose" && !saved && await page.locator("#fx g[data-f]").count()) { const g = await page.evaluate(() => { const r = document.querySelector("#fx g[data-f]").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await shot("lose-run"); await page.mouse.click(g.x + g.width / 2, g.y + g.height / 2); await page.clock.fastForward(50); saved = true; if ((await st()).money >= x.money) errors.push("點意外沒有付現修好"); await shot("saved"); }
      if (await page.locator(".yarn").count()) await shot(`${name}-run${x.year}`);
      for (let j = 0; j < 10; j++) await page.clock.fastForward(100); continue;
    }
    // 年初：照清單蓋，錢不夠就等明年
    await shot(`${name}-plan${x.year}`);
    while (list[0]?.[0] === x.year) { const [, k, i, j] = list.shift(); if (k === "borrow" || k === "repay") { if (LEVELS[lv].cheap) { await click('#panel [data-act="notes"]'); await shot(name + "-notes"); await click(`#dlg [data-act="${k}-${i || ""}"]`); await tick(); await click('#dlg [data-act="x"]'); await tick(); continue; } await click(`#panel [data-act="${k}"]`); await shot(name + "-" + k); continue; }
      if (k === "learn" || k === "own") { await click(`#panel [data-act="${k}"]`); await shot(name + "-" + k); continue; }
      await pick(i, k, `${name}-pop${x.year}`); if (k === "move") { await shot(name + "-moving"); await click(`.slot[data-i="${j}"]`); } }
    await click('#panel [data-act="go"]');
  }
  throw new Error(name + " 沒玩完");
}
const seed = +(process.argv[5] || 55), stars = [], got = {};
await page.goto(URL_ + "?seed=" + seed); await page.waitForSelector("#intro");
M.setHard(false);
// 每關先用規則算好這個種子最好的打法，畫面上玩出來的星星要一樣
const ways = [4, 6, 9, 12, 20].flatMap((tau) => [2, 3].map((farms) => (log) => M.smart({ tau, farms, log }))).concat([1, 2, 3, 4, 5, 6].map((k) => (log) => { M.reseed(k); return M.casual({ slip: 0, log }); }));
const best = (i) => ways.map((way) => { const log = [], plan = way(log); return [starsOf(M.play(i, seed, (s) => { if (!i && s.year === 1 && !s.hard) M.act(s, ["granary", s.foes[0].road ? 2 : 0]); plan(s); }, false)), log]; /* 第 1 關的教學會先蓋一座 */ }).sort((a, b) => b[0] - a[0])[0];
const PLAN = LEVELS.map((_, i) => best(i));
for (let lv = 0; lv < LEVELS.length; lv++) {
  if (lv) { await shot("map" + lv); if (!(await page.locator("#intro .go").innerText()).includes(`第 ${lv + 1} 關`)) errors.push("地圖沒有預選新開的關卡"); await click("#intro .go"); }
  got[lv + 1] = [stars[lv] = (await game(lv, PLAN[lv][1])).stars, taps]; if (stars[lv] !== PLAN[lv][0]) errors.push(`第 ${lv + 1} 關：畫面 ${stars[lv]} 星、規則算 ${PLAN[lv][0]} 星`);
}
await shot("map-spring"); if (stars.some((n) => !n)) errors.push("照好的打法沒有贏：" + stars);
// 圖鑑、設定
const node = async (n) => { await click(`[data-ch="${Math.floor(n / 10)}"]`); await click(`.node[data-n="${n}"]`); };
await click('[data-ch="0"]'); await shot("map-ch1");
await click('#intro [data-act="codex"]'); await page.locator("#dlg summary").first().click(); await shot("codex"); if (await page.locator("#dlg .lockd").count()) errors.push("全部都過了，圖鑑還有鎖"); await click('#dlg [data-act="x"]'); await tick();
await click('#intro [data-act="set"]'); await shot("settings"); await click('#dlg [data-act="sound"]'); await tick(); if ((await st()).save.sound !== false) errors.push("聲音關不掉"); await click('#dlg [data-act="x"]'); await tick();
// 困難：第 1 關切過去玩一局，星星另外記；再切回普通
await node(0); await click('#intro [data-act="hard"]'); await shot("map-hard"); M.setHard(true);
const hard = best(0); await click("#intro .go"); await tick(); if (!(await st()).save.s.hard) errors.push("沒有進到困難");
const hr = await game(0, hard[1], { name: "hard" }), hs = (await st()).save; if (hr.stars !== hard[0] || hs.hard[0] !== hard[0]) errors.push(`困難：畫面 ${hr.stars} 星、存檔 ${hs.hard[0]}、規則算 ${hard[0]}`); if (hs.stars[0] < stars[0]) errors.push("困難蓋掉了普通的星星");
await node(0); await click('#intro [data-act="easy"]'); if ((await st()).save.mode) errors.push("切不回普通");
// 輸一局再重來；選單回地圖、接著玩、重新整理
await node(1); await click("#intro .go"); const lose = await game(1, [], { then: "again", name: "lose" }); if (lose.stars) errors.push("什麼都不蓋居然贏");
await game(1, PLAN[1][1], { name: "re", stop: (x) => x.year === 3 && !x.run && !x.intro && !x.dlg }); const m = (await st()).save.s;
await page.reload(); await page.waitForSelector(".slot"); await tick(); let y = await st(); if (y.year !== 3 || y.run || y.save.s.year !== m.year || y.save.s.money !== m.money) errors.push("重新整理沒有回到第 3 年年初");
await click("#menu"); await shot("menu"); await click('#dlg [data-act="home"]'); await page.waitForSelector(".world"); await tick(); await shot("map-mid"); if (!(await page.locator("#intro .go").innerText()).includes("第 3 年")) errors.push("地圖沒有接著玩"); await click("#intro .go"); await tick(); y = await st(); if (y.year !== 3) errors.push("接著玩不是第 3 年");
await click("#menu"); await click('#dlg [data-act="redo"]'); await page.waitForSelector(".slot"); await tick(); y = await st(); if (y.year !== 1 || y.save.s.level !== 1) errors.push("重來沒有回到這一關第 1 年");
// 每種建築、每個升級都蓋得到（直接給錢，在最後一關）
await page.evaluate((v) => { const k = "sv.raven-td", x = JSON.parse(localStorage.getItem(k)); x.s = v; localStorage.setItem(k, JSON.stringify(x)); }, Object.assign(R.newGame(9, seed), { year: 4, money: 300, cold: 6 })); await page.reload(); await page.waitForSelector(".slot"); await tick();
const lv9 = LEVELS[9], types = R.TYPES, spotFor = (t, used) => lv9.slots.findIndex((_, i) => !used.has(i) && lv9.roads.some((_, q) => [...Array(100).keys()].some((y) => R.sees(9, i, q, y, t)))), used = new Set();
for (const t of [...types].sort((a, b) => (CFG[b].kind === "insure") - (CFG[a].kind === "insure"))) { const i = spotFor(t, used); used.add(i); await pick(i, t, "all-" + t); if (CFG[t].up) await pick(i, "up", "all-up-" + t); const f = Object.keys(CFG[t].forks || {}); if (f.length) await pick(i, f[types.indexOf(t) % 2], "all-fork-" + t); const b = (await st()).save.s.slots[i]; if (b?.type !== t || (f.length && !b.fork)) errors.push("蓋不起來或升不了級：" + t); }
await shot("all-built"); await click('.slot[data-i="0"]'); await shot("all-own"); await page.keyboard.press("Escape");
// 上一版（五關）的存檔：星星照關卡代號對過去
await page.evaluate(() => localStorage.setItem("sv.raven-td", JSON.stringify({ records: [], taught: [], stars: [3, 2, 1, 0, 0], hard: [1, 0, 0, 0, 0], open: 3, seen: ["prologue", "open0", "open3"], story: true, s: { v: 5, phase: "plan" } }))); await page.reload(); await page.waitForSelector(".world"); await click('#intro [data-act="hard"]'); let q = (await st()).save;
if (q.stars.join() !== "3,2,0,1" + ",0".repeat(LEVELS.length - 4) || q.hard[0] !== 1 || q.open !== 5 || !q.seen.includes("open-wolf")) errors.push("上一版存檔沒對好：" + JSON.stringify([q.stars, q.hard, q.open, q.seen]));
// 十關版的存檔：打贏過大寒冬，第 11 關直接開
const ten = LEVELS.slice(0, 10).map((l) => l.id); await page.evaluate((ids) => localStorage.setItem("sv.raven-td", JSON.stringify({ records: [], taught: [], stars: Array(10).fill(2), hard: Array(10).fill(0), open: 9, seen: ["prologue"], ids })), ten); await page.reload(); await page.waitForSelector(".world"); await click('#intro [data-act="hard"]'); q = (await st()).save;
if (q.open !== 10 || q.stars.length !== LEVELS.length || q.hard.length !== LEVELS.length || !(await page.locator("#intro .go").innerText()).includes("第 11 關") || await page.locator("#intro .go").isDisabled()) errors.push("十關版存檔沒有開第 11 關：" + JSON.stringify([q.open, q.stars])); await shot("map-ch2-new");
// 舊版打完最後一關（二十關版…）：下一章的第一關直接開
for (const n of [20, 30, 40].filter((n) => n < LEVELS.length)) { await page.evaluate((ids) => localStorage.setItem("sv.raven-td", JSON.stringify({ records: [], taught: [], stars: ids.map(() => 2), hard: ids.map(() => 0), open: ids.length - 1, seen: ["prologue"], ids })), LEVELS.slice(0, n).map((l) => l.id)); await page.reload(); await page.waitForSelector(".world"); if (!(await page.locator("#intro .go").innerText()).includes(`第 ${n + 1} 關`) || await page.locator("#intro .go").isDisabled()) errors.push(`${n} 關版存檔沒有開第 ${n + 1} 關`); await shot("map-new" + n); }
// 更舊的存檔升級：紀錄留著，從封面重來
await page.evaluate(() => localStorage.setItem("sv.raven-td", JSON.stringify({ records: [{ stars: 2 }], taught: ["slot"], story: true, s: { v: 2, phase: "plan" } }))); await page.goto(URL_); await page.waitForSelector(".cover"); await click("#intro .go"); await click(".skip"); await page.waitForSelector(".story"); await click(".skip"); await page.waitForSelector("#spot"); y = await st(); if (y.save.records.length !== 1 || y.save.s.level !== 0) errors.push("舊存檔沒有升級好");
if (spots.filter((x) => x !== "fork").join() !==  /* 二選一的教學要有擴建過的建築才出現 */ "busy,slot,granary,save,shift,up,ranch,shed,insure,basket,ice,price,loan,deal,fair,idle,goal,age,cut,notes,sea,retire,tide,craft,swing,dud,lease,fog,rates,kid,climb") errors.push("教學順序不對：" + spots);
console.log({ "每關 [星, 累計點幾下]": JSON.stringify(got), 故事幾格: told.length, 開始前: first, 輸在第幾年: lose.year }); await browser.close();
if (bad.length) console.log("版面問題：\n" + bad.join("\n")); if (errors.length) console.log("錯誤：\n" + errors.join("\n"));
if (errors.length || bad.length) process.exit(1); console.log("通過");

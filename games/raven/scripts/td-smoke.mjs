// 塔防版冒煙測試：Playwright＋假時鐘，照清單蓋東西玩一局贏（第一次玩，含故事與教學），再什麼都不蓋輸一局。
// 用法：node td-smoke.mjs [網址] [截圖資料夾] [寬x高]；網址預設 http://127.0.0.1:8797/raven-td.html
import { chromium } from "playwright";
const URL_ = process.argv[2] || "http://127.0.0.1:8797/raven-td.html", SHOT = process.argv[3], [W, H] = (process.argv[4] || "390x844").split("x").map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [], bad = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.clock.install();
const shots = new Set();
const shot = async (n) => {
  if (shots.has(n)) return; shots.add(n);
  const p = await page.evaluate(() => { const out = [], dlg = document.querySelector("dialog[open]"), b = (e) => e.getBoundingClientRect(), rv = b(document.getElementById("rv"));
    if (document.documentElement.scrollWidth > innerWidth) out.push("橫向捲動");
    for (const e of (dlg || document).querySelectorAll("button")) { const r = b(e); if (!r.width) continue; const n = e.getAttribute("aria-label") || e.innerText;
      if (r.left < rv.left - 1 || r.right > rv.right + 1 || (!dlg && r.bottom > innerHeight + 1)) out.push("超出畫面 " + n);
      if ((r.height < 43.5 || r.width < 43.5) && e.id !== "cm") out.push(`太小 ${n} ${r.width}×${r.height}`); if (e.scrollWidth > e.clientWidth + 1) out.push("字被切 " + n); }
    const note = document.getElementById("note"); if (note.scrollWidth > note.clientWidth + 1 || note.scrollHeight > note.clientHeight + 1) out.push("提示被切 " + note.innerText);
    const s = [...document.querySelectorAll(".slot")].map(b), hit = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
    s.forEach((a, i) => { s.slice(i + 1).forEach((c) => { if (hit(a, c)) out.push("空地重疊 " + i); }); for (const r of document.querySelectorAll(".road")) if (hit(a, b(r))) out.push("路牌壓到空地 " + i); });
    const pop = document.getElementById("pop"), sel = document.querySelector(".slot.sel"); if (pop && hit(b(pop), b(sel))) out.push("選單蓋住選到的空地");
    // 桌面（1000px 以上）：地圖佔滿左邊、右欄 400px，選單不蓋住地圖、不用捲動
    if (innerWidth >= 1000 && !document.getElementById("intro")) { const m = b(document.getElementById("map")), h = document.getElementById("shop"), x = b(document.querySelector(".rv-site")); if (Math.abs(m.width - (innerWidth - 400)) > 2 || Math.abs(m.bottom - innerHeight) > 2 || Math.abs(m.top - x.bottom) > 2) out.push(`地圖沒佔滿左邊 ${m.width}×${m.height}`);
      if (pop && hit(b(pop), m)) out.push("選單蓋住地圖"); if (h.scrollHeight > h.clientHeight + 1) out.push("右欄要捲動"); if (dlg && (b(dlg).left < m.right - 2 || dlg.scrollHeight > dlg.clientHeight + 1)) out.push("抽屜不在右欄或要捲動"); }
    return out; });
  if (p.length) bad.push(`${n}：${p.join("；")}`);
  if (SHOT) await page.screenshot({ path: `${SHOT}/${W}-${n}.png` });
};
const st = () => page.evaluate(() => { const q = (x) => document.querySelector(x), g = q("#dlg"), save = JSON.parse(localStorage.getItem("sv.raven-td") || "null");
  return { dlg: g.open ? g.className + "|" + g.innerText : "", intro: q("#intro .cap")?.innerText || "", spot: q("#spot")?.dataset.k || "", tip: q("#spot .tip")?.innerText || "", run: !!q("[data-act=pause]"), year: parseInt(q("#year").textContent.slice(2)) || 0, money: parseInt(q("#money")?.textContent), save }; });
let taps = 0, chars = 0, first = null; const spots = [], read = new Set(), reading = (x) => { if (x && !read.has(x)) { read.add(x); chars += x.replace(/\s/g, "").length; } };
const click = (sel) => { taps++; return page.locator(sel).first().click({ timeout: 3000 }); };
const FROM = { ranch: 2, insure: 3, up: 4 };
async function game(name, list, reload) {
  let reloaded = false, sped = false; list = [...list];
  for (let i = 0; i < 6000; i++) {
    const x = await st(); reading(x.dlg.replace(/^[^|]*\|/, "")); reading(x.intro); reading(x.tip);
    if (x.dlg) {
      if (x.dlg.startsWith("loki")) { await shot("loki"); await click('#dlg [data-act="no"]'); continue; }
      const g = x.save.records.at(-1); await shot("end-" + name); await click('#dlg [data-act="again"]'); return g;
    }
    if (x.intro) { const n = await page.locator("#intro .on").count(); if (await page.evaluate(() => getComputedStyle(document.getElementById("intro")).opacity !== "1")) bad.push(`開場 ${n}：半透明，後面的畫面透出來`); if (W >= 1000 && await page.evaluate(() => { const c = document.querySelector("#intro canvas"); return Math.abs(c.clientWidth - (innerWidth - 400)) > 5 || Math.abs(c.width / c.height - c.clientWidth / c.clientHeight) > 0.03; })) bad.push(`開場 ${n}：大圖沒佔滿左邊或變形`); await shot("intro" + n); await click(n ? "#intro .cap" : "#intro .go"); continue; }
    if (x.spot) {
      spots.push(x.spot); await shot("spot-" + x.spot);
      const w = await page.evaluate(() => { const b = (e) => e.getBoundingClientRect(), g = b(document.querySelector("#spot .ring")), t = b(document.querySelector("#spot .tip")), out = [];
        if (t.bottom > g.top && t.top < g.bottom) out.push("說明蓋住亮的地方"); if (t.top < 0 || t.bottom > innerHeight || t.left < 0 || t.right > innerWidth) out.push("說明超出畫面"); if (g.width < 20) out.push("亮的地方太小"); return out; });
      if (w.length) bad.push(`聚光燈 ${x.spot}：${w.join("；")}`);
      const r = await page.locator("#spot .ring").boundingBox();
      if (["slot", "granary", "up"].includes(x.spot)) { taps++; await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); if (x.spot === "granary") list.shift(); if (x.spot === "up") { await shot("pop-up"); await page.keyboard.press("Escape"); } } else await click("#spot .tip");
      await page.waitForTimeout(80);
      continue;
    }
    if (x.run) {
      if (!first) first = { 點幾下: taps, 讀幾個字: chars };
      if (name === "贏") { await page.clock.runFor(4000); await shot("run" + x.year); }
      if (await page.locator(".yarn").count()) await shot("yarn" + x.year);
      if (reload && !reloaded && x.year === 3) { reloaded = true; const m = x.save.s.money; await page.reload(); await page.waitForSelector(".slot"); const y = await st(); if (y.year !== 3 || y.run || y.money !== m) errors.push("重新整理沒有回到第 3 年年初"); continue; }
      if (name === "輸" && !sped) { sped = true; const seen = []; for (let j = 0; j < 9; j++) { await click('[data-act="fast"]'); seen.push(parseInt((await page.locator('[data-act="fast"]').innerText()).replace(/\D/g, ""))); } if (seen.join() !== "2,3,4,5,1,2,3,4,5") errors.push("加速順序不對：" + seen); await shot("speed5"); }
      for (let j = 0; j < 10; j++) await page.clock.fastForward(100); continue;
    }
    // 年初：照清單蓋，錢不夠就等明年
    await shot("plan" + x.year); let k = 0;
    while (k < list.length) {
      const [t, slot] = list[k]; if (x.year < (FROM[t] || 1)) { k++; continue; }
      await click(`.slot[data-i="${slot}"]`); await shot(`pop${x.year}`); const b = page.locator(`#pop [data-b="${t}"]`); if (await b.isDisabled()) { await page.keyboard.press("Escape"); break; } await b.click(); taps++; list.splice(k, 1);
    }
    await shot("ready" + x.year); await click('#panel [data-act="go"]');
  }
  throw new Error(name + " 沒玩完");
}
await page.goto(URL_ + "?seed=" + (process.argv[5] || 5)); await page.waitForSelector("#intro");
const win = await game("贏", [["granary", 5], ["ranch", 7], ["ranch", 6], ["granary", 0], ["insure", 2], ["granary", 3], ["up", 5], ["up", 0], ["up", 3], ["granary", 4]]);
const winTaps = taps, lose = await game("輸", []);
await page.goto(URL_); await page.waitForSelector(".slot"); await game("續玩", [["granary", 5], ["granary", 0], ["granary", 2], ["granary", 3]], true);
if (!win.stars) errors.push("照好的打法沒有贏"); if (lose.stars) errors.push("什麼都不蓋居然贏");
if (spots.join() !== "slot,granary,ranch,insure,up") errors.push("教學順序不對：" + spots);
console.log({ 贏: [win.stars, win.house], 輸在第幾年: lose.year, 開始前: first, 整局點幾下: winTaps }); await browser.close();
if (bad.length) console.log("版面問題：\n" + bad.join("\n")); if (errors.length) console.log("錯誤：\n" + errors.join("\n"));
if (errors.length || bad.length) process.exit(1); console.log("通過");

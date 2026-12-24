// 冒煙測試：Playwright 用固定年表 A 玩完三局，時間用假時鐘快轉。console 不能有錯誤。
//   第 1 局：錢全放牛羊、忍住洛基 → 糧窖不夠、被迫賤賣，要播 R1；第 2 局：洛基亮了就賣一半，要播 R2；
//   第 3 局：每年先放糧窖再放牛羊，洛基不理它（等它自己消失），年度中重新整理要能接續。
// 用法：node smoke.mjs [網址] [截圖資料夾] [寬x高]；網址預設 http://127.0.0.1:8797/raven.html
import { chromium } from "playwright";
const URL_ = process.argv[2] || "http://127.0.0.1:8797/raven.html", SHOT = process.argv[3], [W, H] = (process.argv[4] || "390x844").split("x").map(Number);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [], bad = []; page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.clock.install();
const shots = new Set();
const shot = async (n) => {
  if (shots.has(n)) return; shots.add(n);
  const p = await page.evaluate(() => { const out = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push("橫向捲動");
    const dlg = document.querySelector("dialog[open]"), root = dlg || document;
    for (const b of root.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (!r.width) continue;
      if (r.left < -1 || r.right > innerWidth + 1 || (!dlg && r.bottom > innerHeight + 1)) out.push("超出畫面 " + (b.id || b.innerText));
      if (r.height < 43.5 && b.id !== "cm") out.push(`太小 ${b.id || b.innerText} ${r.height}`);
      if (b.scrollWidth > b.clientWidth + 1) out.push("字被切 " + b.innerText); }
    const p = document.getElementById("panel"), pr = p.getBoundingClientRect().right - 11; for (const e of p.querySelectorAll("button, small, p")) if (e.getBoundingClientRect().right > pr || e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push("超出面板 " + e.innerText); if (p.scrollHeight > p.clientHeight + 1) out.push(`面板溢出 ${p.scrollHeight}/${p.clientHeight}`);
    return out; });
  if (p.length) bad.push(`${n}：${p.join("；")}`);
  if (SHOT) await page.screenshot({ path: `${SHOT}/${W}-${n}.png` });
};
const st = () => page.evaluate(() => { const g = document.getElementById("dlg"), q = (x) => document.querySelector(x);
  return { dlg: g.open ? g.className + "|" + g.innerText : "", talk: q("#talk") ? q("#talk").className || "full" : "", playing: q("#rv").classList.contains("playing"), lit: !!q("#loki.lit"), year: q("#year").textContent, save: JSON.parse(localStorage.getItem("sv.raven") || "null") }; });
const click = (sel) => page.locator(sel).first().click({ timeout: 3000 });
const results = [];
async function game(name, { reserve, loki, reload }) {
  let reloaded = false, seen = { r1: 0, r2: 0, lit: 0, timeout: 0 };
  for (let i = 0; i < 1500; i++) {
    const x = await st();
    if (x.dlg) {
      if (x.dlg.startsWith("loki")) { await shot("loki"); await click(`#dlg [data-act="${loki}"]`); continue; }
      if (x.dlg.includes("這一年的重播")) { const k = x.dlg.includes("緊急預備金") ? "r1" : "r2"; seen[k]++; await page.waitForTimeout(1900); await shot("replay-" + k); await click("#dlg .go"); continue; }
      if (x.dlg.includes("第 2 關") && x.dlg.includes("結束")) { await shot("end-" + name); const g = x.save.records.at(-1); results.push({ name, ...seen, months: g.months, stars: g.stars, years: g.years.length }); if (g.years.length !== 10) errors.push("紀錄不是 10 年"); await Promise.all([page.waitForEvent("load"), click('#dlg [data-act="again"]')]); await page.waitForSelector("#panel .go"); return seen; }
      await shot(x.dlg.includes("年結束") ? "yearend" + (x.dlg.includes("糧窖不夠") ? "-forced" : "") : "legal"); await click("#dlg .go"); continue;
    }
    if (x.talk && !x.lit) { await shot("talk-" + x.talk + x.save.s.year); await page.locator("#talk .say").click(); continue; }
    if (x.playing) {
      if (x.lit) { if (!seen.litNow) { seen.lit++; seen.litNow = 1; await shot("lit"); } if (loki) { await click("#loki"); continue; } } else seen.litNow = 0;
      if (reload && !reloaded && x.save.s.year === 5) { await page.clock.runFor(6000); await shot("year"); reloaded = true; await page.reload(); await page.waitForSelector("dialog[open]"); const t = (await st()).dlg; if (!t.includes("你離開時") || !t.includes("第 5 年結束")) errors.push("重新整理沒有接續：" + t.slice(0, 80)); continue; }
      if (x.save.s.year === 3) await shot("year3");
      for (let j = 0; j < 4; j++) await page.clock.fastForward(100); continue;
    }
    // 布置
    if (await page.locator('[data-act="r+"]').count()) {
      await shot("layout" + x.save.s.year);
      for (const [a, n] of [["r5", 5e4], ["r+", 1]]) while ((await st()).save.s.reserve + n <= reserve && await page.locator(`[data-act="${a}"]:not(:disabled)`).count()) await click(`[data-act="${a}"]`);
      for (const a of ["h5", "h+"]) while (await page.locator(`[data-act="${a}"]:not(:disabled)`).count()) { await click(`[data-act="${a}"]`); if (await page.locator("#talk").count()) { await shot("talk-undo"); await page.locator("#talk .say").click(); } }
    }
    await shot("ready" + (x.save.s.year > 1 ? "" : "1")); await click('#panel [data-act="go"]');
  }
  throw new Error(name + " 沒玩完");
}
await page.goto(URL_ + "?table=A"); await page.waitForSelector("dialog[open]");
const a = await game("賤賣", { reserve: 0, loki: "no" }), b = await game("洛基賣一半", { reserve: 0, loki: "half" }), c = await game("平衡", { reserve: 150000, reload: true });
const c2 = (await st()).save.records.at(-1).years.some((y) => y.loki === "timeout");
if (!a.r1) errors.push("沒播 R1"); if (!b.r2) errors.push("沒播 R2"); if (!c2) errors.push("洛基沒有自己消失");
console.table(results); await browser.close();
if (bad.length) console.log("版面問題：\n" + bad.join("\n"));
if (errors.length || bad.length) { console.log("錯誤：\n" + errors.join("\n")); process.exit(1); }
console.log("通過");

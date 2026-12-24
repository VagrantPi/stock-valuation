// 冒煙測試：Playwright 用固定年表 A 玩完三局，時間用假時鐘快轉。console 不能有錯誤。
//   第 1 局：錢全放牛羊、忍住洛基 → 糧窖不夠、被迫賤賣，要播 R1；第 2 局：洛基亮了就賣一半，要播 R2；
//   結束時印出第一次玩「開始前要點幾下、讀幾個字」和整局點幾下。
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
  return { dlg: g.open ? g.className + "|" + g.innerText : "", intro: q("#intro") ? q("#intro .cap").innerText : "", spot: q("#spot")?.dataset.k || "", tip: q("#spot .tip")?.innerText || "", talk: q("#talk") ? q("#talk").className || "full" : "", said: q("#talk .say")?.innerText || "", playing: q("#rv").classList.contains("playing"), lit: !!q("#loki.lit"), year: q("#year").textContent, save: JSON.parse(localStorage.getItem("sv.raven") || "null") }; });
let taps = 0, chars = 0, first = null; const read = new Set(), reading = (x) => { if (x && !read.has(x)) { read.add(x); chars += x.replace(/\s/g, "").length; } };
const click = (sel) => { taps++; return page.locator(sel).first().click({ timeout: 3000 }); };
const results = [], introSeen = new Set(), spots = [];
async function game(name, { reserve, loki, reload }) {
  let reloaded = false, seen = { r1: 0, r2: 0, lit: 0, timeout: 0 };
  for (let i = 0; i < 1500; i++) {
    const x = await st(); reading(x.dlg.replace(/^[^|]*\|/, "")); reading(x.said); reading(x.intro); reading(x.tip);
    if (x.playing && !first) first = { 點幾下: taps, 讀幾個字: chars };
    if (x.dlg) {
      if (x.dlg.startsWith("loki")) { await shot("loki"); await click(`#dlg [data-act="${loki}"]`); continue; }
      if (x.dlg.startsWith("rp-")) { const k = x.dlg.startsWith("rp-R1") ? "r1" : "r2"; seen[k]++; await page.waitForTimeout(1900); await shot("replay-" + k); await click("#dlg .go"); continue; }
      if (x.dlg.includes("第 2 關") && x.dlg.includes("結束")) { await shot("end-" + name); const g = x.save.records.at(-1); results.push({ name, ...seen, months: g.months, stars: g.stars, years: g.years.length, 整局點幾下: taps }); taps = 0; if (g.years.length !== 10) errors.push("紀錄不是 10 年"); await Promise.all([page.waitForEvent("load"), click('#dlg [data-act="again"]')]); await page.waitForSelector("#rv.playing"); return seen; }
      await shot(x.dlg.includes("年結束") ? "yearend" + (x.dlg.includes("糧窖不夠") ? "-forced" : "") : "legal"); await click("#dlg .go"); continue;
    }
    if (x.intro) {
      const story = await page.locator("#intro.story").count(), n = story ? await page.locator("#intro .on").count() : 0; await shot("intro" + n);
      const over = await page.evaluate(() => { const c = document.querySelector("#intro .cap").getBoundingClientRect(), v = document.querySelector("#intro canvas"); return c.bottom > innerHeight + 1 || v.clientHeight < 180 || Math.abs(v.width / v.height - v.clientWidth / v.clientHeight) > 0.03; }); if (over) bad.push(`故事 ${n}：圖或字的版面不對`);
      await click(story ? "#intro .cap" : "#intro .go"); if (story) introSeen.add(n); continue;
    }
    if (x.spot) {
      spots.push(x.spot); await page.waitForTimeout(50); await shot("spot-" + x.spot);
      const w = await page.evaluate((k) => { const b = (e) => e.getBoundingClientRect(), g = b(document.querySelector("#spot .ring")), t = b(document.querySelector("#spot .tip")), o = document.querySelector({ hit: "#rv-tokens g", split: "#mix", lokiTip: "#loki" }[k]), out = [];
        if (!o) return ["找不到要看的東西"]; const x = b(o); if (x.left < g.left - 1 || x.right > g.right + 1 || x.top < g.top - 1 || x.bottom > g.bottom + 1) out.push("沒對準");
        if (t.bottom > g.top && t.top < g.bottom) out.push("說明蓋住亮的地方"); if (t.top < 0 || t.bottom > innerHeight || t.left < 0 || t.right > innerWidth) out.push("說明超出畫面");
        const hit = document.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2); if (k !== "hit" && !o.contains(hit)) out.push("亮的地方按不到"); return out; }, x.spot);
      if (w.length) bad.push(`聚光燈 ${x.spot}：${w.join("；")}`);
      if (x.spot !== "split") { await click("#spot .tip"); continue; }
      if (await page.evaluate(() => { const b = document.querySelector("#panel .go").getBoundingClientRect(); return !!document.elementFromPoint(b.left + 9, b.top + 9).closest("#panel"); })) bad.push("聚光燈：還沒拉就按得到開始");
    }
    if (x.talk && !x.lit) { await shot("talk-" + x.talk + x.save.s.year); taps++; await page.locator("#talk .say").click(); continue; }
    if (x.playing) {
      if (x.lit) { if (!seen.litNow) { seen.lit++; seen.litNow = 1; await shot("lit"); } if (loki) { await click("#loki"); continue; } } else seen.litNow = 0;
      if (reload && !reloaded && x.save.s.year === 5) { await page.clock.runFor(6000); await shot("year"); reloaded = true; await page.reload(); await page.waitForSelector("dialog[open]"); const t = (await st()).dlg; if (!t.includes("你離開時") || !t.includes("第 5 年結束")) errors.push("重新整理沒有接續：" + t.slice(0, 80)); continue; }
      if (x.save.s.year === 3) await shot("year3");
      for (let j = 0; j < 4; j++) await page.clock.fastForward(100); continue;
    }
    // 布置
    if (await page.locator("#mix").count()) {
      await shot("layout" + x.save.s.year);
      const max = +(await page.locator("#mix").getAttribute("max")), v = Math.max(0, Math.min(max, Math.ceil((reserve - x.save.s.reserve) / 1e4)));
      taps++; await page.locator("#mix").fill(String(v));
    }
    await shot("ready"); await click('#panel [data-act="go"]');
  }
  throw new Error(name + " 沒玩完");
}
await page.goto(URL_ + "?table=A"); await page.waitForSelector("#intro");
const a = await game("賤賣", { reserve: 0, loki: "no" }), b = await game("洛基賣一半", { reserve: 0, loki: "half" }), c = await game("平衡", { reserve: 150000, reload: true });
const c2 = (await st()).save.records.at(-1).years.some((y) => y.loki === "timeout");
if (introSeen.size !== 5) errors.push("故事不是五格"); if (spots.join() !== "hit,split,lokiTip") errors.push("教學不是三步各一次：" + spots);
if (!a.r1) errors.push("沒播 R1"); if (!b.r2) errors.push("沒播 R2"); if (!c2) errors.push("洛基沒有自己消失");
console.table(results); console.log("第一次玩，開始前：", first); await browser.close();
if (bad.length) console.log("版面問題：\n" + bad.join("\n"));
if (errors.length || bad.length) { console.log("錯誤：\n" + errors.join("\n")); process.exit(1); }
console.log("通過");

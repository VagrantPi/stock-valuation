// 冒煙測試：同意頁 → 序章 → 教學 5 關 → 三桌各一局 → 結局 → 圖鑑，另測停利單、超時、暫停、鍵盤、減少動態；console 不能有錯誤。
// 用法（repo 根目錄；先開 python3 web/server.py 8793。playwright 不在本專案，用 NODE_PATH 指過去）：
//   NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [VW, VH] = (process.argv[4] || "375x548").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], need = (ok, t) => { if (!ok) throw new Error(t); }, browser = await chromium.launch(); let page, tag = "";

/** speed：把頁面的時鐘調快幾倍，流程一樣走，只是等比較短。 */
async function open(t, { save = null, speed = 8, still = false, q = "", w = VW, h = VH } = {}) {
  tag = t; if (process.env.V) console.log("·", t); await page?.context().close();
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721, reducedMotion: still ? "reduce" : "no-preference" });
  page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript(([s, k]) => {
    if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s);
    const now = performance.now.bind(performance), iv = window.setInterval, to = window.setTimeout;
    performance.now = () => now() * k; window.setInterval = (f, ms) => iv(f, ms / k); window.setTimeout = (f, ms) => to(f, ms / k);
  }, [save && JSON.stringify(save), speed]);
  await page.goto(URL_ + q);
  for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();  // 本機的小伺服器偶爾會斷線，重載就好
}
const SEEN = (o = {}) => ({ v: 1, ok: true, pro: true, tut: [1, 1, 1, 1, 1], hints: Array.from({ length: 20 }, (_, i) => "HT" + String(i + 1).padStart(2, "0")).concat("HT20b"), end: true, ...o });
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble")));
const vis = (s) => page.locator(s).isVisible(), scr = () => page.evaluate(() => document.body.dataset.scr);
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };
const tap = (s) => page.click(s), btn = (t) => page.locator("#sheet .btn", { hasText: t }).first().click();
/** 畫面沒有橫向溢出，牌桌不用捲動、按鈕都在畫面裡。 */
async function fits(n) {
  const r = await page.evaluate(() => { const s = document.querySelector(`#s-${document.body.dataset.scr}`), H = document.querySelector("#bb").getBoundingClientRect(), out = []; if (!s) return out;
    if (document.documentElement.scrollWidth > innerWidth) out.push("整頁橫向溢出"); if (s.scrollWidth > s.clientWidth + 1) out.push("區塊橫向溢出 " + (s.scrollWidth - s.clientWidth));
    if (s.id === "s-play") { if (s.scrollHeight > s.clientHeight + 1) out.push("牌桌要捲動 " + (s.scrollHeight - s.clientHeight)); for (const e of s.querySelectorAll("#t-haz button, .seat, .seat span, .m2, .disc, .money .m3 div")) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(`${e.id || e.className} 字超出 ${e.scrollWidth - e.clientWidth}：${e.textContent.slice(0, 20)}`); const c = [...s.querySelectorAll("#t-cards .bc")].at(-1)?.getBoundingClientRect(), rd = s.querySelector("#t-road").getBoundingClientRect(); if (c && c.bottom > rd.bottom + 1) out.push("最新的牌被切掉"); }
    const d = document.scrollingElement, bb = document.querySelector("#bb"); if (d.scrollHeight > innerHeight + 1 || d.scrollTop) out.push(`整頁可以上下捲 ${d.scrollHeight - innerHeight}／${d.scrollTop}`); if (bb.scrollTop || bb.scrollHeight > bb.clientHeight + 1) out.push(`主畫面被捲動 ${bb.scrollTop}／${bb.scrollHeight - bb.clientHeight}`);
    if (H.right > innerWidth + 1) out.push("主畫面超出"); return out; });
  for (const x of r) errors.push(`${tag} ${n}: ${x}`); if (process.env.V && r.length) console.log(tag, n, r.join("；"));
}
/** 一直做到離開牌桌：decide(第幾張) 回傳 true＝出場。 */
async function wave(decide, { until = "settle", key = false, name = "" } = {}) {
  let n = 0;
  for (let i = 0, t0 = Date.now(); Date.now() - t0 < 60000; i++) {
    if ((await scr()) === until && !(await vis("#cover"))) return n;
    if (await vis("#cover")) { if (name && n < 9) await shot(`${name}-say${i}`); await page.locator("#cover").click({ timeout: 800, position: { x: 8, y: 60 } }).catch(() => {}); continue; }
    if (await page.locator("#sheet:has-text('還在嗎')").isVisible()) { await btn("繼續"); continue; }
    if ((await scr()) !== "play") { await page.waitForTimeout(20); continue; }
    if (await vis("#t-next")) { await fits("next"); await tap("#t-next"); continue; }
    if (await vis("#t-hold") && await page.locator("#t-hold").isEnabled()) {
      if (await page.locator("#yan").isVisible() && (await page.locator("#yan-t").textContent()).includes("點警訊格")) { await tap("#t-haz button"); await btn("知道了"); continue; }
      n++; await fits(`第${n}張`); if (name) await shot(`${name}-${n}`);
      const out = decide(n) && await page.locator("#t-exit").isEnabled();
      if (key) await page.keyboard.press(out ? "ArrowRight" : "ArrowLeft"); else await tap(out ? "#t-exit" : "#t-hold").catch(() => {});
      await page.waitForTimeout(30); continue;
    }
    if (await page.locator("#yan").isVisible() && (await page.locator("#yan-t").textContent()).includes("點警訊格")) { await shot(`${name}-haz`); await tap("#t-haz button"); await btn("知道了"); continue; }
    if (await vis("#t-skip")) { await tap("#t-skip").catch(() => {}); }
    await page.waitForTimeout(25);
  }
  throw new Error(`${tag}: 牌桌卡住（${await scr()}）`);
}
const covers = async () => { await page.waitForTimeout(40); while (await vis("#cover")) { await page.locator("#cover").click({ timeout: 800, position: { x: 8, y: 60 } }).catch(() => {}); await page.waitForTimeout(30); } };
async function battle(tb, decide, o = {}) {
  await tap(`[data-t="${tb}"]`);
  for (let w = 0; w < 5; w++) {
    await page.waitForSelector("#o-go"); await covers(); await fits("波開場"); if (o.name) await shot(`${o.name}-open${w + 1}`);
    if (o.stop) { await tap(`[data-v="${o.stop}"]`); need((await page.locator(".schip.on").textContent()).includes(o.stop), "停利單沒選到"); }
    await tap("#o-go"); await wave(decide, { ...o, name: o.name && `${o.name}-w${w + 1}` }); await covers(); await fits("結算"); if (o.name) await shot(`${o.name}-settle${w + 1}`); await tap("#s-settle [data-i]");
  }
  await page.waitForSelector("#r-again"); await covers(); await fits("一局結算"); await shot(`${o.name || tb}-result`);
}

try {
  // 1. 全新玩家：同意頁 → 序章 → 教學 5 關
  await open("新玩家"); await page.waitForSelector("#sheet .btn"); await shot("01-consent"); await btn("看完整說明"); await btn("知道了"); await btn("我了解");
  for (let i = 0; i < 30 && (await scr()) === "story"; i++) { await fits("序章"); if (i % 3 === 0) await shot(`02-prologue${i}`); await tap("#y-box"); await page.waitForTimeout(15); }
  const PLAN = [() => false, (n) => n === 5, (n) => n === 3, (n) => n === 5, () => false], WANT = ["0", "17", "15", "26", "22"];
  for (let i = 0; i < 5; i++) {
    tag = `教學${i + 1}`; if (i) await btn("繼續");
    if (i === 4) { await covers(); await shot("L5-open"); await tap('[data-v=""]'); await covers(); await tap('[data-v="20"]'); await tap("#o-go"); }
    await wave(PLAN[i], { name: SHOT && `L${i + 1}` }); await covers(); await fits("結算"); await shot(`L${i + 1}-settle`);
    const got = await page.locator(".got").textContent(); need(got.includes(`你 ${WANT[i]}`), `第 ${i + 1} 關應該拿 ${WANT[i]}：${got}`); await tap("#s-settle [data-i]");
  }
  need((await data()).tut.every(Boolean), "教學沒記完成"); need((await data()).relics.includes(3), "第 4 關紀念品沒進圖鑑"); await shot("L-done");
  // 2. 新手桌：第一局走完、播結局
  tag = "新手桌"; await tap("#u-play"); await fits("選桌"); await shot("03-tables"); await battle("easy", (n) => n >= 4, { name: SHOT && "easy" });
  await tap("#r-home"); for (let i = 0; i < 40 && !(await vis("#y-home")); i++) { await tap("#y-box").catch(() => {}); await page.waitForTimeout(15); } await shot("04-end"); await tap("#y-home"); need((await data()).end, "結局沒記錄");
  await fits("首頁"); await shot("05-home"); await tap("#h-book"); for (let i = 0; i < 4; i++) { await tap(`[role=tab][data-t="${i}"]`); await fits("圖鑑"); await shot(`06-book${i}`); } await tap('[role=tab][data-t="0"]'); await tap("#s-book [data-g]"); await shot("06-term"); await btn("知道了");
  // 3. 普通桌：鍵盤、停利單；換種子打到拿第 1 名，開放高手桌
  let ok = false; for (let s = 0; s < 12 && !ok; s++) { await open(`普通桌${s}`, { save: SEEN(), q: `?seed=smoke${s}`, speed: 25 }); await tap("#h-go"); need(!(await page.locator('[data-t="hard"].pri').count()), "高手桌應該鎖著"); await battle("mid", () => false, { stop: "20", key: true }); ok = (await data()).hard; }
  need(ok, "12 局都沒解鎖高手桌"); await shot("07-unlock"); await tap("#r-tb"); for (let i = 0; i < 6 && (await scr()) === "story"; i++) { await tap("#y-box"); await page.waitForTimeout(20); }
  // 4. 高手桌（減少動態）
  await open("高手桌", { save: SEEN({ hard: true }), still: true, speed: 25 }); await tap("#h-go"); await battle("hard", (n) => n >= 6, { name: SHOT && "hard" });
  // 5. 超時兩次會問還在嗎；暫停時倒數不動；放棄
  await open("超時", { save: SEEN(), q: "?seed=t1", speed: 6 }); await tap("#h-go"); await tap('[data-t="easy"]'); await tap("#o-go"); await wave(() => true); await covers(); await tap("#s-settle [data-i]"); await tap("#o-go");
  await page.waitForFunction(() => /⏱/.test(document.querySelector("#t-sec").textContent)); await shot("08-timer"); await page.keyboard.press("Escape"); const t0 = await page.locator("#t-sec").textContent(); await page.waitForTimeout(700); need(t0 === (await page.locator("#t-sec").textContent()), "暫停時倒數還在走"); await shot("08-pause"); await btn("繼續");
  await page.waitForSelector("#sheet:has-text('還在嗎')", { timeout: 15000 }); await shot("08-late"); await btn("改成寬鬆倒數"); await btn("知道了"); need((await data()).set.time === "slow", "沒改成寬鬆"); await page.keyboard.press("Escape"); await btn("放棄這局"); await btn("放棄"); need((await scr()) === "home", "放棄後沒回首頁"); need(!(await data()).rec.easy, "放棄不該算勝負");
  // 6. 自訂停利單、設定、跳過教學
  await open("設定", { save: SEEN() }); await tap("#h-set"); await shot("09-settings"); await page.selectOption('[data-k="time"]', "off"); await page.check('[data-k="confirm"]'); await btn("知道了"); await tap("#h-go"); await tap('[data-t="easy"]'); await tap('[data-v="own"]'); await page.fill("#n-i", "61"); await btn("確定"); need((await page.locator("#n-e").textContent()).includes("5 到 60"), "61 應該被擋"); await page.fill("#n-i", "17"); await btn("確定"); await tap("#o-go");
  await page.waitForSelector("#t-exit:enabled"); need((await page.locator("#t-stop").textContent()).includes("17"), "停利小標不對"); await tap("#t-exit"); await btn("再想想"); await tap("#t-exit"); await btn("出場"); await wave(() => true);
  await open("跳過教學", { save: { ...SEEN({ hints: [] }), tut: [0, 0, 0, 0, 0], end: false } }); need(await page.locator("#h-go").isDisabled(), "沒教學時對戰應該鎖著"); await tap("#h-tut"); await covers(); await tap("#t-mute"); await btn("直接開始"); need(await page.locator("#h-go").isEnabled(), "跳過後對戰沒開放");
  // 7. 壞存檔不會卡住
  await open("壞存檔"); await page.evaluate(() => localStorage.setItem("sv.bubble", "{壞")); await page.reload(); await page.waitForSelector("#sheet .btn");
} catch (e) { errors.push(`${tag}: ${e.message.split("\n").slice(0, 3).join(" ")}`); await shot("99-fail").catch(() => {}); }
await browser.close();
const uniq = [...new Set(errors)]; if (uniq.length) { console.error(uniq.slice(0, 40).join("\n")); process.exit(1); } console.log(`✓ 冒煙測試通過（${VW}×${VH}）`);

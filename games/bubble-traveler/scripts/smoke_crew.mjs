// 船員版冒煙測試：新玩家三趟（逐趟介紹三種人）→ 全沒賣就結束 → 圖鑑、重來、老手、大字、鍵盤、暫停。
// 用法：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_crew.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0; const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { ok = true, speed = 4, big = false, seed = "a", crew = null } = {}) {
  tag = t; n = 0; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET|ERR_SOCKET_NOT_CONNECTED/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript((s) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); }, ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {}, crew }));
  await page.goto(`${URL_}?crew=1&seed=${seed}&speed=${speed}`); for (let i = 0; i < 6 && !(await page.waitForFunction(() => document.querySelector("#load").hidden || document.querySelector("#sheet .btn"), null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const text = () => page.innerText("#c-msg"), x = async () => +(await page.innerText("#c-x")), tap = () => page.click("#c-go"), over = () => page.waitForFunction(() => { const m = document.querySelector("#c-msg"); return m && !m.hidden; }, null, { timeout: 60000 });
async function look(name, fit = true) {
  const r = fit ? await page.evaluate(() => { const s = document.querySelector("#s-crew"), out = [], v = document.querySelector("#c-view").getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    const m = document.querySelector("#c-msg"); if (!m.hidden) for (const e of m.children) { const b = e.getBoundingClientRect(); if (b.top < v.top || b.bottom > v.bottom + 1 || b.right > v.right) out.push(`訊息超出框 ${Math.round(Math.max(v.top - b.top, b.bottom - v.bottom))}：` + e.textContent.slice(0, 12)); }
    if (document.querySelector("#c-go").getBoundingClientRect().bottom > innerHeight) out.push("按鈕在畫面外"); return out; }) : [];
  for (const e of r) errors.push(`${tag} ${name}: ${e}`); if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
try {
  await open("new", { ok: false }); await page.locator("#sheet .btn.pri").click(); await page.waitForSelector("#c-go"); await look("開始"); const y0 = await page.getAttribute("#c-ship", "transform"); await page.waitForTimeout(400); need((await page.getAttribute("#c-ship", "transform")) === y0, "開船前不該動");
  await tap(); await page.waitForTimeout(900); await look("飛行"); await tap(); await page.waitForTimeout(100); const a = await x(); need(a > 0, "賣一箱要收到錢"); await page.waitForTimeout(500); need((await x()) === a, "收下的錢不可以再變"); for (let i = 0; i < 4; i++) { await page.waitForTimeout(260); await tap(); } await over(); await look("第1趟結果"); need(/帶走/.test(await text()), "第 1 趟全賣要能繼續");
  await page.click("#c-next"); await look("第2趟開始"); need(/第 2 趟/.test(await page.innerText("#c-trip")) && /紅色/.test(await page.innerText("#c-intro")), "第 2 趟要介紹借錢的人"); await tap(); await page.waitForTimeout(700); await look("第2趟飛行"); for (let i = 0; i < 5; i++) { await tap(); await page.waitForTimeout(260); } await over(); await page.click("#c-next"); await look("第3趟開始"); await tap(); await page.waitForTimeout(1300); await look("第3趟飛行"); await over(); await look("結束"); need(/撐了 3 趟/.test(await text()), "一箱都沒賣要結束"); const d = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble")).crew); need(d.n === 1 && d.best === 3 && d.seen.length > 0, "紀錄沒存到");
  await page.click("#c-book"); await look("圖鑑", false); await page.locator("#sheet .btn").first().click(); await page.click("#c-next"); need(/第 1 趟/.test(await page.innerText("#c-trip")), "要能重來");
  await open("late", { crew: { n: 5, best: 9, seen: ["loan", "herd", "none", "empty", "swan"] }, seed: "c" }); await look("老手開始"); for (let t = 0; t < 4; t++) { await tap(); await page.waitForTimeout(700); if (t === 3) await look("第4趟"); for (let i = 0; i < 5; i++) { if (await page.isVisible("#c-msg")) break; await tap().catch(() => 0); await page.waitForTimeout(240); } await over(); if (!/帶走/.test(await text())) break; await page.click("#c-next"); }
  await open("big", { big: true, speed: 8 }); await look("開始"); await tap(); await over(); await look("結束");
  await open("key", { speed: 1 }); await page.focus("#c-go"); await page.keyboard.press("Space"); await page.waitForTimeout(1500); await page.keyboard.press("Space"); await page.waitForTimeout(200); need((await x()) > 0, "空白鍵要能賣"); await page.click("#c-set"); await page.waitForTimeout(400); const p = await page.innerText("#c-go"); await page.waitForTimeout(1500); need((await page.innerText("#c-go")) === p, "開著設定時不該繼續");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 船員版 ${w}x${h} 全部通過`);

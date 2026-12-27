// 卸貨版冒煙測試：第一趟（一箱都不賣 → 全變 0）→ 第二趟閃電（先卸 2 箱還在）→ 全賣完快轉 → 鍵盤、暫停、出處、大字。
// 用法：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_box.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0; const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { ok = true, speed = 4, big = false, seed = "a", box = null } = {}) {
  tag = t; n = 0; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET|ERR_SOCKET_NOT_CONNECTED/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript((s) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); }, ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {}, box }));
  await page.goto(`${URL_}?box=1&seed=${seed}&speed=${speed}`); for (let i = 0; i < 6 && !(await page.waitForFunction(() => document.querySelector("#load").hidden || document.querySelector("#sheet .btn"), null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const text = () => page.innerText("#b-msg"), x = async () => +(await page.innerText("#b-x")), tap = () => page.click("#b-go"), over = () => page.waitForFunction(() => { const m = document.querySelector("#b-msg"); return m && !m.hidden; }, null, { timeout: 60000 });
async function look(name, fit = true) {
  const r = fit ? await page.evaluate(() => { const s = document.querySelector("#s-box"), out = [], v = document.querySelector("#b-view").getBoundingClientRect(); if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    const m = document.querySelector("#b-msg"); if (!m.hidden) for (const e of m.children) { const b = e.getBoundingClientRect(); if (b.top < v.top || b.bottom > v.bottom + 1 || b.right > v.right) out.push(`訊息超出框 ${Math.round(Math.max(v.top - b.top, b.bottom - v.bottom))}：` + e.textContent.slice(0, 12)); }
    if (document.querySelector("#b-go").getBoundingClientRect().bottom > innerHeight) out.push("按鈕在畫面外"); return out; }) : [];
  for (const e of r) errors.push(`${tag} ${name}: ${e}`); if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
try {
  await open("new", { ok: false }); await page.locator("#sheet .btn.pri").click(); await page.waitForSelector("#b-go"); await look("開始"); const y0 = await page.getAttribute("#b-ship", "transform"); await page.waitForTimeout(400); need((await page.getAttribute("#b-ship", "transform")) === y0, "開船前不該動");
  await tap(); await page.waitForTimeout(900); await look("升高"); await page.waitForFunction(() => /變少/.test(document.querySelector("#b-tip").textContent), null, { timeout: 30000 }); await look("人變少"); await over(); await look("全沒了"); need(/全變 0/.test(await text()) && /沒有人接著買/.test(await text()) && /真的發生過/.test(await text()), "沒賣要講清楚");
  await page.click("#b-again"); await tap(); await page.waitForTimeout(1300); await tap(); await page.waitForTimeout(100); const a = await x(); need(a > 0, "賣一箱要收到錢"); await page.waitForTimeout(500); need((await x()) === a, "收下的錢不可以再變"); await tap(); await page.waitForTimeout(500); await look("卸兩箱"); await page.waitForSelector("#s-box.dark"); await look("閃電"); await over(); await look("黑天鵝"); need(/黑天鵝/.test(await text()) && /先卸下的 2 箱/.test(await text()), "第二趟要是閃電、2 箱還在");
  await open("all", { box: { n: 5, st: 0 }, seed: "c", speed: 2 }); await tap(); for (let i = 0; i < 5; i++) { await page.waitForTimeout(700); await tap(); } await page.waitForTimeout(900); need(/全賣完/.test(await page.innerText("#b-go")), "全賣完要說"); await look("全賣完"); await over(); await look("結果"); const d = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble"))); need(d.box.n === 6, "次數沒存到"); await page.click("#b-src"); await look("出處", false); await page.locator("#sheet .btn").first().click(); need(await page.isVisible("#b-again"), "看完出處要回到結果");
  await open("big", { big: true, box: { n: 1, st: 0 }, speed: 8 }); await look("開始"); await tap(); await page.waitForTimeout(500); await tap(); await over(); await look("黑天鵝"); await page.click("#b-again"); await tap(); await over(); await look("結果");
  await open("key", { speed: 1, box: { n: 5, st: 0 } }); await page.focus("#b-go"); await page.keyboard.press("Space"); await page.waitForTimeout(1500); await page.keyboard.press("Space"); await page.waitForTimeout(200); need((await x()) > 0, "空白鍵要能賣"); await page.click("#b-set"); await page.waitForTimeout(300); const p = await page.innerText("#b-go"); await page.waitForTimeout(900); need((await page.innerText("#b-go")) === p, "開著設定時不該繼續");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 卸貨版 ${w}x${h} 全部通過`);

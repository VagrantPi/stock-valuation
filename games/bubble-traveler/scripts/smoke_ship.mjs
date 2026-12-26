// 飛船版冒煙測試：新玩家一直按著會墜落 → 看路上的人按放過三關、選年、舊存檔 → 鍵盤、整個畫面都能按、設定暫停、切走自動下船、出處。
// 用法：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_ship.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0;
const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { ok = true, speed = 4, big = false, seed = "a", ship = null } = {}) {
  tag = t; n = 0; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET|ERR_SOCKET_NOT_CONNECTED/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript((s) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s);
    // 自動玩：只看路上有沒有人，和真人看到的一樣
    window.mode = "wait"; let on = false; const go = (x) => { if (x === on) return; on = x; const b = document.querySelector("#f-hold"); b.dispatchEvent(new PointerEvent(x ? "pointerdown" : "pointerup", { bubbles: true, cancelable: true })); };
    setInterval(() => { const m = document.querySelector("#f-msg"); if (!m || !m.hidden || window.mode === "wait") { on = false; return; } go(window.mode === "hold" || !!document.querySelector("#f-run .f-man") || document.querySelector("#s-ship.idle") !== null); }, 15); }, ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {}, ship }));
  await page.goto(`${URL_}?seed=${seed}&speed=${speed}`); for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const mode = (m) => page.evaluate((x) => { window.mode = x; }, m), text = () => page.innerText("#f-msg"), data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble")));
async function look(name, fit = true) {
  const r = fit ? await page.evaluate(() => { const s = document.querySelector("#s-ship"), out = [], v = document.querySelector("#f-view").getBoundingClientRect();
    if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    const m = document.querySelector("#f-msg"); if (!m.hidden) for (const e of m.children) { const b = e.getBoundingClientRect(); if (b.top < v.top || b.bottom > v.bottom + 1 || b.right > v.right) out.push(`訊息超出框 ${Math.round(Math.max(v.top - b.top, b.bottom - v.bottom))}：` + e.textContent.slice(0, 12)); }
    const y = document.querySelector("#f-ship").getBoundingClientRect(); if (m.hidden && (y.bottom < v.top + 60 || y.top > v.bottom)) out.push("看不到船"); if (document.querySelector("#f-hold").getBoundingClientRect().bottom > innerHeight) out.push("按鈕在畫面外"); return out; }) : [];
  for (const x of r) errors.push(`${tag} ${name}: ${x}`); if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
const over = () => page.waitForFunction(() => { const m = document.querySelector("#f-msg"); return m && !m.hidden; }, null, { timeout: 60000 });
try {
  await open("new", { ok: false }); if (SHOT) await look("同意", false); await page.locator("#sheet .btn.pri").click(); await page.waitForSelector("#f-hold"); await look("開始"); const y0 = await page.getAttribute("#f-ship", "transform"); await page.waitForTimeout(500); need((await page.getAttribute("#f-ship", "transform")) === y0, "還沒按以前不該開始");
  await mode("hold"); await page.waitForTimeout(700); await look("上船"); await page.waitForSelector("#f-tip:not([hidden])"); await look("提示"); await page.waitForTimeout(4000); await look("高處"); await over(); await look("墜落"); need(/墜落了/.test(await text()) && /沒有人接著買/.test(await text()) && /真的發生過/.test(await text()), "墜落要講原因和史實");
  await mode("read"); await page.click("#f-again");
  for (let lv = 1; lv <= 3; lv++) { await page.waitForTimeout(2600); await look(`第${lv}關`); await page.waitForTimeout(2200); await look(`第${lv}關後段`); await over(); await look(`第${lv}關過關`); need(/賺到/.test(await text()) && /真的發生過/.test(await text()), `第 ${lv} 關看路上的人應該不會墜落`); need((await data()).ship.st[lv - 1] >= 1, `第 ${lv} 關星星沒存到`); if (lv < 3) await page.click("#f-next"); }
  await page.click("#f-src"); await look("出處", false); await page.locator("#sheet .btn").first().click(); need(await page.isVisible("#f-again"), "看完出處要回到結果"); await page.click("#f-pick"); await look("選年"); await mode("wait"); await page.locator("#f-msg .btn").nth(1).click(); need(/1929/.test(await page.innerText(".f-goal")), "選年要能進第 2 關");
  await open("old", { ship: { n: 3, st: 2 } }); await look("舊存檔選年"); need((await page.locator("#f-msg .btn:not([disabled])").count()) === 2, "舊星星要算在第 1 關");
  await open("big", { big: true, seed: "b", speed: 8 }); await look("開始"); await mode("hold"); await over(); await look("墜落"); await mode("read"); await page.click("#f-again"); await over(); await look("過關"); await page.click("#f-next"); await over(); await look("第2關過關");
  await open("key", { speed: 1 }); await page.focus("#f-hold"); await page.keyboard.down("Space"); await page.waitForSelector(".aboard"); await page.waitForTimeout(3000); need(+(await page.innerText("#f-x")) > 0, "在船上船升要加分"); await page.keyboard.up("Space"); need(!(await page.locator(".aboard").count()), "放開要下船");
  const b = await page.locator("#f-view").boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + 60); await page.mouse.down(); need(await page.locator(".aboard").count(), "按畫面也要能上船"); await page.evaluate(() => window.dispatchEvent(new Event("blur"))); need(!(await page.locator(".aboard").count()), "切走要自動下船"); await page.mouse.up();
  await page.click("#f-set"); await page.waitForTimeout(300); const a = await page.getAttribute("#f-ship", "transform"); await page.waitForTimeout(900); need((await page.getAttribute("#f-ship", "transform")) === a, "開著設定時不該繼續");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 飛船版 ${w}x${h} 全部通過`);

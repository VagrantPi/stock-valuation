// 街上版冒煙測試：新玩家第一關先失敗再過三關 → 三次崩盤總結 → 選關、設定、出處、鍵盤、背景暫停；全程不點出處，確認史實會自動出現。
// 用法：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_street.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0;
const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { q = "", ok = true, speed = 5, big = false, st = null } = {}) {
  tag = t; n = 0; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript(([s, k]) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); const to = window.setTimeout, iv = window.setInterval; window.setTimeout = (f, ms, ...a) => to(f, ms / k, ...a);
    // 自動玩：看畫面上的數字決定，和真人看到的一樣
    window.mode = "read"; let quit = false;
    iv(() => { const v = document.querySelector("#k-view"), b = document.querySelector("#k-buy"), s = document.querySelector("#k-sell"); if (!v || !document.querySelector("#k-msg").hidden) { quit = false; return; } if (window.mode === "wait") return;
      const W = +document.querySelector("#k-w").textContent, H = +document.querySelector("#k-h").textContent;
      if (window.mode === "hold") { if (!b.disabled) b.click(); return; } if (window.mode === "now") { if (!s.disabled) { s.click(); window.mode = "wait"; } else if (!b.disabled) b.click(); return; }
      if ([W <= 6, H >= W, !H][+v.dataset.lv]) quit = true; if (quit) { if (!s.disabled) s.click(); else document.querySelector("#k-fast:not([hidden])")?.click(); } else if (!b.disabled) b.click(); }, 8);
  }, [ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {}, street: st && { n: 1, st } }), speed]);
  await page.goto(URL_ + q); for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble"))), mode = (m) => page.evaluate((x) => { window.mode = x; }, m), text = () => page.innerText("#k-msg");
async function look(name, fit = true) {
  const r = fit ? await page.evaluate(() => { const s = document.querySelector("#s-street"), out = [];
    if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    const m = document.querySelector("#k-msg"), v = document.querySelector("#k-view").getBoundingClientRect(); if (!m.hidden) for (const e of m.children) { const b = e.getBoundingClientRect(); if (b.top < v.top || b.bottom > v.bottom + 1 || b.right > v.right) out.push(`訊息超出框 ${Math.round(Math.max(v.top - b.top, b.bottom - v.bottom))}：` + e.textContent.slice(0, 12)); }
    for (const e of s.querySelectorAll(".k-act .btn, .k-me, #k-fast, .k-bar span, .k-goal, .k-sum span")) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") out.push("字超出：" + e.textContent.slice(0, 12)); if (document.querySelector("#k-sell").getBoundingClientRect().bottom > innerHeight) out.push("按鈕在畫面外"); return out; }) : [];
  for (const x of r) errors.push(`${tag} ${name}: ${x}`); if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
const msg = () => page.waitForFunction(() => { const m = document.querySelector("#k-msg"); return m && !m.hidden && !m.querySelector(".k-go.later"); }, null, { timeout: 60000 }), go = () => page.locator("#k-msg .btn:not(.off)").first().click();
/** 玩一關：中途截一張，回傳有沒有過。 */
async function play(name) { await page.waitForTimeout(1500); if (SHOT && !(await page.locator("#k-msg").isVisible())) await look(name + "中途"); await msg(); await page.waitForTimeout(700); await look(name + "結束"); return (await page.locator("#k-msg h1 .y").count()) > 0; }
try {
  await open("new", { ok: false }); if (SHOT) await look("同意", false); await page.locator("#sheet .btn.pri").click(); await msg(); await look("開始"); await mode("hold"); await go(); need(!(await play("沒賣")), "一直抱不該過關"); need(/沒賣掉|最後接手/.test(await text()) && /真的發生過/.test(await text()), "沒過關也要講原因和史實");
  await mode("read"); let lv = 0; for (let i = 0; i < 40 && lv < 3; i++) { await go(); await msg(); if (/「借」|車站還有/.test(await text())) { await look(`第${lv + 1}關開始`); await go(); } const ok = await play(`第${lv + 1}關`); need(/真的發生過/.test(await text()), "史實沒有自動出現"); if (ok) lv++; }
  need(lv === 3, "看線索應該過得了三關"); need((await data()).street.st.every(Boolean), "星星沒存到"); await go(); await msg(); await look("總結"); await go(); await msg(); await look("選關");
  await open("early", { st: [1, 0, 0] }); await msg(); await look("選關"); await page.locator("#k-msg .btn.off").first().click(); await msg(); await mode("now"); await go(); await msg(); await go(); need(!(await play("太早")), "買了馬上賣不該過關");
  await page.click("#k-msg .lk"); await look("出處", false); await page.locator("#sheet .btn").first().click(); await msg(); need(/沒賺沒賠/.test(await text()), "看完出處要回到結果");
  await open("big", { big: true, st: [1, 1, 1] }); await msg(); await look("選關"); await page.locator("#k-msg .btn").nth(2).click(); await msg(); await look("開始"); await go(); await play("大字");
  await open("key"); await msg(); await mode("wait"); await page.keyboard.press("Enter"); await page.locator("#k-buy").press("Space"); await page.waitForFunction(() => document.querySelector("#k-lots .y")); await page.locator("#k-sell").press("Space"); await page.waitForFunction(() => !document.querySelector("#k-lots .y") && !document.querySelector("#k-fast").hidden); 
  await page.click("#k-set"); await page.waitForTimeout(700); const a = await page.innerText("#k-w"); await page.waitForTimeout(1500); need((await page.innerText("#k-w")) === a, "開著設定時街上不該繼續"); await page.click("#st-x");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 街上版 ${w}x${h} 全部通過`);

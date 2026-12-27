// 精簡牌桌冒煙測試：新玩家兩波（看燈出場）→ 一直抱到崩盤 → 馬上出場、跳過 → 大字、鍵盤、暫停。
// 用法：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_deal.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0; const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { ok = true, speed = 6, big = false, seed = "a" } = {}) {
  tag = t; n = 0; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET|ERR_SOCKET_NOT_CONNECTED/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript((s) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); }, ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {}, deal: { n: 1, tut: 1 } }));
  await page.goto(`${URL_}?deal=1&seed=${seed}&speed=${speed}`); for (let i = 0; i < 6 && !(await page.waitForFunction(() => document.querySelector("#load").hidden || document.querySelector("#sheet .btn"), null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
async function look(name) {
  const r = await page.evaluate(() => { const s = document.querySelector("#s-deal"), out = []; if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    for (const q of ["#d-card", "#d-msg:not([hidden])", ".d-end", ".d-ride"]) { const c = document.querySelector(q); if (!c) continue; const v = c.getBoundingClientRect(); for (const e of c.querySelectorAll("p,h1,h2,strong,button")) { const b = e.getBoundingClientRect(); if (b.height && (b.top < v.top - 1 || b.bottom > v.bottom + 1 || b.right > v.right + 1)) out.push(`${q} 超出：${e.textContent.slice(0, 12)}`); } }
    for (const e of s.querySelectorAll(".d-p span,.d-lamps small,.d-pair small")) if (e.scrollWidth > e.parentElement.clientWidth + 1) out.push("字太寬：" + e.textContent); return out; });
  for (const e of r) errors.push(`${tag} ${name}: ${e}`); if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
/** 等到輪到玩家、或這一波結束。 */
const turn = () => page.waitForFunction(() => { const m = document.querySelector("#d-msg"), b = document.querySelector("#d-out"); return (m && !m.hidden && "end") || (b && !b.disabled && !document.querySelector("#d-two").hidden && "me"); }, null, { timeout: 30000 }).then((q) => q.jsonValue());
const num = async (q) => +(await page.innerText(q)), lit = () => page.locator(".d-lamps .on").count();
async function wave(f, shots) { const got = {}; for (let i = 0; i < 30; i++) { if ((await turn()) === "end") return got; const c = await page.getAttribute("#d-card", "class"), k = /good/.test(c) ? "好消息" : "警訊", old = await page.locator(".d-old").count(); if (shots && !got[k + old]) { got[k + old] = 1; await page.waitForTimeout(300); await look(k + (old ? "眼熟" : "")); }
  const x = await num("#d-x"), b = await num("#d-b"), out = f(x, await lit()); await page.click(out ? "#d-out" : "#d-hold"); if (out) { need((await num("#d-b")) === b + x, "出場要收下點數"); got.out = 1; if (shots) await look("出場後"); await page.click("#d-skip").catch(() => 0); } } }
const go = () => page.click("#d-go"), next = () => page.click("#d-next");
try {
  await open("new", { ok: false }); await page.locator("#sheet .btn.pri").click(); await page.waitForSelector("#d-go"); await look("開場"); await go();
  for (const [b, off, t] of [["#d-hold", "#d-out", "教學1"], ["#d-hold", "#d-out", "教學2"], ["#d-out", "#d-hold", "教學3"]]) { await page.waitForSelector("#d-coach"); await page.waitForTimeout(250); await look(t); need(await page.isDisabled(off), `${t}：另一個鍵要鎖住`); need(await page.evaluate((q) => { const a = document.querySelector("#d-coach").getBoundingClientRect(); return [q, "#d-x", "#d-card h2", "#d-card strong"].every((s) => { const e = document.querySelector(s); if (!e) return true; const r = e.getBoundingClientRect(); return r.bottom <= a.top || r.top >= a.bottom; }); }, b), `${t}：說明蓋到重點`); await page.click(b); await page.waitForSelector("#d-coach", { state: "detached" }); }
  await turn(); await look("教學結束"); need(/收下 10 點/.test(await page.innerText("#d-msg")), "教學要收下 10 點"); await page.click("#d-next"); await turn(); need(/第 1 波/.test(await page.innerText(".d-era")) && (await num("#d-b")) === 0, "教學後直接開始第 1 波，分數歸零"); await wave((x, k) => x * k > 40, true); await look("第1波結果"); await next(); await look("換年代"); await go(); await wave((x, k) => x * k > 40, true); await look("第2波結果"); await next(); await look("結局");
  need((await page.locator(".d-pair p").count()) >= 2, "結局要並排兩個年代的警訊"); await page.click("#d-src"); await page.locator("#sheet .btn").first().click(); await page.click("#d-again"); need(!!(await turn()) && !(await page.locator("#d-coach").count()), "再玩一局要直接開始，不再教");
  await open("skip", { ok: false }); await page.locator("#sheet .btn.pri").click(); await go(); await page.click("#d-coach .lk"); await turn(); need(/第 1 波/.test(await page.innerText(".d-era")), "跳過教學要直接開始"); await wave(() => true); await next(); await go(); await wave(() => true); await next(); await page.click("#d-tut"); await page.waitForSelector("#d-coach"); await page.reload(); await page.waitForSelector("#d-go"); await go(); await turn(); need(!(await page.locator("#d-coach").count()), "教過就不再自動教");
  await open("hold", { seed: "h" }); await go(); await wave(() => false); await look("崩盤"); need(/歸零/.test(await page.innerText("#d-msg")), "一直抱要歸零"); await next(); await go(); await wave(() => false, true); await look("第2波崩盤"); await next(); need(/名/.test(await page.innerText(".d-end h1")), "要有名次"); await look("結局");
  await open("big", { big: true }); await go(); await wave(() => true, true); await look("馬上出場"); await next(); await go(); await wave((x, k) => k > 2, true); await next(); await look("結局");
  await open("key", { speed: 1 }); await page.keyboard.press("Enter"); await turn(); await page.click("#d-set"); await page.waitForTimeout(400); const t = await page.innerText("#d-card"); await page.waitForTimeout(1200); need((await page.innerText("#d-card")) === t, "開著設定時不該繼續"); await page.locator("#sheet .btn").last().click(); await page.focus("#d-hold"); await page.keyboard.press("Space"); await page.waitForTimeout(1600); need((await page.innerText("#d-card")) !== t || (await page.innerText(".d-lamps")) !== "", "空白鍵要能續抱");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 精簡牌桌 ${w}x${h} 全部通過`);

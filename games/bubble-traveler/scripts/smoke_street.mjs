// 街上版冒煙測試：新玩家 → 看人數賣到過關 → 一直等到崩盤 → 太早賣、重玩、史實、設定、鍵盤、切到背景。
// 用法同 smoke_tale.mjs。
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import * as R from "../web/bubble-street.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "";
const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { q = "", ok = true, speed = 4, big = false } = {}) {
  tag = t; await page?.context().close(); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 }); page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  await page.addInitScript(([s, k]) => { if (s && !localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); const to = window.setTimeout; window.setTimeout = (f, ms, ...a) => to(f, ms / k, ...a); }, [ok && JSON.stringify({ v: 1, ok: true, calm: 1, set: big ? { big } : {} }), speed]);
  await page.goto(URL_ + q); for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble"))), num = async (s) => +(await page.innerText(s));
async function look(name) {
  const r = await page.evaluate(() => { const s = document.querySelector("#s-street"), out = []; if (!s.innerHTML) return out;
    if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出"); if (s.scrollHeight > s.clientHeight + 1) out.push("要捲動 " + (s.scrollHeight - s.clientHeight));
    const m = document.querySelector("#k-msg"), v = document.querySelector("#k-view").getBoundingClientRect(); if (!m.hidden) for (const e of m.children) { const b = e.getBoundingClientRect(); if (b.top < v.top || b.bottom > v.bottom || b.right > v.right) out.push("訊息超出框：" + e.textContent.slice(0, 12)); }
    if (document.querySelector("#k-sell").getBoundingClientRect().bottom > innerHeight) out.push("按鈕在畫面外"); return out; });
  for (const x of r) errors.push(`${tag} ${name}: ${x}`); if (SHOT) { await page.waitForTimeout(500); await page.screenshot({ path: `${SHOT}/${tag}-${name}.png` }); }
}
const msg = () => page.waitForSelector("#k-msg:not([hidden])", { timeout: 15000 }), go = () => page.click("#k-msg .btn");
/** 三條街：剩幾個想買的人就按賣掉；-1＝不賣。 */
async function trip(at, shots = false, key = false) {
  await msg(); await look("0開始"); await go();
  for (let no = 0; no < 3; no++) {
    let hit = false; for (let i = 0; i < 900 && !(await page.locator("#k-msg").isVisible()); i++) { if (!hit && (await num("#k-w")) <= at) { hit = true; key ? await page.locator("#k-sell").press("Space") : await page.click("#k-sell", { timeout: 1500 }).catch(() => {}); if (shots) await page.screenshot({ path: `${SHOT}/${tag}-街${no}.png` }); } await page.waitForTimeout(12); }
    await look(`${no + 1}結束`); await go();
  }
  await msg(); await look("9結果");
}
/** 找一個種子：按下去再慢一拍也過得了關。 */
const good = (() => { for (let s = 1; ; s++) if ([0, 1].every((lag) => { let t = 0; for (let no = 0; no < 3; no++) { const S = R.newStreet(String(s), no); let on = -1; while (!S.over && !S.sold) { if (on < 0 && R.wants(S).length <= 5) on = S.beat + lag; R.step(S, on >= 0 && S.beat >= on); } t += S.sold?.x ?? 0; } return t >= R.GOAL + 40; })) return s; })();
try {
  await open("new", { ok: false, q: "?seed=" + good }); if (SHOT) await page.screenshot({ path: `${SHOT}/new-同意.png` }); await page.locator("#sheet .btn.pri").click(); await trip(5, !!SHOT); const d = (await data()).street; need(d?.win && d.n === 1, `看人數應該過關：${JSON.stringify(d)}`);
  await page.click("#k-msg .lk"); if (SHOT) await page.screenshot({ path: `${SHOT}/new-史實.png` }); await page.locator("#sheet .btn").first().click(); await msg(); await page.locator("#k-msg .btn").click(); await trip(-1); const e = (await data()).street; need(e.n === 2 && e.best === d.best, "一直等不該得分");
  await open("early"); await trip(99, false, true); need(!(await data()).street.win, "一開始就賣不該過關");
  await open("big", { big: true }); await trip(5); await page.click("#k-set"); if (SHOT) await page.screenshot({ path: `${SHOT}/big-設定.png` }); await page.click("#st-x");
  await open("pause"); await msg(); await go(); await page.click("#k-set"); await page.waitForTimeout(600); const a = await num("#k-w"); await page.waitForTimeout(1500); need((await num("#k-w")) === a, "開著設定時街上不該繼續"); await page.click("#st-x");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close(); if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); } console.log(`✓ 街上版 ${w}x${h} 全部通過`);

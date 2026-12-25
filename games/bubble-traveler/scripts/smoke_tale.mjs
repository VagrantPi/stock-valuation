// 故事版冒煙測試：新玩家第一趟（崩盤）→ 再玩一次 → 四種結局 → 離開、設定、關於、出處；console 不能有錯誤、不能溢出。
// 用法同 smoke.mjs：NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_tale.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import * as S from "../web/bubble-tale.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:8793/bubble.html", SHOT = process.argv[3], [w, h] = (process.argv[4] || "375x667").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const errors = [], browser = await chromium.launch(); let page, tag = "", n = 0;
const need = (ok, t) => { if (!ok) errors.push(`${tag}: ${t}`); };
async function open(t, { save = null, q = "", big = false } = {}) {
  tag = t; n = 0; await page?.context().close();
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 721, isMobile: w < 721 });
  page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`)); page.on("console", (c) => { if (c.type() === "error" && !/ERR_CONNECTION_RESET/.test(c.text())) errors.push(`${tag}: ${c.text()}`); });
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem("sv.bubble")) localStorage.setItem("sv.bubble", s); }, JSON.stringify(save));
  await page.goto(URL_ + (q.includes("old=1") ? q : q ? q + "&tale=1" : "?tale=1"));
  for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();
}
const has = (s) => page.locator(s).isVisible(), data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble")));
/** 看版面：不能橫向溢出；除了最後兩頁長文，按鈕都要直接看得到。 */
async function look(name, long = false) {
  const r = await page.evaluate((long) => { const s = document.querySelector("#s-" + document.body.dataset.scr), out = [];
    if (document.documentElement.scrollWidth > innerWidth || s.scrollWidth > s.clientWidth + 1) out.push("橫向溢出");
    for (const e of s.querySelectorAll("button, p, h1, h2, li")) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== "inline") out.push(`${e.id || e.tagName} 字超出：${e.textContent.slice(0, 16)}`);
    if (!long) for (const e of s.querySelectorAll(".btns .btn, .awho button, #a-say")) if (e.getBoundingClientRect().bottom > innerHeight + 1) out.push(`${e.id} 在畫面外 ${Math.round(e.getBoundingClientRect().bottom - innerHeight)}`);
    return out; }, long);
  for (const x of r) errors.push(`${tag} ${name}: ${x}`);
  if (SHOT) await page.screenshot({ path: `${SHOT}/${tag}-${String(++n).padStart(2, "0")}-${name}.png` });
}
/** 走到真實頁：decide(天, 現在可以拿幾點) 回傳 true＝賣。計算第一個決定以前點了幾下、讀了幾個字。 */
async function trip({ decide, ask = ["heng", "an", "k"], every = false, give = true }) {
  let day = 0, taps = 0, words = 0, first = null, p = 0;
  for (let i = 0; i < 160; i++) {
    const t = await page.evaluate(() => document.querySelector(".abody")?.innerText || ""); if (!first) words += [...t.replace(/\s|點一下繼續 ▸/g, "")].length;
    if (await has("#a-say")) { if (every) await look("話"); await page.click("#a-say"); }
    else if (await has(".awho")) { await look("找誰"); for (const a of ask.slice(day % 3).concat(ask)) if (await has("#a-" + a)) { await page.click("#a-" + a); break; } }
    else if (await has("#a-sell")) { day++; first ??= { taps, words }; p = +(await page.innerText("#a-sell")).match(/拿 (\d+) 點/)[1]; await look("決定"); await page.click(decide(day, p) ? "#a-sell" : "#a-wait"); }
    else if (await has("#a-yes")) { await look("幫不幫"); await page.click(give ? "#a-yes" : "#a-no"); }
    else if (await has("#a-again")) { await look("真實", true); return first; }
    else if (await has("#a-go")) { await look(await has(".aasks") ? "三句" : "天", await has(".aasks")); await page.click("#a-go"); }
    taps++;
  }
  throw new Error(tag + " 走不完");
}
/** 找一個種子，讓固定的賣法走到指定結局。 */
const seedFor = (want, decide) => { for (let s = 1; s < 500; s++) { const T = S.newTale({ seed: String(s), first: false }); for (let d = 1; !T.over; d++) { S.askOne(T, S.around(T)[0]); decide(d, S.now(T)) ? S.sell(T) : S.wait(T); } if (S.ending(T) === want) return s; } throw new Error("找不到 " + want); };
const OK = { v: 1, ok: true, tale: { n: 1, end: "crash", x: 0 } }, wait = () => false, at = (x) => (d, p) => p >= x;
try {
  await open("new"); await look("同意"); await page.locator("#sheet .btn.pri").click();
  const f = await trip({ decide: wait, every: true }); console.log(`同意後到第一個決定：點 ${f.taps} 下、讀 ${f.words} 字`);
  need((await data()).tale.end === "crash", "一直等應該崩盤"); await page.click("#a-src"); if (SHOT) await page.screenshot({ path: `${SHOT}/new-src.png` }); await page.locator("#sheet .btn").first().click();
  await page.click("#a-again"); await trip({ decide: (d) => d === 1 }); need((await data()).tale.end === "early" && (await data()).tale.n === 2, "第一天賣應該是太早"); await page.click("#a-home"); await look("首頁");
  await page.click("#h-set"); if (SHOT) await page.screenshot({ path: `${SHOT}/new-set.png` }); await page.click("#st-ab"); if (SHOT) await page.screenshot({ path: `${SHOT}/new-about.png` });
  for (const [want, d, give] of [["ticket", at(200), true], ["extra", at(260), true], ["extra", at(260), false]]) {
    await open(want + (give ? "" : "-keep"), { save: OK, q: "?seed=" + seedFor(want, d) }); await page.click("#h-full"); await trip({ decide: d, give, every: give });
    const t = (await data()).tale; need(t.end === want, `結局是 ${t.end}`); need(want !== "extra" || t.gave === give, "幫小安沒記到");
  }
  await open("skip", { save: { v: 1, ok: true } }); await look("略過"); await page.click("#a-skip"); const k = await trip({ decide: at(200), every: true }); console.log(`略過故事：點 ${k.taps + 1} 下就到第一個決定`); need((await data()).tale.end === "ticket", "略過後第一趟湊到 200 就賣應該買到船票");
  await open("quit", { save: OK }); await page.click("#h-tale"); await page.click("#a-say"); await page.click("#a-quit"); await page.locator("#sheet .btn", { hasText: "離開" }).click(); need(await has("#h-tale"), "離開後沒回首頁"); need((await data()).tale.n === 1, "離開不該記錄");
  await open("big", { save: { ...OK, set: { ...(await data()).set, big: true } } }); await page.click("#h-tale"); await trip({ decide: at(200) });
  await open("old", { save: { ...OK, story: true, pro: true, tut: [1, 1, 1, 1, 1] }, q: "?old=1" }); need(await page.locator("#s-home button").count() > 3, "舊牌桌進不去");
} catch (e) { errors.push(`${tag}: ${e.message}`); if (SHOT) await page.screenshot({ path: `${SHOT}/FAIL.png` }).catch(() => {}); }
await browser.close();
if (errors.length) { console.error([...new Set(errors)].join("\n")); process.exit(1); }
console.log(`✓ 故事版 ${w}x${h} 全部通過`);

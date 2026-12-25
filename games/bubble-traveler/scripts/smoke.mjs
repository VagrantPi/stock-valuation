// 舊牌桌（?old=1）的冒煙測試：同意頁 → 前情故事 → 基本練習 → 上桌打完第一局 → 結局 → 圖鑑 → 進階練習 4 關 → 普通桌、高手桌，另測停利單、超時、暫停、鍵盤、減少動態；console 不能有錯誤。
// 用法（repo 根目錄；先開 python3 web/server.py 8793。playwright 不在本專案，用 NODE_PATH 指過去）：
//   NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import * as R from "../web/bubble-rules.js";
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
    addEventListener("click", (e) => { if (e.isTrusted) sessionStorage.taps = (+sessionStorage.taps || 0) + 1; }, true);
    const now = performance.now.bind(performance), iv = window.setInterval, to = window.setTimeout;
    performance.now = () => now() * k; window.setInterval = (f, ms) => iv(f, ms / k); window.setTimeout = (f, ms) => to(f, ms / k);
  }, [save && JSON.stringify(save), speed]);
  await page.goto(URL_ + (q ? q + "&old=1" : "?old=1"));
  for (let i = 0; i < 3 && !(await page.waitForFunction(() => document.body.dataset.scr !== "load", null, { timeout: 4000 }).catch(() => 0)); i++) await page.reload();  // 本機的小伺服器偶爾會斷線，重載就好
}
const SEEN = (o = {}) => ({ v: 1, ok: true, pro: true, story: true, tut: [1, 1, 1, 1, 1], hints: Array.from({ length: 20 }, (_, i) => "HT" + String(i + 1).padStart(2, "0")).concat("HT20b"), end: true, calm: 1, ...o });
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.bubble")));
const vis = (s) => page.locator(s).isVisible(), scr = () => page.evaluate(() => document.body.dataset.scr);
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };
const tap = (s) => page.click(s), btn = (t) => page.locator("#sheet .btn", { hasText: t }).first().click();
/** 畫面沒有橫向溢出，牌桌不用捲動、按鈕都在畫面裡。 */
async function fits(n) {
  const r = await page.evaluate(() => { const s = document.querySelector(`#s-${document.body.dataset.scr}`), H = document.querySelector("#bb").getBoundingClientRect(), out = []; if (!s) return out;
    if (document.documentElement.scrollWidth > innerWidth) out.push("整頁橫向溢出"); if (s.scrollWidth > s.clientWidth + 1) out.push("區塊橫向溢出 " + (s.scrollWidth - s.clientWidth));
    if (s.id === "s-play") { if (s.scrollHeight > s.clientHeight + 1) out.push("牌桌要捲動 " + (s.scrollHeight - s.clientHeight)); for (const e of s.querySelectorAll("#t-haz button, .seat, .seat span, .m2, .disc, .money .m3 div, #t-look p, #t-title, .act, .act em")) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(`${e.id || e.className} 字超出 ${e.scrollWidth - e.clientWidth}：${e.textContent.slice(0, 20)}`); const c = [...s.querySelectorAll("#t-cards .tc")].at(-1)?.getBoundingClientRect(), rd = s.querySelector("#t-road").getBoundingClientRect(); if (c && c.bottom > rd.bottom + 1) out.push("最新的牌被切掉"); const nw = s.querySelector("#t-now"); if (nw.scrollHeight > nw.clientHeight + 1) out.push("剛翻的牌字放不下：" + nw.textContent.slice(0, 20)); for (const e of s.querySelectorAll(".act")) if (e.scrollHeight > e.clientHeight + 1) out.push("按鈕字放不下"); }
    const d = document.scrollingElement, bb = document.querySelector("#bb"); if (d.scrollHeight > innerHeight + 1 || d.scrollTop) out.push(`整頁可以上下捲 ${d.scrollHeight - innerHeight}／${d.scrollTop}`); if (bb.scrollTop || bb.scrollHeight > bb.clientHeight + 1) out.push(`主畫面被捲動 ${bb.scrollTop}／${bb.scrollHeight - bb.clientHeight}`);
    if (H.right > innerWidth + 1) out.push("主畫面超出"); return out; });
  for (const x of r) errors.push(`${tag} ${n}: ${x}`); if (process.env.V && r.length) console.log(tag, n, r.join("；"));
}
/** 說明框要看得到：有青色框、在畫面裡，而且不蓋住正在講的東西。 */
async function guide(n) {
  const r = await page.evaluate(() => { const y = document.querySelector("#yan"), m = document.querySelector("#mask"), out = []; if (y.hidden) return out;
    const a = y.getBoundingClientRect(), b = document.querySelector("#bb").getBoundingClientRect(), g = m.children[1].getBoundingClientRect(), t = document.querySelector("#yan-t").textContent;
    if (m.hasAttribute("hidden")) out.push("沒有壓暗"); if (a.top < b.top || a.bottom > b.bottom + 1) out.push("說明框超出畫面"); if (y.scrollWidth > y.clientWidth + 1) out.push("說明框字超出");
    if (g.width && g.height < b.height * .4 && a.top < g.bottom - 5 && a.bottom > g.top + 5 && a.left < g.right && a.right > g.left) out.push("說明框蓋住正在講的東西");
    for (const id of ["t-hold", "t-exit"]) { const e = document.querySelector("#" + id).getBoundingClientRect(); if (e.height && !document.querySelector("#" + id).disabled && a.bottom > e.top + 2 && a.top < e.bottom && document.body.dataset.scr === "play") out.push("說明框蓋住按鈕"); }
    return out.map((x) => x + "：" + t.slice(0, 16)); });
  for (const x of r) errors.push(`${tag} ${n}: ${x}`);
}
const taps = () => page.evaluate(() => +sessionStorage.taps || 0);
/** 一直做到離開牌桌：decide(第幾張) 回傳 true＝出場。 */
async function wave(decide, { until = "settle", key = false, name = "" } = {}) {
  let n = 0;
  for (let i = 0, t0 = Date.now(); Date.now() - t0 < 60000; i++) {
    if ((await scr()) === until && !(await vis("#cover"))) return n;
    if (await vis("#cover")) { await guide("說明"); if (name && n < 9) await shot(`${name}-say${i}`); await page.locator("#cover").click({ timeout: 800, force: true, position: { x: 8, y: 60 } }).catch(() => {}); continue; }
    if (await page.locator("#sheet:has-text('還在嗎')").isVisible()) { await btn("繼續"); continue; }
    if ((await scr()) !== "play") { await page.waitForTimeout(20); continue; }
    if (await vis("#t-next")) { await fits("next"); await tap("#t-next"); continue; }
    if (await vis("#t-hold") && await page.locator("#t-hold").isEnabled()) {
      if (await page.locator("#yan").isVisible() && (await page.locator("#yan-t").textContent()).includes("點警訊格")) { await tap("#t-haz button"); await btn("知道了"); continue; }
      n++; await fits(`第${n}張`); await guide(`第${n}張`); if (name) await shot(`${name}-${n}`);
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
const covers = async () => { await page.waitForTimeout(40); while (await vis("#cover")) { await page.locator("#cover").click({ timeout: 800, force: true, position: { x: 8, y: 60 } }).catch(() => {}); await page.waitForTimeout(30); } };
async function battle(tb, decide, o = {}) {
  if (tb) await tap(`[data-t="${tb}"]`);
  for (let w = 0; w < 5; w++) {
    await page.waitForSelector("#o-go"); await covers(); await fits("波開場"); if (o.name) await shot(`${o.name}-open${w + 1}`);
    if (o.stop) { await tap(`[data-v="${o.stop}"]`); need((await page.locator(".schip.on").textContent()).includes(o.stop), "停利單沒選到"); }
    if (o.first && w === 1) need(await vis("#o-stop"), "第 2 波要出現停利單"); await tap("#o-go"); if (tb === null) need(await vis("#t-pot"), "對戰要看得到零頭"); await wave(decide, { ...o, name: o.name && `${o.name}-w${w + 1}` }); await covers(); await fits("結算"); if (o.name) await shot(`${o.name}-settle${w + 1}`);
    if (!w) { await tap("#w-all"); await page.waitForSelector("#w-replay"); if (o.name) await shot(`${o.name}-detail`); await btn("知道了"); await tap("#w-src"); await btn("知道了"); } need((await page.locator("#w-review .vt").textContent()).length > 3, "沒有判斷回顧");
    const k = await taps(); await tap("#s-settle [data-i]"); if (w < 4) { await page.waitForSelector("#o-go"); need((await taps()) - k <= 1, "站和站之間點太多下"); }
  }
  await page.waitForSelector("#r-again"); await covers(); await fits("一局結算"); await shot(`${o.name || tb}-result`);
}

try {
  // 1. 全新玩家：同意頁 → 故事 → 基本練習（先續抱到崩盤，再練一次提早走）→ 上桌
  await open("新玩家"); await page.waitForSelector("#sheet .btn"); await shot("01-consent"); await btn("看完整說明"); await btn("知道了"); await btn("我了解"); await page.evaluate(() => (sessionStorage.taps = 0));
  let panels = 0; for (; panels < 30 && (await scr()) === "story"; panels++) { await fits("故事"); await shot(`02-story${panels + 1}`); need(await page.evaluate(() => { const y = document.querySelector("#y-box"); return y.scrollHeight <= y.clientHeight + 1; }), `故事第 ${panels + 1} 格字放不下`); await tap("#y-box"); await page.waitForTimeout(15); }
  need(panels === 6, `故事應該 6 格：${panels}`); tag = "基本練習"; need(!(await vis("#t-pot")) && !(await vis("#t-look")), "練習時零頭、下一張那列應該先藏起來");
  await wave(() => false, { until: "story", name: SHOT && "L1a" }); await fits("練習結束"); await shot("L1a-end"); need((await page.locator(".prac h1").textContent()).includes("崩盤"), "續抱到底應該崩盤"); { const k = await taps(); console.log(`同意之後點 ${k} 下看完故事和練習`); need(k <= 12, "加上「上桌」不能超過 13 下"); }
  await tap("#u-again"); await wave((n) => n === 4, { until: "story", name: SHOT && "L1b" }); await shot("L1b-end"); need((await page.locator(".prac h1").textContent()).includes("9"), "第 4 張走應該收下 9 點"); need((await page.locator(".prac").textContent()).includes("手上 8 點，加上桌上分剩的 1 點"), "零頭說明不對");
  // 2. 新手桌：第一局走完、播結局
  tag = "新手桌"; await tap("#u-play"); await page.waitForSelector("#o-go"); need(!(await vis("#o-stop")), "第一局第 1 波不該有停利單"); await battle(null, (n) => n >= 4, { name: SHOT && "easy", first: true });
  await tap("#r-home"); for (let i = 0; i < 40 && !(await vis("#y-home")); i++) { await tap("#y-box").catch(() => {}); await page.waitForTimeout(15); } await shot("04-end"); await tap("#y-home"); need((await data()).end, "結局沒記錄");
  await fits("首頁"); await shot("05-home"); await tap("#h-book"); for (let i = 0; i < 4; i++) { await tap(`[role=tab][data-t="${i}"]`); await fits("圖鑑"); await shot(`06-book${i}`); } await tap('[role=tab][data-t="0"]'); await tap("#s-book [data-g]"); await shot("06-term"); await btn("知道了");
  // 2b. 進階練習 4 關（選修）
  tag = "進階"; await tap("#c-back"); await tap("#h-tut"); await fits("練習入口"); await shot("03-lessons"); await tap('.row[data-n="1"]');
  const PLAN = [(n) => n === 5, (n) => n === 3, (n) => n === 5, () => false], WANT = ["17", "15", "26", "22"];
  for (let i = 0; i < 4; i++) {
    tag = `進階${i + 1}`; await btn("繼續");
    if (i === 3) { await page.waitForTimeout(60); await guide("停利單"); await covers(); await shot("L5-open"); await tap('[data-v=""]'); await covers(); await tap('[data-v="20"]'); await tap("#o-go"); }
    await wave(PLAN[i], { name: SHOT && `L${i + 2}` }); await covers(); await fits("結算"); await shot(`L${i + 2}-settle`);
    const got = await page.locator(".got").textContent(); need(got.includes(`你 ${WANT[i]}`), `進階第 ${i + 1} 關應該拿 ${WANT[i]}：${got}`); await tap("#s-settle [data-i]");
  }
  need((await data()).tut.every(Boolean), "進階沒記完成"); need((await data()).relics.includes(3), "紀念品沒進圖鑑"); await shot("L-done");
  // 2c. 舊存檔：故事自動補播一次，可以略過，之後不再播
  await open("舊存檔", { save: { ...SEEN(), story: undefined, calm: undefined, set: { time: "std" } } }); need((await scr()) === "story", "舊存檔應該補播故事"); await tap("#y-skip"); need((await scr()) === "home", "略過後應該回首頁"); await page.reload(); for (let i = 0; i < 3 && !(await page.waitForSelector("#h-go", { timeout: 4000 }).catch(() => 0)); i++) { console.log("重載：畫面停在", await scr().catch(() => "?"), await page.locator("#load").textContent().catch(() => "")); await page.reload(); } need((await scr()) === "home", "故事不該再播"); need((await data()).set.time === "off", "舊存檔的倒數應該關掉");
  // 3. 普通桌：鍵盤、停利單；換種子打到拿第 1 名，開放高手桌
  let ok = false; for (let s = 0; s < 12 && !ok; s++) { await open(`普通桌${s}`, { save: SEEN(), q: `?seed=smoke${s}`, speed: 25 }); await tap("#h-go"); need(!(await page.locator('[data-t="hard"].pri').count()), "高手桌應該鎖著"); await battle("mid", () => false, { stop: "20", key: true }); ok = (await data()).hard; }
  need(ok, "12 局都沒解鎖高手桌"); await shot("07-unlock"); await tap("#r-tb"); for (let i = 0; i < 6 && (await scr()) === "story"; i++) { await tap("#y-box"); await page.waitForTimeout(20); }
  // 4. 高手桌（減少動態）
  await open("高手桌", { save: SEEN({ hard: true }), still: true, speed: 25 }); await tap("#h-go"); await battle("hard", (n) => n >= 6, { name: SHOT && "hard" });
  // 5. 超時兩次會問還在嗎；暫停時倒數不動；放棄
  await open("超時", { save: SEEN({ set: { time: "std" } }), q: "?seed=t1", speed: 6 }); await tap("#h-go"); await tap('[data-t="easy"]'); await tap("#o-go"); await wave(() => true); await covers(); await tap("#s-settle [data-i]"); await tap("#o-go");
  await page.waitForFunction(() => /⏱/.test(document.querySelector("#t-sec").textContent)); await shot("08-timer"); await page.keyboard.press("Escape"); const t0 = await page.locator("#t-sec").textContent(); await page.waitForTimeout(700); need(t0 === (await page.locator("#t-sec").textContent()), "暫停時倒數還在走"); await shot("08-pause"); await btn("繼續");
  await page.waitForSelector("#sheet:has-text('還在嗎')", { timeout: 15000 }); await shot("08-late"); await btn("改成寬鬆倒數"); await btn("知道了"); need((await data()).set.time === "slow", "沒改成寬鬆"); await page.keyboard.press("Escape"); await btn("放棄這局"); await btn("放棄"); need((await scr()) === "home", "放棄後沒回首頁"); need(!(await data()).rec.easy, "放棄不該算勝負");
  // 6. 自訂停利單、設定、跳過教學
  await open("設定", { save: SEEN() }); await tap("#h-set"); await shot("09-settings"); await page.selectOption('[data-k="time"]', "off"); await page.check('[data-k="confirm"]'); await btn("知道了"); await tap("#h-go"); await tap('[data-t="easy"]'); await tap('[data-v="own"]'); await page.fill("#n-i", "61"); await btn("確定"); need((await page.locator("#n-e").textContent()).includes("5 到 60"), "61 應該被擋"); await page.fill("#n-i", "17"); await btn("確定"); await tap("#o-go");
  await page.waitForSelector("#t-exit:enabled"); need((await page.locator("#t-stop").textContent()).includes("17"), "停利小標不對"); await tap("#t-exit"); await btn("再想想"); await tap("#t-exit"); await btn("出場"); await wave(() => true);
  // 6b. 第 1 張就是警訊、帳面 0 點就出場：結算要正常（以前會整局卡住）
  let sd = 0; while (R.startWave(R.newGame({ seed: `z${sd}` })).order[0].k !== "h") sd++;
  await open("零點出場", { save: SEEN(), q: `?seed=z${sd}` }); await tap("#h-go"); await tap('[data-t="easy"]'); await tap("#o-go"); await wave(() => true); need((await page.locator(".got").textContent()).includes("你 0"), "應該入帳 0"); await fits("結算"); await tap("#s-settle [data-i]"); await page.waitForSelector("#o-go");
  await open("跳過教學", { save: { ...SEEN({ hints: [] }), tut: [0, 0, 0, 0, 0], end: false } }); need(await page.locator("#h-go").isDisabled(), "沒練習時對戰應該鎖著"); await shot("05-home-new"); await tap("#h-tut"); await covers(); await tap("#t-mute"); await btn("直接開始"); need(await page.locator("#h-go").isEnabled(), "跳過後對戰沒開放");
  // 7. 壞存檔不會卡住
  await open("壞存檔"); await page.evaluate(() => localStorage.setItem("sv.bubble", "{壞")); await page.reload(); for (let i = 0; i < 3 && !(await page.waitForSelector("#sheet .btn", { timeout: 4000 }).catch(() => 0)); i++) await page.reload(); await page.waitForSelector("#sheet .btn");
} catch (e) { errors.push(`${tag}: ${e.message.split("\n").slice(0, 3).join(" ")}`); await shot("99-fail").catch(() => {}); }
await browser.close();
const uniq = [...new Set(errors)]; if (uniq.length) { console.error(uniq.slice(0, 40).join("\n")); process.exit(1); } console.log(`✓ 冒煙測試通過（${VW}×${VH}）`);

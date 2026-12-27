// 冒煙測試：用觸控拖曳、點選、滑鼠各走一遍；console 不能有錯誤。
// 用法（repo 根目錄，playwright 不在本專案，用 NODE_PATH 指過去）：
//   NODE_PATH=~/.claude/skills/gstack/node_modules node games/yueyuetou/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import * as R from "../web/yue-rules.js";
import { solve, planMoves } from "../web/yue-solver.js";
const { chromium } = createRequire(import.meta.url)("playwright");

const URL_ = process.argv[2] || "http://127.0.0.1:8791/yue.html", SHOT = process.argv[3];
const [VW, VH] = (process.argv[4] || "375x548").split("x").map(Number);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const get = (f) => JSON.parse(readFileSync(new URL(`../web/yue/${f}.json`, import.meta.url), "utf8"));
const LV = get("levels"), XT = get("story").extra, QS = get("questions");
const errors = [], browser = await chromium.launch();
const need = (ok, t) => { if (!ok) throw new Error(t); };
let page, cdp, mode, tag;

async function open(m, { url = URL_, save = null, still = false, w = VW, h = VH } = {}) {
  mode = m; tag = m;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: m !== "mouse", isMobile: m !== "mouse", reducedMotion: still ? "reduce" : "no-preference" });
  page = await ctx.newPage(); cdp = await ctx.newCDPSession(page); page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`));
  page.on("console", (c) => { if (c.type() === "error") errors.push(`${tag}: ${c.text()}`); });
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem("sv.yue")) localStorage.setItem("sv.yue", s); }, JSON.stringify(save));
  await page.goto(url);
}
const shot = async (n) => { if (SHOT) { await page.waitForTimeout(350); await page.screenshot({ path: `${SHOT}/${n}.png` }); } };
const box = async (sel) => { const l = page.locator(sel).first(); await l.waitFor(); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(190); return l.boundingBox(); };
const tile = (id) => `#b-root .yt[data-id="${id}"]`;
const press = (sel) => (mode === "mouse" ? page.click(sel) : page.tap(sel));
const say = (t) => page.locator("#sheet .btn", { hasText: t }).first();
const btn = async (t) => { const l = say(t); await l.waitFor(); await (mode === "mouse" ? l.click() : l.tap()); };

/** 手指（或滑鼠）從一點拖到另一點。手指拖曳時牌在手指上方 36px，所以手指要落在目標下方。 */
async function drag(id, x, y) {
  const a = await box(tile(id)), x0 = a.x + a.width / 2, y0 = a.y + a.height / 2;
  if (mode === "mouse") { await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0, y0 - 12); await page.mouse.move(x, y, { steps: 6 }); await page.mouse.up(); } else {
    const ev = (type, X, Y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: X, y: Y }] });
    await ev("touchStart", x0, y0); for (let i = 1; i <= 7; i++) await ev("touchMove", x0 + ((x - x0) * i) / 7, y0 + ((y + 36 - y0) * i) / 7); await ev("touchEnd");
  }
  await page.waitForTimeout(200);
}
/** 做一步：拖曳或點選。 */
async function step(s) {
  const id = s.ids[0];
  if (mode === "tap") {
    const onHand = await page.locator(`#b-hand .yt[data-id="${id}"]`).count();
    await press(tile(id)); if (!onHand) await press("#b-pop button:nth-last-child(2)");  // 拿起這張
    if (s.to?.fresh) await press("#b-band");
    else { const t = s.swap || s.to.near; await press(tile(t)); const n = await page.locator("#b-pop button").allInnerTexts(); await press(`#b-pop button:nth-child(${s.swap ? 1 : n.length - (s.to.side === "L" ? 2 : 1)})`); }
    await page.waitForTimeout(180); return;
  }
  if (s.to?.fresh) { const b = await box("#b-band"); return drag(id, b.x + b.width / 2, b.y + b.height / 2); }
  await box(tile(id)); const b = await box(tile(s.swap || s.to.near));
  await drag(id, s.swap ? b.x + b.width / 2 : s.to.side === "L" ? b.x + 3 : b.x + b.width - 3, b.y + b.height / 2);
}
const id = (n, f) => LV[n - 1].hand.find((t) => R.face(t) === f);
const line = (n, fs) => fs.map((f, i) => ({ ids: [id(n, f)], to: i ? { near: id(n, fs[i - 1]), side: "R" } : { fresh: true } }));
const next = async (re) => { await page.waitForFunction((t) => !document.getElementById("yan").hidden && document.getElementById("yan-t").textContent.includes(t), re); };
const tapOn = async () => { await page.locator("#tapall").waitFor(); await press("#tapall"); await page.waitForTimeout(60); };
async function fits() {
  const r = await page.evaluate(() => { const b = (e) => document.querySelector(e).getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, w: innerWidth, ops: b("#s-play .disc").bottom, h: innerHeight, tab: b("#b-table").height, small: [...document.querySelectorAll("#s-play button")].filter((e) => e.getClientRects().length && !e.closest(".table") && !e.closest(".disc") && !e.closest("#yan")).map((e) => [e.id || e.dataset.id, e.getBoundingClientRect()]).filter(([, q]) => q.height < 36).map(([i]) => i) }; });
  need(r.sw <= r.w && r.ops <= r.h + 1 && r.tab >= 120, `${tag} 牌桌超出畫面 ${JSON.stringify(r)}`); need(!r.small.length, `按鈕太小 ${r.small}`);
}
/** 答一題：用選項文字找正解（選項會洗牌）；wrong 就挑別的。答完看解說再往下。 */
const slots = new Set();
async function answer(wrong, pic) {
  await page.locator("#q-ok").waitFor(); const t = await page.locator("#sheet h2").innerText(), q = QS.find((x) => x.q === t); need(q, "題庫找不到：" + t);
  const os = (await page.locator("[data-o]").allInnerTexts()).map((x) => x.slice(1).trim()), at = os.indexOf(q.opts[q.a]); need(at >= 0 && [...os].sort().join() === [...q.opts].sort().join(), "選項洗牌後內容不對：" + os); slots.add(at);
  if (pic) await shot(pic + "-q"); await press(`[data-o="${wrong ? (at + 1) % 4 : at}"]`); await press("#q-ok"); await page.locator("#sheet .res").waitFor();
  need((await page.locator("#sheet .ans.right").innerText()).includes(q.opts[q.a]) && (await page.locator("#sheet .ans.wrong").count()) === (wrong ? 1 : 0), "解說的正解不對"); if (pic) await shot(pic + "-a"); await press("#sheet .btn"); return q.id;
}
/** 動手試一次。 */
async function tryIt(n, pic) {
  await page.locator("#t-body").waitFor(); if (pic) await shot(pic + "-t0"); const b = (t) => press(`#t-btns button:has-text("${t}")`), text = () => page.locator("#t-say").innerText();
  if (n === 1) { await press('[data-n="2"]'); await page.locator('#t-btns button:has-text("接著答題")').waitFor(); need(/每個月 2 枚，六個月就有 12 枚/.test(await text()) && (await page.locator(".tpile i").count()) === 12, "小實驗 1：" + (await text())); }
  if (n === 2) for (let k = 0; k < 2; k++) { await press('[data-m="0"]'); const v = await page.locator(".tbar b").allInnerTexts(); need(/^(12|18|24) 塊$/.test(v[0]) && v[1] === "18 塊", "小實驗 2：" + v); if (!k) await b("再猜一次"); }
  if (n === 3) { for (let i = 0; i < 8; i++) await press('[data-k="s"]'); await b("過四季"); need(/8 枚全部受影響/.test(await text()), "小實驗 3：" + (await text())); }
  if (n === 4) { for (let i = 0; i < 3; i++) await press("#t-more"); await b("決定好了"); need(/少了 2 枚/.test(await text()), "小實驗 4：" + (await text())); }
  if (n === 7) { await press('[data-k="s"]'); need(/太重/.test(await text()), "點太重的欄沒有說明"); for (const k of ["f", "m", "c"]) await press(`[data-k="${k}"]`); need(/每欄都回到 5 枚/.test(await text()), "小實驗 7：" + (await text())); }
  if (n === 8) { for (let i = 0; i < 10; i++) await press(`[data-k="${"sfmc"[i % 4]}"]`); await b("過一季"); await page.waitForTimeout(100); if (pic) await shot(pic + "-t2"); need(/原本是/.test(await text()), "小實驗 8：" + (await text())); await b("調回"); }
  if (pic) { await page.waitForTimeout(900); await shot(pic + "-t1"); } const o = await page.evaluate(() => { const e = document.getElementById("sheet"); return e.scrollWidth - e.clientWidth; }); need(o <= 0, "小實驗橫向超出 " + o); await b("接著答題");
}
/** 過關後：動手試 → 兩題 → 成果。 */
async function learn(n, wrong, pic) { if (![5, 6].includes(n)) await tryIt(n, pic); const a = await answer(wrong, pic), b = await answer(false); need(a !== b, "兩題重複"); need(QS.find((x) => x.id === a).lv === n, "第 1 題不是本章"); await page.locator("#sheet .res").waitFor(); if (pic) await shot(pic + "-end"); }
/** 看完一段故事（一句一句點），回傳看到幾句。 */
async function cut(pic) {
  await page.waitForFunction(() => document.body.dataset.scr === "pro" && document.getElementById("pro-box")?.dataset.st !== "end"); let last = "", k = 0;
  for (;;) {
    const [scr, n, st, o, h] = await page.evaluate(() => { const b = document.getElementById("pro-box"); return [document.body.dataset.scr, b?.dataset.n, b?.dataset.st, b ? b.scrollHeight - b.clientHeight : 0, document.getElementById("pro-h")?.textContent]; });
    if (scr !== "pro" || st === "end") return k; if (st !== "done" || h + n === last) { await page.waitForTimeout(40); continue; }
    need(o <= 0, `故事「${h}」${n} 超出對話框`); last = h + n; k++; if (pic) await shot(`${pic}-${k}`); await page.waitForTimeout(270); await press("#pro-box");
  }
}
async function seal() { await page.locator("#stamp").waitFor(); await page.waitForTimeout(330); await press("#stamp"); }

/** 把序章看完：每句等打完再點，回傳看到的句子編號。 */
const PRO = JSON.parse(readFileSync(new URL("../web/yue/story.json", import.meta.url))).prologue, PN = PRO.flatMap((s, i) => s.lines.map((_, k) => `${i}-${k}`));
const proAt = (n, st) => page.waitForFunction(([n, st]) => { const b = document.getElementById("pro-box"); return b?.dataset.n === n && b.dataset.st === st; }, [n, st]);
async function prologue(m, pic = true) {
  for (const n of PN) { await proAt(n, "done"); const o = await page.evaluate(() => { const b = document.getElementById("pro-box"); return b.scrollHeight - b.clientHeight; }); need(o <= 0, `序章 ${n} 超出對話框 ${o}px`); if (pic) await shot(`${m}-03-pro${n}`); await page.waitForTimeout(270); await press("#pro-box"); }
}
/** 序章節奏：第一下只補完、連點不漏句、略過、減少動態、重看不動進度。 */
async function pace() {
  const at = () => page.evaluate(() => { const b = document.getElementById("pro-box"); return [b.dataset.n, b.dataset.st].join(" "); });
  await open("tap", { save: { v: 1, ok: true } }); tag = "序章節奏"; await press("#h-go"); await page.locator("#s-pro.card").waitFor(); await shot("pro-card"); await proAt("0-0", "type"); { const w = await page.evaluate(() => document.getElementById("pro-who").firstChild.textContent); need(w === "阿記", "沒填暱稱時名字不對：" + w); } await press("#pro-box"); need((await at()) === "0-0 done", "第一下應該只補完：" + (await at()));
  const seen = await page.evaluate(async () => { const b = document.getElementById("pro-box"), seen = [], t0 = performance.now(); while (b.isConnected && document.body.dataset.scr === "pro" && performance.now() - t0 < 40000) { if (b.dataset.st === "done" && seen[seen.length - 1] !== b.dataset.n) seen.push(b.dataset.n); b.click(); await new Promise((r) => setTimeout(r, 40)); } return seen; });
  need(seen.join() === PN.join(), "狂點時漏句：" + seen); await page.waitForFunction(() => document.getElementById("pro-h")?.textContent.startsWith("一月")); await page.context().close();
  await open("tap", { save: { v: 1, ok: true } }); await press("#h-go"); await proAt("0-0", "type"); await press("#pr-skip"); await page.locator("#sheet .story").waitFor(); need(/前情/.test(await page.locator("#sheet .story").innerText()), "略過沒有前情"); await page.context().close();
  const save = { v: 1, ok: true, name: "小安", pro: true, stars: { 1: 3, 2: 2 }, terms: [], asked: {}, tut: false };
  await open("tap", { save, still: true }); await press("#h-set"); await shot("pro-settings"); await press("#st-pro"); await prologue("again", false); await page.locator("#h-go").waitFor();
  const D = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.yue"))); need(D.stars[1] === 3 && D.stars[2] === 2 && D.pro, "重看序章動到進度"); await page.context().close(); console.log("✓ 序章節奏、略過、重看");
}
/** 從同意畫面打到第 4 章結束（含全部教學步驟）。 */
async function story(m, opt) {
  await open(m, opt); await shot(`${m}-01-consent`); await btn("我了解");
  await page.fill("#h-name", "小測"); await shot(`${m}-02-home`); await press("#h-go");
  await prologue(m);
  // 第 1 章
  need((await cut(`${m}-10-o1`)) === 3, "第 1 章前故事句數不對"); await page.locator("#tapall").waitFor(); await fits();
  await shot(`${m}-11-tut`); await tapOn(); await tapOn(); need(await page.locator("#legend .yt").count() === 4, "沒有公會對照卡"); await shot(`${m}-12-legend`); await tapOn(); await shot(`${m}-12-tut3`); await tapOn(); await page.locator("#mask:not([hidden])").waitFor(); await shot(`${m}-13-mask`);
  const s1 = line(1, ["s1", "s2", "s3"]); await step(s1[0]); await page.waitForTimeout(150); await shot(`${m}-14-mask2`); await step(s1[1]); await step(s1[2]); await page.waitForTimeout(150); await shot(`${m}-15-done`);
  await press("#o-done"); await page.locator("#stamp").waitFor(); await shot(`${m}-16-stamp`); await seal(); await tapOn(); await learn(1, false, `${m}-17`); await btn("下一章"); need((await cut(`${m}-19-e1o2`)) === 7, "第 1、2 章間故事句數不對");
  // 第 2 章：故意放錯一次
  await tapOn(); await tapOn(); const a = line(2, ["m2", "m3", "m4"]), b = line(2, ["c2", "c3", "c4"]);
  await step(a[0]); await step(a[1]); await step({ ids: [id(2, "c4")], to: { near: id(2, "m3"), side: "R" } }); await shot(`${m}-21-wrong`);
  need(await page.locator("#yan.err").isVisible(), "放錯沒有提醒"); await press("#o-undo");
  for (const s of [a[2], ...b]) await step(s); await press("#o-done"); await seal(); await tapOn(); await learn(2, true, `${m}-22`); await btn("下一章"); need((await cut()) === 6, "第 2、3 章間故事句數不對");
  // 第 3 章
  await tapOn(); await tapOn(); for (const s of line(3, ["s7", "f7", "m7"])) await step(s);
  await next("10"); await step({ ids: [id(3, "c10")], to: { near: id(3, "m7"), side: "R" } }); await shot(`${m}-31-mix`); await tapOn(); await page.waitForTimeout(100); await press("#o-undo"); await tapOn();
  for (const s of line(3, ["s10", "m10", "c10"])) await step(s); await press("#o-done"); await seal(); await tapOn(); await learn(3, false, `${m}-32`); await btn("下一章"); need((await cut(`${m}-33-e3o4`)) === 7, "第 3、4 章間故事句數不對");
  // 第 4 章
  for (let i = 0; i < 4; i++) { await page.locator("#tapall").waitFor(); if (i === 2) await shot(`${m}-41-ice`); await tapOn(); }
  await page.locator("#yan-go:visible").waitFor(); await press("#yan-go");
  for (const s of line(4, ["f3", "f4", "f5"])) await step(s); await press("#o-done"); need(/30/.test(await page.locator("#b-status").innerText()), "未滿 30 點沒有說明"); await shot(`${m}-42-ice18`);
  for (const s of line(4, ["s6", "m6", "c6"])) await step(s); await press("#o-done"); await seal(); await tapOn(); await learn(4, false, `${m}-43`); await btn("回地圖"); need((await cut()) === 3, "第 4 章後故事句數不對"); await page.locator("#s-map .node").first().waitFor(); await shot(`${m}-44-map`);
  const D = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.yue"))); need(JSON.stringify(D.stars) === '{"1":3,"2":2,"3":3,"4":3}', "星等不對 " + JSON.stringify(D.stars));
  await page.context().close(); console.log(`✓ ${m}：第 1～4 章`);
}
/** 第 5～8 章＋加場：接第 4 章的舊存檔（沒有新欄位）。委託、教學、兩段加場。 */
async function town(m, opt = {}) {
  const seen = Object.fromEntries([1, 2, 3, 4].flatMap((n) => ["o" + n, "e" + n, "t" + n]).map((k) => [k, 1]));
  await open(m, { save: { v: 1, ok: true, name: "", pro: true, stars: { 1: 3, 2: 2, 3: 3, 4: 3 }, terms: [], log: {}, seen, tut: true }, ...opt }); tag = m + " 第 5 章"; await press("#h-go");
  const oks = () => page.evaluate(() => [...document.querySelectorAll("#p-want .want")].map((e) => +e.classList.contains("ok")).join("")), st = () => page.locator("#b-status").innerText();
  const on = async (v, w) => need((await oks()) === v, `${tag} ${w}：委託狀態 ${await oks()}，應該是 ${v}`);
  const seal2 = async (p) => { await press("#o-done"); await page.locator("#stamp").waitFor({ timeout: 4000 }).catch(async () => need(false, `${tag} 沒過關：${await st()}`)); await shot(p); await seal(); };
  const bid = (n, f) => LV[n - 1].board.flat().find((t) => R.face(t) === f), to = (a, b, side = "R") => ({ ids: [a], to: { near: b, side } }), fresh = (a) => ({ ids: [a], to: { fresh: true } });
  need((await cut(`${m}-50-o5`)) === 4, "第 5 章前句數"); await page.locator("#tapall").waitFor(); await fits(); need(/不計時/.test(await page.locator("#p-sec").innerText()), "第一次玩不該計時：" + (await page.locator("#p-sec").innerText())); await on("0", "開局"); await shot(`${m}-51-tut`); await tapOn();
  await next("金庫12"); await shot(`${m}-52-mask`); await step(to(id(5, "f12"), bid(5, "s12"))); await on("1", "放好金庫12"); need(/四個公會合作開工/.test(await st()), "沒有說開工：" + (await st())); await page.waitForTimeout(1500); await shot(`${m}-53-all`);
  await press("#p-want .want"); await page.locator("#sheet .blanks").waitFor(); need((await page.locator("#sheet .blanks .yt").count()) === 4, "示範張數不對"); await shot(`${m}-54-want`); await btn("繼續"); need(!(await page.locator("#o-hint").isDisabled()), "看委託不該算提示");
  await step(to(id(5, "f4"), bid(5, "f5"), "L")); await step(to(id(5, "f8"), bid(5, "f7"))); await step(to(id(5, "m8"), bid(5, "m9"), "L")); await seal2(`${m}-55-stamp`); await learn(5, false, `${m}-56`); await btn("下一章"); need((await cut(`${m}-57-e5o6`)) === 6, "第 5、6 章間句數");
  // 第 6 章：先排成「牌都對、委託沒做到」的另一種解
  tag = m + " 第 6 章"; await fits(); await on("00", "開局"); await shot(`${m}-60-open`); const c5 = bid(6, "c5"), s4 = bid(6, "s4");
  await step(to(id(6, "m8"), bid(6, "m9"), "L")); await step(to(id(6, "m7"), id(6, "m8"), "L")); await step(to(id(6, "s1"), bid(6, "s2"), "L")); await step(to(id(6, "c13"), bid(6, "c12"))); await on("10", "食堂連四個月"); await step(to(id(6, "m5"), c5)); await on("11", "四家合作");
  await step(to(bid(6, "s5"), s4)); await on("10", "拿走魔晶5"); await press("#o-done"); need(/委託還差：四個公會同月合作/.test(await st()), "沒說還差哪件：" + (await st())); await shot(`${m}-61-short`); need(await page.locator("#stamp").isHidden(), "委託沒做到不該過關");
  await press("#o-undo"); await on("11", "上一步之後"); await seal2(`${m}-62-stamp`); await learn(6, true, `${m}-63`); await btn("下一章"); need((await cut(`${m}-64-e6o7`)) === 7, "第 6、7 章間句數");
  // 第 7 章：拆牌教學
  tag = m + " 第 7 章"; await page.locator("#tapall").waitFor(); await fits(); await on("10", "開局"); await shot(`${m}-70-tut`); await tapOn(); await shot(`${m}-71-tut2`); await tapOn(); await next("拆下來"); await shot(`${m}-72-mask`); const s5 = bid(7, "s5");
  await step(fresh(s5)); await on("10", "拆下魔晶5，燈不熄"); await next("再把"); await shot(`${m}-73-mask`); await step(to(id(7, "m5"), s5)); await step(to(id(7, "c5"), id(7, "m5"))); await on("11", "三家合作"); await next("從這章起"); await page.waitForTimeout(1300); await shot(`${m}-74-done`); await seal2(`${m}-75-stamp`);
  await learn(7, false, `${m}-76`); await btn("下一章"); need((await cut(`${m}-77-e7o8`)) === 6, "第 7、8 章間句數");
  tag = m + " 第 8 章"; await fits(); await on("00", "開局"); await shot(`${m}-80-open`); for (const x of planMoves(LV[7], solve(LV[7]).solutions.find((q) => q.groups.some((y) => y.length === 4)).groups)) await step(x); await on("11", "排完"); await page.waitForTimeout(1300); await shot(`${m}-81-done`); await seal2(`${m}-82-stamp`);
  await learn(8, false, `${m}-83`); await btn("去加場"); need((await cut(`${m}-84-e8x`)) === 6, "加場前句數");
  // 加場：做完一件、拆開再做下一件
  tag = m + " 加場"; await fits(); await on("0", "開局"); await shot(`${m}-90-open`); const [a, b] = solve(XT).solutions, X = (f) => f + "a";
  for (const x of planMoves(XT, a.groups)) await step(x); await page.waitForTimeout(200); need(/換下一件/.test(await st()), "沒有換下一件：" + (await st())); await on("0", "第二段"); await page.waitForTimeout(1200); await shot(`${m}-91-stage2`);
  await press("#o-done"); need(/還差/.test(await st()), "第二段沒做不該過"); for (const n of [4, 5, 6]) { await step(fresh(X("s" + n))); await step(to(X("f" + n), X("s" + n))); await step(to(X("m" + n), X("f" + n))); if (n === 5) await shot(`${m}-92-half`); }
  await on("1", "三組合作"); await page.waitForTimeout(1500); await shot(`${m}-93-done`); await seal2(`${m}-94-stamp`); await shot(`${m}-95-end`); await btn("回地圖"); await page.locator("#s-map .extra").waitFor(); await shot(`${m}-96-map`); void b;
  const D = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.yue"))); need(JSON.stringify(D.stars) === '{"1":3,"2":2,"3":3,"4":3,"5":3,"6":2,"7":3,"8":3}' && D.seen.x13, "紀錄不對 " + JSON.stringify(D.stars));
  await press('#s-map [data-n="5"]'); need(/60/.test(await page.locator("#sheet").innerText()), "重玩應該有倒數"); await page.context().close(); console.log(`✓ ${m}：第 5～8 章、加場`);
}
/** 練習桌：12 個盤面照解題器的步驟打完。 */
async function lab(m) {
  await open(m, { ...(m === "mouse" ? { w: 1440, h: 900 } : {}), url: URL_ + "?lab=1", save: { v: 1, ok: true } }); await page.locator("#s-lab .node").first().waitFor(); await shot(`${m}-lab`);
  for (const l of LV) {
    tag = `${m} 練習桌 ${l.n}`; await press(`#s-lab [data-n="${l.n}"]`); await fits(); if (m !== "tap") await shot(`${m}-lab${l.n}`);
    for (const s of planMoves(l, solve(l).solutions[0].groups)) await step(s);
    await press("#o-done"); await page.locator("#stamp").waitFor({ timeout: 3000 }).catch(async () => { await shot("fail"); throw new Error(`${tag} 沒過關：${await page.locator("#b-status").innerText()}`); }); await seal(); await btn("回選單");
  }
  await page.context().close(); console.log(`✓ ${m}：練習桌 12 盤`);
}
/** 拖曳自動擺放：空白處併組、放置帶一定開新組、偏一點也吸得到、同公會自動排序。 */
async function feel() {
  await open("touch", { url: URL_ + "?lab=1", save: { v: 1, ok: true } }); tag = "自動擺放"; await press('#s-lab [data-n="1"]');
  const groups = () => page.evaluate(() => [...document.querySelectorAll("#b-table .yg")].map((g) => [...g.querySelectorAll(".yt")].map((t) => t.dataset.id.slice(0, -1)).join(" ")));
  const tb = await box("#b-table"), bx = tb.x + tb.width / 2, by = tb.y + tb.height * 0.6, [s1, s2, s3] = ["s1", "s2", "s3"].map((f) => id(1, f)), last = async () => (await groups()).pop();
  await drag(s1, bx, by); need((await last()) === "s1", "空白處沒有開新組");
  // 拖曳途中：空白處看得到虛線空位；靠近一組時整組亮框、有插入線
  { const a = await box(tile(s3)), ev = (type, X, Y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: X, y: Y }] });
    await ev("touchStart", a.x + 20, a.y + 20); await ev("touchMove", a.x + 20, a.y); await ev("touchMove", bx, by + 36); await page.locator(".yg.tgt").waitFor({ timeout: 4000 }).catch(() => need(false, "併組沒有亮框")); await page.locator("#b-line").waitFor({ timeout: 4000 }).catch(() => need(false, "併組沒有插入線")); await shot("feel-join");
    const b = await box("#b-band"); await ev("touchMove", b.x + 40, b.y + 18 + 36); await page.locator("#b-band.on").waitFor({ timeout: 4000 }).catch(() => need(false, "放置帶沒有亮")); await shot("feel-band"); await ev("touchEnd"); await page.waitForTimeout(250); }
  need((await groups()).slice(-2).join("|") === "s1|s3", "拖到放置帶沒有開新組：" + (await groups()));
  await drag(s2, bx, by); need((await groups()).length === 6, "兩組都接得上時應該開新組"); await press("#o-undo");
  await drag(s3, bx, by); need((await last()) === "s1 s3", "空白處沒有併進未完成的組：" + (await groups()));
  const g = await box(`#b-table .yg:has(.yt[data-id="${s1}"]) .tiles`);
  await drag(s2, g.x + g.width + 30, g.y + g.height + 24); need((await last()) === "s1 s2 s3", "偏離一點沒有吸進去或沒排序：" + (await groups()));
  await press("#o-undo"); await drag(s2, g.x + 4, g.y + 26); need((await last()) === "s1 s2 s3", "放在左邊沒有自動排到中間"); await shot("feel-done");
  await press("#o-done"); await seal(); await page.context().close(); console.log("✓ 拖曳自動擺放");
}
/** 講解中直接從手牌滑起來；滑哪裡頁面都不動；牌組超出桌面時桌面仍可捲。 */
async function fixed() {
  await open("touch", { save: { v: 1, ok: true, name: "", pro: true, stars: {}, tut: true } }); tag = "固定畫面"; await press("#h-go"); await press("#pr-skip"); await page.locator("#tapall").waitFor();
  const ev = (type, X, Y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: X, y: Y }] });
  const swipe = async (x, y, x2, y2) => { await ev("touchStart", x, y); for (let i = 1; i <= 8; i++) { await ev("touchMove", x + ((x2 - x) * i) / 8, y + ((y2 - y) * i) / 8); await page.waitForTimeout(16); } await ev("touchEnd"); await page.waitForTimeout(250); };
  const still0 = async (w) => { const v = await page.evaluate(() => [scrollX, scrollY, document.body.scrollTop, document.documentElement.scrollTop, visualViewport.offsetTop, document.getElementById("yue").getBoundingClientRect().top]); need(v.every((x) => x === 0), w + " 時頁面被拉動：" + v); };
  const t = await page.locator("#b-table").boundingBox(), a = await page.locator(tile(id(1, "s1"))).boundingBox();
  await swipe(a.x + 20, a.y + 25, t.x + t.width / 2, t.y + t.height * 0.55 + 36); await still0("講解中拖牌");
  need(await page.locator(`#b-table .yt[data-id="${id(1, "s1")}"]`).count(), "講解中從手牌滑上去沒有放到桌上"); await next("再把2和3");
  const h = await page.locator("#b-hand").boundingBox(); for (const [w, x, y] of [["滑手牌空隙", h.x + 8, h.y + 30], ["滑按鈕", 60, h.y + h.height + 30], ["滑桌面背景", t.x + t.width - 20, t.y + t.height * 0.6]]) { await swipe(x, y, x, y - 160); await still0(w); await swipe(x, y - 100, x, y + 60); await still0(w); }
  for (const f of ["s2", "s3"]) await step({ ids: [id(1, f)], to: { near: id(1, "s1"), side: "R" } });
  await press("#o-done"); await seal(); await page.locator("#legend:visible").waitFor(); await tapOn(); await tapOn(); await press("#t-skip"); await page.locator("#q-ok").waitFor(); await page.context().close();
  // 橫放的矮畫面：桌面一定放不下，要能在框內捲
  await open("touch", { w: 640, h: 400, url: URL_ + "?lab=1", save: { v: 1, ok: true } }); await press('#s-lab [data-n="9"]'); await page.locator("#b-table.over").waitFor(); const b = await page.locator("#b-table").boundingBox();
  await swipe(b.x + b.width - 70, b.y + b.height - 40, b.x + b.width - 70, b.y - 60); need(await page.evaluate(() => document.getElementById("b-table").scrollTop > 0), "桌面超出時不能捲"); await still0("捲桌面");
  await page.context().close(); console.log("✓ 講解中拖牌、固定畫面");
}
/** 重玩：舊存檔可用、看過的故事和小實驗不再出現、答錯的題會回來、答對後移除。 */
async function review() {
  const seen = Object.fromEntries(["o1", "e1", "t1", "o2"].map((k) => [k, 1]));
  await open("tap", { save: { v: 1, ok: true, name: "", pro: true, stars: { 1: 2, 2: 2 }, terms: ["定期定額"], asked: { 1: 1 }, tut: false, seen, log: { "lv01-a": { n: 1, bad: true } } }, still: true }); tag = "重玩複習";
  await press("#h-go"); await cut(); await press("#p-menu"); await page.locator("#sheet .btn").last().tap(); await btn("離開").catch(() => {}); if (await page.locator("#s-map .node").first().isVisible().catch(() => false) === false) await page.locator("#sheet .btn").last().tap();
  const D = () => page.evaluate(() => JSON.parse(localStorage.getItem("sv.yue"))); const ids = [];
  for (let k = 0; k < 2; k++) {
    await press('#s-map [data-n="1"]'); await press("#sheet .btn"); await page.locator("#s-play").waitFor(); need((await page.evaluate(() => document.body.dataset.scr)) === "play", "重玩又播故事");
    for (const s of line(1, ["s1", "s2", "s3"])) await step(s); await press("#o-done"); await seal(); need(!(await page.locator("#t-body").count()), "重玩又出現小實驗");
    ids.push(await answer(false), await answer(false)); await page.locator("#sheet .res").waitFor(); await btn("回地圖"); await page.locator("#s-map .node").first().waitFor();
  }
  need(ids[1] === "lv01-a" && ids[0] !== "lv01-a", "答錯的題沒有回來：" + ids); need(new Set(ids).size === 4, "題目太快重複：" + ids); const d = await D(); need(!d.log["lv01-a"].bad && d.stars[1] === 3 && d.stars[2] === 2, "紀錄不對 " + JSON.stringify(d)); await page.context().close(); console.log("✓ 重玩、複習、舊存檔");
}
/** 電腦版：操作欄在右不重疊、不溢出、牌不被切；滑鼠自動擺放；玩到一半縮放視窗進度不變。 */
async function desk() {
  const look = (n) => page.evaluate((n) => { const b = (e) => document.querySelector(e).getBoundingClientRect(), t = b("#b-table"), bad = [];
    if (document.documentElement.scrollWidth > innerWidth) bad.push("橫向捲動"); if (b(".board").right > b(".ops").left + 1) bad.push("操作欄蓋到牌桌"); if (b(".ops").left < innerWidth - 341) bad.push("操作欄不在右邊");
    for (const e of ["#p-menu", ".ops", "#s-play .disc", "#b-hand"]) { const r = b(e); if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight + 1) bad.push(e + " 超出畫面"); }
    for (const y of document.querySelectorAll("#b-table .yt")) if (y.getBoundingClientRect().right > t.right) { bad.push("牌被切掉"); break; } const f = document.querySelector("#b-table .yt").getBoundingClientRect(), hd = document.querySelector("#b-hand .yt").getBoundingClientRect(), cs = getComputedStyle(document.body); if (Math.abs(f.height - parseFloat(cs.getPropertyValue("--th"))) > 1 || Math.abs(hd.width - parseFloat(cs.getPropertyValue("--hw"))) > 1) bad.push("牌尺寸和樣式不一致"); return bad.map((x) => n + "：" + x); }, n);
  for (const [w, h] of [[1000, 700], [1280, 720], [1440, 900], [1920, 1080]]) for (const n of [9, 12]) {
    await open("mouse", { w, h, url: URL_ + "?lab=1", save: { v: 1, ok: true } }); tag = `電腦版 ${w}×${h} 第 ${n} 關`; await press(`#s-lab [data-n="${n}"]`); await page.waitForTimeout(150); await shot(`desk-${w}-${n}`); const r = await look(tag); need(!r.length, r.join("、")); await page.context().close(); }
  await open("mouse", { w: 1440, h: 900, url: URL_ + "?lab=1", save: { v: 1, ok: true } }); tag = "電腦版自動擺放"; await press('#s-lab [data-n="1"]');
  const groups = () => page.evaluate(() => [...document.querySelectorAll("#b-table .yg")].map((g) => [...g.querySelectorAll(".yt")].map((t) => t.dataset.id.slice(0, -1)).join(" ")).join("|")), tb = await box("#b-table"), bx = tb.x + tb.width / 2, by = tb.y + tb.height * 0.6;
  await drag(id(1, "s3"), bx, by); await drag(id(1, "s1"), bx, by); need((await groups()).endsWith("|s1 s3"), "空白處沒有併組：" + (await groups()));
  const g = await box(`#b-table .yg:has(.yt[data-id="${id(1, "s1")}"]) .tiles`), was = await groups();
  for (const [w, h] of [[800, 900], [390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); need((await groups()) === was, `縮到 ${w} 後牌局變了`); await fits(); }
  await drag(id(1, "s2"), g.x + g.width + 50, g.y + g.height + 36); need((await groups()).endsWith("|s1 s2 s3"), "偏離一點沒有吸進去：" + (await groups()));
  await press("#o-done"); await seal(); await page.context().close(); console.log("✓ 電腦版面");
}
/** 時間到、提示、選單暫停、略過說明。 */
async function timeout(still) {
  const done = { v: 1, ok: true, name: "", pro: true, stars: { 1: 3, 2: 3, 3: 3 }, tut: false };
  await open("tap", { save: done, still }); tag = "時間到" + (still ? "（減少動態）" : ""); await press("#h-go"); await cut();
  await page.waitForTimeout(1300); await press("#p-menu"); const t0 = await page.locator("#p-sec").innerText(); await page.waitForTimeout(1500); need((await page.locator("#p-sec").innerText()) === t0, "選單打開時沒有暫停"); await btn("繼續");
  await press("#o-hint"); need(await page.locator(".yt.hint").count(), "提示沒有標牌"); await shot(`hint${still ? "-still" : ""}`); await step(line(4, ["f3"])[0]);
  await page.waitForFunction(() => !document.getElementById("p-sec").textContent.startsWith("0:0") || true); console.log("  等倒數走完…");
  await page.locator("#sheet:visible").waitFor({ timeout: 75000 }); await shot(`timeup${still ? "-still" : ""}`); if (still) await press("#sheet .btn");
  await btn("回地圖"); const D = await page.evaluate(() => JSON.parse(localStorage.getItem("sv.yue"))); need(!D.stars[4], "時間到不該有星"); await page.context().close(); console.log(`✓ ${tag}`);
}
try {
  const only = process.env.ONLY?.split(","), run = async (k, f) => { if (!only || only.includes(k)) await f(); };
  await run("feel", feel);
  await run("pace", pace); await run("review", review); await run("fixed", fixed); await run("desk", desk);
  await run("lab", () => lab("touch")); await run("lab", () => lab("tap")); await run("lab", () => lab("mouse"));
  await run("story", () => story("touch")); await run("story", () => story("tap")); await run("mouse", () => story("mouse", { w: 1440, h: 900 }));
  await run("town", () => town("touch")); await run("town", () => town("tap")); await run("townm", () => town("mouse", { w: 1440, h: 900 }));
  await run("time", () => timeout(false)); await run("time", () => timeout(true));
} catch (e) { if (SHOT) await page.screenshot({ path: `${SHOT}/fail.png` }).catch(() => {}); console.error(`✗ ${tag}：`, e.message, e.stack.split("\n").filter((l) => l.includes("smoke.mjs")).slice(0, 4).join("\n")); process.exitCode = 1; }
await browser.close();
if (errors.length) { console.error("console 錯誤：\n" + errors.join("\n")); process.exitCode = 1; } else console.log("console 沒有錯誤");

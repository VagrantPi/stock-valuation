// 從 design/ 的定稿轉出 web/yue/*.json（文字逐字照抄，不在這裡改寫）。
// 用法（repo 根目錄）：node games/yueyuetou/scripts/build_data.mjs    design/ 不進版控，沒有它就不能重跑。
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const dir = new URL("../design/", import.meta.url), out = new URL("../web/yue/", import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), "utf8");
const write = (f, o) => { mkdirSync(out, { recursive: true }); writeFileSync(new URL(f, out), JSON.stringify(o, null, 1) + "\n"); };

// ── 委託（SPEC §4b）：run＝這個公會連續 n 個月、set＝這幾個公會同月合作；times 要幾組。site＝合作時蓋什麼
const SITE = { 5: "bridge", 6: "dike", 7: "store", 8: "inn" };
const ALL = ["s", "f", "m", "c"];
const WANT = { 5: [{ set: ALL }], 6: [{ run: "c", n: 4 }, { set: ALL }], 7: [{ run: "s", n: 3 }, { set: ["s", "m", "c"] }], 8: [{ run: "f", n: 3, times: 2 }, { set: ALL }] };

// ── 關卡：01-numbers.md §4 的桌面與手牌；參數照 §3 總表；解法照 §4 的「解法」（第 10、12 關用「其一」）
const SUIT = { 半: "s", 金: "f", 傳: "m", 民: "c" };
const num = read("01-numbers.md");
const SOL = {
  1: "s1 s2 s3", 2: "m2 m3 m4|c2 c3 c4", 3: "s7 f7 m7|s10 m10 c10", 4: "f3 f4 f5|s6 m6 c6",
  5: "f4 f5 f6 f7 f8|m8 m9 m10 m11|s12 f12 m12 c12", 6: "m7 m8 m9 m10 m11|s1 s2 s3 s4|c10 c11 c12 c13|s5 f5 m5 c5",
  7: "s2 s3 s4|s5 m5 c5", 8: "f3 f4 f5|f5 f6 f7 f8 f9|s10 f10 m10 c10", 9: "f1 f2 f3|f5 f6 f7|s4 f4 m4|s8 s9 s10 s11",
  10: "s13 f13 m13 c13|s10 s11 s12 s13", 11: "m6 m7 m8|s3 c3 J", 12: "f5 m5 c5|f6 m6 c6|s5 s6 s7|s4 f4 m4 c4|f10 f11 f12 f13",
};
// 提示亮哪張（§3「提示亮哪張」）：tile 要動的牌，to 它該去的位置（new 是新組；桌上的牌是接到它旁邊）
const HINT = { 1: ["s1", "new"], 2: ["m2", "new"], 3: ["s7", "new"], 4: ["f3", "new"], 5: ["f4", "f5"], 6: ["m8", "m9"], 7: ["s5"], 8: ["f3"], 9: ["f4"], 10: ["s13", "s12"], 11: ["J"], 12: ["s6"] };
const MOVED = [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 2];
const TOPIC = ["定期定額", "分批投入", "分散投資", "緊急預備金", "持續投入", "投資紀律", "再平衡", "資產配置", "拆開重組", "年終獎金", "通膨與機會成本", "綜合"];
const copy = JSON.parse(read("14-copy.json"));
const Z = (id) => copy.find((c) => c.element.startsWith(`[${id}]`)).text;
const levels = [];
for (let n = 1; n <= 12; n++) {
  const sec = num.slice(num.indexOf(`### 4.${n} 第`)), seen = {};
  const tiles = (t) => [...t.matchAll(/([半金傳民])(\d+)|★/g)].map((m) => { const f = m[0] === "★" ? "J" : SUIT[m[1]] + m[2]; seen[f] = (seen[f] || 0) + 1; return f + " ab"[seen[f]]; });
  const board = sec.match(/桌面：(.+)/)[1].replace(/（.*?）/g, "").split("｜").map(tiles);
  const hand = tiles(sec.match(/手牌：(.+)/)[1]);
  const say = n === 4 ? ["金庫3、4、5排一條，三個6排一群。", "兩組加起來，剛好30點。"] : (() => { const k = n < 4 ? 65 + (n - 1) * 2 : 71 + (n - 5) * 2; return [Z(`Z${k}`), Z(`Z${k + 1}`)]; })();
  levels.push({ n, topic: TOPIC[n - 1], board, hand, ...(n === 4 ? { ice: true } : {}), sec: n < 4 ? 0 : 60, live: n <= 6, moved: MOVED[n - 1], hint: { tile: HINT[n][0], to: HINT[n][1] || null }, solution: SOL[n].split("|").map((g) => g.split(" ")), say, ...(WANT[n] ? { stages: [WANT[n]], site: SITE[n] } : {}) });
}
write("levels.json", levels);
// 加場（第 8 章後）：同一批牌做完一件，拆開再做下一件
const extra = { n: 13, topic: "夏夜市集", board: [["s4a", "s5a", "s6a"], ["f4a", "f5a", "f6a"]], hand: ["m4a", "m5a", "m6a"], sec: 0, live: true, hints: [{ tile: "m4", to: "new" }, { tile: "s4", to: null }], solution: [["s4", "f4", "m4"], ["s5", "f5", "m5"], ["s6", "f6", "m6"]], stages: [[{ run: "m", n: 3 }], [{ set: ["s", "f", "m"], times: 3 }]], site: "fair" };

// ── 題庫：第 1～8 章用 39 題（殘局題＋借用同觀念的對戰題，做對戰時再協調）
const QMAP = { 1: "lv01-a lv01-b lv02-a duel-01 duel-02 duel-03 duel-04", 2: "lv02-b lv05-a duel-05 duel-06", 3: "lv03-a lv03-b duel-07 duel-08 duel-09 duel-10 duel-11", 4: "lv04-a lv04-b duel-19 duel-20 duel-21", 5: "lv05-b duel-30", 6: "lv06-a lv06-b duel-29", 7: "lv07-a lv07-b lv08-a duel-12 duel-13 duel-14 duel-15", 8: "lv08-b duel-16 duel-17 duel-18" };
const bank = JSON.parse(read("04-questions.json"));
const qs = Object.entries(QMAP).flatMap(([lv, ids]) => ids.split(" ").map((id) => { const q = bank.find((x) => x.id === id); return { id, lv: +lv, terms: q.terms, q: q.stem, opts: ["A", "B", "C", "D"].map((k) => q.options[k]), a: "ABCD".indexOf(q.answer), why: q.explanation }; }));
write("questions.json", qs);

// ── 文案：14-copy.json 去掉這次用不到的畫面（對戰、結算、每日委託…），用編號當鍵
const skip = /對戰|結算|每日|電腦|結局|公會等級/;
write("copy.json", Object.fromEntries(copy.filter((c) => !skip.test(c.screen)).map((c) => [c.element.match(/^\[(\w+)\]/)[1], c.text])));

// ── 劇情：06-story.md §3 序章 6 格、§4b 章節間故事
const story = read("06-story.md");
const pro = story.slice(story.indexOf("## 3. 序章"), story.indexOf("## 4. 12 章開場"));
const parse = (b) => {
  const [head, ...rest] = b.split("\n"), lines = [];
  for (const l of rest.map((x) => x.trim()).filter((x) => x && x !== "---")) {
    const m = l.match(/^(?!（)([^：（]+)(?:（([^）]*)）)?：(.+)$/);
    if (m) lines.push({ who: m[1], act: m[2] || null, t: m[3] }); else lines.push({ who: null, act: l.replace(/^（|）$/g, ""), t: null });
  }
  return { place: head.replace("**", ""), lines };
};
const scenes = pro.split(/\*\*第 \d 格｜/).slice(1).map(parse);
const mid = story.slice(story.indexOf("## 4b. 章節間故事"), story.indexOf("## 5. 結局")), ch = {};  // o1＝第 1 章前、e1＝第 1 章後、o13＝加場前
for (const m of mid.matchAll(/\*\*(?:第 (\d) 章|加場)(前|後)｜([\s\S]+?)(?=\n\*\*(?:第 \d 章|加場)|$)/g)) ch[(m[2] === "前" ? "o" : "e") + (m[1] || 13)] = { ...parse(m[3].replace(/^>.*$/gm, "")), art: m[1] && m[2] === "前" ? "town" : "eve", ...(/^[46]前/.test(m[1] + m[2]) ? { art: "eve", fx: "rain" } : {}) };

// ── 教學：08-tutorial.md §3 第 1～4 章的阿研台詞（去掉字數標記）
const tut = {};
for (const m of read("08-tutorial.md").matchAll(/^\| ([1-8]-\d) \| ([^|]+) \| [^|]+ \| ([^|]+) \| [^|]+ \| ([^|]+) \|$/gm)) {
  const clean = (t) => t.replace(/（\d+[^）]*）/g, "").trim();
  const say = clean(m[3]).replace(/^（放好第一組時）/, "");
  tut[m[1]] = { kind: m[2].startsWith("操作") ? "do" : "tap", say: /^（/.test(say) ? null : say };
}
// 教學做錯時阿研說的話（08 §3「做錯時」欄），逐字核對過才寫進去
const ERR = { suit1: "紅框是不合法，要同一個公會喔。", apart: "三張要靠在一起，才算一組。", hand: "手牌要全部放上桌喔。", suit: "順子要同一個公會。", few: "一組至少要 3 張。", mix: "這組數字不同，不能同組。", dup: "同數群每個公會只放一張。", ice: "應急金存滿前，桌上不能動。" };
for (const t of Object.values(ERR)) if (!read("08-tutorial.md").includes(t)) throw new Error("定稿裡找不到：" + t);
tut.err = ERR;
write("story.json", { prologue: scenes, ch, tut, extra });
console.log(`關卡 ${levels.length}、題目 ${qs.length}、文案 ${Object.keys(JSON.parse(readFileSync(new URL("copy.json", out)))).length}、序章 ${scenes.length} 格、章節故事 ${Object.keys(ch).length} 段、教學 ${Object.keys(tut).length - 1} 步`);

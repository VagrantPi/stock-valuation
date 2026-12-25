// 資料檢查：程式用到的文案編號都存在、會看到的字沒有禁用詞、時代與名詞齊全。改資料或文案編號後必跑。
import { readFileSync, readdirSync } from "node:fs";
import { SCRIPT } from "../web/bubble-tutorial.js";
import { NEW, OVER, STOPS, TRAIT } from "../web/bubble-new.js";
import { TALE } from "../web/bubble-1637.js";
const at = (p) => new URL(p, import.meta.url), js = (f) => JSON.parse(readFileSync(at(`../web/bubble/${f}.json`), "utf8")), C = js("copy"), X = js("content"), bad = [];
const src = readdirSync(at("../web/")).filter((f) => f.endsWith(".js")).map((f) => [f, readFileSync(at(`../web/${f}`), "utf8")]);
let used = 0;
for (const k of Object.keys(OVER)) if (!(k in C)) bad.push(`改寫的 ${k} 不在定稿裡`);
for (const [f, t] of src) if (f !== "bubble-new.js") for (const [, id] of t.matchAll(/"(N[A-Z]-[\w]+)"/g)) { used++; if (!(id in NEW)) bad.push(`${f} 用到不存在的句子 ${id}`); }
for (const [k, t] of Object.entries(NEW)) if (/^NK-(?!note)/.test(k) && [...t.replace(/<[^>]+>|\{[^}]+\}/g, "")].length > 28) bad.push(`街上版 ${k} 超過 28 字`);
for (const k of Object.keys(NEW)) if (/^N[A-Z]-/.test(k) && !src.some(([f, t]) => f !== "bubble-new.js" && t.includes(`"${k}"`))) bad.push(`句子 ${k} 沒有用到`);
for (const [f, t] of src) for (const [, id] of t.matchAll(/["'.](?=[A-Z]{2}(?:\d\d|\d-))((?:CM|FI|HM|PR|TB|WO|PL|EV|CR|TP|YN|LN|WS|GS|UN|ED|PA|RQ|CD|TU|TS|HT|ST|ER)\d[\w-]*)\b/g)) { used++; if (!(id in C)) bad.push(`${f} 用到不存在的文案 ${id}`); }
for (const s of SCRIPT) for (let n = 1; n < 8; n++) for (const l of [...s.out(n), ...s.peek(n), ...s.crash, ...s.end({ solo: n % 2, took: n, best: 4 })]) { if (!(l[0] in C || l[0] in NEW)) bad.push(`教學稿 ${l[0]} 不存在`); }
const all = [...Object.entries(C), ...X.eras.flatMap((e) => [...e.warn, ...e.bull, e.relic.name, e.relic.text].map((t, i) => [`${e.year}-${i}`, t])), ...X.terms.flatMap((t) => [[t.id, t.def], [t.id, t.ex]]), ...Object.entries(X.lines), ...src.flatMap(([f, t]) => [...t.matchAll(/`[^`]*`|"[^"\n]*"/g)].map((m) => [f, m[0]]))];
// 每頁字數上限（2026-12-25 使用者嫌太複雜）：進站、真實結局連帶走的一句話、判斷回顧，各 60 字以內
const len = (t) => [...t.replace(/<[^>]+>/g, "").replace(/\{[^}]+\}/g, "00")].length;
STOPS.forEach((x, i) => { if (len(x.open) > 60) bad.push(`第 ${i + 1} 站進站 ${len(x.open)} 字`); if (len(x.end + x.take) > 60) bad.push(`第 ${i + 1} 站結局 ${len(x.end + x.take)} 字`); if (!x.src.length || x.src.some((q) => !/^https:/.test(q.u))) bad.push(`第 ${i + 1} 站沒有出處`); });
for (const k of ["NR-hold", "NR-out"]) if (len(NEW[k] + NEW["NR-why"]) > 60) bad.push(`判斷回顧 ${k} 太長：${len(NEW[k] + NEW["NR-why"])}`);
if (STOPS.length !== 5 || Object.values(TRAIT).some((t) => t.length > 6)) bad.push("五站或對手個性不齊");
// 故事版：每句 32 字以內、線索每人好壞各 3 句、出處要有連結
const TL = [], walk = (v, k) => (typeof v === "string" ? TL.push([k, v]) : v && typeof v === "object" && Object.entries(v).forEach(([q, x]) => walk(x, `${k}.${q}`))); walk(TALE, "1637"); all.push(...TL);
for (const [k, t] of TL) if (!/\.(src|real|note)\b/.test(k.replace(/clues.*note$/, "")) && len(t) > 32) bad.push(`${k} 有 ${len(t)} 字：${t}`);
for (const w of ["k", "an", "heng"]) for (const g of ["good", "weak"]) if (TALE.clues[w]?.[g]?.length !== 3 || TALE.clues[w][g].some((c) => !c.lines.length || !c.note)) bad.push(`${w} 的 ${g} 線索不齊`);
if (TALE.days.length !== 7 || TALE.dates.length !== 8 || TALE.asks.length !== 3 || !TALE.src.length || TALE.src.some((q) => !/^https:/.test(q.u))) bad.push("1637 劇情資料不齊");
const BAN = ["下注", "梭哈", "押", "明牌", "穩賺", "保證", "賭", "籌碼", "Diamant", "Incan", "印加", "鴻源", "自殺", "待審稿"];
for (const [id, t] of all) for (const w of BAN) if (t.includes(w)) bad.push(`${id} 有禁用詞「${w}」：${t.slice(0, 40)}`);
if (X.eras.length !== 5 || X.eras.some((e) => e.warn.length !== 5 || e.bull.length !== 6 || !e.relic.name || !e.src.length || e.src.some((s) => !/^https?:/.test(s.u)))) bad.push("時代資料不齊");
if (X.terms.length !== 9 || X.terms.some((t) => !t.src.length)) bad.push("名詞資料不齊");
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`✓ 文案引用 ${used} 處、玩家看得到的文字 ${all.length} 條，沒有問題`);

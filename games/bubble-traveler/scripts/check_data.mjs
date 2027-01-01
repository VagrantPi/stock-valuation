// 資料檢查：程式用到的句子都存在、沒有多餘句子、沒有禁用詞、牌文夠短、史實有出處。改文字後必跑。
import { readFileSync, readdirSync } from "node:fs";
import { TEXT, SOURCES, CHECKED } from "../web/bubble-text.js";
const at = (p) => new URL(p, import.meta.url), bad = [], len = (t) => [...t.replace(/<[^>]+>|\{[^}]+\}/g, "")].length;
const src = readdirSync(at("../web/")).filter((f) => /\.(js|html)$/.test(f)).map((f) => [f, readFileSync(at(`../web/${f}`), "utf8")]), code = src.filter(([f]) => f !== "bubble-text.js").map(([, t]) => t).join("\n");
const used = new Set([...code.matchAll(/"((?:ND-\w+|(?:CM|FI|HM|ST|AB)\d\d|SRCD))"|\bC\.((?:CM|FI|HM|ST|AB)\d\d|SRCD)\b/g)].map((m) => m[1] || m[2]));
for (const id of used) if (!(id in TEXT)) bad.push(`用到不存在的句子 ${id}`);
for (const id of Object.keys(TEXT)) if (!used.has(id)) bad.push(`句子 ${id} 沒有用到`);
for (const p of ["a", "h", "j", "f", "l", "b"]) for (let i = 0; i < 5; i++) if (len(TEXT[`ND-${p}${i}`]) > 16) bad.push(`警訊 ND-${p}${i} 超過 16 字`);
for (const p of ["c", "o", "p", "g", "q", "d"]) for (let i = 0; i < 6; i++) if (len(TEXT[`ND-${p}${i}`]) > 16) bad.push(`好消息 ND-${p}${i} 超過 16 字`);
for (let i = 0; i < 5; i++) if (len(TEXT[`ND-k${i}`]) !== 4) bad.push(`警訊名 ND-k${i} 要剛好 4 字`);
if (SOURCES.length !== 5 || SOURCES.some((a) => !a.length || a.some((s) => !s.t || !/^https:/.test(s.u))) || !/^\d{4}-\d\d-\d\d$/.test(CHECKED)) bad.push("出處不齊");
for (const w of ["下注", "梭哈", "押", "明牌", "穩賺", "保證", "賭", "籌碼", "Diamant", "Incan", "印加", "鴻源", "自殺", "待審稿"]) for (const [id, t] of [...Object.entries(TEXT), ...src.map(([f, t]) => [f, t.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")])]) if (t.includes(w)) bad.push(`${id} 有禁用詞「${w}」`);
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log(`✓ ${used.size} 句文字都對得上，出處 ${SOURCES.flat().length} 筆，沒有問題`);

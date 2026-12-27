// 檢查劇本：每格的圖都存在、字數沒超過、每關都有、沒有禁用的字；檔名不和別的遊戲或網站撞名。用法：node scripts/check_data.mjs
import { readFileSync, readdirSync, existsSync } from "node:fs";
import * as T from "../web/raven-td-story.js";
import { LEVELS, newGame } from "../web/raven-td-rules.js";
const root = new URL("../", import.meta.url), bad = [], weave = readFileSync(new URL("web/raven-weave.js", root), "utf8"), scenes = new Set([...weave.slice(weave.indexOf("const SCENES"), weave.indexOf("const FACE")).matchAll(/^  (\w+)\(G/gm)].map((m) => m[1]));
const panels = [...T.PROLOGUE, ...T.LEVELS.flatMap((l) => [...(l.open || []), ...(l.done || [])]), ...T.CHAPTER2, ...T.WINTER.flat(), ...Object.values(T.ENDINGS).flatMap((f) => [1, 2, 3].flatMap((n) => f(n)))];
for (const [who, text, pic] of panels) { if (!scenes.has(pic)) bad.push(`沒有這張圖 ${pic}：${text}`); if (text.length > 42) bad.push(`太長 ${text.length} 字：${text}`); if ((text.match(/[。？！]/g) || []).length > 3) bad.push("超過三句：" + text); if (typeof who !== "string") bad.push("沒寫誰說的：" + text); }
if (T.LEVELS.length !== LEVELS.length) bad.push("劇本和規則的關數不同");
LEVELS.forEach((l, i) => { for (let y = 1; y <= l.years; y++) { const s = Object.assign(newGame(i, y), { year: y }); if (T.raven(s).length > 24) bad.push("渡鴉的話太長：" + T.raven(s)); } });
const all = ["raven-td-story.js", "raven-td.js"].map((f) => readFileSync(new URL("web/" + f, root), "utf8")).join("\n").replace(/^\s*\/\/.*$/gm, "");
for (const w of ["諸神黃昏", "Ragnar", "免費", "擊敗", "打倒", "保證獲利"]) if (all.includes(w)) bad.push("禁用的字：" + w);
for (const f of readdirSync(new URL("web/", root), { recursive: true }).filter((f) => f.includes("."))) for (const d of ["../../web/static/", ...readdirSync(new URL("../", root)).filter((g) => g !== "raven" && !g.includes(".")).map((g) => `../${g}/web/`)]) if (existsSync(new URL(d + f, root))) bad.push(`檔名重複：${d}${f}`);
console.log(bad.length ? bad.join("\n") : `通過：${panels.length} 格故事、${T.CODEX.length} 則圖鑑`); process.exit(bad.length ? 1 : 0);

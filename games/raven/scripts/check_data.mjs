// 檢查資料檔：程式用到的文案編號都存在、沒有沒填的 {變數} 名稱打錯、年表長度與格式正確、檔名不和別的遊戲或網站撞名。
// 用法：node scripts/check_data.mjs
import { readFileSync, readdirSync, existsSync } from "node:fs";
const root = new URL("../", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8"), bad = [];
const copy = JSON.parse(read("web/raven/copy.json")), cfg = JSON.parse(read("web/raven/config.json")), tables = JSON.parse(read("web/raven/tables.json")), js = read("web/raven.js");
const ids = new Set(js.match(/\b(?:CM|OP|YS|PV|YR|LK|YE|RP|LE|PS|QR|TF|ER|SR|CR)\d+b?\b|\bTU2-\d+\b|\bTU90\b/g));
for (const id of ids) if (!(id in copy.text)) bad.push("沒有這條文案：" + id);
for (const [, id, vars] of js.matchAll(/\bt\("([A-Z]+[\d-]+b?)", \{([^}]*)\}/g)) for (const [, v] of copy.text[id]?.matchAll(/\{([^}]+)\}/g) || []) if (!new RegExp(`(^|[ ,])${v}([ ,:]|$)`).test(vars) && id !== "YE38") bad.push(`${id} 少填 {${v}}`);
for (const [k, w] of Object.entries(tables)) if (w.length !== cfg.levels[1].years || w.some((y) => typeof y.ret !== "number")) bad.push("年表 " + k + " 格式不對");
for (const a of cfg.recurring_accidents) if (!copy.accidents[a.name]) bad.push("意外沒有說明：" + a.name);
for (const f of readdirSync(new URL("web/", root), { recursive: true }).filter((f) => f.includes("."))) for (const d of ["../../web/static/", ...readdirSync(new URL("../", root)).filter((g) => g !== "raven" && !g.includes(".")).map((g) => `../${g}/web/`)]) if (existsSync(new URL(d + f, root))) bad.push(`檔名重複：${d}${f}`);
console.log(bad.length ? bad.join("\n") : `通過：用到 ${ids.size} 條文案`); process.exit(bad.length ? 1 : 0);

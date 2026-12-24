// 把定稿（design/，不進 git）轉成 web/bubble/*.json。文字逐字照抄，只拿掉給審稿人看的「（待審稿人確認）」。
// 用法：node games/bubble-traveler/scripts/build_data.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url), get = (f) => JSON.parse(readFileSync(at(`../design/${f}`), "utf8"));
const raw = get("14-copy.json"), rows = Array.isArray(raw) ? raw : Object.values(raw).find((v) => Array.isArray(v) && v.length > 300), c = get("04-content.json");
const SKIP = new Set(["CD37", "CD38", "TU34", "TS5-05b", "TU37"]);  // 定稿說明已被取代或不用；DY＝每日一關（第二批）
const copy = {}; for (const r of rows) if (r.text != null && !r.id.startsWith("DY") && !SKIP.has(r.id)) copy[r.id] = r.text;
const KEYS = ["talk", "newbies", "detached", "leverage", "policy"], clean = (t) => t.replace(/[（(][^（）()]*待審稿人確認[)）]/g, "");
const lines = {}; for (const k of c.settlement_lines.concepts) for (const l of k.lines) lines[l.id] = l.text; for (const t of c.best_exit.templates) lines[t.id] = t.text;
const usedBy = (e) => [...new Set([...KEYS.flatMap((k) => e.warnings[k].sources || []), ...e.bullish.flatMap((b) => b.sources || []), ...(e.souvenir.sources || [])])];
const src = (id) => { const s = c.sources[id]; if (!s) throw new Error(`找不到來源 ${id}`); return { t: s.title, u: s.url }; };
const content = {
  eras: c.eras.map((e) => ({ year: e.year, warn: KEYS.map((k) => e.warnings[k].text), bull: e.bullish.map((b) => b.text), relic: { name: e.souvenir.name, text: e.souvenir.text }, src: usedBy(e).map(src) })),
  terms: c.glossary.filter((g) => g.phase === "MVP").map((g) => ({ id: g.id, term: g.term, alias: g.alias.replace(/^—$/, ""), def: g.definition, ex: g.example, org: clean(g.source_org), src: (g.sources || []).map(src) })),
  lines, checked: c.meta.checked,
};
mkdirSync(at("../web/bubble/"), { recursive: true });
const put = (f, d) => writeFileSync(at(`../web/bubble/${f}.json`), JSON.stringify(d, null, 1) + "\n");
put("copy", copy); put("content", content);
console.log(`文案 ${Object.keys(copy).length} 條、名詞 ${content.terms.length}、時代 ${content.eras.length}、結算句 ${Object.keys(lines).length}`);

// 產生文章之間的關鍵字連結：讀 scripts/terms.json（關鍵字表）和所有 web/static/read-*.html，寫出 web/static/links-data.js。
// 用法：node scripts/build_links.mjs。新增或改寫文章、改關鍵字表之後都要重跑，產出一起 commit。
//   terms    關鍵字：t 名稱、m 內文裡的寫法、one 一句話、main 主要講它的文章
//            nb 太常見的詞，不列進反向連結
//   seen[k]  哪些文章提到這個詞（文章 id，依清單順序）
//   back[id] 哪些文章提到這一篇講的東西：[文章 id, 那句話]
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), DIR = path.join(ROOT, "web/static");
const terms = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/terms.json"), "utf8"));
const ctx = { window: {}, localStorage: { getItem: () => null } }; vm.runInNewContext(fs.readFileSync(path.join(DIR, "articles.js"), "utf8"), ctx);
const list = ctx.window.SVArticles.list, text = (h) => h.replace(/<[^>]+>/g, "").replace(/&lt;[^&]*?&gt;/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const docs = list.map((a) => {
  let h = fs.readFileSync(path.join(DIR, a.href), "utf8"); h = h.slice(h.indexOf("<main"), h.indexOf("</main>"));
  // 開頭標籤、導覽、選項、圖例、小字註腳（.muted，例如「不含股利」）不算「提到」；圖說寫在 data-note
  h = h.replace(/<section class="rd-head">[\s\S]*?<\/section>/, "").replace(/<nav[\s\S]*?<\/nav>/g, "").replace(/<div class="rd-(?:opts|legend)">[\s\S]*?<\/div>/g, "").replace(/<h3>[\s\S]*?<\/h3>/g, "").replace(/<p class="muted[\s\S]*?<\/p>/g, "").replace(/<a class="rd-deepl"[\s\S]*?<\/a>/g, "").replace(/<div class="rd-src">[\s\S]*?<\/div>/g, "");
  const blocks = [...h.matchAll(/<(p|li|small)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => text(m[2])).concat([...h.matchAll(/<div class="rd-step"[^>]*><div>([\s\S]*?)<\/div>/g)].map((m) => text(m[1])), [...h.matchAll(/data-note="([^"]*)"/g)].map((m) => text(m[1])));
  // 結尾「接著看」連到別篇也算提到（同一季的下一篇不算，那只是順序）
  const nx = a.season > 2 && h.match(/<div class="rd-next">\s*<p>([\s\S]*?)<\/p>\s*<a href="read-([\w-]+)\.html"/);
  return { id: a.id, next: nx && [nx[2], text(nx[1])], said: blocks.flatMap((b) => b.split(/(?<=[。？！])/)).map((s) => s.trim()).filter((s) => s.length > 5) };
});
const seen = {}, back = {};
for (const t of terms) {
  seen[t.id] = [];
  for (const d of docs) {
    const s = d.said.filter((x) => t.m.some((w) => x.includes(w))).sort((a, b) => Math.abs(a.length - 32) - Math.abs(b.length - 32))[0]; if (!s) continue;
    seen[t.id].push(d.id);
    if (t.main && !t.nb && t.main !== d.id && t.m[0] === t.t && !(back[t.main] ??= []).some((x) => x[0] === d.id)) back[t.main].push([d.id, s, t.id]);
  }
}
for (const d of docs) if (d.next && !(back[d.next[0]] ??= []).some((x) => x[0] === d.id)) back[d.next[0]].push([d.id, d.next[1]]);
fs.writeFileSync(path.join(DIR, "links-data.js"), `// 由 scripts/build_links.mjs 產生，不要手改\nwindow.SVLinks=${JSON.stringify({ terms, seen, back })};\n`);
console.log(`關鍵字 ${terms.length} 個、文章 ${docs.length} 篇；沒有文章提到：${terms.filter((t) => !seen[t.id].length).map((t) => t.t).join("、") || "無"}`);

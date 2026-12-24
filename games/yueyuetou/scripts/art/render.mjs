// 把場景輸出成 webp：NODE_PATH=<playwright 位置> node games/yueyuetou/scripts/art/render.mjs <輸出資料夾> 場景:寬x高[:品質] …
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = new URL("./", import.meta.url), root = new URL("../../../../web/static/", import.meta.url), [out, ...jobs] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const sv = createServer((q, r) => { const p = q.url.split("?")[0]; try { const b = readFileSync(p.startsWith("/vendor/three/") && !p.includes("..") ? new URL("." + p, root) : new URL("." + p.replace(/^.*\//, "/"), here)); r.setHeader("content-type", p.endsWith(".js") ? "text/javascript" : "text/html"); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0, "127.0.0.1"); await new Promise((r) => sv.on("listening", r));
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
for (const j of jobs) { const [s, wh, q = ".84", as = s] = j.split(":"), [w, h] = wh.split("x"), p = await b.newPage(); p.on("console", (m) => m.type() === "error" && console.log(m.text())); p.on("pageerror", (e) => console.log(String(e))); const t = Date.now(); await p.goto(`http://127.0.0.1:${sv.address().port}/scene.html?s=${s}&w=${w}&h=${h}`); await p.waitForFunction(() => window.OUT || window.ERR, null, { timeout: 180000 }); const e = await p.evaluate(() => window.ERR); if (e) { console.log(e); process.exitCode = 1; } else { const d = Buffer.from((await p.evaluate((x) => OUT(+x), q)).split(",")[1], "base64"); writeFileSync(`${out}/${as}.webp`, d); console.log(as, wh, (d.length / 1024 | 0) + " KB", (Date.now() - t) / 1000 + "s"); } await p.close(); }
await b.close(); sv.close();

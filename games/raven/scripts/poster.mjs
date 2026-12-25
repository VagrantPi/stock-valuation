// 產生學習頁入口海報 web/promo/raven/poster.webp（900×1350，圖上不放字）。用法：node poster.mjs [本機網址] [輸出檔]
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const [base = "http://127.0.0.1:8797", out = "poster.webp"] = process.argv.slice(2);
const b = await chromium.launch(), p = await b.newPage(); await p.goto(base + "/raven-td.html");
const url = await p.evaluate(async () => { const V = await import("/raven-weave.js"), c = document.createElement("canvas"), o = document.createElement("canvas"); V.poster(c); o.width = 900; o.height = 1350; o.getContext("2d").drawImage(c, 0, 0, 900, 1350); return o.toDataURL("image/webp", 0.86); });
writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();

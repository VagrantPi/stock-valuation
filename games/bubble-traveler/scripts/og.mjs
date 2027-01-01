// 連結預覽圖 1200×630 → web/og-bubble.png。用法：NODE_PATH=~/.claude/skills/gstack/node_modules node scripts/og.mjs
import { createRequire } from "node:module";
import { scene } from "../web/bubble-art.js";
const { chromium } = createRequire(import.meta.url)("playwright"), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>*{margin:0}body{width:1200px;height:630px;overflow:hidden;background:#14181B;position:relative;font-family:"Noto Sans TC","PingFang TC",sans-serif;color:#fff}svg{position:absolute;inset:0;width:1200px;height:630px}div{position:absolute;inset:auto 0 0;padding:120px 64px 48px;background:linear-gradient(#0000,#0B0E10 55%)}h1{font:700 92px/1.15 "Noto Serif TC","Songti TC",serif}h2{font-size:46px;margin-top:10px;color:#F2B84B}p{font-size:26px;margin-top:14px;color:#D5DBDE}</style>${scene("home").replace(/<svg /, '<svg preserveAspectRatio="xMidYMid slice" ')}<div><h1>泡沫時光旅人</h1><h2>崩盤前，你會先走嗎？</h2><p>試玩版・和朋友比同一副牌・約 5 分鐘・不構成投資建議</p></div>`);
await p.screenshot({ path: new URL("../web/og-bubble.png", import.meta.url).pathname }); await b.close();

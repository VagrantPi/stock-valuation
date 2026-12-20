// 產生連結預覽圖 web/quiz/og.png（1200×630），用遊戲內同一支 drawCard 畫。
// 用法：先在 repo 根目錄跑 `python3 web/server.py 8799`，再 `node games/night-quiz/scripts/og.mjs [http://127.0.0.1:8799/quiz.html]`
import { chromium } from 'playwright';
import { writeFileSync, readFileSync } from 'node:fs';

const URL_ = process.argv[2] || 'http://127.0.0.1:8799/quiz.html';
const C = JSON.parse(readFileSync(new URL('../web/quiz/config.json', import.meta.url)));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(URL_);
const b64 = await page.evaluate(async (C) => {
  const { drawCard } = await import('./quiz-share.js');
  const blob = await drawCard({ who: 'miao-boss', title: '深夜股海猜謎王', line: '六章故事、160 題，邊玩邊學理財',
    dare: C.share.dare, url: C.share.url, disc: C.disclaimer.short, size: 'og' });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (const x of buf) s += String.fromCharCode(x);
  return btoa(s);
}, C);
await browser.close();
const out = new URL('../web/quiz/og.png', import.meta.url);
writeFileSync(out, Buffer.from(b64, 'base64'));
console.log('已輸出', out.pathname);

// 圖片清單：掃 web/quiz/img/，產生 manifest.json（每個檔的內容雜湊前 8 碼與大小）。
// 遊戲用 ?h=雜湊 抓圖：內容沒變網址就不變，service worker 可以永久快取；換掉哪張只重抓那張。進度條照大小算。
// 換圖後一定要重跑（check_data.mjs 會擋）。用法（repo 根目錄）：node games/night-quiz/scripts/build_art.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = new URL('../web/quiz/img/', import.meta.url);

export function scan() {
  const out = {};
  for (const f of readdirSync(DIR).sort()) {
    if (!/\.(jpg|webp|svg|png)$/.test(f)) continue;
    const buf = readFileSync(new URL(f, DIR));
    out[f] = { h: createHash('sha256').update(buf).digest('hex').slice(0, 8), size: buf.length };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = scan();
  writeFileSync(new URL('manifest.json', DIR), JSON.stringify(m, null, 1) + '\n');
  const kb = Object.values(m).reduce((a, x) => a + x.size, 0) / 1024;
  console.log(`圖片清單：${Object.keys(m).length} 個檔、共 ${Math.round(kb)} KB → web/quiz/img/manifest.json`);
}

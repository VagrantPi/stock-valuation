// 佔位圖產生器：正式生圖完成前，用斜切色塊與剪影代替（SPEC「美術與 UI」配色）。
// 用法（repo 根目錄）：node games/night-quiz/scripts/placeholders.mjs
// 會覆蓋 web/quiz/img/ 底下同名的 .svg；正式圖做好後直接換掉檔案（同名、或改 json 裡的檔名）就好，這支不用再跑。
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = new URL('../web/quiz/img/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const RED = '#D7141A', INK = '#111111', PAPER = '#F5F2EB', GOLD = '#F2C230';
const dots = (id, color, r = 2.2, gap = 9) => `<pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="${gap / 2}" cy="${gap / 2}" r="${r}" fill="${color}"/></pattern>`;

// 角色半身：頭＋肩膀剪影，身上一個識別字（只是佔位，正式圖不放字）
const CHARS = {
  me: { fill: PAPER, mark: '你', ink: INK },
  miao: { fill: GOLD, mark: '喵', ink: INK, ears: true },
  'miao-boss': { fill: INK, mark: '喵', ink: GOLD, ears: true, line: GOLD },
  suoha: { fill: RED, line: PAPER, mark: '梭', ink: PAPER },
  panic: { fill: RED, line: PAPER, mark: '慌', ink: PAPER },
  wang: { fill: RED, line: PAPER, mark: '王', ink: PAPER },
  moon: { fill: RED, line: PAPER, mark: '月', ink: PAPER },
  auntie: { fill: RED, line: PAPER, mark: '姨', ink: PAPER },
};
for (const [k, c] of Object.entries(CHARS)) {
  const line = c.line || INK;
  const ears = c.ears ? `<path d="M132 96 L150 40 L182 84 Z M268 96 L250 40 L218 84 Z" fill="${c.fill}" stroke="${line}" stroke-width="10" stroke-linejoin="round"/>` : '';
  writeFileSync(new URL(`${k}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480">
<defs>${dots('d', c.fill === INK ? 'rgba(242,194,48,.35)' : 'rgba(17,17,17,.22)')}</defs>
<g transform="translate(14 10)">
<path d="M40 480 L70 330 Q90 280 200 268 Q310 280 330 330 L360 480 Z" fill="${INK}" transform="translate(10 8)"/>
<path d="M40 480 L70 330 Q90 280 200 268 Q310 280 330 330 L360 480 Z" fill="${c.fill}" stroke="${line}" stroke-width="10" stroke-linejoin="round"/>
<path d="M40 480 L70 330 Q90 280 200 268 Q310 280 330 330 L360 480 Z" fill="url(#d)"/>
${ears}
<circle cx="208" cy="176" r="98" fill="${INK}"/>
<circle cx="200" cy="168" r="98" fill="${c.fill}" stroke="${line}" stroke-width="10"/>
<circle cx="200" cy="168" r="98" fill="url(#d)"/>
<text x="200" y="420" text-anchor="middle" font-family="Noto Sans TC, PingFang TC, sans-serif" font-weight="900" font-size="96" fill="${c.ink}" transform="skewX(-8) translate(56 0)">${c.mark}</text>
</g></svg>
`);
}

// 背景 9:16：重要元素放上半部（下半部會被對話框與選項蓋住）
const BGS = {
  'bg-stage': { base: INK, band: RED, spot: true },
  'bg-hall': { base: '#2A2A2A', band: INK, spot: false },
  'bg-lounge': { base: '#3A1012', band: INK, spot: false },
  'bg-seats': { base: INK, band: '#2A2A2A', spot: true },
  'bg-room-night': { base: '#0B0F1E', band: '#1C2340', spot: false, moon: true },
  'bg-room-dawn': { base: '#F5F2EB', band: '#F2C230', spot: false },
};
for (const [k, b] of Object.entries(BGS)) {
  const spot = b.spot ? `<path d="M540 0 L380 1100 L700 1100 Z" fill="${PAPER}" opacity=".10"/><ellipse cx="540" cy="1120" rx="260" ry="60" fill="${PAPER}" opacity=".12"/>` : '';
  const moon = b.moon ? `<circle cx="820" cy="300" r="90" fill="${PAPER}" opacity=".85"/><circle cx="860" cy="270" r="90" fill="${b.base}"/>` : '';
  writeFileSync(new URL(`${k}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
<defs>${dots('d', 'rgba(245,242,235,.07)', 3, 14)}</defs>
<rect width="1080" height="1920" fill="${b.base}"/>
<path d="M0 380 L1080 180 L1080 560 L0 760 Z" fill="${b.band}"/>
<path d="M0 1240 L1080 1040 L1080 1920 L0 1920 Z" fill="${INK}" opacity=".55"/>
${moon}${spot}
<rect width="1080" height="1920" fill="url(#d)"/>
</svg>
`);
}
console.log(`佔位圖：${Object.keys(CHARS).length} 個角色、${Object.keys(BGS).length} 張背景 → web/quiz/img/`);

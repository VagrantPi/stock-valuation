// 文章／入口封面：用品牌元素（量尺刻度、黃銅指針、襯線大字）畫成 SVG 字串。不用插畫或照片。
// 前後端共用（首頁在瀏覽器畫；之後 scripts/build_articles.mjs 會在 Node 產生文章頁），所以只產生字串、不碰 DOM 或瀏覽器 API。
// 封面固定用深色底（不隨淺色／深色主題切換），像雜誌封面；文字對比在兩種主題下都一樣。
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /** 色調：[底色, 刻度與小字的強調色]。依分類選，不代表估值或漲跌（那兩組顏色只用在數據上） */
  const TONE = { ink: ["#17302A", "#E2C384"], blue: ["#1B2F4E", "#E9CF95"], rust: ["#4A1F12", "#F0C98A"] };

  /**
   * @param {object} o
   * @param {string} o.term   主字（2～4 個中文字最好看）
   * @param {string} [o.en]   上方英文小字
   * @param {string} [o.big]  右側大數字（例：28×、6 / 8）
   * @param {string} [o.sub]  大數字下的說明（例：例子：KO）
   * @param {number} [o.at]   黃銅指針位置 0～1（量尺由左到右）；省略時放 0.62
   * @param {"ink"|"blue"|"rust"} [o.tone]
   * @param {string} [o.label] 給螢幕閱讀器的說明；省略時用 term
   * @param {number} [o.h]   高度（寬固定 800；預設 500，頭條用較扁的 420）
   */
  function cover(o) {
    const w = 800, h = Math.max(380, o.h || 500), base = h - 70, [bg, ac] = TONE[o.tone] || TONE.ink;
    const ticks = [];
    for (let i = 0; i <= 80; i++) {
      const x = 40 + (i * (w - 80)) / 80, major = i % 10 === 0, t = major ? 26 : i % 5 === 0 ? 16 : 8;
      ticks.push(`<line x1="${x}" y1="${base}" x2="${x}" y2="${base - t}" stroke-opacity="${major ? 0.9 : 0.45}" stroke-width="${major ? 2 : 1.2}"/>`);
    }
    const at = Math.max(0, Math.min(1, o.at ?? 0.62)), px = 40 + at * (w - 80);
    const fs = [...String(o.term)].length > 3 ? 118 : 150;
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(o.label || o.term)}">`
      + `<rect width="${w}" height="${h}" fill="${bg}"/>`
      + `<g opacity=".07" fill="none" stroke="#fff">${Array.from({ length: 9 }, (_, i) => `<circle cx="${w - 120}" cy="90" r="${40 + i * 46}"/>`).join("")}</g>`
      + (o.en ? `<text x="40" y="74" fill="${ac}" font-family="Archivo, sans-serif" font-weight="700" font-size="20" letter-spacing="4">${esc(o.en)}</text>` : "")
      + `<text x="36" y="${74 + fs + 16}" fill="#FBF6EA" font-family="'Noto Serif TC', serif" font-weight="700" font-size="${fs}">${esc(o.term)}</text>`
      + `<g stroke="${ac}"><line x1="40" y1="${base}" x2="${w - 40}" y2="${base}" stroke-width="2"/>${ticks.join("")}</g>`
      + `<g transform="translate(${px.toFixed(1)},0)" fill="${ac}"><rect x="-3" y="${base - 58}" width="6" height="74" rx="3"/><circle cy="${base + 22}" r="8"/></g>`
      + (o.big ? `<g transform="translate(${w - 40},${base - 92})"><text text-anchor="end" fill="#FBF6EA" font-family="Archivo, sans-serif" font-weight="700" font-size="56">${esc(o.big)}</text>`
        + (o.sub ? `<text text-anchor="end" y="34" fill="${ac}" font-family="Archivo, 'Noto Serif TC', sans-serif" font-weight="600" font-size="22" letter-spacing="2">${esc(o.sub)}</text>` : "") + `</g>` : "")
      + `</svg>`;
  }
  const api = { cover, TONE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.SVCover = api;
})();

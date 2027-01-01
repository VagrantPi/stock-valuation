/** 佔位圖：正式美術之前先用向量圖。場景走厚重的大場景（參考《最後流亡》的飛船與背景）。不畫錢幣、籌碼、撲克牌、喝酒的畫面，不畫真實商標。 */
const I = "#1F2A44", st = `stroke="${I}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
/** 五種警訊：外形＋圖示＋顏色都不同（灰階也分得出來）。 */
const HAZ = [
  ["#F7ADF7", `<circle cx="16" cy="16" r="14"/>`, `<path d="M8 11h11v7h-6l-3 3v-3H8z"/><path d="M21 14h3v6h-1v2l-2-2h-4"/>`],
  ["#C562F7", `<path d="M3 3h26v26H3z"/>`, `<circle cx="11" cy="12" r="2.500"/><circle cx="21" cy="12" r="2.500"/><path d="M6 23c0-9 10-9 10 0c0-9 10-9 10 0"/>`],
  ["#B2A66B", `<path d="M16 2 31 29H1z"/>`, `<path d="M16 12v13M9 17l14-3M7 21h5M21 18h5M12 25h8"/>`],
  ["#CC517A", `<path d="M9 3h14l7 13-7 13H9L2 16z"/>`, `<path d="M8 10h16l-6 7v7l-4-2v-5z"/>`],
  ["#ADF7EA", `<path d="M16 2 29 6v11c0 7-6 11-13 14C9 28 3 24 3 17V6z"/>`, `<path d="M10 8v17M10 9l13 3-1 6-12 1M16 10.500v8"/>`],
];
export const hazIcon = (h, s = 28) => `<svg class="hi" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><g fill="${HAZ[h][0]}" ${st}>${HAZ[h][1]}</g><g fill="none" stroke="${I}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${HAZ[h][2]}</g></svg>`;

const FACE = {
  me: ["#5A6378", `<path d="M9 17c0-12 22-12 22 0-4-5-8-6-11-6s-7 1-11 6z"/>`, ""],
  an: ["#7FA7C9", `<path d="M8 24c-3-20 27-20 24 0-2-3-1-8-4-10-5 1-12 1-16 0-3 2-2 7-4 10z"/>`, `<path d="M16 26c2-1.500 6-1.500 8 0"/>`],
  k: ["#3B3F4F", `<path d="M9 18c-2-14 24-14 22 0l-2-5c-6-3-12-3-18 0z" fill="#C9CCD4"/>`, `<path d="M15 28c3 1 7 1 10-1M12 17l5 1M28 17l-5 1"/>`],
  fan: ["#8A8064", `<path d="M9 17C9 5 31 5 31 17c-6-5-16-5-22 0z"/>`, `<path d="M16 26h8"/>`],
  pal: ["#F2B84B", `<path d="M9 18C6 4 34 4 31 18c-2-5-6-6-9-6l-3 3-2-3c-4 0-6 2-8 6z"/>`, `<path d="M16 26c2 2 6 2 8 0"/>`],
  le: ["#B5703A", `<path d="M8 15c2-12 22-12 24 0l3 1c0 2-28 2-30 0z"/>`, `<path d="M14 25c3 5 9 5 12 0z" fill="#fff"/>`],
  mei: ["#8C4A5A", `<path d="M9 20C7 4 33 4 31 20c-3-6-7-8-11-8s-8 2-11 8z"/><circle cx="20" cy="5" r="5"/>`, `<path d="M17 27c2 1 4 1 6 0"/><circle cx="16" cy="21" r="4"/><circle cx="24" cy="21" r="4"/>`],
  anti: ["#4F7A5B", `<path d="M9 17l2-9 4 3 4-6 4 5 5-4 3 11c-7-5-15-5-22 0z"/>`, `<path d="M16 27l8-2M12 16l6 2M28 15l-5 2"/>`],
  heng: ["#2E3A44", `<path d="M9 18C7 5 33 5 31 18L27 11H11z"/>`, `<path d="M16 26h8M15 34l5-4 5 4"/><path d="M12 19h7v5h-7zM21 19h7v5h-7zM19 21h2"/>`],
};
/** 大買家：一張掛著繩子的標價牌。 */
export const buyerIcon = (s = 28) => `<svg class="hi" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 14 15 3h12l2 2v12L18 28a2 2 0 0 1-3 0L4 17a2 2 0 0 1 0-3z" fill="#FFE58A" ${st}/><circle cx="23" cy="9" r="2.200" fill="${I}"/><path d="M11 16l5 5M15 12l5 5" fill="none" stroke="${I}" stroke-width="1.800" stroke-linecap="round"/></svg>`;
/** 每個人的代表色，座位邊框和介紹卡用。 */
export const tint = (id) => FACE[id][0];
export function face(id, s = 34) {
  const [c, hair, extra] = FACE[id];
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><g ${st} stroke-width="1.600"><path d="M5 40c0-14 30-14 30 0z" fill="${c}"/><circle cx="20" cy="19" r="11" fill="#F3D3B5"/><g fill="${I}">${hair}</g></g><circle cx="16" cy="21" r="1.500" fill="${I}"/><circle cx="24" cy="21" r="1.500" fill="${I}"/><g fill="none" stroke="${I}" stroke-width="1.400" stroke-linecap="round">${extra}</g></svg>`;
}

const sky = (id, a, b) => `<defs><linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="180" fill="url(#bg${id})"/>`;
const tiny = (x, y) => `<g fill="#0B0E10"><circle cx="${x}" cy="${y}" r="2.2"/><path d="M${x - 2} ${y + 2}h4v9h-4z"/></g><circle cx="${x + 5}" cy="${y + 6}" r="1.6" fill="#F2B84B"/>`;
const lit = (pts, w = 5, h = 7) => `<g fill="#F2B84B">${pts.map(([x, y]) => `<path d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join("")}</g>`;
/** 前景的人影：大、只有輪廓。 */
const shade = (x, y, k, c = "#0B0E10") => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><circle cy="-34" r="13"/><path d="M-26 40c0-46 8-58 26-58s26 12 26 58z"/></g>`;
const glow = (id, x, y, r, c = "#F2B84B") => `<defs><radialGradient id="gl${id}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gl${id})"/>`;
const train = sky("t", "#2A3238", "#14181B") + `<path d="M0 0h360v30H0z" fill="#0B0E10"/><path d="M30 12h300v5H30z" fill="#D6BE8E"/><g fill="#3D4A53"><path d="M14 44h98v70H14zM131 44h98v70h-98zM248 44h98v70h-98z"/></g><g fill="#1B2226"><path d="M14 114V84l20-8v10h22V70h18v22h20v-9h18v31zM131 114V78h24v14h20V66h22v26h32v22zM248 114V88h22V72h24v20h26v-8h26v30z"/></g>` + lit([[40, 96], [64, 80], [100, 96], [140, 88], [184, 76], [212, 100], [280, 82], [330, 94]], 3, 4) + `<g stroke="#5F6B73" stroke-width="3" fill="none"><path d="M121 30v150M239 30v150M0 36h360"/></g><path d="M0 138h360v42H0z" fill="#1E2529"/>`;
const SCN = {
  home: () => `<rect width="360" height="180" fill="#4C5A63"/><svg viewBox="0 0 390 250" width="360" height="180" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="bgh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D4A53"/><stop offset=".55" stop-color="#8C8E86"/><stop offset="1" stop-color="#D6BE8E"/></linearGradient><linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A757B"/><stop offset=".45" stop-color="#3A4349"/><stop offset="1" stop-color="#14181B"/></linearGradient></defs><rect width="390" height="250" fill="url(#bgh)"/><g fill="#E8DDBF" opacity=".16"><path d="M0 0h60L250 250h-90zM90 0h40l230 250h-70z"/></g><g fill="#2E383E" opacity=".38"><ellipse cx="60" cy="150" rx="34" ry="8"/><path d="M46 158h26l-3 6H50z"/><ellipse cx="150" cy="176" rx="20" ry="5"/></g><path d="M0 170c40-10 70-4 110-8s70-14 120-8 90 2 160-6v40H0z" fill="#C9BFA4" opacity=".5"/><path d="M390 8 170 40C124 48 92 66 76 94c24 24 70 40 124 48l190 16z" fill="url(#hull)"/><path d="M76 94c24 24 70 40 124 48l190 16v-22L196 120C140 112 100 104 76 94z" fill="#0B0E10" opacity=".7"/><g fill="none" stroke="#14181B" stroke-width="1.5" opacity=".8"><path d="M170 40c-12 30-4 72 30 102M226 32c-12 36-6 86 26 116M284 24c-10 40-6 96 20 130M342 15c-8 44-6 104 12 140M76 94c90-10 200-16 314-18M110 116c90 2 190 2 280 6"/></g><g fill="#F2B84B"><circle cx="128" cy="104" r="2.2"/><circle cx="145" cy="104" r="2.2"/><circle cx="162" cy="103" r="2.2"/><circle cx="179" cy="102" r="2.2"/><circle cx="196" cy="101" r="2.2"/><circle cx="213" cy="101" r="2.2"/><circle cx="230" cy="100" r="2.2"/><circle cx="247" cy="99" r="2.2"/><circle cx="264" cy="98" r="2.2"/><circle cx="281" cy="98" r="2.2"/><circle cx="298" cy="97" r="2.2"/><circle cx="315" cy="96" r="2.2"/><circle cx="332" cy="95" r="2.2"/></g><path d="M230 146l96 8-8 26h-74z" fill="#0B0E10"/><g fill="#F2B84B"><path d="M250 156h8v6h-8zM266 157h8v6h-8zM282 158h8v6h-8zM298 159h8v6h-8z"/></g><path d="M0 222h390v28H0z" fill="#1B2226"/><path d="M-4 236v-14l8-7 8 7v14z M13 236v-21l8-7 8 7v21z M30 236v-15l8-7 8 7v15z M47 236v-22l8-7 8 7v22z M64 236v-16l8-7 8 7v16z M81 236v-23l8-7 8 7v23z M98 236v-17l8-7 8 7v17z M115 236v-24l8-7 8 7v24z M132 236v-18l8-7 8 7v18z M149 236v-25l8-7 8 7v25z M166 236v-19l8-7 8 7v19z M183 236v-26l8-7 8 7v26z M200 236v-20l8-7 8 7v20z M217 236v-14l8-7 8 7v14z M234 236v-21l8-7 8 7v21z M251 236v-15l8-7 8 7v15z M268 236v-22l8-7 8 7v22z M285 236v-16l8-7 8 7v16z M302 236v-23l8-7 8 7v23z M319 236v-17l8-7 8 7v17z M336 236v-24l8-7 8 7v24z M353 236v-18l8-7 8 7v18z" fill="#232B30"/><path d="M150 190 390 204v46H130z" fill="#0B0E10" opacity=".45"/><g fill="#F2B84B"><path d="M22 228h2v3h-2zM58 224h2v3h-2zM92 229h2v3h-2zM124 226h2v3h-2zM211 230h2v3h-2zM262 227h2v3h-2zM330 229h2v3h-2z"/></g><g stroke="#0B0E10" stroke-width="2" fill="none"><path d="M76 94 44 168"/><path d="M34 250V170h20v80M34 190l20 16M54 190 34 206M34 206l20 16M54 206 34 222M34 222l20 16M54 222 34 238"/><path d="M28 170h32" stroke-width="3"/></g><g fill="#0B0E10"><circle cx="40" cy="160" r="2.2"/><path d="M38 162h4v8h-4z"/></g><circle cx="46" cy="165" r="1.8" fill="#F2B84B"/></svg>`,
  p0: () => train + shade(48, 150, 1.25) + shade(318, 154, 1.35) + shade(262, 146, 1, "#10161A") + glow("a", 180, 124, 62) + shade(180, 146, 1.1, "#0B0E10") + `<rect x="171" y="126" width="18" height="28" rx="3" fill="#FFF3D0"/>`,
  taipei: () => sky(3, "#5A6266", "#B9B39C") + `<path d="M0 30 360 4v44L0 84z" fill="#2B3033"/><path d="M0 84 360 48v8L0 94z" fill="#0B0E10"/><path d="M70 80h70l-12 100H84z" fill="#4A5054"/><path d="M270 56h46l-6 124h-32z" fill="#3A4044"/><path d="M112 80h28l-12 100h-12z" fill="#0B0E10" opacity=".5"/><path d="M180 100h18v50h-18z" fill="#9C3F2B"/><path d="M206 112h14v38h-14z" fill="#2F6F6B"/>` + lit([[186, 106], [186, 120], [186, 134]], 6, 6) + `<path d="M0 164h360v16H0z" fill="#15181A"/>` + tiny(236, 151),
};
/** 漸層的 id 每次都換新：同一張圖在隱藏的畫面裡也有一份時，同名的漸層會抓到隱藏的那份而畫不出來。 */
let uid = 0;
export function scene(k) { const u = ++uid; return `<svg class="art" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCN[k]()}</svg>`.replace(/(id="|url\(#)(\w+)/g, `$1$2-${u}`); }

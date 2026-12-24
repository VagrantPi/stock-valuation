/** 佔位圖：正式美術之前先用幾何圖形。不畫錢幣、籌碼、撲克牌、喝酒的畫面，不畫真實商標。 */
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
  heng: ["#0E6B67", `<path d="M9 16C8 5 32 5 31 16l-3-3H12z"/>`, `<path d="M12 19h6v4h-6zM22 19h6v4h-6zM18 21h4M17 27h6"/>`],
  k: ["#3B3F4F", `<path d="M9 18c-2-14 24-14 22 0l-2-5c-6-3-12-3-18 0z" fill="#C9CCD4"/>`, `<path d="M15 28c3 1 7 1 10-1M12 17l5 1M28 17l-5 1"/>`],
  mei: ["#A65E3A", `<path d="M8 22C5 4 35 4 32 22c-1-5-3-8-6-9-4 2-10 2-13 0-3 2-4 5-5 9z"/><circle cx="20" cy="4" r="4"/>`, `<path d="M15 25c2 3 8 3 10 0"/>`],
  fan: ["#8A8064", `<path d="M9 17C9 5 31 5 31 17c-6-5-16-5-22 0z"/>`, `<path d="M16 26h8"/>`],
  le: ["#C98A1B", `<path d="M8 17 11 6l5 4 4-6 4 6 6-3 2 10c-7-5-17-5-24 0z"/>`, `<path d="M14 24c2 5 10 5 12 0z" fill="#fff"/>`],
  yan: null,
};
export function face(id, s = 34) {
  if (id === "yan") return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="2" width="22" height="36" rx="5" fill="${I}"/><rect x="12" y="7" width="16" height="25" rx="2" fill="#BFE8E2"/><g fill="${I}"><circle cx="17" cy="17" r="1.800"/><circle cx="23" cy="17" r="1.800"/></g><path d="M16.500 22c2 2.500 5 2.500 7 0" fill="none" stroke="${I}" stroke-width="1.600" stroke-linecap="round"/></svg>`;
  const [c, hair, extra] = FACE[id];
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><g ${st} stroke-width="1.600"><path d="M5 40c0-14 30-14 30 0z" fill="${c}"/><circle cx="20" cy="19" r="11" fill="#F3D3B5"/><g fill="${I}">${hair}</g></g><circle cx="16" cy="21" r="1.500" fill="${I}"/><circle cx="24" cy="21" r="1.500" fill="${I}"/><g fill="none" stroke="${I}" stroke-width="1.400" stroke-linecap="round">${extra}</g></svg>`;
}

const man = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" ${st}><path d="M-13 44c0-22 26-22 26 0z" fill="${c}"/><circle cy="14" r="10" fill="#F3D3B5"/></g>`;
const phone = (x, y, glow = "#F7DD5C") => `<g transform="translate(${x} ${y})" ${st}><rect width="58" height="100" rx="9" fill="${I}"/><rect x="5" y="9" width="48" height="80" rx="3" fill="#FFF9E8"/><rect x="10" y="40" width="38" height="20" rx="10" fill="${glow}"/><text x="29" y="54" font-size="9" font-weight="700" text-anchor="middle" fill="${I}" stroke="none">一鍵跟單</text></g>`;
const train = `<rect width="360" height="180" fill="#C9D3DC"/><g ${st}><path d="M20 24h92v66H20zM134 24h92v66h-92zM248 24h92v66h-92z" fill="#3A4A66"/><path d="M0 14h360M60 14v22M170 14v22M290 14v22" fill="none"/><circle cx="60" cy="42" r="6" fill="none"/><circle cx="170" cy="42" r="6" fill="none"/><circle cx="290" cy="42" r="6" fill="none"/><path d="M0 146h360v34H0z" fill="#0E6B67"/></g>`;
const tulip = (x, y, c = "#D9574F", s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" ${st}><path d="M0 40V14M0 34c-8-2-10-10-10-14 6 2 10 6 10 14z" fill="#6E9A62"/><path d="M-9 0c0 12 4 16 9 16s9-4 9-16l-5 5-4-8-4 8z" fill="${c}"/></g>`;
const paper = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})" ${st}><path d="M0 0h26v18H0z" fill="#FFF9E8"/><path d="M5 6h16M5 11h10" stroke-width="1.300"/></g>`;
const ERA = [
  () => `<rect width="360" height="180" fill="#B98B5B"/><g ${st}><path d="M120 18h120v62H120z" fill="#CFE0E4"/><path d="M180 18v62M120 48h120" /><path d="M0 128h360v52H0z" fill="#7A5230"/></g>${man(60, 84, "#3B3F4F", 1.1)}${man(300, 84, "#8A3B1C", 1.1)}${man(108, 88, "#5B6B4A")}${man(252, 88, "#6B4E9B")}<g ${st}><path d="M20 130h320l14 24H6z" fill="#A8713F"/></g>${paper(90, 132, -6)}${paper(222, 134, 7)}${tulip(180, 96, "#D9574F", 1.2)}${paper(140, 138, 3)}`,
  () => `<rect width="360" height="180" fill="#C7D3DA"/><g ${st}><path d="M10 50h70v96H10zM92 34h76v112H92zM182 56h66v90h-66zM260 40h90v106h-90z" fill="#E4D6BC"/><path d="M4 50 45 24l41 26zM86 34l44-24 44 24zM176 56l39-24 39 24zM254 40l51-28 51 28z" fill="#8C5A4A"/><path d="M22 66h16v20H22zM52 66h16v20H52zM106 54h18v24h-18zM136 54h18v24h-18zM196 74h14v20h-14zM222 74h14v20h-14zM276 60h18v24h-18zM314 60h18v24h-18z" fill="#6F8797"/><path d="M0 146h360v34H0z" fill="#9A9284"/></g>${[40, 100, 160, 226, 290, 334].map((x, i) => man(x, 100 + (i % 2) * 8, ["#3B3F4F", "#8A3B1C", "#0E6B67", "#6B4E9B", "#8A8064", "#7FA7C9"][i])).join("")}${paper(62, 104, -14)}${paper(182, 100, 10)}${paper(250, 106, -6)}`,
  () => `<rect width="360" height="180" fill="#D9C39A"/><g ${st}><path d="M0 60h40v120H0zM48 26h44v154H48zM100 70h40v110h-40zM226 40h46v140h-46zM280 12h40v168h-40zM326 66h34v114h-34z" fill="#7C7667"/><path d="M280 12l20-12 20 12z" fill="#7C7667"/></g><g fill="#F3E1A8">${[56, 72, 234, 250, 288, 304].flatMap((x) => [44, 64, 84, 104].map((y) => `<path d="M${x} ${y}h8v10h-8z"/>`)).join("")}</g><g ${st}><path d="M164 120h36v44h-36z" fill="#8A5A2B"/><path d="M160 86c0-26 44-26 44 0v34h-44z" fill="#CFE0E4" opacity=".9"/><circle cx="182" cy="100" r="9" fill="#C98A1B"/><path d="M200 112c30 0 10 34 40 34s20 20 60 18M200 118c24 4 6 36 34 38s20 14 50 14" fill="none" stroke="#FFF9E8" stroke-width="7"/><path d="M0 172h360" /></g>${man(120, 122, "#3B3F4F", 1.2)}`,
  () => `<rect width="360" height="180" fill="#D8D2B4"/><g ${st}><path d="M20 12h320v66H20z" fill="#22352E"/><path d="M20 34h320M20 56h320M100 12v66M180 12v66M260 12v66" stroke="#5C7A6C" stroke-width="1.300"/></g><g font-size="13" font-weight="700" fill="#F7DD5C">${[0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => `<text x="${40 + c * 80}" y="${28 + r * 22}">${[612, 188, 455, 970, 306, 721, 264, 533, 845, 129, 418, 690][c * 3 + r]}</text>`)).join("")}</g>${[30, 72, 114, 156, 198, 240, 282, 326].map((x, i) => man(x, 104 + (i % 3) * 7, ["#7FA7C9", "#A65E3A", "#5B6B4A", "#3B3F4F", "#C98A1B", "#8A8064", "#6B4E9B", "#0E6B67"][i], 1.05)).join("")}<path d="M128 126 214 84" stroke="#5A3A1C" stroke-width="3" stroke-linecap="round"/>${paper(208, 82, 20)}`,
  () => `<rect width="360" height="180" fill="#DCE6EC"/><g ${st}><path d="M196 18h144v72H196z" fill="#A9CBE0"/><path d="M244 18v72M292 18v72" /><path d="M0 132h360v48H0z" fill="#B7A688"/><path d="M40 86h70v46H40z" fill="#EDE7D6"/><path d="M48 93h54v30H48z" fill="#22352E"/><path d="M146 92h60v40h-60z" fill="#EDE7D6"/><path d="M153 98h46v26h-46z" fill="#22352E"/><path d="M52 116l12-8 10 4 22-14M157 118l10-6 10 3 16-12" fill="none" stroke="#ADF7EA"/></g>${[[60, 30, "#D9574F"], [92, 20, "#C98A1B"], [126, 34, "#0E6B67"], [160, 22, "#6B4E9B"]].map(([x, y, c]) => `<g ${st}><path d="M${x} ${y + 15}q4 20-4 36" fill="none"/><ellipse cx="${x}" cy="${y}" rx="12" ry="15" fill="${c}"/></g>`).join("")}${man(250, 96, "#7FA7C9", 1.2)}${man(310, 100, "#A65E3A", 1.1)}<g ${st}><path d="M222 126h12v12h-12z" fill="#fff"/><path d="M234 129q6 3 0 6" fill="none"/></g>`,
];
const SCN = {
  home: () => `<rect width="360" height="180" fill="#F3E7CB"/><g ${st}><path d="M180 178 20 150V20l160 24 160-24v130z" fill="#FFF9E8"/><path d="M180 44v134"/></g><g fill="none" stroke="#E4DED0">${[40, 60, 80, 100, 120].map((y) => `<path d="M34 ${y}l134 20M192 ${y + 20}l134-20"/>`).join("")}</g><path d="M46 122c26-6 40-20 60-50 14-20 34-34 52-30M200 62c20-6 30 10 46 30 16 22 40 34 70 24" fill="none" stroke="#0E6B67" stroke-width="4" stroke-linecap="round"/>${[[90, 60, 15], [134, 40, 10], [236, 48, 20], [282, 76, 11], [262, 120, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#BFE8E2" fill-opacity=".7" stroke="${I}" stroke-width="2"/><path d="M${x - r / 2} ${y - r / 4}q${r / 6}-${r / 3} ${r / 2}-${r / 2.5}" fill="none" stroke="#fff" stroke-width="2"/>`).join("")}${tulip(66, 126, "#D9574F", .9)}${man(180, 108, "#5A6378", 1.3)}`,
  p0: () => train + man(90, 96, "#8A8064", 1.1) + man(280, 96, "#A65E3A", 1.1) + man(182, 88, "#5A6378", 1.4),
  p1: () => train + man(120, 84, "#5A6378", 1.6) + phone(200, 44),
  p2: () => `<rect width="360" height="180" fill="#F7DD5C"/><g fill="#FFF3B8">${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<path d="M180 90 ${180 + 300 * Math.cos((a * Math.PI) / 180)} ${90 + 300 * Math.sin((a * Math.PI) / 180)} ${180 + 300 * Math.cos(((a + 16) * Math.PI) / 180)} ${90 + 300 * Math.sin(((a + 16) * Math.PI) / 180)}z"/>`).join("")}</g>${phone(151, 40, "#fff")}<path d="M166 50l16 24-10 14 20 18-8 22" fill="none" stroke="#C98A1B" stroke-width="3"/>`,
  end: () => train + man(182, 88, "#5A6378", 1.4) + `<g transform="translate(236 60)" ${st}><rect width="50" height="84" rx="8" fill="${I}"/><rect x="5" y="8" width="40" height="66" rx="3" fill="#FFF9E8"/><path d="M11 22h28M11 34h28M11 46h20" stroke-width="1.500"/></g>`,
};
export function scene(k, label = "插圖（暫代）") { return `<svg class="art" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">${typeof k === "number" ? ERA[k]() : SCN[k]()}</svg>`; }
const RELIC = [
  `<path d="M20 34c-14 0-14-18 0-26 14 8 14 26 0 26z" fill="#C98A5A"/><path d="M20 8V3M14 16c4 4 4 10 2 16M26 16c-4 4-4 10-2 16" fill="none"/>`,
  `<path d="M5 7h30v26H5z" fill="#FFF9E8"/><path d="M20 30V18M20 18 11 10M20 18l9-8M20 18l-9 6M20 18l9 6" /><path d="M14 33l6-15 6 15"/>`,
  `<path d="M4 12h18c10 0 10 9 0 9H12c-10 0-10 10 0 10h24" fill="none" stroke-width="7"/><path d="M4 12h18c10 0 10 9 0 9H12c-10 0-10 10 0 10h24" fill="none" stroke="#FFF9E8" stroke-width="4"/>`,
  `<path d="M4 9h32v22H4z" fill="#DCE8C8"/><path d="M9 14h22M9 19h13M9 24h9"/><circle cx="29" cy="24" r="4" fill="#D9574F"/>`,
  `<path d="M4 18h32v13H4z" fill="#D8D2B4"/><path d="M8 18l4-8h16l4 8M9 25h3M15 25h3M21 25h3" /><circle cx="31" cy="25" r="1.500" fill="#2E7D32"/>`,
];
export const relicArt = (e, s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><g ${st} fill="none">${RELIC[e]}</g></svg>`;

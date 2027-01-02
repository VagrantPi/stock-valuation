// 「渡鴉的預言」的織毯：把畫面當成一格一格的織目（每格一種毛線色），畫到 canvas。地圖、故事、海報共用。
// 風格依據與界線見 SPEC §8。圖案都是自己畫的點陣，不照描文物；不畫牛角盔、符文字母、盾牌、錢幣，洛基只是一縷黑影。
export const YARN = { n: "#182134", w: "#EFE4CC", r: "#C4513A", b: "#6C9CC4", y: "#DDB548", g: "#6E9A72", d: "#33507A", o: "#8E5A3C", k: "#0B101B", K: "#030408", f: "#BFD6E2" };
const PX = 8;  // PX：canvas 裡一格織目的像素
export const COLS = 130;

/* ── 圖案（# ＝主色，.＝透空；其他字母＝指定毛線色）。動物一律朝左 ── */
export const ART = {
  sheep: ["..######...", "########...", "k########..", "##########.", ".#########.", "..#.#..#.#.", "..#.#..#.#."],
  wolf: ["..#.#..................", ".#####...............##", "########..........####.", "###################....", "..################.....", "....##############.....", "....##..#....##..#.....", "...##..##...##..##.....", "..##..##...##..##......"],
  raven: ["......#####...........", "....########..........", "..####w######.........", "#############.........", ".....##########.......", ".....#############....", "......##bbbbbbb#####..", "......###bbbbbbbb#####", ".......###bbbbb##..###", "........#######.......", "..........o..o........", ".........oo.oo........"],
  ice: ["...######...", "..#wwwwww#..", ".#w##ww##w#.", ".##########.", "############", "#w##kkkk##w#", "####kkkk####", "#w##kkkk##w#", "####kkkk####", "############", ".##########."],
  shed: [".....##.....", "....####....", "...######...", "..########..", ".##########.", ".wwwwwwwwww.", ".wwbbbwwkkw.", ".wwbbbwwkkw.", ".wwwowwwkkw.", ".wwwowwwkkw.", ".wwwowwwkkw.", ".wwwwwwwkkw."],
  wheat: ["#...", "###.", ".#..", "###.", ".#..", "###.", ".g..", ".g..", ".gg.", "gg..", ".g.."],
  ship: [".....w......", ".....ww.....", ".....www....", "....rrrr....", "....wwww....", "....rrrr....", "....wwww....", ".....o......", "#....o....#.", "##########..", ".########..."],
  sack: ["##..##", ".####.", "..rr..", ".####.", "######", "######", ".####."],
};

/* ── 織目 ── */
export const grid = (w, h, c = "n") => Array.from({ length: h }, () => Array(w).fill(c));
const set = (G, x, y, c) => { if (c !== "." && y >= 0 && y < G.length && x >= 0 && x < G[0].length) G[y][x] = c; };
/** 把圖案放上去；z＝放大倍數。 */
export const put = (G, art, x, y, main, z = 1) => art.forEach((row, j) => [...row].forEach((c, i) => {
  for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) set(G, x + i * z + a, y + j * z + b, c === "#" ? main : c);
}));
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.min(255, (v * k) | 0); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
let atlas = null;
/** 每種毛線先畫好「左右斜 × 三種深淺」的織目，之後貼圖就好（手機上重畫一次很快）。 */
function stitches() {
  if (atlas) return atlas;
  atlas = {};
  for (const [c, hex] of Object.entries(YARN)) atlas[c] = [0, 1].flatMap((s) => [0.94, 1, 1.06].map((k) => {
    const e = document.createElement("canvas"); e.width = e.height = PX + 6; const g = e.getContext("2d");
    g.strokeStyle = shade(hex, k); g.lineWidth = c === "n" ? 5.6 : 6.2; g.lineCap = "round"; g.beginPath();
    g.moveTo(4, PX / 2 + 3 + (s ? 2 : -2)); g.lineTo(PX + 2, PX / 2 + 3 - (s ? 2 : -2)); g.stroke(); return e;
  }));
  return atlas;
}
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 畫到 canvas。 */
export function weave(cv, G) {
  const A = stitches(), w = G[0].length, h = G.length, g = cv.getContext("2d");
  cv.width = w * PX; cv.height = h * PX; g.fillStyle = "#0E1523"; g.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.drawImage(A[G[y][x]][(y % 2) * 3 + ((hash(x, y) * 3) | 0)], x * PX - 3, y * PX - 3);
}

/* ── 花邊與共用的形狀 ── */
// 兩色的單一鋸齒：畫面其他地方要素
const trimTop = (G, y) => { for (let x = 0; x < G[0].length; x++) for (let k = 0; k < 7; k++) set(G, x, y + k, k === 0 || k === 6 ? "w" : k - 1 === Math.abs((x % 8) - 4) ? "y" : "n"); };
let trimUrl = "";
/** 抽屜上緣的花邊（可左右接續）。 */
export function trim() { if (!trimUrl) { const G = grid(24, 7); trimTop(G, 0); const c = document.createElement("canvas"); weave(c, G); trimUrl = c.toDataURL(); } return trimUrl; }
export const ROAD_C = { sea: "b", wood: "g", snow: "f", hill: "r" };  // 每條路一個顏色
const band = (G, c, y, col) => { for (let u = -5; u <= 5; u++) if (Math.abs(u) < 5 || G[y]?.[c + u] === "n") set(G, c + u, y, Math.abs(u) === 5 ? "k" : u === 0 && y % 4 === 0 ? "w" : col); };
const rect = (G, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(G, x + i, y + j, c); };
const gem = (G, x, y, r, c) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r) set(G, x + a, y + b, c); };
/** 長屋。snow＝屋頂積雪。 */
function house(G, cx, gy, z = 1, snow = false, wall = snow ? "f" : "w") {
  for (let j = 0; j < 13 * z; j++) { const h = Math.round((6 + (j / z) * 1.35) * z); for (let x = -h; x <= h; x++) set(G, cx + x, gy - 26 * z + j, snow && j < 5 * z ? "w" : "o"); }
  for (let j = 0; j < 13 * z; j++) for (let x = -17 * z; x <= 17 * z; x++) set(G, cx + x, gy - 13 * z + j, Math.abs(x) < 4 * z && j > 3 * z ? "K" : wall);
}
function hills(G, o, cols, y, snow) { const e = Math.ceil(o / 19); for (let i = -e; i < 6 + e; i++) { const cx = o + 4 + i * 19, H = 16 + (((i * 7) % 5 + 5) % 5) * 3; for (let j = 0; j < H; j++) for (let x = -j; x <= j; x++) set(G, cx + x, y - H + j, j < (snow ? 11 : 4) ? "w" : "d"); } }
/** 織毯上的人：正面站姿，斗篷是三角形。c＝斗篷顏色，hair＝頭髮，kind："ida" 兩條辮子｜"elder" 長鬍子｜"chief" 寬肩、金腰帶｜"wizard" 尖帽。不畫牛角盔。 */
function person(G, cx, gy, c, hair, kind) {
  for (let j = 0; j < 26; j++) { const h = Math.round((kind === "chief" ? 7 : 4) + j * 0.32); for (let x = -h; x <= h; x++) set(G, cx + x, gy - 28 + j, Math.abs(x) === h ? "k" : j > 21 && (x + 40) % 4 < 2 ? "w" : c); }
  rect(G, cx - 4, gy - 2, 3, 2, "o"); rect(G, cx + 2, gy - 2, 3, 2, "o");
  rect(G, cx - 5, gy - 40, 11, 12, hair); rect(G, cx - 3, gy - 38, 7, 8, "w"); set(G, cx - 2, gy - 35, "k"); set(G, cx + 2, gy - 35, "k");
  if (kind === "ida") for (const x of [-7, 6]) { rect(G, cx + x, gy - 36, 2, 15, hair); rect(G, cx + x, gy - 23, 2, 2, "y"); }
  if (kind === "elder") for (let j = 0; j < 9; j++) for (let x = -3 + (j >> 1); x <= 3 - (j >> 1); x++) set(G, cx + x, gy - 32 + j, "f");
  if (kind === "chief") { rect(G, cx - 3, gy - 32, 7, 5, hair); rect(G, cx - 10, gy - 14, 21, 2, "y"); }
  if (kind === "wizard") { for (let j = 0; j < 14; j++) for (let x = -(j >> 1); x <= j >> 1; x++) set(G, cx + x, gy - 53 + j, "d"); rect(G, cx - 9, gy - 40, 19, 2, "d"); }
}
const RAVEN = ART.raven.map((r) => r.replace("w", "y")), flip = (a) => a.map((r) => [...r].reverse().join(""));
/** 渡鴉織在羊毛色的方塊上，黑鳥才看得清楚。 */
function ravenCard(G, x, y, z, mirror) { const w = 26 * z, h = 14 * z + 2; rect(G, x, y, w, h, "y"); rect(G, x + 2, y + 2, w - 4, h - 4, "w"); put(G, mirror ? flip(RAVEN) : RAVEN, x + 2 * z, y + z + 1, "k", z); }
const snowfall = (G, y1) => { for (let y = 9; y < y1; y++) for (let x = 0; x < G[0].length; x++) if (G[y][x] === "n" && hash(x, y) > 0.985) set(G, x, y, "w"); };

/* ── 封面與故事：一格一張圖。o＝圖案左緣、gy＝地面、w＝欄數 ── */
const SW = 100;  // 故事圖一列幾格
const SCENES = {
  cover(G, o, gy) { ravenCard(G, o + 11, Math.max(10, Math.round((gy - 70) / 2) + 3), 3); house(G, o + 50, gy); },
  house(G, o, gy, w) { hills(G, o, w, gy - 30); if (gy > 90) gem(G, o + 24, 26, 9, "y"); house(G, o + 50, gy, 2); },
  keys(G, o, gy) { house(G, o + 18, gy); person(G, o + 50, gy, "o", "f", "elder"); person(G, o + 80, gy, "b", "o"); const y = gy - 20; gem(G, o + 65, y - 4, 4, "y"); gem(G, o + 65, y - 4, 1, "n"); rect(G, o + 64, y, 3, 11, "y"); rect(G, o + 67, y + 5, 3, 2, "y"); rect(G, o + 67, y + 9, 3, 2, "y"); },
  snow(G, o, gy, w) { hills(G, o, w, gy - 30, true); house(G, o + 50, gy, 2, true); snowfall(G, gy); },
  ravens(G, o, gy) { const y = Math.max(9, Math.round((gy - 62) / 2)); ravenCard(G, o + 3, y, 2); ravenCard(G, o + 45, y + 32, 2, true); },
  three(G, o, gy) { const y = Math.round((7 + gy) / 2) + 14; [18, 50, 82].forEach((x, i) => { rect(G, o + x - 13, y - 38, 26, 40, i === 1 ? "d" : "f"); for (let k = -8; k <= 8; k++) { const c = i === 1 ? "f" : "d"; set(G, o + x + k, y - 18, c); set(G, o + x, y - 18 + k, c); if (Math.abs(k) < 7) { set(G, o + x + k, y - 18 + k, c); set(G, o + x + k, y - 18 - k, c); } } }); snowfall(G, gy); },
  roads(G, o, gy, w, I) {
    const top = 7, end = gy - 20;
    ["b", "g", "f", "r"].forEach((c, i) => { for (let y = top; y <= end; y++) band(G, o + Math.round(14 + i * 24 + (38 + i * 8 - 14 - i * 24) * Math.max(0, (y - top) / (end - top) - 0.45) / 0.55), y, c); }); house(G, o + 50, gy);
    [["漁船補破洞", 2, 0.52], ["斧頭崩口", 21, 0.08]].forEach(([n, x, k]) => tile(G, I[n], o + x, Math.round(top + (end - top) * k), 2));
  },
  boat(G, o, gy, w, I) { const y = Math.round((7 + gy) / 2); tile(G, I.漁船補破洞, o + 50 - 34, y - 26, 4); for (let r = 0; r < 3; r++) for (let x = 0; x < w; x++) set(G, x, gy - 4 - r * 5 + (Math.floor(x / 3) % 4 < 2 ? 0 : 1), "b"); },
  sacks(G, o, gy) { [4, 3, 2].forEach((c, row) => { for (let i = 0; i < c; i++) put(G, ART.sack, o + 50 - c * 11 + 2 + i * 22, gy - 21 * (row + 1), "y", 3); }); },
  sheep(G, o, gy) { [[8, 1], [54, 1], [31, 2]].forEach(([x, row]) => put(G, FACE, o + x, gy - 25 * row + 4, "w", 3)); if (gy > 95) [[12, 3.1], [62, 3.1]].forEach(([x, row]) => put(G, FACE, o + x, Math.round(gy - 25 * row + 4), "w", 2)); },
  sick(G, o, gy) { [[8, 1], [54, 1]].forEach(([x, row]) => put(G, FACE, o + x, gy - 25 * row + 4, "f", 3)); const y = Math.max(20, gy - 56); [[-8, 0, 7], [2, -4, 9], [12, 0, 7]].forEach(([x, b, r]) => gem(G, o + 48 + x, y + b, r, "d")); for (let i = 0; i < 9; i++) rect(G, o + 34 + i * 4, y + 12 + (i % 3) * 3, 1, 5, "b"); },
  loki(G, o, gy) { rect(G, 0, 7, G[0].length, gy - 7, "k"); for (let j = 0; j < 22; j++) { const h = Math.round(Math.sin((j / 22) * Math.PI * 0.9 + 0.35) * 8); for (let x = -h; x <= h; x++) set(G, o + 22 + x, gy - 22 + j, Math.abs(x) < h * 0.5 && j > 8 ? "y" : "r"); }
    const y0 = 14, n = gy - 4 - y0; for (let y = y0; y < gy - 4; y++) { const t = (y - y0) / n, c = o + 66 + 8 * Math.sin(t * 7.2) * (1 - t * 0.3), h = Math.sin(Math.PI * t ** 0.62) ** 1.3 * 11; for (let x = Math.round(c - h); x <= Math.round(c + h); x++) set(G, x, y, x <= c - h + 1 || x >= c + h - 1 ? "r" : "K"); }
    const y = Math.round(y0 + n * 0.3), x = Math.round(o + 66 + 8 * Math.sin(0.3 * 7.2) * 0.91); for (const [a, b] of [[-4, -1], [-3, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 0], [3, -1], [4, -2]]) set(G, x + a, y + b, "w"); },
  village(G, o, gy, w) { hills(G, o, w, gy - 30); house(G, o + 26, gy); person(G, o + 72, gy, "r", "o", "chief"); },
  ill(G, o, gy, w, I) { const y = Math.round((7 + gy) / 2); tile(G, I.病倒, o + 6, y - 32, 3); tile(G, I.誤傷鄰人, o + 47, y + 2, 3); },
  wizard(G, o, gy, w, I) { person(G, o + 28, gy, "d", "f", "wizard"); const y = Math.round(gy - 46); gem(G, o + 70, y + 14, 15, "g"); gem(G, o + 70, y + 14, 11, "w"); put(G, I.斧頭崩口, o + 64, y + 10, "k"); rect(G, o + 70, y - 12, 1, 12, "y"); },
  you(G, o, gy) { person(G, o + 27, gy, "b", "o"); const y = Math.max(10, gy - 58); ravenCard(G, o + 44, y, 2); },
  wolf(G, o, gy, w) { hills(G, o, w, gy); const y = Math.max(24, Math.round(gy * 0.36)); gem(G, o + 20, y, 13, "y"); put(G, ART.wolf, o + 42, y - 11, "f", 2); },
  cold(G, o, gy, w) { hills(G, o, w, gy - 26, true); for (let y = gy - 26; y < gy; y++) for (let x = 0; x < w; x++) set(G, x, y, (x + y * 3) % 23 < 2 ? "w" : "f"); house(G, o + 50, gy - 6, 1, true, "d"); snowfall(G, gy - 26); },
  roof(G, o, gy, w) { hills(G, o, w, gy - 30, true); house(G, o + 50, gy, 2); [[-14, -44], [10, -38], [22, -30]].forEach(([x, y], i) => { gem(G, o + 50 + x, gy + y, 3, "k"); for (let k = 0; k < 3; k++) rect(G, o + 50 + x, gy + y + 7 + k * 7 + i, 1, 4, "b"); }); },
  shed(G, o, gy, w) { hills(G, o, w, gy - 30); put(G, ART.shed, o + 14, gy - 48, "o", 4); person(G, o + 80, gy, "b", "o"); },
  field(G, o, gy, w) { gem(G, o + 78, 28, 9, "y"); hills(G, o, w, gy - 34); for (let i = 0; i * 14 < w + 14; i++) put(G, ART.wheat, (o % 14) + i * 14 - 14, gy - 33, "y", 3); },
  ship(G, o, gy, w) { sea(G, gy, w); put(G, ART.ship, o + 18, gy - 58, "o", 5); },
  ice(G, o, gy, w) { hills(G, o, w, gy - 30, true); put(G, ART.ice, o + 26, gy - 49, "f", 4); snowfall(G, gy - 50); },
  giant(G, o, gy, w) { hills(G, o, w, gy - 24, true); house(G, o + 20, gy, 1, true); const z = Math.min(2, (gy - 12) / 42); giant(G, o + 68, gy, z); snowfall(G, gy); },
  contract(G, o, gy) { person(G, o + 14, gy, "r", "o", "chief"); person(G, o + 86, gy, "b", "o"); rect(G, o + 32, gy - 46, 36, 44, "k"); rect(G, o + 33, gy - 45, 34, 42, "w"); [["y", 24], ["y", 24], ["b", 12]].forEach(([c, n], i) => rect(G, o + 38, gy - 38 + i * 9, n, 3, c)); gem(G, o + 60, gy - 11, 4, "r"); },
  market(G, o, gy, w) { sea(G, gy, w, 3); put(G, ART.ship, o + 4, gy - 42, "o", 3); put(G, ART.ship, o + 58, gy - 42, "o", 3); if (gy > 88) put(G, ART.ship, o + 31, gy - 80, "o", 3); [["r", 40], ["g", 54]].forEach(([c, x]) => person(G, o + x, gy, c, "o")); },
  ida(G, o, gy, w) { hills(G, o, w, gy - 30); person(G, o + 32, gy, "y", "r", "ida"); person(G, o + 68, gy, "b", "o"); },
  idle(G, o, gy, w) { hills(G, o, w, gy - 30, true); for (let y = gy - 22; y < gy; y++) for (let x = 0; x < w; x++) set(G, x, y, (x + y * 3) % 23 < 2 ? "w" : "f"); put(G, ART.ship.slice(7), o + 8, gy - 26, "o", 3); put(G, ART.ship.slice(7), o + 56, gy - 26, "o", 3); snowfall(G, gy - 26); },
  newboat(G, o, gy) { put(G, ART.ship.slice(8), o + 8, gy - 27, "o", 5); for (let i = 0; i < 7; i++) rect(G, o + 14 + i * 7, gy - 34, 2, 14, "y"); rect(G, o + 12, gy - 12, 3, 12, "k"); rect(G, o + 58, gy - 12, 3, 12, "k"); person(G, o + 84, gy, "r", "o", "chief"); },
  fold(G, o, gy, w) { hills(G, o, w, gy - 30); [[14, 0], [52, 0]].forEach(([x]) => put(G, FACE, o + x, gy - 24, "w", 3)); for (let x = 4; x < 96; x += 12) rect(G, o + x, gy - 17, 3, 17, "o"); rect(G, o + 4, gy - 13, 87, 2, "o"); rect(G, o + 4, gy - 6, 87, 2, "o"); },
  shepherd(G, o, gy) { person(G, o + 24, gy, "g", "k"); rect(G, o + 38, gy - 44, 2, 44, "o"); rect(G, o + 38, gy - 46, 7, 2, "o"); rect(G, o + 43, gy - 44, 2, 5, "o"); put(G, FACE, o + 52, gy - 21, "w", 3); put(G, ART.sack, o + 86, gy - 14, "y", 2); if (gy > 88) put(G, FACE, o + 56, gy - 44, "w", 2); },
  feast(G, o, gy) { person(G, o + 22, gy - 8, "y", "r", "ida"); person(G, o + 50, gy - 8, "r", "o", "chief"); person(G, o + 78, gy - 8, "b", "o"); rect(G, o + 6, gy - 20, 88, 5, "o"); rect(G, o + 12, gy - 15, 4, 15, "o"); rect(G, o + 84, gy - 15, 4, 15, "o"); [[14, "r"], [32, "y"], [60, "r"], [82, "y"]].forEach(([x, c]) => { gem(G, o + x, gy - 24, 4, c); rect(G, o + x - 6, gy - 21, 13, 1, "w"); }); },
  recipe(G, o, gy) { rect(G, 0, 7, G[0].length, gy - 7, "k"); const y0 = 14, n = gy - 4 - y0; for (let y = y0; y < gy - 4; y++) { const t = (y - y0) / n, c = o + 66 + 8 * Math.sin(t * 7.2) * (1 - t * 0.3), h = Math.sin(Math.PI * t ** 0.62) ** 1.3 * 11; for (let x = Math.round(c - h); x <= Math.round(c + h); x++) set(G, x, y, x <= c - h + 1 || x >= c + h - 1 ? "r" : "K"); }
    const y = Math.round(y0 + n * 0.3), x = Math.round(o + 66 + 8 * Math.sin(0.3 * 7.2) * 0.91); for (const [a, b] of [[-4, -1], [-3, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 0], [3, -1], [4, -2]]) set(G, x + a, y + b, "w"); gem(G, o + 28, gy - 15, 13, "y"); gem(G, o + 28, gy - 13, 8, "g"); rect(G, o + 25, gy - 36, 7, 10, "y"); rect(G, o + 24, gy - 39, 9, 3, "o"); },
  notes(G, o, gy) { [[8, "b", 1], [54, "r", 5]].forEach(([x, c, n]) => { rect(G, o + x, gy - 52, 38, 50, "k"); rect(G, o + x + 1, gy - 51, 36, 48, "w"); for (let i = 0; i < 2; i++) rect(G, o + x + 6, gy - 45 + i * 6, 26, 2, "k"); for (let i = 0; i < n; i++) rect(G, o + x + 6 + i * 5, gy - 14 - i * 4, 4, 6 + i * 4, c); }); },
  oldfarm(G, o, gy, w) { hills(G, o, w, gy - 30); for (let j = 0; j < 20; j++) { const h = 5 + j; for (let x = -h; x <= h; x++) if (hash(x, j) > 0.12) set(G, o + 34 + x + (j >> 2), gy - 40 + j, "o"); } for (let j = 0; j < 20; j++) for (let x = -18; x <= 18; x++) if ((x + 60) % 9 > 1) set(G, o + 38 + x, gy - 20 + j, "f"); for (const [x, k] of [[62, 0], [72, 3], [82, -2], [92, 5]]) rect(G, o + x + k, gy - 14, 3, 14, "o"); rect(G, o + 60, gy - 9, 22, 2, "o"); person(G, o + 10, gy, "g", "f", "elder"); },
  friend(G, o, gy, w) { hills(G, o, w, gy - 30); person(G, o + 26, gy, "b", "f"); person(G, o + 74, gy, "g", "o"); put(G, ART.sack, o + 44, gy - 14, "y", 2); },
  fog(G, o, gy, w) { sea(G, gy, w, 5); put(G, ART.ship, o + 32, gy - 46, "o", 3); [[14, -12, 58], [46, -26, 62], [2, -40, 50], [40, -52, 54]].forEach(([x, y, n]) => { rect(G, o + x, gy + y, n, 3, "f"); rect(G, o + x + 6, gy + y - 3, n - 16, 3, "f"); }); },
  port(G, o, gy, w) { sea(G, gy, w, 3); put(G, ART.ship, o + 2, gy - 44, "o", 3); rect(G, o + 40, gy - 8, w, 3, "o"); for (let x = 44; x < 100; x += 12) rect(G, o + x, gy - 5, 3, 8, "o"); house(G, o + 78, gy - 8); person(G, o + 50, gy - 8, "g", "o"); gem(G, o + 78, gy - 42, 5, "y"); },
  cup(G, o, gy) { SCENES.recipe(G, o, gy); rect(G, o + 12, gy - 44, 32, 42, "k"); rect(G, o + 16, gy - 34, 24, 4, "y"); for (let j = 0; j < 13; j++) { const h = 11 - (j >> 1); rect(G, o + 28 - h, gy - 30 + j, h * 2, 1, "y"); } rect(G, o + 26, gy - 17, 4, 8, "y"); rect(G, o + 19, gy - 9, 18, 4, "y"); gem(G, o + 28, gy - 25, 3, "r"); },
  storm(G, o, gy, w) { sea(G, gy, w, 7); [[-18, 0, 9], [-4, -5, 12], [12, 0, 10]].forEach(([x, b, r]) => gem(G, o + 56 + x, 26 + b, r, "d")); for (let i = 0; i < 14; i++) rect(G, o + 30 + i * 4, 40 + (i % 3) * 4, 1, 6, "b"); put(G, ART.ship, o + 10, gy - 48, "o", 3); },
  rest(G, o, gy) { house(G, o + 26, gy); person(G, o + 62, gy, "o", "f", "elder"); rect(G, o + 84, gy - 26, 2, 26, "o"); rect(G, o + 79, gy - 28, 12, 7, "f"); },
  handover(G, o, gy) { person(G, o + 22, gy, "b", "f"); person(G, o + 78, gy, "y", "r", "ida"); const y = gy - 24; gem(G, o + 50, y - 6, 6, "y"); gem(G, o + 50, y - 6, 2, "n"); rect(G, o + 49, y, 3, 16, "y"); rect(G, o + 52, y + 8, 5, 3, "y"); rect(G, o + 52, y + 13, 5, 3, "y"); },
  dawn(G, o, gy, w) { gem(G, o + 74, gy - 46, 14, "y"); hills(G, o, w, gy - 24, true); house(G, o + 34, gy, 1, true); },
  spring(G, o, gy, w) { gem(G, o + 20, 28, 10, "y"); hills(G, o, w, gy - 24); for (let y = gy - 24; y < gy; y++) for (let x = 0; x < w; x++) set(G, x, y, hash(x, y) > 0.985 ? "y" : "g"); house(G, o + 36, gy - 8); person(G, o + 64, gy - 2, "b", "o"); put(G, FACE, o + 76, gy - 16, "w", 2); },
};
const sea = (G, gy, w, n = 4) => { for (let r = 0; r < n; r++) for (let x = 0; x < w; x++) set(G, x, gy - 3 - r * 4 + (Math.floor(x / 3) % 4 < 2 ? 0 : 1), "b"); };
/** 霜巨人：比長屋高的人，冰藍色，臉上只有兩點。 */
function giant(G, cx, gy, z) { const q = (x, y, w, h, c) => rect(G, Math.round(cx + x * z), Math.round(gy + y * z), Math.round(w * z), Math.round(h * z), c); q(-9, -27, 18, 27, "d"); q(-13, -26, 4, 18, "f"); q(9, -26, 4, 18, "f"); q(-6, -40, 12, 13, "f"); q(-6, -31, 12, 6, "w"); q(-3, -36, 2, 2, "k"); q(2, -36, 2, 2, "k"); }
const FACE = ART.sheep.map((r) => r.replace("k", "o"));
/** 意外圖示放在羊毛色的織片上。 */
function tile(G, icon, x, y, z) { const w = 13 * z + 8, h = 9 * z + 6; rect(G, x, y, w, h, "k"); rect(G, x + 1, y + 1, w - 2, h - 2, "w"); put(G, icon, x + 4, y + 3, "k", z); }
/** 大小照 canvas 現在的版面；cols 比 SW 多時（桌面）圖案置中，兩旁補滿。icons＝raven-ui.js 的 ICON。 */
export function scene(cv, name, icons, cols = SW) {
  const o = (cols - SW) >> 1, h = Math.max(84, Math.floor(cv.clientHeight / (cv.clientWidth / cols))), G = grid(cols, h), gy = h - 14;
  for (const [x, y] of [[8, 13], [47, 11], [92, 15]]) set(G, o + x, y, "w");
  SCENES[name](G, o, gy, cols, icons); for (let x = 0; x < cols; x++) set(G, x, gy, "w"); rect(G, 0, gy + 1, cols, h - gy, "n");
  trimTop(G, 0); trimTop(G, h - 7); weave(cv, G);
}

/* ── 峽灣地圖（關卡選擇） ── */
/** 十個節點在圖上的位置（0～1），由下往上來回三趟，走向北邊的大寒冬。 */
export const NODES = [[0.17, 0.86], [0.49, 0.89], [0.82, 0.83], [0.83, 0.62], [0.51, 0.66], [0.18, 0.61], [0.17, 0.39], [0.5, 0.43], [0.82, 0.37], [0.5, 0.17]];
/** 第二章的節點左右相反，兩張地圖一眼分得出來。 */
const NODES2 = NODES.map(([x, y]) => [1 - x, y]);
export const nodesOf = (ch) => (ch % 2 ? NODES2 : NODES);
/** 每章的水：[多寬, 往哪邊彎]；第三章是山裡的小溪，旁邊有幾戶人家；第四章是開闊的大海；第五章回到峽灣。 */
const WATER = [[5, 1], [11, -1], [2, 1], [24, -1], [5, -1]];
/** open＝這一章開放到第幾關（0 起算，-1＝還沒開）；spring＝結局後，雪化了；ch＝第幾章（0 起算），第二章是春天的海岸；on＝路接到右上角的路牌（桌面）。 */
export function world(cv, open, spring, ch = 0, on = false) {
  const cols = Math.max(110, Math.round((cv.clientWidth / cv.clientHeight) * 130)), h = Math.floor(cv.clientHeight / (cv.clientWidth / cols)), G = grid(cols, h);
  const shore = (y) => Math.round(cols * (0.5 + 0.13 * Math.sin((y / h) * 9 + 0.6) * WATER[ch][1]));  // 峽灣：一條彎彎的水
  for (let y = Math.round(h * 0.26); y < h; y++) { const c = shore(y), w = WATER[ch][0] + Math.round((y / h) * 7); for (let x = -w; x <= w; x++) set(G, c + x, y, (y + Math.floor((c + x) / 3)) % 7 === 0 ? "b" : "d"); }
  const step = 21; for (let i = 0; i * step < cols + step; i++) { const H = 13 + ((i * 7) % 5) * 2, y = Math.round(h * 0.13) + 9; for (let j = 0; j < H; j++) for (let x = -j; x <= j; x++) set(G, i * step + 4 + x, y - H + j + 4, spring || ch ? (j < 3 ? "w" : "g") : j < 9 ? "w" : "f"); }
  if (ch === 2) for (const [x, y] of [[0.34, 0.55], [0.67, 0.55], [0.33, 0.31]]) { const cx = Math.round(x * cols), y0 = Math.round(y * h); for (let j = 0; j < 5; j++) for (let k = -j - 1; k <= j + 1; k++) set(G, cx + k, y0 - 9 + j, "o"); rect(G, cx - 4, y0 - 4, 9, 5, "w"); rect(G, cx - 1, y0 - 2, 3, 3, "k"); }
  if (ch === 1 || ch === 3) { const c = shore(h * 0.53); put(G, ART.ship, c - 6, Math.round(h * 0.52), "o"); if (spring) gem(G, Math.round(cols * (on ? 0.3 : 0.82)), Math.round(h * 0.16), 7, "y"); }
  const p = [...nodesOf(ch), ...(on ? [[0.9, 0.17]] : [])].map(([x, y]) => [x * cols, y * h]);
  for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.hypot(c - a, d - b); for (let t = 0; t < n; t += 4) rect(G, Math.round(a + ((c - a) * t) / n), Math.round(b + ((d - b) * t) / n), 2, 2, i <= open ? "y" : "f"); }
  trimTop(G, 0); trimTop(G, h - 7); weave(cv, G);
}

/* ── 塔防的地圖 ── */
const TOWER = ["....bb....", "...bbbb...", "..bbbbbb..", ".bbbbbbbb.", "bbbbbbbbbb", ".########.", ".###kk###.", ".###kk###.", ".########.", ".########.", ".###kk###.", ".##kkkk##.", ".##kkkk##."];
const FARM = ["ranch", "field", "ship"];
/** 抽象棋盤（0～100）對到第幾列。 */
export const tdPlan = (rows) => { const gy = rows - 9; return { rows, gy, top: 24, end: gy - 21 }; };
export const tdY = (y, P) => P.top + ((P.end - P.top) * y) / 100;
/** roads：[{ k, x(y) }]；slots：[[x, y]]；built：每塊地上的建築 { type, tier, fork 0｜1｜2, sick 停擺 }，roof＝保險塔屋頂顏色；snow＝大寒冬。一塊地 16×16 格。cols 比 COLS 多時（桌面）路和空地往兩旁攤開。 */
export function tdMap(rows, { roads, slots, built, snow, roof }, cols = COLS) {
  const P = tdPlan(rows), G = grid(cols, rows), k = cols / COLS;
  roads.forEach((r) => { for (let y = 7; y <= P.end + 3; y++) band(G, Math.round(r.x(((y - P.top) / (P.end - P.top)) * 100) * k), y, ROAD_C[r.k]); });
  if (snow) snowfall(G, P.gy);
  house(G, Math.round(65 * k), P.gy, 1, snow); for (let x = 0; x < cols; x++) set(G, x, P.gy, "w");
  slots.forEach(([ax, sy], i) => {
    const sx = Math.round(ax * k), x0 = sx - 8, y0 = Math.round(tdY(sy, P)) - 8, b = built[i], edge = !b ? "w" : b.tier || b.fork ? "y" : "k", fill = !b ? "n" : FARM.includes(b.type) ? (b.sick ? "o" : b.type === "ship" ? "b" : "g") : "d";
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15; set(G, x0 + x, y0 + y, e ? (b || (x + y) % 4 < 2 ? edge : "n") : fill); }
    if (!b) { for (let a = -4; a < 4; a++) for (let j = -1; j < 1; j++) { set(G, sx + a, y0 + 8 + j, "w"); set(G, sx + j, y0 + 8 + a, "w"); } return; }
    if (b.type === "granary") put(G, ART.sack, x0 + 2, y0 + 1, "y", 2);
    else if (b.type === "ranch") { put(G, ART.sheep, x0 + 2, y0 + 3, "w"); for (let x = 1; x < 15; x++) { set(G, x0 + x, y0 + 12, "y"); if (x % 3 === 1) for (let y = 11; y < 14; y++) set(G, x0 + x, y0 + y, "y"); } }
    else if (b.type === "field") for (const x of [1, 6, 11]) put(G, ART.wheat, x0 + x + 1, y0 + 3, "y");
    else if (ART[b.type]) put(G, ART[b.type], x0 + 2, y0 + 2, b.type === "ice" ? "f" : "o");
    else put(G, TOWER.map((r) => r.replace(/b/g, ROAD_C[roof[b.type]])), x0 + 3, y0 + 1, "w");
    // 二選一：左上紅旗或右上白旗
    if (b.fork) for (let j = 0; j < 5; j++) for (let x = 0; x < 5 - j; x++) set(G, b.fork === 1 ? x0 + x : x0 + 15 - x, y0 + j, b.fork === 1 ? "r" : "w");
  });
  trimTop(G, 0); trimTop(G, rows - 7); return G;
}

/** 學習頁入口的直式海報（2:3，圖上不放字）。 */
export function poster(cv) {
  const w = 100, h = 150, G = grid(w, h); hills(G, 0, w, 62); gem(G, 76, 20, 10, "y"); ravenCard(G, 11, 32, 3);
  for (let y = 111; y < 143; y++) ["b", "g", "f", "r"].forEach((c, i) => band(G, 14 + i * 24, y, c)); house(G, 50, 110);
  [[8, 103], [15, 103], [11, 96]].forEach(([x, y]) => put(G, ART.sack, x, y, "y")); [[75, 103], [87, 103], [80, 95]].forEach(([x, y]) => put(G, ART.sheep, x, y, "w"));
  for (let x = 0; x < w; x++) set(G, x, 110, "w"); trimTop(G, 0); trimTop(G, h - 7); weave(cv, G);
}

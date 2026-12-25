// 「渡鴉的預言」的織毯：把畫面當成一格一格的織目（每格一種毛線色），畫到 canvas。地圖、年輪邊、關卡結束的毯子、海報共用。
// 風格依據與界線見 SPEC §8。圖案都是自己畫的點陣，不照描文物；不畫牛角盔、符文字母、盾牌、錢幣，洛基只是一縷黑影。
export const YARN = { n: "#182134", w: "#EFE4CC", r: "#C4513A", b: "#6C9CC4", y: "#DDB548", g: "#6E9A72", d: "#33507A", o: "#8E5A3C", k: "#0B101B", K: "#030408", f: "#BFD6E2" };
const WARP = "#7d7768", PX = 8;  // PX：canvas 裡一格織目的像素
export const COLS = 130;

/* ── 圖案（# ＝主色，.＝透空；其他字母＝指定毛線色）。動物一律朝左 ── */
export const ART = {
  sheep: ["..######...", "########...", "k########..", "##########.", ".#########.", "..#.#..#.#.", "..#.#..#.#."],
  wolf: ["..#.#..................", ".#####...............##", "########..........####.", "###################....", "..################.....", "....##############.....", "....##..#....##..#.....", "...##..##...##..##.....", "..##..##...##..##......"],
  raven: ["......#####...........", "....########..........", "..####w######.........", "#############.........", ".....##########.......", ".....#############....", "......##bbbbbbb#####..", "......###bbbbbbbb#####", ".......###bbbbb##..###", "........#######.......", "..........o..o........", ".........oo.oo........"],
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
/** 畫到 canvas。"_"＝還沒織到、只有經線。loose：{ x, y, r }＝以這裡為中心織線鬆脫。 */
export function weave(cv, G, loose) {
  const A = stitches(), w = G[0].length, h = G.length, g = cv.getContext("2d");
  cv.width = w * PX; cv.height = h * PX; g.fillStyle = "#0E1523"; g.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = G[y][x], r = hash(x, y); let px = x * PX, py = y * PX;
    if (c === "_") { g.fillStyle = WARP; g.fillRect(px + 3, py, 2, PX); continue; }
    if (loose && c !== "K" && y > loose.y - loose.r && y < loose.y1) {
      const lo = 1 - Math.hypot(x - loose.x, (y - loose.y) * 1.15) / loose.r;
      if (lo > 0) { if (r < lo * 0.6) { g.fillStyle = "#5d594f"; g.fillRect(px + 3, py, 2, PX); continue; } px += (hash(y, x) - 0.5) * lo * 34; py += (hash(x + 7, y) - 0.3) * lo * 34; }
    }
    g.drawImage(A[c][(y % 2) * 3 + ((r * 3) | 0)], px - 3, py - 3);
  }
}

/* ── 花邊與年輪 ── */
// 兩色的單一鋸齒：畫面其他地方要素，花紋只留給年輪
const trimTop = (G, y) => { for (let x = 0; x < G[0].length; x++) for (let k = 0; k < 7; k++) set(G, x, y + k, k === 0 || k === 6 ? "w" : k - 1 === Math.abs((x % 8) - 4) ? "y" : "n"); };
const trimLow = trimTop;
/** 一年織一段，花色記下那年發生的事（顏色和花紋都不同）。 */
export const YEARS = {
  calm: ["g", (u, v) => Math.abs(u) + Math.abs(v) < 3], store: ["y", (u, v) => (v + 60) % 4 < 1], held: ["b", (u, v) => (v + Math.abs(u) + 60) % 5 < 2],
  loss: ["r", (u, v) => Math.abs(Math.abs(u) - Math.abs(v)) < 1], loan: ["f", (u, v) => (u + v + 60) % 4 < 2],
};
/** y＝規則引擎的一年紀錄。 */
export const yearKind = (y) => (y.paid.loan > 0 ? "loan" : y.forced?.loss || y.loki?.loss ? "loss" : y.paid.reserve > 0 ? "store" : y.ret < 0 && y.herdOpen > 0 ? "held" : "calm");
const yearCell = (kind, u, v) => (YEARS[kind][1](u, v) ? (kind === "loan" ? "d" : "w") : YEARS[kind][0]);
/** 關卡結束的毯子：十年由左到右，沒撐到的只有經線。 */
export function cloth(cv, kinds, total) {
  const w = 12, G = grid(total * w, 29, "_"); trimTop(G, 0); trimLow(G, 22);
  kinds.forEach((kind, n) => { for (let y = 7; y < 22; y++) for (let x = 0; x < w; x++) set(G, n * w + x, y, x === 0 ? "k" : yearCell(kind, x - 6, y - 14)); });
  weave(cv, G);
}
export function swatch(cv, kind) { const G = grid(11, 9); for (let y = 0; y < 9; y++) for (let x = 0; x < 11; x++) set(G, x, y, yearCell(kind, x - 5, y - 4)); weave(cv, G); }
let trimUrl = "";
/** 抽屜上緣的花邊（可左右接續）。 */
export function trim() { if (!trimUrl) { const G = grid(24, 7); trimTop(G, 0); const c = document.createElement("canvas"); weave(c, G); trimUrl = c.toDataURL(); } return trimUrl; }

/* ── 地圖 ── */
export const ROUTES = [{ name: "峽灣海面", x: 21, end: 52, c: "b" }, { name: "森林", x: 50, end: 61, c: "g" }, { name: "雪原", x: 80, end: 69, c: "f" }, { name: "山路", x: 109, end: 78, c: "r" }];
// 每條路一個顏色，中間一排小點當織紋
const BAND = ROUTES.map((r) => (u, v) => (u === 0 && v % 4 === 0 ? "w" : r.c));
/** 各部位在第幾列。矮螢幕（列數少）把山拿掉、天空縮小。 */
export function plan(rows) {
  const tall = rows >= 118, ground = rows - (tall ? 17 : 9);
  return { rows, tall, ground, sky: tall ? 39 : 23, roadEnd: ground - 19 };
}
/** 路線 i 在第 y 列的中心欄。 */
const roadX = (i, y, P) => { const r = ROUTES[i], bend = P.sky + (P.roadEnd - P.sky) * 0.45, t = Math.min(1, Math.max(0, (y - bend) / (P.roadEnd - bend))); return r.x + (r.end - r.x) * t; };
/** 走到 p（0～1）的位置，單位是格。 */
export const roadAt = (i, p, P) => { const y = P.sky + (P.roadEnd - P.sky) * p; return { x: roadX(i, y, P) + 0.5, y }; };

/** 整張地圖。o：{ wolf 0～1 離太陽多近, sheep, sacks, kinds 已織好的年, total, loki } */
export function mapGrid(rows, o) {
  const P = plan(rows), G = grid(COLS, rows), { ground: gy, sky } = P, side = 7;
  // 天空：狼追太陽
  const sr = P.tall ? 7 : 5, sy = P.tall ? 16 : 14, sx = 34;
  for (const [x, y] of [[13, 12], [50, 10], [113, 11]]) if (y < sky - 4) { set(G, x, y, "w"); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(G, x + a, y + b, "d"); }
  if (P.tall) for (let i = 0; i < 9; i++) { const cx = 8 + Math.round(i * 14.5), h = 9 + ((i * 7) % 5) * 2; for (let j = 0; j < h; j++) for (let x = -j; x <= j; x++) set(G, cx + x, sky - h + j, j < 3 ? "w" : "d"); }
  for (let a = -sr; a <= sr; a++) for (let b = -sr; b <= sr; b++) { const k = Math.abs(a) + Math.abs(b); if (k <= sr) set(G, sx + a, sy + b, "y"); }
  put(G, ART.wolf, Math.round(92 - 48 * o.wolf), sy - 4, "f");
  // 四條織帶
  ROUTES.forEach((_, i) => { for (let y = sky; y <= P.roadEnd; y++) { const c = Math.round(roadX(i, y, P)); for (let u = -5; u <= 5; u++) set(G, c + u, y, Math.abs(u) === 5 ? "k" : BAND[i](u, y)); } });
  // 長屋
  for (let j = 0; j < 13; j++) for (let x = -Math.round(6 + j * 1.35); x <= Math.round(6 + j * 1.35); x++) set(G, 65 + x, gy - 26 + j, "o");
  for (let j = 0; j < 13; j++) for (let x = -17; x <= 17; x++) set(G, 65 + x, gy - 13 + j, Math.abs(x) < 4 && j > 2 && (j > 4 || Math.abs(x) < 3) ? "K" : "w");
  // 渡鴉（織在羊毛色的方塊上，黑鳥才看得清楚）、糧袋、羊
  for (let j = 0; j < 16; j++) for (let x = 0; x < 28; x++) set(G, 9 + x, gy - 32 + j, "w");
  put(G, ART.raven.map((r) => r.replace("w", "y")), 12, gy - 30, "k");
  for (let i = 0; i < o.sacks; i++) put(G, ART.sack, i < 4 ? 10 + i * 7 : 17 + (i - 4) * 7, gy - (i < 4 ? 7 : 14), "y");
  for (let i = 0; i < o.sheep; i++) put(G, ART.sheep, 89 + (i % 3) * 11 + (i > 5 ? 5 : 0), gy - 8 - Math.floor(i / 3) * 8, "w");
  // 地面與上下花邊
  for (let x = 0; x < COLS; x++) set(G, x, gy, "w");
  // 兩側的年輪：由下往上，一年一段
  const from = P.tall ? gy + 8 : gy, seg = (from - 8) / o.total;
  for (let y = 7; y < from; y++) { const n = Math.floor((from - 1 - y) / seg), v = Math.round(from - 1 - y - n * seg - seg / 2);
    for (let u = 0; u < side; u++) for (const x of [u, COLS - 1 - u]) G[y][x] = u === side - 1 ? "k" : n < o.kinds.length ? (Math.floor((from - 1 - (y + 1)) / seg) !== n ? "k" : yearCell(o.kinds[n], u - 3, v)) : u % 2 ? "_" : "k"; }
  trimTop(G, 0); trimLow(G, rows - 7);
  if (o.loki) shadow(G, P);
  return G;
}
/** 洛基：S 形的一縷黑影，只有一道笑線。 */
function shadow(G, P) {
  const y0 = P.sky + 9, y1 = P.ground - 16, n = y1 - y0;
  const at = (t) => 101 + 8 * Math.sin(t * 7.2) * (1 - t * 0.3);
  for (let y = y0; y < y1; y++) { const t = (y - y0) / n, c = at(t), h = Math.sin(Math.PI * t ** 0.62) ** 1.3 * 9.5; for (let x = Math.round(c - h); x <= Math.round(c + h); x++) set(G, x, y, (x <= c - h + 1 || x >= c + h - 1) && (x + y) % 3 ? "r" : "K"); }
  const y = Math.round(y0 + n * 0.3), x = Math.round(at(0.3));
  for (const [a, b] of [[-4, -1], [-3, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 0], [3, -1], [4, -2]]) set(G, x + a, y + b, "w");
}

/** 學習頁入口的直式海報（2:3，圖上不放字）。 */
export function poster(cv) {
  const w = 100, h = 150, G = grid(w, h);
  for (let i = 0; i < 6; i++) { const cx = 4 + i * 19, H = 20 + ((i * 7) % 5) * 4; for (let j = 0; j < H; j++) for (let x = -j; x <= j; x++) set(G, cx + x, 62 - H + j, j < 6 ? "w" : "d"); }
  for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) { const k = Math.abs(a) + Math.abs(b); if (k <= 10) set(G, 76 + a, 20 + b, "y"); }
  for (let j = 0; j < 44; j++) for (let x = 0; x < 78; x++) set(G, 11 + x, 32 + j, j < 2 || j > 41 || x < 2 || x > 75 ? "y" : "w");
  put(G, ART.raven.map((r) => r.replace("w", "y")), 17, 36, "k", 3);
  for (let j = 0; j < 15; j++) for (let x = -Math.round(8 + j * 1.5); x <= Math.round(8 + j * 1.5); x++) set(G, 50 + x, 80 + j, "o");
  for (let j = 0; j < 15; j++) for (let x = -22; x <= 22; x++) set(G, 50 + x, 95 + j, Math.abs(x) < 5 && j > 3 ? "K" : "w");
  [[8, 103], [15, 103], [11, 96]].forEach(([x, y]) => put(G, ART.sack, x, y, "y")); [[75, 103], [87, 103], [80, 95]].forEach(([x, y]) => put(G, ART.sheep, x, y, "w"));
  ROUTES.forEach((_, i) => { for (let y = 114; y < 141; y++) for (let u = -9; u <= 9; u++) set(G, 14 + i * 24 + u, y, Math.abs(u) === 9 ? "k" : BAND[i](u, y)); });
  for (let x = 0; x < w; x++) set(G, x, 111, "w");
  trimTop(G, 0); trimLow(G, h - 7); weave(cv, G);
}

/* ── 封面與開場故事 ── */
const SW = 100;  // 故事圖一列幾格
function house(G, cx, gy, z = 1) {
  for (let j = 0; j < 13 * z; j++) { const h = Math.round((6 + (j / z) * 1.35) * z); for (let x = -h; x <= h; x++) set(G, cx + x, gy - 26 * z + j, "o"); }
  for (let j = 0; j < 13 * z; j++) for (let x = -17 * z; x <= 17 * z; x++) set(G, cx + x, gy - 13 * z + j, Math.abs(x) < 4 * z && j > 3 * z ? "K" : "w");
}
function ravenCard(G, y, o = 0) {
  for (let j = 0; j < 44; j++) for (let x = 0; x < 78; x++) set(G, o + 11 + x, y + j, j < 2 || j > 41 || x < 2 || x > 75 ? "y" : "w");
  put(G, ART.raven.map((r) => r.replace("w", "y")), o + 17, y + 4, "k", 3);
}
/** n：0 封面、1 長屋、2 意外走四條路、3 糧窖、4 牛羊、5 渡鴉。icons＝[左邊、右邊的意外圖示]。大小照 canvas 現在的版面；cols 比 SW 多時（桌面）圖案置中，兩旁補滿。 */
export function scene(cv, n, icons, years = 10, cols = SW) {
  const o = (cols - SW) >> 1, h = Math.max(84, Math.floor(cv.clientHeight / (cv.clientWidth / cols))), G = grid(cols, h), gy = h - 14, mid = Math.round((7 + gy) / 2);
  const sun = (x, y, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r) set(G, x + a, y + b, "y"); };
  for (const [x, y] of [[8, 13], [47, 11], [92, 15]]) set(G, o + x, y, "w");
  if (n === 0) { ravenCard(G, Math.max(10, Math.round((gy - 26 - 44) / 2) + 3), o); house(G, o + 50, gy); }
  if (n === 1) { const e = Math.ceil(o / 19); for (let i = -e; i < 6 + e; i++) { const cx = o + 4 + i * 19, H = 16 + (((i * 7) % 5 + 5) % 5) * 3; for (let j = 0; j < H; j++) for (let x = -j; x <= j; x++) set(G, cx + x, gy - 30 - H + j, j < 4 ? "w" : "d"); } if (gy > 90) sun(o + 24, 26, 9); house(G, o + 50, gy, 2); }
  if (n === 2) {
    const top = 7, end = gy - 20;
    ROUTES.forEach((r, i) => { for (let y = top; y <= end; y++) { const c = o + Math.round(14 + i * 24 + (38 + i * 8 - 14 - i * 24) * Math.max(0, (y - top) / (end - top) - 0.45) / 0.55); for (let u = -5; u <= 5; u++) set(G, c + u, y, Math.abs(u) === 5 ? "k" : BAND[i](u, y)); } });
    house(G, o + 50, gy);
    [[2, 0.52], [21, 0.08]].forEach(([x, k], i) => { const y = Math.round(top + (end - top) * k); for (let a = 0; a < 24; a++) for (let b = 0; b < 34; b++) set(G, o + x + b, y + a, a < 1 || a > 22 || b < 1 || b > 32 ? "k" : "w"); put(G, icons[i], o + x + 4, y + 3, "k", 2); });
  }
  if (n === 3) [4, 3, 2].forEach((c, row) => { for (let i = 0; i < c; i++) put(G, ART.sack, o + 50 - c * 11 + 2 + i * 22, gy - 21 * (row + 1), "y", 3); });
  if (n === 4) { const face = ART.sheep.map((r) => r.replace("k", "o")); [[8, 1], [54, 1], [31, 2]].forEach(([x, row]) => put(G, face, o + x, gy - 25 * row + 4, "w", 3)); if (gy > 95) [[12, 3.1], [62, 3.1]].forEach(([x, row]) => put(G, face, o + x, Math.round(gy - 25 * row + 4), "w", 2)); }
  if (n === 5) { ravenCard(G, Math.max(10, mid - 32), o); const y0 = Math.min(gy - 12, mid + 20); for (let i = 0; i < years; i++) for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) set(G, o + 51 - years * 4 + i * 8 + x, y0 + y, yearCell("calm", x - 3, y - 4)); }
  if (n < 5) for (let x = 0; x < cols; x++) set(G, x, gy, "w");
  trimTop(G, 0); trimLow(G, h - 7); weave(cv, G);
}

/* ── 塔防版的地圖 ── */
const TOWER = ["....bb....", "...bbbb...", "..bbbbbb..", ".bbbbbbbb.", "bbbbbbbbbb", ".########.", ".###kk###.", ".###kk###.", ".########.", ".########.", ".###kk###.", ".##kkkk##.", ".##kkkk##."];
/** 抽象棋盤（0～100）對到第幾列。 */
export const tdPlan = (rows) => { const gy = rows - 9; return { rows, gy, top: 24, end: gy - 21 }; };
export const tdY = (y, P) => P.top + ((P.end - P.top) * y) / 100;
/** roads：(第幾條, y)→x；slots：[[x, y]]；built：每塊地上的建築；sick＝牛瘟。一塊地 16×16 格。cols 比 COLS 多時（桌面）路和空地往兩旁攤開。 */
export function tdMap(rows, { roads, slots, built, sick }, cols = COLS) {
  const P = tdPlan(rows), G = grid(cols, rows), k = cols / COLS;
  for (let i = 0; i < 4; i++) for (let r = 7; r <= P.end + 3; r++) { const c = Math.round(roads(i, ((r - P.top) / (P.end - P.top)) * 100) * k); for (let u = -5; u <= 5; u++) if (Math.abs(u) < 5 || G[r][c + u] === "n") set(G, c + u, r, Math.abs(u) === 5 ? "k" : BAND[i](u, r)); }
  house(G, Math.round(65 * k), P.gy); for (let x = 0; x < cols; x++) set(G, x, P.gy, "w");
  slots.forEach(([ax, sy], i) => {
    const sx = Math.round(ax * k), x0 = sx - 8, y0 = Math.round(tdY(sy, P)) - 8, b = built[i], edge = !b ? "w" : b.big ? "y" : "k", fill = !b ? "n" : b.type === "ranch" ? (sick ? "o" : "g") : "d";
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15; set(G, x0 + x, y0 + y, e ? (b || (x + y) % 4 < 2 ? edge : "n") : fill); }
    if (!b) { for (let a = -4; a < 4; a++) for (let j = -1; j < 1; j++) { set(G, sx + a, y0 + 8 + j, "w"); set(G, sx + j, y0 + 8 + a, "w"); } return; }
    if (b.type === "granary") put(G, ART.sack, x0 + 2, y0 + 1, "y", 2);
    if (b.type === "ranch") { put(G, ART.sheep, x0 + 2, y0 + 3, "w"); for (let x = 1; x < 15; x++) { set(G, x0 + x, y0 + 12, "y"); if (x % 3 === 1) for (let y = 11; y < 14; y++) set(G, x0 + x, y0 + y, "y"); } }
    if (b.type === "insure") put(G, TOWER, x0 + 3, y0 + 1, "w");
  });
  trimTop(G, 0); trimLow(G, rows - 7); return G;
}

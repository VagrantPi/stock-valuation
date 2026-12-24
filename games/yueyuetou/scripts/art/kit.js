// 場景工具箱：點陣貼圖（1 單位＝16 像素、最近點取樣）貼在 3D 物件上，加燈光陰影，最後做景深、光暈。全部用程式畫，沒有外部素材。
import * as T from "three";
export { T };
export const PX = 16;
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const reseed = (n) => (seed = n);
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const range = (a, b) => a + rnd() * (b - a);

export function cv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; draw(g, w, h); return c; }
export function tex(c) { const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t; }
const dot = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
export { dot };
const mat = (c, o = {}) => new T.MeshLambertMaterial({ map: tex(c), ...o });

// ───────── 貼圖 ─────────
/** 灰泥木架牆：winds 是窗的位置；回傳 [底圖, 發光圖]。 */
export function wall(w, h, { base = ["#CDB489", "#BFA377", "#DCC79E"], beam = ["#5B3A24", "#452A1A", "#74502F"], winds = [], door = null, stone = 0, glow = "#FFC766" }) {
  const W = Math.round(w * PX), H = Math.round(h * PX), em = cv(W, H, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }), eg = em.getContext("2d");
  const c = cv(W, H, (g) => {
    g.fillStyle = base[0]; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H * 0.10; i++) dot(g, rnd() * W, rnd() * H, pick(base), 1 + (rnd() * 3 | 0), 1);
    for (let i = 0; i < W * 0.2; i++) dot(g, rnd() * W, rnd() * H, "#A98C62", 1, 1 + (rnd() * 3 | 0));
    const vb = (x) => { dot(g, x, 0, beam[0], 4, H); dot(g, x, 0, beam[2], 1, H); dot(g, x + 3, 0, beam[1], 1, H); for (let i = 0; i < H; i += 5) dot(g, x + 1 + rnd() * 2, i + rnd() * 4, beam[1], 1, 2); };
    const hb = (y) => { dot(g, 0, y, beam[0], W, 4); dot(g, 0, y, beam[2], W, 1); dot(g, 0, y + 3, beam[1], W, 1); };
    for (let x = 0; x < W; x += Math.max(18, W / Math.round(W / 28))) vb(Math.min(W - 4, Math.round(x))); vb(W - 4); hb(0); hb(Math.round(H * 0.46));
    const sh = Math.round(stone * PX);
    for (let y = H - sh; y < H; y += 5) for (let x = -(y % 2) * 4; x < W; ) { const l = 6 + (rnd() * 5 | 0), k = pick(["#7D7A78", "#8E8A84", "#6B6A6E", "#99938A"]); dot(g, x, y, k, l - 1, 4); dot(g, x, y, "#B3ADA2", l - 1, 1); dot(g, x + l - 1, y, "#45434B", 1, 5); dot(g, x, y + 4, "#45434B", l, 1); x += l; }
    for (const [x, y, ww = 11, hh = 13] of winds) { dot(g, x - 2, y - 2, beam[1], ww + 4, hh + 4); dot(g, x - 1, y - 1, beam[2], ww + 2, hh + 2); dot(g, x, y, "#F6C667", ww, hh); dot(eg, x, y, glow, ww, hh); for (let j = 0; j < 14; j++) { const px = x + rnd() * ww, py = y + rnd() * hh; dot(g, px, py, "#FFE6A0", 2, 1); dot(eg, px, py, "#FFE9B0", 2, 1); } for (const gg of [g, eg]) { const k = gg === g ? beam[1] : "#000"; dot(gg, x + ww / 2, y, k, 1, hh); dot(gg, x, y + hh / 2, k, ww, 1); } dot(g, x - 3, y + hh + 2, beam[2], ww + 6, 2); dot(g, x - 3, y + hh + 4, beam[1], ww + 6, 1); for (let j = 0; j < ww + 4; j++) if (rnd() < .75) { dot(g, x - 2 + j, y + hh - 1 + rnd() * 2, pick(["#3E7A3B", "#5C9A45", "#2F5F35"]), 1, 3); if (rnd() < .3) dot(g, x - 2 + j, y + hh - 1, pick(["#E8788A", "#F4D35E", "#F5EFE0"])); } }
    if (door) { const [x, dw = 16, dh = 26] = door, y = H - dh; dot(g, x - 2, y - 2, beam[1], dw + 4, dh + 2); dot(g, x, y, "#6E4527", dw, dh); for (let i = 0; i < dw; i += 4) { dot(g, x + i, y, "#53321C", 1, dh); dot(g, x + i + 1, y, "#875A35", 1, dh); } dot(g, x, y + 5, "#33333B", dw, 2); dot(g, x, y + dh - 7, "#33333B", dw, 2); dot(g, x + dw - 4, y + dh / 2, "#E0B24A", 2, 2); }
  });
  return [c, em];
}
export function shingles(w, h, ramp) {
  return cv(Math.round(w * PX), Math.round(h * PX), (g, W, H) => { for (let y = 0, r = 0; y < H; y += 5, r++) for (let x = -(r % 2) * 3; x < W; x += 6) { const k = pick([0, 1, 1, 1, 2, 2]); dot(g, x, y, ramp[k + 1], 6, 5); dot(g, x, y, ramp[Math.min(4, k + 2)], 5, 1); dot(g, x, y + 4, ramp[0], 6, 1); dot(g, x + 5, y, ramp[0], 1, 5); if (rnd() < .06) dot(g, x + 1, y + 1, "#6E8B4A", 3, 2); } });
}
export const ROOF = { s: ["#14264F", "#1F3F7D", "#2C559E", "#4173BD", "#6C9AD6"], f: ["#123F34", "#1F6350", "#2F8168", "#4AA183", "#7CC5A5"], m: ["#4A1B10", "#752D19", "#964024", "#B55A36", "#D58457"], c: ["#7A3C0E", "#AE5C17", "#CF7B25", "#E89A3F", "#F7C071"], n: ["#3E2A20", "#5A4030", "#75563F", "#8E6C50", "#AB8A6A"] };

/** 樹：一團團葉子，左上受光。 */
export function treeC(w = 60, h = 74, ramp = ["#16382F", "#22523A", "#357044", "#569150", "#8DB85F"], trunk = true) {
  return cv(w, h, (g) => {
    if (trunk) for (let y = h * 0.6; y < h; y++) { const t = 3 + (y > h - 4 ? 2 : 0); dot(g, w / 2 - t, y, "#3B271B", t * 2, 1); dot(g, w / 2 - t + 1, y, "#6B4A2F", t, 1); if (rnd() < .4) dot(g, w / 2 - 1, y, "#8A6340", 2, 1); }
    const bl = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()); bl.push([w / 2 + Math.cos(a) * r * w * .33, h * .37 + Math.sin(a) * r * h * .27, range(7, 11)]); } bl.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of bl.reverse()) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d > 1 - rnd() * .12) continue; const l = (-i * .55 - j * .85) / r + (rnd() - .5) * .75 - (y / h - .35) * 1.1; dot(g, x + i, y + j, ramp[Math.max(0, Math.min(4, Math.round(1.6 + l * 1.7)))]); }
  });
}
export function pineC(w = 44, h = 88, ramp = ["#0F2A2E", "#17403C", "#24594A", "#3C7755", "#6A9C68"]) {
  return cv(w, h, (g) => { dot(g, w / 2 - 2, h - 10, "#3B271B", 5, 10); for (let k = 0; k < 7; k++) { const y0 = 4 + k * (h - 20) / 7, r = 5 + k * (w / 2 - 6) / 6.5; for (let j = 0; j < 17; j++) { const ww = r * (j / 16); for (let i = -ww; i <= ww; i++) { if (j > 13 && rnd() < .5) continue; dot(g, w / 2 + i, y0 + j, ramp[Math.max(0, Math.min(4, Math.round(2.2 - i / r * 1.4 - j / 16 * 1.8 + rnd() * 1.4)))]); } } } });
}
export const tuftC = (cols = ["#2F6238", "#4B8743", "#78AC52"], fl = null) => cv(14, 10, (g) => { for (let i = 0; i < 9; i++) { const x = 1 + rnd() * 12, hh = 4 + rnd() * 6; for (let j = 0; j < hh; j++) dot(g, x + (j / hh) * (x - 7) * .3, 9 - j, cols[Math.min(2, j / hh * 3 | 0)]); } if (fl) for (let i = 0; i < 4; i++) { const x = 1 + rnd() * 11, y = rnd() * 4; dot(g, x, y, fl, 2, 2); dot(g, x, y, "#FFF6D8"); } });
export const wheatC = () => cv(16, 20, (g) => { for (let i = 0; i < 9; i++) { const x = 1 + i * 1.6 + rnd(), t = rnd() * 4; for (let y = 19; y > 5 + t; y--) dot(g, x, y, y > 13 ? "#9A7430" : "#C79A3E"); for (let y = 0; y < 7; y++) { dot(g, x - (y % 2), y + t, pick(["#F2CE6B", "#E3B04C", "#FCE79A"]), 2, 1); } } });

// ───────── 人物（16×26，自己畫的）─────────
const BODY = `....ooooooo.....|...ohhhhhhho....|..ohHHhhhhhho...|.ohHHHhhhhhhho..|.ohHhhhhhhhhho..|.ohhhshhhhshho..|.ohhssshssshho..|.ohsesssssesho..|.oosesssssesoo..|..osssssssSso...|...osssssSSo....|...oowwwwwoo....|..occCwwwccdo...|.ocCCccwcccddo..|.ocCcccbcccddo..|.ocCcccbccoddo..|.osCcccbccodso..|.ossobbbbbosso..|..oocccccccoo...|..ocCcccccddo...|..ocCccocccdo...|...oppo.oppo....|...oppo.oppo....|...okko.okko....|..okkko.okkko...|..ooooo.ooooo...`.split("|");
const BACK = BODY.map((r, i) => (i >= 5 && i <= 9 ? [".ohhhhhhhhhho...", ".ohHhhhhhhhhho..", ".ohhhhhhhhhhho..", ".oohhhhhhhhhoo..", "..oohhhhhhhoo..."][i - 5] : i === 10 ? "...osssssSSo...." : i === 11 ? "...ooccccco....." : i > 11 && i < 17 ? r.replace(/w|b/g, "c") : r)).map((r) => r.padEnd(16, ".").slice(0, 16));
const mix = (a, b, t) => { const f = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const x = f(a), y = f(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
/** p：{ h 髮, c 衣, w 內襯, p 褲, back 背面, cape 披風色, hat:"helm"|"wiz"|"hood"|"cap"|"beret", item:"book"|"sword"|"staff"|"bag" } */
export function person(p) {
  const pal = { o: "#2A1C24", h: p.h, H: mix(p.h, "#ffffff", .32), s: "#F3C9A2", S: "#D49A76", e: "#2A1C24", c: p.c, C: mix(p.c, "#ffffff", .28), d: mix(p.c, "#1a1030", .38), w: p.w || "#F2E6CC", b: "#7A4B28", p: p.p || "#4A4358", k: "#54341F" };
  return cv(24, 34, (g) => {
    const ox = 4, oy = 7;
    if (p.cape) for (let y = 11; y < 23; y++) { const e = Math.min(4, (y - 9) / 3); dot(g, ox + 2 - e, oy + y, "#2A1C24", 11 + e * 2, 1); dot(g, ox + 3 - e, oy + y, y % 4 ? p.cape : mix(p.cape, "#1a1030", .25), 9 + e * 2, 1); }
    (p.back ? BACK : BODY).forEach((r, y) => [...r].forEach((k, x) => k !== "." && dot(g, ox + x, oy + y, pal[k])));
    if (p.cape && p.back) for (let y = 12; y < 22; y++) { dot(g, ox + 2, oy + y, "#2A1C24", 11, 1); dot(g, ox + 3, oy + y, p.cape, 9, 1); dot(g, ox + 4, oy + y, mix(p.cape, "#ffffff", .25)); dot(g, ox + 9, oy + y, mix(p.cape, "#1a1030", .35), 2, 1); }
    if (p.hat === "helm") { dot(g, ox + 2, oy, "#2A1C24", 11, 5); dot(g, ox + 3, oy, "#AEB7C6", 9, 4); dot(g, ox + 4, oy, "#E7EDF5", 3, 2); dot(g, ox + 6, oy - 4, "#B3261E", 4, 4); dot(g, ox + 7, oy - 5, "#E0574A", 4, 2); }
    if (p.hat === "wiz") { for (let y = 0; y < 9; y++) { dot(g, ox + 7 - y * .55, oy - 6 + y, "#2A1C24", y * 1.2 + 2, 1); dot(g, ox + 8 - y * .55, oy - 6 + y, "#6B4E9B", y * 1.2, 1); } dot(g, ox - 1, oy + 3, "#2A1C24", 17, 2); dot(g, ox, oy + 3, "#8667B8", 15, 1); }
    if (p.hat === "hood") { dot(g, ox + 1, oy, "#2A1C24", 12, 1); dot(g, ox + 1, oy + 1, "#EDE7DA", 12, 4); dot(g, ox + 1, oy + 5, "#EDE7DA", 2, 6); dot(g, ox + 11, oy + 5, "#CFC6B4", 2, 6); dot(g, ox + 6, oy + 1, "#E0B24A", 2, 3); }
    if (p.hat === "cap") { dot(g, ox + 2, oy - 1, "#2A1C24", 10, 1); dot(g, ox + 2, oy, p.c, 10, 3); dot(g, ox + 3, oy, pal.C, 5, 1); dot(g, ox + 1, oy + 3, pal.d, 12, 1); }
    if (p.hat === "beret") { dot(g, ox + 1, oy - 1, "#2A1C24", 11, 1); dot(g, ox, oy, "#2A1C24", 14, 3); dot(g, ox + 1, oy, "#2E5D6B", 12, 2); dot(g, ox + 2, oy, "#5B93A0", 5, 1); }
    if (p.item === "book") { dot(g, ox + 3, oy + 13, "#2A1C24", 9, 7); dot(g, ox + 4, oy + 14, "#7A2F26", 7, 5); dot(g, ox + 4, oy + 14, "#A9493A", 7, 1); dot(g, ox + 7, oy + 15, "#E0B24A", 2, 3); dot(g, ox + 2, oy + 16, "#F3C9A2", 2, 2); dot(g, ox + 11, oy + 16, "#D49A76", 2, 2); }
    if (p.item === "sword") { dot(g, ox + 14, oy + 5, "#2A1C24", 3, 13); dot(g, ox + 15, oy + 4, "#DCE4EE", 1, 13); dot(g, ox + 13, oy + 17, "#E0B24A", 5, 1); dot(g, ox + 15, oy + 18, "#7A4B28", 1, 3); }
    if (p.item === "staff") { dot(g, ox + 15, oy + 2, "#6B4527", 1, 24); dot(g, ox + 14, oy - 1, "#8FD8E8", 3, 3); dot(g, ox + 14, oy - 1, "#E9FBFF"); }
    if (p.item === "bag") { dot(g, ox + 11, oy + 15, "#2A1C24", 5, 6); dot(g, ox + 12, oy + 15, "#B98A4E", 3, 5); dot(g, ox + 12, oy + 15, "#DDB276", 3, 1); }
  });
}
/** 帳本精靈阿研：有臉、有四色羽毛筆的小書。 */
export const spirit = () => cv(20, 18, (g) => {
  ["#4173BD", "#4AA183", "#B55A36", "#E89A3F"].forEach((c, i) => { dot(g, 5 + i * 3, 0 + (i % 2), c, 2, 5); dot(g, 5 + i * 3, 0 + (i % 2), "#FFF6D8"); });
  dot(g, 1, 4, "#2A1C24", 18, 12); dot(g, 2, 5, "#8A3B2E", 16, 10); dot(g, 3, 4, "#FFF4D6", 6, 10); dot(g, 11, 4, "#FFF4D6", 6, 10); dot(g, 9, 5, "#D9BE8A", 2, 10); dot(g, 5, 8, "#2A1C24", 2, 3); dot(g, 13, 8, "#2A1C24", 2, 3); dot(g, 5, 8, "#fff"); dot(g, 13, 8, "#fff"); dot(g, 8, 11, "#C2553F", 4, 1); dot(g, 3, 11, "#F2A693", 2, 1); dot(g, 15, 11, "#F2A693", 2, 1);
});

// ───────── 3D 物件 ─────────
export const world = () => { const s = new T.Scene(); return s; };
export function sprite(c, h, x, y, z, { em = null, emI = 1, shadow = true, basic = false, flip = false, op = 1 } = {}) {
  const w = (h * c.width) / c.height, M = basic ? new T.MeshBasicMaterial({ map: tex(c), transparent: op < 1, opacity: op, alphaTest: .45, side: 2, fog: true }) : mat(c, { alphaTest: .45, side: 2, ...(em ? { emissive: em, emissiveIntensity: emI, emissiveMap: tex(c) } : {}) });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), M); m.position.set(x, y + h / 2, z); if (flip) m.scale.x = -1; m.castShadow = shadow; m.receiveShadow = !basic; m.geometry.attributes.normal.array.set([...Array(4)].flatMap(() => [0, .55, .83])); return m;
}
export function box(w, h, d, x, y, z, c, o = {}) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), Array.isArray(c) ? c : typeof c === "string" ? new T.MeshLambertMaterial({ color: c, ...o }) : mat(c, o)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m; }
export const wood = (w, h, vert) => cv(Math.max(4, w * PX | 0), Math.max(4, h * PX | 0), (g, W, H) => { g.fillStyle = "#75502F"; g.fillRect(0, 0, W, H); for (let i = 0; i < (vert ? W : H); i += 5) vert ? (dot(g, i, 0, "#4A2F1C", 1, H), dot(g, i + 1, 0, "#93693F", 1, H)) : (dot(g, 0, i, "#4A2F1C", W, 1), dot(g, 0, i + 1, "#93693F", W, 1)); for (let i = 0; i < W * H * .04; i++) dot(g, rnd() * W, rnd() * H, pick(["#5E3E25", "#86603A"]), vert ? 1 : 3, vert ? 3 : 1); });
/** 有山牆的房子，門朝前。 */
export function house({ x, z, w = 4, d = 3.4, h = 2.8, suit = "n", rh = 2.1, night = 1, winds, door, ry = 0, chim = true, emblem = null }) {
  const G = new T.Group(), W = w * PX, H = h * PX; winds ??= [[8, 8], [W - 20, 8], [W - 20, 26]]; door ??= [9];
  const em = (e) => ({ emissive: 0xffffff, emissiveMap: tex(e), emissiveIntensity: night });
  const [f, fe] = wall(w, h, { winds, door, stone: .45 }), [s, se] = wall(d, h, { winds: [[d * PX / 2 - 6, 9]], stone: .45 }), fm = mat(f, em(fe)), sm = mat(s, em(se));
  G.add(box(w, h, d, 0, 0, 0, [sm, sm, fm, fm, fm, fm]));
  const [ga] = wall(w, rh, { winds: [] }), tri = new T.Shape([[-w / 2, 0], [w / 2, 0], [0, rh]].map((p) => new T.Vector2(...p))), tg = new T.ShapeGeometry(tri), uv = tg.attributes.uv, ps = tg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / w + .5, ps.getY(i) / rh);
  const gm = new T.Mesh(tg, mat(ga, { side: 2 })); gm.position.set(0, h, d / 2 - .01); gm.receiveShadow = true; G.add(gm);
  const sl = Math.hypot(w / 2, rh) + .5, a = Math.atan2(rh, w / 2), rt = mat(shingles(d + .9, sl, ROOF[suit]));
  for (const k of [-1, 1]) { const r = new T.Mesh(new T.BoxGeometry(d + .9, sl, .16), [0, 0, 0, 0, rt, rt].map((m) => m || new T.MeshLambertMaterial({ color: ROOF[suit][1] }))); r.castShadow = r.receiveShadow = true; const p = new T.Group(); p.add(r); r.rotation.x = -(Math.PI / 2 - a); p.rotation.y = k * Math.PI / 2; const mx = (w / 2 + .5 * Math.cos(a)) / 2, my = h + rh - (sl / 2) * Math.sin(a) + .08; p.position.set(k * (sl / 2) * Math.cos(a), my, 0); void mx; G.add(p); }
  if (chim) G.add(box(.6, 1.7, .6, w * .27, h + rh * .35, -d * .18, wall(.6, 1.7, { stone: 1.7 })[0]));
  if (emblem) { const sg = cv(26, 22, (g) => { dot(g, 0, 0, "#33222A", 26, 22); dot(g, 1, 1, "#C99B5F", 24, 20); dot(g, 1, 1, "#E5C08A", 24, 2); dot(g, 1, 19, "#8F673B", 24, 2); const k = ROOF[suit][2], q = ROOF[suit][0]; g.fillStyle = q; const sh = (dx, col) => { g.fillStyle = col; if (suit === "s") for (let j = -6; j <= 5; j++) { const r = Math.sqrt(42 - j * j) | 0; g.fillRect(13 - r + dx, 11 + j + dx, r * 2, 1); } if (suit === "f") { for (let j = 0; j < 5; j++) g.fillRect(13 - j * 1.6 - 1 + dx, 4 + j + dx, j * 3.2 + 2, 1); [0, 1, 2].forEach((i) => g.fillRect(7 + i * 5 + dx, 10 + dx, 2, 5)); g.fillRect(5 + dx, 16 + dx, 16, 2); } if (suit === "m") for (let j = 0; j < 13; j++) g.fillRect(13 - j * .6 + dx, 4 + j + dx, j * 1.2 + 1, 1); if (suit === "c") { g.fillRect(4 + dx, 6 + dx, 12, 10); for (let j = 0; j < 5; j++) g.fillRect(16 + dx, 6 + j + dx, j + 1, 10 - j * 2); } }; sh(1, "#8F673B"); sh(0, k); }); const m = box(1.55, 1.3, .12, w * .18, h * .62 + .55, d / 2 + .5, mat(sg).map.image, {}); G.add(m); G.add(box(.1, .1, .9, w * .18, h * .62 + 1.9, d / 2 + .1, "#2D2A33")); }
  G.position.set(x, 0, z); G.rotation.y = ry; return G;
}
export function lantern(x, z, I = 1, h = 2.3) { const G = new T.Group(); G.add(box(.14, h, .14, 0, 0, 0, "#3B2A22")); G.add(box(.6, .1, .1, .2, h - .1, 0, "#3B2A22")); const l = box(.34, .44, .34, .42, h - .62, 0, cv(6, 8, (g) => { dot(g, 0, 0, "#2D2A33", 6, 8); dot(g, 1, 1, "#FFD98A", 4, 6); dot(g, 2, 2, "#FFF7D6", 2, 3); }), { emissive: 0xffc870, emissiveIntensity: 1.6 * I }); l.castShadow = false; G.add(l); if (I) { const p = new T.PointLight(0xffa04a, 14 * I, 9, 1.7); p.position.set(.42, h - .4, .3); G.add(p); } G.position.set(x, 0, z); return G; }

// ───────── 輸出：景深（依深度）＋光暈＋暗角 ─────────
export function shoot(scene, cam, w, h, { focus, near = 6, far = 14, blur = 9, bloom = .55, th = 175, rays = null, motes = null, grade = null, vig = .5, exposure = 1 }) {
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = exposure;
  cam.aspect = w / h; cam.updateProjectionMatrix(); r.render(scene, cam);
  const base = cv(w, h, (g) => g.drawImage(r.domElement, 0, 0));
  // 深度圖：白＝要模糊（分遠、近）
  const bg = scene.background, fog = scene.fog, old = new Map(); scene.background = new T.Color(1, 1, 1); scene.fog = null;
  scene.traverse((o) => { if (!o.isMesh) return; old.set(o, o.material); const m = [].concat(o.material)[0]; o.material = new T.ShaderMaterial({ side: 2, uniforms: { m: { value: m.map }, a: { value: m.alphaTest || 0 }, f: { value: focus }, n: { value: near }, r: { value: far } }, vertexShader: "varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}", fragmentShader: "uniform sampler2D m;uniform float a,f,n,r;varying vec2 u;varying float d;void main(){if(a>0.&&texture2D(m,u).a<a)discard;float k=d>f?(d-f)/r:(f-d)/n;gl_FragColor=vec4(vec3(clamp((k-.18)*1.2,0.,1.)),1.);}" }); });
  r.toneMapping = T.NoToneMapping; r.render(scene, cam); const dep = cv(w, h, (g) => { g.filter = "blur(5px)"; g.drawImage(r.domElement, 0, 0); });
  for (const [o, m] of old) o.material = m; scene.background = bg; scene.fog = fog;
  const D = dep.getContext("2d").getImageData(0, 0, w, h).data;
  const masked = (b, lo, hi) => cv(w, h, (g) => { g.filter = `blur(${b}px)`; g.drawImage(base, -b, -b, w + 2 * b, h + 2 * b); g.filter = "none"; const I = g.getImageData(0, 0, w, h); for (let i = 0; i < D.length; i += 4) I.data[i + 3] = 255 * Math.max(0, Math.min(1, (D[i] / 255 - lo) / (hi - lo))); g.putImageData(I, 0, 0); });
  const out = cv(w, h, (g) => {
    g.drawImage(base, 0, 0); g.drawImage(masked(blur * .4, .04, .4), 0, 0); g.drawImage(masked(blur, .4, 1), 0, 0);
    if (rays) { g.globalCompositeOperation = "screen"; g.filter = "blur(14px)"; for (const [x, y, a, l, ww, al] of rays) { g.save(); g.translate(x * w, y * h); g.rotate(a); const q = g.createLinearGradient(0, 0, 0, l * h); q.addColorStop(0, `rgba(255,226,160,${al})`); q.addColorStop(1, "rgba(255,226,160,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(-ww * w * .3, 0); g.lineTo(ww * w * .3, 0); g.lineTo(ww * w, l * h); g.lineTo(-ww * w, l * h); g.fill(); g.restore(); } g.filter = "none"; g.globalCompositeOperation = "source-over"; }
    const br = cv(w / 2, h / 2, (b, W, H) => { b.drawImage(out0(g), 0, 0, W, H); const I = b.getImageData(0, 0, W, H), p = I.data; for (let i = 0; i < p.length; i += 4) { const l = Math.max(0, (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2] - th) / (255 - th)); p[i] *= l; p[i + 1] *= l; p[i + 2] *= l; } b.putImageData(I, 0, 0); });
    g.globalCompositeOperation = "screen"; for (const [b, a] of [[8, .8], [26, .7], [70, .6]]) { g.filter = `blur(${b}px)`; g.globalAlpha = a * bloom; g.drawImage(br, 0, 0, w, h); } g.filter = "none"; g.globalAlpha = 1;
    if (motes) for (let i = 0; i < motes.n; i++) { const x = rnd() * w, y = h * (motes.y0 + rnd() * (motes.y1 - motes.y0)), s = pick([2, 3, 3, 4, 6]); g.globalAlpha = .25 + rnd() * .6; g.fillStyle = motes.c; g.filter = s > 4 ? "blur(2px)" : "none"; g.fillRect(x, y, s, s); } g.filter = "none"; g.globalAlpha = 1;
    if (grade) for (const [op, c1, c2] of grade) { g.globalCompositeOperation = op; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = "multiply"; const v = g.createRadialGradient(w / 2, h * .48, Math.min(w, h) * .45, w / 2, h * .48, Math.hypot(w, h) * .58); v.addColorStop(0, "#fff"); v.addColorStop(1, `rgba(30,20,50,${vig})`); g.fillStyle = v; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
  });
  r.dispose(); return out;
}
const out0 = (g) => g.canvas;

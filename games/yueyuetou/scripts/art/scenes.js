// 月月投的場景：穗月鎮（首頁、牌桌背景、序章最後一格）、營地、帳篷、車廂。?s=場景&w=寬&h=高
import { T, PX, rnd, reseed, pick, range, cv, tex, dot, treeC, pineC, tuftC, wheatC, person, spirit, sprite, box, wood, house, lantern, wall, shoot } from "./kit.js";
const P = new URLSearchParams(location.search), W = +(P.get("w") || 1080), H = +(P.get("h") || 1920), WIDE = W > H;  // 橫式給電腦版用，鏡頭另外擺
const cam = (fov, p, t) => { const c = new T.PerspectiveCamera(fov, W / H, .1, 200); c.position.set(...p); c.lookAt(...t); return c; };
const sky = (stops, stars = 0) => { const c = cv(270, 480, (g, w, h) => { const n = stops.length - 1, hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const t = Math.min(.9999, y / h + ((x / 2 + y / 2) % 2 ? .006 : -.006) + (rnd() - .5) * .008) * n, i = Math.max(0, t | 0), q = Math.round((t - i) * 5) / 5, a = hx(stops[i]), b = hx(stops[Math.min(n, i + 1)]); dot(g, x, y, `rgb(${a.map((v, k) => v + (b[k] - v) * q)})`, 2, 2); } for (let i = 0; i < stars; i++) dot(g, rnd() * w, rnd() * h * .55, pick(["#fff", "#CFE0FF", "#FFE9B8"]), rnd() < .12 ? 2 : 1, 1); }); const t = tex(c); return t; };
const sun = (s, c, I, p, sz = 22) => { const l = new T.DirectionalLight(c, I); l.position.set(...p); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: 1, far: 90 }); l.shadow.bias = -.0006; l.shadow.normalBias = .03; s.add(l); };
/** 地面：草＋石板路。path(z) 回傳路中心 x。 */
function ground(s, { path, pw = 1.5, grass = ["#3F7A3C", "#4F8F43", "#64A34C", "#35693A", "#7DB457"], size = 60, square = null, cobble = true }) {
  const N = size * PX, m = N / 2;
  const c = cv(N, N, (g) => {
    g.fillStyle = grass[0]; g.fillRect(0, 0, N, N); for (let i = 0; i < N * N * .07; i++) dot(g, rnd() * N, rnd() * N, pick(grass), 1 + (rnd() * 2 | 0), 1 + (rnd() * 2 | 0));
    for (let i = 0; i < 260; i++) { const x = rnd() * N, y = rnd() * N, r = range(6, 26), k = pick([grass[3], grass[2]]); for (let j = 0; j < r * 7; j++) { const a = rnd() * 6.3, q = Math.sqrt(rnd()) * r; dot(g, x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q, k, 2, 1); } }
    const inP = (x, y) => { const X = (x - m) / PX, Z = (y - m) / PX; const d = path ? Math.abs(X - path(Z)) / pw : 9; const q = square ? Math.hypot((X - square[0]) / square[2], (Z - square[1]) / square[3]) : 9; return Math.min(d, q); };
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const d = inP(x, y) + (rnd() - .5) * .16; if (d < 1.12) dot(g, x, y, d > .98 ? pick(["#6B5A35", "#7A6840", "#5C7A3E"]) : pick(["#8C7A5A", "#97845F", "#806E50"])); }
    if (cobble) for (let y = 0, r = 0; y < N; y += 6, r++) for (let x = (r % 2) * 5; x < N; x += 10) { if (inP(x + 5, y + 3) > .93 || rnd() < .06) continue; const k = pick([["#A79C8C", "#C6BCA9"], ["#978E86", "#B5ABA0"], ["#B3A48B", "#D2C4A8"], ["#8B8583", "#A9A29C"]]), l = 7 + (rnd() * 3 | 0); dot(g, x, y + 1, "#5E5348", l + 1, 5); dot(g, x, y, k[0], l, 5); dot(g, x + 1, y, k[1], l - 2, 1); dot(g, x, y + 1, k[1], 1, 2); if (rnd() < .3) dot(g, x + 3, y + 2, "#7E7469", 2, 1); }
  });
  const t = tex(c), p = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshLambertMaterial({ map: t })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; s.add(p);
}
const scatter = (s, n, f) => { for (let i = 0; i < n; i++) f(); void s; };
const mountain = (w, h, cols, rough = 1, snow = null) => cv(w, h, (g) => { let y = h * .5, v = 0; for (let x = 0; x < w; x++) { v += (rnd() - .5) * rough; v *= .93; y = Math.max(h * .08, Math.min(h * .8, y + v)); for (let j = y | 0; j < h; j++) { const q = (j - y) / h; let c = cols[Math.min(cols.length - 1, (q * 3.2 + ((x + j) % 2) * .12 + rnd() * .22 + (v > 0 ? .35 : 0)) | 0)]; if (snow && q < .09 + rnd() * .05) c = v > 0 ? "#C9D3E6" : snow; dot(g, x, j, c); } } });
const cloud = (c1, c2) => cv(90, 34, (g) => { for (let i = 0; i < 12; i++) { const x = 14 + rnd() * 62, y = 16 + rnd() * 8, r = 5 + rnd() * 9; for (let j = -r; j < r; j++) for (let k = -r; k < r; k++) if (Math.hypot(j, k) < r && y + j < 28) dot(g, x + k, y + j, j < -r * .1 + rnd() * 2 ? c1 : c2); } });
const fence = (s, x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) s.add(box(.16, .95, .16, x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, "#7D5634")); for (const y of [.3, .65]) { const b = box(Math.hypot(x1 - x0, z1 - z0), .11, .07, (x0 + x1) / 2, y, (z0 + z1) / 2, "#93693F"); b.rotation.y = a; s.add(b); } };
const crate = (s, x, z, k = .8, y = 0) => { const c = cv(16, 16, (g) => { g.drawImage(wood(1, 1), 0, 0); dot(g, 0, 0, "#4A2F1C", 16, 2); dot(g, 0, 14, "#4A2F1C", 16, 2); dot(g, 0, 0, "#4A2F1C", 2, 16); dot(g, 14, 0, "#4A2F1C", 2, 16); for (let i = 2; i < 14; i++) dot(g, i, i, "#A97C4C", 2, 1); }); const b = box(k, k, k, x, y, z, c); b.rotation.y = range(-.3, .3); s.add(b); };
const barrel = (s, x, z) => { const c = cv(40, 18, (g) => { g.drawImage(wood(2.5, 1.2, true), 0, 0); dot(g, 0, 3, "#3A3A44", 40, 2); dot(g, 0, 13, "#3A3A44", 40, 2); }), m = new T.Mesh(new T.CylinderGeometry(.38, .34, 1, 12), [new T.MeshLambertMaterial({ map: tex(c) }), new T.MeshLambertMaterial({ color: "#8A6038" }), new T.MeshLambertMaterial({ color: "#5B3A24" })]); m.position.set(x, .5, z); m.castShadow = m.receiveShadow = true; s.add(m); };

function town(time) {
  reseed(11); const s = new T.Scene(), eve = time === "eve", mor = time === "morning";
  s.background = sky(eve ? ["#141B3F", "#27346B", "#5B4C86", "#C4697A", "#F6A15F", "#FBD08A"] : ["#2F78C8", "#4F9BDD", "#8CC8EC", "#CDE8F0", "#FBE8BE", "#F8D9A0"], eve ? 90 : 0);
  s.fog = new T.Fog(eve ? 0xb8708a : 0xcfe0e6, 34, 110);
  s.add(new T.HemisphereLight(eve ? 0x7d86d6 : 0xbfdcff, eve ? 0x4a3550 : 0x7c7048, eve ? 1.25 : 1.35)); sun(s, eve ? 0xff9a58 : 0xffe0a6, eve ? 2.5 : 3.5, eve ? [-20, 11, 7] : [-15, 17, 12]);
  const path = (z) => Math.sin(z * .19 + .5) * 1.5 * Math.min(1, Math.abs(z + 2) / 9 + .15); ground(s, { path, pw: 1.35, square: [0, -4, 5.4, 3.4] });
  const mt = (w, h, x, y, z, c) => { const m = sprite(c, h, x, y, z, { shadow: false, basic: true }); void w; s.add(m); };
  mt(0, 21, 2, -6, -62, mountain(420, 130, eve ? ["#7A6AA6", "#655895", "#544A85"] : ["#8FB1D6", "#7C9FC8", "#6C8FBA"], 3.2, eve ? "#F2B7A6" : "#FFFFFF")); mt(0, 12, -8, -4, -48, mountain(420, 80, eve ? ["#544A80", "#463E70", "#3A3462"] : ["#6F9C86", "#5E8B78", "#4F7A6B"], 1.6)); mt(0, 8, 10, -3, -38, mountain(420, 60, eve ? ["#3E4568", "#343B5C", "#2B3150"] : ["#5C9356", "#4C8150", "#3F7048"], 1.1));
  for (const [x, y, z, k] of [[-12, 11, -61, 5], [9, 13.5, -61, 6.5], [20, 10, -61, 4]]) s.add(sprite(cloud(eve ? "#F7B79A" : "#FFFFFF", eve ? "#A8688E" : "#DCE6EE"), k, x, y, z, { shadow: false, basic: true }));
  const n = eve ? 1.5 : .55, hs = [{ x: -5.6, z: -5.2, suit: "s", ry: .32, w: 4.4 }, { x: 5.7, z: -5.6, suit: "f", ry: -.3, w: 4.6, h: 3.1, rh: 2.4 }, { x: -3.5, z: -11.5, suit: "m", ry: .12, w: 4.2, h: 3.2 }, { x: 3.4, z: -12, suit: "c", ry: -.12, w: 4.6, h: 3 }];
  for (const h of hs) s.add(house({ ...h, night: n, emblem: true }));
  for (const [x, z, w, h] of [[-10.8, -11, 4, 2.6], [10.6, -11.5, 4, 2.8], [-8.2, -17, 4.4, 3.4], [8.2, -17.5, 4, 3.6], [0, -18.5, 4.4, 4]]) s.add(house({ x, z, w, h, night: n }));
  { const [f, e] = wall(2.4, 8, { stone: 8, winds: [[13, 20, 12, 16], [13, 60, 12, 12]] }); s.add(box(2.4, 8, 2.4, 0, 0, -22, f, { emissive: 0xffffff, emissiveMap: tex(e), emissiveIntensity: n })); const r = new T.Mesh(new T.ConeGeometry(2.1, 3.2, 4), new T.MeshLambertMaterial({ color: "#8E5138", flatShading: true })); r.position.set(0, 9.6, -22); r.rotation.y = Math.PI / 4; r.castShadow = true; s.add(r); }
  // 廣場：水井
  { const st = wall(3, .9, { stone: .9 })[0], w = new T.Mesh(new T.CylinderGeometry(.95, 1, .8, 14), [new T.MeshLambertMaterial({ map: tex(st) }), new T.MeshLambertMaterial({ color: "#3C5F7D" }), new T.MeshLambertMaterial({ color: "#555" })]); w.position.set(.2, .4, -4.4); w.castShadow = w.receiveShadow = true; s.add(w); for (const k of [-.85, .85]) s.add(box(.14, 2, .14, .2 + k, 0, -4.4, "#6B4527")); const r = house({ x: .2, z: -4.4, w: 1.9, d: .9, h: .02, rh: .7, suit: "n", chim: false, winds: [], door: null }); r.position.y = 2; r.children.splice(0, 1); s.add(r); }
  for (const [x, z] of [[-2.5, -1.4], [3, -2], [2.5, 6.6], [3.4, -8], [-3.2, -7.6]]) s.add(lantern(x, z, eve ? 1.25 : .16));
  // 樹、草、花、麥田
  const tr = [...Array(4)].map(() => treeC(60, 74, eve ? ["#17253A", "#22384A", "#345048", "#5C6E4C", "#B08A55"] : undefined)), pn = [...Array(3)].map(() => pineC(44, 88, eve ? ["#131D34", "#1C2C44", "#2A4250", "#46605A", "#8A8060"] : undefined));
  for (const [x, z, k = 5.4] of [[-9.4, -2.2, 6], [9.8, -2, 5.6], [-8.6, 2.6, 5.4], [8.9, 3.4, 6], [-12.5, -6], [13, -6], [-6.8, -15], [6.2, -15.6], [-13, 0, 6.4], [13.4, 1, 6]]) { s.add(sprite(pick(tr), k, x, -.05, z, { flip: rnd() < .5 })); }
  for (let i = 0; i < 34; i++) { const x = range(-26, 26), z = range(-34, -20); s.add(sprite(pick(pn), range(5, 7.5), x, 0, z)); }
  const tf = [tuftC(), tuftC(), tuftC(undefined, "#F4D35E"), tuftC(undefined, "#E8788A"), tuftC(undefined, "#F5EFE0"), tuftC(undefined, "#9DB4F0")];
  scatter(s, 620, () => { const x = range(-14, 14), z = range(-14, 15), d = Math.abs(x - path(z)); if (d < 1.5 || (Math.hypot(x / 5.6, (z + 4) / 3.6) < 1) || hs.some((h) => Math.abs(x - h.x) < 2.6 && Math.abs(z - h.z) < 2.2)) return; s.add(sprite(rnd() < .62 ? pick(tf.slice(0, 2)) : pick(tf), range(.45, .75), x, -.03, z, { shadow: false })); });
  const wh = [wheatC(), wheatC(), wheatC()]; for (let z = 3; z < 9; z += .55) for (let x = 4.6; x < 12; x += .7) s.add(sprite(pick(wh), 1.25, x + range(-.15, .15) + (z - 3) * .05, -.05, z, { shadow: rnd() < .4 }));
  fence(s, 4.1, 2.7, 4.5, 9.2); fence(s, 4.1, 2.7, 11, 2.3); fence(s, -4.4, 1.5, -9, 1.9);
  // 告示板
  { const b = cv(56, 34, (g) => { g.drawImage(wood(3.5, 2.2), 0, 0); dot(g, 0, 0, "#4A2F1C", 56, 2); dot(g, 0, 32, "#4A2F1C", 56, 2); for (const [x, y, w, h] of [[5, 5, 12, 15], [20, 4, 10, 12], [33, 6, 15, 11], [21, 19, 13, 10], [38, 20, 11, 10], [6, 22, 11, 8]]) { dot(g, x + 1, y + 1, "#4A2F1C", w, h); dot(g, x, y, "#F1E2BC", w, h); dot(g, x, y, "#FFF6DC", w, 1); for (let j = 4; j < h - 2; j += 2) dot(g, x + 2, y + j, "#B59C70", w - 4 - rnd() * 4, 1); dot(g, x + w / 2, y + 1, "#B3261E", 1, 1); } }); const G = new T.Group(); G.add(box(3, 1.85, .14, 0, .95, 0, b)); for (const k of [-1.35, 1.35]) G.add(box(.2, 2.9, .2, k, 0, -.05, "#5B3A24")); const r = house({ x: 0, z: 0, w: 1, d: 3, h: .01, rh: .5, chim: false, winds: [], door: null }); r.children.splice(0, 2); r.rotation.y = Math.PI / 2; r.position.y = 2.75; G.add(r); G.position.set(-3.9, 0, 1.9); G.rotation.y = .28; s.add(G); }
  crate(s, 3.1, -3.6); crate(s, 3.8, -3.2, .7); crate(s, 3.35, -3.5, .6, .8); barrel(s, -3.4, -3); barrel(s, -3.9, -2.4); barrel(s, 6.5, -2.6);
  // 人
  const pp = (o, x, z, k = {}) => s.add(sprite(person(o), 2.05, x, -.02, z, k));
  pp({ h: "#6B4630", c: "#2F6E78", p: "#4B4152", cape: "#C9A35A", back: true, hat: "beret", item: "bag" }, -.7, 5.4); s.add(sprite(spirit(), .95, .75, 1.5, 5.5, { em: 0xffd890, emI: .22 })); { const l = new T.PointLight(0xffd890, eve ? 9 : 4, 5, 1.8); l.position.set(.8, 2, 6); s.add(l); }
  pp({ h: "#C9C2B8", c: "#A9512F", p: "#4A3B30", hat: "cap" }, -2.3, -7.4); pp({ h: "#3B2A3A", c: "#2C559E" }, -3.2, -1.7); pp({ h: "#8C4A2A", c: "#CF7B25", w: "#FFF4D6" }, 2.2, -2.8, { flip: true }); pp({ h: "#2A2A3A", c: "#2F8168" }, 4, -1.6, { flip: true });
  return s;
}

/** 營地：營火、四位隊員與主角。quiet：第 5 格，火小、主角站到外圈。lead：序章第 4 格，隊長站起來說話。 */
function camp(mode) {
  reseed(23); const s = new T.Scene(), q = mode === "quiet";
  s.background = sky(["#0B1030", "#141C48", "#25306A", "#3E4A86", "#5A5F98"], 260); s.fog = new T.Fog(0x1c2550, 26, 70);
  s.add(new T.HemisphereLight(0x6478d8, 0x1d2440, q ? 1.0 : .85)); sun(s, 0x8fa8ff, q ? 1.0 : .75, [12, 18, 6]);
  ground(s, { grass: ["#2F6040", "#3B7348", "#4B8850", "#28533B", "#5F9A58"], square: [0, .2, 4.4, 3.2], cobble: false });
  s.add(sprite(mountain(420, 120, ["#2A3568", "#222C5A", "#1B244C"], 2.8, "#8FA0D8"), 17, 0, -4, -50, { shadow: false, basic: true }));
  const pn = [...Array(4)].map(() => pineC(44, 88)), tr = [treeC(), treeC()];
  for (let i = 0; i < 90; i++) { const a = range(-3.5, .4), r = range(9.5, 24), x = Math.cos(a) * r, z = Math.sin(a) * r * .9; if (z > 6) continue; s.add(sprite(pick(pn), range(5.5, 8.6), x, -.05, z, { flip: rnd() < .5 })); }
  for (const [x, z] of [[-9, 4], [9.4, 3.4], [-8.6, -1.5]]) s.add(sprite(pick(tr), 6, x, -.05, z));
  const tf = [tuftC(["#24543A", "#357044", "#569150"]), tuftC(["#24543A", "#357044", "#569150"]), tuftC(["#24543A", "#357044", "#569150"], "#9DB4F0")];
  for (let i = 0; i < 420; i++) { const x = range(-12, 12), z = range(-9, 14); if (Math.hypot(x / 4.4, z / 3.2) < 1) continue; s.add(sprite(pick(tf), range(.45, .8), x, -.03, z, { shadow: false })); }
  // 帳篷
  { const cl = cv(64, 56, (g) => { g.fillStyle = "#C9B58C"; g.fillRect(0, 0, 64, 56); for (let i = 0; i < 500; i++) dot(g, rnd() * 64, rnd() * 56, pick(["#B8A277", "#D8C69E", "#C2AC80"]), 3, 1); for (let x = 0; x < 64; x += 16) dot(g, x, 0, "#937C54", 1, 56); }), G = new T.Group(), L = 4.2, a = Math.atan2(2.7, 1.9), sl = Math.hypot(2.7, 1.9); for (const k of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(.06, sl, L), new T.MeshLambertMaterial({ map: tex(cl), side: 2 })); m.position.set(k * .95, 1.35, 0); m.rotation.z = k * (Math.PI / 2 - a); m.castShadow = m.receiveShadow = true; G.add(m); } const bk = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-1.9, 0], [1.9, 0], [0, 2.7]].map((p) => new T.Vector2(...p)))), new T.MeshLambertMaterial({ color: "#8A744E", side: 2 })); bk.position.z = -.6; G.add(bk); G.add(box(.12, 3, .12, 0, 0, 2.1, "#5B3A24")); G.position.set(-5.2, 0, -3.6); G.rotation.y = .55; s.add(G); }
  // 營火
  const I = q ? .55 : 1, fl = cv(26, 32, (g) => { const k = ["#C93A1C", "#EE6A22", "#FBA53A", "#FFE08A", "#FFF8D8"]; k.forEach((c, i) => { for (let y = 0; y < 30 - i * 5; y++) { const t = y / (30 - i * 5), w = (10.5 - i * 2) * Math.sin(Math.min(1, (1 - t) * 1.25) * Math.PI * .62) * (.65 + .35 * rnd()); dot(g, 13 - w + Math.sin(y * .45 + i) * 2 * t, 31 - y, c, w * 2, 1); } }); });
  s.add(sprite(fl, 2.5 * (q ? .55 : 1), 0, .15, .1, { basic: true, shadow: false })); for (let i = 0; i < 5; i++) { const b = box(.24, .24, 1.7, 0, .06, 0, wood(1.7, .3)); b.rotation.y = i * .63; s.add(b); } for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28, b = box(.42, .3, .36, Math.cos(a) * 1.15, 0, Math.sin(a) * 1.02, "#77737C"); b.rotation.y = a; s.add(b); }
  const f = new T.PointLight(0xff8a35, 74 * I, 22, 1.7); f.position.set(0, 1.7, .5); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -.004; f.shadow.radius = 4; s.add(f); const f2 = new T.PointLight(0xffb060, 12 * I, 12, 1.6); f2.position.set(0, 1.2, 3); s.add(f2);
  const log = (x, z, r) => { const m = new T.Mesh(new T.CylinderGeometry(.34, .34, 2.1, 10), [new T.MeshLambertMaterial({ map: tex(wood(2.1, 2.1, true)) }), new T.MeshLambertMaterial({ color: "#B98A58" }), new T.MeshLambertMaterial({ color: "#B98A58" })]); m.rotation.z = Math.PI / 2; m.rotation.y = r; m.position.set(x, .34, z); m.castShadow = m.receiveShadow = true; s.add(m); }; log(-3, -.3, 1.2); log(3, -.3, -1.2); log(0, -2.4, 0);
  const pp = (o, x, z, y = 0, k = {}) => s.add(sprite(person(o), 2.05, x, y - .02, z, k)), hero = { h: "#6B4630", c: "#2F6E78", p: "#4B4152", hat: "beret", item: "book" };
  pp({ h: "#D9A441", c: "#B3261E", w: "#E8EDF5", cape: "#8E1D17", hat: "helm", item: "sword" }, mode === "lead" ? -1.75 : -.7, mode === "lead" ? 1.7 : -2.2, mode === "lead" ? 0 : .3); pp({ h: "#C9C2D8", c: "#6B4E9B", hat: "wiz", item: "staff" }, 1.1, -2.2, .3); pp({ h: "#C98A5A", c: "#E9E4D6", hat: "hood" }, 3, -.1, .3, { flip: true }); pp({ h: "#3A2A22", c: "#4F6A3C", hat: "cap", item: "bag" }, -3, -.1, .3);
  if (q) { pp({ ...hero, item: null }, 1.7, 3.4); s.add(sprite(spirit(), .8, 2.75, 1.2, 3.5, { em: 0xffd890, emI: .4 })); const l = new T.PointLight(0xffd890, 5, 4, 1.8); l.position.set(2.7, 1.7, 4.1); s.add(l); } else { pp(hero, 1.5, 2.3); s.add(sprite(spirit(), .8, 2.7, 1.5, 2.9, { em: 0xffd890, emI: .25 })); }
  crate(s, -3.6, 2.4, .7); { const c = cv(18, 18, (g) => { dot(g, 3, 3, "#2A1C24", 13, 14); dot(g, 4, 4, "#8A5A34", 11, 12); dot(g, 4, 4, "#B07A4A", 11, 3); dot(g, 6, 9, "#5B3A24", 7, 5); }); s.add(sprite(c, 1, -4.6, 0, 2.2)); s.add(sprite(c, .9, 4.6, 0, 1.4)); }
  return s;
}
/** 帳篷裡，清晨：毯子上的帳本冒出阿研。 */
function tent() {
  reseed(31); const s = new T.Scene(); s.background = sky(["#F8D9A0", "#FBE8BE", "#CDE8F0"]); s.add(new T.HemisphereLight(0xffe2b8, 0x5a4030, 1.15));
  const cl = cv(192, 128, (g) => { g.fillStyle = "#CDB58A"; g.fillRect(0, 0, 192, 128); for (let i = 0; i < 3600; i++) dot(g, rnd() * 192, rnd() * 128, pick(["#BDA376", "#DAC69C", "#C6AE82", "#D2BC90"]), 4, 1); for (let x = 0; x < 192; x += 32) { dot(g, x, 0, "#96794C", 2, 128); dot(g, x + 3, 0, "#E3D2AA", 1, 128); for (let y = 0; y < 128; y += 5) dot(g, x + 4, y, "#8A6C42", 1, 2); } });
  const L = 13, hw = 5, ht = 7.4, a = Math.atan2(ht, hw), sl = Math.hypot(ht, hw); for (const k of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(L, sl), new T.MeshLambertMaterial({ map: tex(cl), side: 2, emissive: 0xffb866, emissiveIntensity: k > 0 ? .1 : .2 })); m.receiveShadow = true; const G = new T.Group(); m.rotation.x = Math.PI / 2 - a; G.add(m); G.rotation.y = -k * Math.PI / 2; G.position.set(k * hw / 2, ht / 2, 0); s.add(G); }
  const fl = cv(160, 208, (g) => { g.fillStyle = "#6F5A40"; g.fillRect(0, 0, 160, 208); for (let i = 0; i < 6000; i++) dot(g, rnd() * 160, rnd() * 208, pick(["#7E6749", "#64503A", "#8A7150"]), 3, 1); }), p = new T.Mesh(new T.PlaneGeometry(10, 13), new T.MeshLambertMaterial({ map: tex(fl) })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; s.add(p);
  const sh = new T.Shape([[-hw, 0], [hw, 0], [0, ht]].map((q) => new T.Vector2(...q))), ho = new T.Path([[-1.5, 0], [1.7, 0], [.2, 5.2]].map((q) => new T.Vector2(...q))); sh.holes.push(ho); const bg = new T.ShapeGeometry(sh), uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12 + .5, uv.getY(i) / 8); const bk = new T.Mesh(bg, new T.MeshLambertMaterial({ map: tex(cl), side: 2 })); bk.position.z = -5.4; bk.castShadow = true; s.add(bk);
  s.add(sprite(mountain(300, 90, ["#8FB88A", "#77A578", "#5F9168"], 1.4), 6, 0, -2.4, -16, { shadow: false, basic: true })); for (const x of [-2.4, 1.9, 3.2]) s.add(sprite(pineC(), 6, x, -.8, -12, { shadow: false, basic: true }));
  sun(s, 0xffd08a, 4.4, [2.2, 9, -17], 14); const rug = cv(112, 64, (g) => { g.fillStyle = "#8E3A2E"; g.fillRect(0, 0, 112, 64); for (let y = 0; y < 64; y += 2) for (let x = (y / 2) % 2; x < 112; x += 2) dot(g, x, y, "#7E3026"); for (const y of [5, 54]) { dot(g, 0, y, "#E0B24A", 112, 2); dot(g, 0, y + 3, "#2F6E78", 112, 2); } for (let x = 6; x < 112; x += 14) for (let j = 0; j < 9; j++) dot(g, x + Math.abs(4 - j) * .8, 28 + j, "#F1E2BC", 9 - Math.abs(4 - j) * 1.6, 1); }); s.add(box(7, .12, 4, 0, 0, .9, rug));
  const bed = cv(48, 40, (g) => { g.fillStyle = "#5C7A96"; g.fillRect(0, 0, 48, 40); for (let x = 0; x < 48; x += 8) dot(g, x, 0, "#4B6782", 4, 40); for (let y = 6; y < 40; y += 9) dot(g, 0, y, "#7C9AB4", 48, 2); }); s.add(box(2.4, .4, 3.4, -2.6, .1, -1.6, bed)); s.add(box(2, .4, .9, -2.6, .45, -2.7, "#E9DEC6")); crate(s, 3, -1.9, 1.1); s.add(lantern(2.7, -1.9, .5, 2.6));
  const book = cv(44, 30, (g) => { dot(g, 0, 0, "#5B2A20", 44, 30); dot(g, 2, 2, "#FFF4D6", 19, 26); dot(g, 23, 2, "#FFF4D6", 19, 26); dot(g, 21, 1, "#CDAF7A", 2, 28); for (let y = 6; y < 26; y += 4) { dot(g, 4, y, "#B59C70", 14, 1); dot(g, 25, y, "#B59C70", 14, 1); } }); s.add(box(1.7, .16, 1.15, .95, .12, 1.7, book));
  s.add(sprite(person({ h: "#6B4630", c: "#5A6378", w: "#fff", p: "#3A3F52" }), 2.7, -1.35, .1, .7)); s.add(sprite(spirit(), 1.25, .95, 1, 1.4, { em: 0xffd890, emI: .3 })); const l = new T.PointLight(0xffd890, 16, 6, 1.7); l.position.set(.95, 1.5, 2.4); s.add(l); return s;
}
/** 晚上的車廂：通用樣式，不畫路線、站名、標誌。 */
function train() {
  reseed(41); const s = new T.Scene(); s.background = new T.Color("#0A0F24"); s.add(new T.HemisphereLight(0x9fb4e8, 0x2a3050, .75));
  const win = cv(80, 44, (g) => { const q = g.createLinearGradient(0, 0, 0, 44); q.addColorStop(0, "#0C1230"); q.addColorStop(1, "#2B2F60"); g.fillStyle = q; g.fillRect(0, 0, 80, 44); for (let i = 0; i < 9; i++) { const x = i * 9 + rnd() * 3, h = 10 + rnd() * 22; dot(g, x, 44 - h, "#161B3E", 8, h); for (let k = 0; k < h * .9; k++) if (rnd() < .62) dot(g, x + 1 + (rnd() * 3 | 0) * 2, 44 - h + 2 + (rnd() * h / 3 | 0) * 3, pick(["#FFD27A", "#FFEAB0", "#F59A5A", "#9FD0FF"]), 1, 1); } });
  const wl = cv(256, 96, (g) => { g.fillStyle = "#D8DCE0"; g.fillRect(0, 0, 256, 96); for (let i = 0; i < 900; i++) dot(g, rnd() * 256, rnd() * 96, pick(["#CED3D9", "#E2E5E8"]), 3, 1); for (let x = 0; x < 256; x += 64) { dot(g, x, 0, "#9BA3AF", 2, 96); dot(g, x + 2, 0, "#F1F3F5", 1, 96); } dot(g, 0, 13, "#A8B0BC", 256, 2); });
  const W0 = 16; { const m = box(W0, 6, .2, 0, 0, -2.6, wl); s.add(m); } for (const x of [-4, 0, 4]) { s.add(box(3.4, 2.05, .1, x, 2.35, -2.48, "#7F8894")); s.add(box(3.1, 1.75, .12, x, 2.5, -2.46, win, { emissive: 0xffffff, emissiveMap: tex(win), emissiveIntensity: .9 })); s.add(box(2.4, .7, .06, x, 4.75, -2.46, "#EEF0F2")); }
  const fl = cv(256, 128, (g) => { g.fillStyle = "#6C7686"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 5000; i++) dot(g, rnd() * 256, rnd() * 128, pick(["#747F90", "#636D7C", "#7E899A"]), 1, 1); dot(g, 0, 70, "#D8B24A", 256, 2); }), p = new T.Mesh(new T.PlaneGeometry(W0, 12), new T.MeshLambertMaterial({ map: tex(fl) })); p.rotation.x = -Math.PI / 2; p.position.z = 3; p.receiveShadow = true; s.add(p); s.add(box(W0, .2, 6, 0, 5.9, 0, "#BFC6CF"));
  const st = cv(256, 16, (g) => { g.fillStyle = "#3E6F96"; g.fillRect(0, 0, 256, 16); for (let x = 0; x < 256; x += 16) { dot(g, x, 0, "#2C5474", 1, 16); dot(g, x + 1, 0, "#5C8FB6", 1, 16); } dot(g, 0, 0, "#6FA3C8", 256, 2); }); s.add(box(W0, .5, 1.5, 0, .75, -1.7, st)); s.add(box(W0, 1.2, .3, 0, 1.2, -2.35, st)); s.add(box(W0, .75, 1.2, 0, 0, -1.8, "#8D96A3"));
  for (const x of [-5.6, -2, 2, 5.6]) { s.add(box(.12, 6, .12, x, 0, -.7, "#D7DCE2")); } s.add(box(W0, .1, .1, 0, 5.1, .1, "#D7DCE2")); for (let x = -7; x < 8; x += 1.15) { s.add(box(.06, .5, .06, x, 4.6, .1, "#B9BFC8")); const r = new T.Mesh(new T.TorusGeometry(.22, .05, 6, 12), new T.MeshLambertMaterial({ color: "#F1F3F5" })); r.position.set(x, 4.4, .1); r.castShadow = true; s.add(r); }
  for (const x of [-4, 0, 4]) { const b = box(2.6, .08, .5, x, 5.84, .4, "#fff", { emissive: 0xffffff, emissiveIntensity: 1.4 }); b.castShadow = false; s.add(b); const l = new T.PointLight(0xdfe8ff, 8, 11, 1.5); l.position.set(x, 5.3, .8); s.add(l); } sun(s, 0xffe9cc, .7, [2, 14, 9], 12);
  s.add(sprite(person({ h: "#4A342A", c: "#5A6378", w: "#fff", p: "#2E3446", item: "bag" }), 2.7, -.35, .32, -.7)); s.add(box(.26, .4, .06, -.52, .98, -.6, "#BFE4FF", { emissive: 0x9fd8ff, emissiveIntensity: 1.6 })); { const l = new T.PointLight(0x9fd8ff, .9, 3, 1.8); l.position.set(-.35, 2, .1); s.add(l); } s.add(sprite(person({ h: "#8A8A92", c: "#6A5648", p: "#3A3A44" }), 2.7, 2.75, .32, -.7)); s.add(sprite(person({ h: "#2A2630", c: "#8E4A5C", w: "#F2E6CC", p: "#4A4358" }), 2.7, -3.1, .32, -.7)); return s;
}
/** 牌桌下方街景的四個公會小人：每列一個公會（魔晶、金庫、礦山、食堂），每格 30×36：站、做事 A、做事 B、走路 A、走路 B。 */
function crew() {
  const who = [{ h: "#3B3350", c: "#2F66BF", hat: "cap" }, { h: "#D9B45A", c: "#3C9A72", w: "#FFFFFF" }, { h: "#2E2320", c: "#A5502C", w: "#D9B48C" }, { h: "#6B3E26", c: "#E8913A", hat: "hood" }];
  const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, O = "#2A1C24";
  const tool = [
    (g, up) => { px(g, 24, up ? 4 : 9, O, 3, 22); px(g, 25, up ? 5 : 10, "#8A6238", 1, 20); px(g, 23, up ? 1 : 6, O, 5, 5); px(g, 24, up ? 2 : 7, "#BFF3FF", 3, 3); },
    (g, up) => { const y = up ? 12 : 18; px(g, 21, y, O, 8, 7); px(g, 22, y + 1, "#F2E6CC", 6, 5); px(g, 23, y + 2, "#3C9A72", 4, 1); px(g, 23, y + 4, "#3C9A72", 3, 1); if (up) { px(g, 23, 5, O, 5, 5); px(g, 24, 6, "#F4C95A", 3, 3); } },
    (g, up) => { if (up) { px(g, 24, 8, O, 3, 13); px(g, 25, 9, "#8A6238", 1, 12); px(g, 21, 4, O, 9, 6); px(g, 22, 5, "#AEB7C6", 7, 4); } else { px(g, 20, 20, O, 7, 3); px(g, 20, 21, "#8A6238", 6, 1); px(g, 25, 17, O, 5, 9); px(g, 26, 18, "#AEB7C6", 3, 7); } },
    (g, up) => { const y = up ? 9 : 15; px(g, 24, y, O, 3, 14); px(g, 25, y + 1, "#C9A878", 1, 12); px(g, 23, y + 12, O, 6, 5); px(g, 24, y + 13, "#E7D3A8", 4, 3); },
  ];
  return cv(150, 144, (g) => who.forEach((p, r) => {
    const b = person(p);
    for (let k = 0; k < 5; k++) {
      const c = cv(30, 36, (q) => {
        q.drawImage(b, 2, k === 2 || k > 2 && k % 2 ? 3 : 2);
        if (r === 2) { px(q, 7, 7, O, 12, 5); px(q, 8, 7, "#F0C04A", 10, 3); px(q, 7, 10, "#C8932C", 12, 1); }
        if (k === 1 || k === 2) { q.save(); q.translate(-4, 0); tool[r](q, k === 1); q.restore(); px(q, 18, k === 1 ? 20 : 23, O, 4, 4); px(q, 19, k === 1 ? 21 : 24, "#F3C9A2", 2, 2); }
        if (k > 2) q.clearRect(k === 3 ? 7 : 14, 33, 6, 3);
      });
      g.drawImage(c, k * 30, r * 36);
    }
  }));
}
const TG = { morning: [["soft-light", "rgba(255,220,150,.32)", "rgba(40,60,110,.22)"]], eve: [["soft-light", "rgba(255,150,120,.3)", "rgba(50,40,120,.35)"]] };
const NIGHT = [["soft-light", "rgba(60,80,190,.35)", "rgba(255,130,60,.14)"]], campCam = () => (WIDE ? cam(27, [0, 8.2, 17.4], [0, .1, 0]) : cam(35, [0, 8.6, 17.2], [0, .9, -1]));
const campO = { focus: 17.6, near: 10, far: 26, blur: 10, bloom: .8, th: 160, exposure: 1.1, motes: { n: 46, y0: .2, y1: .62, c: "#FFB45A" }, grade: NIGHT, vig: .6 };
const townCam = () => (WIDE ? cam(25, [-1.5, 11.6, 26], [-3.4, 1.6, -2]) : cam(37, [0, 12.4, 26], [0, 2.1, -1.5]));  // 橫式把鎮放在右半，左邊留給選單
const S = {
  camp: () => shoot(camp(""), campCam(), W, H, campO), lead: () => shoot(camp("lead"), campCam(), W, H, campO), quiet: () => shoot(camp("quiet"), campCam(), W, H, { ...campO, bloom: .6, motes: { ...campO.motes, n: 14 } }),
  tent: () => shoot(tent(), WIDE ? cam(46, [0, 4, 8.6], [0, 1.1, 0]) : cam(44, [0, 5.4, 12.4], [0, 1.5, 0]), W, H, { focus: WIDE ? 8.6 : 12.2, near: 8, far: 16, blur: 9, bloom: .6, th: 190, exposure: .95, rays: [[.52, .2, .12, .7, .12, .3], [.6, .2, -.16, .6, .08, .22]], motes: { n: 70, y0: .2, y1: .8, c: "#FFF1C0" }, grade: TG.morning, vig: .6 }),
  train: () => shoot(train(), WIDE ? cam(33, [0, 4.4, 11.4], [0, 1.5, 0]) : cam(41, [0, 4.6, 11.4], [0, 1.6, 0]), W, H, { focus: 12.2, near: 8, far: 14, blur: 8, bloom: .5, th: 200, exposure: .9, grade: [["soft-light", "rgba(70,100,190,.35)", "rgba(30,30,90,.4)"]], vig: .68 }),
  yan: () => spirit(),
  crew,
  town: () => shoot(town("morning"), townCam(), W, H, { focus: 25.5, near: 14, far: 30, blur: 10, bloom: .5, th: 196, exposure: .96, rays: [[-.05, .02, -.5, .9, .1, .3], [.16, -.02, -.44, .8, .06, .22], [.42, -.04, -.4, .7, .05, .16]], motes: { n: 60, y0: .3, y1: .95, c: "#FFF1C0" }, grade: TG.morning, vig: .55 }),
  eve: () => shoot(town("eve"), townCam(), W, H, { focus: 25.5, near: 14, far: 30, blur: 10, bloom: .8, th: 165, exposure: 1.02, motes: { n: 50, y0: .35, y1: .9, c: "#FFD98A" }, grade: TG.eve, vig: .62 }),
};
export { S, W, H, T, cam, sky, sun, ground, fence, crate, barrel, mountain, TG };

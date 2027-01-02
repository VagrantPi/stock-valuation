// 桌遊「自由之路」沿路的場景：12 種地方的景物、四種時段的天色、天氣。全部用程式拼出圓滑的軟糖玩具模型（原創，沒有素材授權問題）。
// 只有 3D 版會載入（game.js 的 make3d）。場景 id 對應 game/cards.json 的 stages[].scenes；哪一局用哪幾種存在地圖的 sc、seed。
// 加新場景：cards.json 加一筆（含地標事件），這裡的 SCENES 加同名的一筆。

/** 天色：清晨、正午、傍晚、夜晚。每局從其中一種開始，每進入一個人生階段換下一種。sky 是地平線（也是霧）、top 是頭頂的顏色、glow 是格子白面自己發的光（越暗的天色越亮，字才看得清楚）、at 是太陽（或月亮）相對畫面中心的方向。 */
export const SKY = [
  { name: "清晨", sky: 0xffdcc9, top: 0x7fd0f5, cloud: 0xffffff, hemi: 0xfff0e6, hi: 1.25, sun: 0xffe3b8, si: 2.5, glow: 0.26, at: [-6, 8, 2.5] },
  { name: "正午", sky: 0xbfeaff, top: 0x45b4f5, cloud: 0xffffff, hemi: 0xf2faff, hi: 1.3, sun: 0xfff6df, si: 2.6, glow: 0.24, at: [4, 9, 3.5] },
  { name: "傍晚", sky: 0xffb48a, top: 0xd37be0, cloud: 0xffe0d2, hemi: 0xffe0ea, hi: 1.25, sun: 0xffc48a, si: 2.5, glow: 0.3, at: [-8, 5.5, 2.5] },
  { name: "夜晚", sky: 0x7c78e8, top: 0x2f2a86, cloud: 0xa9a4ff, hemi: 0xb9b4ff, hi: 1.25, sun: 0xd9ceff, si: 1.5, glow: 0.52, at: [6, 7, 3] },
];
/** 結局的天色與天氣：自由是金色夕陽、安心退休是晴朗清晨、打工是夜晚、破產是下雨的陰天。 */
export const END_SKY = {
  win: { sky: 0xffcf6e, top: 0xff8e6b, cloud: 0xfff0d0, hemi: 0xfff0d8, hi: 1.3, sun: 0xffd283, si: 2.8, glow: 0.26, at: [-7, 6, 3] },
  comfy: { sky: 0xd5f3f2, top: 0x6cc8f2, cloud: 0xffffff, hemi: 0xf2faff, hi: 1.3, sun: 0xfff1d2, si: 2.6, glow: 0.24, at: [-5, 8, 3] },
  thrifty: { sky: 0xffc7a6, top: 0xe79ac2, cloud: 0xffeadf, hemi: 0xffe9de, hi: 1.2, sun: 0xffcfa0, si: 2.4, glow: 0.28, at: [6, 5.5, 3] },
  work: { sky: 0x7c78e8, top: 0x2f2a86, cloud: 0xa9a4ff, hemi: 0xb9b4ff, hi: 1.25, sun: 0xd9ceff, si: 1.5, glow: 0.52, at: [6, 7, 3] },
  bust: { sky: 0x8f9bb0, top: 0x5c6880, cloud: 0xaab4c6, hemi: 0xc9d2e2, hi: 1.2, sun: 0xd5dcea, si: 1.1, glow: 0.3, at: [2, 9, 2], weather: "rain" },
};

/** 每種場景：ground 地面顏色；water 這一側是水面（顏色）；tall 路外面的景物、low 路中間空地的矮景物（不能擋住格子）、float 水上的；數字是權重。weather 可能的天氣（空字串是晴天）。 */
const SCENES = {
  orchard: { ground: 0x79a858, tall: { fruit: 6, barn: 1, round: 2 }, low: { hay: 3, fruitS: 3, crate: 2 }, weather: ["", "petal"] },
  seaside: { ground: 0xd9c083, water: 0x4da3bd, tall: { palm: 5, hut: 2 }, low: { umbrella: 4, shrub: 1, boardS: 3 }, float: { buoy: 1, sail: 2 }, weather: ["", "", "rain"] },
  campus: { ground: 0x8bb066, tall: { hall: 2, round: 4, clock: 1 }, low: { bench: 2, lamp: 2, shrub: 3 }, weather: ["", "petal", "rain"] },
  suburb: { ground: 0x9dba72, tall: { house: 5, round: 3 }, low: { car: 2, mailbox: 2, shrub: 4 }, weather: ["", "rain", "leaf"] },
  river: { ground: 0x7da56b, water: 0x5b9cc0, tall: { willow: 4, house: 2 }, low: { reed: 4, rock: 2, shrub: 1 }, float: { boat: 2, reed: 1 }, weather: ["", "firefly", "rain"] },
  market: { ground: 0xa38266, tall: { shop: 5, lantern: 3 }, low: { stall: 4, lanternS: 3, crate: 1 }, weather: ["", "firefly", "rain"] },
  tower: { ground: 0x8296ac, tall: { tower: 6, round: 1 }, low: { shrub: 2, taxi: 2, lamp: 3 }, weather: ["", "rain"] },
  harbor: { ground: 0x8e9499, water: 0x3f7f9c, tall: { stack: 5, crane: 2 }, low: { box: 4, bollard: 2 }, float: { ship: 1, buoy: 1 }, weather: ["", "rain"] },
  tech: { ground: 0x9fc0ae, tall: { lab: 4, dish: 1, round: 2 }, low: { solar: 4, shrub: 2, lamp: 1 }, weather: ["", "firefly"] },
  spa: { ground: 0x6f9061, tall: { peak: 2, ryokan: 3, pine: 4 }, low: { pool: 3, rock: 3, pineS: 1 }, weather: ["", "snow", "firefly"] },
  maple: { ground: 0xb08a50, water: 0x4f8fa6, tall: { maple: 7, cabin: 1 }, low: { mapleS: 3, bench: 2, rock: 1 }, float: { boat: 1 }, weather: ["leaf", "leaf", ""] },
  snow: { ground: 0xe3ebf2, tall: { snowpine: 6, snowcabin: 2 }, low: { snowman: 2, snowpineS: 3, snowrock: 2 }, weather: ["snow", "snow", ""] },
};
export const sceneOf = (id) => SCENES[id];

/** 建立景物的工廠。tools：game.js 的 lam()（材質）、STEP（一格多寬）、GY（地面高度）。 */
export function makeScenery(THREE, { lam, STEP, GY }) {
  /* 零件：每個景物是幾個基本形狀併成一個，顏色寫在頂點上，所以同種景物只要畫一次 */
  const box = (w, h, d) => softBox(THREE, w, h, d).translate(0, h / 2, 0),
    cone = (r, h, n = 7) => n < 6 ? new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0)  // 四角屋頂、蘆葦維持原樣；其餘是圓頭圓底的胖圓錐
      : new THREE.LatheGeometry([[0, 0], [0.82, 0], [0.97, 0.05], [1, 0.12], [0.9, 0.24], [0.5, 0.62], [0.2, 0.9], [0.1, 0.97], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 12),
    cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, a < 0.03 ? 6 : Math.max(n, 12)).translate(0, h / 2, 0), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, r < 0.07 ? 1 : r < 0.22 || !d ? 2 : 3),
    roof = (w, h, d) => new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0.5, 0).scale(w / 1.732, h / 1.5, d);  // 三角柱屋頂（底在 y=0）
  /** 調鮮：飽和度與亮度往上拉，灰與白維持乾淨。景物與地面的顏色都經過這裡。 */
  const hsl = {}, pop = (c) => { c.getHSL(hsl); return c.setHSL(hsl.h, hsl.s < 0.12 ? hsl.s : Math.min(0.78, hsl.s * 1.12 + 0.04), hsl.l + (0.66 - hsl.l) * 0.26); };
  function merge(parts) {
    const P = [], N = [], K = [], col = new THREE.Color();
    for (const [geo, hex, x = 0, y = 0, z = 0, turn] of parts) {
      let g = geo.index ? geo.toNonIndexed() : geo; if (turn) { if (turn[0]) g.rotateX(turn[0]); if (turn[1]) g.rotateY(turn[1]); if (turn[2]) g.rotateZ(turn[2]); } g.translate(x, y, z);
      const p = g.attributes.position.array, n = g.attributes.normal.array; pop(col.setHex(hex));
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < p.length / 3; i++) K.push(col.r, col.g, col.b);
    }
    const out = new THREE.BufferGeometry(); for (const [k, v] of [["position", P], ["normal", N], ["color", K]]) out.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    return out;
  }
  const trunk = (h, c = 0x8a5f3c) => [cyl(0.045, 0.065, h, 10), c];
  const pine = (a, b) => [trunk(0.16), [cone(0.33, 0.42), a, 0, 0.12], [cone(0.26, 0.38), b, 0, 0.35], [cone(0.18, 0.32), a, 0, 0.58]];
  const broad = (c, d) => [trunk(0.34), [ball(0.3), c, 0, 0.52], [ball(0.2), d, 0.18, 0.42, 0.09], [ball(0.18), d, -0.17, 0.45, -0.05]];
  const dots = (c) => [[0.22, 0.58, 0.19], [-0.2, 0.52, 0.2], [0.02, 0.62, 0.28], [0.09, 0.41, 0.26], [-0.11, 0.74, 0.16]].map(([x, y, z]) => [ball(0.045, 0), c, x, y, z]);
  const house = (wall, top) => [[box(0.62, 0.32, 0.5), wall], [roof(0.76, 0.28, 0.6), top, 0, 0.32], [box(0.12, 0.2, 0.02), 0x6b4a36, 0.1, 0, 0.25], [box(0.14, 0.12, 0.02), 0xf7e3a1, -0.15, 0.12, 0.25], [box(0.08, 0.2, 0.08), 0x8c5f4c, 0.2, 0.42, -0.08]];
  const wheel = (x, z) => [new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8).rotateX(Math.PI / 2), 0x23292c, x, 0.06, z];
  const car = (c) => [[box(0.5, 0.12, 0.26), c, 0, 0.06], [box(0.26, 0.11, 0.22), 0xcfe3ea, -0.02, 0.18], ...[[-0.15, 0.13], [0.15, 0.13], [-0.15, -0.13], [0.15, -0.13]].map(([x, z]) => wheel(x, z))];
  const lamp = (h, c = 0xffe9a8) => [[cyl(0.018, 0.028, h, 6), 0x4b5559], [ball(0.07), c, 0, h + 0.04]];
  const wins = (w, h, d, c) => { const o = []; for (let y = 0.14; y < h - 0.08; y += 0.17) o.push([box(w + 0.012, 0.07, d * 0.82), c, 0, y], [box(w * 0.82, 0.07, d + 0.012), c, 0, y]); return o; };
  const hull = (c) => [[box(0.6, 0.1, 0.24), c, 0, 0.0], [cone(0.12, 0.2, 4), c, 0.28, 0.05, 0, [0, 0, -Math.PI / 2]]];
  const cont = (c, y = 0, x = 0, z = 0) => [[box(0.66, 0.2, 0.26), c, x, y, z], [box(0.67, 0.02, 0.27), 0x3c464b, x, y + 0.09, z]];
  const lantern = (h) => [[cyl(0.02, 0.025, h, 6), 0x5d4433], [box(0.3, 0.02, 0.02), 0x5d4433, 0.1, h - 0.02], [ball(0.085), 0xf0523c, 0.2, h - 0.12], [box(0.05, 0.03, 0.05), 0xe2c384, 0.2, h - 0.22]];
  const KIT = {
    fruit: () => [...broad(0x4f9a48, 0x63ad55), ...dots(0xe5533d)], round: () => broad(0x4c9457, 0x63a866), barn: () => [[box(0.66, 0.36, 0.5), 0xb5473c], [roof(0.82, 0.3, 0.58), 0x7a4038, 0, 0.36], [box(0.2, 0.24, 0.02), 0xf0e2c8, 0, 0, 0.25]],
    hay: () => [[new THREE.CylinderGeometry(0.15, 0.15, 0.26, 18).rotateZ(Math.PI / 2), 0xe0bd5c, 0, 0.15], [new THREE.CylinderGeometry(0.155, 0.155, 0.04, 18).rotateZ(Math.PI / 2), 0xb08c3a, 0, 0.15]], crate: () => [[box(0.26, 0.16, 0.2), 0xa9794a], ...[[-0.06, 0.04], [0.06, -0.03], [0.02, 0.06]].map(([x, z]) => [ball(0.055, 0), 0xe5533d, x, 0.18, z])],
    palm: () => [[cyl(0.03, 0.055, 0.7, 6), 0x9a7650, 0.04, 0, 0, [0, 0, -0.1]], ...Array.from({ length: 7 }, (_, i) => [new THREE.ConeGeometry(0.07, 0.46, 4).translate(0, 0.23, 0).scale(1, 1, 0.3).rotateZ(-1.95).rotateY((i * Math.PI * 2) / 7), i % 2 ? 0x3f9a5a : 0x56b068, 0.11, 0.74])],
    hut: () => [[box(0.46, 0.26, 0.4), 0xe8dcc0], [cone(0.46, 0.3, 4), 0xc79a55, 0, 0.26, 0, [0, Math.PI / 4]], [box(0.12, 0.18, 0.02), 0x3f8fa8, 0, 0, 0.2]], umbrella: () => [[cyl(0.015, 0.015, 0.34, 5), 0xf4efe0], [cone(0.26, 0.12, 8), 0xe8604c, 0, 0.28], [cone(0.13, 0.07, 8), 0xf7f1e3, 0, 0.36], [box(0.2, 0.03, 0.34), 0x5bb0c4, 0.24, 0, 0.05]],
    boardS: () => [[cyl(0.1, 0.1, 0.03, 10).scale(0.8, 1, 2.2), 0xf2b23e, 0, 0.02], [box(0.02, 0.012, 0.4), 0xe8604c, 0, 0.05]], buoy: () => [[cyl(0.1, 0.13, 0.1, 8), 0xe8604c], [cyl(0.03, 0.05, 0.16, 6), 0xf4efe0, 0, 0.1]], sail: () => [...hull(0xf4efe0), [cyl(0.012, 0.012, 0.6, 5), 0x8a6a48, 0, 0.1], [new THREE.ConeGeometry(0.22, 0.48, 3).scale(1, 1, 0.12).translate(0, 0.24, 0), 0xfbf7ea, 0.06, 0.16]],
    hall: () => [[box(0.8, 0.42, 0.44), 0xb8674c], [box(0.86, 0.05, 0.5), 0xf0e6d2, 0, 0.42], [roof(0.4, 0.16, 0.5), 0xf0e6d2, 0, 0.46], ...[-0.28, -0.14, 0.14, 0.28].map((x) => [box(0.07, 0.2, 0.02), 0xf7e3a1, x, 0.12, 0.22]), [box(0.13, 0.22, 0.03), 0x5a3b2c, 0, 0, 0.22]], clock: () => [[box(0.26, 0.86, 0.26), 0xb8674c], [cone(0.24, 0.26, 4), 0x4f6b76, 0, 0.86, 0, [0, Math.PI / 4]], [cyl(0.08, 0.08, 0.02, 12), 0xfaf4e4, 0, 0.68, 0.12, [Math.PI / 2, 0, 0]]],
    bench: () => [[box(0.36, 0.03, 0.12), 0xa9794a, 0, 0.1], [box(0.36, 0.09, 0.02), 0xa9794a, 0, 0.16, -0.06], [box(0.03, 0.1, 0.1), 0x4b5559, -0.13], [box(0.03, 0.1, 0.1), 0x4b5559, 0.13]], lamp: () => lamp(0.36), shrub: () => [[ball(0.18), 0x4c9457, 0, 0.1], [ball(0.13), 0x63a866, 0.17, 0.07, 0.05], [ball(0.11), 0x63a866, -0.15, 0.06, 0.05]],
    house: () => house(0xe6d8bd, 0xb4563f), car: () => car(0xd9574a), taxi: () => [...car(0xf0bd3a), [box(0.08, 0.04, 0.05), 0xfaf4e4, 0, 0.29]], mailbox: () => [[cyl(0.018, 0.018, 0.2, 5), 0x7a5a3c], [box(0.1, 0.1, 0.17), 0xc9483c, 0, 0.2]],
    willow: () => [trunk(0.42), [ball(0.27), 0x7fae55, 0, 0.56], ...Array.from({ length: 8 }, (_, i) => [box(0.06, 0.34, 0.06), i % 2 ? 0x8fbd62 : 0x73a24e, Math.cos(i * 0.785) * 0.24, 0.2, Math.sin(i * 0.785) * 0.24])], reed: () => Array.from({ length: 6 }, (_, i) => [cone(0.02, 0.22 + (i % 3) * 0.07, 4), i % 2 ? 0x9bb257 : 0x7f9a48, Math.cos(i) * 0.1, 0, Math.sin(i * 2.1) * 0.1]), rock: () => [[ball(0.14, 0), 0x8d938f, 0, 0.05], [ball(0.09, 0), 0xa3a8a2, 0.15, 0.03, 0.05]], boat: () => [...hull(0x9a5f3c), [box(0.28, 0.12, 0.16), 0xf0e6d2, -0.06, 0.1]],
    shop: () => [[box(0.64, 0.52, 0.46), 0xc98f62], [box(0.72, 0.05, 0.54), 0x5e3d30, 0, 0.52], [roof(0.7, 0.18, 0.5), 0x7b4a3a, 0, 0.57], [box(0.56, 0.16, 0.02), 0xffdf8e, 0, 0.06, 0.23], [box(0.66, 0.04, 0.16), 0xd9483a, 0, 0.26, 0.28], ...[-0.18, 0, 0.18].map((x) => [box(0.09, 0.12, 0.02), 0xffe9b0, x, 0.35, 0.23])], lantern: () => lantern(0.72), lanternS: () => lantern(0.36),
    stall: () => [[box(0.44, 0.14, 0.24), 0xa9794a], ...[-0.2, 0.2].flatMap((x) => [[cyl(0.014, 0.014, 0.36, 5), 0x5d4433, x, 0, 0.1], [cyl(0.014, 0.014, 0.36, 5), 0x5d4433, x, 0, -0.1]]), ...[-0.2, -0.1, 0, 0.1, 0.2].map((x, i) => [box(0.1, 0.03, 0.34), i % 2 ? 0xfaf4e4 : 0xd9483a, x, 0.35, 0.02]), [ball(0.04), 0xffd25e, 0, 0.28, 0.1], [box(0.3, 0.04, 0.12), 0xf2b23e, 0, 0.14]],
    tower: () => [[box(0.5, 1, 0.5), 0x93a3c6], ...wins(0.5, 1, 0.5, 0xe9edc9), [box(0.2, 0.08, 0.2), 0x6c7ba8, 0, 1]], stack: () => [...cont(0xc9523f), ...cont(0x3c7d9a, 0.2, 0.03), ...cont(0xe0a83c, 0, 0, 0.3), ...cont(0x4c9069, 0.4, -0.02)], box: () => cont(0x3c7d9a), bollard: () => [[cyl(0.05, 0.07, 0.14, 8), 0x2f383c], [cyl(0.08, 0.08, 0.04, 8), 0x2f383c, 0, 0.12]],
    crane: () => [...[-0.2, 0.2].flatMap((x) => [[box(0.06, 0.9, 0.06), 0xe6783a, x, 0, 0.16], [box(0.06, 0.9, 0.06), 0xe6783a, x, 0, -0.16]]), [box(0.5, 0.07, 0.4), 0xe6783a, 0, 0.6], [box(1.1, 0.07, 0.12), 0xf2965a, 0.2, 0.9], [box(0.16, 0.14, 0.16), 0xf0e6d2, 0, 0.74], [box(0.015, 0.3, 0.015), 0x2f383c, 0.6, 0.6]], ship: () => [[box(1, 0.2, 0.34), 0xa8443a], [box(0.2, 0.24, 0.28), 0xf4efe0, -0.36, 0.2], ...cont(0xe0a83c, 0.2, 0.2), ...cont(0x4c9069, 0.4, 0.2)],
    lab: () => [[box(0.74, 0.4, 0.5), 0x8fc3cf], [box(0.8, 0.05, 0.56), 0xf6f8f6, 0, 0.4], [box(0.8, 0.04, 0.56), 0xf6f8f6, 0, 0.2], [box(0.3, 0.2, 0.3), 0xa9d4dc, 0.12, 0.45], [box(0.34, 0.03, 0.34), 0xf6f8f6, 0.12, 0.65]], dish: () => [[cyl(0.05, 0.09, 0.4, 8), 0xe6ecec], [new THREE.SphereGeometry(0.3, 12, 5, 0, 6.283, 0, 1.1).rotateX(Math.PI).translate(0, 0.3, 0), 0xf6f8f6, 0, 0.36, 0, [0.6, 0, 0]], [cyl(0.012, 0.012, 0.22, 5), 0x8a9a9c, 0, 0.42, 0.05, [0.6, 0, 0]]], solar: () => [[box(0.42, 0.02, 0.28), 0x2f5f9a, 0, 0.12, 0, [0.45, 0, 0]], [box(0.02, 0.024, 0.28), 0xcfdce4, 0, 0.12, 0, [0.45, 0, 0]], [cyl(0.02, 0.02, 0.14, 5), 0x8a9a9c]],
    peak: () => [[cone(0.62, 0.95, 6), 0x6d7f6c], [cone(0.27, 0.4, 6), 0xf3f7fa, 0, 0.56]], ryokan: () => [[box(0.66, 0.26, 0.46), 0xe9dcc2], [cone(0.56, 0.18, 4), 0x4a5560, 0, 0.26, 0, [0, Math.PI / 4]], [box(0.4, 0.18, 0.3), 0xe9dcc2, 0, 0.36], [cone(0.38, 0.18, 4), 0x4a5560, 0, 0.54, 0, [0, Math.PI / 4]], [box(0.5, 0.1, 0.02), 0xffdf8e, 0, 0.08, 0.23], ...[-0.2, 0, 0.2].map((x) => [box(0.02, 0.26, 0.03), 0x6b4a36, x, 0, 0.23])],
    pool: () => [[cyl(0.26, 0.26, 0.04, 12), 0x7fd0d8], ...Array.from({ length: 9 }, (_, i) => [ball(0.075, 0), i % 2 ? 0x8d938f : 0xa3a8a2, Math.cos(i * 0.7) * 0.28, 0.03, Math.sin(i * 0.7) * 0.28])], pine: () => pine(0x2f7250, 0x3b8560), pineS: () => pine(0x2f7250, 0x3b8560),
    maple: () => broad(0xd9582e, 0xeb8a35), mapleS: () => broad(0xe0a033, 0xd9582e), cabin: () => house(0xa9794a, 0x6b4a36), fruitS: () => [...broad(0x63ad55, 0x4f9a48), ...dots(0xf2b23e)],
    snowpine: () => [...pine(0x3d7a66, 0x4a8a74), [cone(0.2, 0.14), 0xf7fbff, 0, 0.4], [cone(0.14, 0.12), 0xf7fbff, 0, 0.62], [cone(0.09, 0.16), 0xf7fbff, 0, 0.75]], snowcabin: () => [...house(0x9a6a44, 0xf4f8fc)], snowrock: () => [[ball(0.14, 0), 0x9aa7b2, 0, 0.04], [ball(0.12, 0).scale(1, 0.5, 1), 0xf7fbff, 0, 0.13]],
    snowman: () => [[ball(0.14, 2), 0xfdfeff, 0, 0.12], [ball(0.095, 2), 0xfdfeff, 0, 0.32], [cone(0.02, 0.1, 5), 0xf08a2e, 0, 0.32, 0.08, [Math.PI / 2, 0, 0]], [cyl(0.09, 0.09, 0.02, 10), 0x2f383c, 0, 0.4], [cyl(0.055, 0.055, 0.1, 10), 0x2f383c, 0, 0.41], [new THREE.TorusGeometry(0.085, 0.022, 5, 12).rotateX(Math.PI / 2), 0xd9483a, 0, 0.23]],
  };
  KIT.snowpineS = KIT.snowpine;
  const TALL = { tower: [0.7, 1.8], stack: [1, 1.15], crane: [1, 1.3], clock: [0.9, 1.1], peak: [0.8, 1.5] };  // 高度變化範圍（其餘 0.85–1.2）
  const FACE = new Set(["hut", "hall", "clock", "shop", "stall", "barn", "ryokan", "snowman", "lab", "bench", "umbrella", "house", "cabin", "snowcabin", "solar", "dish", "lantern", "lanternS", "stack", "box", "crane", "tower"]);  // 有正面的：朝向鏡頭，只小幅轉動
  const TINT = { house: [0xffffff, 0xf3d9c8, 0xd5e3ea], tower: [0xffffff, 0xd2def5, 0xf0e2d0], shop: [0xffffff, 0xf0d8c0, 0xe0e6d8], car: [0xffffff, 0x9fc6ff, 0xe8f0d0], box: [0xffffff, 0xffc0a0, 0xd0ffd0], stack: [0xffffff, 0xd8e4ff, 0xffe4c8] };
  const geos = {}, geo = (k) => (geos[k] ||= merge(KIT[k]())), paint = lam({ vertexColors: true, roughness: 0.6 }), spotGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const pick = (w, r) => { let t = r * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((t -= w[k]) < 0) return k; return Object.keys(w)[0]; };

  /** 放一個階段的地面、水面與景物。rows [第一列, 最後一列]、z0／z1 地面前後緣、used 有路的格子、rr 亂數。回傳要加進場景的物件與之後要釋放的東西。 */
  function lay({ id, rows, z0, z1, used, rr }) {
    const S = SCENES[id], out = [], trash = [], put = {}, side = S.water ? (rr() < 0.5 ? -1 : 1) : 0;
    const plane = (w, x, y, color, wet) => { const g = new THREE.PlaneGeometry(w, z0 - z1).rotateX(-Math.PI / 2), m = lam({ color: pop(new THREE.Color(color)), roughness: wet ? 0.18 : 0.95 }); trash.push(g, m); const o = new THREE.Mesh(g, m); o.position.set(x, y, (z0 + z1) / 2); out.push(o); };
    plane(60, 0, GY, S.ground);
    const shore = 2.85 * STEP; if (side) plane(27, side * (shore + 13.5), GY + 0.006, S.water, true);  // 水面從路的外側開始
    for (let y = rows[0]; y <= rows[1]; y++) for (let x = -5; x <= 9; x++) {
      const a = rr(), b = rr(), c = rr(), d = rr(), e = rr(), f = rr(), g = rr();  // 每格固定用掉一樣多的亂數，路線相同時景物就相同
      if (used.has([x, y] + "")) continue;
      const inside = x >= 0 && x <= 4, wet = side && (side > 0 ? x >= 5 : x <= -1), front = used.has([x, y + 1] + "");  // front：正後方是路，放太高會擋到格子
      if (a > (inside ? 0.45 : wet ? 0.22 : 0.78)) continue;
      const k = pick(wet ? S.float : inside || front ? S.low : S.tall, b), [h0, h1] = TALL[k] || [0.85, 1.2];
      (put[k] ||= []).push({ x: (x - 2 + (c - 0.5) * 0.3) * STEP, z: -(y + (d - 0.5) * 0.3) * STEP, s: 0.88 + e * 0.3, h: h0 + f * (h1 - h0), rot: FACE.has(k) ? (g - 0.5) * 0.5 : g * 6.28, c: Math.floor(g * 3) });
    }
    {  // 地面上淡淡的圓斑，大片單色才不會單調。位置用格子座標算，不動用 rr
      const spots = []; for (let y = rows[0]; y <= rows[1]; y++) for (let x = -5; x <= 9; x += 2) { const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; if (h < 0.55 && !(side && (side > 0 ? x >= 4 : x <= 0))) spots.push([(x - 2 + h) * STEP, -(y + h * 1.4) * STEP, 0.4 + h * 1.5]); }
      const m = lam({ color: pop(new THREE.Color(S.ground)).lerp(new THREE.Color(0xffffff), 0.16), roughness: 0.95 }), im = new THREE.InstancedMesh(spotGeo, m, spots.length), T = new THREE.Matrix4(); trash.push(m, im);
      spots.forEach(([x, z, r], i) => im.setMatrixAt(i, T.makeScale(r, 1, r * 0.72).setPosition(x, GY + 0.004, z))); im.receiveShadow = true; im.userData.flat = true; out.push(im);
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (const k in put) {
      const im = new THREE.InstancedMesh(geo(k), paint, put[k].length); trash.push(im);
      put[k].forEach((o, i) => { q.setFromAxisAngle(up, o.rot); M.compose(new THREE.Vector3(o.x, GY, o.z), q, new THREE.Vector3(o.s, o.s * o.h, o.s)); im.setMatrixAt(i, M); im.setColorAt(i, col.setHex((TINT[k] || [0xffffff, 0xf2f2ea, 0xe6ece6])[o.c])); });
      im.castShadow = im.receiveShadow = true; out.push(im);
    }
    return { out, trash };
  }

  /* 天氣：一小片跟著鏡頭走的粒子（雨是短線，其餘是圓點）。step(dt, 中心) 在每次重繪前更新 */
  const WX = { rain: { n: 260, v: 9, c: 0xcfe0ea, o: 0.55 }, snow: { n: 220, v: 0.9, c: 0xffffff, s: 0.075, o: 0.95, sway: 0.5 }, leaf: { n: 70, v: 0.8, c: 0xf08a35, s: 0.13, o: 1, sway: 0.9 }, petal: { n: 80, v: 0.6, c: 0xffc4d6, s: 0.1, o: 1, sway: 0.8 }, firefly: { n: 46, v: 0, c: 0xfff09a, s: 0.12, o: 1, sway: 0.7 } };
  const BW = 11, BH = 7, dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();
  const made = {}, sky = new THREE.Group(); let now = "", t = 0;
  function weather(k) {
    if (k === now) return; now = k; sky.clear(); if (!k) return;
    const w = WX[k]; made[k] ||= (() => {
      const g = new THREE.BufferGeometry(), line = k === "rain", p = new Float32Array(w.n * (line ? 6 : 3)), base = Array.from({ length: w.n }, () => [Math.random() * BW, Math.random() * BH, Math.random() * BW, Math.random() * 6.28]);
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      const o = { transparent: true, opacity: w.o, color: w.c, depthWrite: false, fog: false };
      const m = line ? new THREE.LineSegments(g, new THREE.LineBasicMaterial(o)) : new THREE.Points(g, new THREE.PointsMaterial({ ...o, size: w.s, map: dot, alphaTest: 0.4 })); m.frustumCulled = false;
      return { m, p, base, line, w };
    })();
    sky.add(made[k].m);
  }
  function step(dt, c) {
    if (!now) return; t += dt / 1000; const { m, p, base, line, w } = made[now], wrap = (v, n) => ((v % n) + n) % n;
    base.forEach(([x, y, z, a], i) => {  // 位置固定在世界座標、超出範圍就從另一邊繞回來，所以鏡頭移動時不會黏在畫面上
      const X = c.x - BW / 2 + wrap(x - c.x + (w.sway ? Math.sin(t * 0.9 + a) * w.sway : 0), BW), Z = c.z - BW / 2 + wrap(z - c.z + (w.sway ? Math.cos(t * 0.7 + a) * w.sway * 0.6 : 0), BW), Y = w.v ? wrap(y - t * w.v, BH) : 0.3 + (y / BH) * 1.5 + Math.sin(t * 1.3 + a) * 0.2;
      if (line) p.set([X, Y, Z, X + 0.02, Y + 0.28, Z], i * 6); else p.set([X, Y, Z], i * 3);
    });
    m.geometry.attributes.position.needsUpdate = true;
  }
  return { lay, sky, weather, step, on: () => !!now };
}

/** 圓角方塊：面是平的、邊有圓滑的倒角（每個方塊 108 個三角形）。太薄的片就用普通方塊。 */
export function softBox(THREE, w, h, d, r = Math.min(w, h, d) * 0.28) {
  if (Math.min(w, h, d) < 0.09) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, half = [w / 2 - r, h / 2 - r, d / 2 - r], size = [w, h, d], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)], e = [n.getX(i), n.getY(i), n.getZ(i)].findIndex((x) => Math.abs(x) > 0.5), sg = n.getComponent(i, e);
    v.set(...c.map((x) => (Math.abs(x) > 0.49 ? Math.sign(x) : 0))).normalize();
    const q = c.map((x, k) => Math.sign(x) * half[k] + v.getComponent(k) * r), [a, b] = e === 0 ? [-sg * q[2] / size[2], q[1] / size[1]] : e === 1 ? [q[0] / size[0], -sg * q[2] / size[2]] : [sg * q[0] / size[0], q[1] / size[1]];
    p.setXYZ(i, ...q); n.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, a + 0.5, b + 0.5);
  }
  return g;
}

/** 棋子身體在高度 y 的半徑：下面圓胖、往上收成脖子。game.js 的身體與這裡的圍裙、領帶都用同一條曲線。 */
export const BODY = [[0, 0], [0.13, 0], [0.175, 0.02], [0.2, 0.07], [0.205, 0.13], [0.19, 0.2], [0.16, 0.28], [0.12, 0.36], [0.07, 0.44]];
const bodyR = (y) => { const i = Math.max(3, BODY.findIndex((q) => q[1] >= y)), [a, b] = BODY[i - 1], [c, d] = BODY[i]; return a + ((c - a) * (y - b)) / (d - b); };
/** 頭（含頭髮、眼睛、帽子）比身體放大一點，像公仔。頭的零件以半徑 0.14、中心 y=0.5 的球為準，再整組放大。 */
export const HEAD = { scale: 1.24, y: -0.085 };

/** 棋子的造型：每個身世一種髮型＋一個配件（cards.json births 的 id；第一世是 "first"）。
 *  座標以 game.js 的棋子為準：頭是半徑 0.14、中心 y=0.5 的球（高於 NECK 的零件自動跟著頭放大）；身體是 BODY 的曲線。
 *  正面朝 +z（鏡頭那一側）。棋子很小，配件刻意做大一點，鏡頭拉遠也認得出來。沒有對應的 id 就回傳空的群組。 */
export function makeLook(THREE, lam, id) {
  const g = new THREE.Group(), top = new THREE.Group(), mats = {}, PI = Math.PI, NECK = 0.42; top.scale.setScalar(HEAD.scale); top.position.y = HEAD.y; g.add(top);
  const mat = (c) => (mats[c] ||= lam({ color: c, side: THREE.DoubleSide }));
  const add = (geo, c, [x, y, z], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; (y > NECK ? top : g).add(m); return m; };
  const R = bodyR, lean = (y) => Math.atan((R(y - 0.03) - R(y + 0.03)) / 0.06);  // 身體在高度 y 的半徑；身體表面往後傾的角度
  const cap = (c, r = 0.148, len = 0.55, tilt = -0.3, y = 0.5) => {  // 頭頂一片（往後傾，露出額頭）＋蓋住後腦勺到後頸的一片
    add(new THREE.SphereGeometry(r, 20, 10, 0, PI * 2, 0, PI * len), c, [0, y, 0], [tilt, 0, 0]);
    add(new THREE.SphereGeometry(r - 0.002, 16, 6, PI * 1.1, PI * 0.8, PI * 0.45, PI * 0.3), c, [0, y, 0]); };
  const front = (w, h, c, y, d = 0.012) => add(new THREE.BoxGeometry(w, h, d), c, [0, y, R(y) + d / 2], [-lean(y), 0, 0]);   // 貼在身體正面的一片（領帶、圍裙）
  const apron = (c, y0, y1, w = PI * 0.62) => add(new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 8; return new THREE.Vector2(R(y) + 0.009, y); }), 20, -w / 2, w), c, [0, 0, 0]);  // 包在身體正面的一片弧面
  const tie = (c) => { front(0.05, 0.19, c, 0.245); front(0.055, 0.04, c, 0.36, 0.02); };
  const glasses = (r = 0.036) => { for (const x of [-0.056, 0.056]) add(new THREE.TorusGeometry(r, 0.008, 6, 16), 0x24211f, [x, 0.505, 0.132]); add(new THREE.BoxGeometry(0.04, 0.01, 0.01), 0x24211f, [0, 0.51, 0.138]); };
  const band = (c, y, r = 0.147, t = 0.02) => add(new THREE.TorusGeometry(r, t, 6, 24), c, [0, y, 0], [PI / 2, 0, 0]);
  const DARK = 0x2f241d, BLACK = 0x1c1a19;
  ({
    office() { cap(0x3a2a20); add(new THREE.SphereGeometry(0.06, 10, 8), 0x3a2a20, [0.07, 0.6, 0.05], [0, 0, -0.4], [1.4, 0.55, 1]); tie(0x2f4a7a); },
    home() { cap(0x4a3527, 0.15, 0.58);
      for (const [x, z] of [[0, 0.06], [0.08, 0.02], [-0.08, 0.03], [0.05, -0.08], [-0.06, -0.07], [0, -0.02]]) add(new THREE.SphereGeometry(0.045, 8, 6), 0x4a3527, [x, 0.62, z]);
      add(new THREE.TorusGeometry(0.12, 0.04, 8, 16, PI), 0x8a8f99, [0, 0.4, -0.02], [-PI / 2, 0, 0]);
      add(new THREE.SphereGeometry(0.09, 12, 8), 0x8a8f99, [0, 0.36, -0.15], [0, 0, 0], [1.2, 0.85, 0.6]); },
    nurse() { cap(DARK); add(new THREE.SphereGeometry(0.062, 12, 8), DARK, [0, 0.55, -0.14]);
      add(new THREE.BoxGeometry(0.17, 0.06, 0.09), 0xf4f3ee, [0, 0.655, 0.02], [-0.25, 0, 0]); },
    shop() { cap(BLACK, 0.147, 0.5); band(0xf2efe6, 0.56, 0.146, 0.024); apron(0xece6d8, 0.03, 0.3); },
    student() { cap(0x2a2420);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2, x = Math.sin(a) * 0.08, z = Math.cos(a) * 0.08 - 0.02; add(new THREE.ConeGeometry(0.03, 0.08, 6), 0x2a2420, [x, 0.62, z], [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6]); }
      add(softBox(THREE, 0.2, 0.22, 0.09), 0x6a5a8c, [0, 0.24, -R(0.24) - 0.04], [lean(0.24), 0, 0]); glasses(); },
    family() { cap(DARK, 0.146, 0.5);
      add(new THREE.SphereGeometry(0.153, 20, 10, 0, PI * 2, 0, PI * 0.5), 0x3b5d8c, [0, 0.52, 0]);
      add(new THREE.BoxGeometry(0.17, 0.014, 0.11), 0x3b5d8c, [0, 0.525, -0.18], [-0.12, 0, 0]); },
    laidoff() { cap(BLACK, 0.147, 0.5, -0.2);
      add(softBox(THREE, 0.22, 0.15, 0.15, 0.015), 0xb98c55, [0, 0.27, 0.18]); add(new THREE.BoxGeometry(0.225, 0.02, 0.03), 0x8c6a3f, [0, 0.346, 0.18]); },
    broke() { add(new THREE.SphereGeometry(0.13, 14, 10), 0x4a3a2c, [0, 0.45, -0.06], [0, 0, 0], [1.1, 1.45, 0.75]);
      add(new THREE.SphereGeometry(0.156, 20, 10, 0, PI * 2, 0, PI * 0.47), 0x9c5b3b, [0, 0.52, 0]); band(0x84492e, 0.55, 0.15, 0.026);
      add(new THREE.SphereGeometry(0.038, 10, 8), 0xefe7da, [0, 0.69, 0]); },
    factory() { cap(DARK, 0.146, 0.5);
      add(new THREE.SphereGeometry(0.16, 20, 10, 0, PI * 2, 0, PI * 0.5), 0xe6bd2e, [0, 0.53, 0]);
      add(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 24), 0xe6bd2e, [0, 0.535, 0.015]); },
    trader() { cap(BLACK, 0.147, 0.5, -0.15);
      add(new THREE.BoxGeometry(0.17, 0.13, 0.05), 0x6b4426, [0.27, 0.1, 0.02]);
      add(new THREE.TorusGeometry(0.03, 0.008, 6, 12, PI), 0x4a2e19, [0.27, 0.165, 0.02]); },
    teacher() { cap(0x33261d, 0.15, 0.55);
      add(new THREE.CylinderGeometry(0.152, 0.165, 0.13, 20, 1, true, PI * 0.28, PI * 1.44), 0x33261d, [0, 0.49, -0.01]); glasses(0.04); },
    grocer() { cap(0x3d3a36, 0.145, 0.5, -0.1); apron(0x6f7a4a, 0.03, 0.32); },
    first() { cap(0x77716a, 0.147, 0.42, -0.75); tie(0x7d2f2a); },
  })[id]?.();
  return g;
}

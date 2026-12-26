// 自由之路「存摺」主題的 3D 世界：紙模型小鎮。房子、樹、船都是摺出來的紙模型，路是紙帶，格子是紙票，骰子是摺紙骰子。
// 只在存摺主題載入（game.js 的 make3d）。介面和 game.js 的 candyKit() 一樣，見 make3d 裡「部件組」的說明；人物棋子兩個主題共用，不在這裡。
// 場景 id 對應 game/cards.json 的 stages[].scenes；天氣的種類沿用 game-scenes.js 的 SCENES（game.js 決定），這裡只負責畫出來。

/** 天色：黃昏、夜晚、清晨、午後。整體偏暖，第一段固定是黃昏，接得上入口海報 poster/free-road.webp 的金色逆光（水面色紙因此調得比較藍，暖光下才不會變灰綠）。都壓在紙色調裡：sky 是背景紙（也是霧）、top 是剪紙太陽／月亮的顏色、
 *  cloud 剪紙雲、glow 格子紙票自己發的光（越暗越亮，字才看得清楚）、at 太陽方向。光線比軟糖版平：半球光強、太陽弱、影子淡。 */
export const SKY = [
  { name: "黃昏", sky: 0xf4c98e, top: 0xe2772f, cloud: 0xffe2b8, hemi: 0xffe4c0, hi: 1.8, sun: 0xffbe7c, si: 2.1, glow: 0.12, at: [-8, 3.6, 3] },
  { name: "夜晚", sky: 0x3b3550, top: 0xf6dfb0, cloud: 0x54496a, hemi: 0xd2c6dc, hi: 1.75, sun: 0xe6d8e8, si: 0.8, glow: 0.4, at: [6, 7, 3] },
  { name: "清晨", sky: 0xf6dfc4, top: 0xe8955f, cloud: 0xfff3e0, hemi: 0xffeeda, hi: 2.0, sun: 0xffd6a4, si: 1.7, glow: 0.1, at: [-6, 5.5, 2.5] },
  { name: "午後", sky: 0xf3e4c8, top: 0xf0aa3c, cloud: 0xfff6e4, hemi: 0xfff1da, hi: 2.05, sun: 0xffe2b4, si: 1.8, glow: 0.08, at: [5, 7, 3.5] },
];
/** 結局的天色：自由是金色紙、安心退休是晴朗、打工是夜晚、破產是下雨的灰紙。 */
export const END_SKY = {
  win: { sky: 0xf2dc9e, top: 0xd9822b, cloud: 0xfff5dc, hemi: 0xfff2d8, hi: 2.3, sun: 0xffe0a8, si: 1.5, glow: 0.1, at: [-7, 6, 3] },
  comfy: { sky: 0xe2ece8, top: 0xeebd4d, cloud: 0xffffff, hemi: 0xf6faf8, hi: 2.3, sun: 0xfff6e6, si: 1.4, glow: 0.08, at: [-5, 8, 3] },
  thrifty: { sky: 0xf1dccb, top: 0xd98a5e, cloud: 0xfdf0e6, hemi: 0xffefe4, hi: 2.2, sun: 0xffdcbc, si: 1.3, glow: 0.12, at: [6, 5.5, 3] },
  work: { sky: 0x33435c, top: 0xf2e6c4, cloud: 0x485873, hemi: 0xc6cfe6, hi: 1.75, sun: 0xd9e0f4, si: 0.75, glow: 0.4, at: [6, 7, 3] },
  bust: { sky: 0xb9bec4, top: 0xe8eaee, cloud: 0xd0d5db, hemi: 0xdde2ea, hi: 2, sun: 0xe0e4ec, si: 0.6, glow: 0.18, at: [2, 9, 2], weather: "rain" },
};

/** 色紙：低飽和，和存摺介面同一個色調。 */
const P = {
  paper: 0xf7f2e6, kraft: 0xc9a77a, wood: 0x9c7a55, dark: 0x5b4a3c, ink: 0x2f3b45, navy: 0x2f4a6b, red: 0xc2574a, rose: 0xd98b7a, mustard: 0xe0b24a,
  leaf: 0x6e9a6a, leaf2: 0x8db07e, pine: 0x3f6f62, pine2: 0x4f8172, teal: 0x4f8f86, sky: 0x8fb3c4, stone: 0xa3a8a6, snow: 0xf4f6f8, straw: 0xd4b072, orange: 0xe08a3e, warm: 0xf3d98a,
};

/** 每種場景：ground 地面色紙；water 這一側是水面；tall 路外面的景物、low 路中間空地的矮景物（不能擋住格子）、float 水上的；數字是權重。 */
const SCENES = {
  orchard: { ground: 0xb2c48f, tall: { fruit: 6, barn: 1, tree: 2 }, low: { hay: 3, fruitS: 3, crate: 2 } },
  seaside: { ground: 0xe6d4a8, water: 0x78b2e6, tall: { palm: 5, hut: 2 }, low: { umbrella: 4, bush: 1, surf: 3 }, float: { buoy: 1, sail: 2 } },
  campus: { ground: 0xb5c690, tall: { hall: 2, tree: 4, clock: 1 }, low: { bench: 2, lamp: 2, bush: 3 } },
  suburb: { ground: 0xbccb98, tall: { house: 5, tree: 3 }, low: { car: 2, mailbox: 2, bush: 4 } },
  river: { ground: 0xa9c095, water: 0x80b8e8, tall: { willow: 4, house: 2 }, low: { reed: 4, rock: 2, bush: 1 }, float: { boat: 2, reed: 1 } },
  market: { ground: 0xcdb090, tall: { shop: 5, lantern: 3 }, low: { stall: 4, lanternS: 3, crate: 1 } },
  tower: { ground: 0xaeb7c0, tall: { tower: 6, tree: 1 }, low: { bush: 2, taxi: 2, lamp: 3 } },
  harbor: { ground: 0xadb2b4, water: 0x6ea6da, tall: { stack: 5, crane: 2 }, low: { box: 4, bollard: 2 }, float: { ship: 1, buoy: 1 } },
  tech: { ground: 0xbcd1c4, tall: { lab: 4, dish: 1, tree: 2 }, low: { solar: 4, bush: 2, lamp: 1 } },
  spa: { ground: 0xa4b796, tall: { peak: 2, ryokan: 3, pine: 4 }, low: { pool: 3, rock: 3, pineS: 1 } },
  maple: { ground: 0xd6b787, water: 0x78aee0, tall: { maple: 7, cabin: 1 }, low: { mapleS: 3, bench: 2, rock: 1 }, float: { boat: 1 } },
  snow: { ground: 0xedf0f2, tall: { snowpine: 6, snowcabin: 2 }, low: { snowman: 2, snowpineS: 3, snowrock: 2 } },
};

/** tools：game.js 的 tex（畫布貼圖）、TH（格子厚度）、STEP（一格多寬）、GY（地面高度）、LOOK（目前主題的色表）、ICON／TAG（格子圖示與名稱）、FONT、scene／sun（調光線）。 */
export function paperKit(THREE, { tex, TH, STEP, GY, LOOK, ICON, TAG, FONT, scene, sun }) {
  // 紙沒有反光：關掉環境反射，影子淡一點、邊緣柔一點
  scene.environment = null; sun.shadow.intensity = 0.58; sun.shadow.radius = 4;
  const paper = (o) => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true, ...o });
  const basic = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...o });
  let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;  // 貼圖用的固定亂數，每次畫出來一樣

  // 紙纖維：很淡的雜點和短纖維，地面、紙票共用
  const grain = tex(256, 256, (c, n) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) { const v = 228 + Math.floor(rnd() * 24); c.fillStyle = `rgb(${v},${v},${v - 4})`; c.fillRect(rnd() * n, rnd() * n, 1.5, 1.5); }
    c.lineWidth = 1; for (let i = 0; i < 160; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * 6.28, l = 4 + rnd() * 10; c.strokeStyle = `rgba(150,140,120,${0.08 + rnd() * 0.08})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;

  /* 天空：背景紙（scene.background）前面掛剪紙的雲和太陽，雲後面有一層深一點的紙，像兩張疊在一起 */
  const heaven = new THREE.Group(), cloudMat = basic({}), cloudBack = basic({}), discMat = basic({}), discBack = basic({});
  const mergePos = (geos) => { const P2 = []; for (const g of geos) { const p = (g.index ? g.toNonIndexed() : g).attributes.position.array; for (const v of p) P2.push(v); } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3)); return o; };
  const cloudGeo = mergePos([new THREE.PlaneGeometry(4.2, 0.9).translate(0, 0.45, 0), ...[[-1.3, 0.8, 0.85], [-0.2, 1.25, 1.15], [1.1, 0.85, 0.9], [1.9, 0.55, 0.55], [-2, 0.5, 0.5]].map(([x, y, r]) => new THREE.CircleGeometry(r, 18).translate(x, y, 0))]);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), discMat), discB = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), discBack);
  heaven.add(disc, discB);
  for (const [deg, y, s] of [[-30, 5, 1.3], [-12, 8.5, 1], [8, 5.2, 1.4], [24, 9, 1.1], [40, 5, 1.3], [-48, 8, 1.1], [-2, 12.5, 1.2]]) {
    const a = (deg * Math.PI) / 180, x = Math.sin(a) * 42, z = -Math.cos(a) * 42;
    for (const [m, dx, dy, dz] of [[cloudMat, 0, 0, 0], [cloudBack, 0.35, -0.3, -0.4]]) { const c = new THREE.Mesh(cloudGeo, m); c.position.set(x + dx * s, y + dy * s, z + dz); c.scale.setScalar(s); c.lookAt(0, y, 0); heaven.add(c); }
  }
  for (const o of heaven.children) { o.renderOrder = -1; o.frustumCulled = false; }
  const shift = new THREE.Vector3(0.45, -0.4, -0.5);
  function sky(a, b, k, bg) {
    cloudMat.color.lerpColors(a.cloud, b.cloud, k); cloudBack.color.copy(cloudMat.color).lerp(bg, 0.45).multiplyScalar(0.9);
    discMat.color.lerpColors(a.top, b.top, k); discBack.color.copy(discMat.color).lerp(bg, 0.5).multiplyScalar(0.88);
    const x = THREE.MathUtils.lerp(a.at.x, b.at.x, k), ang = x * 0.07, h = 9 + THREE.MathUtils.lerp(a.at.y, b.at.y, k) * 0.9;
    disc.position.set(Math.sin(ang) * 44, h, -Math.cos(ang) * 44); disc.lookAt(0, h, 0);
    discB.position.copy(disc.position).add(shift); discB.lookAt(0, h, 0);
  }

  /* 格子：紙票。底下一個印章色的摺紙方塊，上面蓋一張四角內凹的票，票面印框、圖示與字 */
  const W = 0.96, TK = 0.045, CR = 0.12;  // 票的寬、厚、內凹角的半徑
  const ticketShape = (w, r) => { const h = w / 2, s = new THREE.Shape(); s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h, -h, r, Math.PI, Math.PI / 2, true);
    s.lineTo(h, h - r); s.absarc(h, h, r, (3 * Math.PI) / 2, Math.PI, true); s.lineTo(-h + r, h); s.absarc(-h, h, r, 0, -Math.PI / 2, true); s.lineTo(-h, -h + r); s.absarc(-h, -h, r, Math.PI / 2, 0, true); return s; };
  const ticket = new THREE.ExtrudeGeometry(ticketShape(W, CR), { depth: TK, bevelEnabled: false, curveSegments: 6 });
  { const p = ticket.attributes.position, n = ticket.attributes.normal, uv = ticket.attributes.uv; for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / W + 0.5); }
  ticket.rotateX(-Math.PI / 2).translate(0, TH / 2 - TK, 0);
  const base = new THREE.BoxGeometry(0.8, TH - TK, 0.8).translate(0, (TH - TK) / 2 - TH / 2, 0);
  const top = new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2);
  const edge = paper({ color: 0xf3ecdc }), faces = []; let glow = 0.1;
  const mats = {}, color = (t) => new THREE.Color(LOOK().tile[t] || "#8a8a8a");
  const kind = (t) => { if (mats[t]) return mats[t];
    const ink = LOOK().tile[t] || "#5E6B66", map = tex(256, 256, (c, n) => {
      c.drawImage(grain.image, 0, 0, n, n); c.globalCompositeOperation = "multiply"; c.fillStyle = LOOK().face; c.fillRect(0, 0, n, n); c.globalCompositeOperation = "source-over";
      const r = (CR / W) * n, m = 16;  // 印章色的框，角也跟著票內凹
      c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.moveTo(r + m, m); c.lineTo(n - r - m, m); c.arc(n - m + 6, m - 6, r, Math.PI, Math.PI / 2, true); c.lineTo(n - m, n - r - m); c.arc(n - m + 6, n - m + 6, r, (3 * Math.PI) / 2, Math.PI, true);
      c.lineTo(r + m, n - m); c.arc(m - 6, n - m + 6, r, 0, -Math.PI / 2, true); c.lineTo(m, r + m); c.arc(m - 6, m - 6, r, Math.PI / 2, 0, true); c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle";
      if (ICON[t]) c.drawImage(ICON[t], n / 2 - 50, 34, 100, 100);
      c.fillStyle = ink; c.font = `700 58px ${FONT}`; c.fillText(TAG[t], n / 2, 184);
    }), face = paper({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, flatShading: false });
    faces.push(face); return (mats[t] = { body: paper({ color: color(t).lerp(new THREE.Color(P.paper), 0.18) }), face: [face, edge] }); };
  const faded = (t) => (mats[t + "-"] ||= { body: paper({ color: color(t).lerp(new THREE.Color(0x9c9a92), 0.75) }), face: [paper({ map: kind(t).face[0].map, color: 0x9a9890, flatShading: false }), paper({ color: 0xc9c6bc })] });
  const tile = (t, off) => { const k = off ? faded(t) : kind(t), g = new THREE.Group(); g.add(new THREE.Mesh(base, k.body), new THREE.Mesh(ticket, k.face)); return g; };

  /* 路：格子之間是一條薄紙帶 */
  const strip = new THREE.BoxGeometry(1, 0.02, 1), stripMat = paper({ color: 0xe7dcc2 }), stripOff = paper({ color: 0xbdbab1 });
  const link = (x, z, sx, sz, off) => { const l = new THREE.Mesh(strip, off ? stripOff : stripMat); l.scale.set(sx, 1, sz); l.position.set(x, GY + 0.01, z); return l; };

  /* 路牌：牙籤插一面燕尾紙旗；階段交界是兩根牙籤撐一條兩頭剪開的紙布條；gold 是封面藍 */
  const stick = new THREE.CylinderGeometry(0.016, 0.016, 1, 5).translate(0, 0.5, 0), stickMat = paper({ color: 0xd2b48a });
  const flagGeo = new THREE.PlaneGeometry(1, 0.5), flags = {};
  const flag = (text, gold, both) => (flags[text + gold + both] ||= basic({ side: THREE.DoubleSide, alphaTest: 0.5, fog: true, map: tex(256, 128, (c, w, h) => {
    const g = LOOK().sign, cut = 34; c.beginPath(); c.moveTo(6, 8); c.lineTo(w - 6, 8); c.lineTo(w - cut, h / 2); c.lineTo(w - 6, h - 8); c.lineTo(6, h - 8); if (both) c.lineTo(cut, h / 2); c.closePath();
    c.fillStyle = gold ? g.gold : g.bg; c.fill(); c.save(); c.clip(); c.globalCompositeOperation = "multiply"; c.drawImage(grain.image, 0, 0, w, h); c.restore();
    c.strokeStyle = gold ? "rgba(255,255,255,.55)" : g.gold; c.lineWidth = 3; c.stroke();
    c.fillStyle = gold ? g.goldText : g.text; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${gold ? 52 : 60}px ${FONT}`; c.fillText(text, w / 2 - (both ? 0 : 12), h / 2 + 3, w - (both ? 2 * cut + 14 : cut + 30));
  }) }));
  const post = (g, text, gold, w, hgt, dx) => {
    const p = new THREE.Mesh(stick, stickMat), b = new THREE.Mesh(flagGeo, flag(text, gold));
    p.scale.y = hgt + 0.08; p.position.set(dx - w * 0.5, TH / 2, -0.46); b.scale.set(w, w, 1); b.position.set(dx, TH / 2 + hgt - w * 0.2, -0.44); b.rotation.x = -0.45; g.add(p, b);
  };
  const arch = (g, text) => {
    for (const dx of [-0.55, 0.55]) { const p = new THREE.Mesh(stick, stickMat); p.scale.set(1.6, 1.42, 1.6); p.position.set(dx, GY, -0.5); g.add(p); }
    const b = new THREE.Mesh(flagGeo, flag(text, true, true)); b.scale.set(1.1, 0.8, 1); b.position.set(0, 1.12, -0.5); b.rotation.x = -0.45; g.add(b);
  };
  const board = (g, text) => { const p = new THREE.Mesh(stick, stickMat), b = new THREE.Mesh(flagGeo, flag(text, true, true)); p.scale.y = 0.26; p.position.set(0, GY, 0.66); b.scale.set(0.84, 0.84, 1); b.position.set(0, 0.2, 0.68); b.rotation.x = -0.7; g.add(p, b); };

  /* 評價圓點：牙籤插一顆紙圖釘頭 */
  const pinGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.08, 6).translate(0, 0.04, 0), pinTop = new THREE.CylinderGeometry(0.05, 0.07, 0.07, 6).translate(0, 0.11, 0);
  const pinMat = Object.fromEntries(Object.entries(LOOK().pin).map(([k, c]) => [k, paper({ color: c })]));
  const pin = (good) => { const g = new THREE.Group(), m = pinMat[good === true ? "ok" : good === false ? "bad" : "mid"], p = new THREE.Mesh(stick, stickMat), a = new THREE.Mesh(pinGeo, m), b = new THREE.Mesh(pinTop, m);
    p.scale.y = 0.48; a.position.y = b.position.y = 0.46; p.castShadow = a.castShadow = b.castShadow = true; g.add(p, a, b); return g; };

  /* 骰子：摺紙立方體。每面有摺邊的淡線，點數像蓋上去的印章（1 點是印章紅）。材質順序 +x −x +y −y +z −z，對應點數 3 4 1 6 2 5 */
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), [3, 4, 1, 6, 2, 5].map((v) => paper({ fog: false, flatShading: false, map: tex(192, 192, (c, n) => {
    c.drawImage(grain.image, 0, 0, n, n); c.globalCompositeOperation = "multiply"; c.fillStyle = "#FFFDF6"; c.fillRect(0, 0, n, n); c.globalCompositeOperation = "source-over";
    c.strokeStyle = "rgba(120,100,70,.28)"; c.lineWidth = 2; c.strokeRect(9, 9, n - 18, n - 18);
    for (const [px, py] of PIPS[v]) { const x = n / 2 + px * 44, y = n / 2 + py * 44, r = v === 1 ? 28 : 17; c.fillStyle = v === 1 ? "#C2372B" : "#1D2A33"; c.globalAlpha = 0.92; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.globalAlpha = 1; c.fillStyle = "rgba(255,253,246,.35)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + (rnd() - 0.5) * r * 1.4, y + (rnd() - 0.5) * r * 1.4, 1.5 + rnd() * 2, 0, 7); c.fill(); } }
  }) })));
  const UP = { 1: [0, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2], 6: [Math.PI, 0] };

  /* 金幣：金色紙剪的圓片 */
  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.022, 16), coinMat = paper({ color: 0xe3b341, emissive: 0x6a4c00, emissiveIntensity: 0.35 });

  return { heaven, top, tile, link, post, arch, board, pin, die, UP, town: makeTown(), coin: () => new THREE.Mesh(coinGeo, coinMat), sky,
    glow(v) { glow = v; for (const m of faces) m.emissiveIntensity = v; } };

  /* 地面、水面、景物與天氣 */
  function makeTown() {
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0),
      cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0),
      cyl = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0),
      gem = (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
      roof = (w, h, d) => new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 0.5, 0).scale(w / 1.732, h / 1.5, d),
      tri = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }); };
    function merge(parts) {
      const Q = [], K = [], col = new THREE.Color();
      for (const [geo, hex, x = 0, y = 0, z = 0, turn] of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo; if (turn) { if (turn[0]) g.rotateX(turn[0]); if (turn[1]) g.rotateY(turn[1]); if (turn[2]) g.rotateZ(turn[2]); } g.translate(x, y, z);
        const p = g.attributes.position.array; col.setHex(hex); for (const v of p) Q.push(v); for (let i = 0; i < p.length / 3; i++) K.push(col.r, col.g, col.b);
      }
      const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(Q, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); out.computeVertexNormals(); return out;
    }
    const trunk = (h, c = P.wood) => [cyl(0.04, 0.06, h, 5), c];
    const pine = (a, b, cap) => [trunk(0.16), [cone(0.32, 0.4), a, 0, 0.12], [cone(0.25, 0.36), b, 0, 0.34], [cone(0.17, 0.3), a, 0, 0.56], ...(cap ? [[cone(0.19, 0.12), P.snow, 0, 0.42], [cone(0.13, 0.11), P.snow, 0, 0.62], [cone(0.08, 0.14), P.snow, 0, 0.74]] : [])];
    const house = (wall, rf) => [[box(0.6, 0.32, 0.48), wall], [roof(0.74, 0.28, 0.58), rf, 0, 0.32], [box(0.12, 0.2, 0.02), P.dark, 0.1, 0, 0.245], [box(0.13, 0.11, 0.02), P.warm, -0.15, 0.13, 0.245], [box(0.08, 0.2, 0.08), P.dark, 0.2, 0.42, -0.08]];
    const stripes = (w, y, z, d, n, a, b, tilt = 0) => Array.from({ length: n }, (_, i) => [box(w / n, 0.025, d), i % 2 ? a : b, -w / 2 + (w / n) * (i + 0.5), y, z, [tilt, 0, 0]]);
    const KIT = {
      // 通用
      tree: () => [trunk(0.3), [gem(0.26), P.leaf, 0, 0.5], [gem(0.18), P.leaf2, 0.14, 0.42, 0.1]], bush: () => [[gem(0.16), P.leaf, 0, 0.1], [gem(0.11), P.leaf2, 0.14, 0.07, 0.05]],
      house: () => house(0xe9dfca, P.red), rock: () => [[gem(0.13), P.stone, 0, 0.06]], crate: () => [[box(0.26, 0.16, 0.2), P.kraft], [box(0.27, 0.03, 0.21), P.wood, 0, 0.07]],
      // 果園
      fruit: () => [trunk(0.3), [gem(0.27), P.leaf, 0, 0.5], [gem(0.17), P.leaf2, 0.15, 0.42, 0.1], ...[[0.2, 0.52, 0.16], [-0.18, 0.46, 0.18], [0.03, 0.62, 0.24], [0.1, 0.38, 0.24]].map(([x, y, z]) => [gem(0.045), P.red, x, y, z])],
      fruitS: () => [trunk(0.18), [gem(0.18), P.leaf2, 0, 0.32], ...[[0.12, 0.34, 0.1], [-0.1, 0.3, 0.12]].map(([x, y, z]) => [gem(0.035), P.mustard, x, y, z])],
      barn: () => [[box(0.64, 0.36, 0.5), 0xb5574a], [roof(0.8, 0.3, 0.58), 0x7a4038, 0, 0.36], [box(0.22, 0.24, 0.02), P.paper, 0, 0, 0.255], [box(0.03, 0.24, 0.025), 0xb5574a, 0, 0, 0.26, [0, 0, 0.7]]],
      hay: () => [[new THREE.CylinderGeometry(0.15, 0.15, 0.26, 7).rotateZ(Math.PI / 2), P.straw, 0, 0.15], [new THREE.CylinderGeometry(0.155, 0.155, 0.03, 7).rotateZ(Math.PI / 2), 0xb08c3a, 0, 0.15]],
      // 大學城
      hall: () => [[box(0.78, 0.42, 0.42), 0xc2775c], [box(0.84, 0.04, 0.48), P.paper, 0, 0.42], [roof(0.4, 0.16, 0.48), P.paper, 0, 0.46], ...[-0.27, -0.13, 0.13, 0.27].map((x) => [box(0.07, 0.18, 0.02), P.warm, x, 0.13, 0.215]), [box(0.13, 0.22, 0.025), P.dark, 0, 0, 0.215]],
      clock: () => [[box(0.26, 0.9, 0.26), 0xc2775c], [box(0.3, 0.04, 0.3), P.paper, 0, 0.9], [cone(0.2, 0.3, 4), P.navy, 0, 0.94, 0, [0, Math.PI / 4, 0]], [cyl(0.08, 0.08, 0.02, 10), P.paper, 0, 0.7, 0.135, [Math.PI / 2, 0, 0]]],
      bench: () => [[box(0.36, 0.03, 0.12), P.kraft, 0, 0.1], [box(0.36, 0.09, 0.02), P.kraft, 0, 0.16, -0.06], [box(0.03, 0.1, 0.1), P.ink, -0.13], [box(0.03, 0.1, 0.1), P.ink, 0.13]],
      lamp: () => [[cyl(0.014, 0.022, 0.38, 4), P.ink], [cone(0.07, 0.06, 4), P.ink, 0, 0.38, 0, [0, Math.PI / 4, 0]], [box(0.06, 0.05, 0.06), P.warm, 0, 0.34]],
      // 郊區
      car: () => [[box(0.5, 0.12, 0.26), P.red, 0, 0.05], [box(0.26, 0.1, 0.22), 0xdbe4e6, -0.02, 0.17], ...[[-0.15, 0.13], [0.15, 0.13], [-0.15, -0.13], [0.15, -0.13]].map(([x, z]) => [new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6).rotateX(Math.PI / 2), P.ink, x, 0.055, z])],
      mailbox: () => [[cyl(0.016, 0.016, 0.2, 4), P.wood], [box(0.1, 0.1, 0.17), P.navy, 0, 0.2], [box(0.012, 0.06, 0.04), P.red, 0.056, 0.26, 0.04]],
      // 河岸
      willow: () => [trunk(0.4), [gem(0.24), 0x8aae6a, 0, 0.54], ...Array.from({ length: 8 }, (_, i) => [box(0.05, 0.32, 0.015), i % 2 ? 0x9cbd7c : 0x7ca05e, Math.cos(i * 0.785) * 0.22, 0.2, Math.sin(i * 0.785) * 0.22, [0, -i * 0.785 + Math.PI / 2, 0]])],
      reed: () => Array.from({ length: 5 }, (_, i) => [cone(0.018, 0.24 + (i % 3) * 0.06, 3), i % 2 ? 0x8a9a5a : 0xa3a96a, (i - 2) * 0.045, 0, (i % 2) * 0.04]),
      boat: () => [[roof(0.2, 0.08, 0.5), P.wood, 0, 0, 0, [0, Math.PI / 2, Math.PI]], [box(0.14, 0.012, 0.36), P.kraft, 0, -0.005, 0, [0, Math.PI / 2, 0]]],
      // 摩天大樓：紙盒高樓，窗戶是一條條印上去的色帶
      tower: () => [[box(0.48, 1, 0.48), 0xbfc8d6], ...[0.18, 0.36, 0.54, 0.72].flatMap((y) => [[box(0.49, 0.06, 0.4), 0x8b9bb4, 0, y], [box(0.4, 0.06, 0.49), 0x8b9bb4, 0, y]]), [box(0.2, 0.08, 0.2), P.ink, 0, 1]],
      taxi: () => [[box(0.5, 0.12, 0.26), P.mustard, 0, 0.05], [box(0.26, 0.1, 0.22), 0xdbe4e6, -0.02, 0.17], [box(0.08, 0.04, 0.05), P.paper, 0, 0.27], ...[[-0.15, 0.13], [0.15, 0.13], [-0.15, -0.13], [0.15, -0.13]].map(([x, z]) => [new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6).rotateX(Math.PI / 2), P.ink, x, 0.055, z])],
      // 港口
      stack: () => [[0, 0, 0, P.red], [0.2, 0.03, 0, P.navy], [0, 0, 0.3, P.mustard], [0.4, -0.02, 0, P.teal]].flatMap(([y, x, z, c]) => [[box(0.64, 0.2, 0.26), c, x, y, z], ...[-0.2, 0, 0.2].map((dx) => [box(0.02, 0.2, 0.265), new THREE.Color(c).multiplyScalar(0.8).getHex(), x + dx, y, z])]),
      box: () => [[box(0.64, 0.2, 0.26), P.navy], ...[-0.2, 0, 0.2].map((dx) => [box(0.02, 0.2, 0.265), 0x24384f, dx])],
      crane: () => [...[-0.2, 0.2].flatMap((x) => [[box(0.05, 0.9, 0.05), P.orange, x, 0, 0.16], [box(0.05, 0.9, 0.05), P.orange, x, 0, -0.16]]), [box(0.48, 0.06, 0.38), P.orange, 0, 0.6], [box(1.1, 0.06, 0.1), 0xeaa25e, 0.2, 0.9], [box(0.16, 0.13, 0.16), P.paper, 0, 0.74], [box(0.012, 0.3, 0.012), P.ink, 0.62, 0.6]],
      bollard: () => [[cyl(0.05, 0.06, 0.12, 6), P.ink], [cyl(0.07, 0.07, 0.025, 6), P.ink, 0, 0.12]],
      ship: () => [[box(1.1, 0.16, 0.34), P.red], [box(1.1, 0.03, 0.34), P.paper, 0, 0.16], [box(0.24, 0.22, 0.26), P.paper, -0.36, 0.19], [box(0.06, 0.1, 0.06), P.ink, -0.36, 0.41], ...[[-0.06, P.navy], [0.18, P.mustard], [0.4, P.teal]].map(([x, c]) => [box(0.2, 0.12, 0.26), c, x, 0.19])],
      // 科技園區
      lab: () => [[box(0.72, 0.4, 0.48), 0xb4d2d8], [box(0.78, 0.04, 0.54), P.paper, 0, 0.4], [box(0.78, 0.035, 0.54), P.paper, 0, 0.2], [box(0.3, 0.18, 0.3), 0xc9e0e4, 0.12, 0.44], [box(0.34, 0.03, 0.34), P.paper, 0.12, 0.62]],
      dish: () => [[cyl(0.05, 0.08, 0.38, 5), P.paper], [new THREE.ConeGeometry(0.26, 0.12, 8, 1, true).rotateX(Math.PI).translate(0, 0.06, 0), 0xe6ecec, 0, 0.42, 0, [-0.6, 0, 0]], [cyl(0.012, 0.012, 0.16, 4), P.ink, 0, 0.42, 0.04, [-0.6, 0, 0]]],
      solar: () => [[cyl(0.015, 0.015, 0.12, 4), P.ink], [box(0.36, 0.02, 0.22), P.navy, 0, 0.12, 0, [-0.5, 0, 0]], [box(0.37, 0.022, 0.012), P.paper, 0, 0.12, 0, [-0.5, 0, 0]]],
      // 溫泉
      peak: () => [[cone(0.62, 0.95, 5), 0x7f907c], [cone(0.27, 0.4, 5), P.snow, 0, 0.56]],
      ryokan: () => [[box(0.64, 0.26, 0.44), 0xebe0c8], [cone(0.54, 0.18, 4), P.ink, 0, 0.26, 0, [0, Math.PI / 4, 0]], [box(0.38, 0.18, 0.28), 0xebe0c8, 0, 0.36], [cone(0.36, 0.16, 4), P.ink, 0, 0.53, 0, [0, Math.PI / 4, 0]], [box(0.16, 0.16, 0.02), P.wood, 0, 0, 0.225]],
      pine: () => pine(P.pine, P.pine2), pineS: () => pine(P.pine, P.pine2),
      pool: () => [[cyl(0.26, 0.26, 0.03, 8), 0x9fd0d4], ...Array.from({ length: 8 }, (_, i) => [gem(0.07), i % 2 ? P.stone : 0xb9bdb7, Math.cos(i * 0.785) * 0.28, 0.03, Math.sin(i * 0.785) * 0.28])],
      // 楓林
      maple: () => [trunk(0.32), [gem(0.27), 0xd2643a, 0, 0.5], [gem(0.18), 0xe39a3e, 0.15, 0.42, 0.1], [gem(0.16), 0xc0502e, -0.15, 0.45, -0.05]],
      mapleS: () => [trunk(0.18), [gem(0.18), 0xe39a3e, 0, 0.32], [gem(0.12), 0xd2643a, 0.1, 0.28, 0.06]],
      cabin: () => house(P.kraft, P.dark),
      // 海邊
      palm: () => [...[0, 1, 2, 3].map((i) => [cyl(0.045, 0.055, 0.19, 5), i % 2 ? P.kraft : P.wood, i * 0.025, i * 0.18]),
        ...Array.from({ length: 6 }, (_, i) => [new THREE.ConeGeometry(0.08, 0.48, 3).translate(0, 0.24, 0).scale(1, 1, 0.25).rotateZ(-1.9).rotateY((i * Math.PI * 2) / 6), i % 2 ? P.leaf : P.leaf2, 0.1, 0.74])],
      hut: () => [[box(0.46, 0.26, 0.4), 0xefe6d2], [cone(0.42, 0.3, 4), P.straw, 0, 0.26, 0, [0, Math.PI / 4]], [box(0.12, 0.18, 0.02), P.teal, 0, 0, 0.205]],
      umbrella: () => [[cyl(0.012, 0.012, 0.34, 4), P.paper], [cone(0.27, 0.12, 8), P.red, 0, 0.28], [cone(0.12, 0.07, 8), P.paper, 0, 0.36]],
      surf: () => [[cyl(0.1, 0.1, 0.022, 8).scale(0.8, 1, 2.4), P.mustard, 0, 0.01], [box(0.02, 0.01, 0.42), P.red, 0, 0.03]],
      buoy: () => [[cyl(0.1, 0.13, 0.1, 6), P.red], [cyl(0.03, 0.05, 0.16, 5), P.paper, 0, 0.1]],
      sail: () => [[roof(0.24, 0.1, 0.6), P.paper, 0, 0, 0, [0, Math.PI / 2, Math.PI]], [cyl(0.01, 0.01, 0.62, 4), P.wood], [tri(0.32, 0.5), P.paper, 0.01, 0.1, 0], [tri(0.18, 0.32), P.rose, -0.01, 0.1, 0, [0, Math.PI, 0]]],
      // 夜市
      shop: () => [[box(0.62, 0.5, 0.44), 0xd9b893], [box(0.68, 0.04, 0.5), P.dark, 0, 0.5], [roof(0.66, 0.16, 0.48), 0x7b4a3a, 0, 0.54], [box(0.5, 0.15, 0.02), P.warm, 0, 0.05, 0.225],
        ...stripes(0.62, 0.25, 0.29, 0.16, 6, P.red, P.paper, 0.35), [box(0.34, 0.09, 0.02), P.navy, 0, 0.36, 0.225]],
      lantern: () => [[cyl(0.014, 0.014, 0.62, 4), P.dark], [box(0.26, 0.016, 0.016), P.dark, 0.1, 0.6], [cyl(0.075, 0.075, 0.12, 6), P.red, 0.2, 0.42], [cone(0.075, 0.05, 6), P.dark, 0.2, 0.54], [cone(0.075, 0.05, 6), P.dark, 0.2, 0.42, 0, [Math.PI, 0, 0]], [cyl(0.02, 0.02, 0.05, 4), P.mustard, 0.2, 0.32]],
      lanternS: () => [[cyl(0.012, 0.012, 0.3, 4), P.dark], [cyl(0.06, 0.06, 0.1, 6), P.red, 0, 0.3], [cone(0.06, 0.04, 6), P.dark, 0, 0.4], [cyl(0.016, 0.016, 0.04, 4), P.mustard, 0, 0.26]],
      stall: () => [[box(0.44, 0.14, 0.24), P.kraft], [box(0.4, 0.04, 0.2), P.warm, 0, 0.14], ...[-0.2, 0.2].flatMap((x) => [[cyl(0.012, 0.012, 0.36, 4), P.dark, x, 0, 0.1], [cyl(0.012, 0.012, 0.36, 4), P.dark, x, 0, -0.1]]), ...stripes(0.48, 0.36, 0.02, 0.3, 5, P.red, P.paper, 0.18)],
      // 雪地
      snowpine: () => pine(P.pine, P.pine2, true), snowpineS: () => pine(P.pine, P.pine2, true),
      snowcabin: () => [...house(P.wood, P.snow), [box(0.64, 0.03, 0.52), P.snow, 0, 0.3]], snowrock: () => [[gem(0.14), P.stone, 0, 0.05], [gem(0.11).scale(1, 0.45, 1), P.snow, 0, 0.12]],
      snowman: () => [[gem(0.14, 1), P.snow, 0, 0.12], [gem(0.095, 1), P.snow, 0, 0.32], [cone(0.02, 0.1, 4), P.orange, 0, 0.32, 0.08, [Math.PI / 2, 0, 0]], [cyl(0.09, 0.09, 0.02, 6), P.ink, 0, 0.4], [cyl(0.055, 0.055, 0.1, 6), P.ink, 0, 0.41], [box(0.2, 0.03, 0.03), P.red, 0, 0.22, 0.05]],
    };
    const TALL = { lantern: [1.25, 1.5], shop: [1, 1.25], tower: [0.8, 1.9], stack: [1, 1.15], crane: [1, 1.3], clock: [0.9, 1.1], peak: [0.8, 1.5] };
    const FACE = new Set(["hut", "shop", "stall", "house", "snowcabin", "snowman", "lantern", "lanternS", "umbrella", "barn", "hall", "clock", "bench", "lab", "solar", "dish", "ryokan", "cabin", "stack", "box", "crane", "tower"]);  // 有正面的：朝向鏡頭，只小幅轉動
    const geos = {}, geo = (k) => (geos[k] ||= merge(KIT[k]())), paint = paper({ vertexColors: true, side: THREE.DoubleSide });
    const pick = (w, r) => { let t = r * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((t -= w[k]) < 0) return k; return Object.keys(w)[0]; };
    const worldUV = (g, s) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); return g; };

    /** 放一個階段的地面、水面與景物（亂數用法和軟糖版一樣：每格固定用 7 個，同一局重開長得一樣）。 */
    function lay({ id, rows, z0, z1, used, rr }) {
      const S = SCENES[id] || SCENES.suburb, out = [], trash = [], put = {}, side = S.water ? (rr() < 0.5 ? -1 : 1) : 0;
      const ground = (g, c, y) => { const m = paper({ color: c, map: grain, flatShading: false }); trash.push(g, m); const o = new THREE.Mesh(g, m); o.position.y = y; o.userData.flat = true; out.push(o); return o; };
      ground(worldUV(new THREE.PlaneGeometry(60, z0 - z1).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2), 3), S.ground, GY);
      if (z0 < 8) {  // 和前一個階段的交界：一條鋸齒邊，像這張色紙疊在上一張上面
        const s = new THREE.Shape(); s.moveTo(-30, 0); for (let x = -30; x < 30; x += 0.3) { s.lineTo(x + 0.15, -0.09); s.lineTo(x + 0.3, 0); } s.lineTo(30, 0.05); s.lineTo(-30, 0.05);
        const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        ground(g.translate(0, 0, z0 + 0.04), new THREE.Color(S.ground).multiplyScalar(0.82).getHex(), GY + 0.003);
      }
      const shore = 2.85 * STEP;
      if (side) {  // 水面：一張邊緣剪成波浪的藍紙，上面幾道淺色的浪
        const s = new THREE.Shape(), d = z0 - z1, wave = (t) => Math.sin(t * 2.3) * 0.12 + Math.sin(t * 0.7) * 0.08;
        s.moveTo(27, -z0); s.lineTo(27, -z1); for (let t = 0; t <= d; t += 0.25) s.lineTo(wave(-z1 - t), -z1 - t); s.closePath();
        const g = new THREE.ShapeGeometry(s, 4).rotateX(-Math.PI / 2);
        if (side < 0) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; }  // 鏡像後把三角形的方向翻回來，正面才朝上
        g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); worldUV(g, 3);
        ground(g.translate(side * shore, 0, 0), S.water, GY + 0.006);
        const lines = []; for (let z = z1 + 0.5; z < z0 - 0.5; z += 1.1) for (let i = 0; i < 4; i++) { const h = Math.abs(Math.sin(z * 12.9898 + i * 78.233) * 43758.5453) % 1; lines.push([side * (shore + 0.8 + i * 1.6 + h * 0.8), z + h * 0.6]); }
        const m = paper({ color: new THREE.Color(S.water).lerp(new THREE.Color(0xffffff), 0.45) }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.006, 0.04), m, lines.length), T = new THREE.Matrix4(); trash.push(m, im.geometry, im);
        lines.forEach(([x, z], i) => im.setMatrixAt(i, T.makeTranslation(x, GY + 0.012, z))); im.userData.flat = true; out.push(im);
      }
      for (let y = rows[0]; y <= rows[1]; y++) for (let x = -5; x <= 9; x++) {
        const a = rr(), b = rr(), c = rr(), d = rr(), e = rr(), f = rr(), g = rr();
        if (used.has([x, y] + "")) continue;
        const inside = x >= 0 && x <= 4, wet = side && (side > 0 ? x >= 5 : x <= -1), front = used.has([x, y + 1] + "");
        if (a > (inside ? 0.45 : wet ? 0.22 : 0.78)) continue;
        const w = wet ? S.float : inside || front ? S.low : S.tall; if (!w) continue;
        const k = pick(w, b), [h0, h1] = TALL[k] || [0.85, 1.2];
        (put[k] ||= []).push({ x: (x - 2 + (c - 0.5) * 0.3) * STEP, z: -(y + (d - 0.5) * 0.3) * STEP, s: 0.88 + e * 0.3, h: h0 + f * (h1 - h0), rot: FACE.has(k) ? (g - 0.5) * 0.5 : g * 6.28, c: Math.floor(g * 3) });
      }
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
      for (const k in put) {
        const im = new THREE.InstancedMesh(geo(k), paint, put[k].length); trash.push(im);
        put[k].forEach((o, i) => { q.setFromAxisAngle(up, o.rot); M.compose(new THREE.Vector3(o.x, GY, o.z), q, new THREE.Vector3(o.s, o.s * o.h, o.s)); im.setMatrixAt(i, M); im.setColorAt(i, col.setHex([0xffffff, 0xf4efe6, 0xe8edee][o.c])); });
        im.castShadow = im.receiveShadow = true; out.push(im);
      }
      return { out, trash };
    }

    /* 天氣：紙屑。雨是細長的藍紙條、雪是白紙圓點、落葉和花瓣是會翻轉的彩色紙片、螢火蟲是黃紙點 */
    const WX = { rain: { n: 170, v: 7, c: [0x9fb7c9, 0xb8cad6], w: 0.022, h: 0.26, o: 0.85 }, snow: { n: 200, v: 0.8, c: [0xffffff], w: 0.07, h: 0.07, round: true, sway: 0.5 },
      leaf: { n: 70, v: 0.75, c: [0xd9733a, 0xe0a33c, 0xb5502c], w: 0.12, h: 0.08, sway: 0.9, spin: true }, petal: { n: 80, v: 0.55, c: [0xf2b8c6, 0xfbe3ea, 0xe89aae], w: 0.09, h: 0.07, sway: 0.8, spin: true },
      firefly: { n: 46, v: 0, c: [0xf5e08a], w: 0.06, h: 0.06, round: true } };
    const BW = 11, BH = 7, made = {}, sky = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let now = "", t = 0;
    function weather(k) {
      if (k === now) return; now = k; sky.clear(); if (!k) return;
      const w = WX[k]; made[k] ||= (() => {
        const g = w.round ? new THREE.CircleGeometry(0.5, 7) : new THREE.PlaneGeometry(1, 1), m = new THREE.InstancedMesh(g, basic({ side: THREE.DoubleSide, transparent: w.o < 1, opacity: w.o || 1 }), w.n), col = new THREE.Color();
        const base = Array.from({ length: w.n }, (_, i) => { m.setColorAt(i, col.setHex(w.c[i % w.c.length])); return [Math.random() * BW, Math.random() * BH, Math.random() * BW, Math.random() * 6.28]; });
        m.frustumCulled = false; return { m, base, w };
      })();
      sky.add(made[k].m);
    }
    function step(dt, c) {
      if (!now) return; t += dt / 1000; const { m, base, w } = made[now], wrap = (x, n) => ((x % n) + n) % n;
      base.forEach(([x, y, z, a], i) => {
        const X = c.x - BW / 2 + wrap(x - c.x + (w.sway ? Math.sin(t * 0.9 + a) * w.sway : 0), BW), Z = c.z - BW / 2 + wrap(z - c.z + (w.sway ? Math.cos(t * 0.7 + a) * w.sway * 0.6 : 0), BW), Y = w.v ? wrap(y - t * w.v, BH) : 0.3 + (y / BH) * 1.5 + Math.sin(t * 1.3 + a) * 0.2;
        q.setFromEuler(w.spin ? e.set(t * 2.1 + a, a, t * 1.3 + a * 2) : e.set(-0.6, 0, w.v > 2 ? 0.12 : 0));
        M.compose(v.set(X, Y, Z), q, sc.set(w.w, w.h, 1)); m.setMatrixAt(i, M);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    return { lay, sky, weather, step, on: () => !!now };
  }
}

// 產業鏈尋寶的 3D 桌面（three.js）：只負責「畫」，不碰規則與流程。
// 做法：DOM 的市場卡與研究點格子照常排版、照常接點擊（只是變透明），這裡把每個 DOM 格子的螢幕位置反投影到桌面，
// 在同一個位置放一張有厚度的 3D 索引卡／一疊研究點籌碼。所以點擊、教學高亮、螢幕閱讀器、飛行動畫都不用改。
// 卡面用 canvas 2D 照 hunt.html 的卡片版型重畫（同字級），換牌時翻面。沒有 WebGL 或「減少動態」時不載入本檔（hunt.js 決定）。
import * as THREE from "three";

const INK = "#1F2A44", INK2 = "#5A6378", OK = "#2E7D32", BAD = "#B3261E", FONT = `-apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
const TILT = 0.52;   // 鏡頭偏離垂直的角度（弧度，約 30°）：看得到卡片厚度與桌框，遠排的字只縮一點
const FOV = 30;
const BRASS = "#C9A35B";

/**
 * @param {{ canvas: HTMLCanvasElement, cards: () => {el: Element, v: object}[], hand: () => {el: Element, v: object}[],
 *           area: () => Element[], shape: Record<string,string>, colors: Record<string,[string,string]>, tok: Record<string,string> }} o
 */
export function mount3d(o) {
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const dpr = Math.min(2, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);

  // 光：半球光打底、一盞左上方的平行光投影子
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfbd, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  // 地面：只收影子（透明），底下透出 body 的方格紙
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // 桌墊：木框＋方格紙面，墊在市場和研究點下面
  const matTex = new THREE.CanvasTexture(document.createElement("canvas"));
  const board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [
    lam({ color: 0xb8862e }), lam({ color: 0xb8862e }), lam({ map: matTex }), lam({ color: 0x8a6420 }), lam({ color: 0xb8862e }), lam({ color: 0xb8862e }),
  ]);
  board.receiveShadow = true; scene.add(board);

  const cardGeo = new THREE.BoxGeometry(1, 1, 1), edge = lam({ color: 0xe6dcc6 }), under = lam({ color: 0xd9cdb3 });
  const cards = [], chips = [], trays = [];
  const chipGeo = new THREE.CylinderGeometry(0.93, 1, 1, 40);  // 上緣略小＝斜邊，比較像硬幣

  function lam(p) { return new THREE.MeshLambertMaterial(p); }

  // ── 座標：螢幕 px → 桌面（y=0 平面）上的點 ──
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const W = () => o.canvas.clientWidth || innerWidth, H = () => o.canvas.clientHeight || innerHeight;
  /** 螢幕 px → 高度 y=lv 的水平面上的點（投到物件頂面的高度，頂面才會剛好疊在 DOM 格子上） */
  function toTable(x, y, lv = 0) {
    ray.setFromCamera(new THREE.Vector2((x / W()) * 2 - 1, -(y / H()) * 2 + 1), cam);
    plane.constant = -lv;
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : new THREE.Vector3();
  }
  /** DOM 方框 → 桌面上的中心、寬、深（取上下兩邊的平均寬，讓卡面大致蓋住 DOM 的點擊範圍） */
  function rectOn(r, lv = 0) {
    const tl = toTable(r.left, r.top, lv), tr = toTable(r.right, r.top, lv), bl = toTable(r.left, r.bottom, lv), br = toTable(r.right, r.bottom, lv);
    return { c: tl.clone().add(tr).add(bl).add(br).multiplyScalar(0.25), w: (tr.x - tl.x + br.x - bl.x) / 2, d: (bl.z - tl.z + br.z - tr.z) / 2 };
  }
  function layoutCamera() {
    const w = W(), h = H();
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // 距離讓桌面中央 1 單位 ≈ 1 px，鏡頭往後傾 TILT
    const dist = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    cam.position.set(w / 2, dist * Math.cos(TILT), h / 2 + dist * Math.sin(TILT));
    cam.lookAt(w / 2, 0, h / 2);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    ground.scale.set(w * 3, h * 3, 1); ground.position.set(w / 2, 0, h / 2);
    sun.position.set(w * 0.2, 900, -h * 0.2); sun.target.position.set(w / 2, 0, h / 2);
    const s = sun.shadow.camera; s.left = -w; s.right = w; s.top = h; s.bottom = -h; s.near = 1; s.far = 3000; s.updateProjectionMatrix();
  }

  // ── 畫圖小工具（canvas 2D）──
  const shapes = {};
  function shapeOf(k) {
    if (shapes[k]) return shapes[k];
    const list = [], svg = o.shape[k];
    for (const m of svg.matchAll(/<(path|rect)([^>]*)\/>/g)) {
      const a = Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
      let p;
      if (m[1] === "path") p = new Path2D(a.d);
      else { p = new Path2D(); p.roundRect(+a.x, +a.y, +a.width, +a.height, +(a.rx || 0)); }
      list.push({ p, fill: a.fill !== "none" });
    }
    return (shapes[k] = list);
  }
  function drawIcon(g, k, x, y, size, letter = false) {
    g.save(); g.translate(x, y); g.scale(size / 24, size / 24);
    g.lineJoin = "round"; g.lineWidth = 1.5; g.strokeStyle = INK; g.fillStyle = o.colors[k][0];
    for (const s of shapeOf(k)) { if (s.fill) g.fill(s.p); g.stroke(s.p); }
    if (letter) { g.fillStyle = o.colors[k][1]; g.font = `700 9.5px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.tok[k][0], k === "cons" ? 10 : 12, { semi: 10.5, fin: 15.5, mat: 15.5 }[k] || 12); }
    g.restore();
  }
  const K = () => o.scale?.() || 1;  // 桌機放大倍率（#ht-zoom 的 CSS zoom）
  function canvasFor(w, h, s = Math.min(3, dpr * 1.5)) {
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(w * s)); c.height = Math.max(2, Math.round(h * s));
    const g = c.getContext("2d"); g.scale(s, s);
    return [c, g];
  }
  function texOf(c) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }
  const mix = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(v * a + 255 * (1 - a)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  /** 卡面（照 hunt.html .ht-card 的版型與字級） */
  function cardFace(v, w, h) {
    const [c, g] = canvasFor(w, h), k = K();
    g.scale(k, k); w /= k; h /= k;  // 之後都用原本（未放大）的版型座標
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    if (v.empty) {
      g.setLineDash([4, 3]); g.strokeStyle = INK2; g.lineWidth = 1.5; g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = INK2; g.font = `12px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("已經沒牌", w / 2, h / 2);
      return c;
    }
    g.fillStyle = mix(v.band, 0.16); g.fillRect(0, 0, w, 20);
    g.strokeStyle = v.can ? OK : INK; g.lineWidth = v.can ? 3 : 1.5; g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    // 標頭：產業圖示、產業・級別、題、✓可買
    drawIcon(g, v.ind, 6, 3.5, 14);
    g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = INK2; g.font = `700 10.5px ${FONT}`;
    let x = 23; g.fillText(v.head, x, 11); x += g.measureText(v.head).width + 4;
    if (v.quiz) { g.font = `10px ${FONT}`; const tw = g.measureText("題").width + 4; g.strokeStyle = INK2; g.lineWidth = 1; g.strokeRect(x, 4.5, tw, 13); g.fillText("題", x + 2, 11.5); }
    if (v.can) { g.textAlign = "right"; g.fillStyle = OK; g.font = `700 10.5px ${FONT}`; g.fillText("✓可買", w - 6, 11); g.textAlign = "left"; }
    // 公司名
    g.fillStyle = INK; g.font = `700 14px ${FONT}`; g.textBaseline = "alphabetic"; g.fillText(v.name, 6, 39, w - 12);
    // 成本：圖示＋實付（有折扣時原價小字劃掉；折到 0 寫「免」），一行最多三個
    const rows = Math.ceil(v.cost.length / 3), row0 = h - 24 - rows * 17;
    v.cost.forEach(([k, n, strike], i) => {
      const cx = 6 + (i % 3) * ((w - 10) / 3), cy = row0 + Math.floor(i / 3) * 17;
      drawIcon(g, k, cx, cy, 15);
      g.fillStyle = INK; g.font = `800 13px ${FONT}`; g.textBaseline = "middle";
      const t = strike != null && n === 0 ? "免" : String(n); g.fillText(t, cx + 16, cy + 8);
      if (strike != null) { const tx = cx + 17 + g.measureText(t).width; g.globalAlpha = 0.6; g.font = `10px ${FONT}`; g.fillText(strike, tx, cy + 9); g.fillRect(tx, cy + 9, g.measureText(String(strike)).width, 1); g.globalAlpha = 1; }
    });
    // 底：諧音改編、分數印章
    g.fillStyle = INK2; g.font = `9px ${FONT}`; g.textBaseline = "alphabetic"; g.fillText("諧音改編", 6, h - 7);
    const pt = `${v.pts}分`; g.font = `800 12px ${FONT}`;
    const pw = g.measureText(pt).width + (v.up ? 14 : 0) + 9, px = w - pw - 6, py = h - 21;
    g.save(); g.translate(px + pw / 2, py + 8); g.rotate(-4 * Math.PI / 180); g.translate(-pw / 2, -8);
    g.fillStyle = "#fff"; g.strokeStyle = v.up ? BAD : INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(0, 0, pw, 16, 5); g.fill(); g.stroke();
    g.fillStyle = v.up ? BAD : INK; g.textBaseline = "middle"; g.fillText(pt, 4.5, 8.5);
    if (v.up) { g.font = `9px ${FONT}`; g.fillText(`+${v.up}`, pw - 14, 9); }
    g.restore();
    return c;
  }
  /** 研究點格子的紙托：數量與「折+N」（籌碼另外疊在上面） */
  function trayFace(v, w, h) {
    const [c, g] = canvasFor(w, h), k = K();
    g.scale(k, k); w /= k; h /= k;
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    if (!v.n) { g.globalAlpha = 0.5; drawIcon(g, v.k, w / 2 - 11, 4, 22, true); g.globalAlpha = 1; }  // 0 個：淡淡的圖示（有籌碼時籌碼疊在這裡）
    g.textAlign = "center"; g.fillStyle = INK; g.font = `800 17px ${FONT}`; g.textBaseline = "alphabetic"; g.fillText(String(v.n), w / 2, h - 5);
    if (v.d) {  // 折扣小徽章（右上角）：持有這產業幾家，買這產業就少付幾個
      const r = 8.5, x = w - r - 2, y = r + 2;
      g.fillStyle = BRASS; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.font = `800 10.5px ${FONT}`; g.textBaseline = "middle"; g.fillText(`−${v.d}`, x, y + 0.5);
    }
    return c;
  }
  /** 牌堆頂面（卡背）：方格紙＋等級＋剩幾張 */
  function deckFace(v, w, h) {
    const [c, g] = canvasFor(w, h), k = K();
    g.scale(k, k); w /= k; h /= k;
    g.fillStyle = "#2E3A5A"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1;
    for (let x = 6; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 6; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = BRASS; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.font = `800 15px ${FONT}`; g.fillText(v.tier, w / 2, h / 2 - 10);
    g.fillStyle = BRASS; g.font = `700 11px ${FONT}`; g.fillText(`剩 ${v.n} 張`, w / 2, h / 2 + 10);
    return c;
  }
  /** 持有公司小卡：左邊產業色條、名稱、分數 */
  function mineFace(v, w, h) {
    const [c, g] = canvasFor(w, h), k = K();
    g.scale(k, k); w /= k; h /= k;
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.fillStyle = v.band; g.fillRect(0, 0, 4, h);
    g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);
    g.fillStyle = INK; g.textBaseline = "middle"; g.font = `700 10px ${FONT}`; g.textAlign = "left"; g.fillText(v.name, 7, h / 2 + 0.5, w - 26);
    g.textAlign = "right"; g.font = `800 10px ${FONT}`; g.fillText(`${v.pts}`, w - 4, h / 2 + 0.5);
    return c;
  }
  function chipTop(k) {
    const [c, g] = canvasFor(64, 64, 2);
    g.fillStyle = o.colors[k][0]; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);  // 外圈邊紋
    g.fillStyle = "#FFFDF7"; g.beginPath(); g.arc(32, 32, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(31,42,68,.35)"; g.lineWidth = 1; g.stroke();
    drawIcon(g, k, 17, 17, 30, true);
    return c;
  }
  function chipSide(k) {
    const [c, g] = canvasFor(256, 32, 1);
    g.fillStyle = o.colors[k][0]; g.fillRect(0, 0, 256, 32);
    g.fillStyle = "rgba(255,255,255,.92)"; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 9, 6, 14, 20);  // 撲克籌碼側邊的白條
    g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, 256, 3); g.fillRect(0, 29, 256, 3);  // 上下緣
    return c;
  }
  const chipMats = {};
  const chipMat = (k) => (chipMats[k] ||= [lam({ map: texOf(chipSide(k)) }), lam({ map: texOf(chipTop(k)) }), lam({ color: new THREE.Color(o.colors[k][0]).multiplyScalar(0.8) })]);

  function matFace(w, h) {
    const [c, g] = canvasFor(w, h, Math.min(2, dpr));  // 桌機整片很大，解析度不用拉到 3
    const F = 9;  // 金框寬
    const rim = g.createLinearGradient(0, 0, w, h); rim.addColorStop(0, "#F0C768"); rim.addColorStop(0.5, "#B8862E"); rim.addColorStop(1, "#E3B450");
    g.fillStyle = rim; g.fillRect(0, 0, w, h);
    const felt = g.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h / 2, Math.max(w, h) * 0.7); felt.addColorStop(0, "#2B4680"); felt.addColorStop(1, "#16254B");
    g.fillStyle = felt; g.fillRect(F, F, w - 2 * F, h - 2 * F);
    g.strokeStyle = "rgba(160,190,255,.07)"; g.lineWidth = 1;  // 淡淡的電路格線，呼應海報
    for (let x = F + 24; x < w - F; x += 24) { g.beginPath(); g.moveTo(x, F); g.lineTo(x, h - F); g.stroke(); }
    for (let y = F + 24; y < h - F; y += 24) { g.beginPath(); g.moveTo(F, y); g.lineTo(w - F, y); g.stroke(); }
    g.strokeStyle = "rgba(255,226,150,.55)"; g.lineWidth = 1; g.strokeRect(F + 4.5, F + 4.5, w - 2 * F - 9, h - 2 * F - 9);
    g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1.5; g.strokeRect(F, F, w - 2 * F, h - 2 * F);
    return c;
  }

  // ── 同步：讀 DOM 位置與狀態 → 擺 3D 物件 ──
  // 每個市場位置一張卡（slot）。換牌時舊牌變成「離場分身」往拿走的人那邊移走，新牌從桌框右外側蓋著飛進來翻開。
  const T = 9;  // 卡片厚度（約 px）
  const CHIP_H = 4.5, CHIP_MAX = 10;
  let raf = 0, hover = null, matKey = "", dealt = false, boardR = 0, payTo = {};
  const ghosts = [], hints = new Map(), piles = [], deckTop = {}, mine = new Map(), foeOwn = new Map(), flyers = [], parts = [], ftrays = [], fchips = [];
  const owned = (who) => (who === "opp" ? foeOwn : mine);
  const payRecent = (who) => payTo[who] && now() - payTo[who].t < 1500;  // hints：卡片 id → "me"／"opp"（被誰拿走），moveFx 在動作前先告訴我們
  const now = () => performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function slotMaterials(top) { return [edge, edge, top, under, edge, edge]; }
  // 新牌：桌機從該排牌堆頂端翻出來；手機（沒有牌堆）從桌框右外側、同一排高度飛進來。途中由背面翻成正面
  function arrive(c, delay, tier) {
    const dk = deckTop[tier];
    c.anim = { t0: now() + delay, dur: 560, from: dk ? dk.clone() : new THREE.Vector3(boardR + c.w * 0.9, 70, c.base.z - 10), ding: true };
  }
  // 舊牌變成離場分身：me 往鏡頭（畫面下方）放大淡出；桌機有持有區時改成落進持有區那張小卡的位置；opp 往對面縮小淡出
  function leave(c, who, id, delay) {
    const mats = c.mesh.material.map((m) => { const x = m.clone(); x.transparent = true; return x; });
    const g = new THREE.Mesh(cardGeo, mats);
    g.position.copy(c.mesh.position); g.scale.copy(c.mesh.scale); g.castShadow = true; scene.add(g);
    const m = owned(who).get(id);  // 桌機有持有區：落進那張小卡的位置
    if (m) {
      m.wait = true;
      ghosts.push({ mesh: g, t0: now() + delay, dur: 560, from: g.position.clone(), to: new THREE.Vector3(m.base.x, 3, m.base.z), s0: g.scale.clone(), s1: new THREE.Vector3(m.w, 2, m.d), land: m });
      return;
    }
    const up = who === "opp" ? new THREE.Vector3(0, 40, -H() * 0.55) : new THREE.Vector3(0, 150, H() * 0.42);
    ghosts.push({ mesh: g, t0: now() + delay, dur: 480, from: g.position.clone(), to: g.position.clone().add(up), s0: g.scale.clone(), grow: who === "opp" ? 0.6 : 1.35, fade: true });
  }
  // 付出去的籌碼：先彈起，沿弧線飛向買的那張牌（沒有目標就往上飛走），邊縮小邊淡出；到了冒一圈金色碎片
  function payChip(k, from, rad, i, to) {
    const mats = chipMat(k).map((m) => { const x = m.clone(); x.transparent = true; return x; });
    const m = new THREE.Mesh(chipGeo, mats); m.scale.set(rad, CHIP_H, rad); m.position.copy(from); m.castShadow = true; scene.add(m);
    flyers.push({ mesh: m, t0: now() + i * 60, dur: 460, from: from.clone(), to: to ? to.clone() : from.clone().add(new THREE.Vector3(0, 220, -H() * 0.35)), spark: !!to && i === 0, rad });
  }

  // ── 對面的人：紙模型半身小人（桌機才有座位）。單位：身高約 1.7，sync 時依座位大小縮放 ──
  const LOOK = {  // 髮型、衣服、配件
    easy: { hair: 0x2B2B2B, style: "spiky", shirt: 0x9CCB8F, extra: "badge" },
    normal: { hair: 0x6B4A2E, style: "part", shirt: 0x7A3340, extra: "tie", tie: 0xE8D5A8, glasses: true },
    hard: { hair: 0x9A9A9A, style: "slick", shirt: 0x26282E, extra: "tie", tie: 0xB3261E, stache: true },
    coach: { hair: 0x3A2A22, style: "messy", shirt: 0x24386B, extra: "book", glasses: true, blazer: true },  // 海報主角：眼鏡、深藍西裝外套、識別證
  };
  const flat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  function faceTex() {
    const [c, g] = canvasFor(64, 52, 2);
    g.fillStyle = "#F2D2B6"; g.fillRect(0, 0, 64, 52);
    g.fillStyle = INK; g.beginPath(); g.arc(20, 22, 4, 0, Math.PI * 2); g.arc(44, 22, 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 2.5; g.lineCap = "round"; g.beginPath(); g.arc(32, 30, 9, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    g.fillStyle = "rgba(230,120,110,.35)"; g.beginPath(); g.arc(12, 34, 5, 0, Math.PI * 2); g.arc(52, 34, 5, 0, Math.PI * 2); g.fill();
    return texOf(c);
  }
  function buildFigure(kind) {
    const L = LOOK[kind] || LOOK.coach, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const skin = flat(0xF2D2B6), shirt = flat(L.shirt), hairM = flat(L.hair);
    // 胸口：肩膀寬、往下稍窄的箱子（腰以下坐在桌子後面，被桌緣擋住）
    const tg = new THREE.BoxGeometry(0.86, 0.82, 0.42), tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) if (tp.getY(i) < 0) { tp.setX(i, tp.getX(i) * 0.8); tp.setZ(i, tp.getZ(i) * 0.9); }
    tg.computeVertexNormals();
    const torso = new THREE.Mesh(tg, shirt); torso.position.y = 0.41; body.add(torso);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 6), flat(0xFFFFFF)); collar.position.y = 0.83; body.add(collar);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 6), skin); neck.position.y = 0.86; body.add(neck);
    const head = new THREE.Group(); head.position.y = 1.12; body.add(head);
    head.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), skin));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.29), new THREE.MeshLambertMaterial({ map: faceTex(), transparent: false }));
    face.position.set(0, -0.02, 0.272); head.add(face);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.315, 8, 5, 0, Math.PI * 2, 0, Math.PI * (L.style === "slick" ? 0.42 : 0.5)), hairM);
    cap.rotation.x = -0.25; cap.position.y = 0.02; head.add(cap);
    if (L.style === "spiky") for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), hairM); const a = (i / 7) * Math.PI * 2; s.position.set(Math.cos(a) * 0.17, 0.28, Math.sin(a) * 0.17 - 0.03); s.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); head.add(s); }
    if (L.style === "part") { const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.3), flat(0xF2D2B6)); p.position.set(0.06, 0.3, 0.02); head.add(p); }
    if (L.style === "messy") for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), hairM); const a = -0.5 + i * 0.75; s.position.set(Math.sin(a * 1.1) * 0.2, 0.24 + (i % 2) * 0.04, 0.12 * Math.cos(a) + (i % 3) * 0.05 - 0.02); head.add(s); }
    if (L.style === "pony") { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), hairM); p.position.set(0, 0.1, -0.33); head.add(p); }
    if (L.glasses) for (const x of [-0.1, 0.1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 10), flat(0x1F2A44)); r.position.set(x, 0.0, 0.29); head.add(r); }
    if (L.stache) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), hairM); m.position.set(0, -0.07, 0.29); head.add(m); }
    if (L.extra === "tie") { const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.03), flat(L.tie)); tie.position.set(0, 0.58, 0.215); body.add(tie); }
    if (L.blazer) {  // 白襯衫 V 領＋掛繩識別證
      const v = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 3), flat(0xFFFFFF)); v.rotation.set(Math.PI, 0, 0); v.scale.z = 0.12; v.position.set(0, 0.62, 0.208); body.add(v);
      for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.4, 0.012), flat(0xC8372D)); l.position.set(sx * 0.055, 0.6, 0.222); l.rotation.z = sx * 0.14; body.add(l); }
      const id = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.19, 0.02), flat(0xFFFDF7)); id.position.set(0, 0.34, 0.226); body.add(id);
      const ph = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.022), flat(0xF2C04F)); ph.position.set(0, 0.37, 0.228); body.add(ph);
    }
    if (L.extra === "badge") { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.02), flat(0xFFFFFF)); b.position.set(0.14, 0.52, 0.215); body.add(b); }
    const arms = [-1, 1].map((sx) => {
      const g = new THREE.Group(); g.position.set(sx * 0.47, 0.72, 0.02); body.add(g);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.15), shirt); a.position.y = -0.27; g.add(a);
      const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 0), skin); h.position.y = -0.58; g.add(h);
      return g;
    });
    if (L.extra === "book") { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.2), flat(0xC9A35B)); b.position.set(0, -0.64, 0.04); arms[1].add(b); }
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
    return { root, body, head, arms, kind };
  }
  let fig = null, figAct = null, breathAt = 0;
  const REST = -0.95;  // 手臂往前下方，手擱在桌緣上
  function syncFigure() {
    const f = o.foe?.(), r = f?.el.getBoundingClientRect();
    if (!f || !r?.width) { if (fig) fig.root.visible = false; return; }
    if (!fig || fig.kind !== f.kind) { if (fig) scene.remove(fig.root); fig = buildFigure(f.kind); scene.add(fig.root); }
    // 坐在桌子後面：腰在桌面下（被桌緣擋住），手往前擱到桌上
    const on = rectOn(r, 0), s = (board.visible ? board.scale.x : on.w) * 0.21, far = board.visible ? board.position.z - board.scale.z / 2 : on.c.z - on.d / 2;
    fig.root.visible = true; fig.root.scale.setScalar(s); fig.root.position.set(on.c.x, -0.2 * s, far - 0.12 * s);
    fig.active = f.active;
  }
  const breathT = setInterval(() => { if (fig?.root.visible && !document.hidden) { breathAt = now(); kick(); } }, 3000);  // 每 3 秒呼吸一次（只在這時候重畫）
  /** 擺姿勢：呼吸、輪到他時低頭小晃、反應動作（伸手／點頭／舉手／垂頭）。回傳是否還在動。 */
  function poseFigure(tn) {
    if (!fig?.root.visible) return false;
    let moving = false, headX = -0.62, headZ = 0, lean = 0, aL = REST, aR = REST, breath = 1;
    const b = (tn - breathAt) / 1400;
    if (b >= 0 && b < 1) { breath = 1 + 0.03 * Math.sin(b * Math.PI); headZ = 0.04 * Math.sin(b * Math.PI * 2); moving = true; }
    if (fig.active) { headX = 0.1; headZ += Math.sin(tn / 420) * 0.06; lean = 0.06; moving = true; }
    if (figAct) {
      const x = (tn - figAct.t0) / figAct.dur;
      if (x >= 1) figAct = null;
      else {
        moving = true; const s = Math.sin(x * Math.PI);
        if (figAct.k === "reach") { aR = REST - 0.75 * s; lean += 0.18 * s; }
        if (figAct.k === "nod") headX += Math.sin(x * Math.PI * 4) * 0.22 * (1 - x);
        if (figAct.k === "cheer") { const u = Math.min(1, x * 4) * Math.min(1, (1 - x) * 4); aL = REST + (-2.9 - REST) * u; aR = aL; headX -= 0.2 * u; }
        if (figAct.k === "sad") { const u = Math.min(1, x * 3) * Math.min(1, (1 - x) * 3); headX += 0.55 * u; lean += 0.12 * u; }
      }
    }
    fig.body.scale.y = breath; fig.body.rotation.x = lean;
    fig.head.rotation.set(headX, 0, headZ);
    fig.arms[0].rotation.set(aL, 0, 0.12); fig.arms[1].rotation.set(aR, 0, -0.12);
    return moving;
  }
  const partGeo = new THREE.PlaneGeometry(1, 1);
  function sparkle(at) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, s = 70 + Math.random() * 60;
      const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xF2C14E : 0xFFF1B8, transparent: true, side: THREE.DoubleSide }));
      m.position.copy(at); m.scale.setScalar(4 + Math.random() * 3); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m);
      parts.push({ mesh: m, t0: now(), v: new THREE.Vector3(Math.cos(a) * s, 90 + Math.random() * 70, Math.sin(a) * s * 0.7) });
    }
  }
  function syncOwned(list, map, who) {
    const seen = new Set();
    list.forEach(({ el, v }) => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      seen.add(v.id);
      let m = map.get(v.id);
      if (!m) { m = { mesh: new THREE.Mesh(cardGeo, slotMaterials(null)), key: "", wait: hints.get(v.id) === who && dealt }; m.mesh.castShadow = m.mesh.receiveShadow = true; scene.add(m.mesh); map.set(v.id, m); }
      const on = rectOn(r, 2), key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== m.key) { m.mesh.material[2]?.map?.dispose(); m.mesh.material[2]?.dispose(); m.mesh.material = slotMaterials(lam({ map: texOf(mineFace(v, r.width, r.height)) })); m.key = key; }
      m.base = on.c; m.w = on.w; m.d = on.d;
      m.mesh.scale.set(on.w, 2, on.d); m.mesh.position.set(on.c.x, 1, on.c.z); m.mesh.visible = !m.wait;
    });
    for (const [id, m] of map) if (!seen.has(id)) { scene.remove(m.mesh); m.mesh.material[2]?.map?.dispose(); map.delete(id); }
  }
  /** 一排紙托＋硬幣疊（最多疊 10 個；最上面那顆印圖示、擺正）。數量變多：新硬幣從上面掉下來；變少：付出去的飛向買的牌。 */
  function syncStacks(list, trs, chs, who) {
    const target = payRecent(who) ? payTo[who].pos : null;
    list.forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect(), on = rectOn(r, 3);
      let t = trs[i];
      if (!t) { t = trs[i] = { mesh: new THREE.Mesh(cardGeo, slotMaterials(null)), key: "" }; t.mesh.receiveShadow = t.mesh.castShadow = true; scene.add(t.mesh); }
      t.mesh.visible = !!r.width;
      const key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== t.key) { t.mesh.material[2]?.map?.dispose(); t.mesh.material[2]?.dispose(); t.mesh.material = slotMaterials(lam({ map: texOf(trayFace(v, r.width, r.height)) })); t.key = key; }
      t.mesh.scale.set(on.w, 3, on.d); t.mesh.position.set(on.c.x, 1.5, on.c.z);
      const st = (chs[i] ||= []), n = r.width ? Math.min(CHIP_MAX, v.n) : 0, rad = Math.min(on.w * 0.3, on.d * 0.24);
      const prev = st.n ?? n, rest = (j) => new THREE.Vector3(on.c.x + Math.sin(j * 7.3) * rad * 0.06, 3 + CHIP_H / 2 + j * CHIP_H, on.c.z - on.d * 0.18 + Math.cos(j * 5.1) * rad * 0.05);  // 一點點錯位，像手疊的
      if (n < prev && dealt && r.width) for (let j = n; j < prev; j++) payChip(v.k, rest(j), rad, j - n, target);
      while (st.length < n) { const m = new THREE.Mesh(chipGeo, chipMat(v.k)); m.castShadow = m.receiveShadow = true; scene.add(m); st.push(m); }
      st.forEach((m, j) => {
        m.visible = j < n; m.material = chipMat(v.k);
        m.scale.set(rad, CHIP_H, rad);
        m.userData.rest = rest(j); if (!m.userData.drop) m.position.copy(m.userData.rest);
        if (j >= prev && j < n && dealt) { m.userData.drop = { t0: now() + (j - prev) * 70, ding: true }; m.visible = false; }  // 新拿到的：從上面掉下來
        m.rotation.set(0, j === n - 1 ? -Math.PI / 2 : j * 1.7, 0);  // 最上面那顆圖示擺正（圓柱頂面貼圖的正方向在 -90°）
      });
      if (n < prev && dealt && r.width) o.sfx?.("pay");
      st.n = n;
    });
    for (let i = list.length; i < trs.length; i++) { trs[i].mesh.visible = false; for (const m of chs[i] || []) m.visible = false; if (chs[i]) chs[i].n = 0; }
  }
  function sync() {
    layoutCamera();
    // 桌墊：手機＝市場＋研究點外框再大一點；桌機＝整個左欄（hunt.js 的 area() 決定）
    const rs = o.area().map((e) => e.getBoundingClientRect()).filter((r) => r.width), P = o.pad?.() ?? 14;
    if (rs.length) {
      const L = Math.min(...rs.map((r) => r.left)) - P, R = Math.max(...rs.map((r) => r.right)) + P, Tp = Math.min(...rs.map((r) => r.top)) - P, B = Math.max(...rs.map((r) => r.bottom)) + P;
      const m = rectOn({ left: L, right: R, top: Tp, bottom: B });
      board.scale.set(m.w, 12, m.d); board.position.set(m.c.x, -6, m.c.z); board.visible = true; boardR = m.c.x + m.w / 2;
      const key = `${Math.round(m.w)}x${Math.round(m.d)}`;
      if (key !== matKey) { matKey = key; board.material[2].map?.dispose(); board.material[2].map = texOf(matFace(m.w, m.d)); board.material[2].needsUpdate = true; }
    } else board.visible = false;

    // 牌堆（只有桌機有 DOM 位置）：一疊蓋著的卡，高度隨剩餘張數
    (o.decks?.() || []).forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect();
      let pl = piles[i];
      if (!pl) { pl = piles[i] = { mesh: new THREE.Mesh(cardGeo, slotMaterials(null)), key: "" }; pl.mesh.castShadow = pl.mesh.receiveShadow = true; scene.add(pl.mesh); }
      const hgt = Math.max(2, Math.min(12, v.n) * 1.6), on = rectOn(r, hgt);
      pl.mesh.visible = !!r.width && v.n > 0;
      if (!pl.mesh.visible) { delete deckTop[v.t]; return; }
      const key = `${v.n}|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== pl.key) { pl.mesh.material[2]?.map?.dispose(); pl.mesh.material[2]?.dispose(); pl.mesh.material = slotMaterials(lam({ map: texOf(deckFace(v, r.width, r.height)) })); pl.key = key; }
      pl.mesh.scale.set(on.w * 0.92, hgt, on.d * 0.92); pl.mesh.position.set(on.c.x, hgt / 2, on.c.z);
      deckTop[v.t] = new THREE.Vector3(on.c.x, hgt + T, on.c.z);
    });
    // 持有公司（只有桌機）：自己的在下方、對手的在對面；剛買下的那張等離場分身落下才出現
    syncOwned(o.mine?.() || [], mine, "me");
    syncOwned(o.foeOwned?.() || [], foeOwn, "opp");
    syncFigure();

    const late = payRecent("me") || payRecent("opp") ? 300 : 0;  // 先付籌碼、牌再離場
    const list = o.cards();
    list.forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect(), on = rectOn(r, T);
      let c = cards[i];
      if (!c) {
        c = cards[i] = { mesh: new THREE.Mesh(cardGeo, slotMaterials(null)), key: "", id: undefined, lift: 0, liftTo: 0, anim: null };
        c.mesh.castShadow = c.mesh.receiveShadow = true; scene.add(c.mesh);
      }
      c.base = on.c; c.w = on.w;
      const key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== c.key) {
        const id = v.id || null, changed = c.id !== undefined && id !== c.id;
        if (changed && c.id && dealt && c.mesh.visible) { leave(c, hints.get(c.id) || "me", c.id, late); hints.delete(c.id); c.mesh.material[2] = null; }  // 舊牌的貼圖交給分身
        else c.mesh.material[2]?.map?.dispose(), c.mesh.material[2]?.dispose();
        c.mesh.material = slotMaterials(lam({ map: texOf(cardFace(v, r.width, r.height)) }));
        if (changed && id && dealt) arrive(c, 330 + late, 3 - Math.floor(i / 3));
        c.key = key; c.id = id;
      }
      c.mesh.visible = !!r.width && dealt;
      c.mesh.scale.set(on.w, T, on.d);
      c.liftTo = (v.can ? 5 : 0) + (hover === el ? 8 : 0);
    });
    for (let i = list.length; i < cards.length; i++) cards[i].mesh.visible = false;
    for (const id of hints.keys()) if (cards.some((c) => c.id === id)) hints.delete(id);  // 動作沒成功（牌還在）：提示作廢

    // 研究點：紙托＋一疊硬幣（自己的；桌機對戰時對手面前也有一份）
    syncStacks(o.hand(), trays, chips, "me");
    syncStacks(o.foeHand?.() || [], ftrays, fchips, "opp");
    kick();
  }

  // ── 動畫：發牌、補牌、離場、可買／懸停抬起；沒有在動就不畫 ──
  let last = 0;
  function frame(ts) {
    raf = 0;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    let moving = false;
    const tn = now();
    for (const c of cards) {
      if (!c.base) continue;
      c.lift += (c.liftTo - c.lift) * Math.min(1, dt * 14);
      if (Math.abs(c.liftTo - c.lift) > 0.05) moving = true;
      const rest = new THREE.Vector3(c.base.x, T / 2 + c.lift, c.base.z);
      if (c.anim) {
        const x = (tn - c.anim.t0) / c.anim.dur;
        moving = true;
        if (x < 0) { c.mesh.position.copy(c.anim.from); c.mesh.rotation.set(0, 0, Math.PI); c.mesh.visible = false; continue; }
        if (x >= 1) { if (c.anim.ding) o.sfx?.("deal"); c.anim = null; c.mesh.visible = dealt; }  // 影格間隔太長（電腦慢、切到別的分頁）時會從「還沒開始」直接跳到結束，這裡要把牌顯示回來
        else {
          const e = ease(x);
          c.mesh.visible = dealt;
          c.mesh.position.lerpVectors(c.anim.from, rest, e);
          c.mesh.position.y += Math.sin(Math.min(1, x) * Math.PI) * 26 - (x > 0.85 ? Math.sin((x - 0.85) / 0.15 * Math.PI) * 3 : 0);  // 拋物線＋落地輕彈
          c.mesh.rotation.set(0, 0, Math.PI * (1 - Math.min(1, x * 1.4)));
          continue;
        }
      }
      c.mesh.position.copy(rest);
      c.mesh.rotation.set(0, 0, 0);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const gh = ghosts[i], x = Math.max(0, Math.min(1, (tn - gh.t0) / gh.dur)), e = ease(x);
      gh.mesh.position.lerpVectors(gh.from, gh.to, e);
      if (gh.s1) { gh.mesh.scale.lerpVectors(gh.s0, gh.s1, e); gh.mesh.position.y += Math.sin(x * Math.PI) * 60; }  // 落進持有區：拋過去縮成小卡
      else {
        gh.mesh.scale.copy(gh.s0).multiplyScalar(1 + (gh.grow - 1) * e);
        gh.mesh.rotation.x = (gh.to.z > gh.from.z ? -0.5 : 0.3) * e;  // 往自己這邊時卡面朝你翻起
      }
      if (gh.fade) for (const m of gh.mesh.material) m.opacity = 1 - Math.max(0, (x - 0.45) / 0.55);
      if (x >= 1) {
        scene.remove(gh.mesh); for (const m of gh.mesh.material) { m.map?.dispose(); m.dispose(); } ghosts.splice(i, 1);
        if (gh.land) { gh.land.wait = false; gh.land.mesh.visible = true; o.sfx?.("deal"); }
      } else moving = true;
    }
    // 籌碼掉落：重力加速落下，落地輕彈一下
    for (const st of [...chips, ...fchips]) for (const m of st || []) {
      const d = m.userData.drop; if (!d) continue;
      const x = (tn - d.t0) / 380, r = m.userData.rest;
      moving = true;
      if (x < 0) { m.visible = false; continue; }
      m.visible = true;
      if (x < 0.78) { const f = x / 0.78; m.position.set(r.x, r.y + 140 * (1 - f * f), r.z); }
      else {
        if (d.ding) { d.ding = false; o.sfx?.("chip"); }
        m.position.set(r.x, r.y + Math.sin(((x - 0.78) / 0.22) * Math.PI) * 4, r.z);
        if (x >= 1) { m.position.copy(r); delete m.userData.drop; }
      }
    }
    // 付出去的籌碼
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i], x = (tn - f.t0) / f.dur;
      moving = true;
      if (x < 0) continue;
      const e = ease(Math.min(1, x));
      f.mesh.position.lerpVectors(f.from, f.to, e); f.mesh.position.y += Math.sin(Math.min(1, x) * Math.PI) * 70;
      f.mesh.scale.set(f.rad * (1 - 0.6 * e), CHIP_H * (1 - 0.6 * e), f.rad * (1 - 0.6 * e));
      f.mesh.rotation.z = e * 2.4;
      for (const m of f.mesh.material) m.opacity = 1 - Math.max(0, (x - 0.6) / 0.4);
      if (x >= 1) { scene.remove(f.mesh); for (const m of f.mesh.material) m.dispose(); flyers.splice(i, 1); if (f.spark) sparkle(f.to); }
    }
    // 金色碎片
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], x = (tn - p.t0) / 650;
      p.v.y -= 420 * dt; p.mesh.position.addScaledVector(p.v, dt); p.mesh.rotation.x += dt * 8;
      p.mesh.material.opacity = 1 - x;
      if (x >= 1) { scene.remove(p.mesh); p.mesh.material.dispose(); parts.splice(i, 1); } else moving = true;
    }
    if (poseFigure(tn)) moving = true;
    renderer.render(scene, cam);
    if (moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  // 懸停（滑鼠）：抬起一點
  const market = o.cards()[0]?.el.parentElement;
  const over = (e) => { const el = e.target.closest?.("[data-card]"); if (el !== hover) { hover = el; sync(); } };
  market?.addEventListener("pointerover", over);
  market?.addEventListener("pointerleave", () => { hover = null; sync(); });
  const onResize = () => sync();
  addEventListener("resize", onResize);
  addEventListener("scroll", onResize, { passive: true });
  o.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  o.canvas.addEventListener("webglcontextrestored", () => { matKey = ""; for (const c of [...cards, ...trays]) c.key = ""; sync(); });

  sync();
  return {
    sync,
    /** 這張牌接下來會被誰拿走（"me"／"opp"）：在動作執行前呼叫，換牌時決定離場方向。 */
    hint(id, who) {
      hints.set(id, who);
      const c = cards.find((x) => x.id === id);
      if (c?.base) payTo[who] = { pos: new THREE.Vector3(c.base.x, T + 6, c.base.z), t: now() };
    },
    /** 新局：先把牌收起來，等 deal() 再發。 */
    /** 對面的人做一個動作：reach 伸手、nod 點頭、cheer 舉手、sad 垂頭 */
    /** 對面那個人的頭在螢幕上的位置（台詞泡泡用）；沒有人時回傳 null */
    headAt() {
      if (!fig?.root.visible) return null;
      const v = fig.head.getWorldPosition(new THREE.Vector3()).project(cam), r = o.canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, r: fig.root.scale.x * 0.34 * (r.width / W()) };
    },
    react(k) { figAct = { k, t0: now(), dur: { reach: 700, nod: 900, cheer: 1600, sad: 1600 }[k] || 800 }; kick(); },
    reset() { dealt = false; hints.clear(); payTo = {}; for (const c of cards) { c.anim = null; c.mesh.visible = false; } kick(); },
    /** 發牌：依 DOM 順序（三級、二級、一級，每排由左到右）一張一張從桌框外飛進來翻開。 */
    deal() {
      if (dealt) return;
      dealt = true; sync();
      cards.forEach((c, i) => { if (c.id && c.base) arrive(c, i * 110); });
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf); clearInterval(breathT); removeEventListener("resize", onResize); removeEventListener("scroll", onResize);
      market?.removeEventListener("pointerover", over); renderer.dispose();
    },
  };
}

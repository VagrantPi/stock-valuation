// 產業鏈尋寶的 3D 桌面（three.js）：只負責「畫」，不碰規則與流程。
// 做法：DOM 的市場卡與研究點格子照常排版、照常接點擊（只是變透明），這裡把每個 DOM 格子的螢幕位置反投影到桌面，
// 在同一個位置放一張有厚度的 3D 索引卡／一疊研究點籌碼。所以點擊、教學高亮、螢幕閱讀器、飛行動畫都不用改。
// 卡面用 canvas 2D 照 hunt.html 的卡片版型重畫（同字級），換牌時翻面。沒有 WebGL 或「減少動態」時不載入本檔（hunt.js 決定）。
import * as THREE from "three";

const INK = "#1F2A44", INK2 = "#5A6378", OK = "#2E7D32", BAD = "#B3261E", FONT = `-apple-system, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
const TILT = 0.52;   // 鏡頭偏離垂直的角度（弧度，約 30°）：看得到卡片厚度與桌框，遠排的字只縮一點
const FOV = 30;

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
    lam({ color: 0xb98a5e }), lam({ color: 0xb98a5e }), lam({ map: matTex }), lam({ color: 0x9c7049 }), lam({ color: 0xb98a5e }), lam({ color: 0xb98a5e }),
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
    if (!v.n) { g.globalAlpha = 0.28; drawIcon(g, v.k, w / 2 - 11, 4, 22, true); g.globalAlpha = 1; }  // 0 個：淡淡的圖示（有籌碼時籌碼疊在這裡）
    g.textAlign = "center"; g.fillStyle = INK; g.font = `800 17px ${FONT}`; g.textBaseline = "alphabetic"; g.fillText(String(v.n), w / 2, h - 15);
    g.fillStyle = INK2; g.font = `10px ${FONT}`; g.fillText(v.d, w / 2, h - 3);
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
    const F = 9;  // 木框寬
    const wood = g.createLinearGradient(0, 0, w, h); wood.addColorStop(0, "#C89B6D"); wood.addColorStop(1, "#A8784C");
    g.fillStyle = wood; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(90,55,25,.18)"; g.lineWidth = 1;
    for (let y = 2; y < h; y += 5) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 2, w * 0.7, y - 2, w, y + 1); g.stroke(); }  // 木紋
    g.fillStyle = "#FBF8F1"; g.fillRect(F, F, w - 2 * F, h - 2 * F);
    g.strokeStyle = "#E4DED0";
    for (let x = F + 12; x < w - F; x += 12) { g.beginPath(); g.moveTo(x, F); g.lineTo(x, h - F); g.stroke(); }
    for (let y = F + 12; y < h - F; y += 12) { g.beginPath(); g.moveTo(F, y); g.lineTo(w - F, y); g.stroke(); }
    g.strokeStyle = "rgba(60,35,15,.45)"; g.lineWidth = 1.5; g.strokeRect(F, F, w - 2 * F, h - 2 * F);
    return c;
  }

  // ── 同步：讀 DOM 位置與狀態 → 擺 3D 物件 ──
  // 每個市場位置一張卡（slot）。換牌時舊牌變成「離場分身」往拿走的人那邊移走，新牌從桌框右外側蓋著飛進來翻開。
  const T = 9;  // 卡片厚度（約 px）
  const CHIP_H = 4.5, CHIP_MAX = 10;
  let raf = 0, hover = null, matKey = "", dealt = false, boardR = 0;
  const ghosts = [], hints = new Map();  // hints：卡片 id → "me"／"opp"（被誰拿走），moveFx 在動作前先告訴我們
  const now = () => performance.now();
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  function slotMaterials(top) { return [edge, edge, top, under, edge, edge]; }
  function arrive(c, delay) {  // 新牌：從桌框右外側、同一排高度飛進來，途中由背面翻成正面
    c.anim = { t0: now() + delay, dur: 560, from: new THREE.Vector3(boardR + c.w * 0.9, 70, c.base.z - 10) };
  }
  function leave(c, who) {  // 舊牌變成離場分身：me 往鏡頭（畫面下方）、opp 往對面（畫面上方）
    const mats = c.mesh.material.map((m) => { const x = m.clone(); x.transparent = true; return x; });
    const g = new THREE.Mesh(cardGeo, mats);
    g.position.copy(c.mesh.position); g.scale.copy(c.mesh.scale); g.castShadow = true; scene.add(g);
    const up = who === "opp" ? new THREE.Vector3(0, 40, -H() * 0.55) : new THREE.Vector3(0, 150, H() * 0.42);
    ghosts.push({ mesh: g, t0: now(), dur: 480, from: g.position.clone(), to: g.position.clone().add(up), s0: g.scale.clone(), grow: who === "opp" ? 0.6 : 1.35 });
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
        if (changed && c.id && dealt && c.mesh.visible) { leave(c, hints.get(c.id) || "me"); hints.delete(c.id); c.mesh.material[2] = null; }  // 舊牌的貼圖交給分身
        else c.mesh.material[2]?.map?.dispose(), c.mesh.material[2]?.dispose();
        c.mesh.material = slotMaterials(lam({ map: texOf(cardFace(v, r.width, r.height)) }));
        if (changed && id && dealt) arrive(c, 330);
        c.key = key; c.id = id;
      }
      c.mesh.visible = !!r.width && dealt;
      c.mesh.scale.set(on.w, T, on.d);
      c.liftTo = (v.can ? 5 : 0) + (hover === el ? 8 : 0);
    });
    for (let i = list.length; i < cards.length; i++) cards[i].mesh.visible = false;
    for (const id of hints.keys()) if (cards.some((c) => c.id === id)) hints.delete(id);  // 動作沒成功（牌還在）：提示作廢

    // 研究點：紙托＋一疊硬幣（最多疊 10 個；最上面那顆印圖示、擺正）
    o.hand().forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect(), on = rectOn(r, 3);
      let t = trays[i];
      if (!t) { t = trays[i] = { mesh: new THREE.Mesh(cardGeo, slotMaterials(null)), key: "" }; t.mesh.receiveShadow = t.mesh.castShadow = true; scene.add(t.mesh); }
      const key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== t.key) { t.mesh.material[2]?.map?.dispose(); t.mesh.material[2]?.dispose(); t.mesh.material = slotMaterials(lam({ map: texOf(trayFace(v, r.width, r.height)) })); t.key = key; }
      t.mesh.scale.set(on.w, 3, on.d); t.mesh.position.set(on.c.x, 1.5, on.c.z);
      const st = (chips[i] ||= []), n = Math.min(CHIP_MAX, v.n), rad = Math.min(on.w * 0.3, on.d * 0.24);
      while (st.length < n) { const m = new THREE.Mesh(chipGeo, chipMat(v.k)); m.castShadow = m.receiveShadow = true; scene.add(m); st.push(m); }
      st.forEach((m, j) => {
        m.visible = j < n; m.material = chipMat(v.k);
        m.scale.set(rad, CHIP_H, rad);
        m.position.set(on.c.x + Math.sin(j * 7.3) * rad * 0.06, 3 + CHIP_H / 2 + j * CHIP_H, on.c.z - on.d * 0.2 + Math.cos(j * 5.1) * rad * 0.05);  // 一點點錯位，像手疊的
        m.rotation.set(0, j === n - 1 ? -Math.PI / 2 : j * 1.7, 0);  // 最上面那顆圖示擺正（圓柱頂面貼圖的正方向在 -90°）
      });
    });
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
        if (x >= 1) c.anim = null;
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
      const gh = ghosts[i], x = Math.min(1, (tn - gh.t0) / gh.dur), e = ease(x);
      gh.mesh.position.lerpVectors(gh.from, gh.to, e);
      gh.mesh.scale.copy(gh.s0).multiplyScalar(1 + (gh.grow - 1) * e);
      gh.mesh.rotation.x = (gh.to.z > gh.from.z ? -0.5 : 0.3) * e;  // 往自己這邊時卡面朝你翻起
      for (const m of gh.mesh.material) m.opacity = 1 - Math.max(0, (x - 0.45) / 0.55);
      if (x >= 1) { scene.remove(gh.mesh); for (const m of gh.mesh.material) { m.map?.dispose(); m.dispose(); } ghosts.splice(i, 1); }
      else moving = true;
    }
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
    hint(id, who) { hints.set(id, who); },
    /** 新局：先把牌收起來，等 deal() 再發。 */
    reset() { dealt = false; hints.clear(); for (const c of cards) { c.anim = null; c.mesh.visible = false; } kick(); },
    /** 發牌：依 DOM 順序（三級、二級、一級，每排由左到右）一張一張從桌框外飛進來翻開。 */
    deal() {
      if (dealt) return;
      dealt = true; sync();
      cards.forEach((c, i) => { if (c.id && c.base) arrive(c, i * 110); });
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf); removeEventListener("resize", onResize); removeEventListener("scroll", onResize);
      market?.removeEventListener("pointerover", over); renderer.dispose();
    },
  };
}

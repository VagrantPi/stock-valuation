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
  const chipGeo = new THREE.CylinderGeometry(1, 1, 1, 28);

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
  function canvasFor(w, h) {
    const s = Math.min(3, dpr * 1.5), c = document.createElement("canvas");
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
    const [c, g] = canvasFor(w, h);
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
    const [c, g] = canvasFor(w, h);
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    if (!v.n) { g.globalAlpha = 0.28; drawIcon(g, v.k, w / 2 - 11, 4, 22, true); g.globalAlpha = 1; }
    g.textAlign = "center"; g.fillStyle = INK; g.font = `800 17px ${FONT}`; g.textBaseline = "alphabetic"; g.fillText(String(v.n), w / 2, h - 15);
    g.fillStyle = INK2; g.font = `10px ${FONT}`; g.fillText(v.d, w / 2, h - 3);
    return c;
  }
  function chipTop(k) {
    const [c, g] = canvasFor(48, 48);
    g.fillStyle = o.colors[k][0]; g.fillRect(0, 0, 48, 48);
    g.fillStyle = "rgba(255,255,255,.88)"; g.beginPath(); g.arc(24, 24, 17, 0, Math.PI * 2); g.fill();
    drawIcon(g, k, 11, 11, 26, true);
    return c;
  }
  const chipMats = {};
  const chipMat = (k) => (chipMats[k] ||= [lam({ color: o.colors[k][0] }), lam({ map: texOf(chipTop(k)) }), lam({ color: o.colors[k][0] })]);

  function matFace(w, h) {
    const [c, g] = canvasFor(w, h);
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
  const T = 9;  // 卡片厚度（約 px）
  let raf = 0, hover = null, matKey = "";
  function sync() {
    layoutCamera();
    // 桌墊：市場＋研究點外框再大一點
    const rs = o.area().map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    if (rs.length) {
      const P = 14, L = Math.min(...rs.map((r) => r.left)) - P, R = Math.max(...rs.map((r) => r.right)) + P, Tp = Math.min(...rs.map((r) => r.top)) - P, B = Math.max(...rs.map((r) => r.bottom)) + P;
      const m = rectOn({ left: L, right: R, top: Tp, bottom: B });
      board.scale.set(m.w, 12, m.d); board.position.set(m.c.x, -6, m.c.z); board.visible = true;
      const key = `${Math.round(m.w)}x${Math.round(m.d)}`;
      if (key !== matKey) { matKey = key; board.material[2].map?.dispose(); board.material[2].map = texOf(matFace(m.w, m.d)); board.material[2].needsUpdate = true; }
    } else board.visible = false;

    const list = o.cards();
    list.forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect(), on = rectOn(r, T);
      let c = cards[i];
      if (!c) {
        c = cards[i] = { mesh: new THREE.Mesh(cardGeo, [edge, edge, null, under, edge, edge]), key: "", id: null, flip: 0, lift: 0, liftTo: 0 };
        c.mesh.castShadow = c.mesh.receiveShadow = true; scene.add(c.mesh);
      }
      const key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== c.key) {
        c.mesh.material[2]?.map?.dispose(); c.mesh.material[2]?.dispose();
        c.mesh.material[2] = lam({ map: texOf(cardFace(v, r.width, r.height)) });
        if (c.id && v.id && c.id !== v.id) c.flip = 1;  // 換成新牌：翻面
        c.key = key; c.id = v.id || null;
      }
      c.mesh.visible = !!r.width;
      c.mesh.scale.set(on.w, T, on.d);
      c.base = on.c; c.liftTo = (v.can ? 5 : 0) + (hover === el ? 8 : 0); c.el = el;
    });
    for (let i = list.length; i < cards.length; i++) cards[i].mesh.visible = false;

    // 研究點：紙托＋一疊籌碼（最多疊 6 個；上面那顆印圖示）
    o.hand().forEach(({ el, v }, i) => {
      const r = el.getBoundingClientRect(), on = rectOn(r, 3);
      let t = trays[i];
      if (!t) { t = trays[i] = { mesh: new THREE.Mesh(cardGeo, [edge, edge, null, under, edge, edge]), key: "" }; t.mesh.receiveShadow = t.mesh.castShadow = true; scene.add(t.mesh); }
      const key = JSON.stringify(v) + `|${Math.round(r.width)}x${Math.round(r.height)}`;
      if (key !== t.key) { t.mesh.material[2]?.map?.dispose(); t.mesh.material[2]?.dispose(); t.mesh.material[2] = lam({ map: texOf(trayFace(v, r.width, r.height)) }); t.key = key; }
      t.mesh.scale.set(on.w, 3, on.d); t.mesh.position.set(on.c.x, 1.5, on.c.z);
      const st = (chips[i] ||= []), n = Math.min(6, v.n), rad = Math.min(on.w, on.d) * 0.27;
      while (st.length < n) { const m = new THREE.Mesh(chipGeo, chipMat(v.k)); m.castShadow = true; scene.add(m); st.push(m); }
      st.forEach((m, j) => {
        m.visible = j < n; m.material = chipMat(v.k);
        m.scale.set(rad, 2.6, rad);
        m.position.set(on.c.x + (j % 2 ? 0.6 : -0.4), 3 + 1.3 + j * 2.8, on.c.z - on.d * 0.18);
        m.rotation.y = j === n - 1 ? -Math.PI / 2 : j * 0.9;  // 最上面那顆圖示擺正（圓柱頂面貼圖的正方向在 -90°）
      });
    });
    kick();
  }

  // ── 動畫：懸停／可買抬起、換牌翻面；沒有在動就不畫 ──
  let last = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    let moving = false;
    for (const c of cards) {
      if (!c.base) continue;
      c.lift += (c.liftTo - c.lift) * Math.min(1, dt * 14);
      if (Math.abs(c.liftTo - c.lift) > 0.05) moving = true;
      if (c.flip > 0) { c.flip = Math.max(0, c.flip - dt * 2.6); moving = true; }
      const f = c.flip, arc = Math.sin(f * Math.PI) * 26;
      c.mesh.position.set(c.base.x, T / 2 + c.lift + arc, c.base.z);
      c.mesh.rotation.set(0, 0, f * Math.PI);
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
    destroy() {
      cancelAnimationFrame(raf); removeEventListener("resize", onResize); removeEventListener("scroll", onResize);
      market?.removeEventListener("pointerover", over); renderer.dispose();
    },
  };
}

// 桌遊結算的分享圖卡：用 2D canvas 畫一張 1080×1350 的 JPEG（全在使用者的瀏覽器裡產生，不上傳）。結果出來後才載入。
// 版面由下往上排：底部（遊戲名稱、網址、QR）→ 關鍵決定 → 稱號 → 大標，剩下的高度全部給上方的遊戲畫面。
const W = 1080, H = 1350, PAD = 72;
const SANS = '"FR Round","Archivo","PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const INK = "#2B2118", INK2 = "#57463A", MUT = "#75624F", BRASS = "#A34E00", LEMON = "#FFD23F", BG = "#FFF4E0", BOX = "#FFFFFF";  // 和 game.html 的貼紙風同一套
// QR Code：內容固定是桌遊網址（QR_N×QR_N 格，每列用橫線表示）。網址改了要重新產生，做法見 docs/development.md 第 7 節
const QR_N = 33, QR = "M0 0.5h7m2 0h1m2 0h1m5 0h1m2 0h2m3 0h7m-33 1h1m5 0h1m1 0h2m1 0h1m1 0h2m1 0h1m4 0h2m3 0h1m5 0h1m-33 1h1m1 0h3m1 0h1m1 0h1m1 0h4m4 0h1m1 0h3m1 0h1m1 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m1 0h3m7 0h1m1 0h2m2 0h1m1 0h1m1 0h3m1 0h1m-33 1h1m1 0h3m1 0h1m2 0h1m5 0h1m1 0h4m2 0h1m2 0h1m1 0h3m1 0h1m-33 1h1m5 0h1m2 0h1m1 0h1m2 0h1m1 0h1m1 0h1m1 0h3m3 0h1m5 0h1m-33 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-25 1h5m5 0h1m1 0h1m2 0h1m-24 1h1m5 0h1m1 0h1m1 0h8m1 0h2m1 0h5m2 0h3m-31 1h2m5 0h1m1 0h1m3 0h2m3 0h1m3 0h1m4 0h3m-29 1h2m2 0h2m4 0h1m2 0h2m1 0h1m1 0h2m2 0h1m3 0h1m1 0h1m-31 1h2m3 0h1m2 0h4m2 0h3m1 0h1m3 0h4m1 0h6m-31 1h2m1 0h4m1 0h1m2 0h2m1 0h3m1 0h1m2 0h2m1 0h2m3 0h1m-31 1h3m1 0h1m3 0h1m3 0h2m1 0h1m1 0h3m2 0h5m1 0h1m1 0h2m-31 1h1m3 0h1m4 0h4m6 0h2m1 0h3m2 0h3m-32 1h1m1 0h2m1 0h1m1 0h3m1 0h1m1 0h1m1 0h1m6 0h2m1 0h1m1 0h4m1 0h1m-33 1h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h1m1 0h1m3 0h1m4 0h2m1 0h1m1 0h3m2 0h1m-28 1h1m2 0h4m3 0h1m1 0h7m1 0h2m2 0h2m1 0h1m-31 1h1m1 0h3m2 0h4m2 0h1m3 0h1m1 0h1m1 0h1m2 0h2m1 0h2m1 0h1m-33 1h4m3 0h2m5 0h7m1 0h2m4 0h5m-33 1h1m1 0h1m2 0h4m7 0h1m3 0h1m1 0h1m1 0h2m2 0h2m-30 1h1m1 0h3m2 0h2m3 0h2m2 0h1m1 0h2m2 0h2m3 0h4m-31 1h1m1 0h1m3 0h1m1 0h4m1 0h1m1 0h4m2 0h1m3 0h1m1 0h1m3 0h1m-32 1h1m2 0h1m1 0h1m2 0h1m1 0h1m1 0h1m1 0h1m3 0h1m4 0h1m2 0h6m-32 1h3m1 0h3m2 0h1m3 0h4m1 0h1m1 0h1m3 0h6m2 0h1m-25 1h1m1 0h2m3 0h2m1 0h3m3 0h1m3 0h1m1 0h1m1 0h1m-33 1h7m2 0h1m1 0h6m1 0h1m2 0h4m1 0h1m1 0h1m1 0h2m-32 1h1m5 0h1m2 0h2m2 0h2m1 0h1m2 0h1m3 0h2m3 0h4m-32 1h1m1 0h3m1 0h1m3 0h3m5 0h2m4 0h6m1 0h2m-33 1h1m1 0h3m1 0h1m2 0h2m1 0h1m3 0h2m1 0h3m1 0h3m1 0h2m1 0h3m-33 1h1m1 0h3m1 0h1m2 0h2m1 0h3m1 0h1m2 0h7m1 0h2m1 0h3m-33 1h1m5 0h1m3 0h1m2 0h1m1 0h2m1 0h3m1 0h1m3 0h5m-31 1h7m1 0h2m3 0h2m2 0h1m1 0h1m3 0h3m1 0h1m3 0h1";

/** d：{ photo(w,h) 回傳 canvas 或 null, map, pos, colors, icons, title, dare, done 完成的挑戰（可能沒有）, end 結局名稱, qr 這一局的 QR（可能沒有，就用固定的）, who:{name,desc}, keys:[{name,text,delta}], bust, url } */
export async function drawCard(d) {
  await Promise.all(['700 40px "Archivo"', '700 40px "FR Round"'].map((f) => document.fonts?.load(f, "重生25").catch(() => {})));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  /** 寫一行字；太寬就縮小字級。 */
  const text = (s, x, y, size, color, { weight = 700, max = W - PAD * 2, align = "left", edge = 0 } = {}) => {
    const set = (n) => (c.font = `${weight} ${n}px ${SANS}`);
    set(size); const w = c.measureText(s).width; if (w > max) set(Math.floor((size * max) / w));
    c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic"; if (edge) { c.lineJoin = "round"; c.lineWidth = edge; c.strokeStyle = INK; c.strokeText(s, x, y + 6); c.strokeText(s, x, y); } c.fillText(s, x, y);
  };
  c.fillStyle = BG; c.fillRect(0, 0, W, H);

  const foot = H - 250, rowH = 82, rows = foot - 30 - d.keys.length * rowH, who = rows - 68, top = who - (d.done ? 350 : 290);  // done：這一局完成的理財挑戰，多一行
  // 上方：遊戲畫面，下緣淡進底色
  const shotH = top + 70, p = d.photo(W, shotH);
  if (p) c.drawImage(p, 0, 0, W, shotH); else { c.save(); c.beginPath(); c.rect(0, 0, W, shotH); c.clip(); road(c, d, shotH); c.restore(); }
  if (d.bust) {  // 破產：去掉顏色並壓暗
    c.globalCompositeOperation = "saturation"; c.fillStyle = "#808080"; c.fillRect(0, 0, W, shotH);
    c.globalCompositeOperation = "source-over"; c.fillStyle = "rgba(10,18,16,.35)"; c.fillRect(0, 0, W, shotH);
  }
  const g = c.createLinearGradient(0, shotH - 230, 0, shotH - 30); g.addColorStop(0, "rgba(255,244,224,0)"); g.addColorStop(0.62, "rgba(255,244,224,.86)"); g.addColorStop(1, BG);
  c.fillStyle = g; c.fillRect(0, shotH - 230, W, 231);

  // 大標：發生了什麼＋向看到的人下戰帖
  text(d.title, PAD, top + 78, 88, INK, { weight: 800 });
  text(d.dare, PAD, top + 182, 88, LEMON, { weight: 800, edge: 18 });
  if (d.done) text(d.done, PAD, top + 250, 44, "#0B7A5C");
  text(`結局「${d.end}」，我是「${d.who.name}」`, PAD, who - 20, 42, INK);
  text(d.who.desc.replaceAll("你", "我"), PAD, who + 28, 30, INK2, { weight: 500 });
  d.keys.forEach((k, i) => {
    const y = rows + i * rowH, bad = k.delta < 0;
    c.fillStyle = BOX; c.beginPath(); c.roundRect(PAD, y, W - PAD * 2, rowH - 12, 18); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    text(k.name, PAD + 26, y + 45, 26, MUT, { weight: 600 });
    text(k.text, PAD + 150, y + 46, 31, INK, { weight: 600, max: W - PAD * 2 - 150 - 140 });
    text(`${bad ? "−" : "+"}${Math.round(Math.abs(k.delta) * 100)}%`, W - PAD - 26, y + 46, 32, bad ? "#C8322B" : "#0B7A5C", { align: "right" });
  });

  // 底部：去哪裡玩
  const q = d.qr ? 214 : 178, qx = W - PAD - q, qy = foot + 12, u = (q - 24) / QR_N;
  c.fillStyle = "#fff"; c.beginPath(); c.roundRect(qx, qy, q, q, 16); c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  if (d.qr) {  // 帶著這一局選擇的連結：格數依長度而定，每格取整數像素才清楚
    const n = d.qr.getModuleCount(), k = Math.floor((q - 20) / n), o = (q - k * n) / 2; c.fillStyle = "#000";
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d.qr.isDark(i, j)) c.fillRect(Math.round(qx + o) + j * k, Math.round(qy + o) + i * k, k, k);
  } else { c.save(); c.translate(qx + 12, qy + 12); c.scale(u, u); c.strokeStyle = "#000"; c.lineWidth = 1; c.stroke(new Path2D(QR)); c.restore(); }
  const tw = qx - PAD - 36;
  text("自由之路", PAD, foot + 58, 50, INK, { weight: 800 });
  text(d.qr ? "掃 QR code，比比看同樣的關頭你會怎麼選" : "10 分鐘的理財桌遊，打開網頁就能玩", PAD, foot + 106, 30, INK2, { weight: 500, max: tw });
  text(d.url.replace("https://", ""), PAD, foot + 154, 28, BRASS, { weight: 600, max: tw });
  text("公司與金額皆為虛構，不構成投資建議", PAD, foot + 194, 22, MUT, { weight: 500, max: tw });

  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("toBlob"))), "image/jpeg", 0.92));  // JPEG：手機上壓縮快、檔案小一半以上
}

/** 沒有 3D 畫面時：畫這一局的路，棋子停在最後的位置。 */
function road(c, d, h) {
  c.fillStyle = "#7FDCC0"; c.fillRect(0, 0, W, h);
  const s = 168, [, py] = d.map.xy[d.pos], at = ([x, y]) => [W / 2 + (x - 2) * s, h * 0.5 + (py - y) * s];
  c.lineWidth = 44; c.lineJoin = "round"; c.strokeStyle = "#9A8150"; c.beginPath();
  d.map.xy.forEach((p) => c.lineTo(...at(p))); c.stroke();
  d.map.t.forEach((t, i) => {
    const [x, y] = at(d.map.xy[i]); if (y < -s || y > h + s) return;
    c.fillStyle = d.colors[t]; c.beginPath(); c.roundRect(x - 68, y - 68, 136, 136, 26); c.fill();
    c.fillStyle = "#F4EFE0"; c.beginPath(); c.roundRect(x - 60, y - 60, 120, 120, 20); c.fill();
    if (d.icons[t]) c.drawImage(d.icons[t], x - 38, y - 38, 76, 76);
  });
  const [x, y] = at(d.map.xy[d.pos]);
  c.fillStyle = "#C9A35B"; c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.moveTo(x - 42, y + 30); c.lineTo(x - 12, y - 60); c.lineTo(x + 12, y - 60); c.lineTo(x + 42, y + 30); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = "#E2C384"; c.beginPath(); c.arc(x, y - 74, 30, 0, 7); c.stroke(); c.fill();
}

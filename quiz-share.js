// 分享卡：用 canvas 畫，字一律程式疊上（SPEC「分享卡」）。成績只放正確率與通關章數，不放金額；右下角帶短版聲明。
// 用法：const blob = await drawCard({ who, title, line, dare, url, disc, size }) → PNG Blob。
// size："square"（1080×1080，傳給聊天室）或 "og"（1200×630，連結預覽；稱號與角色放在中間 630×630 安全區）。
import { pic } from "./quiz-ui.js?v=202701021437";
const RED = "#D7141A", INK = "#111111", PAPER = "#F5F2EB", GOLD = "#F2C230";
const SANS = '"Noto Sans TC", "PingFang TC", "Heiti TC", "Microsoft JhengHei", sans-serif';

const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** 斜切黑底白字的大標（傾斜 -8 度），回傳實際寬度。 */
function slab(g, text, x, y, size, { fg = PAPER, bg = INK, shadow = RED, align = "center" } = {}) {
  g.save();
  g.font = `900 ${size}px ${SANS}`;
  const w = g.measureText(text).width + size * 0.9, h = size * 1.45;
  const left = align === "center" ? x - w / 2 : x;
  g.translate(left + w / 2, y);
  g.transform(1, 0, -0.14, 1, 0, 0);  // skewX(-8deg)
  g.fillStyle = shadow; g.fillRect(-w / 2 + 10, -h / 2 + 10, w, h);
  g.fillStyle = bg; g.fillRect(-w / 2, -h / 2, w, h);
  g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-w / 2, -h / 2, w, h);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 0, size * 0.04);
  g.restore();
  return w;
}

export async function drawCard({ who = "miao", icon, bg, title, line, dare, url, disc, size = "square" }) {
  const W = size === "og" ? 1200 : 1080, H = size === "og" ? 630 : 1080;
  const cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = cv.getContext("2d");
  // 底：黑底＋斜切紅帶＋網點
  g.fillStyle = INK; g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath(); g.moveTo(0, H * 0.62); g.lineTo(W, H * 0.18); g.lineTo(W, H * 0.48); g.lineTo(0, H * 0.92); g.closePath();
  g.fillStyle = RED; g.fill(); g.clip();
  g.fillStyle = "rgba(0,0,0,.18)";
  for (let y = 0; y < H; y += 18) for (let x = (y / 18) % 2 ? 9 : 0; x < W; x += 18) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
  g.restore();
  g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.moveTo(0, H * 0.62); g.lineTo(W, H * 0.18); g.stroke();
  // 底圖（有的話蓋掉上面的程式底，等比裁切填滿；壓暗一點讓字清楚）
  if (bg) try {
    const b = await img(pic(bg)), k = Math.max(W / b.width, H / b.height);
    g.drawImage(b, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k);
    g.fillStyle = "rgba(17,17,17,.35)"; g.fillRect(0, 0, W, H);
  } catch { /* 載不到就用程式畫的底 */ }

  // 角色
  try {
    const p = await img(pic(who));
    const ch = size === "og" ? H * 0.9 : H * 0.5, cw = ch * (p.width / p.height || 1);
    const cx = size === "og" ? W / 2 - 150 : W / 2;
    g.drawImage(p, cx - cw / 2, size === "og" ? H - ch : 124, cw, ch);  // 下緣伸進標題黑條，才不會像被切斷
  } catch { /* 圖載不到就只放字 */ }

  // 稱號圖示／通關徽章（左上角）
  if (icon) try {
    const b = await img(pic(icon)), s = size === "og" ? 190 : 230;
    g.drawImage(b, 28, 24, s, s);
  } catch { /* 沒有就不放 */ }

  // 字標（右上角）
  g.font = `900 30px ${SANS}`; g.textAlign = "right"; g.textBaseline = "top";
  g.fillStyle = PAPER; g.fillText("深夜股海猜謎王", W - 36, 30);

  // 稱號、成績、挑戰句
  if (size === "og") {
    slab(g, title, W / 2 + 120, H * 0.42, 64);
    g.font = `900 32px ${SANS}`; g.fillStyle = PAPER; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(line, W / 2 + 120, H * 0.6);
    if (dare) slab(g, dare, W / 2 + 120, H * 0.76, 30, { bg: RED, fg: PAPER, shadow: INK });
  } else {
    slab(g, title, W / 2, H * 0.66, 88);
    g.font = `900 44px ${SANS}`; g.fillStyle = PAPER; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(line, W / 2, H * 0.79);
    if (dare) slab(g, dare, W / 2, H * 0.89, 38, { bg: RED, fg: PAPER, shadow: INK });
  }

  // 網址（左下）、聲明（右下，紅底白字）
  g.font = `700 22px ${SANS}`; g.textBaseline = "bottom";
  if (url) { g.textAlign = "left"; g.fillStyle = "#bbbbbb"; g.fillText(url.replace(/^https?:\/\//, ""), 28, H - 20); }
  if (disc) {
    g.textAlign = "right";
    const w = g.measureText(`※ ${disc}`).width + 20;
    g.fillStyle = RED; g.fillRect(W - 24 - w, H - 52, w, 36);
    g.fillStyle = PAPER; g.fillText(`※ ${disc}`, W - 34, H - 22);
  }
  return new Promise((ok) => cv.toBlob(ok, "image/png"));
}

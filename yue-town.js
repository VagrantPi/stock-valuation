// 牌桌下方的小鎮街景：哪一組牌排好，對應的公會就開工（SPEC §4b）。只負責畫，開工判定在 yue-jobs.js。
// 邏輯高度固定 56 點，依版面放大；一個點就是一個方塊，所以全部座標都取整數。
const H = 56, GY = 49, K = ["s", "f", "m", "c"], O = "#2A1C24";
const HOME = { s: 0.09, f: 0.29, m: 0.71, c: 0.91 };  // 四個公會的位置（寬度比例），中間留給合作
const DOING = { s: "點亮街燈", f: "開保管窗口", m: "砌牆鋪路", c: "煮熱湯" };
const SIDE = { 3: [-25, -14, 24], 4: [-29, -18, 18, 29] };  // 合作時站在工地兩側，中間才看得到蓋了什麼
/** 一件工作的文字。 */
export const jobText = (j, SUIT) => (j.kind === "run" ? `${SUIT[j.suit].full}開工：${DOING[j.suit]}` : j.suits.length === 4 ? "四個公會合作開工" : `${j.suits.map((s) => SUIT[s].name).join("、")}合作開工`);
export { DOING };

export function createTown(cv, { still }) {
  const g = cv.getContext("2d"), img = new Image(); let W = 0, jobs = [], actors = [], site = "house", t = 0, timer = 0, spark = [], bgc = null, sizeKey = "";
  img.onload = () => draw(); img.src = "yue/crew.webp" + (window.SV_Q || "");
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const bx = (x, y, w, h, c) => { r(x - 1, y - 1, w + 2, h + 2, O); r(x, y, w, h, c); };
  function size() {
    const b = cv.getBoundingClientRect(); if (!b.width || !b.height) return false;
    const w = Math.round((b.width / b.height) * H), key = `${w}`; if (key === sizeKey) return true;
    sizeKey = key; W = cv.width = w; cv.height = H; bgc = null; place(true); return true;
  }
  /** 背景：暮色、遠屋、石板路。只畫一次。 */
  function back() {
    bgc = document.createElement("canvas"); bgc.width = W; bgc.height = H; const o = g0(bgc); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    ["#2A2B4A", "#37335A", "#4D3E66", "#6B4C6C", "#8C5E69"].forEach((c, i) => o(0, i * 8, W, 9, c));
    for (let i = 0; i < W / 9; i++) o(rnd() * W, rnd() * 16, 1, 1, "#E9DDB8");
    for (let x = -6; x < W; ) { const w = 16 + rnd() * 14 | 0, h = 12 + rnd() * 9 | 0; o(x, 41 - h, w, h, "#3A2F48"); for (let k = 0; k < 6; k++) o(x - 1 + k * w / 12, 41 - h - k, w + 2 - k * w / 6, 1, "#2C2438"); for (let k = 0; k < w - 7; k += 7) o(x + 4 + k, 45 - h, 2, 3, rnd() > 0.5 ? "#C99A4E" : "#57496A"); x += w + 2 + rnd() * 6 | 0; }
    o(0, 41, W, H - 41, "#54465C"); o(0, 41, W, 1, "#776480");
    for (let y = 43, k = 0; y < H; y += 4, k++) for (let x = -(k % 2) * 5; x < W; x += 10) { o(x, y, 9, 3, rnd() > 0.5 ? "#5F5069" : "#5A4B63"); o(x, y, 9, 1, "#6E5D78"); }
  }
  const g0 = (c) => { const q = c.getContext("2d"); return (x, y, w, h, k) => { q.fillStyle = k; q.fillRect(x | 0, y | 0, Math.ceil(w), Math.ceil(h)); }; };
  const homeX = (s) => Math.round(W * HOME[s]);
  /** 依目前的工作安排每個人站哪裡：先沿用原本的人，不夠再從家裡走出來，多的走回家。 */
  function place(snap) {
    const want = [], sets = jobs.filter((j) => j.kind === "set"), runs = {};
    for (const j of jobs) if (j.kind === "run") { const k = (runs[j.suit] = (runs[j.suit] || 0) + 1); want.push({ s: j.suit, x: homeX(j.suit) + (k - 1) * 9, job: j.key, solo: true }); }
    sets.forEach((j, i) => { const c = siteX(i, sets.length); j.suits.forEach((s, k) => { const n = j.suits.length, off = sets.length > 1 ? (k - (n - 1) / 2) * 9 : SIDE[n === 4 ? 4 : 3][k] * (W < 240 ? 0.85 : 1); want.push({ s, x: Math.round(c + off), job: j.key }); }); });
    for (const s of K) if (!want.some((w) => w.s === s)) want.push({ s, x: homeX(s), job: null });
    const old = [...actors]; actors = want.map((w) => {
      const same = old.findIndex((a) => a.s === w.s && a.job === w.job), k = same >= 0 ? same : old.findIndex((a) => a.s === w.s && !want.some((q) => q.job && q.job === a.job && q.s === a.s));
      const a = k >= 0 ? old.splice(k, 1)[0] : null; return { ...w, at: snap || !W ? w.x : a ? a.at : homeX(w.s) };
    });
    if (!snap) for (const a of old) actors.push({ s: a.s, x: homeX(a.s), at: a.at, job: null, leave: true });
  }
  const siteX = (i, n) => Math.round(W * (0.5 + (i - (n - 1) / 2) * 0.14));
  const arrived = (key) => actors.filter((a) => a.job === key && Math.abs(a.at - a.x) < 1).length;

  // ───────── 各公會的工作：n 是連續月份，越長做得越大；沒開工時畫暗的 ─────────
  const PROP = {
    s(x, runs) { const n = runs.reduce((a, j) => a + j.n - 2, 0), k = Math.max(1, Math.min(4, n)); for (let i = 0; i < k; i++) { const X = x - 14 - i * 7 + (x < 30 ? 7 : 0), on = i < n; r(X, 20, 2, 28, O); if (on) { g.globalAlpha = 0.22; r(X - 5, 11, 12, 13, "#9FE6FF"); g.globalAlpha = 1; } bx(X - 1, 14, 4, 6, on ? (t % 8 < 1 ? "#FFFFFF" : "#C8F4FF") : "#4B4058"); } },
    f(x, runs) { const k = Math.max(1, runs.length); for (let i = 0; i < k; i++) { const X = x - 20 + i * 15, j = runs[i]; bx(X, 24, 12, 24, "#7C8F86"); r(X - 1, 22, 14, 3, j ? "#3C9A72" : "#4A5550"); bx(X + 2, 28, 8, 8, j ? "#FFE08A" : "#3A3344"); if (j) for (let q = 0; q < Math.min(4, j.n - 2); q++) r(X + 2 + q * 2, 39 + (q % 2), 2, 2, "#F4C95A"); } },
    m(x, runs) { const n = Math.min(5, runs.reduce((a, j) => a + j.n - 2, 0)); for (let i = 0; i < Math.max(1, n); i++) for (let y = 0; y < (n ? 3 : 1); y++) { const X = x + 9 + i * 7 - y % 2 * 2; bx(X, 44 - y * 5, 6, 4, n ? ["#B98A6E", "#A5765C", "#C79C80"][(i + y) % 3] : "#5A4A52"); } },
    c(x, runs) { const n = Math.min(4, runs.reduce((a, j) => a + j.n - 2, 0)), X = x - 20; if (n) { r(X + 1, 46, 9, 3, t % 2 ? "#F08A3A" : "#FFC35A"); } bx(X, 38, 11, 7, "#5B5F70"); r(X - 1, 37, 13, 2, n ? "#F2C48A" : "#3E4150"); for (let i = 0; i < n; i++) { const y = 34 - ((t + i * 5) % 14); g.globalAlpha = 0.7; r(X + 1 + (i * 3) % 10 + (y >> 2) % 2, y, 3, 3, "#F8EDD6"); g.globalAlpha = 1; } for (let i = 1; i < n; i++) bx(X + 14 + (i - 1) * 6 - 1, 45, 4, 3, "#E8B26A"); },
  };
  /** 合作蓋的東西：到幾個人就蓋到幾成，全到齊才完工；四家合作比三家大一點。 */
  function build(x, j) {
    const n = arrived(j.key), all = j.suits.length, big = all === 4 ? 1 : 0, done = n >= all, wd = "#B07C4A", lt = "#D9A468";
    if (site === "bridge") { const w = 44 + big * 14, L = x - w / 2; r(L, 46, w, 6, "#4F86B8"); r(L + (t % 6), 48, 8, 1, "#A9D3F0"); r(L + w - 14 - (t % 5), 50, 8, 1, "#A9D3F0"); const p = Math.floor((w / 6) * (n / all)); for (let i = 0; i < p; i++) bx(L + i * 6, 41, 5, 3, i % 2 ? wd : lt); if (done) { r(L, 33, w, 1, O); r(L, 34, w, 1, lt); for (let i = 0; i <= 4; i++) r(L + (i * (w - 2)) / 4, 32, 2, 10, "#8A5A34"); } return; }
    if (site === "dike") { const w = 40 + big * 12, L = x - w / 2; r(L, 24, w, 8, "#4F86B8"); r(L + (t % 7), 26, 9, 1, "#A9D3F0"); const p = Math.ceil((w / 8) * (n / all)); for (let i = 0; i < p; i++) for (let y = 0; y < 2 + big; y++) bx(L + i * 8 - (y % 2) * 2, 43 - y * 6, 7, 5, (i + y) % 2 ? "#D8B98A" : "#C4A272"); return; }
    if (site === "fair") { const c = ["#D65A4A", "#F2E6CC"], L = x - 10; r(L - 3, 12, 1, 36, O); r(L + 23, 12, 1, 36, O); if (n) for (let i = 0; i < 7; i++) r(L - 4 + i * 4, 9, 4, n >= 2 ? 6 : 3, c[i % 2]); if (done) { bx(L + 2, 41, 17, 6, lt); r(L + 5, 39, 3, 2, "#F4C95A"); r(L + 11, 39, 3, 2, "#93DA97"); } return; }
    const w = 30 + big * 12, L = x - w / 2, top = 20 - big * 2; r(L, top + 6, 2, 42 - top, "#8A5A34"); r(L + w - 2, top + 6, 2, 42 - top, "#8A5A34"); r(L, top + 18, w, 1, "#8A5A34");
    const p = Math.round((22 * n) / all); if (n) bx(L + 2, 48 - p, w - 4, p, wd); for (let y = 48 - p + 4; y < 48; y += 5) r(L + 2, y, w - 4, 1, "#8A5A34");
    if (done) { for (let k = 0; k < 8; k++) r(L - 3 + k * 2, top + 6 - k, w + 6 - k * 4, 1, k % 2 ? "#A5502C" : "#C46A40"); bx(x - 4, 38, 8, 10, "#6B4527"); bx(L + 5, 32, 4, 4, "#FFE08A"); bx(L + w - 9, 32, 4, 4, "#FFE08A"); if (big) { r(x, top - 10, 1, 9, O); r(x + 1, top - 10, 7, 4, "#F0C76C"); } }
  }
  function draw() {
    if (!size() || !img.complete || !img.naturalWidth) return; if (!bgc) back();
    g.imageSmoothingEnabled = false; g.drawImage(bgc, 0, 0);
    const sets = jobs.filter((j) => j.kind === "set"); sets.forEach((j, i) => build(siteX(i, sets.length), j));
    for (const s of K) PROP[s](homeX(s), jobs.filter((j) => j.kind === "run" && j.suit === s));
    for (const a of [...actors].sort((p, q) => (p.solo ? 0 : 1) - (q.solo ? 0 : 1))) {
      const go = Math.abs(a.at - a.x) >= 1, f = go ? 3 + (t % 2) : a.job ? 1 + ((t >> 1) + K.indexOf(a.s)) % 2 : 0, flip = go && a.x < a.at;
      g.save(); g.translate(Math.round(a.at), GY - 34 + (a.job && !a.solo ? 3 : 0)); if (flip) g.scale(-1, 1); if (!a.job && !go) g.globalAlpha = 0.72; g.drawImage(img, f * 30, K.indexOf(a.s) * 36, 30, 36, -13, 0, 30, 36); g.restore();
    }
    for (const p of spark) { const d = p.age * 2 + 3; for (let i = 0; i < 8; i++) { const an = (i * Math.PI) / 4; r(p.x + Math.cos(an) * d, 24 + Math.sin(an) * d * 0.8, 2, 2, i % 2 ? "#FFF3D0" : "#F0C76C"); } }
  }
  function tick() {
    if (document.hidden || !cv.getClientRects().length) return; t++;
    const v = Math.max(7, Math.round(W / 36)); for (const a of actors) { const d = a.x - a.at; a.at = Math.abs(d) <= v ? a.x : a.at + Math.sign(d) * v; }
    actors = actors.filter((a) => !a.leave || Math.abs(a.at - a.x) >= 1); for (const p of spark) p.age++; spark = spark.filter((p) => p.age < 6); draw();
  }
  addEventListener("resize", () => { if (cv.getClientRects().length) draw(); });
  return {
    /** 換一批工作。first：剛開局，直接站定。回傳這次新開工的工作。 */
    set(next, { first = false, at = site } = {}) {
      const had = new Set(jobs.map((j) => j.key)), fresh = first ? [] : next.filter((j) => !had.has(j.key)); site = at; jobs = next;
      const s0 = still(); size(); place(first || s0);
      if (!s0) for (const j of fresh) { const i = next.filter((x) => x.kind === "set").indexOf(j); spark.push({ x: j.kind === "run" ? homeX(j.suit) : siteX(i, next.filter((x) => x.kind === "set").length), age: 0 }); }
      clearInterval(timer); if (!s0) timer = setInterval(tick, 110); draw(); return fresh;
    },
    stop() { clearInterval(timer); },
    state: () => ({ W, jobs: jobs.length, moving: actors.some((a) => Math.abs(a.at - a.x) >= 1) }),
  };
}

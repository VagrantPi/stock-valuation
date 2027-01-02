// 深入篇的圖（「認真讀」系列共用）：viewBox 640×300，樣式在 read.css 的 .rd-data。
// base(id, lo, hi, 刻度, [右邊界])＝畫好橫線，回傳 { s 圖, g 會由左往右畫出來的那層, X0, X1, Y }；其他是常用圖形
(() => {
  const NS = "http://www.w3.org/2000/svg", L = 44, T = 16, B = 262;
  const el = (g, n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; g.append(e); return e; };
  function base(id, lo, hi, ticks, X1 = 624) {
    const s = document.getElementById(id), Y = (v) => B - (v - lo) / (hi - lo) * (B - T);
    ticks.forEach((v) => { el(s, "line", { class: v ? "gl" : "zero", x1: L, x2: X1, y1: Y(v), y2: Y(v) }); el(s, "text", { x: L - 8, y: Y(v) + 5, "text-anchor": "end" }, String(v).replace("-", "−")); });
    return { s, g: el(s, "g", { class: "draw" }), X0: L, X1, Y, B };
  }
  const label = (c, x, t, a = "middle") => el(c.s, "text", { x, y: B + 26, "text-anchor": a }, t);
  const val = (c, x, y, t, k = "k", a = "middle") => el(c.g, "text", { class: k, x, y, "text-anchor": a }, String(t).replace("-", "−"));
  const bar = (c, x, w, a, b, k) => el(c.g, "rect", { class: k, x: x - w / 2, width: w, y: Math.min(c.Y(a), c.Y(b)), height: Math.max(1, Math.abs(c.Y(a) - c.Y(b))), rx: Math.min(5, w / 5) });
  const line = (c, v, k) => el(c.g, "path", { class: k, d: v.map((y, i) => `${i ? "L" : "M"}${(c.X0 + i / (v.length - 1) * (c.X1 - c.X0)).toFixed(1)} ${c.Y(y).toFixed(1)}`).join("") });
  /** 最差～最好的範圍，中間一條線是中位數 */
  const range = (c, x, w, [lo, mid, hi], f = (v) => v) => { bar(c, x, w, lo, hi, "b1"); el(c.g, "line", { class: "med", x1: x - w / 2, x2: x + w / 2, y1: c.Y(mid), y2: c.Y(mid) }); val(c, x, c.Y(hi) - 8, f(hi)); val(c, x, c.Y(lo) + 20, f(lo)); val(c, x + w / 2 + 7, c.Y(mid) + 5, f(mid), "", "start"); };
  window.SVDeep = { base, label, val, bar, line, range, el };
})();

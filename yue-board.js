// 月月投的牌桌：畫牌、拖曳、點選替代、鍵盤、落位動畫。規則全在 yue-rules.js；流程（計時、教學、過關）在 yue.js。
import * as R from "./yue-rules.js?v=202701021437";

export const SUIT = {
  s: { full: "魔晶工坊", name: "魔晶", ind: "半導體", ch: "晶", bg: "#1D4E9E" },
  f: { full: "金庫商會", name: "金庫", ind: "金融", ch: "資", bg: "#45AD80" },
  m: { full: "礦山鍛冶場", name: "礦山", ind: "傳產原物料", ch: "原", bg: "#8A3B1C" },
  c: { full: "市集食堂", name: "食堂", ind: "民生消費", ch: "通", bg: "#E8913A" },
};
// 點陣圖形：四個公會的剪影（X 亮面、o 暗面）和 5×7 數字，都是自己畫的
const SHAPE = {
  s: "...XXoXX...|.XXXXoXXXX.|.XXXXoXXXX.|XXXXXoXXXXX|ooooooooooo|XXXXXoXXXXX|XXXXXoXXXXX|ooooooooooo|.XXXXoXXXX.|..XXXoXXX..",
  f: ".....X.....|...XXXXo...|.XXXXXXXXo.|XXXXXXXXXoo|...........|.XX.XXo.Xo.|.XX.XXo.Xo.|.XX.XXo.Xo.|...........|XXXXXXXXXoo",
  m: "...........|.....X.....|....XXo....|....XXo....|...XXXoo...|..XXXXooo..|..XX.Xo.o..|.XX...o..o.|.XXXXXoooo.|XXXXXXooooo",
  c: "...........|XXXXXXXo...|XXXXXXXXo..|XXXXXXX.Xo.|XXXXXX...Xo|XXXXXXX.Xo.|XXXXXXXXo..|ooooooooo..",
};
const DIGIT = ["01110 10001 10011 10101 11001 10001 01110", "00100 01100 00100 00100 00100 00100 01110", "01110 10001 00001 00110 01000 10000 11111", "11110 00001 00001 01110 00001 00001 11110", "00010 00110 01010 10010 11111 00010 00010", "11111 10000 11110 00001 00001 10001 01110", "00110 01000 10000 11110 10001 10001 01110", "11111 00001 00010 00100 01000 01000 01000", "01110 10001 10001 01110 10001 10001 01110", "01110 10001 10001 01111 00001 00010 01100"].map((d) => d.split(" "));
const px = (rows, on, dx = 0) => rows.map((l, y) => [...l].map((k, x) => (on.includes(k) ? `M${x + dx} ${y}h1v1h-1z` : "")).join("")).join("");
const ICON = Object.fromEntries(Object.entries(SHAPE).map(([k, v]) => { const g = v.split("|"), a = px(g, "Xo"); return [k, `<path d="${a}" fill="#2A1C24" stroke="#2A1C24" stroke-width="2"/><path d="${a}" fill="#FFF8E4"/><path d="${px(g, "o")}" fill="#C9A878"/>`]; }));
export function token(s, size = 16) {
  if (s === "J") return `<svg class="tok" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><g shape-rendering="crispEdges"><path d="M8 0h8v2h4v2h2v4h2v8h-2v4h-2v2h-4v2H8v-2H4v-2H2v-4H0V8h2V4h2V2h4z" fill="#2A1C24"/><path d="M8 2h8v2h4v4h2v8h-2v4h-4v2H8v-2H4v-4H2V8h2V4h4z" fill="#FFF0B0"/><path d="M8 20h8v-2h2v-2h2V8h2v8h-2v4h-4v2H8z" fill="#D79A2B"/></g><text x="12" y="12.4" fill="#2A1C24" font-size="12" font-weight="900" text-anchor="middle" dominant-baseline="central">萬</text></svg>`;
  return `<svg class="tok" width="${size}" height="${size}" viewBox="-1 -1.5 13 13" shape-rendering="crispEdges" aria-hidden="true">${ICON[s]}</svg>`;
}
const num = (n) => { const d = String(n), w = d.length * 6 - 1; return `<svg class="num" viewBox="0 0 ${w} 7" style="aspect-ratio:${w}/7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${[...d].map((c, i) => px(DIGIT[c], "1", i * 6)).join("")}"/></svg>`; };
/** 牌的說法：短的給狀態列，長的給報讀。as 是金幣代表的牌。 */
export const shortName = (id) => (R.isJoker(id) ? "萬用金幣" : `${SUIT[R.suitOf(id)].name} ${R.numOf(id)}`);
function label(id, as, mine) {
  const nm = (s, n) => (n === 13 ? `${s ? SUIT[s].full : ""} 13，豐收祭` : `${s ? SUIT[s].full : ""} ${n} 月`);
  const t = R.isJoker(id) ? `萬用金幣${as ? `，代替${nm(as.s, as.n)}` : ""}` : `${SUIT[R.suitOf(id)].full}，${SUIT[R.suitOf(id)].ind}，${R.numOf(id) === 13 ? "13，豐收祭" : R.numOf(id) + " 月"}`;
  return t + (mine ? "，本回合放的" : "");
}
/** 目前版面的牌尺寸：t 桌面牌寬、th 高，h 手牌寬、hh 高；flow＝一列可以排多組。CSS 的 --tw/--th/--hw/--hh 要一致。 */
export const dims = () => (innerWidth >= 1600 && innerHeight >= 880 ? { t: 76, th: 99, h: 84, hh: 112, flow: true } : innerWidth >= 1000 ? { t: 60, th: 78, h: 68, hh: 90, flow: true } : innerWidth > 720 && innerHeight >= 560 ? { t: 52, th: 68, h: 56, hh: 74, flow: true } : { t: 40, th: 52, h: 44, hh: 58, flow: false });
/** 牌面。as：金幣代表的牌（放上桌、那組合法時）。 */
export function tileHtml(id, { as, w = 40, mine, cls = "", tab = 0 } = {}) {
  const j = R.isJoker(id), s = R.suitOf(id), n = R.numOf(id), narrow = w < 32, k = w >= 50 ? w * 0.46 : 19;
  const face = j
    ? `<span class="band">${token("J", narrow ? 14 : k + 1)}</span><b class="${as ? "as" : ""}">${as ? num(as.n) : ""}</b><small>${as ? (as.s ? "=" + SUIT[as.s].name : "=" + as.n) : "萬用"}</small>`
    : `<span class="band">${token(s, narrow ? 14 : k)}</span><b>${num(n)}</b><small>${SUIT[s].name}</small>${n === 13 ? '<i class="fest" aria-hidden="true">祭</i>' : ""}`;
  return `<button type="button" class="yt ${j ? "J" : s}${n === 13 ? " n13" : ""}${narrow ? " nar" : ""}${mine ? " mine" : ""} ${cls}" data-id="${id}" tabindex="${tab}" aria-label="${label(id, as, mine)}">${face}</button>`;
}

const WHY = { few: "Z19", suit: "Z20", seq: "Z21", dup: "Z22", many: "Z23", wrap: "Z24", joker: "Z25", hold: "Z26", swap: "Z27", notmine: "Z17", ice: "Z59" };

/**
 * 建一張牌桌。el：{ table 桌面, band 開新組放置帶, hand 手牌區, status 狀態列, live 報讀, pop 泡泡選單, prev 放大預覽 }。
 * copy：文案；opt：{ guard(動作, 牌, 目標) → 要擋下時回傳要說的話, onChange(動作, 牌), onReject(原因), still() 減少動態, big() 大字, sfx(名稱) }。
 */
export function createBoard(el, copy, opt) {
  let P = null, mode = {}, sel = [], drag = null, on = true, skipClick = false, hint = null, scrollT = 0;
  const whyText = (w) => (w === "mix" ? copy.MIX : copy[WHY[w]] || "");
  const $t = (id) => el.root.querySelector(`.yt[data-id="${id}"]`);
  const mine = (id) => P.start.hand.includes(id) || P.out.includes(id);

  // ───────── 畫面 ─────────
  function rows() {
    const d = dims(), W = el.table.clientWidth - (d.flow ? 40 : 8), out = [], b = P.board;  // 左右各留 4 給外框；寬版另扣桌面內距 16×2
    if (d.flow) {  // 寬版：一列放得下幾組就放幾組
      const max = opt.big() ? Math.round(d.t * 1.12) : d.t; let x = 0;
      for (const g of b) {
        const n = g.t.length, w = Math.min(max, Math.floor((W - (n - 1) * 3) / n)), need = n * w + (n - 1) * 3, r = out[out.length - 1];
        if (r && w === max && r.w === max && x + 26 + need <= W) { r.gs.push(g); x += 26 + need; } else { out.push({ gs: [g], w, g: 3 }); x = need; }
      }
      return out;
    }
    for (let i = 0; i < b.length; i++) {
      const n = b[i].t.length, m = b[i + 1]?.t.length;
      if (!opt.big() && n <= 4 && m <= 4) { out.push({ gs: [b[i], b[i + 1]], w: Math.min(40, Math.floor((W - 14 - (n + m - 2) * 3) / Math.max(n + m, 7))), g: 3 }); i++; } else {
        const max = opt.big() ? 44 : 40, g = n * max + (n - 1) * 3 <= W ? 3 : 2;
        out.push({ gs: [b[i]], w: Math.min(max, Math.floor((W - (n - 1) * g) / n)), g });
      }
    }
    return out;
  }
  /** m：{ live 即時標合法, bad: Set(按完成時不合法的組) } */
  function render(p = P, m = mode, from = null) {
    const old = new Map();
    if (P && !opt.still()) el.root.querySelectorAll(".yt[data-id]").forEach((t) => old.set(t.dataset.id, t.getBoundingClientRect()));
    if (from) for (const [k, r] of from) old.set(k, r);
    const focus = document.activeElement?.dataset?.id;
    P = p; mode = m; sel = sel.filter((id) => P.hand.includes(id) || P.hold.includes(id) || R.groupOf(P, id));
    el.table.innerHTML = rows().map((r) => `<div class="yrow">${r.gs.map((g) => groupHtml(g, r)).join('<span class="cut" aria-hidden="true"></span>')}</div>`).join("") + '<div class="yend"></div>';
    el.hand.innerHTML = P.hold.map((id) => `<span class="hold">${tileHtml(id, { w: dims().h })}<em>${copy.Z18}</em></span>`).join("") + P.hand.map((id) => tileHtml(id, { w: dims().h })).join("") + (P.hand.length + P.hold.length ? "" : `<span class="none" aria-hidden="true">✓</span>`);
    paintSel(); paintHint(); more();
    if (focus) $t(focus)?.focus({ preventScroll: true });
    if (old.size && !opt.still()) el.root.querySelectorAll(".yt[data-id]").forEach((t) => {
      const a = old.get(t.dataset.id), b = t.getBoundingClientRect(); if (!a) return;
      const dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) < 2) return;
      t.animate([{ transform: `translate(${dx}px,${dy}px) scale(${a.width / b.width})`, transformOrigin: "0 0", zIndex: 5 }, { transform: "none", transformOrigin: "0 0", zIndex: 5 }], { duration: mode.slow ? 300 : 150, easing: "cubic-bezier(0,0,.2,1)" });
    });
  }
  function groupHtml(g, r) {
    const c = R.checkGroup(g.t), ice = P.ice && g.t.some((t) => R.wasOnBoard(P, t));
    const show = mode.live || mode.bad?.has(g.id), few = c.why === "few" && !mode.bad?.has(g.id);
    const st = c.ok ? (mode.live ? "ok" : "") : show ? (few ? "few" : "bad") : "";
    const i = P.board.indexOf(g) + 1, kind = c.ok ? (c.kind === "run" ? "順子" : "同數群") : "";
    return `<div class="yg ${st}${ice ? " ice" : ""}" data-g="${g.id}" role="group" aria-label="第 ${i} 組，${g.t.map(shortName).join("、")}${kind ? "，" + kind : ""}${st === "ok" ? "，" + copy.Z28 : st === "bad" ? "，" + whyText(c.why) : ""}${ice ? "，" + copy.Z59 : ""}" style="--w:${r.w}px;--g:${r.g}px">
      <div class="tiles">${g.t.map((id, k) => tileHtml(id, { w: r.w, as: c.ok && R.isJoker(id) ? c.as[k] : null, mine: P.start.hand.includes(id) })).join("")}</div>
      ${st === "ok" ? '<i class="seal" aria-hidden="true">✓</i>' : ""}${ice ? '<i class="lock" aria-hidden="true"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="2.8" y="7" width="10.4" height="7.2" rx="1.4" fill="currentColor"/></svg></i>' : ""}
      ${st === "bad" ? `<p class="why"><b aria-hidden="true">⚠</b>${whyText(c.why)}</p>` : ""}</div>`;
  }
  function say(t, bad) { el.status.textContent = t; el.status.classList.toggle("bad", !!bad); if (bad) el.live.textContent = t; }
  function idle() { say(sel.length === 1 ? copy.Z07.replace("{公會簡稱} {n}", shortName(sel[0])) : sel.length ? `已選 ${sel.length} 張` : copy.Z06); }
  function paintSel() {
    el.root.querySelectorAll(".yt.sel").forEach((t) => t.classList.remove("sel"));
    for (const id of sel) $t(id)?.classList.add("sel");
    el.root.classList.toggle("picking", sel.length > 0);
    const id = sel.length === 1 ? sel[0] : null;
    el.prev.hidden = !id;
    if (id) { const j = R.isJoker(id), s = SUIT[R.suitOf(id)]; el.prev.className = "yprev " + (j ? "J" : R.suitOf(id)); el.prev.innerHTML = j ? `${token("J", 40)}<small>萬用金幣・可代替任何一張</small>` : `<b>${s.full}</b>${token(R.suitOf(id), dims().flow ? 40 : 26)}<strong>${num(R.numOf(id))}</strong><small>${s.ind}</small>`; }
    opt.onSelect?.(sel.length);
  }
  function select(ids) { sel = ids; closePop(); paintSel(); idle(); }

  // ───────── 動作 ─────────
  function act(name, ids, to, from) {
    if (!on) return false;
    const stop = opt.guard?.(name, ids, to);
    if (stop) { say(stop, true); opt.sfx("bad"); render(P, mode, from); return false; }
    const w = name === "place" ? R.place(P, ids, to) : name === "split" ? R.split(P, ids[0]) : name === "back" ? R.takeBack(P, ids[0]) : R.swap(P, ids[0], to);
    sel = []; closePop();
    if (w && w !== "same") { mode.bad = null; render(P, mode, from); say(name === "back" && w === "notmine" ? copy.Z17 : whyText(w), true); opt.sfx("bad"); if (w === "ice") shake(); opt.onReject?.(w); return false; }
    mode.bad = null; hint = null;
    render(P, mode, from); idle();
    if (!w) { opt.sfx(name === "swap" ? "coin" : name === "split" ? "split" : "put"); opt.onChange?.(name, ids); }
    return !w;
  }
  function shake() { if (opt.still()) return; el.table.querySelectorAll(".lock").forEach((l) => l.animate([{ transform: "rotate(0)" }, { transform: "rotate(-14deg)" }, { transform: "rotate(12deg)" }, { transform: "rotate(0)" }], { duration: 240 })); }

  // ───────── 泡泡選單 ─────────
  function openPop(at, items) {
    el.pop.innerHTML = items.map((x, i) => `<button type="button" data-i="${i}">${x[0]}</button>`).join("");
    el.pop.hidden = false;
    const r = at.getBoundingClientRect(), b = el.pop.getBoundingClientRect(), box = el.root.getBoundingClientRect();
    const x = Math.max(box.left + 4, Math.min(box.right - b.width - 4, r.left + r.width / 2 - b.width / 2)), up = r.top - b.height - 8;
    el.pop.style.left = x + "px"; el.pop.style.top = (up > box.top + 4 ? up : r.bottom + 8) + "px";
    el.pop.querySelectorAll("button").forEach((q) => (q.onclick = (e) => { e.stopPropagation(); const f = items[+q.dataset.i][1]; closePop(); f(); }));
    el.pop.dataset.for = at.dataset.id;
    if (openPop.kb) el.pop.querySelector("button").focus();
  }
  function closePop() { el.pop.hidden = true; el.pop.dataset.for = ""; el.table.querySelectorAll(".yt.asked").forEach((t) => t.classList.remove("asked")); }
  function tapBoard(t) {
    const id = t.dataset.id, g = R.groupOf(P, id), i = g.t.indexOf(id), last = g.t.length - 1, cancel = [copy.Z15, () => select([])];
    t.classList.add("asked");
    if (sel.length && !(sel.length === 1 && sel[0] === id)) {
      const ids = sel, put = (near, side) => () => act("place", ids, { near, side }), items = [];
      if (ids.length === 1 && R.isJoker(id) && R.canSwap(P, ids[0], id)) items.push([copy.Z16, () => act("swap", ids, id)]);
      if (i === 0 || i === last) items.push([copy.Z09, put(g.t[0], "L")], [copy.Z10, put(g.t[last], "R")]);
      else items.push([copy.Z11, put(id, "L")], [copy.Z12, put(id, "R")]);
      return openPop(t, [...items, cancel]);
    }
    const w = R.lockedWhy(P, id);
    if (w) { t.classList.remove("asked"); say(whyText(w), true); if (w === "ice") shake(); opt.sfx("bad"); opt.onReject?.(w); return; }
    openPop(t, [...(i > 0 ? [[copy.Z13, () => act("split", [id])]] : []), [copy.Z14, () => select([id])], cancel]);
  }
  function tapHandArea() {
    const back = sel.filter((id) => R.groupOf(P, id));
    if (back.length) act("back", back); else select([]);
  }
  el.root.addEventListener("click", (e) => {
    if (e.target.closest(".want")) return;  // 委託有自己的按鈕
    if (skipClick) { skipClick = false; return; }
    if (!on || !P) return;
    openPop.kb = e.detail === 0;
    const t = e.target.closest(".yt[data-id]");
    if (t && el.table.contains(t)) { const again = !el.pop.hidden && el.pop.dataset.for === t.dataset.id; closePop(); if (!again) tapBoard(t); return; }
    if (t) { const id = t.dataset.id; closePop(); if (sel.some((x) => R.groupOf(P, x))) return tapHandArea(); select(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]); opt.sfx("tap"); return; }
    if (e.target.closest("[data-band]")) { if (sel.length) act("place", sel, { fresh: true }); return; }
    if (el.hand.contains(e.target)) return tapHandArea();
    if (el.table.contains(e.target)) { if (!el.pop.hidden) closePop(); else select([]); }
  });
  document.addEventListener("keydown", (e) => {
    if (!on || !P || !el.root.getClientRects().length) return;
    if (e.key === "Escape") { if (drag) cancelDrag(); select([]); }
    if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); opt.onUndoKey?.(); }
  });

  // ───────── 拖曳 ─────────
  el.root.addEventListener("pointerdown", (e) => {
    skipClick = false;
    const t = e.target.closest(".yt[data-id]");
    if (!t || !on || drag || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { id: t.dataset.id, t, x0: e.clientX, y0: e.clientY, pid: e.pointerId, lift: e.pointerType === "mouse" ? 0 : 36, live: false };
  });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.live) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) <= 6) return; if (!startDrag()) return; }
    e.preventDefault();
    drag.x = e.clientX; drag.y = e.clientY; moveDrag();
  }, { passive: false });
  addEventListener("pointerup", (e) => { if (drag && e.pointerId === drag.pid) { if (drag.live) { skipClick = true; setTimeout(() => (skipClick = false), 60); drop(); } else drag = null; } });
  addEventListener("pointercancel", (e) => { if (drag && e.pointerId === drag.pid) cancelDrag(); });
  function startDrag() {
    const id = drag.id, w = R.lockedWhy(P, id);
    if (w) { drag = null; skipClick = true; setTimeout(() => (skipClick = false), 400); say(whyText(w), true); if (w === "ice") shake(); opt.sfx("bad"); opt.onReject?.(w); return false; }
    closePop();
    drag.ids = sel.includes(id) && sel.every((x) => !R.groupOf(P, x)) ? [...sel] : [id];
    drag.live = true; drag.r = drag.t.getBoundingClientRect();
    try { el.root.setPointerCapture(drag.pid); } catch {}
    drag.d = dims(); el.ghost.innerHTML = tileHtml(id, { w: drag.d.h, tab: -1 }) + (drag.ids.length > 1 ? `<span class="cnt">${drag.ids.length}</span>` : "");
    el.ghost.querySelector(".yt").removeAttribute("data-id"); el.ghost.hidden = false;
    for (const x of drag.ids) $t(x)?.classList.add("away");
    el.root.classList.add("dragging"); say(drag.ids.length > 1 ? `已選 ${drag.ids.length} 張` : `已選：${shortName(id)}`);
    if (!opt.still()) el.ghost.firstChild.animate([{ transform: "scale(1)" }, { transform: "scale(1.2)" }], { duration: 100 });
    opt.sfx("tap"); try { navigator.vibrate?.(8); } catch {}
    opt.onDrag?.(true);
    return true;
  }
  function moveDrag() {
    const x = drag.x, y = drag.y - drag.lift;
    el.ghost.style.transform = `translate(${x - drag.d.h / 2}px,${y - drag.d.hh / 2}px)`;
    drag.to = target(x, y); paintTarget(drag.to);
    const r = el.table.getBoundingClientRect(), dir = x < r.left || x > r.right ? 0 : y < r.top + 18 && y > r.top - 30 ? -1 : y > r.bottom - 18 && y < r.bottom + 6 ? 1 : 0;
    if (dir !== drag.dir) { drag.dir = dir; clearInterval(scrollT); if (dir) scrollT = setInterval(() => { el.table.scrollBy({ top: dir * 58, behavior: opt.still() ? "auto" : "smooth" }); }, 500); }
  }
  /** 牌現在的位置對到哪裡：手牌區、換金幣、某組的某個縫、或開新組。 */
  function target(x, y) {
    const h = el.hand.getBoundingClientRect(), tb = el.table.getBoundingClientRect(), bd = el.band.getBoundingClientRect();
    if (y > h.top - 4) return { hand: true };
    if (y > bd.top - 6) return { fresh: true, band: true };
    let best = null;
    for (const g of el.table.querySelectorAll(".yg")) {
      const ts = [...g.querySelectorAll(".yt")]; if (ts.every((t) => drag.ids.includes(t.dataset.id))) continue;
      const r = g.querySelector(".tiles").getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      if (dx > drag.d.t || dy > drag.d.t * 0.75) continue;
      const d = Math.hypot(dx, dy * 2); if (!best || d < best.d) best = { d, ts };
    }
    if (!best) { const g = buddy(); return g ? slot([...el.table.querySelectorAll(`.yg[data-g="${g.id}"] .yt`)], x) : { fresh: true }; }
    for (const t of best.ts) if (drag.ids.length === 1 && R.isJoker(t.dataset.id) && R.canSwap(P, drag.id, t.dataset.id)) { const r = t.getBoundingClientRect(); if (x > r.left && x < r.right) return { swap: t.dataset.id, t }; }
    return slot(best.ts, x);
  }
  /** 放進這組的哪個縫：同公會依數字排到該在的位置，其他情況看手指偏左或偏右。 */
  function slot(els, x) {
    const ts = els.filter((t) => !drag.ids.includes(t.dataset.id)), ids = ts.map((t) => t.dataset.id), id = drag.id, one = (t, side) => ({ near: t.dataset.id, side, t });
    if (drag.ids.length === 1 && !R.isJoker(id) && ids.every((t) => !R.isJoker(t) && R.suitOf(t) === R.suitOf(id))) { const k = ids.findIndex((t) => R.numOf(t) > R.numOf(id)); return k < 0 ? one(ts[ts.length - 1], "R") : one(ts[k], "L"); }
    let hit = null;
    for (const t of ts) { const r = t.getBoundingClientRect(), c = r.left + r.width / 2, d = Math.abs(x - c); if (!hit || d < hit.d) hit = { d, t, side: x < c ? "L" : "R" }; }
    return one(hit.t, hit.side);
  }
  /** 放在空白處時要併進去的那一組：這回合自己放的、不到 3 張、接得上，而且只有一組符合。 */
  function buddy() {
    const id = drag.id; if (drag.ids.length !== 1 || R.isJoker(id)) return null;
    const s = R.suitOf(id), n = R.numOf(id), fit = P.board.filter((g) => {
      const t = g.t.filter((x) => x !== id); if (!t.length || t.length > 2 || t.some((x) => R.isJoker(x) || !mine(x))) return false;
      const ns = t.map(R.numOf), ss = t.map(R.suitOf);
      if (ss.every((x) => x === s)) return !ns.includes(n) && Math.max(n, ...ns) - Math.min(n, ...ns) <= 4;
      return ns.every((x) => x === n) && !ss.includes(s) && new Set(ss).size === ss.length;
    });
    return fit.length === 1 ? fit[0] : null;
  }
  function paintTarget(to) {
    el.band.classList.toggle("on", !!to?.band); el.hand.classList.toggle("on", !!to?.hand);
    el.table.querySelectorAll(".yg.tgt").forEach((g) => g.classList.remove("tgt")); (to?.swap || to?.near ? to.t.closest(".yg") : null)?.classList.add("tgt");
    const free = to?.fresh && !to.band; el.slot.hidden = !free;
    if (free) {  // 新組會出現的位置：最後一列還放得下就接在右邊，否則另起一列
      const tb = el.table.getBoundingClientRect(), row = [...el.table.querySelectorAll(".yrow")].pop(), gs = row ? [...row.querySelectorAll(".yg")].filter((g) => [...g.querySelectorAll(".yt")].some((t) => !drag.ids.includes(t.dataset.id))) : [];
      const r = (drag.d.flow ? gs.length && gs[gs.length - 1].getBoundingClientRect().right + 24 + drag.d.t <= tb.right - 4 : gs.length === 1 && gs[0].querySelectorAll(".yt").length <= 4 && !opt.big()) ? gs[gs.length - 1].querySelector(".tiles").getBoundingClientRect() : null, rr = row?.getBoundingClientRect();
      const x = r ? r.right + 16 : tb.left + 12, y = r ? r.top : rr ? rr.bottom + 6 : tb.top + 8;
      if (y + drag.d.th > tb.bottom) el.slot.hidden = true; else el.slot.style.cssText = `left:${x}px;top:${y}px`;
    }
    el.table.querySelectorAll(".yt.swap").forEach((t) => t.classList.remove("swap"));
    if (to?.swap) to.t.classList.add("swap");
    el.line.hidden = !to?.near;
    if (to?.near) { const r = to.t.getBoundingClientRect(); el.line.style.cssText = `left:${(to.side === "L" ? r.left - 4 : r.right - 1) }px;top:${r.top - 4}px;height:${r.height + 8}px`; }
  }
  function endDrag() { clearInterval(scrollT); paintTarget(null); opt.onDrag?.(false); el.ghost.hidden = true; el.root.classList.remove("dragging"); el.root.querySelectorAll(".away").forEach((t) => t.classList.remove("away")); const d = drag; drag = null; return d; }
  function cancelDrag() { const live = drag?.live; endDrag(); if (live) idle(); }
  function drop() {
    const gr = el.ghost.firstChild.getBoundingClientRect(), d = endDrag(), to = d.to || { hand: true }, from = new Map(d.ids.map((x) => [x, gr]));
    if (to.hand) { if (d.ids.some((x) => R.groupOf(P, x))) act("back", d.ids, null, from); else { sel = []; render(P, mode, from); idle(); } return; }
    if (to.swap) return act("swap", d.ids, to.swap, from);
    if (act("place", d.ids, to.fresh ? { fresh: true } : { near: to.near, side: to.side }, from) && !opt.still()) $t(d.id)?.closest(".yg")?.querySelector(".tiles").animate([{ boxShadow: "0 0 0 4px #F0C76C, 0 0 18px #F0C76C" }, { boxShadow: "0 0 0 4px #F0C76C00, 0 0 18px #F0C76C00" }], { duration: 420, easing: "ease-out" });
  }
  el.root.addEventListener("contextmenu", (e) => e.preventDefault());  // 長按不跳系統選單

  // ───────── 提示、捲動 ─────────
  function paintHint() {
    el.root.querySelectorAll(".yt.hint").forEach((t) => t.classList.remove("hint")); el.band.classList.remove("hint");
    if (!hint) return;
    const t = $t(hint.id); t?.classList.add("hint"); if (hint.to === "new") el.band.classList.add("hint"); else if (hint.to) $t(hint.to)?.classList.add("hint", "to");
  }
  function showHint(id, to) { hint = { id, to }; paintHint(); $t(id)?.scrollIntoView({ block: "nearest" }); const h = hint; setTimeout(() => { if (hint === h) { hint = null; paintHint(); } }, 3000); }
  function more() { const over = el.table.scrollHeight > el.table.clientHeight + 4; el.table.classList.toggle("over", over); el.up.hidden = el.down.hidden = !over; el.up.disabled = el.table.scrollTop < 4; el.down.disabled = el.table.scrollTop > el.table.scrollHeight - el.table.clientHeight - 4; }
  el.table.addEventListener("scroll", () => { closePop(); more(); }, { passive: true });
  el.up.onclick = () => el.table.scrollBy({ top: -58, behavior: "smooth" }); el.down.onclick = () => el.table.scrollBy({ top: 58, behavior: "smooth" });
  addEventListener("resize", () => { if (P && el.root.getClientRects().length && !drag) render(); });

  return {
    render, say, idle, showHint, whyText,
    enable(v) { on = v; if (!v) { if (drag) cancelDrag(); closePop(); sel = []; if (P) paintSel(); } },
    clear() { if (drag) cancelDrag(); select([]); },
    tile: $t,
    /** 教學講解中從手牌滑起來：直接接手這次拖曳。x0、y0 是手指按下的地方。 */
    grab(id, e, x0, y0) {
      const t = $t(id); if (!on || drag || !t) return;
      drag = { id, t, x0, y0, pid: e.pointerId, lift: e.pointerType === "mouse" ? 0 : 36, live: false };
      if (startDrag()) { drag.x = e.clientX; drag.y = e.clientY; moveDrag(); }
    },
  };
}

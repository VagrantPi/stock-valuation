// 「深夜股海猜謎王」的題目元件：每種題型一個函式，畫在 ctx.panel，回傳 Promise<{ ok, timeout, ... }>。
// 計分交給 quiz-rules.js；倒數、道具列、音效由 quiz.js 透過 ctx 提供：
//   ctx.panel 題目區；ctx.timer(sec) → { done: Promise, stop(), add(n), left() }；ctx.itemBar({ 道具: 用法 })；ctx.sfx(名稱)；ctx.shuffle(陣列)
// 鍵盤：數字鍵 1～4 選選項（是非：1＝對、2＝錯）。
// 圖檔：quiz/img/manifest.json（scripts/build_art.mjs 產生）記著每個檔的雜湊與大小。
// 名稱不帶副檔名時依清單挑 webp → jpg → svg（正式美術優先，沒有就用佔位 svg）；網址帶 ?h=雜湊，讓 service worker 永久快取。
let MF = {};
export const setManifest = (m) => { MF = m || {}; };
export const artSize = (f) => MF[f]?.size || 0;
export const artFile = (name) => name.includes(".") ? name : [".webp", ".jpg", ".svg"].map((e) => name + e).find((f) => MF[f]) || name + ".svg";
export const pic = (name) => { const f = artFile(name); return `quiz/img/${f}` + (MF[f] ? `?h=${MF[f].h}` : ""); };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** 只回答一次：第一個呼叫 finish 的結果算數，之後的忽略。 */
function once(res, cleanup) {
  let done = false;
  return (r) => { if (done) return; done = true; cleanup?.(); res(r); };
}

/** 數字鍵選選項；回傳取消函式。 */
function keys(btns) {
  const on = (e) => { const i = Number(e.key) - 1; if (i >= 0 && i < btns.length && !btns[i].disabled) { e.preventDefault(); btns[i].click(); } };
  addEventListener("keydown", on);
  return () => removeEventListener("keydown", on);
}

/** 每題共用的道具：延長 5 秒、查證（關卡有 hint 才能用）；extra 是這題型專屬的（例：刪去兩個）。 */
function tools(ctx, T, lv, extra = {}) {
  const items = { plus5: () => T.add(5), ...extra };
  if (lv?.hint) items.hint = () => {
    const p = document.createElement("p");
    p.className = "nq-hint"; p.textContent = `查證：${lv.hint}`;
    ctx.panel.prepend(p);
  };
  ctx.itemBar(items);
}
/** 題目上方的小提醒（例：費率）。 */
const note = (lv) => (lv?.note ? `<p class="nq-note">${esc(lv.note)}</p>` : "");

/** 選項題共用：是非、三選一、四選一、反駁戰、誰在說謊都是「點一個按鈕」。who＝每個選項前面的說話者名字（可省略）。 */
function choice(ctx, { q, opts, a, sec, cls = "", head = "", cut = false, lv = null, who = null, mix = false }) {
  if (mix) {  // 選項每次重洗（說話者跟著選項走），正解位置背不起來
    const ord = ctx.shuffle(opts.map((_, i) => i));
    opts = ord.map((i) => opts[i]); if (who) who = ord.map((i) => who[i]); a = ord.indexOf(a);
  }
  const P = ctx.panel;
  P.innerHTML = `${head}${note(lv)}<p class="nq-q">${esc(q)}</p><div class="nq-opts ${cls}">${opts.map((o, i) =>
    `<button type="button" class="nq-opt" data-i="${i}"><i>${i + 1}</i><span>${who ? `<b class="nq-by">${esc(who[i])}</b>` : ""}${esc(o)}</span></button>`).join("")}</div>`;
  const btns = [...P.querySelectorAll(".nq-opt")];
  return new Promise((res) => {
    const T = ctx.timer(sec);
    const off = keys(btns);
    const finish = once(res, () => { T.stop(); off(); ctx.itemBar({}); btns.forEach((b) => (b.disabled = true)); });
    btns.forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i), ok = i === a;
      ctx.sfx("click");
      b.classList.add("pick");
      btns[a].classList.add("right");
      if (!ok) b.classList.add("wrong");
      finish({ ok, pick: i });
    }));
    T.done.then(() => { btns[a].classList.add("right"); finish({ ok: false, timeout: true }); });
    tools(ctx, T, lv, cut ? { cut2: () => {
      const wrong = ctx.shuffle(btns.map((_, i) => i).filter((i) => i !== a)).slice(0, 2);
      for (const i of wrong) { btns[i].disabled = true; btns[i].classList.add("cut"); }
    } } : {});
  });
}

/** 是非二選一：a＝0 對、1 錯。 */
export const tf = (ctx, q, lv) => choice(ctx, { q: q.q, opts: ["對", "錯"], a: q.a, sec: lv.sec, cls: "two", lv });
/** 三選一：選項在關卡上（例：利多／利空／雜訊）。 */
export const tri = (ctx, q, lv) => choice(ctx, { q: q.q, opts: lv.opts, a: q.a, sec: lv.sec, cls: "three", lv });
/** 四選一：第一章可用「刪去兩個」。 */
export const mc = (ctx, q, lv) => choice(ctx, { q: q.q, opts: q.opts, a: q.a, sec: lv.sec, cut: true, lv, mix: true });

/** 反駁戰一回合：正解混進三個錯誤選項。 */
export function rebut(ctx, q, lv, who) {
  const opts = ctx.shuffle([q.ok, ...q.no]);
  const head = `<p class="nq-says"><b>${esc(who)}</b>${esc(q.q)}</p>`;
  return choice(ctx, { q: "選出最有根據的反駁", opts, a: opts.indexOf(q.ok), sec: lv.sec, head, cls: "boss", lv });
}

/** 誰在說謊：三人各說一句；說話的人每題隨機排（說錯的人不固定是誰），題目有 by 就照 by。 */
export function liar(ctx, q, lv, names) {
  const who = (q.by || ctx.shuffle(lv.speakers)).map((k) => names[k]);  // 最終章固定說話者（by），其他章隨機
  return choice(ctx, { q: "三句話裡只有一句錯，是誰說錯？", opts: q.says, a: q.a, sec: lv.sec, cls: "liar", lv, who, mix: true });
}

/** 信心下注：先在 stakeSec 秒內選押多少（時間到押最小的），再四選一。回傳 { ok, stake, timeout }。 */
export async function stake(ctx, q, lv, options) {
  const P = ctx.panel;
  P.innerHTML = `<p class="nq-q">這題你有多少把握？先押本金</p><div class="nq-opts three">${options.map((o, i) =>
    `<button type="button" class="nq-opt" data-i="${i}" ${o.ok ? "" : "disabled"}><i>${i + 1}</i><span>${(o.v / 10000).toLocaleString()} 萬</span></button>`).join("")}</div>
    <p class="nq-dim">答對加回押注，答錯扣掉押注</p>`;
  const btns = [...P.querySelectorAll(".nq-opt")];
  const v = await new Promise((res) => {
    const T = ctx.timer(lv.stakeSec);
    const off = keys(btns);
    const finish = once(res, () => { T.stop(); off(); });
    btns.forEach((b) => b.addEventListener("click", () => { ctx.sfx("coin"); finish(options[Number(b.dataset.i)].v); }));
    T.done.then(() => finish(options.find((o) => o.ok).v));
    ctx.itemBar({});  // 延長 5 秒只能在作答時用
  });
  const r = await choice(ctx, { q: q.q, opts: q.opts, a: q.a, sec: lv.sec, lv, mix: true, head: `<p class="nq-bet">押注 ${(v / 10000).toLocaleString()} 萬</p>` });
  return { ...r, stake: v };
}

/**
 * 排序：拖曳卡片（或點兩張交換）排出順序，按「確定」或時間到以當下順序計分。
 * 回傳 { ok, order, timeout }。
 */
export function sort(ctx, q, lv) {
  const P = ctx.panel;
  let order = ctx.shuffle(q.items);
  while (order.every((x, i) => x === q.items[i])) order = ctx.shuffle(q.items);  // 不要一開始就排好
  P.innerHTML = `<p class="nq-q">${esc(q.q)}</p><ol class="nq-sort"></ol><button type="button" class="nq-btn nq-ok">確定</button>
    <p class="nq-dim">拖曳卡片排順序；也可以點兩張交換</p>`;
  const list = P.querySelector(".nq-sort");
  const draw = () => { list.innerHTML = order.map((t, i) => `<li data-i="${i}" tabindex="0"><i>${i + 1}</i><span>${esc(t)}</span></li>`).join(""); };
  draw();
  let sel = null, drag = null;
  const swap = (a, b) => { [order[a], order[b]] = [order[b], order[a]]; draw(); ctx.sfx("click"); };
  list.addEventListener("pointerdown", (e) => {
    const li = e.target.closest("li"); if (!li) return;
    drag = { li, i: Number(li.dataset.i), y0: e.clientY, moved: false, h: li.offsetHeight + 8 };
    li.setPointerCapture(e.pointerId);
  });
  list.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y0;
    if (Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    drag.li.classList.add("drag"); drag.li.style.transform = `translateY(${dy}px)`;
  });
  const up = (e) => {
    if (!drag) return;
    const { i, moved, h } = drag, dy = e.clientY - drag.y0;
    drag = null;
    if (moved) {
      const to = Math.max(0, Math.min(order.length - 1, i + Math.round(dy / h)));
      const [x] = order.splice(i, 1); order.splice(to, 0, x); draw(); ctx.sfx("click"); sel = null; return;
    }
    if (sel == null) { sel = i; list.children[i].classList.add("sel"); }
    else { const a = sel; sel = null; if (a !== i) swap(a, i); else draw(); }
  };
  list.addEventListener("pointerup", up); list.addEventListener("pointercancel", up);
  list.addEventListener("keydown", (e) => {  // 鍵盤：方向鍵上下移動有焦點的卡片
    const li = e.target.closest("li"); if (!li) return;
    const i = Number(li.dataset.i), to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : -1;
    if (to < 0 || to >= order.length) return;
    e.preventDefault(); swap(i, to); list.children[to].focus();
  });
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); list.style.pointerEvents = "none"; P.querySelector(".nq-ok").disabled = true;
      [...list.children].forEach((li, i) => li.classList.add(order[i] === q.items[i] ? "good" : "bad")); });
    const ok = () => order.every((x, i) => x === q.items[i]);
    P.querySelector(".nq-ok").addEventListener("click", () => finish({ ok: ok(), order: order.slice() }));
    T.done.then(() => finish({ ok: ok(), order: order.slice(), timeout: true }));
    tools(ctx, T, lv);
  });
}

/** 滑桿猜數字：按「確定」或時間到以當下數值計分。回傳 { guess, timeout }。 */
/** 數字加單位：金額滿 1 萬用「萬」（新手比較好讀）。 */
export const unitFmt = (unit = "") => (v) => {
  v = Number(v);
  if (unit !== "元") return `${v}${unit}`;
  return Math.abs(v) >= 10000 ? `${+(v / 10000).toFixed(1)} 萬` : `${v.toLocaleString()} 元`;
};

/** 長條圖（答完畫）：bars＝[[年, 金額]…]。 */
export const bars = (rows, fmt) => {
  const top = Math.max(...rows.map((r) => r[1]));
  return `<div class="nq-bars" role="img" aria-label="逐年金額">${rows.map(([l, v], i) =>
    `<i style="height:${Math.max(2, (v / top) * 100)}%;animation-delay:${i * 40}ms" title="第 ${l} 年 ${fmt(v)}"></i>`).join("")}</div>
    <div class="nq-barx"><span>第 ${rows[0][0]} 年 ${fmt(rows[0][1])}</span><span>第 ${rows.at(-1)[0]} 年 ${fmt(rows.at(-1)[1])}</span></div>`;
};

export function slider(ctx, q, lv) {
  const P = ctx.panel, mid = q.start ?? Math.round((q.min + q.max) / 2), fmt = unitFmt(lv.unit);
  P.innerHTML = `${note(lv)}<p class="nq-q">${esc(q.q)}</p><div class="nq-slide"><output>${fmt(mid)}</output>
    <input type="range" min="${q.min}" max="${q.max}" step="${q.step || 1}" value="${mid}" aria-label="你的猜測">
    <div class="nq-scale"><span>${fmt(q.min)}</span><span>${fmt(q.max)}</span></div></div>
    <button type="button" class="nq-btn nq-ok">確定</button>`;
  const inp = P.querySelector("input"), out = P.querySelector("output");
  inp.addEventListener("input", () => { out.textContent = fmt(inp.value); });
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); inp.disabled = true; P.querySelector(".nq-ok").disabled = true;
      const pct = ((q.a - q.min) / (q.max - q.min)) * 100;
      P.querySelector(".nq-slide").insertAdjacentHTML("beforeend", `<i class="nq-ans" style="left:${pct}%"><b>正解 ${fmt(q.a)}</b></i>`); });
    P.querySelector(".nq-ok").addEventListener("click", () => { ctx.sfx("click"); finish({ guess: Number(inp.value) }); });
    T.done.then(() => finish({ guess: Number(inp.value), timeout: true }));
    tools(ctx, T, lv);
  });
}

/** 滑卡二選一：左滑 opts[0]、右滑 opts[1]（也可以按按鈕或方向鍵）。拖曳判定沿用學習頁：位移夠遠或甩得夠快。 */
export function swipe(ctx, q, lv) {
  const P = ctx.panel, [L, Rt] = lv.opts;
  P.innerHTML = `<div class="nq-swipe"><span class="l">← ${esc(L)}</span><span class="r">${esc(Rt)} →</span>
    <div class="nq-msg" tabindex="0">${lv.from ? `<small>${esc(lv.from)}</small>` : ""}<p>${esc(q.q)}</p></div></div>
    <div class="nq-opts two"><button type="button" class="nq-opt" data-i="0"><i>←</i><span>${esc(L)}</span></button><button type="button" class="nq-opt" data-i="1"><span>${esc(Rt)}</span><i>→</i></button></div>`;
  const card = P.querySelector(".nq-msg"), btns = [...P.querySelectorAll(".nq-opt")];
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const onKey = (e) => { const i = e.key === "ArrowLeft" || e.key === "1" ? 0 : e.key === "ArrowRight" || e.key === "2" ? 1 : -1; if (i >= 0) { e.preventDefault(); pick(i); } };
    addEventListener("keydown", onKey);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); removeEventListener("keydown", onKey); btns.forEach((b) => (b.disabled = true)); card.style.pointerEvents = "none"; });
    const pick = (i) => {
      ctx.sfx("click");
      card.style.transition = "transform .25s"; card.style.transform = `translateX(${i ? 130 : -130}%) rotate(${i ? 18 : -18}deg)`;
      btns[i].classList.add("pick"); btns[q.a].classList.add("right"); if (i !== q.a) btns[i].classList.add("wrong");
      finish({ ok: i === q.a, pick: i });
    };
    btns.forEach((b) => b.addEventListener("click", () => pick(Number(b.dataset.i))));
    let drag = null;
    card.addEventListener("pointerdown", (e) => { card.setPointerCapture(e.pointerId); drag = { x0: e.clientX, t0: e.timeStamp, dx: 0 }; card.style.transition = "none"; });
    card.addEventListener("pointermove", (e) => {
      if (!drag) return;
      drag.dx = e.clientX - drag.x0;
      card.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 14}deg)`;
      P.querySelector(".nq-swipe").dataset.lean = drag.dx < -20 ? "l" : drag.dx > 20 ? "r" : "";
    });
    const end = (e) => {
      if (!drag) return;
      const { dx, t0 } = drag, v = dx / Math.max(1, e.timeStamp - t0), far = Math.min(120, card.offsetWidth * 0.3);
      drag = null; P.querySelector(".nq-swipe").dataset.lean = "";
      if (e.type === "pointerup" && (Math.abs(dx) > far || (Math.abs(v) > 0.55 && Math.abs(dx) > 24))) return pick(dx > 0 ? 1 : 0);
      card.style.transition = "transform .2s"; card.style.transform = "";
    };
    card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
    T.done.then(() => { btns[q.a].classList.add("right"); finish({ ok: false, timeout: true }); });
    tools(ctx, T, lv);
  });
}

/** 把一段文字切成可點的詞塊：標點跟著前一塊，每塊最多 4 個字。 */
function chunks(text) {
  const out = [];
  let cur = "";
  for (const ch of text) {
    if (/[，。！？、「」：；,.!?\s]/.test(ch)) { cur += ch; if (cur.trim()) out.push(cur); cur = ""; continue; }
    cur += ch;
    if (cur.length >= 4) { out.push(cur); cur = ""; }
  }
  if (cur) out.push(cur);
  return out;
}

/** 找破綻：點出訊息裡最可疑的詞；點錯扣秒數可以再點，時間到算錯。 */
export function spot(ctx, q, lv, miss) {
  const P = ctx.panel;
  const toks = q.parts.flatMap((p, i) => (i === q.a ? [{ t: p, hit: true }] : chunks(p).map((t) => ({ t }))));
  P.innerHTML = `<p class="nq-q">點出這則訊息裡最可疑的詞</p><div class="nq-msg big"><small>老王的群組</small><p>${toks.map((k, i) =>
    `<button type="button" class="nq-tok" data-i="${i}">${esc(k.t)}</button>`).join("")}</p></div>`;
  const bs = [...P.querySelectorAll(".nq-tok")];
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); bs.forEach((b) => (b.disabled = true)); bs[toks.findIndex((k) => k.hit)].classList.add("right"); });
    bs.forEach((b) => b.addEventListener("click", () => {
      if (toks[Number(b.dataset.i)].hit) { ctx.sfx("right"); return finish({ ok: true }); }
      ctx.sfx("wrong"); b.classList.add("bad"); b.disabled = true;
      T.add(miss(T.left()) - T.left());
    }));
    T.done.then(() => finish({ ok: false, timeout: true }));
    tools(ctx, T, lv);
  });
}

/* ── 走勢時光機（資料是日 K，畫成新手看得懂的收盤價折線）──── */
/** 畫收盤價折線（SVG）：k＝[[開,高,低,收]…]。答題時只畫前 show 天，也只用這段定縱軸（不從留白洩漏漲跌）；
 *  upto＞show 時把後續走勢畫到第 upto 天，顏色看最後是漲是跌。 */
function priceLine(k, show, upto, col) {
  const W = 360, H = 190, pad = 8, n = k.length, w = (W - pad * 2) / (n - 1), c = k.map((x) => x[3]);
  const seen = upto > show ? c : c.slice(0, show);
  const hi = Math.max(...seen), lo = Math.min(...seen);
  const pt = (v, i) => `${(pad + i * w).toFixed(1)},${(pad + ((hi - v) / (hi - lo)) * (H - pad * 2)).toFixed(1)}`;
  const past = c.slice(0, show).map(pt).join(" ");
  const next = upto > show ? c.slice(show - 1, upto).map((v, j) => pt(v, show - 1 + j)).join(" ") : "";
  const x = pad + (show - 1) * w;
  return `<svg viewBox="0 0 ${W} ${H}" class="nq-k" role="img" aria-label="S&P 500 收盤價走勢">
    <line class="now" x1="${x}" x2="${x}" y1="0" y2="${H}"/><text class="lbl" x="${x - 4}" y="14" text-anchor="end">這一天</text>
    <polyline class="past" points="${past}"/>${next ? `<polyline class="next" stroke="${col}" points="${next}"/>` : ""}</svg>`;
}

/** 猜一個月後漲或跌（a：0 漲、1 跌）；答完一天一天畫出後續一個月。回傳 { ok, pick, timeout }。 */
export function kline(ctx, q, lv, data, colors) {
  const P = ctx.panel, it = data.items[q.d], col = it.chg >= 0 ? colors.up : colors.down;
  P.innerHTML = `${note(lv)}<p class="nq-q">美國大盤（S&P 500）走到這一天，一個月後會比較高還是低？</p>
    <div class="nq-chart">${priceLine(it.k, it.n, 0, col)}</div>
    <div class="nq-opts two"><button type="button" class="nq-opt" data-i="0"><i>1</i><span>漲</span></button><button type="button" class="nq-opt" data-i="1"><i>2</i><span>跌</span></button></div>`;
  const btns = [...P.querySelectorAll(".nq-opt")], box = P.querySelector(".nq-chart");
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const off = keys(btns);
    const done = once(async (r) => {  // 揭曉：一天一天畫出後續一個月，播完才回傳
      T.stop(); off(); ctx.itemBar({}); btns.forEach((b) => (b.disabled = true));
      btns[q.a].classList.add("right");
      for (let u = it.n + 1; u <= it.k.length; u++) { box.innerHTML = priceLine(it.k, it.n, u, col); await new Promise((z) => setTimeout(z, 35)); }
      await new Promise((z) => setTimeout(z, 300));
      res(r);
    });
    btns.forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.i); ctx.sfx("click"); b.classList.add("pick"); if (i !== q.a) b.classList.add("wrong"); done({ ok: i === q.a, pick: i }); }));
    T.done.then(() => done({ ok: false, timeout: true }));
    tools(ctx, T, lv);
  });
}

/* ── 拖曳分類 ─────────────────────────────────────────────── */
/**
 * 把一筆筆項目拖進框裡（也可以先點項目、再點框；鍵盤：Tab 選項目、按 1／2／3 放進框）。
 * q.items＝[{ t, a 正確的框 }]；lv.bins＝框的名字。按「確定」或時間到結算，沒放的算放錯。
 * 回傳 { placed: [每筆放進的框，沒放是 -1], timeout }。
 */
export function classify(ctx, q, lv) {
  const P = ctx.panel, n = q.items.length, order = ctx.shuffle(q.items.map((_, j) => j)), placed = q.items.map(() => -1);
  P.innerHTML = `${note(lv)}<p class="nq-q">把每一筆拖進框裡</p>
    <div class="nq-pool">${order.map((j) => `<button type="button" class="nq-chip" data-j="${j}">${esc(q.items[j].t)}</button>`).join("")}</div>
    <div class="nq-bins">${lv.bins.map((b, k) => `<div class="nq-bin" data-b="${k}" role="button" tabindex="-1"><b><i>${k + 1}</i>${esc(b)}</b><div class="in"></div></div>`).join("")}</div>
    <button type="button" class="nq-btn nq-ok">確定</button><p class="nq-dim">拖曳；或先點一筆、再點框</p>`;
  const pool = P.querySelector(".nq-pool"), chips = [...P.querySelectorAll(".nq-chip")], bins = [...P.querySelectorAll(".nq-bin")];
  let sel = null, dragged = false;
  const binAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(".nq-bin") || null;  // 拖曳中的卡片 pointer-events:none，不會擋到
  const select = (c) => { sel = c; chips.forEach((x) => x.classList.toggle("sel", x === c)); };
  const place = (c, k) => {
    placed[Number(c.dataset.j)] = k;
    bins[k].querySelector(".in").append(c);
    ctx.sfx("click"); select(null);
    P.querySelector(".nq-ok").classList.toggle("ready", placed.every((x) => x >= 0));
  };
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const onKey = (e) => { const k = Number(e.key) - 1; if (k >= 0 && k < bins.length && (sel || chips.includes(document.activeElement))) { e.preventDefault(); place(sel || document.activeElement, k); } };
    addEventListener("keydown", onKey);
    const finish = once(res, () => {
      T.stop(); ctx.itemBar({}); removeEventListener("keydown", onKey);
      P.querySelectorAll("button").forEach((b) => (b.disabled = true));
      chips.forEach((c) => { const j = Number(c.dataset.j); c.classList.add(placed[j] === q.items[j].a ? "good" : "bad"); });
    });
    chips.forEach((c) => {
      c.addEventListener("click", () => { if (dragged) { dragged = false; return; } select(sel === c ? null : c); ctx.sfx("click"); });
      c.addEventListener("pointerdown", (e) => {
        const x0 = e.clientX, y0 = e.clientY;
        const move = (m) => {
          const dx = m.clientX - x0, dy = m.clientY - y0;
          if (!dragged && Math.hypot(dx, dy) < 8) return;
          if (!dragged) { dragged = true; c.classList.add("drag"); }
          c.style.transform = `translate(${dx}px,${dy}px)`;
          bins.forEach((b) => b.classList.toggle("over", b === binAt(m)));
        };
        const up = (u) => {
          removeEventListener("pointermove", move); removeEventListener("pointerup", up);
          if (!dragged) return;
          c.classList.remove("drag"); c.style.transform = ""; bins.forEach((b) => b.classList.remove("over"));
          const b = binAt(u);
          if (b) place(c, Number(b.dataset.b));
          setTimeout(() => (dragged = false), 0);  // 拖完不要再觸發 click 的「選取」
        };
        addEventListener("pointermove", move); addEventListener("pointerup", up);
      });
    });
    bins.forEach((b) => b.addEventListener("click", (e) => { if (e.target.closest(".nq-chip") && e.target.closest(".nq-chip") !== sel) return; if (sel) place(sel, Number(b.dataset.b)); }));
    pool.addEventListener("click", (e) => { if (sel && e.target === pool && placed[Number(sel.dataset.j)] >= 0) { placed[Number(sel.dataset.j)] = -1; pool.append(sel); select(null); } });
    P.querySelector(".nq-ok").addEventListener("click", () => { ctx.sfx("click"); finish({ placed: [...placed] }); });
    T.done.then(() => finish({ placed: [...placed], timeout: true }));
    tools(ctx, T, lv);
  });
}

/* ── 天平配置 ─────────────────────────────────────────────── */
/** 拖動天平設定股票比例（0～100%，每格 5%）。旁邊固定顯示「教學示意，不是投資建議」。回傳 { guess, timeout }。 */
export function balance(ctx, q, lv) {
  const P = ctx.panel, start = 50;
  const beam = (v) => {
    const t = ((v - 50) / 50) * -12;  // 股票越多，左邊越沉
    return `<svg viewBox="0 0 300 130" class="nq-scale-svg" aria-hidden="true">
      <polygon points="150,62 128,122 172,122" class="base"/>
      <g transform="rotate(${t} 150 60)"><line x1="30" y1="60" x2="270" y2="60" class="beam"/>
        <rect x="6" y="64" width="80" height="${18 + v * 0.3}" class="pan l"/><rect x="214" y="64" width="80" height="${18 + (100 - v) * 0.3}" class="pan r"/></g>
      <circle cx="150" cy="60" r="7" class="pin"/></svg>`;
  };
  const label = (v) => `<span class="l">股票 <b>${v}%</b></span><span class="r">定存與現金 <b>${100 - v}%</b></span>`;
  P.innerHTML = `${note(lv)}<div class="nq-msg nq-who-card"><small>這個人的錢，股票要放幾成？</small><p>${esc(q.q)}</p></div>
    <div class="nq-bal"><p class="nq-edu">教學示意，不是投資建議</p><div class="fig">${beam(start)}</div><div class="nq-balv">${label(start)}</div>
    <div class="nq-slide"><input type="range" min="0" max="100" step="5" value="${start}" aria-label="股票比例">
    <div class="nq-scale"><span>0%</span><span>100%</span></div></div></div>
    <button type="button" class="nq-btn nq-ok">確定</button>`;
  const inp = P.querySelector("input"), fig = P.querySelector(".fig"), val = P.querySelector(".nq-balv");
  inp.addEventListener("input", () => { const v = Number(inp.value); fig.innerHTML = beam(v); val.innerHTML = label(v); });
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); inp.disabled = true; P.querySelector(".nq-ok").disabled = true;
      P.querySelector(".nq-slide").insertAdjacentHTML("beforeend", `<i class="nq-band" style="left:${q.lo}%;width:${q.hi - q.lo}%"><b>建議 ${q.lo}～${q.hi}%</b></i>`); });
    P.querySelector(".nq-ok").addEventListener("click", () => { ctx.sfx("click"); finish({ guess: Number(inp.value) }); });
    T.done.then(() => finish({ guess: Number(inp.value), timeout: true }));
    tools(ctx, T, lv);
  });
}

/**
 * 配對：左欄名詞連到右欄解釋（右欄每次打亂）；配錯扣秒數。
 * 回傳 { ok 全部配完, timeout, firstTry: [每組是否一次就配對] }。
 */
export function match(ctx, lv, miss) {
  const P = ctx.panel, pairs = lv.pairs, right = ctx.shuffle(pairs.map((_, i) => i));
  P.innerHTML = `<p class="nq-q">把名詞連到正確的解釋</p><div class="nq-match">
    <div class="l">${pairs.map((p, i) => `<button type="button" class="nq-chip" data-l="${i}">${esc(p.l)}</button>`).join("")}</div>
    <div class="r">${right.map((i) => `<button type="button" class="nq-chip" data-r="${i}">${esc(pairs[i].r)}</button>`).join("")}</div></div>`;
  const firstTry = pairs.map(() => true);
  let sel = null, left = pairs.length;
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const finish = once(res, () => { T.stop(); ctx.itemBar({}); P.querySelectorAll("button").forEach((b) => (b.disabled = true)); });
    const pick = (b) => {
      if (b.dataset.l != null) {
        P.querySelectorAll("[data-l]").forEach((x) => x.classList.toggle("sel", x === b));
        sel = Number(b.dataset.l); ctx.sfx("click"); return;
      }
      if (sel == null) { b.classList.add("nudge"); setTimeout(() => b.classList.remove("nudge"), 300); return; }
      const r = Number(b.dataset.r), lb = P.querySelector(`[data-l="${sel}"]`);
      if (r === sel) {
        for (const x of [lb, b]) { x.classList.remove("sel"); x.classList.add("done"); x.disabled = true; }
        ctx.sfx("right"); sel = null;
        if (--left === 0) finish({ ok: true, firstTry });
      } else {
        firstTry[sel] = false; b.classList.add("bad"); ctx.sfx("wrong");
        setTimeout(() => b.classList.remove("bad"), 400);
        T.add(miss(T.left()) - T.left());  // 扣秒數（扣多少由規則 matchMiss 決定）
      }
    };
    P.querySelectorAll(".nq-chip").forEach((b) => b.addEventListener("click", () => pick(b)));
    T.done.then(() => { pairs.forEach((_, i) => { if (!P.querySelector(`[data-l="${i}"]`).disabled) firstTry[i] = false; }); finish({ ok: false, timeout: true, firstTry }); });
    tools(ctx, T, lv);
  });
}

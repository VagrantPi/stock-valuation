// 「深夜股海猜謎王」的題目元件：每種題型一個函式，畫在 ctx.panel，回傳 Promise<{ ok, timeout, ... }>。
// 計分交給 quiz-rules.js；倒數、道具列、音效由 quiz.js 透過 ctx 提供：
//   ctx.panel 題目區；ctx.timer(sec) → { done: Promise, stop(), add(n), left() }；ctx.itemBar({ 道具: 用法 })；ctx.sfx(名稱)；ctx.shuffle(陣列)
// 鍵盤：數字鍵 1～4 選選項（是非：1＝對、2＝錯）。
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
function choice(ctx, { q, opts, a, sec, cls = "", head = "", cut = false, lv = null, who = null }) {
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
export const mc = (ctx, q, lv) => choice(ctx, { q: q.q, opts: q.opts, a: q.a, sec: lv.sec, cut: true, lv });

/** 反駁戰一回合：正解混進三個錯誤選項。 */
export function rebut(ctx, q, lv, who) {
  const opts = ctx.shuffle([q.ok, ...q.no]);
  const head = `<p class="nq-says"><b>${esc(who)}</b>${esc(q.q)}</p>`;
  return choice(ctx, { q: "選出最有根據的反駁", opts, a: opts.indexOf(q.ok), sec: lv.sec, head, cls: "boss", lv });
}

/** 誰在說謊：三人各說一句，說話的人每題隨機排（說錯的人不固定是誰）。 */
export function liar(ctx, q, lv, names) {
  const who = ctx.shuffle(lv.speakers).map((k) => names[k]);
  return choice(ctx, { q: "三句話裡只有一句錯，是誰說錯？", opts: q.says, a: q.a, sec: lv.sec, cls: "liar", lv, who });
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
  const r = await choice(ctx, { q: q.q, opts: q.opts, a: q.a, sec: lv.sec, lv, head: `<p class="nq-bet">押注 ${(v / 10000).toLocaleString()} 萬</p>` });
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
export function slider(ctx, q, lv) {
  const P = ctx.panel, mid = Math.round((q.min + q.max) / 2), unit = lv.unit || "";
  const fmt = (v) => (unit === "元" ? `${Number(v).toLocaleString()} 元` : `${v}${unit}`);
  P.innerHTML = `<p class="nq-q">${esc(q.q)}</p><div class="nq-slide"><output>${fmt(mid)}</output>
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
    <div class="nq-msg" tabindex="0"><small>老王的群組</small><p>${esc(q.q)}</p></div></div>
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

/* ── K 線時光機 ───────────────────────────────────────────── */
/** 畫 K 線（SVG）：k＝[[開,高,低,收]…]，只畫前 show 根；up／down 是漲跌顏色。 */
function candles(k, show, up, down, all) {
  const W = 360, H = 190, pad = 6, n = k.length, w = (W - pad * 2) / n;
  const seen = all ? k : k.slice(0, show);  // 答題時只用看得到的 K 棒定縱軸，不洩漏後面的漲跌
  const hi = Math.max(...seen.map((x) => x[1])), lo = Math.min(...seen.map((x) => x[2]));
  const y = (v) => pad + ((hi - v) / (hi - lo)) * (H - pad * 2);
  return `<svg viewBox="0 0 ${W} ${H}" class="nq-k" role="img" aria-label="S&P 500 走勢">${k.map(([o, h, l, c], i) => {
    const x = pad + i * w + w / 2, col = c >= o ? up : down, top = y(Math.max(o, c)), bh = Math.max(1, Math.abs(y(o) - y(c)));
    return `<g data-i="${i}" ${i >= show ? 'style="opacity:0"' : ""}><line x1="${x}" x2="${x}" y1="${y(h)}" y2="${y(l)}" stroke="${col}" stroke-width="1"/><rect x="${x - w * 0.35}" y="${top}" width="${w * 0.7}" height="${bh}" fill="${col}"/></g>`;
  }).join("")}<line class="now" x1="${pad + show * w}" x2="${pad + show * w}" y1="0" y2="${H}"/></svg>`;
}

/** 猜一個月後漲或跌（a：0 漲、1 跌）；答完播放後續走勢。回傳 { ok, pick, timeout }。 */
export function kline(ctx, q, lv, data, colors) {
  const P = ctx.panel, it = data.items[q.d];
  P.innerHTML = `<p class="nq-q">S&P 500 走到這一天（日期先保密），一個月後會比較高還是低？</p>
    <div class="nq-chart">${candles(it.k, it.n, colors.up, colors.down)}</div>
    <div class="nq-opts two"><button type="button" class="nq-opt" data-i="0"><i>1</i><span>漲</span></button><button type="button" class="nq-opt" data-i="1"><i>2</i><span>跌</span></button></div>`;
  const btns = [...P.querySelectorAll(".nq-opt")];
  return new Promise((res) => {
    const T = ctx.timer(lv.sec);
    const off = keys(btns);
    const done = once(async (r) => {  // 揭曉：一根一根補上後續一個月的走勢，播完才回傳
      T.stop(); off(); ctx.itemBar({}); btns.forEach((b) => (b.disabled = true));
      btns[q.a].classList.add("right");
      P.querySelector(".nq-chart").innerHTML = candles(it.k, it.n, colors.up, colors.down, true);
      const gs = P.querySelectorAll(".nq-k g");
      for (let i = it.n; i < gs.length; i++) { gs[i].style.opacity = 1; await new Promise((z) => setTimeout(z, 35)); }
      await new Promise((z) => setTimeout(z, 300));
      res(r);
    });
    btns.forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.i); ctx.sfx("click"); b.classList.add("pick"); if (i !== q.a) b.classList.add("wrong"); done({ ok: i === q.a, pick: i }); }));
    T.done.then(() => done({ ok: false, timeout: true }));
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
    ctx.itemBar({ plus5: () => T.add(5) });
  });
}

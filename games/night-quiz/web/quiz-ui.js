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

/** 選項題共用：是非、三選一、四選一、反駁戰都是「點一個按鈕」。 */
function choice(ctx, { q, opts, a, sec, cls = "", head = "", cut = false }) {
  const P = ctx.panel;
  P.innerHTML = `${head}<p class="nq-q">${esc(q)}</p><div class="nq-opts ${cls}">${opts.map((o, i) =>
    `<button type="button" class="nq-opt" data-i="${i}"><i>${i + 1}</i><span>${esc(o)}</span></button>`).join("")}</div>`;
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
    const items = { plus5: () => T.add(5) };
    if (cut) items.cut2 = () => {
      const wrong = ctx.shuffle(btns.map((_, i) => i).filter((i) => i !== a)).slice(0, 2);
      for (const i of wrong) { btns[i].disabled = true; btns[i].classList.add("cut"); }
    };
    ctx.itemBar(items);
  });
}

/** 是非二選一：a＝0 對、1 錯。 */
export const tf = (ctx, q, lv) => choice(ctx, { q: q.q, opts: ["對", "錯"], a: q.a, sec: lv.sec, cls: "two" });
/** 三選一：選項在關卡上（例：利多／利空／雜訊）。 */
export const tri = (ctx, q, lv) => choice(ctx, { q: q.q, opts: lv.opts, a: q.a, sec: lv.sec, cls: "three" });
/** 四選一：可用「刪去兩個」。 */
export const mc = (ctx, q, lv) => choice(ctx, { q: q.q, opts: q.opts, a: q.a, sec: lv.sec, cut: true });

/** 反駁戰一回合：正解混進三個錯誤選項。 */
export function rebut(ctx, q, lv, who) {
  const opts = ctx.shuffle([q.ok, ...q.no]);
  const head = `<p class="nq-says"><b>${esc(who)}</b>${esc(q.q)}</p>`;
  return choice(ctx, { q: "選出最有根據的反駁", opts, a: opts.indexOf(q.ok), sec: lv.sec, head, cls: "boss" });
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

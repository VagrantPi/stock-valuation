// 月月投：學習部分。上半是出題與小實驗的純計算（rules.test.mjs 會測），下半是「動手試一次」的畫面。
export const shuffle = (a, rnd = Math.random) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
/** 選項洗牌：回傳新的選項順序與正解位置。 */
export function deal(q, rnd) { const order = shuffle(q.opts.map((_, i) => i), rnd); return { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) }; }

// 作答紀錄 log：{ 題號: { n: 答過幾次, bad: 上次答錯 } }
const least = (qs, log, rnd) => { const n = (q) => log[q.id]?.n || 0, m = Math.min(...qs.map(n)); return shuffle(qs.filter((q) => n(q) === m), rnd)[0]; };
/** 本章題：這一章裡答過最少次的，所以輪完才會重複。 */
export const pickMain = (Q, log, lv, rnd) => least(Q.filter((q) => q.lv === lv), log, rnd);
/** 複習題：先出答錯過的；沒有就出前面章節的；第 1 章出同章另一題。 */
export function pickReview(Q, log, lv, not, rnd) {
  const bad = Q.filter((q) => q.lv <= lv && q.id !== not && log[q.id]?.bad);
  return least(bad.length ? bad : Q.filter((q) => (lv > 1 ? q.lv < lv : q.lv === 1) && q.id !== not), log, rnd);
}
export const record = (log, id, ok) => { log[id] = { n: (log[id]?.n || 0) + 1, bad: !ok }; };

/** 1 定期定額：最長連續幾個月。 */
export const longest = (m) => m.reduce(([best, run], x) => { const r = x ? run + 1 : 0; return [Math.max(best, r), r]; }, [0, 0])[0];
/** 2 分批投入：同樣 72 枚，全押第 i 個月，或每月 12 枚。 */
export const PRICES = [3, 3, 4, 4, 6, 6];
export const buy = (prices, i) => ({ once: 72 / prices[i], each: prices.reduce((s, p) => s + 12 / p, 0) });
/** 3 分散投資：一年四季，每季一個公會冷清，各影響幾枚。 */
export const seasons = (put, cold) => cold.map((k) => put[k]);
/** 4 緊急預備金：依序付錢，應急金不夠的部分從計畫拿。 */
export function pay(keep, costs, total = 10) { let left = keep, plan = total - keep; const rows = costs.map((c) => { const a = Math.min(left, c); left -= a; plan -= c - a; return { fund: a, plan: c - a }; }); return { rows, left, plan, took: rows.reduce((s, r) => s + r.plan, 0) }; }

// ───────── 畫面 ─────────
const TITLE = { 1: "試試看：連續六個月", 2: "試試看：猜哪個月最便宜", 3: "試試看：8 枚金幣怎麼放", 4: "試試看：要留多少應急金" };
/** ui：{ sheet, close, tile(id), suits, sfx, still }。做完或略過都會 resolve。 */
export const tryOut = (n, ui) => new Promise((res) => {
  const end = () => { ui.close(); res(); };
  ui.sheet(`<div class="qtop"><span>動手試一次</span><button type="button" class="lk" id="t-skip">略過</button></div><h2>${TITLE[n]}</h2><div id="t-body"></div><p id="t-say" class="tsay" aria-live="polite"></p><div class="btns" id="t-btns"></div><p class="sm tnote">遊戲示範，不代表真實投資的結果。</p>`, end);
  const $ = (id) => document.getElementById(id), body = $("t-body"), say = (t) => ($("t-say").innerHTML = t);
  const btns = (list) => { $("t-btns").innerHTML = list.map((b, i) => `<button type="button" class="btn ${b[2] || ""}" data-t="${i}">${b[0]}</button>`).join(""); $("t-btns").querySelectorAll("button").forEach((b, i) => (b.onclick = list[i][1])); $("t-btns").classList.toggle("two", list.length > 1); };
  const done = (text, more = []) => { ui.sfx("good"); say(text); btns([["接著答題", end, "pri"], ...more]); $("t-btns").firstChild.focus({ preventScroll: true }); };
  $("t-skip").onclick = end;
  const M = (i) => `${i + 1}月`;

  if (n === 1) {
    const day = ["發薪日到了。", "市集正在特價。", "好想買新靴子。", "下雨天，懶得出門。", "祭典快到了。", "又到發薪日了。"], got = [];
    body.innerHTML = `<div class="tcells">${day.map((_, i) => `<div class="tcell" id="t-c${i}"><small>${M(i)}</small></div>`).join("")}</div>`;
    const ask = () => { const i = got.length; body.querySelectorAll(".tcell").forEach((c, k) => c.classList.toggle("now", k === i)); say(`<b>${M(i)}</b>　${day[i]}`); };
    const put = (v) => {
      const c = $("t-c" + got.length); got.push(v); c.classList.remove("now"); if (v) c.innerHTML = ui.tile(`s${got.length}a`); else c.classList.add("gap"); ui.sfx(v ? "put" : "tap");
      if (got.length < 6) return ask();
      const k = got.filter(Boolean).length;
      done(k === 6 ? "六個月都沒斷，像一條接得起來的順子。這就是<b>定期定額</b>。" : k ? `撥了 ${k} 個月，最長連續 ${longest(got)} 個月。斷掉的地方，順子就接不起來。` : "帳本還是空的。從下個月開始，一次一點就好。");
    };
    btns([["照約定撥 1 枚", () => put(true), "pri"], ["這個月先不撥", () => put(false)]]); ask();
  }

  if (n === 2) {
    const start = () => {
      const p = shuffle(PRICES);
      body.innerHTML = `<p>你有 72 枚金幣要買鐵。挑一個月，一次買完。</p><div class="tcells">${p.map((_, i) => `<button type="button" class="tcell pick" data-m="${i}"><small>${M(i)}</small><b>？</b></button>`).join("")}</div><div id="t-bar"></div>`;
      say("價錢蓋著，猜猜看。"); $("t-btns").innerHTML = "";
      body.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => {
        const i = +b.dataset.m, r = buy(p, i), bar = (t, v, me) => `<div class="tbar ${me ? "me" : ""}"><span>${t}</span><i style="--v:${v / 24}"></i><b>${v} 塊</b></div>`;
        body.querySelectorAll("[data-m]").forEach((x, k) => { x.disabled = true; x.classList.toggle("on", k === i); x.querySelector("b").innerHTML = `${p[k]}<em>枚</em>`; });
        body.querySelector("p").textContent = "翻開了！數字是買一塊鐵要幾枚。";
        $("t-bar").innerHTML = bar(`${M(i)}一次買完`, r.once, true) + bar("每月 12 枚", r.each);
        done(`${r.once > r.each ? "這次猜中便宜的月份！但翻開之前，誰也不知道。" : r.once < r.each ? "剛好買在貴的月份。" : "這次剛好一樣多。"}<b>分批投入</b>不用猜，貴的便宜的都買到一些。`, [["再猜一次", start]]);
      }));
    };
    start();
  }

  if (n === 3) {
    const K = ["s", "f", "m", "c"], put = { s: 0, f: 0, m: 0, c: 0 }; let left = 8;
    const paint = () => { for (const k of K) $("t-" + k).textContent = put[k]; say(left ? `還有 <b>${left}</b> 枚，點公會放進去。` : "放好了，接著過一年。"); btns(left ? (left < 8 ? [["重放", reset]] : []) : [["過四季", year, "pri"], ["重放", reset]]); };
    const reset = () => { for (const k of K) put[k] = 0; left = 8; paint(); };
    const year = () => {
      const cold = shuffle(K), hit = seasons(put, cold), max = Math.max(...hit);
      body.innerHTML = cold.map((k, i) => `<div class="tbar hit" style="--d:${i * 0.25}s"><span>${"春夏秋冬"[i]}　${ui.suits[k].full}冷清</span><i style="--v:${hit[i] / 8}"></i><b>${hit[i]}／8</b></div>`).join("");
      done(`${max === 8 ? "有一季，8 枚全部受影響。" : `影響最多的一季是 ${max} 枚。`}<b>分散投資</b>讓一間冷清時，其他間還撐得住；但大家一起冷清時，它也擋不住。`);
    };
    body.innerHTML = `<div class="tguild">${K.map((k) => `<button type="button" class="${k}" data-k="${k}"><span>${ui.suits[k].full}</span><b id="t-${k}">0</b></button>`).join("")}</div>`;
    body.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => { if (!left) return; put[b.dataset.k]++; left--; ui.sfx("coin"); paint(); })); paint();
  }

  if (n === 4) {
    let keep = 0;
    body.innerHTML = `<p>你有 10 枚金幣。先留幾枚應急，其他放進每月的計畫。</p><div class="tstep"><button type="button" class="btn" id="t-less" aria-label="少留一枚">−</button><div><small>應急金</small><b id="t-keep"></b></div><div><small>計畫</small><b id="t-plan"></b></div><button type="button" class="btn" id="t-more" aria-label="多留一枚">＋</button></div><div id="t-bar"></div>`;
    const paint = () => { $("t-keep").textContent = keep; $("t-plan").textContent = 10 - keep; $("t-less").disabled = keep < 1; $("t-more").disabled = keep > 9; };
    $("t-less").onclick = () => { keep--; ui.sfx("tap"); paint(); }; $("t-more").onclick = () => { keep++; ui.sfx("coin"); paint(); };
    say("這個月會發生什麼，還不知道。"); paint();
    btns([["決定好了", () => {
      const r = pay(keep, [2, 3]); for (const k of ["t-less", "t-more"]) $(k).style.visibility = "hidden"; body.querySelector("p").textContent = "這個月發生了兩件事："; $("t-keep").textContent = r.left; $("t-plan").textContent = r.plan;
      $("t-bar").innerHTML = ["靴子破了", "小安的藥錢"].map((t, i) => { const x = r.rows[i], c = [2, 3][i]; return `<div class="tpay"><span>${t}　${c} 枚</span><b class="${x.plan ? "bad" : "ok"}">${x.plan ? (x.fund ? `應急金 ${x.fund}＋計畫 ${x.plan}` : "從計畫拿") : "應急金付了"}</b></div>`; }).join("");
      done(r.took ? `應急金不夠，計畫少了 ${r.took} 枚。先存好<b>緊急預備金</b>，計畫才不會被打斷。` : `應急金付得起，計畫的 ${r.plan} 枚一枚都沒動。這就是<b>緊急預備金</b>。`);
    }, "pri"]]);
  }
});

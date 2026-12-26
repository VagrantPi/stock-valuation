/** 牌桌：畫牌、倒數、同時亮出、崩盤演出，把一波從頭打到尾。規則在 bubble-rules.js，對手在 bubble-bots.js。
 *  座位 0 永遠是玩家。所有等待都走同一個時鐘：開彈窗、切到別的 App 時一起停。 */
import * as R from "./bubble-rules.js";
import { decide, AGENTS } from "./bubble-bots.js";
import { lessonOdds, lessonLeft } from "./bubble-tutorial.js";
import { TRAIT } from "./bubble-new.js";
import { hazIcon, relicArt, face } from "./bubble-art.js";

export function createTable({ $, T, X, set, still, sfx, buzz, isOpen, sheet, say, hush, saying, hint, name, onTimeout, onSeen }) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const short = (h) => T("PL" + (14 + h)), full = (h) => T("PL" + (19 + h));
  let G = null, W = null, fast = false, naps = [], choice = null, late = 0, shown = [], manual = null, news = "";

  // ───────── 時鐘 ─────────
  let prev = performance.now(), lastSec = 0;
  setInterval(() => {
    const now = performance.now(), dt = Math.min(200, now - prev); prev = now;
    if (!G || isOpen() || document.hidden) return;
    if (!saying()) {
      const due = naps.filter((n) => (n.left -= dt) <= 0); if (due.length) { naps = naps.filter((n) => n.left > 0); due.forEach((n) => n.res()); }
    }
    if (choice?.limit && !choice.done && !saying()) { choice.left -= dt; paintTime(); if (choice.left <= 0) choice.end("late"); }
  }, 50);
  const nap = (ms) => (fast || ms <= 0 ? Promise.resolve() : new Promise((res) => naps.push({ left: set().show === "short" ? ms * .35 : ms, res })));
  const skip = () => { const n = naps; naps = []; n.forEach((x) => x.res()); };
  $("t-road").addEventListener("click", (e) => { if (!e.target.closest("button")) skip(); });
  $("t-seats").addEventListener("click", skip);

  // ───────── 畫面 ─────────
  /** 「下一張」那列：還沒翻的牌分三類。只給張數，不給建議。 */
  function look() {
    if (G.over) return; const o = R.outlook(W.lesson ? lessonLeft(W.lesson, G.flips) : R.remaining(G), G.seen);
    $("t-look").innerHTML = `<span class="lb" aria-hidden="true"><i class="g" style="flex:${o.good}"></i><i class="s" style="flex:${o.safe}"></i><i class="c" style="flex:${o.crash}"></i></span><p>${T("NB-look", { n: o.n, a: o.good, b: o.safe, c: o.crash })}</p>`; $("t-look").classList.toggle("hot", o.crash > 0);
  }
  function paint() {
    if (W.goal) $("t-title").textContent = W.goal(); look();
    $("t-haz").querySelectorAll("button").forEach((b, h) => {
      const s = G.seen[h], n = G.copies[h] - (s === 2 ? 1 : 0) - (s ? 1 : 0), lost = R.HAZ_COPIES - G.haz[h] - (s === 2 ? 1 : 0);
      b.className = (s === 2 ? "bad" : s ? "lit" : "") + (!W.lesson && R.FOCUS[W.era] === h ? " focus" : "");
      b.innerHTML = `${hazIcon(h, 22)}<span><b>${short(h)}</b><small>${s === 2 ? T("PL12") : s ? T("PL11", { n }) : T("PL10", { n })}${lost > 0 && !s ? ` <i>−${lost}</i>` : ""}</small></span>`;
      b.setAttribute("aria-label", `${full(h)}，${s === 2 ? T("PL12") : s ? T("PL11", { n }) : T("PL10", { n })}`);
    });
    for (let i = 1; i < G.n; i++) paintSeat(i);
    const g = G.gains[0], out = !G.inside.includes(0);
    const [a, b, c] = T("PL33", { x: ["\u0001", "\u0001"], m: "\u0001" }).split("｜").map((t) => t.replace("\u0001", "").trim());
    $("t-gain").innerHTML = `<small>${a}</small><b>${out && !G.crash ? "—" : g}</b>`; $("t-bank").innerHTML = `<small>${b}</small><b>${G.bank[0]}</b>`; $("t-pot").innerHTML = `<small>${c}</small><b>${G.pot}</b>`;
    const relic = G.path.reduce((s, r) => s + r.v, 0);
    $("t-relic").textContent = relic ? `◆ +${relic}` : ""; $("t-relic").title = T("PL27");
    const s = G.stops[0]; $("t-stop").hidden = s === null; if (s !== null) $("t-stop").textContent = T("PL35", { n: [s, Math.max(0, s - g)] });
    $("t-odds").hidden = !W.odds; if (W.odds) $("t-odds").textContent = T("TU30", { p: G.flips ? (lessonOdds(W.lesson, G.flips) * 100).toFixed(1).replace(/\.0$/, "") : 0 });
  }
  function paintSeat(i, mark) {
    const e = $("t-seats").children[i - 1], hit = G.crash?.hit.includes(i), out = !G.inside.includes(i) && !hit;
    e.className = "seat" + (hit ? " bad" : out ? " out" : ""); if (mark !== undefined) e.dataset.mark = mark; else if (out || hit) e.dataset.mark = "";
    e.querySelector(".st").textContent = hit ? "✕ " + T("PL06") : out ? "🚪 " + T("PL05") : TRAIT[W.who[i]];
    e.querySelector(".bk").textContent = T("PL09", { x: G.bank[i] }) + (G.won[i].length ? ` ◆${G.won[i].length}` : "");
    const m = e.dataset.mark; e.querySelector(".mk").textContent = m === "think" ? T("PL07") : m === "done" ? T("PL08") + " ✓" : m === "hold" ? "✊ " + T("EV01") : m === "exit" ? "🚪 " + T("EV02") : "";
    e.setAttribute("aria-label", out ? T("PL51", { 名字: name(W.who[i]), x: G.bank[i], n: G.won[i].length }) : `${name(W.who[i])}，${T("PL04")}，${T("PL09", { x: G.bank[i] })}`);
  }
  const marks = (m) => { for (const i of G.inside) if (i) paintSeat(i, m); };
  const seedText = (c, n) => (c.k === "b" ? X.eras[W.era].bull[(c.v + n + W.era) % 6] : c.k === "h" ? X.eras[W.era].warn[c.v] : X.eras[c.era].relic.name + "：" + T("PL28", { x: c.v }));
  const mini = (c, cls = "") => `<div class="bc ${c.k} ${cls}">${c.k === "b" ? `<small>${T("PL24")}</small><b>${c.v}</b>` : c.k === "h" ? `${hazIcon(c.v, 30)}<small>${short(c.v)}</small>` : `${relicArt(c.era, 30)}<small>◆${T("PL26")} ${c.v}</small>`}</div>`;
  const tiny = (c, cls = "") => `<div class="tc ${c.k} ${cls}">${c.k === "b" ? `<b>${c.v}</b>` : c.k === "h" ? hazIcon(c.v, 24) : relicArt(c.era, 22)}</div>`;
  /** 剛翻的牌：事件是主角，留到下一張翻開為止。each：每人分到幾點（沒有就只寫牌面）。 */
  function now(c, n, { each = null, bad = false } = {}) {
    const side = c.k === "b" ? `<small>${each === null ? T("PL24") : T("NB-each")}</small><b>+${each ?? c.v}</b><small>${each === null ? "" : T("NB-split", { v: c.v })}</small>` : c.k === "h" ? `${hazIcon(c.v, 42)}<small>${short(c.v)}</small>` : `${relicArt(c.era, 44)}<small>◆ ${c.v}</small>`;
    $("t-now").className = `now ${c.k}${bad ? " bad" : ""}${still() || fast ? "" : " anim"}`; $("t-now").hidden = false;
    $("t-now").innerHTML = `<span class="nv">${side}</span><div><p>${seedText(c, n)}</p>${c.k === "h" ? `<small>${full(c.v)}：${T(bad ? "NB-two" : "NB-first")}</small>` : ""}${W.era === 0 && c.k === "h" && c.v === 4 ? `<small>${T("PL29")}</small>` : ""}</div>`;
  }
  /** 翻過的牌：一列 9 張小格；太多張時把最舊的收成一疊。 */
  function road(isNew = true) {
    const box = $("t-cards"), h = (box.clientWidth - 24) / 9 + 3, rows = Math.max(1, Math.floor(($("t-road").clientHeight - ($("t-now").offsetHeight || 88) - 12) / h)), cap = rows * 9;
    const n = shown.length, hide = n > cap ? n - cap + 1 : 0;
    box.innerHTML = (hide ? `<button type="button" class="tc fold" id="t-fold" aria-label="${T("PL32", { n: hide }).replace(" ▸", "")}">＋${hide}</button>` : "") + shown.slice(hide).map((x, j) => tiny(x.c, (isNew && j + hide === n - 1 ? "new " : "") + (x.bad ? "bad" : "") + (x.peek ? " peek" : ""))).join("");
    if (hide) $("t-fold").onclick = () => sheet(`<h2>${T("PL32", { n: hide }).replace(" ▸", "")}</h2><div class="bcards six">${shown.slice(0, hide).map((x) => mini(x.c)).join("")}</div><div class="btns"><button type="button" class="btn pri" data-x>${T("CM11")}</button></div>`);
  }
  const tell = (html) => { news = html; $("t-news").innerHTML = html; $("t-news").hidden = !html; };
  const live = (t) => { $("live").textContent = t; };
  const cardName = (c) => (c.k === "b" ? `${T("PL24")} ${c.v}` : c.k === "h" ? full(c.v) : X.eras[c.era].relic.name);

  // ───────── 決定 ─────────
  function paintTime() {
    const c = choice, on = c?.limit && !c.done, s = on ? Math.max(0, Math.ceil(c.left / 1000)) : 0;
    $("t-bar").firstElementChild.style.width = on ? (100 * c.left) / c.limit + "%" : "100%"; $("t-bar").className = "tb" + (on && s <= 3 ? " low" : "");
    $("t-sec").textContent = on ? `⏱ ${s}　${T("PL41")}` : "";
    if (on && s !== lastSec && s <= 3 && s > 0) { if (set().beep) sfx("tick"); if (s === 3) live(T("PL42")); }
    lastSec = s;
  }
  function buttons(mode, lock = null) {  // mode：pick 可以選、wait 不能按、hold／exit 已選、next 翻下一張、gone 已出場
    const two = !["next", "gone"].includes(mode); $("t-btns").dataset.mode = mode; $("t-hold").hidden = $("t-exit").hidden = !two; $("t-next").hidden = mode !== "next"; $("t-gone").hidden = mode !== "gone";
    $("t-hold").disabled = mode !== "pick"; $("t-exit").disabled = mode !== "pick" || !!lock;
    $("t-hold").classList.toggle("sel", mode === "hold"); $("t-exit").classList.toggle("sel", mode === "exit");
    $("t-hold").innerHTML = `<span aria-hidden="true">✊</span> ${T(mode === "hold" ? "PL39" : "PL37")}${mode === "pick" ? `<em>${T("NB-hold")}</em>` : ""}`;
    $("t-exit").innerHTML = `<span aria-hidden="true">🚪</span> ${T(mode === "exit" ? "PL40" : "PL38")}${mode !== "pick" ? "" : lock ? `<small>${T(lock)}</small>` : `<em>${T(G.inside.length > 1 && G.pot ? "NB-min" : "NB-exit", { x: R.exitMin(G, 0) })}</em>`}`;
    if (mode === "gone") { $("t-out").textContent = T("PL45", { x: G.w.took[0] }); $("t-skip").hidden = !!W.lesson || fast; }
  }
  function choose(lock, limit) {
    return new Promise((res) => {
      buttons("pick", lock);
      choice = { limit, left: limit, done: false, end: (v) => { if (choice.done) return; choice.done = true; buttons(v === true ? "exit" : "hold"); paintTime(); res(v); } };
      paintTime();
    });
  }
  const press = async (exit) => {
    const c = choice; if (!c || c.done || (exit && $("t-exit").disabled)) return;
    if (exit && set().confirm) { const ok = await sheet.ask(`<h2>${T("ST35")}</h2>`, [[T("ST36"), true], [T("ST37"), false]], false); if (!ok || choice !== c || c.done) return; }
    sfx("tap"); c.end(exit);
  };
  $("t-hold").onclick = () => press(false); $("t-exit").onclick = () => press(true);
  $("t-next").onclick = () => { const m = manual; manual = null; m?.(); };
  $("t-skip").onclick = () => { fast = true; $("t-skip").hidden = true; skip(); };
  addEventListener("keydown", (e) => {
    if (!G || isOpen() || document.body.dataset.scr !== "play" || saying()) return;
    if (e.key === "ArrowLeft") press(false); else if (e.key === "ArrowRight") press(true);
    else if (e.key === " " && !e.target.closest?.("button")) { e.preventDefault(); if (manual) $("t-next").click(); else skip(); }
  });
  let hazTap = null;
  $("t-haz").innerHTML = R.HAZ.map(() => `<button type="button"></button>`).join("");
  $("t-haz").querySelectorAll("button").forEach((b, h) => (b.onclick = async () => {
    if (!G) return; const n = G.copies[h] - Math.min(1, G.seen[h]);
    await sheet.ask(`<h2>${hazIcon(h, 30)} ${full(h)}</h2><p>${T(["CD34", "CD35", "CD36", "CD41", "CD42"][h])}</p><p><b>${G.seen[h] ? T("PL11", { n }) : T("PL10", { n })}</b></p><p class="sm">${T("RQ03")}</p>`, [[T("CM11"), 0]], 0);
    if (hazTap) { const f = hazTap; hazTap = null; f(); }
  }));

  /** 照稿子說話。[編號, 高亮, 高亮標籤, 特別動作] */
  async function talk(list = []) { for (const [id, spot, label, act] of list) { if (act === "haz") { say(T(id), { spot, label }); await new Promise((r) => (hazTap = r)); hush(); } else await say(T(id), { spot, label, tap: true }); W.talked = true; } }

  // ───────── 一波 ─────────
  /** o：{who 座位代號, era, timed, lesson 教學關, script 台詞, lineOdds}。回傳時這波已結束、演出也播完。 */
  async function play(g, o) {
    G = g; W = { ...o, talked: true, odds: o.lesson?.odds }; fast = false; late = 0; shown = []; naps = []; choice = null; manual = null; hazTap = null; const S = o.script, first = G.wave === 0;
    $("t-road").dataset.era = o.era; $("t-seats").innerHTML = o.who.slice(1).map((id) => `<div class="seat" role="group">${face(id)}<b>${name(id)}</b><span class="st"></span><span class="bk"></span><span class="mk"></span></div>`).join("");
    tell(""); $("t-now").hidden = true; paint(); road(); buttons("wait"); paintTime();
    if (S) await talk(set().time === "off" && S.startOff?.length ? S.startOff : S.start);
    if (!o.lesson && G.wave > 0 && G.haz.some((c) => c < R.HAZ_COPIES)) await hint("HT12");
    while (!G.over) {
      const meIn = G.inside.includes(0), need = meIn && !fast && (o.lesson ? !!S && o.manual && !W.talked : set().flip === "tap");
      if (need) { buttons("next"); await new Promise((r) => (manual = r)); buttons("wait"); }
      W.talked = false;
      const ev = R.flip(G); await showFlip(ev, meIn, first);
      if (ev.crash) { await crash(ev, meIn, first); break; }
      if (ev.last) { paint(); tell(T("EV03", { 名字: ev.exit.who.map((i) => name(o.who[i])).join("、"), x: ev.exit.gains[0], m: ev.exit.each, n: 0 })); await nap(1200); break; }
      if (!meIn) { await botsOnly(); continue; }
      const L = S?.flip[G.flips];
      if (L?.tap) await talk(L.tap);
      if (!o.lesson) await hints(ev);
      const hitStop = R.stopHit(G, 0), bots = G.inside.filter((i) => i), outs = bots.filter((i) => botOut(i));
      marks("think");
      const marking = Promise.all(bots.map(async (i) => { await nap(300 + Math.random() * 1200); paintSeat(i, "done"); }));
      let mine;
      if (hitStop) { buttons("wait"); tell(`<b>${T("PL44")}</b>`); await nap(1100); mine = true; if (!o.lesson) await hint("HT16"); } else {
        if (L?.ask) say(T(L.ask[0]), { spot: L.ask[1], ask: true });
        const lock = o.lesson ? (o.lesson.stop ? "TU40" : G.flips === 1 ? "TU18" : null) : null, sec = o.timed ? { std: 8, slow: 20, off: 0 }[set().time] : 0;
        if (sec && !o.lesson) await hint("HT06", { 秒: sec });
        mine = await choose(lock, sec * 1000); hush();
        if (mine === "late") {
          mine = false; tell(T("PA20")); late++;
          if (late === 2) { late = 0; await onTimeout(); } else await hint("HT07");
        } else late = 0;
      }
      await Promise.race([marking, nap(250)]); bots.forEach((i) => paintSeat(i, "done"));
      const n = G.flips, r = R.resolve(G, mine ? [0, ...outs] : outs);
      await reveal(r, bots, first);
      const gone = r.who.includes(0);
      if (gone && S) { await talk(S.out(n)); fast = true; }
      else if (S?.reveal[n] && !G.over) await talk(S.reveal[n]);
      if (gone && !G.over && !o.lesson) (await hint("HT09")) || (await hint("HT10"));
      if (!gone && G.inside.length === 1 && !o.lesson) await hint("HT17");
    }
    const at = G.w.exits[0];
    if (S && at !== null) {  // 你先走了：把崩盤那張翻開給你看
      fast = false; const c = R.crashAt(G.order);
      for (let j = G.flips; j < c; j++) shown.push({ c: G.order[j], peek: true, bad: j === c - 1 });
      if (c > G.flips) { road(); sfx("haz"); tell(""); now(G.order[c - 1], c, { bad: true }); }
      await talk(S.peek(at)); if (!S.peek(at).length) await nap(1200);
    }
    hush(); fast = false; skip();
  }
  const botOut = (i) => (W.lesson ? W.lesson.bots[i - 1][1] <= G.flips : decide(G, i, AGENTS[W.who[i]], W.who[i]));
  async function botsOnly() {
    const bots = G.inside.slice(); marks("done"); await nap(450);
    await reveal(R.resolve(G, bots.filter(botOut)), bots, false);
  }

  async function showFlip(ev, meIn) {
    const c = ev.card; if (c.k === "h") onSeen(W.era, c.v);
    if (!fast) sfx("flip");
    shown.push({ c, bad: ev.crash }); if (ev.crash) for (const x of shown) if (x.c.k === "h" && x.c.v === c.v) x.bad = true;
    tell(""); now(c, ev.n, { each: c.k === "b" ? ev.each : null, bad: ev.crash }); road(); marks(""); if (!ev.crash) paint();
    if (!fast && !ev.crash) sfx(c.k === "b" ? "gain" : c.k === "h" ? "haz" : "relic");
    live(ev.crash ? `${full(c.v)}，${T("PL12")}` : c.k === "b" ? T("PL48", { 牌: cardName(c), n: G.inside.length, x: [ev.each, G.gains[0]], m: G.pot }) : c.k === "h" ? T("PL50", { 警訊: [full(c.v), full(c.v)], n: G.copies[c.v] - 1 }) : cardName(c));
    if (c.k === "b" && !still() && !fast) { $("t-gain").classList.remove("pulse"); void $("t-gain").offsetWidth; $("t-gain").classList.add("pulse"); }
    await nap(meIn ? 700 : 900);
  }

  async function reveal(r, bots, slow) {
    const names = r.who.map((i) => name(W.who[i])), left = G.inside.length;
    bots.forEach((i) => { const e = $("t-seats").children[i - 1]; e.dataset.mark = r.who.includes(i) ? "exit" : "hold"; e.querySelector(".mk").textContent = r.who.includes(i) ? "🚪 " + T("EV02") : "✊ " + T("EV01"); });
    if (!fast) sfx("flip");
    await nap(slow ? 450 : 250);
    let t = r.who.length ? T("EV03", { 名字: names.join("、"), x: r.gains[0], m: r.each, n: left }) : T("EV04");
    if (r.relics.length) t += `<br><b>${r.who[0] ? r.relics.map((c) => T("EV11", { 名字: names[0], 紀念品: X.eras[c.era].relic.name })).join("") : r.relics.map((c) => T("EV09", { 紀念品: X.eras[c.era].relic.name, x: c.v })).join("　")}</b>`;
    else if (r.who.length > 1 && G.path.length) t += `<br>${T("EV10", { n: r.who.length })}`;
    const talker = !W.lesson && !fast && Math.random() < .45 ? pick(r.who.filter((i) => i).length ? r.who.filter((i) => i) : bots) : 0;
    if (talker) t += `<br><i>${name(W.who[talker])}：${T(line(W.who[talker], r.who.includes(talker) ? 1 : 0))}</i>`;
    tell(t); live([...bots.map((i) => name(W.who[i]) + T(r.who.includes(i) ? "PL38" : "PL37")), ...(W.gone ? [] : ["你" + T(r.who.includes(0) ? "PL38" : "PL37")])].join("、"));
    if (r.who.length) { if (!fast) sfx(r.relics.length ? "box" : "out"); paint(); if (r.who.includes(0)) { buttons("gone"); W.gone = true; } }
    for (const i of r.who) if (i && r.relics.length) $("t-seats").children[i - 1].classList.add("solo");
    await nap((r.who.length ? (slow ? 1100 : 850) : 450) + (talker ? 500 : 0));
    if (!W.lesson && !fast) { if (r.who.length > 1 && G.path.length) await hint("HT14"); if (r.relics.length && r.who[0]) await hint("HT15", { 名字: names[0] }); }
    marks("");
  }
  /** 對手台詞：0 續抱、1 出場、2 崩盤、3 贏、4 輸。 */
  const line = (id, k) => "LN" + String({ an: 1, heng: 6, k: 11, le: 16, mei: 21, fan: 26 }[id] + k).padStart(2, "0");

  async function crash(ev, meIn, slow) {
    fast = false; skip(); paint(); sfx("crash"); if (meIn) buzz([40, 60, 40]); buttons(meIn ? "wait" : "gone"); if (!meIn) $("t-skip").hidden = true;
    const lost = ev.lost[ev.hit.indexOf(0)];
    $("t-stamp").hidden = false; $("t-stamp").textContent = T("EV05"); $("t-stamp").classList.toggle("anim", !still());
    tell(`<b>${short(ev.card.v)}</b> ${T("EV06")}${meIn ? "" : "<br>" + T("EV07", { x: G.w.took[0] })}`);
    if (meIn && lost) $("t-gain").innerHTML += `<em>−${lost}</em>`;
    await nap(slow || W.lesson ? 1500 : 1000); $("t-stamp").hidden = true;
    if (W.script) await talk(W.script.crash); else if (!W.lesson && meIn) await hint("HT11");
  }

  async function hints(ev) {
    const c = ev.card;
    if (c.k === "h") await hint("HT04"); else if (c.k === "r") await hint("HT13"); else if (G.pot) await hint("HT03");
  }
  return { play, line, mini, abort() { G = null; naps = []; choice = null; manual = null; hazTap = null; $("t-stamp").hidden = true; }, timing: () => !!choice?.limit && !choice.done, relimit() { const c = choice; if (!c || c.done || !W.timed || W.lesson) return; const s = { std: 8, slow: 20, off: 0 }[set().time] * 1000; c.limit = s; c.left = s; paintTime(); }, redraw() { if (G) { paint(); road(); } } };
}

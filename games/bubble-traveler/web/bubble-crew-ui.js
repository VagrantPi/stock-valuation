/** 船員版的畫面：船下推船的每一個人都看得到，顏色就是他會為什麼走。點一下卸一箱。規則在 bubble-crew.js。 */
import * as R from "./bubble-crew.js";
import { NEW } from "./bubble-new.js";
import { LAND, sky } from "./bubble-scene.js";
import { SHIP, person } from "./bubble-ship-ui.js";
import { BOLT, CHUTE, crate } from "./bubble-box-ui.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const MARK = [NEW["NC-t0"], NEW["NC-t1"], NEW["NC-t2"]], COLOR = ["#2F6DB5", "#B3261E", "#F2B84B"], WHO = [NEW["NC-i0"], NEW["NC-i1"], NEW["NC-i2"]];
const WHY = { loan: ["NC-w-loan", "NC-y-loan"], herd: ["NC-w-herd", "NC-y-herd"], empty: ["NC-w-empty", "NC-y-empty"], none: ["NC-w-none", "NC-y-none"], swan: ["NC-w-swan", "NC-y-swan"] };
const man = (k, up) => `${person(COLOR[k], up)}<text y="20" text-anchor="middle">${MARK[k]}</text>`, onShip = (i) => [-56 + i * 33, -33];

export function createCrew({ $, show, sfx, buzz, isOpen, still, disc, saved, onTrip, onEnd, settings, book, speed = 1 }) {
  let run = 0, RUN = null, S = null, B = null, going = false, H = 520, fall = 0, lastTap = -999, up = 0, seenLog = 0, pos = new Map(), slot = [];
  const ground = () => H - 104, cols = () => (H < 430 ? 8 : 5), row = () => Math.min(38, (ground() - 138) / Math.ceil(38 / cols()));
  function draw() {
    const { trip } = RUN, fresh = saved().n < 2, intro = fresh ? [trip] : trip ? [] : [0, 1, 2]; show("crew"); $("s-crew").className = "scr s-fly"; pos = new Map(); slot = []; up = 0; seenLog = 0;
    $("s-crew").innerHTML = `<div class="f-top"><div class="f-goal">${NEW[trip || !fresh ? "NC-goal2" : "NC-goal"]}</div><button type="button" class="lk" id="c-set">${NEW["NK-set"]}</button></div><div class="c-sum"><span id="c-trip">${F("NC-trip", { n: trip + 1 })}</span><span>${saved().best ? F("NC-best", { n: saved().best }) : ""}</span></div><div class="f-score"><small id="c-lab"></small><b id="c-x">0</b></div>
      <div class="f-view" id="c-view"><svg id="c-svg" style="display:block;width:100%;height:100%" preserveAspectRatio="none" role="img" aria-label="${NEW["NC-alt"]}"><g id="c-bg">${sky(trip % 3)}</g><g id="c-land"><g opacity=".6" transform="translate(0 -132)">${LAND[trip % 3 === 1 ? 1 : 0]()}</g><path d="M0 0h360v120H0z" fill="#8B8574"/><path d="M0 0h360v6H0z" fill="#6C6758"/><path d="M0 50h360M0 84h360" stroke="#7B7565" stroke-width="2"/></g>
        <path class="b-dark" d="M0 0h360v900H0z" fill="#0B1020" fill-opacity=".62"/><g id="c-men"></g><g id="c-ship"><g id="c-tilt">${SHIP.replace(/<path d="M-42-122[\s\S]*$/, "")}<g id="c-on"></g></g></g><g id="c-you"><g transform="scale(1.100)">${person("#C2502E")}</g><text y="-22" text-anchor="middle" class="k-you">${NEW["NK-you"]}</text></g><g id="c-off"></g><g class="b-dark" id="c-bolt"><path d="${BOLT}" fill="#DDF1FF" stroke="#5CC8FF" stroke-width="2" transform="scale(1.500)"/></g></svg>
        <div class="c-intro" id="c-intro">${intro.filter((k) => k < 3).map((k) => `<p><svg viewBox="-15 -18 30 46" class="c-man ${k === 2 ? "y" : ""}">${man(k)}</svg><span>${WHO[k]}</span></p>`).join("")}</div><p class="f-tip" id="c-tip" hidden></p><div class="f-msg" id="c-msg" hidden></div></div>
      <button type="button" class="btn b-go" id="c-go"></button>${disc}`;
    $("c-set").onclick = settings; $("c-go").onclick = tap; size();
  }
  addEventListener("resize", () => { if ($("c-svg")) { size(); paint(0); } });
  function size() { const b = $("c-view").getBoundingClientRect(); H = b.width ? Math.max(300, 360 * b.height / b.width) : 520; $("c-svg").setAttribute("viewBox", `0 0 360 ${H}`); $("c-bg").setAttribute("transform", `translate(0 ${(H * .3).toFixed(1)}) scale(1 ${(H / 500).toFixed(3)})`); $("c-land").setAttribute("transform", `translate(0 ${ground()})`); $("c-you").setAttribute("transform", `translate(26 ${ground() + 44})`); }
  function tap() {
    if (!S || S.over || isOpen()) return; const now = performance.now(); if (now - lastTap < 220) return; lastTap = now;
    if (!going) { going = true; B = R.board(RUN); $("c-intro").hidden = true; sfx("tap"); return paint(0); }
    if (!R.unload(B, S)) return; B.sold.at(-1).at = now; sfx("box"); buzz(25); paint(0);
  }
  /** d：距離上一格畫面幾秒，用來讓人和船平滑移動。 */
  function paint(d) {
    const g = ground(), c = cols(), h = row(), n = S.men.length, k = d ? 1 - Math.exp(-d * 9) : 1; up += (Math.max(1, n) / c * h + h * .55 - up) * k; const lift = up * (1 - fall) - fall * 14, y = g - lift, late = S.log.filter((q) => q.t > S.t - 1.2).length;
    const shake = still() || S.over ? 0 : Math.min(1, late / 4) * Math.sin(S.t * 26) * 5, tilt = fall * 15 + (still() ? 0 : Math.min(6, late * 1.5));
    $("c-ship").setAttribute("transform", `translate(${170 + shake} ${y.toFixed(1)})`); $("c-tilt").setAttribute("transform", `rotate(${tilt.toFixed(1)})`); $("c-bolt").setAttribute("transform", `translate(214 ${Math.max(0, y - 230).toFixed(1)})`);
    // 人：從右邊跑來 → 站到船下 → 走的時候往左邊跑掉
    const el = $("c-men"), w = c === 5 ? 31 : 21, sc = Math.min(1.05, h / 36 + .06), want = new Map();
    // 每個人站定不動；有人走了，才由最上面的人補位
    const byId = new Map(S.men.map((m) => [m.id, m])), has = new Set(slot); for (let i = 0; i < slot.length; i++) while (i < slot.length && !byId.has(slot[i])) { const q = slot.pop(); if (i < slot.length) slot[i] = q; } for (const m of S.men) if (!has.has(m.id)) slot.push(m.id);
    slot.map((id) => byId.get(id)).forEach((m, i) => { const r = Math.floor(i / c); want.set(m.id, [170 + (i % c - (c - 1) / 2) * w, g - r * h - 20 * sc, m.k]); }); for (const m of S.run) { const q = 1 - (m.x - S.t) / R.RUN; want.set(m.id, [400 - 170 * q, g + 24 + (m.id % 3) * 9 - Math.abs(Math.sin((S.t + m.id) * 9)) * 5, m.k, 1]); }
    for (const [id, [x, yy, kind, fixed]] of want) { let p = pos.get(id); if (!p) { el.insertAdjacentHTML("beforeend", `<g class="c-man ${kind === 2 ? "y" : ""}">${man(kind, false)}</g>`); p = { e: el.lastElementChild, x, y: yy }; pos.set(id, p); } const kk = fixed ? 1 : k; p.x += (x - p.x) * kk; p.y += (yy - p.y) * kk; p.e.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(fixed ? .85 : sc).toFixed(2)})`); }
    for (const [id, p] of pos) if (!want.has(id)) { if (!p.out) p.e.insertAdjacentHTML("beforeend", `<text class="c-out" y="-20" text-anchor="middle">${NEW["NC-sell"]}</text>`); p.out = (p.out || 0) + d; p.x -= d * 190; p.y += (g + 30 - p.y) * k; p.e.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(.85)`); if (p.x < -20 || p.out > 3) { p.e.remove(); pos.delete(id); } }
    if (S.log.length > seenLog) { if (B?.n && !S.over) sfx("tick"); seenLog = S.log.length; }
    const left = B ? B.n : R.BOXES, sold = B ? B.sold : [], on = $("c-on"); if (on.dataset.n !== String(left)) { on.dataset.n = left; on.innerHTML = [0, 1, 2, 3, 4].slice(R.BOXES - left).map((i) => `<g class="b-cr" transform="translate(${onShip(i)})">${crate()}</g>`).join(""); }
    const off = $("c-off"); sold.forEach((s, i) => { let e = off.children[i]; if (!e) { off.insertAdjacentHTML("beforeend", `<g class="b-cr">${CHUTE}${crate(s.x)}</g>`); e = off.children[i]; s.y0 = y - 33; } const q = still() ? 1 : Math.min(1, (performance.now() - s.at) / (650 / speed)), x0 = 170 + onShip(i)[0], x1 = 66 + i * 34; e.setAttribute("transform", `translate(${(x0 + (x1 - x0) * q).toFixed(1)} ${(s.y0 + (g + 80 - s.y0) * q * q).toFixed(1)})`); if (q === 1) e.querySelector(".ch")?.remove(); });
    $("c-lab").textContent = NEW[going ? "NC-got" : "NC-cash"]; $("c-x").textContent = Math.round(going ? B.cash : RUN.cash);
    const go = $("c-go"), done = going && !B.n, t = !going ? `${NEW["NX-go"]}<small>${F("NC-go2", { f: R.fee(RUN.trip) })}</small>` : done ? `${NEW["NX-done"]}<small>${NEW["NX-done2"]}</small>` : `${NEW["NX-sell"]}<small>${F("NX-sell2", { x: R.worth(B, S) })}</small>`; if (go.dataset.s !== t) { go.dataset.s = t; go.innerHTML = t; } go.classList.toggle("done", done); go.classList.toggle("end", S.over);
    const tip = $("c-tip"), s = S.swan ? "NX-t3" : ""; tip.hidden = !s; if (s) tip.textContent = NEW[s];
  }
  function loop(my) {
    return new Promise((res) => { let last = 0, acc = 0;
      const f = (now) => { if (my !== run) return res(); const real = Math.min(.1, (now - last) / 1000), d = real * speed * (going && !B.n ? 3 : 1); last = now; const live = going && !isOpen() && !document.hidden;
        if (live) { acc += d; while (acc >= R.DT && !S.over) { acc -= R.DT; R.step(S); } } paint(live || !going ? d : 0.0001); if (S.over) return res(); requestAnimationFrame(f); };
      requestAnimationFrame((now) => { last = now; f(now); }); });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed));
  async function drop(my) {
    const s = $("s-crew"); if (S.swan) { s.classList.add("dark"); sfx("haz"); await wait(500); if (my !== run) return; } s.classList.add("crash"); sfx("crash"); if (B.n) buzz([40, 60, 40]); const t0 = performance.now(), ms = (still() ? 1 : 900) / speed; let last = t0;
    await new Promise((r) => { const f = (now) => { if (my !== run) return r(); fall = Math.min(1, Math.max(0, now - t0) / ms) ** 2; paint(Math.max(0, now - last) / 1000 * speed); last = now; fall < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); await wait(500);
  }
  const cap = () => { const n = B.sold.length, m = Math.round(Math.max(...S.line) * B.box / 100); return (n ? F("NX-cap", { m, a: Math.round(B.sold.reduce((q, s) => q + s.x, 0) / n) }) : F("NX-cap0", { m })) + (n && B.n ? F("NX-lost", { k: B.n }) : ""); };
  function graph() {
    const W = 300, h = 88, P = S.line, top = Math.max(...P), z = P.length - 1, x = (i) => 8 + i / z * (W - 40), y = (v) => 18 + (1 - v / top) * (h - 24), pts = P.map((v, i) => [i, v]).filter(([i]) => i % 4 === 0 || i === z);
    return `<svg class="b-graph" viewBox="0 0 ${W} ${h}" role="img" aria-label="${cap()}"><path class="ln" d="M${pts.map(([i, v]) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}"/><path class="dn" d="M${x(z)} ${y(P[z])}L${x(z) + 8} ${h - 4}"/>${S.swan ? `<path class="bolt" transform="translate(${x(z) + 12} ${Math.max(0, y(P[z]) - 22)}) scale(.42)" d="${BOLT}"/>` : ""}${B.sold.map((s) => `<circle cx="${x(s.i).toFixed(1)}" cy="${y(P[s.i]).toFixed(1)}" r="5"/>`).join("")}</svg>`;
  }
  /** 一趟結束。回傳還能不能繼續。學到的事跟著這趟怎麼垮的走。 */
  function result() {
    const why = R.cause(S), more = R.land(RUN, B), f = R.fee(RUN.trip), old = saved().best, m = $("c-msg"); onTrip(why); if (!more) onEnd(RUN.trip);
    m.innerHTML = `<h1>${more ? F("NC-won", { x: RUN.cash }) : F("NC-end", { n: RUN.trip })}</h1>${more ? "" : `<p class="k-tip">${RUN.trip > old ? NEW["NC-new"] : F("NC-far", { n: old })}</p><p>${F("NC-end1", { x: RUN.cash, f })}</p>`}${graph()}<p>${cap()}</p><p class="f-learn">${NEW[WHY[why][0]]}</p><p>${NEW[WHY[why][1]]}</p>
      <button type="button" class="btn pri" id="c-next">${more ? `${NEW["NC-next"]}<small>${F("NC-next2", { f })}</small>` : NEW["NC-again"]}</button>${more ? "" : `<div class="f-lk"><button type="button" class="lk" id="c-book">${F("NC-book", { n: saved().seen.length })}</button></div>`}`; m.hidden = false; $("c-tip").hidden = true; $("c-next").focus({ preventScroll: true });
    if (!more && RUN.trip > old) sfx("stamp"); if ($("c-book")) $("c-book").onclick = book; return new Promise((r) => { $("c-next").onclick = () => { sfx("tap"); r(more); }; });
  }
  async function play(seed) {
    const my = ++run; for (let k = 0; ; k++) { RUN = R.newRun(`${seed}/${k}`);
      for (let more = true; more;) { S = R.ship(RUN.seed, RUN.trip); B = null; going = false; fall = 0; draw(); paint(0); await loop(my); if (my !== run) return; await drop(my); if (my !== run) return; more = await result(); if (my !== run) return; } }
  }
  return { play };
}

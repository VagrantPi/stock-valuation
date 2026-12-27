/** 卸貨版的畫面：5 箱貨在船上，點一下卸一箱＝賣一份。訊號看來推的人多不多；閃電沒有預兆。規則在 bubble-box.js。 */
import * as R from "./bubble-box.js";
import { NEW, STOPS } from "./bubble-new.js";
import { LAND, sky } from "./bubble-scene.js";
import { SHIP, person, runner } from "./bubble-ship-ui.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
export const crate = (x = "") => `<path d="M-15-15h30v30h-30z" fill="#D9A95F" stroke="#1B1F22" stroke-width="2"/>${x ? `<text y="5" text-anchor="middle">${x}</text>` : `<path d="M-15-15l30 30M15-15l-30 30" stroke="#7A5526" stroke-width="2.500"/>`}`;
export const CHUTE = `<g class="ch"><path d="M-20-36c2-22 38-22 40 0z" fill="#F4EFE3" stroke="#1B1F22" stroke-width="1.500"/><path d="M-20-36l8 21M20-36l-8 21" stroke="#F4EFE3" stroke-width="1.500"/></g>`;
export const BOLT = "M0 0l-16 44h12l-10 40 30-54H3l12-30z";

export function createBox({ $, show, sfx, buzz, isOpen, still, disc, saved, onEnd, settings, sources, speed = 1 }) {
  let run = 0, G = null, FL = null, going = false, H = 520, fall = 0, lastTap = -999, first = false;
  const ground = () => H - 104, rise = (p) => 58 + (ground() - 58 - 128) * Math.max(0, Math.min(1, (Math.log(p / R.START) + .2) / 2.1));
  const onShip = (i) => [-56 + i * 33, -33];
  function draw() {
    show("box"); $("s-box").className = "scr s-fly";
    $("s-box").innerHTML = `<div class="f-top"><div class="f-goal">${NEW["NX-goal"]}</div><button type="button" class="lk" id="b-set">${NEW["NK-set"]}</button></div><div class="f-score"><small>${NEW["NX-got"]}</small><b id="b-x">0</b></div>
      <div class="f-view" id="b-view"><svg id="b-svg" style="display:block;width:100%;height:100%" preserveAspectRatio="none" role="img" aria-label="${NEW["NX-alt"]}"><g id="b-bg">${sky(0)}</g><defs><pattern id="b-pat" width="26" height="30" patternUnits="userSpaceOnUse"><g transform="translate(13 12) scale(.72)">${person("#5F7480", true)}</g></pattern></defs>
        <g id="b-land"><g opacity=".75" transform="translate(0 -132)">${LAND[0]()}</g><path d="M0 0h360v120H0z" fill="#8B8574"/><path d="M0 0h360v6H0z" fill="#6C6758"/><path d="M0 50h360M0 84h360" stroke="#7B7565" stroke-width="2"/></g>
        <path class="b-dark" d="M0 0h360v900H0z" fill="#0B1020" fill-opacity=".62"/><path id="b-tower" fill="url(#b-pat)"/><path id="b-tower2" fill="none" stroke="#12171A" stroke-width="2"/><g id="b-ship"><g id="b-tilt">${SHIP.replace("{name}", NEW["NF-s0"])}<g id="b-on"></g></g></g><g id="b-run"></g><g id="b-you"><g transform="scale(1.100)">${person("#C2502E")}</g><text y="-22" text-anchor="middle" class="k-you">${NEW["NK-you"]}</text></g><g id="b-off"></g><g class="b-dark" id="b-bolt"><path d="${BOLT}" fill="#DDF1FF" stroke="#5CC8FF" stroke-width="2" transform="scale(1.500)"/></g></svg>
        <div class="f-bar" aria-hidden="true"><i id="b-fill"></i>${[32, 64, 96].map((x, i) => `<b style="bottom:${x}%">★<small>${R.GOAL[i]}</small></b>`).join("")}</div><p class="f-tip" id="b-tip" hidden></p><div class="f-msg" id="b-msg" hidden></div></div>
      <button type="button" class="btn b-go" id="b-go"></button>${disc}`;
    $("b-set").onclick = settings; $("b-go").onclick = tap; size();
  }
  addEventListener("resize", () => { if ($("b-svg")) { size(); paint(); } });
  function size() { const b = $("b-view").getBoundingClientRect(); H = b.width ? Math.max(300, 360 * b.height / b.width) : 520; $("b-svg").setAttribute("viewBox", `0 0 360 ${H}`); $("b-bg").setAttribute("transform", `translate(0 ${(H * .3).toFixed(1)}) scale(1 ${(H / 500).toFixed(3)})`); $("b-land").setAttribute("transform", `translate(0 ${ground()})`); $("b-you").setAttribute("transform", `translate(26 ${ground() + 44})`); }
  function tap() {
    if (!G || G.over || isOpen()) return; const now = performance.now(); if (now - lastTap < 220) return; lastTap = now;
    if (!going) { going = true; sfx("tap"); return paint(); }
    const i = G.sold.length; if (!R.sell(G)) return; G.sold[i].at = now; sfx("box"); buzz(25); paint();
  }
  let label = ""; const put = (e, v) => { if (e.innerHTML !== v) e.innerHTML = v; };
  function paint(f = 0) {
    const t = (G.k + f) * R.DT, a = FL.p[G.k], b = FL.p[Math.min(FL.p.length - 1, G.k + 1)], p = a + (b - a) * f, g = ground(), up = rise(p) * (1 - fall) - fall * 14, y = g - up, n = G.sold.length;
    const q = going ? R.quiet(FL, t) : 0, shake = still() || G.over ? 0 : Math.min(1, Math.max(0, q - .6) / 2) * Math.sin(t * 26) * 5, tilt = fall * 15 + Math.min(6, q * 1.6);
    $("b-ship").setAttribute("transform", `translate(${170 + shake} ${y.toFixed(1)})`); $("b-tilt").setAttribute("transform", `rotate(${tilt.toFixed(1)})`);
    const T = up > 2 ? `M108 ${y}h124L${232 + up * .16} ${g + 6}H${108 - up * .16}z` : ""; $("b-tower").setAttribute("d", T); $("b-tower2").setAttribute("d", T); $("b-pat").setAttribute("patternTransform", `translate(1 ${y.toFixed(1)})`); $("b-bolt").setAttribute("transform", `translate(214 ${Math.max(0, y - 230).toFixed(1)})`);
    const on = $("b-on"); if (on.dataset.n !== String(n)) { on.dataset.n = n; on.innerHTML = [0, 1, 2, 3, 4].slice(n).map((i) => `<g transform="translate(${onShip(i)})">${crate()}</g>`).join(""); }
    // 卸下的箱子：掛著傘落到地上，寫著賣了多少
    const off = $("b-off"); G.sold.forEach((s, i) => { let e = off.children[i]; if (!e) { off.insertAdjacentHTML("beforeend", `<g class="b-cr">${CHUTE}${crate(s.x)}</g>`); e = off.children[i]; s.y0 = y - 33; }
      const k = still() ? 1 : Math.min(1, (performance.now() - s.at) / (650 / speed)), x0 = 170 + onShip(i)[0], x1 = 66 + i * 34, y1 = g + 80; e.setAttribute("transform", `translate(${(x0 + (x1 - x0) * k).toFixed(1)} ${(s.y0 + (y1 - s.y0) * k * k).toFixed(1)})`); if (k === 1) e.querySelector(".ch")?.remove(); });
    const L = going && !G.over ? FL.men.map((m, i) => [m.x, i]).filter(([x]) => x > t && x - R.RUN <= t) : [], el = $("b-run"), keep = new Set(L.map(([, i]) => "b-r" + i)); for (const e of [...el.children]) if (!keep.has(e.id)) e.remove();
    for (const [x, i] of L) { let e = $("b-r" + i); if (!e) { el.insertAdjacentHTML("beforeend", `<g id="b-r${i}" class="f-man">${runner(false)}</g>`); e = $("b-r" + i); } const k = 1 - (x - t) / R.RUN; e.setAttribute("transform", `translate(${(400 - 170 * k).toFixed(1)} ${(g + 30 + (i % 3) * 8 - Math.abs(Math.sin((t + i) * 9)) * 5).toFixed(1)})`); }
    const x = R.score(G), st = R.stars(G); $("b-x").textContent = x; $("b-fill").style.height = gauge(x) + "%"; $("s-box").querySelectorAll(".f-bar b").forEach((e, i) => e.classList.toggle("y", i < st));
    const go = $("b-go"), done = going && !R.left(G); label = !going ? `${NEW["NX-go"]}<small>${NEW["NX-go2"]}</small>` : done ? `${NEW["NX-done"]}<small>${NEW["NX-done2"]}</small>` : `${NEW["NX-sell"]}<small>${F("NX-sell2", { x: R.price(G) })}</small>`; if (go.dataset.s !== label) { go.dataset.s = label; go.innerHTML = label; } go.classList.toggle("done", done); go.classList.toggle("end", G.over);
    // 第一趟在當下說發生了什麼事，不叫他賣
    const next = FL.men.find((m) => m.x > t), gone = FL.men.filter((m) => m.x <= t).at(-1), few = going && t > 3 && (!next || (gone?.thin && t - gone.x < 1.4) || (next.thin && next.x - R.RUN * .6 <= t)), s = G.over ? (FL.swan ? "NX-t3" : "") : first && few ? "NX-t2" : first && going && t > 2.5 && t < 6 ? "NX-t1" : "", tip = $("b-tip"); if (tip.dataset.s !== s) { tip.dataset.s = s; tip.hidden = !s; put(tip, s ? NEW[s] : ""); }
  }
  /** 量表：三顆星畫在等距的位置，中間按比例填。 */
  const gauge = (v) => { const a = [0, ...R.GOAL, 1700], y = [0, 32, 64, 96, 100], x = Math.min(1700, v), i = Math.max(1, a.findIndex((q) => x <= q)); return y[i - 1] + (y[i] - y[i - 1]) * (x - a[i - 1]) / (a[i] - a[i - 1]); };
  function loop(my) {
    return new Promise((res) => { let last = 0, acc = 0, n = 0;
      const step = (now) => { if (my !== run) return res(); const d = Math.min(.1, (now - last) / 1000) * speed * (R.left(G) ? 1 : 3.5); last = now;  // 全賣完就快轉到結局
        if (going && !isOpen() && !document.hidden) { acc += d; while (acc >= R.DT && !G.over) { acc -= R.DT; R.tick(G); } }
        const c = going ? FL.men.filter((m) => m.x <= G.k * R.DT).length : 0; if (c > n) { n = c; if (R.left(G)) sfx("flip"); }
        paint(G.over ? 0 : Math.min(1, acc / R.DT)); if (G.over) return res(); requestAnimationFrame(step); };
      requestAnimationFrame((now) => { last = now; step(now); }); });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed));
  async function drop(my) {
    const s = $("s-box"); if (FL.swan) { s.classList.add("dark"); sfx("haz"); await wait(500); if (my !== run) return; } s.classList.add("crash"); sfx("crash"); if (R.left(G)) buzz([40, 60, 40]); const t0 = performance.now(), ms = (still() ? 1 : 900) / speed;
    await new Promise((r) => { const f = (now) => { if (my !== run) return r(); fall = Math.min(1, Math.max(0, now - t0) / ms) ** 2; paint(); fall < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); await wait(600);
  }
  /** 這一趟的高度線，白點是每一箱賣在哪裡；最後的虛線是墜落。 */
  function graph() {
    const W = 300, h = 92, P = FL.p, top = FL.top, x = (k) => 8 + k / P.length * (W - 40), y = (v) => 20 + (1 - v / top) * (h - 26), z = P.length - 1, at = P.indexOf(top);
    return `<svg class="b-graph" viewBox="0 0 ${W} ${h}" role="img" aria-label="${cap()}"><path class="ln" d="M${P.filter((_, k) => k % 4 === 0 || k === z).map((v, i, a) => `${x(i === a.length - 1 ? z : i * 4).toFixed(1)} ${y(v).toFixed(1)}`).join("L")}"/><path class="dn" d="M${x(z)} ${y(P[z])}L${x(z) + 8} ${h - 4}"/>${FL.swan ? `<path class="bolt" transform="translate(${x(z) + 12} ${Math.max(0, y(P[z]) - 22)}) scale(.42)" d="${BOLT}"/>` : ""}<text x="${Math.max(16, x(at))}" y="${y(top) - 7}" text-anchor="middle">${Math.round(top)}</text>${G.sold.map((s) => `<circle cx="${x(s.k).toFixed(1)}" cy="${y(s.x).toFixed(1)}" r="5"/>`).join("")}</svg>`;
  }
  const cap = () => { const n = G.sold.length, m = Math.round(FL.top); return n ? F("NX-cap", { m, a: Math.round(R.score(G) / n) }) + (R.left(G) ? F("NX-lost", { k: R.left(G) }) : "") : F("NX-cap0", { m }); };
  const star = (n) => `<span class="k-star" role="img" aria-label="${F("NK-stars", { n })}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "y" : ""}">★</i>`).join("")}</span>`;
  function result() {
    const st = R.stars(G), x = R.score(G), n = G.sold.length, m = $("b-msg");
    m.innerHTML = `<h1>${n ? F("NX-won", { x }) : NEW["NX-none"]}</h1><p class="f-st">${star(st)}</p><p class="k-tip">${st === 3 ? NEW["NX-top"] : F("NX-more", { x: R.GOAL[st] - x, n: st + 1 })}</p>${graph()}<p>${cap()}</p>
      <p class="f-learn">${FL.swan ? `${NEW["NX-l1"]}<br>${n ? F("NX-l2", { n }) : NEW["NX-l3"]}` : NEW["NX-l0"]}</p>${FL.swan ? "" : `<p>${NEW["NK-f0"]}</p>`}<button type="button" class="btn pri" id="b-again">${NEW["NF-again"]}</button><div class="f-lk"><button type="button" class="lk" id="b-src">${NEW["NK-real"]}</button></div>`; m.hidden = false; $("b-tip").hidden = true; $("b-again").focus({ preventScroll: true });
    if (st) sfx("stamp"); onEnd(st); return new Promise((r) => { $("b-again").onclick = () => { sfx("tap"); r(); }; $("b-src").onclick = () => sources(NEW["NK-i0"], STOPS[0]); });
  }
  /** 第一趟沒有閃電、第二趟一定有，之後照機率。 */
  async function play(seed) {
    const my = ++run; for (let k = 0; ; k++) { const n = saved().n; first = n < 1; FL = R.flight(`${seed}/${k}`, n < 1 ? false : n === 1 ? true : null); G = R.newGame(FL); going = false; fall = 0; draw(); paint(); await loop(my); if (my !== run) return; await drop(my); if (my !== run) return; await result(); if (my !== run) return; }
  }
  return { play };
}

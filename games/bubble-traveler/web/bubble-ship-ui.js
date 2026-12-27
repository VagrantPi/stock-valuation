/** 飛船版的畫面：一艘船、一條路、一個動作（按住上船、放開下船）。看路上有沒有人跑來就知道該不該在船上。規則在 bubble-ship.js。 */
import * as R from "./bubble-ship.js";
import { NEW, STOPS } from "./bubble-new.js";
import { LAND, sky } from "./bubble-scene.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
export const person = (c, up = false) => `<path d="M-12 27c0-18 3-25 12-25s12 7 12 25z" fill="${c}"/>${up ? `<path d="M-9 6l-5-19M9 6l5-19" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` : ""}<circle cy="-6" r="8" fill="#F0CFB0" stroke="#1B1F22" stroke-width="1.200"/><path d="M-8.500-7c0-12 17-12 17 0-5-4-12-4-17 0z" fill="#1B2430"/>`;
/** 三關：名字、船名、線索、學到的一句、史實、出處、STOPS 的第幾個。 */
const LV = [
  { name: "NK-n0", ship: "NF-s0", goal: "NF-g0", learn: "NF-l0", fact: "NK-f0", idx: "NK-i0", stop: 0 },
  { name: "NK-n1", ship: "NF-s1", goal: "NF-g1", learn: "NF-l1", fact: "NK-f1", idx: "NK-i1", stop: 2 },
  { name: "NK-n2", ship: "NF-s2", goal: "NF-g2", learn: "NF-l2", fact: "NK-f2", idx: "NK-i2", stop: 3 }];
export const runner = (loan) => `<g class="f-leg"><path d="M-3 24l-7 13M3 24l8 11" stroke="#1B1F22" stroke-width="4.500" stroke-linecap="round"/></g>${person("#D9E2DF")}<path d="M-10 8l-9-14" stroke="#D9E2DF" stroke-width="5" stroke-linecap="round"/><path d="M-20 4v-46" stroke="#4A3220" stroke-width="3"/><rect x="-37" y="-62" width="32" height="28" rx="3" fill="${loan ? "#B3261E" : "#F2B84B"}" stroke="${loan ? "#fff" : "#1B1F22"}" stroke-width="1.500"/><text x="-21" y="-41" text-anchor="middle"${loan ? ' class="w"' : ""}>${loan ? "借" : "買"}</text>`;
/** 船下借錢的人：站在最前面，看得到有幾個。 */
const red = (i) => `<g transform="translate(${(i % 4) * 33 - 50} ${-24 - Math.floor(i / 4) * 40}) scale(1.05)">${person("#B3261E", true)}<rect x="-9" y="8" width="18" height="16" rx="2" fill="#fff"/><text x="0" y="21" text-anchor="middle">借</text></g>`;
const win = (a) => a.map(([x, y, w = 9, h = 7]) => `<path d="M${x} ${y}h${w}v${h}h${-w}z"/>`).join("");
/** 船：原點在船艙底部正中。船身比畫面寬，兩頭伸出去。 */
export const SHIP = `<path d="M-215-88C-150-150 90-156 235-96c-90 62-330 66-450 8z" fill="#2B343B" stroke="#12171A" stroke-width="2"/><path d="M-215-88c110 28 330 26 450-8-90 62-330 66-450 8z" fill="#171D21"/><path d="M-160-108C-60-134 90-136 190-108M-110-126C-30-142 70-143 140-126" fill="none" stroke="#46545D" stroke-width="2"/><path d="M-60-143v96M10-146v103M80-143v96" stroke="#12171A" stroke-width="2" opacity=".7"/>
  <path d="M-74-52H94l-14 40H-58z" fill="#1F272C" stroke="#12171A" stroke-width="2"/><path d="M-66-12H88v7H-66z" fill="#3A464D"/><g class="f-win">${win([[-48, -40], [-30, -40], [-12, -40], [6, -40], [24, -40], [42, -40], [60, -40], [-150, -92, 7, 5], [-120, -92, 7, 5], [-90, -92, 7, 5], [120, -96, 7, 5], [150, -98, 7, 5]])}</g>
  <path d="M-42-122h104v27H-42z" fill="#F4EFE3" stroke="#12171A" stroke-width="2"/><text x="10" y="-102" text-anchor="middle" class="f-name">${"{name}"}</text>`;

export function createShip({ $, show, sfx, buzz, isOpen, still, disc, saved, onEnd, settings, sources, speed = 1 }) {
  let run = 0, no = 0, G = null, FL = null, going = false, H = 520, fall = 0, seen = { out: false, back: false };
  const box = () => $("f-view"), ground = () => H - 96;
  const rise = (p) => 58 + (ground() - 58 - 128) * Math.max(0, Math.min(1, (Math.log(p / R.START) + .2) / [2.5, 2.1, 2][no]));

  function draw() {
    show("ship"); $("s-ship").className = "scr";
    $("s-ship").innerHTML = `<div class="f-top"><div class="f-goal"><small>${NEW[LV[no].name]}</small>${NEW[LV[no].goal]}</div><button type="button" class="lk" id="f-set">${NEW["NK-set"]}</button></div>
      <div class="f-score"><small>${NEW["NF-got"]}</small><b id="f-x">0</b></div>
      <div class="f-view" id="f-view"><svg id="f-svg" preserveAspectRatio="none" role="img" aria-label="${NEW["NF-alt"]}"><g id="f-bg">${sky(no)}</g><defs><pattern id="f-pat" width="26" height="30" patternUnits="userSpaceOnUse"><g transform="translate(13 12) scale(.72)">${person("#5F7480", true)}</g></pattern></defs>
        <g id="f-land"><g opacity="${no ? .5 : .75}" transform="${no === 2 ? "translate(360 -132) scale(-1 1)" : "translate(0 -132)"}">${no === 2 ? LAND[2]().replace(/<text[^>]*>.*?<\/text>/, "") : LAND[no]()}</g>${no === 2 ? `<text x="306" y="-74" text-anchor="middle" class="k-sta">${NEW["NK-sta"]}</text><g id="f-door"></g>` : ""}<path d="M0 0h360v110H0z" fill="#8B8574"/><path d="M0 0h360v6H0z" fill="#6C6758"/><path d="M0 50h360M0 84h360" stroke="#7B7565" stroke-width="2"/></g>
        <path id="f-tower" fill="url(#f-pat)"/><path id="f-tower2" fill="none" stroke="#12171A" stroke-width="2"/><g id="f-ship"><g id="f-tilt">${SHIP.replace("{name}", NEW[LV[no].ship])}</g></g><g id="f-red"></g><g id="f-run"></g><g id="f-you"><g transform="scale(1.100)">${person("#C2502E")}</g><text y="-22" text-anchor="middle" class="k-you">${NEW["NK-you"]}</text></g></svg>
        <div class="f-bar" id="f-bar" aria-hidden="true"><i id="f-fill"></i>${[32, 64, 96].map((x) => `<b style="bottom:${x}%">★</b>`).join("")}</div><p id="f-tip" class="f-tip" hidden></p><div id="f-msg" class="f-msg" hidden></div></div>
      <button type="button" class="btn" id="f-hold"></button>${disc}`;
    $("f-set").onclick = settings; size(); hold();
    // 整個畫面和按鈕都能按；放開、滑出畫面、切走都算下船
    for (const e of [$("f-view"), $("f-hold")]) { e.onpointerdown = (ev) => { if (ev.button || ev.target.closest("#f-msg")) return; ev.preventDefault(); press(true); }; e.oncontextmenu = (ev) => ev.preventDefault(); }
    $("f-hold").onkeydown = (ev) => { if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); if (!ev.repeat) press(true); } }; $("f-hold").onkeyup = $("f-hold").onblur = () => press(false);
  }
  addEventListener("pointerup", () => press(false)); addEventListener("pointercancel", () => press(false)); addEventListener("blur", () => press(false));
  document.addEventListener("visibilitychange", () => { if (document.hidden) press(false); }); addEventListener("resize", () => { if ($("f-svg")) { size(); paint(); } });
  function size() { const b = box().getBoundingClientRect(); H = b.width ? Math.max(300, 360 * b.height / b.width) : 520; $("f-svg").setAttribute("viewBox", `0 0 360 ${H}`); $("f-bg").setAttribute("transform", `translate(0 ${(H * .3).toFixed(1)}) scale(1 ${(H / 500).toFixed(3)})`); $("f-land").setAttribute("transform", `translate(0 ${ground()})`); }
  function press(on) {
    if (!G || G.over || !$("f-hold") || G.on === on || (on && (!$("f-msg").hidden || isOpen()))) return;
    G.on = on; if (on) going = true; sfx(on ? "tap" : "out"); buzz(on ? 15 : 30); hold();
  }
  function hold() { const e = $("f-hold"), on = !!G?.on && !G.over; e.classList.toggle("done", !!G?.over); e.innerHTML = `${NEW[on ? "NF-off" : "NF-on"]}<small>${NEW[on ? "NF-sell" : "NF-buy"]}</small>`; e.classList.toggle("on", on); $("s-ship").classList.toggle("aboard", !!G?.on); $("s-ship").classList.toggle("idle", !going); }

  function paint(f = 0) {
    const t = (G.k + f) * R.DT, a = FL.p[G.k], b = FL.p[Math.min(FL.p.length - 1, G.k + 1)], p = a + (b - a) * f, g = ground(), up = rise(p) * (1 - fall) - fall * 14, y = g - up;
    const q = going ? R.quiet(FL, t) : 0, shake = still() || G.over ? 0 : Math.min(1, Math.max(0, q - .4) / (R.LEVELS[no].end[0] - .8)) * Math.sin(t * 26) * 5, tilt = fall * 15 + Math.min(6, q * 1.6);
    $("f-ship").setAttribute("transform", `translate(${170 + shake} ${y.toFixed(1)})`); $("f-tilt").setAttribute("transform", `rotate(${tilt.toFixed(1)})`);
    const w1 = 62, w2 = 62 + up * .16, T = up > 2 ? `M${170 - w1} ${y}h${w1 * 2}L${170 + w2} ${g + 6}H${170 - w2}z` : ""; $("f-tower").setAttribute("d", T); $("f-tower2").setAttribute("d", T); $("f-pat").setAttribute("patternTransform", `translate(1 ${y.toFixed(1)})`);
    const n = going && !G.over ? R.loans(FL, t) : 0, rd = $("f-red"); rd.setAttribute("transform", `translate(170 ${g + 4})`);
    if (+(rd.dataset.n || 0) !== n) { if (!n) { rd.classList.add("go"); if (G.on) sfx("haz"); } else { rd.classList.remove("go"); rd.innerHTML = Array.from({ length: Math.min(8, n) }, (_, i) => red(i)).join(""); } rd.dataset.n = n; }
    const door = $("f-door"), dn = Math.ceil(R.left(FL, going ? t : -9) * 10); if (door && door.dataset.n !== String(dn)) { door.dataset.n = dn; door.innerHTML = Array.from({ length: dn }, (_, i) => `<g transform="translate(${272 + (i % 5) * 17} ${-22 - Math.floor(i / 5) * 18}) scale(.72)">${person("#2E3B46")}</g>`).reverse().join(""); }
    // 跑者：從右邊的路口跑到船下
    const L = going ? FL.men.map((m, i) => [m.x, i, m]).filter(([x, , m]) => x > t && x - m.run <= t) : [], el = $("f-run"), keep = new Set(L.map(([, i]) => "f-r" + i));
    for (const e of [...el.children]) if (!keep.has(e.id)) e.remove();
    for (const [x, i, m] of L) { let e = $("f-r" + i); if (!e) { el.insertAdjacentHTML("beforeend", `<g id="f-r${i}" class="f-man">${runner(m.loan)}</g>`); e = $("f-r" + i); } const k = 1 - (x - t) / m.run; e.setAttribute("transform", `translate(${(400 - 175 * k).toFixed(1)} ${(g + 38 + (i % 3) * 9 - Math.abs(Math.sin((t + i) * 9)) * 5).toFixed(1)})`); }
    const on = G.on || (G.over && G.fell); $("f-you").setAttribute("transform", on ? `translate(${118 + shake} ${(y - 24).toFixed(1)}) rotate(${tilt.toFixed(1)})` : `translate(44 ${g + 40})`);
    $("f-x").textContent = Math.round(G.score); $("f-fill").style.height = gauge() + "%"; const st = R.stars(G); document.querySelectorAll("#f-bar b").forEach((e, i) => e.classList.toggle("y", i < st));
    $("s-ship").classList.toggle("sag", going && !G.over && q > .3);
    // 還沒拿過星星的人：在當下說發生了什麼事，不叫他按或放
    const tip = $("f-tip"), first = !saved().st[no], let_go = no === 1 && FL.free.some((x, w) => t >= x && t < x + 1.3 && FL.men.filter((m) => m.w === w && m.loan).length > 2),  // 還沒拿過星星
      near = L.some(([x]) => x - t < 1.1), none = going && !G.over && !L.length && G.k * R.DT > 2; let s = "";
    if (first && let_go && going && !G.over) s = "NF-t3"; else if (first && none && G.on) { s = "NF-t1"; seen.out = true; } else if (first && seen.out && !seen.back && !G.on && near && !G.over) s = "NF-t2"; if (seen.out && G.on && L.length) seen.back = true;
    if (tip.dataset.s !== s) { tip.dataset.s = s; tip.hidden = !s; tip.textContent = s ? NEW[s] : ""; }
  }
  /** 量表：三顆星畫在等距的位置，中間按比例填。 */
  const gauge = () => { const a = [0, ...FL.star, 1.05], y = [0, 32, 64, 96, 100], x = Math.min(1.05, G.score / FL.best), i = Math.max(1, a.findIndex((v) => x <= v)); return y[i - 1] + (y[i] - y[i - 1]) * (x - a[i - 1]) / (a[i] - a[i - 1]); };
  function loop(my) {
    return new Promise((res) => { let last = 0, acc = 0, n = 0;
      const step = (now) => { if (my !== run) return res(); const d = Math.min(.1, (now - last) / 1000) * speed; last = now;
        if (going && !isOpen() && !document.hidden) { acc += d; while (acc >= R.DT && !G.over) { acc -= R.DT; R.tick(G); } }
        const c = going ? FL.men.filter((m) => m.x <= G.k * R.DT).length : 0; if (c > n) { n = c; if (G.on) sfx("flip"); }
        paint(G.over ? 0 : Math.min(1, acc / R.DT)); if (G.over) return res(); requestAnimationFrame(step); };
      requestAnimationFrame((now) => { last = now; step(now); }); });
  }
  async function drop(my) {
    hold(); $("s-ship").classList.add("crash"); if (G.fell) $("s-ship").classList.add("fell"); sfx("crash"); if (G.fell) buzz([40, 60, 40]); const t0 = performance.now(), ms = (still() ? 1 : 900) / speed;
    await new Promise((r) => { const f = (now) => { if (my !== run) return r(); fall = Math.min(1, (now - t0) / ms) ** 2; paint(); fall < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
    await new Promise((r) => setTimeout(r, 500 / speed));
  }
  const star = (n) => `<span class="k-star" role="img" aria-label="${F("NK-stars", { n })}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "y" : ""}">★</i>`).join("")}</span>`;
  function result() {
    const st = R.stars(G), x = Math.round(G.score), m = $("f-msg"), L = LV[no], on = st && no < 2;
    m.innerHTML = `<h1>${G.fell ? F("NF-fell", { x: Math.round(G.lost) }) : F("NF-won", { x })}</h1><p class="f-st">${star(st)}</p><p class="k-tip">${G.fell ? NEW["NF-why"] : st === 3 ? NEW["NF-top"] : x ? F("NF-more", { x: R.need(FL, st + 1) - x, n: st + 1 }) : NEW["NF-zero"]}</p>
      <p class="f-learn">${NEW[L.learn]}</p><p>${NEW[L.fact]}</p>${on ? `<button type="button" class="btn pri" id="f-next">${F("NK-next", { n: NEW[LV[no + 1].name] })}</button>` : ""}
      ${on ? "" : `<button type="button" class="btn pri" id="f-again">${NEW["NF-again"]}</button>`}<div class="f-lk">${on ? `<button type="button" class="lk" id="f-again">${NEW["NF-again"]}</button>` : ""}<button type="button" class="lk" id="f-src">${NEW["NK-real"]}</button>${saved().st[0] || st ? `<button type="button" class="lk" id="f-pick">${NEW["NK-title"]}</button>` : ""}</div>`; m.hidden = false; (on ? $("f-next") : $("f-again")).focus({ preventScroll: true });
    if (st) sfx("stamp"); onEnd({ no, st });
    return new Promise((r) => { const end = (v) => () => { sfx("tap"); r(v); }; $("f-again").onclick = end("again"); if (on) $("f-next").onclick = end("next"); if ($("f-pick")) $("f-pick").onclick = end("pick"); $("f-src").onclick = () => sources(NEW[L.idx], STOPS[L.stop]); });
  }
  /** 選一年：拿過星星以後才會出現。 */
  function pick() {
    const st = saved().st, m = $("f-msg"); $("f-hold").classList.add("done");
    m.innerHTML = `<h1>${NEW["NK-title"]}</h1>` + LV.map((L, i) => { const ok = !i || st[i - 1]; return `<button type="button" class="btn ${ok ? "pri" : "off"}" ${ok ? "" : "disabled"} data-i="${i}">${NEW[L.name]}${ok ? star(st[i]) : `<small>${NEW["NK-lock"]}</small>`}</button>`; }).join(""); m.hidden = false;
    return new Promise((r) => m.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { sfx("tap"); r(+b.dataset.i); })));
  }
  const set = (seed) => { FL = R.flight(seed, no); G = R.newGame(FL); going = false; fall = 0; seen = { out: false, back: false }; draw(); paint(); };
  async function play(seed) {
    const my = ++run; let ask = saved().st[0]; no = 0;
    for (let k = 0; ; k++) {
      if (ask) { set(`${seed}/pick`); no = await pick(); if (my !== run) return; ask = false; }
      set(`${seed}/${k}`); await loop(my); if (my !== run) return; await drop(my); if (my !== run) return;
      const v = await result(); if (my !== run) return; if (v === "next") no++; ask = v === "pick";
    }
  }
  return { play };
}

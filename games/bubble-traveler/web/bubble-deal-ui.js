/** 精簡牌桌的畫面：中間一張大牌、五盞燈、你還沒收下的點數、兩個按鈕。規則在 bubble-deal.js。
 *  學習長在牌裡：五種警訊的圖示固定，兩個年代各有自己的樣子。 */
import * as R from "./bubble-deal.js";
import { TEXT as NEW } from "./bubble-text.js";
import { hazIcon, face, scene } from "./bubble-art.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const KIND = ["ND-k0", "ND-k1", "ND-k2", "ND-k3", "ND-k4"], WARN = [["ND-a0", "ND-a1", "ND-a2", "ND-a3", "ND-a4"], ["ND-f0", "ND-f1", "ND-f2", "ND-f3", "ND-f4"], ["ND-b0", "ND-b1", "ND-b2", "ND-b3", "ND-b4"]];
const NEWS = [["ND-c0", "ND-c1", "ND-c2", "ND-c3", "ND-c4", "ND-c5"], ["ND-g0", "ND-g1", "ND-g2", "ND-g3", "ND-g4", "ND-g5"], ["ND-d0", "ND-d1", "ND-d2", "ND-d3", "ND-d4", "ND-d5"]];
const ERA = ["ND-e0", "ND-e1", "ND-e2"], YEAR = ["ND-y0", "ND-y1", "ND-y2"], ARRIVE = ["ND-i0", "ND-i1", "ND-i2"], RIDE = ["home", "taipei", "p0"], WHO = [null, ["an", "ND-n1", "ND-m1"], ["k", "ND-n2", "ND-m2"], ["fan", "ND-n3", "ND-m3"]];

/** 好消息的圖：東西每漲一次就大一點。0 鬱金香、1 紙本股票、2 手機上的走勢。 */
const BG = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M-400-400h1160v980H-400z" fill="url(#${id})"/>`;
const THING = [(k) => `${BG("dg0", "#3D4A53", "#D6BE8E")}<path d="M-400 158h1160v422H-400z" fill="#2A2018"/><g transform="translate(180 160) scale(${k})"><path d="M-3-70h6V0h-6z" fill="#3F5B3C"/><path d="M0 0c-34-8-42-34-40-58 18 12 34 30 40 58zM0 0c30-8 38-28 38-48-18 10-32 24-38 48z" fill="#4E7048"/><path d="M-26-112c-6 28 4 46 26 46s32-18 26-46l-13 14-13-20-13 20z" fill="#C2502E" stroke="#12171A" stroke-width="2.5" stroke-linejoin="round"/><path d="M-14-94c0 12 3 20 8 24M0-108v36M14-94c0 12-3 20-8 24" fill="none" stroke="#F4EFE3" stroke-width="4" stroke-linecap="round"/></g>`,
  (k) => `${BG("dg2", "#4A4F45", "#B9B39C")}<path d="M-400 158h1160v422H-400z" fill="#2B2620"/><g transform="translate(180 158) scale(${k})">${[-14, 8, -4].map((r, i) => `<g transform="rotate(${r} 0 -10)"><path d="M-56-${88 + i * 4}h112v66H-56z" fill="${["#CFC7AE", "#DED7C0", "#F4EFE3"][i]}" stroke="#12171A" stroke-width="2.5"/></g>`).join("")}<g transform="rotate(-4 0 -10)"><path d="M-49-89h98v52h-98z" fill="none" stroke="#7A5A2E" stroke-width="2"/><text y="-55" text-anchor="middle" font-size="26" font-weight="700" fill="#7A2E1E">股票</text><path d="M-34-44h68" stroke="#7A5A2E" stroke-width="2"/></g></g>`,
  (k) => `${BG("dg1", "#1B2630", "#4C5A63")}<g transform="translate(180 168) scale(${k})"><rect x="-34" y="-118" width="68" height="118" rx="9" fill="#0B0E10" stroke="#8B98A1" stroke-width="3"/><path d="M-27-108h54v96h-54z" fill="#F4EFE3"/><path d="M-21-26l11-8 9 5 10-24 7 6 8-38" fill="none" stroke="#C2502E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`];
const thing = (w, i) => `<svg class="art" viewBox="95 0 170 180" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${THING[w](Math.min(1.35, .7 + i * .13))}</svg>`;

export function createDeal({ $, show, sfx, buzz, isOpen, still, disc, saved, onEnd, settings, sources, light, hush, onTaught, speed = 1 }) {
  let run = 0, G = null, pick = null, fast = false, seen = [[], [], []];
  const wait = async (ms, my) => { for (let t = 0; t < ms / (fast ? 6 : speed) && my === run; t += 30) { await new Promise((r) => setTimeout(r, 30)); while (my === run && (isOpen() || document.hidden)) await new Promise((r) => setTimeout(r, 100)); } };
  const say = (t) => { $("live").textContent = t.replace(/<[^>]+>/g, " "); };
  const click = (id) => new Promise((r) => ($(id).onclick = () => { sfx("tap"); r(); }));

  function draw() {
    const w = G.wave; show("deal");
    $("s-deal").innerHTML = `<div class="f-top"><div class="f-goal">${NEW["ND-goal"]}</div><button type="button" class="lk" id="d-set">${NEW["CM14"]}</button></div>
      <div class="d-who">${[1, 2, 3].map((p) => `<div class="d-p" id="d-p${p}">${face(WHO[p][0], 40)}<span><b>${NEW[WHO[p][1]]}</b><small>${NEW[WHO[p][2]]}</small></span><i>${F("ND-has", { x: G.bank[p] })}</i><em hidden></em></div>`).join("")}</div>
      <div class="d-mid"><div class="d-era"><b>${NEW[ERA[w]]}</b><span>${G.W.plan ? NEW["ND-tt"] : F("ND-wave", { n: w + 1, all: G.waves })}</span></div><div class="d-card" id="d-card"></div>
      <div class="d-lamps">${KIND.map((k, h) => `<div id="d-l${h}">${hazIcon(h, 34)}<small>${NEW[k]}</small></div>`).join("")}</div><div class="f-msg" id="d-msg" hidden></div></div>
      <div class="d-held" id="d-held"><span>${NEW["ND-held"]}<b id="d-x">0</b></span><span class="safe">${NEW["ND-safe"]}<b id="d-b">${G.bank[0]}</b></span></div>
      <div class="d-two" id="d-two"><button type="button" class="btn" id="d-hold">${NEW["ND-hold"]}<small>${NEW["ND-hold2"]}</small></button><button type="button" class="btn" id="d-out">${NEW["ND-out"]}<small id="d-o2"></small></button></div><button type="button" class="btn d-skip" id="d-skip" hidden>${NEW["ND-skip"]}</button>${disc}`;
    $("d-set").onclick = settings; $("d-hold").onclick = () => pick?.(false); $("d-out").onclick = () => pick?.(true); $("d-skip").onclick = () => { fast = true; }; lock(true);
  }
  const lock = (on) => { $("d-hold").disabled = $("d-out").disabled = on; };
  /** 練習：一張牌只講一句，壓暗其他地方，要按的那個鍵加亮框。[句子, 亮著的地方, 要按的鍵, 說明放哪裡] */
  const COACH = [["ND-t0", ["d-card", "d-held"], "d-hold", "top"], ["ND-t1", ["d-card", "d-l1"], "d-hold", "top"], ["ND-t2", ["d-card", "d-held", "d-p1"], "d-out", "low"]];
  function coach(i) {
    const [id, holes, btn, at] = COACH[i], el = document.createElement("div"); el.className = "d-coach"; el.id = "d-coach"; el.innerHTML = `<p>${NEW[id]}</p><button type="button" class="lk">${NEW["ND-tskip"]}</button>`; $("s-deal").append(el);
    $("d-card").classList.remove("in");  // 翻牌動畫停掉再量位置，亮的範圍才對
    const y = (id) => $(id).getBoundingClientRect().top; el.style.top = `${(at === "top" ? y("d-p1") - 4 : y("d-held") - el.offsetHeight - 6) - y("bb")}px`; el.lastChild.onclick = () => pick?.(null);
    $(btn === "d-hold" ? "d-out" : "d-hold").disabled = true; light([$(btn)], holes.map($)); $(btn).focus({ preventScroll: true }); say(NEW[id]);
  }
  /** 翻開的牌。警訊牌上寫「第幾次」，翻到前面年代看過的警訊，就把當時的樣子一起擺出來。 */
  function card(e) {
    const w = G.wave, el = $("d-card"), h = e.h, i = G.W.hist.filter((q) => q.v).length - 1; el.className = `d-card ${e.v ? "good" : e.crash ? "boom" : "warn"}`; void el.offsetWidth; if (!still()) el.classList.add("in");
    const was = h === undefined ? -1 : [1, 0].find((k) => k < w && seen[k].includes(h)) ?? -1, old = was < 0 ? "" : `<p class="d-old">${F("ND-old", { y: NEW[YEAR[was]], t: NEW[WARN[was][h]] })}</p>`;
    el.innerHTML = e.v ? `<div class="d-art">${thing(w, i)}</div><strong>+${e.v}<small>${NEW["ND-pt"]}</small></strong><p>${NEW[NEWS[w][(i + shift) % 6]]}</p><p class="d-sub">${e.n > 1 ? F("ND-share", { n: e.n, x: e.share }) : F("ND-solo", { x: e.share })}</p>`
      : `<div class="d-ico">${hazIcon(h, 76)}</div><h2>${NEW[KIND[h]]}</h2><p>${NEW[WARN[w][h]]}</p>${old}<p class="d-sub">${NEW[e.crash ? "ND-two" : "ND-one"]}</p>`;
    say(el.innerText);
  }
  let shift = 0;
  const held = () => { $("d-x").textContent = G.W.in.includes(0) ? G.W.held : 0; $("d-b").textContent = G.bank[0]; $("d-o2").textContent = F("ND-out2", { x: G.W.held }); };
  async function wave(my, teach = false) {
    const W = teach ? G.W : R.open(G); fast = false; shift = teach ? 1 : Math.floor(W.r() * 6); draw(); held();
    while (!W.over && my === run) {
      const e = R.flip(G); card(e); if (e.h !== undefined) { $(`d-l${e.h}`).className = e.crash ? "on boom" : "on"; if (!teach && !seen[G.wave].includes(e.h)) seen[G.wave].push(e.h); }
      sfx(e.crash ? "crash" : e.v ? "gain" : "haz"); if (e.crash) { $("s-deal").classList.add("crash"); if (W.out[0].crash) buzz([40, 60, 40]); for (const p of [1, 2, 3]) if (W.out[p].crash) { const t = $(`d-p${p}`).querySelector("em"); t.hidden = false; t.className = "zero"; t.textContent = NEW["ND-zero"]; } await wait(1500, my); break; } held();
      let me = false; if (W.in.includes(0)) { await wait(350, my); if (my !== run) return; lock(false); if (teach) coach(W.i - 1); me = await new Promise((r) => (pick = r)); pick = null; if (my !== run) return; if (teach) { hush(); $("d-coach").remove(); if (me === null) return false; } lock(true); $(me ? "d-out" : "d-hold").classList.add("sel"); sfx("tap"); } else await wait(1100, my);
      const was = [...W.in], go = R.choose(G, me); if (my !== run) return;
      // 同時亮出選擇
      for (const p of [1, 2, 3]) if (was.includes(p)) { const b = $(`d-p${p}`), t = b.querySelector("em"), out = go.includes(p); t.hidden = false; t.textContent = NEW[out ? "ND-out" : "ND-hold"]; t.className = out ? "out" : ""; if (out) { b.classList.add("gone"); b.querySelector("i").textContent = F("ND-has", { x: G.bank[p] }); } }
      if (go.length) { sfx("out"); if (me) buzz(25); say(go.filter(Boolean).map((p) => `${NEW[WHO[p][1]]} ${NEW["ND-out"]}`).join("，")); } held(); if (me) { $("d-two").hidden = true; $("d-skip").hidden = false; }
      await wait(go.length ? 1100 : 700, my); if (my !== run) return; for (const b of document.querySelectorAll("#s-deal .sel")) b.classList.remove("sel"); for (const p of W.in) if (p) $(`d-p${p}`).querySelector("em").hidden = true;
    }
  }
  /** 只講一句，講的是玩家剛剛那個決定。 */
  function lesson() {
    const W = G.W, o = W.out[0]; if (o.crash) return [F("ND-r0", { x: W.lost }), F("ND-s0", { w: NEW[KIND[W.crash]] })];
    const top = R.best(G), near = W.crash !== null && W.i - o.at <= 2; return [F("ND-r1", { x: o.x }), near ? F("ND-s1", { n: W.i - o.at }) : top >= o.x + 6 ? F("ND-s2", { m: top }) : W.crash !== null ? NEW["ND-s3"] : NEW["ND-s4"]];
  }
  const ride = async (my) => { const w = G.wave + 1; show("deal"); $("s-deal").innerHTML = `<div class="d-ride">${scene(RIDE[w])}<h1>${NEW[ERA[w]]}</h1><p>${NEW[ARRIVE[w]]}</p>${w ? "" : `<p class="d-key">${NEW["ND-goal"]}</p>`}<button type="button" class="btn pri" id="d-go">${NEW["ND-go"]}</button></div>${disc}`; $("d-go").focus({ preventScroll: true }); await click("d-go"); return my === run; };
  async function taught() { const [h, t] = lesson(), m = $("d-msg"); m.innerHTML = `${thing(0, 5)}<h1>${h}</h1><p class="f-learn">${t}</p><p>${NEW["ND-t3"]}</p><button type="button" class="btn pri" id="d-next">${NEW["ND-tgo"]}</button>`; m.hidden = false; $("d-two").hidden = false; $("d-skip").hidden = true; lock(true); $("d-next").focus({ preventScroll: true }); await click("d-next"); }
  async function after() {
    const [h, t] = lesson(), m = $("d-msg"); m.classList.toggle("boom", !!G.W.out[0].crash); m.innerHTML = `${G.W.out[0].crash ? hazIcon(G.W.crash, 84) : thing(G.wave, 5)}<h1>${h}</h1><p class="f-learn">${t}</p><button type="button" class="btn pri" id="d-next">${NEW[G.wave < G.waves - 1 ? "ND-next" : "ND-see"]}</button>`; m.hidden = false; $("d-two").hidden = false; $("d-skip").hidden = true; lock(true); say(`${h} ${t}`); $("d-next").focus({ preventScroll: true }); await click("d-next");
  }
  async function end() {
    const n = R.rank(G), times = (h) => seen.filter((s) => s.includes(h)).length, three = [0, 1, 2, 3, 4].sort((a, b) => times(b) - times(a) || a - b).slice(0, 3), win = n === 1; if (win) sfx("stamp"); onEnd({ win, x: G.bank[0] }); const d = saved();
    const rows = [0, 1, 2, 3].sort((a, b) => G.bank[b] - G.bank[a] || a - b);
    $("s-deal").className = "scr"; $("s-deal").innerHTML = `<div class="d-end"><h1>${win ? NEW["ND-win"] : F("ND-lose", { n })}</h1><div class="d-rank">${rows.map((p) => `<div class="${p ? "" : "me"}">${face(p ? WHO[p][0] : "me", 34)}<small>${NEW[p ? WHO[p][1] : "ND-me"]}</small><b>${G.bank[p]}</b></div>`).join("")}</div>
      <h2>${NEW["ND-same"]}</h2><div class="d-pair"><p class="hd"><span></span>${YEAR.map((y) => `<b>${NEW[y]}</b>`).join("")}</p>${three.map((h) => `<p><span>${hazIcon(h, 34)}<small>${NEW[KIND[h]]}</small></span>${WARN.map((w) => `<i>${NEW[w[h]]}</i>`).join("")}</p>`).join("")}</div><p class="d-real">${NEW["ND-real"]}</p>
      <button type="button" class="btn pri" id="d-again">${NEW["ND-again"]}<small>${F("ND-rec", { n: d.n, w: d.win })}</small></button><div class="d-lk"><button type="button" class="lk" id="d-tut">${NEW["ND-tut"]}</button><button type="button" class="lk" id="d-src">${NEW["ND-src"]}</button></div></div>${disc}`;
    $("d-src").onclick = sources; $("d-again").focus({ preventScroll: true }); return Promise.race([click("d-again").then(() => false), click("d-tut").then(() => true)]);
  }
  async function play(seed) {
    const my = ++run; let teach = !saved()?.tut; for (let k = 0; my === run; k++) { seen = [[], [], []]; let rode = k > 0;
      if (teach) { G = { wave: -1 }; if (!k && !(await ride(my))) return; rode = true; G = R.practice(); $("s-deal").className = "scr"; const done = await wave(my, true); if (my !== run) return; if (done !== false) await taught(); if (my !== run) return; teach = false; onTaught(); }
      G = R.newGame(`${seed}/${k}`); while (G.wave < G.waves - 1) { if ((G.wave >= 0 || !rode) && !(await ride(my))) return; $("s-deal").className = "scr"; await wave(my); if (my !== run) return; await after(); if (my !== run) return; } teach = await end(); }
  }
  return { play };
}

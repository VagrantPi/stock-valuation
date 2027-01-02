/** 精簡牌桌的畫面：中間一張大牌、五盞燈、你還沒收下的點數、兩個按鈕。規則在 bubble-deal.js。
 *  學習長在牌裡：五種警訊的圖示固定，兩個年代各有自己的樣子。 */
import * as R from "./bubble-deal.js?v=202701021437";
import { TEXT as NEW } from "./bubble-text.js?v=202701021437";
import { style } from "./bubble-share.js?v=202701021437";
import { hazIcon, buyerIcon, face, scene, tint } from "./bubble-art.js?v=202701021437";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const KIND = ["ND-k0", "ND-k1", "ND-k2", "ND-k3", "ND-k4"];
/** 六個年代，照關卡順序：1637、1720、1929、1990、2000、現在。自由牌局用第 0、3、5 個。 */
const ERAS = [
  { e: "ND-e0", y: "ND-y0", i: "ND-i0", warn: ["ND-a0", "ND-a1", "ND-a2", "ND-a3", "ND-a4"], news: ["ND-c0", "ND-c1", "ND-c2", "ND-c3", "ND-c4", "ND-c5"], ride: "home", th: 0, z: "ND-z0", s: ["ND-tl0a", "ND-tl0b"], bye: ["ND-tl0z"], lt: "ND-lt0" },
  { e: "ND-e3", y: "ND-y3", i: "ND-i3", warn: ["ND-h0", "ND-h1", "ND-h2", "ND-h3", "ND-h4"], news: ["ND-o0", "ND-o1", "ND-o2", "ND-o3", "ND-o4", "ND-o5"], ride: "london", th: 3, z: "ND-z1", s: ["ND-tl1a", "ND-tl1b"], bye: ["ND-tl1z"], lt: "ND-lt1" },
  { e: "ND-e4", y: "ND-y4", i: "ND-i4", warn: ["ND-j0", "ND-j1", "ND-j2", "ND-j3", "ND-j4"], news: ["ND-p0", "ND-p1", "ND-p2", "ND-p3", "ND-p4", "ND-p5"], ride: "ny", th: 4, z: "ND-z2", s: ["ND-tl2a", "ND-tl2b"], bye: ["ND-tl2z"], lt: "ND-lt2" },
  { e: "ND-e1", y: "ND-y1", i: "ND-i1", warn: ["ND-f0", "ND-f1", "ND-f2", "ND-f3", "ND-f4"], news: ["ND-g0", "ND-g1", "ND-g2", "ND-g3", "ND-g4", "ND-g5"], ride: "taipei", th: 1, z: "ND-z3", s: ["ND-tl3a", "ND-tl3b"], bye: ["ND-tl3z"], lt: "ND-lt3" },
  { e: "ND-e5", y: "ND-y5", i: "ND-i5", warn: ["ND-l0", "ND-l1", "ND-l2", "ND-l3", "ND-l4"], news: ["ND-q0", "ND-q1", "ND-q2", "ND-q3", "ND-q4", "ND-q5"], ride: "web", th: 5, z: "ND-z4", s: ["ND-tl4a", "ND-tl4b"], bye: ["ND-tl4z"], lt: "ND-lt4" },
  { e: "ND-e2", y: "ND-y2", i: "ND-i2", warn: ["ND-b0", "ND-b1", "ND-b2", "ND-b3", "ND-b4"], news: ["ND-d0", "ND-d1", "ND-d2", "ND-d3", "ND-d4", "ND-d5"], ride: "p0", th: 2, z: null, s: ["ND-tl5a", "ND-tl5b"], bye: ["ND-tl6a", "ND-tl6b", "ND-tl6c"], lt: "ND-lt5" }
], FREE = [0, 3, 5];
const WHO = { an: ["ND-n1", "ND-m1"], k: ["ND-n2", "ND-m2"], fan: ["ND-n3", "ND-m3"], le: ["ND-n4", "ND-m4"], mei: ["ND-n5", "ND-m5"], anti: ["ND-n6", "ND-m6"], heng: ["ND-n7", "ND-m7"] };
const STYLE = ["ND-v0", "ND-v1", "ND-v2", "ND-v3", "ND-v4", "ND-v5", "ND-v6"], WHY = ["ND-w0", "ND-w1", "ND-w2", "ND-w3", "ND-w4", "ND-w5", "ND-w6"];

/** 好消息的圖：東西每漲一次就大一點。0 鬱金香、1 紙本股票、2 手機上的走勢、3 南海股票、4 美股股票、5 舊電腦螢幕。 */
const PAPER = (id, a, b, label, ink) => (k) => `${BG(id, a, b)}<path d="M-400 158h1160v422H-400z" fill="#2B2620"/><g transform="translate(180 158) scale(${k})">${[-14, 8, -4].map((r, i) => `<g transform="rotate(${r} 0 -10)"><path d="M-56-${88 + i * 4}h112v66H-56z" fill="${["#CFC7AE", "#DED7C0", "#F4EFE3"][i]}" stroke="#12171A" stroke-width="2.5"/></g>`).join("")}<g transform="rotate(-4 0 -10)"><path d="M-49-89h98v52h-98z" fill="none" stroke="#7A5A2E" stroke-width="2"/><text y="-55" text-anchor="middle" font-size="26" font-weight="700" fill="${ink}">${label}</text><path d="M-34-44h68" stroke="#7A5A2E" stroke-width="2"/></g></g>`;
const BG = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M-400-400h1160v980H-400z" fill="url(#${id})"/>`;
const THING = [(k) => `${BG("dg0", "#3D4A53", "#D6BE8E")}<path d="M-400 158h1160v422H-400z" fill="#2A2018"/><g transform="translate(180 160) scale(${k})"><path d="M-3-70h6V0h-6z" fill="#3F5B3C"/><path d="M0 0c-34-8-42-34-40-58 18 12 34 30 40 58zM0 0c30-8 38-28 38-48-18 10-32 24-38 48z" fill="#4E7048"/><path d="M-26-112c-6 28 4 46 26 46s32-18 26-46l-13 14-13-20-13 20z" fill="#C2502E" stroke="#12171A" stroke-width="2.5" stroke-linejoin="round"/><path d="M-14-94c0 12 3 20 8 24M0-108v36M14-94c0 12-3 20-8 24" fill="none" stroke="#F4EFE3" stroke-width="4" stroke-linecap="round"/></g>`,
  (k) => `${BG("dg2", "#4A4F45", "#B9B39C")}<path d="M-400 158h1160v422H-400z" fill="#2B2620"/><g transform="translate(180 158) scale(${k})">${[-14, 8, -4].map((r, i) => `<g transform="rotate(${r} 0 -10)"><path d="M-56-${88 + i * 4}h112v66H-56z" fill="${["#CFC7AE", "#DED7C0", "#F4EFE3"][i]}" stroke="#12171A" stroke-width="2.5"/></g>`).join("")}<g transform="rotate(-4 0 -10)"><path d="M-49-89h98v52h-98z" fill="none" stroke="#7A5A2E" stroke-width="2"/><text y="-55" text-anchor="middle" font-size="26" font-weight="700" fill="#7A2E1E">股票</text><path d="M-34-44h68" stroke="#7A5A2E" stroke-width="2"/></g></g>`,
  (k) => `${BG("dg1", "#1B2630", "#4C5A63")}<g transform="translate(180 168) scale(${k})"><rect x="-34" y="-118" width="68" height="118" rx="9" fill="#0B0E10" stroke="#8B98A1" stroke-width="3"/><path d="M-27-108h54v96h-54z" fill="#F4EFE3"/><path d="M-21-26l11-8 9 5 10-24 7 6 8-38" fill="none" stroke="#C2502E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  PAPER("dg3", "#4B4A52", "#C9BFA6", "南海", "#2E3A6B"), PAPER("dg4", "#3F4A4F", "#BFB59C", "股份", "#1F4A3C"),
  (k) => `${BG("dg5", "#161C21", "#3E4A52")}<g transform="translate(180 166) scale(${k})"><path d="M-52-112h104v80H-52z" fill="#CFC7AE" stroke="#12171A" stroke-width="3"/><path d="M-43-103h86v60h-86z" fill="#0F2A2E"/><path d="M-36-54l14-8 12 4 14-22 10 6 14-26" fill="none" stroke="#5CF0FF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-16-32h32l6 20h-44zM-46-12h92v12h-92z" fill="#B9B39C" stroke="#12171A" stroke-width="3"/></g>`];
const thing = (w, i) => `<svg class="art" viewBox="95 0 170 180" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${THING[w](Math.min(1.35, .7 + i * .13))}</svg>`;

export function createDeal({ $, show, sfx, buzz, isOpen, still, disc, saved, onEnd, settings, sources, light, hush, onTaught, next, share, album, speed = 1 }) {
  /** 這一波的年代。練習波一律是 1637。 */
  const E = (w = G.wave) => ERAS[G.eras ? G.eras[Math.max(0, w)] : 0], level = () => G.lv != null;
  let run = 0, G = null, vs = null, reply = null, last = null, pick = null, fast = false, seen = [[], [], []];
  const wait = async (ms, my) => { for (let t = 0; t < ms / (fast ? 6 : speed) && my === run; t += 30) { await new Promise((r) => setTimeout(r, 30)); while (my === run && (isOpen() || document.hidden)) await new Promise((r) => setTimeout(r, 100)); } };
  /** 座位上的名字：接戰帖時，3 號位是朋友。暱稱在 bubble-share.js 已用白名單洗過。 */
  const pal = (c) => c?.name || NEW["ND-pal"], who = (p) => (!p ? "me" : p === 3 && G.ghost ? "pal" : G.cast[p - 1]), nm = (p) => (p ? (p === 3 && G.ghost ? pal(vs) : NEW[WHO[who(p)][0]]) : NEW["ND-me"]);
  const say = (t) => { $("live").textContent = t.replace(/<[^>]+>/g, " "); };
  const click = (id) => new Promise((r) => ($(id).onclick = () => { sfx("tap"); r(); }));

  function draw() {
    const w = G.wave; show("deal");
    $("s-deal").innerHTML = `<div class="f-top"><div class="f-goal">${NEW["ND-goal"]}</div><button type="button" class="lk" id="d-set">${NEW["CM14"]}</button></div>
      <div class="d-who">${[1, 2, 3].map((p) => `<div class="d-p${p === 3 && G.ghost ? " pal" : ""}" id="d-p${p}" style="--who:${tint(who(p))}">${face(who(p), 40)}<span><b>${nm(p)}</b><small>${NEW[p === 3 && G.ghost ? "ND-pal2" : WHO[who(p)][1]]}</small></span><i>${F("ND-has", { x: G.bank[p] })}</i><em hidden></em></div>`).join("")}</div>
      <div class="d-mid"><div class="d-era"><b>${NEW[E().e]}</b><span>${G.W.plan ? NEW["ND-tt"] : F("ND-wave", { n: w + 1, all: G.waves })}</span></div><div class="d-card" id="d-card"></div>
      <div class="d-lamps">${KIND.map((k, h) => `<div id="d-l${h}">${hazIcon(h, 34)}<small>${NEW[k]}</small></div>`).join("")}</div><div class="f-msg" id="d-msg" hidden></div></div>
      <div class="d-held" id="d-held"><span>${NEW["ND-held"]}<b id="d-x">0</b></span><em class="d-pot" id="d-pot" hidden></em><span class="safe">${NEW["ND-safe"]}<b id="d-b">${G.bank[0]}</b></span></div>
      <div class="d-two" id="d-two"><button type="button" class="btn" id="d-hold">${NEW["ND-hold"]}<small>${NEW["ND-hold2"]}</small></button><button type="button" class="btn" id="d-out">${NEW["ND-out"]}<small id="d-o2"></small></button></div><button type="button" class="btn d-skip" id="d-skip" hidden>${NEW["ND-skip"]}</button>${disc}`;
    $("d-set").onclick = settings; $("d-hold").onclick = () => pick?.(false); $("d-out").onclick = () => pick?.(true); $("d-skip").onclick = () => { fast = true; }; lock(true);
  }
  const lock = (on) => { $("d-hold").disabled = $("d-out").disabled = on; };
  /** 練習：一張牌只講一句，壓暗其他地方，要按的那個鍵加亮框。[句子, 亮著的地方, 要按的鍵, 說明放哪裡] */
  const COACH = [["ND-t0", ["d-card", "d-held"], "d-hold", "top"], ["ND-t1", ["d-card", "d-l1"], "d-hold", "top"], ["ND-t2", ["d-card", "d-held", "d-p1"], "d-hold", "low"], ["ND-t4", ["d-card", "d-held"], "d-out", "low"]];
  function coach(i) {
    const [id, holes, btn, at] = COACH[i], el = document.createElement("div"); el.className = "d-coach"; el.id = "d-coach"; el.innerHTML = `<p>${NEW[id]}</p><button type="button" class="lk">${NEW["ND-tskip"]}</button>`; $("s-deal").append(el);
    $("d-card").classList.remove("in");  // 翻牌動畫停掉再量位置，亮的範圍才對
    const y = (id) => $(id).getBoundingClientRect().top; el.style.top = `${(at === "top" ? y("d-p1") - 4 : y("d-held") - el.offsetHeight - 6) - y("bb")}px`; el.lastChild.onclick = () => pick?.(null);
    $(btn === "d-hold" ? "d-out" : "d-hold").disabled = true; light([$(btn)], holes.map($)); $(btn).focus({ preventScroll: true }); say(NEW[id]);
  }
  /** 翻開的牌。警訊牌上寫「第幾次」，翻到前面年代看過的警訊，就把當時的樣子一起擺出來。 */
  function card(e) {
    const w = G.wave, el = $("d-card"), h = e.h, i = G.W.hist.filter((q) => q.v).length - 1; el.className = `d-card ${e.s ? "buyer" : e.v ? "good" : e.crash ? "boom" : "warn"}`; void el.offsetWidth; if (!still()) el.classList.add("in");
    const was = h === undefined || G.W.plan ? -1 : older(h), old = was < 0 ? "" : `<p class="d-old">${F("ND-old", { y: NEW[ERAS[was].y], t: NEW[ERAS[was].warn[h]] })}</p>`;
    el.innerHTML = e.s ? `<div class="d-ico">${buyerIcon(76)}</div><h2>${NEW["ND-sc"]}</h2><p>${F("ND-sc1", { x: e.pot })}</p><p class="d-sub">${NEW["ND-sc2"]}</p>` : e.v ? `<div class="d-art">${thing(E().th, i)}</div><strong>+${e.v}<small>${NEW["ND-pt"]}</small></strong><p>${NEW[E().news[(i + shift) % 6]]}</p><p class="d-sub">${e.n > 1 ? F("ND-share", { n: e.n, x: e.share }) : F("ND-solo", { x: e.share })}</p>`
      : `<div class="d-ico">${hazIcon(h, 76)}</div><h2>${NEW[KIND[h]]}</h2><p>${NEW[E().warn[h]]}</p>${old}<p class="d-sub">${NEW[e.crash ? "ND-two" : "ND-one"]}</p>`;
    say(el.innerText);
  }
  /** 這種警訊在哪個更早的年代看過：關卡看已經過關的年代（輪流拿出來），自由牌局看這一局前面幾波翻到的。沒有就 -1。 */
  function older(h) {
    if (!level()) { const k = [1, 0].find((k) => k < G.wave && seen[k].includes(h)); return k === undefined ? -1 : G.eras[k]; }
    const a = ERAS.map((_, j) => j).filter((j) => j < G.lv && saved().lv[j]); return a.length ? a[(h + G.W.i) % a.length] : -1;
  }
  let shift = 0, mine = 0;
  const held = () => { const c = $("d-pot"); c.className = "d-pot"; c.hidden = !G.W.pot; c.innerHTML = buyerIcon(18) + F("ND-pot", { x: G.W.pot }); $("d-x").textContent = G.W.in.includes(0) ? G.W.held : 0; $("d-b").textContent = G.bank[0]; $("d-o2").textContent = F("ND-out2", { x: G.W.held }); };
  /** 這次的選擇看得出他的個性嗎？看得出來就讓那行字跳一下。prev：上一張有人走；k：亮幾盞燈。 */
  const typical = (id, out, prev, k) => ({ fan: out && prev, le: !out && (prev || k >= 2), anti: out !== prev, pal: false })[id] ?? out;
  async function wave(my, teach = false) {
    const W = teach ? G.W : R.open(G); fast = false; mine = 0; shift = teach ? 1 : Math.floor(W.r() * 6); draw(); held();
    while (!W.over && my === run) {
      const e = R.flip(G); card(e); if (e.h !== undefined) { $(`d-l${e.h}`).className = e.crash ? "on boom" : "on"; if (!teach && !seen[G.wave].includes(e.h)) seen[G.wave].push(e.h); }
      sfx(e.crash ? "crash" : e.v || e.s ? "gain" : "haz"); if (e.crash) { $("s-deal").classList.add("crash"); if (W.out[0].crash) buzz([40, 60, 40]); for (const p of [1, 2, 3]) if (W.out[p].crash) { const t = $(`d-p${p}`).querySelector("em"); t.hidden = false; t.className = "zero"; t.textContent = NEW["ND-zero"]; } await wait(1500, my); break; } held();
      let me = false; if (W.in.includes(0)) { await wait(350, my); if (my !== run) return; lock(false); if (teach) coach(W.i - 1); me = await new Promise((r) => (pick = r)); pick = null; if (my !== run) return; if (teach) { hush(); $("d-coach").remove(); if (me === null) return false; } lock(true); $(me ? "d-out" : "d-hold").classList.add("sel"); sfx("tap"); } else await wait(1100, my);
      const was = [...W.in], pot = W.pot, prev = !!W.left.at(-1)?.length, k = R.lit(G), go = R.choose(G, me); if (my !== run) return;
      // 同時亮出選擇
      for (const p of [1, 2, 3]) if (was.includes(p)) { const b = $(`d-p${p}`), t = b.querySelector("em"), out = go.includes(p); t.hidden = false; t.textContent = NEW[out ? "ND-out" : "ND-hold"]; t.className = out ? "out" : ""; b.classList.toggle("hit", typical(who(p), out, prev, k)); if (out) { b.classList.add("gone"); b.querySelector("i").textContent = F("ND-has", { x: G.bank[p] }); } }
      const got = W.got, chip = (t, c) => { const e = $("d-pot"); e.hidden = false; e.className = `d-pot ${c}`; e.textContent = t; }; if (got?.p) $(`d-p${got.p}`).querySelector("em").textContent = F("ND-took", { x: got.x });
      if (go.length) { sfx(got?.p === 0 ? "stamp" : "out"); if (me) buzz(25); say(go.filter(Boolean).map((p) => `${nm(p)} ${NEW["ND-out"]}`).join("，")); } held(); if (got) chip(F(got.p ? "ND-took" : "ND-mine", { x: got.x }), got.p ? "miss" : "win"); else if (pot && go.length > 1) chip(NEW["ND-clash"], "miss"); if (me) { mine = got?.p === 0 ? 1 : pot && go.length > 1 ? 2 : 0; $("d-two").hidden = true; $("d-skip").hidden = false; }
      await wait(go.length ? 1100 : 700, my); if (my !== run) return; for (const b of document.querySelectorAll("#s-deal .sel")) b.classList.remove("sel"); for (const p of [1, 2, 3]) $(`d-p${p}`).classList.remove("hit"); for (const p of W.in) if (p) $(`d-p${p}`).querySelector("em").hidden = true;
    }
  }
  /** 只講一句，講的是玩家剛剛那個決定。 */
  function lesson() {
    const W = G.W, o = W.out[0]; if (o.crash) return [F("ND-r0", { x: W.lost }), F("ND-s0", { w: NEW[KIND[W.crash]] })];
    if (mine) return [F("ND-r1", { x: o.x }), mine === 1 ? F("ND-s5", { x: o.s }) : NEW["ND-s6"]];
    const top = R.best(G), near = W.crash !== null && W.i - o.at <= 2; return [F("ND-r1", { x: o.x }), near ? F("ND-s1", { n: W.i - o.at }) : top >= o.x + 6 ? F("ND-s2", { m: top }) : W.crash !== null ? NEW["ND-s3"] : NEW["ND-s4"]];
  }
  /** 每局開場先介紹同桌三位；和上一局不同的人標「換人」。 */
  const meet = () => `<div class="d-meet"><h2>${NEW["ND-meet"]}</h2>${[1, 2, 3].map((p) => `<div style="--who:${tint(who(p))}">${last && who(p) !== "pal" && !last.includes(who(p)) ? `<em>${NEW["ND-new"]}</em>` : ""}${face(who(p), 64)}<small>${nm(p)}</small><b>${NEW[who(p) === "pal" ? "ND-pal2" : WHO[who(p)][1]]}</b></div>`).join("")}</div>`;
  const ride = async (my) => { const w = G.wave + 1, intro = !w && G.cast; show("deal"); $("s-deal").className = "scr"; $("s-deal").innerHTML = `<div class="d-ride${intro ? " who3" : ""}">${scene(E(w).ride)}${!w && vs ? `<h1>${F("ND-vs", { p: pal(vs) })}</h1><p>${NEW[vs.again ? "ND-vs3" : "ND-vs2"]}</p>` : `${intro && level() ? `<p class="d-lv">${F("ND-lvn", { n: G.lv + 1 })}・${NEW[E(w).lt]}</p>` : ""}<h1>${NEW[E(w).e]}</h1>${intro ? "" : `<p>${NEW[E(w).i]}</p>`}`}${intro ? meet() : ""}${w ? "" : `<p class="d-key">${NEW["ND-goal"]}</p>`}<button type="button" class="btn pri" id="d-go">${NEW["ND-go"]}</button></div>${disc}`; $("d-go").focus({ preventScroll: true }); if (intro) last = [1, 2, 3].map(who); await click("d-go"); return my === run; };
  async function taught() { const [h, t] = lesson(), m = $("d-msg"); m.innerHTML = `${thing(0, 5)}<h1>${h}</h1><p class="f-learn">${t}</p><p>${NEW["ND-t3"]}</p><button type="button" class="btn pri" id="d-next">${NEW["ND-tgo"]}</button>`; m.hidden = false; $("d-two").hidden = false; $("d-skip").hidden = true; lock(true); $("d-next").focus({ preventScroll: true }); await click("d-next"); }
  async function after() {
    const [h, t] = lesson(), m = $("d-msg"); m.classList.toggle("boom", !!G.W.out[0].crash); m.innerHTML = `${G.W.out[0].crash ? hazIcon(G.W.crash, 84) : thing(E().th, 5)}<h1>${h}</h1><p class="f-learn">${t}</p><button type="button" class="btn pri" id="d-next">${NEW[G.wave >= G.waves - 1 ? "ND-see" : level() ? "ND-nextw" : "ND-next"]}</button>`; m.hidden = false; $("d-two").hidden = false; $("d-skip").hidden = true; lock(true); say(`${h} ${t}`); $("d-next").focus({ preventScroll: true }); await click("d-next");
  }
  /** 逐波對照：你和朋友各在第幾張走、收下多少。 */
  const duel = () => `<div class="d-duel"><p class="hd"><span></span><b>${NEW["ND-me"]}</b><b>${pal(vs)}</b></p>${G.log.map((o, w) => `<p><span>${level() ? F("ND-wv", { n: w + 1 }) : NEW[E(w).y]}</span>${[0, 3].map((p) => `<i class="${o[p].crash ? "zero" : ""}">${o[p].crash ? NEW["ND-zero"] : F("ND-at", { n: o[p].at, x: o[p].x })}</i>`).join("")}</p>`).join("")}<p class="sum"><span>${NEW["ND-sum"]}</span><b>${G.bank[0]}</b><b>${G.bank[3]}</b></p></div>`;
  async function end() {
    const n = R.rank(G), lv = G.lv, count = (h) => seen.filter((s) => s.includes(h)).length, cols = !level() || lv === 5 ? FREE : [lv, 5], three = [0, 1, 2, 3, 4].sort((a, b) => count(b) - count(a) || a - b).slice(0, vs || level() ? 2 : 3), win = n === 1, gap = G.bank[0] - G.bank[3], good = vs ? gap > 0 : win; if (good) sfx("stamp");
    const [k, why] = style(G), title = NEW[STYLE[k]], stars = level() && !vs ? 4 - Math.min(3, n) : 0; onEnd({ win, x: G.bank[0], seed: G.seed, again: !!vs?.again, style: k, lv: vs ? null : lv, stars }); const d = saved(), fresh = d.fresh;
    const rows = [0, 1, 2, 3].sort((a, b) => G.bank[b] - G.bank[a] || a - b), head = vs ? F(gap > 0 ? "ND-dw" : gap < 0 ? "ND-dl" : "ND-de", { p: pal(vs) }) : win ? NEW["ND-win"] : F("ND-lose", { n });
    const mine = { G, title, era: level() ? NEW[E(0).e] : null, vs: vs && [G.bank[0], G.bank[3]], rows: G.log.map((o, w) => [level() ? F("ND-wv", { n: w + 1 }) : NEW[E(w).e], o[0].crash ? null : o[0].x]) }, to = reply; reply = null;
    // 接下來玩什麼：關卡打完接下一關（最後一關接自由牌局）；戰帖之後留在同一關，換一副牌
    const nextLv = vs || !level() ? lv : lv < 5 ? lv + 1 : null, up = level() && !vs;
    $("s-deal").className = "scr"; $("s-deal").innerHTML = `<div class="d-end"><h1>${head}${stars ? `<span class="d-stars" aria-label="${stars} / 3">${"★".repeat(stars)}<i>${"★".repeat(3 - stars)}</i></span>` : ""}</h1>${vs ? duel() : `<div class="d-rank">${rows.map((p) => `<div class="${p ? "" : "me"}">${face(who(p), 34)}<small>${nm(p)}</small><b>${G.bank[p]}</b></div>`).join("")}</div>`}
      <p class="d-style"><b>${title}</b>${F(WHY[k], { n: why })}<button type="button" class="lk${fresh ? " new" : ""}" id="d-got">${fresh ? NEW["ND-got1"] : ""}${F("ND-got", { n: d.styles.length, all: STYLE.length })}</button></p>
      ${level() && !G.ghost && E(0).z ? `<p class="d-fact"><b>${NEW["ND-zh"]}</b>${NEW[E(0).z]}</p>` : ""}
      <h2>${NEW[cols.length === 3 ? "ND-same" : "ND-same2"]}</h2><div class="d-pair c${cols.length}"><p class="hd"><span></span>${cols.map((c) => `<b>${NEW[ERAS[c].y]}</b>`).join("")}</p>${three.map((h) => `<p><span>${hazIcon(h, 34)}<small>${NEW[KIND[h]]}</small></span>${cols.map((c) => `<i>${NEW[ERAS[c].warn[h]]}</i>`).join("")}</p>`).join("")}</div><p class="d-real">${NEW["ND-real"]}</p>
      <div class="d-go2"><button type="button" class="btn ${to ? "" : "pri"}" id="d-again">${vs ? NEW["ND-back"] : up ? NEW[nextLv == null ? "ND-free" : "ND-nl"] : NEW["ND-again"]}<small>${vs ? NEW["ND-back2"] : up ? (nextLv == null ? NEW["ND-free2"] : `${NEW[ERAS[nextLv].e]}・${NEW[ERAS[nextLv].lt]}`) : F("ND-rec", { n: d.n, w: d.win })}</small></button><button type="button" class="btn ${to ? "pri" : ""}" id="d-share">${NEW[to ? "ND-send" : "ND-chal"]}<small>${to ? F("ND-send2", { p: pal(to) }) : NEW["ND-chal2"]}</small></button></div><div class="d-lk"><button type="button" class="lk" id="d-tut">${NEW["ND-tut"]}</button><button type="button" class="lk" id="d-src">${NEW["ND-src"]}</button><button type="button" class="lk" id="d-menu">${NEW["ND-mh"]}</button></div></div>${disc}`;
    $("d-src").onclick = sources; $("d-got").onclick = () => album(STYLE.map((id, i) => [NEW[id], d.styles.includes(i)])); $("d-share").onclick = () => { sfx("tap"); share(mine); }; $(to ? "d-share" : "d-again").focus({ preventScroll: true });
    const go = await Promise.race([click("d-again").then(() => "next"), click("d-tut").then(() => "tut"), click("d-menu").then(() => "menu")]); if (vs && go === "next") reply = vs; vs = null; return [go, go === "tut" ? lv : nextLv];
  }
  /** 選關卡：過一關開下一關，六關都過了才開自由牌局。星星是那一關最好的名次。 */
  function menu() {
    ++run; vs = reply = last = null; const lv = saved().lv, open = (i) => !i || lv[i - 1] > 0; show("deal"); $("s-deal").className = "scr";
    $("s-deal").innerHTML = `<div class="d-menu"><div class="f-top"><h1>${NEW["ND-mh"]}</h1><button type="button" class="lk" id="d-set">${NEW["CM14"]}</button></div>${ERAS.map((e, i) => `<button type="button" class="btn" data-lv="${i}" ${open(i) ? "" : "disabled"}><span>${i + 1}</span><b>${NEW[e.e]}<small>${NEW[e.lt]}</small></b><em>${!open(i) ? NEW["ND-mlock"] : lv[i] ? `${"★".repeat(lv[i])}<i>${"★".repeat(3 - lv[i])}</i>` : NEW["ND-mnew"]}</em></button>`).join("")}
      <button type="button" class="btn" id="m-free" ${lv[5] ? "" : "disabled"}><span>∞</span><b>${NEW["ND-free"]}<small>${NEW[lv[5] ? "ND-free2" : "ND-free3"]}</small></b></button></div>${disc}`;
    $("d-set").onclick = settings; $("m-free").onclick = () => { sfx("tap"); play({ lv: null }); }; for (const b of $("s-deal").querySelectorAll("[data-lv]")) b.onclick = () => { sfx("tap"); play({ lv: +b.dataset.lv }); };
    ($("s-deal").querySelector(`[data-lv="${Math.min(5, lv.findIndex((x) => !x) < 0 ? 5 : lv.findIndex((x) => !x))}"]`) || $("m-free")).focus({ preventScroll: true });
  }
  /** lv：第幾關（0–5），null＝自由牌局。chal：朋友的戰帖 {seed, at, name, again, lv}，只用在第一局。 */
  /** 故事：一格一句話，按一下換下一格。超過一格才有「略過」。 */
  const tale = async (my, frames) => { for (const [sc, k] of frames) { show("deal"); $("s-deal").className = "scr"; $("s-deal").innerHTML = `<div class="d-ride d-tale">${scene(sc)}<p class="d-say">${NEW[k]}</p><button type="button" class="btn pri" id="d-tale">${NEW["ND-tgo"]}</button>${frames.length > 1 ? `<button type="button" class="lk" id="d-tskip">${NEW["ND-tskip"]}</button>` : ""}</div>${disc}`; $("d-tale").focus({ preventScroll: true }); const skip = await Promise.race([click("d-tale"), ...($("d-tskip") ? [click("d-tskip").then(() => 1)] : [])]); if (my !== run) return false; if (skip) break; } return true; };
  async function play({ lv = null, chal = null } = {}) {
    const my = ++run; let teach = !saved()?.tut; vs = chal; reply = null; if (chal) lv = chal.lv; for (let k = 0; my === run; k++) { seen = [[], [], []];
      if (teach && !k && !vs && !(await tale(my, [["p0", "ND-tla"], ["p0", "ND-tlb"], ["home", "ND-tlc"], ["home", "ND-tld"], ["home", "ND-tle"]]))) return;
      if (teach) { G = { wave: -1 }; if (!k && !(await ride(my))) return; G = R.practice(); $("s-deal").className = "scr"; const done = await wave(my, true); if (my !== run) return; if (done !== false) await taught(); if (my !== run) return; teach = false; onTaught(); }
      G = R.newGame(vs ? vs.seed : next(k), 3, (lv != null && R.TABLES[lv]) || undefined); G.lv = lv; G.eras = lv == null ? FREE : [lv, lv, lv]; if (vs) G.ghost = vs.at; else if (lv != null && !(await tale(my, ERAS[lv].s.map((k) => [ERAS[lv].ride, k])))) return;
      while (G.wave < G.waves - 1) { if ((!level() || G.wave < 0) && !(await ride(my))) return; $("s-deal").className = "scr"; await wave(my); if (my !== run) return; await after(); if (my !== run) return; }
      if (lv != null && !vs && !(await tale(my, ERAS[lv].bye.map((k) => ["home", k])))) return;
      const [go, to] = await end(); if (my !== run) return; if (go === "menu") return menu(); teach = go === "tut"; lv = to; }
  }
  return { play, menu };
}

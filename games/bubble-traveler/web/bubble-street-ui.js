/** 街上版的畫面：一條街、一個按鈕、三關。依據都用看的，學習在崩盤後自動演出來。規則在 bubble-street.js。 */
import * as R from "./bubble-street.js";
import { NEW, STOPS } from "./bubble-new.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
/** 每一關的文字：名字、開場一句、右邊那格數什麼、崩盤原因、真實發生的事；real＝查證過的高點和低點（1637 沒有可靠的價格紀錄，不寫數字）；stop＝出處在 STOPS 的第幾個。 */
const LV = [
  { name: "NK-n0", how: "NK-h0", side: "NK-has", why: "NK-w0", idx: "NK-i0", fact: "NK-f0", sum: "NK-s0", stop: 0, real: null, fall: .6 },
  { name: "NK-n1", how: "NK-h1", side: "NK-loan", why: "NK-w1", idx: "NK-i1", fact: "NK-f1", sum: "NK-s1", stop: 2, real: ["381", "41"], fall: .89 },
  { name: "NK-n2", how: "NK-h2", side: "NK-gate", why: "NK-w2", idx: "NK-i2", fact: "NK-f2", sum: "NK-s2", stop: 3, real: ["12,682", "2,485"], fall: .8 }];
const FLOWER = `<path d="M0 14V2" stroke="#3E6B4F" stroke-width="2.6"/><path d="M0 9c-5 0-7-3-7-6 4 0 7 2 7 6z" fill="#3E6B4F"/><path d="M-7-10l3.500 4L0-12l3.500 6L7-10V-3a7 7 0 0 1-14 0z" fill="#E2603B" stroke="#5A1D0C" stroke-width="1.200"/>`;
const PAPER = `<rect x="-9" y="-12" width="18" height="25" rx="1.500" fill="#FFFBEF" stroke="#1B1F22" stroke-width="1.300"/><path d="M-6 3l4-5 3 3 5-8" fill="none" stroke="#C2502E" stroke-width="2"/><path d="M-6 8H6" stroke="#8B8574" stroke-width="1.500"/>`;
const item = (no) => (no ? PAPER : FLOWER);
/** 站的位置：五排，越前面越大；同一排左右錯開。 */
const SPOT = (i) => { const row = i % 5, col = Math.floor(i / 5) % 8; return { x: 46 + ((col * 3) % 8) * 35 + (row * 23) % 35 - 6, y: 142 + row * 32, s: .62 + row * .08 }; };
const body = (c) => `<path d="M-13 30c0-20 3-27 13-27s13 7 13 27z" fill="${c}"/><circle cy="-6" r="8.500" fill="#F0CFB0" stroke="#1B1F22" stroke-width="1.200"/><path d="M-9-7c0-13 18-13 18 0-5-4-13-4-18 0z" fill="#1B2430"/>`;
const inner = (no) => `<g class="k-b">${body("var(--k)")}<g class="k-want"><path d="M8-38h24a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H20l-8 7 1-7H8a5 5 0 0 1-5-5v-19a5 5 0 0 1 5-5z" fill="#fff" stroke="#1B1F22" stroke-width="1.200"/><g transform="translate(20 -23) scale(.78)">${item(no)}</g></g>
  <g class="k-sign"><path d="M15 26v-46" stroke="#4A3220" stroke-width="3"/><rect x="2" y="-42" width="27" height="23" rx="2" fill="#F2B84B" stroke="#1B1F22" stroke-width="1.200"/><text x="15.500" y="-25" text-anchor="middle">賣</text></g>
  <g class="k-loan"><path d="M15 26v-40" stroke="#4A3220" stroke-width="3"/><circle cx="15" cy="-28" r="15" fill="#B3261E" stroke="#fff" stroke-width="2"/><text x="15" y="-22" text-anchor="middle">借</text></g></g>`;
const cls = (p) => `k-p ${p.st}${p.loan ? " loan" : ""}`;
const at = (p) => { const q = SPOT(p.id); return `translate(${q.x}px,${q.y}px) scale(${q.s})`; };
const SKY = (a, b) => `<defs><linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect y="-150" width="360" height="500" fill="url(#k-sky)"/>`;
const win = (list, w = 7, h = 10) => `<g fill="#F2B84B">${list.map(([x, y]) => `<path d="M${x} ${y}h${w}v${h}h${-w}z"/>`).join("")}</g>`;
const SHIP = `<path d="M70 26C150-22 330-20 420 14c-60 34-250 44-350 12z" fill="#2B343B"/><path d="M70 26c110 14 250 10 350-12-60 34-250 44-350 12z" fill="#1A2126"/><path d="M196 38h70l-9 15h-52z" fill="#14191D"/>${win([[210, 42], [224, 42], [238, 42]], 6, 5)}${win([[150, 20], [176, 21], [202, 21], [228, 21], [254, 20], [280, 18]], 4, 4)}`;
const ROAD = `<path d="M0 132h360v218H0z" fill="#8B8574"/><path d="M0 132h360v7H0z" fill="#6C6758"/><path d="M0 170h360M0 214h360M0 268h360" stroke="#7B7565" stroke-width="2"/>`;
const BACK = [
  () => SKY("#46545D", "#CDBE9C") + `<g transform="translate(-110 -62) scale(1.55)">${SHIP}</g>` + `<path d="M0 74l26-28 26 28v62H0zM52 82h12v-9h9v-9h22v9h9v9h10v54H52zM250 80l30-34 30 34v56h-60zM310 78h9V67h9v-9h20v9h12v69h-50z" fill="#232C33"/><path d="M114 88l24-24 24 24v48h-48zM162 92h11v-9h9v-8h20v8h9v9h11v44h-60zM222 94l14-16 14 16v42h-28z" fill="#33404A"/>${win([[14, 84], [32, 84], [74, 90], [270, 88], [290, 88], [328, 82], [132, 96], [186, 98]])}` + ROAD,
  () => SKY("#3C4850", "#B9A986") + `<path d="M0-110h58v246H0zM300-150h60v286h-60z" fill="#161C20"/><path d="M58-30h40v166H58zM262-60h38v196h-38z" fill="#242E35"/><path d="M98 60h26v76H98zM236 52h26v84h-26z" fill="#36434C"/><path d="M124 74h112v62H124z" fill="#4A5862"/><path d="M118 76l62-26 62 26z" fill="#5A6973"/><path d="M130 80h9v54h-9zM150 80h9v54h-9zM170 80h9v54h-9zM190 80h9v54h-9zM210 80h9v54h-9zM226 80h7v54h-7z" fill="#2B363D"/>${win([[10, 18], [28, 18], [10, 44], [28, 44], [10, 70], [28, 96], [312, 14], [332, 14], [332, 44], [312, 70], [332, 98], [68, 40], [82, 66], [272, 38], [284, 66], [272, 92], [12, -80], [30, -52], [12, -20], [314, -120], [334, -90], [314, -52], [334, -24], [272, -36], [70, -8]])}` + `<g transform="translate(-20 -92) scale(.95)" opacity=".9">${SHIP}</g>` + ROAD,
  () => SKY("#4A5358", "#C8B796") + `<path d="M120 70h52v66h-52zM176 46h44v90h-44zM224 78h40v58h-40zM268-50h46v186h-46zM318 62h42v74h-42z" fill="#2A343A"/>${win([[184, 56], [202, 56], [184, 78], [202, 100], [278, 42], [296, 42], [278, 66], [296, 90], [130, 82], [150, 100], [328, 76], [278, -34], [296, -12], [278, 14]])}<path d="M110 0h250v26H110z" fill="#12171A"/><path d="M110 26h250v5H110z" fill="#3A464D"/><path d="M196 31h18v105h-18zM326 31h18v105h-18z" fill="#1B2226"/><path d="M0 34h112v102H0z" fill="#1A2125"/><path d="M0 34h112v9H0z" fill="#3A464D"/><path d="M12 64h84v72H12z" fill="#F2D08A"/><text x="54" y="58" text-anchor="middle" class="k-sta">${NEW["NK-sta"]}</text>` + ROAD];
/** 車站門口：等一下要走出來的人。 */
const door = (n) => Array.from({ length: n }, (_, i) => `<g transform="translate(${32 + i * 22} 112) scale(.8)">${body("#2E3B46")}</g>`).join("");
const star = (n) => `<span class="k-star" role="img" aria-label="${F("NK-stars", { n })}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "y" : ""}">★</i>`).join("")}</span>`;

export function createStreet({ $, show, sfx, buzz, isOpen, still, disc, saved, onEnd, settings, sources }) {
  let run = 0, S = null, no = 0, timer = null;
  const sleep = (ms) => new Promise((r) => { timer = setTimeout(r, ms); });
  const awake = async () => { while (document.hidden || isOpen()) await sleep(200); };
  const busy = (t, on) => { const b = $("k-sell"); b.classList.toggle("on", !!on); $("k-st").textContent = t; };

  function draw() {
    show("street"); $("s-street").classList.remove("crash");
    $("s-street").innerHTML = `<div class="k-top"><div class="k-goal"><b>${NEW[LV[no].name]}</b> <span>${NEW["NK-goal"]}</span></div><button type="button" class="lk" id="k-set">${NEW["NK-set"]}</button></div>
      <div class="k-price"><small id="k-pl">${NEW["NK-price"]}</small><b id="k-x">${R.START}</b></div>
      <div class="k-view" id="k-view" data-lv="${no}"><svg viewBox="0 -150 360 500" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${NEW["NK-alt"]}">${BACK[no]()}<g id="k-door"></g><g id="k-ps"></g><g id="k-me" transform="translate(180 312)"><ellipse cy="32" rx="30" ry="6" fill="#0006"/><g transform="scale(1.150)">${body("#8E3F22")}</g><g id="k-fl"></g><text y="-24" x="0" text-anchor="middle" class="k-you">${NEW["NK-you"]}</text></g></svg><div id="k-msg" hidden></div></div>
      <div class="k-bar" id="k-bar"><span class="w"><b id="k-w"></b> ${NEW["NK-want"]}</span><span class="h">${NEW[LV[no].side]} <b id="k-h"></b></span></div>
      <button type="button" class="btn pri" id="k-sell"><span id="k-st"></span><span id="k-lots"></span></button>${disc}`;
    $("k-set").onclick = settings;
    $("k-sell").onclick = () => { if (!$("k-msg").hidden || !R.ask(S)) return; sfx("tap"); paint(); };
    paint();
  }
  function paint() {
    const w = R.wants(S).length, h = no === 1 ? R.loans(S) : no === 2 ? S.gate : R.sellers(S), left = R.LOTS - S.sold.length;
    $("k-w").textContent = w; $("k-h").textContent = h; $("k-bar").style.setProperty("--w", w + h ? w / (w + h) : 0); $("k-x").textContent = S.price;
    const box = $("k-ps"); for (const p of S.people) { let e = $("k-" + p.id); if (!e) { box.insertAdjacentHTML("beforeend", `<g id="k-${p.id}" style="transform:${S.beat ? "translate(54px,118px) scale(.6)" : at(p)}">${inner(no)}</g>`); e = $("k-" + p.id); e.getBoundingClientRect(); } e.setAttribute("class", cls(p)); e.style.transform = at(p); }
    [...box.children].sort((a, b) => a.id.slice(2) % 5 - b.id.slice(2) % 5).forEach((e, i) => { if (box.children[i] !== e) box.insertBefore(e, box.children[i]); });
    $("k-door").innerHTML = no === 2 ? door(S.gate) : ""; $("k-fl").innerHTML = Array.from({ length: left }, (_, i) => `<g transform="translate(${26 + i * 17} ${-8 + i * 3}) scale(1.250)">${item(no)}</g>`).join("");
    $("k-lots").innerHTML = Array.from({ length: R.LOTS }, (_, i) => `<i class="${i < S.sold.length ? "done" : i < S.sold.length + S.pending ? "wait" : ""}">${S.sold[i]?.x ?? ""}</i>`).join("");
    if (S.over || (!w && !S.gate && left)) busy(left ? NEW["NK-none"] : NEW["NK-done"]); else if (S.pending) busy(NEW["NK-call"], 1); else busy(left ? F("NK-sell", { n: left }) : NEW["NK-done"]);
    $("k-sell").disabled = S.over || !$("k-msg").hidden || !(left - S.pending) || (!w && !S.gate);
  }
  /** 疊在街上的一塊。按鈕可以晚一點才出現（等動畫演完）。 */
  const msg = (html, btns, late = 0) => new Promise((res) => { const m = $("k-msg"); m.innerHTML = html + `<div class="k-go${late ? " later" : ""}">${btns.map(([t, , c = "pri"], i) => `<button type="button" class="${c === "lk" ? "lk" : "btn " + c}" data-i="${i}">${t}</button>`).join("")}</div>`; m.hidden = false; $("k-sell").disabled = true;
    m.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { sfx("tap"); m.hidden = true; paint(); res(btns[+b.dataset.i][1]); })); const go = m.querySelector(".k-go"), up = () => { go.classList.remove("later"); m.querySelector(".k-go .btn")?.focus({ preventScroll: true }); }; late ? setTimeout(up, late) : up(); });

  async function street(my) {
    while (!S.over) {
      const w = R.wants(S).length, calm = !S.pending && (no === 1 ? R.loans(S) < w * .5 : no === 2 ? S.beat < 4 : w > S.people.length * .5), busyNow = S.sold.length >= R.LOTS;
      await sleep(busyNow ? 300 : calm ? 750 : 1250); await awake(); if (my !== run) return;
      const n = S.sold.length, o = R.step(S); paint();
      if (o.crash) { $("k-pl").textContent = NEW[{ empty: "NK-c0", loan: "NK-c1", gate: "NK-c2" }[S.why]]; $("s-street").classList.add("crash"); sfx("crash"); buzz([40, 60, 40]); await sleep(1300); return; }
      $("k-pl").textContent = o.dip ? o.out.length ? F("NK-dip", { n: o.out.length }) : NEW["NK-dip0"] : NEW["NK-price"]; $("s-street").classList.toggle("dip", o.dip);
      if (S.sold.length > n) { sfx("out"); buzz(30); } else if (o.dip) sfx("haz"); else if (!busyNow) sfx("flip");
    }
  }
  /** 崩盤後在同一個畫面演：先畫你這局的價錢線和賣點，再換成真實的走勢與數字。 */
  function graph() {
    const W = 280, H = 122, L = LV[no], n = S.line.length - 1, x = (i) => 8 + i * 180 / n, y = (p) => H - 24 - p / S.top * (H - 46), mine = S.line.map((p, i) => `${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join("L");
    const base = H - 24, top = 22, low = base - (base - top) * (1 - L.fall), real = `M8 ${base - 12}C70 ${base - 14} 110 ${top + 30} 150 ${top}C166 ${top + 8} 172 ${top + 26} 186 ${top + 34}S214 ${low - 8} 262 ${low}`;
    return `<svg class="k-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${NEW[L.fact]}"><g class="a"><path d="M${mine}"/>${S.sold.map((s) => `<circle cx="${x(s.beat - 1)}" cy="${y(s.x)}" r="5"/>`).join("")}<text x="${W / 2}" y="${H - 4}" text-anchor="middle">${NEW["NK-mine"]}</text></g><g class="b"><path d="${real}" pathLength="1"/><text x="${W / 2}" y="${H - 4}" text-anchor="middle">${F("NK-true", { n: NEW[L.idx] })}</text>${L.real ? `<text class="n" x="150" y="${top - 6}" text-anchor="middle">${L.real[0]}</text><text class="n" x="${W - 2}" y="${low - 9}" text-anchor="end">${L.real[1]}</text>` : ""}</g></svg>`;
  }
  async function level(my, seed) {
    for (let k = 0; ; k++) {
      S = R.newStreet(`${seed}/${no}/${k}`, no); draw(); const L = LV[no];
      const pic = (c, t) => `<figure><svg viewBox="-20 -46 64 80" aria-hidden="true"><g class="k-p ${c}">${inner(no)}</g></svg><figcaption>${NEW[t]}</figcaption></figure>`;
      if (!k) { await msg(`<h1>${NEW[L.name]}</h1><div class="k-key">${no === 2 ? `<figure><svg viewBox="0 30 112 108" aria-hidden="true"><path d="M0 34h112v102H0z" fill="#3A464D"/><path d="M12 64h84v72H12z" fill="#F2D08A"/>${door(3)}</svg><figcaption>${NEW["NK-gate"]}</figcaption></figure>` : pic("want", "NK-want") + (no ? pic("has loan", "NK-loan") : pic("has", "NK-has"))}</div><p>${NEW[L.how]}</p>`, [[NEW["NK-start"], 1]]); if (my !== run) return; }
      await street(my); if (my !== run) return;
      const st = R.stars(S), pct = Math.floor(R.share(S) * 100), slow = still() ? 0 : 3000; if (st) sfx("stamp"); onEnd({ no, st });
      for (let first = true; ; first = false) {
        const v = await msg(`<h1>${F("NK-got", { x: pct })}${star(st)}</h1>${st ? "" : `<p class="k-tip">${S.sold.length < R.LOTS ? F(S.why === "empty" ? "NK-w0" : L.why, { n: R.loans(S) }) : F("NK-early", { x: S.top })}</p>`}<div class="k-play${first && slow ? "" : " end"}">${graph()}<p>${NEW[L.fact]}</p></div>`,
          [[st ? (no === 2 ? NEW["NK-result"] : F("NK-next", { n: NEW[LV[no + 1].name] })) : NEW["NK-again"], 1], [NEW["NK-real"], 2, "lk"]], first ? slow : 0);
        if (my !== run) return; if (v === 1) break; await sources(NEW[L.name], STOPS[L.stop]);
      }
      if (st) return true;
    }
  }
  async function play(seed) {
    const my = ++run; clearTimeout(timer); no = 0;
    for (;;) {
      const st = saved(); if (st.some(Boolean)) { S = R.newStreet(seed, 0); draw(); const open = LV.map((L, i) => !i || st[i - 1]);
        no = await msg(`<h1>${NEW["NK-title"]}</h1>`, LV.map((L, i) => [open[i] ? `${NEW[L.name]}${star(st[i])}` : `${NEW[L.name]}<small>${NEW["NK-lock"]}</small>`, open[i] ? i : -1, open[i] ? "pri" : "off"])); if (my !== run) return; if (no < 0) { no = 0; continue; } }
      for (; no < 3; no++) { if (!(await level(my, seed))) return; }
      no = 2; const all = saved(); await msg(`<h1>${NEW["NK-title2"]}</h1><ol class="k-sum">${LV.map((L, i) => `<li><b>${R.STREETS[i].year}</b><span>${NEW[L.sum]}</span>${star(all[i])}</li>`).join("")}</ol><p>${NEW["NK-learn"]}</p>`, [[NEW["NK-again"], 1]]); if (my !== run) return; seed = `${Date.now()}-${Math.random()}`; no = 0;
    }
  }
  return { play };
}

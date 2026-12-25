/** 街上版的畫面：一條街、一個按鈕。依據都用看的——空手舉「花」泡泡的人＝想買，舉牌子的人＝想賣。規則在 bubble-street.js。 */
import * as R from "./bubble-street.js";
import { NEW } from "./bubble-new.js";

const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
const FLOWER = `<path d="M0 14V2" stroke="#3E6B4F" stroke-width="2.6"/><path d="M0 9c-5 0-7-3-7-6 4 0 7 2 7 6z" fill="#3E6B4F"/><path d="M-7-10l3.500 4L0-12l3.500 6L7-10V-3a7 7 0 0 1-14 0z" fill="#E2603B" stroke="#5A1D0C" stroke-width="1.200"/>`;
/** 站的位置：四排，越前面越大；同一排左右錯開。 */
const SPOT = (i) => { const row = i % 4, col = Math.floor(i / 4); return { x: 48 + ((col * 46 + row * 23 + (i * 7) % 9) % 254), y: 148 + row * 40, s: .72 + row * .1 }; };
const body = (c) => `<path d="M-13 30c0-20 3-27 13-27s13 7 13 27z" fill="${c}"/><circle cy="-6" r="8.500" fill="#F0CFB0" stroke="#1B1F22" stroke-width="1.200"/><path d="M-9-7c0-13 18-13 18 0-5-4-13-4-18 0z" fill="#1B2430"/>`;
const person = (p) => { const q = SPOT(p.id); return `<g class="k-p ${p.st}" id="k-${p.id}" style="transform:translate(${p.st === "away" ? -40 : q.x}px,${q.y}px) scale(${q.s})">
  <g class="k-b">${body("var(--k)")}<g class="k-want"><path d="M8-38h24a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H20l-8 7 1-7H8a5 5 0 0 1-5-5v-19a5 5 0 0 1 5-5z" fill="#fff" stroke="#1B1F22" stroke-width="1.200"/><g transform="translate(20 -23) scale(.82)">${FLOWER}</g></g>
  <g class="k-sign"><path d="M15 26v-46" stroke="#4A3220" stroke-width="3"/><rect x="2" y="-42" width="27" height="23" rx="2" fill="#F2B84B" stroke="#1B1F22" stroke-width="1.200"/><text x="15.500" y="-25" text-anchor="middle">賣</text></g><g class="k-no"><text x="16" y="-16">✕</text></g></g></g>`; };
/** 開始畫面的圖例：兩個小人，一個想買、一個想賣。 */
const KEY = () => `<div class="k-key">${[["want", "NK-want"], ["has", "NK-has"]].map(([st, t]) => `<figure><svg viewBox="-20 -46 64 80" aria-hidden="true"><g class="k-p ${st}">${person({ id: 0, st }).replace(/^<g[^>]*>|<\/g>$/g, "")}</g></svg><figcaption>${NEW[t]}</figcaption></figure>`).join("")}</div>`;
const BACK = `<defs><linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55656F"/><stop offset="1" stop-color="#CDBE9C"/></linearGradient></defs><rect width="360" height="350" fill="url(#k-sky)"/>
  <path d="M70 26C150-22 330-20 420 14c-60 34-250 44-350 12z" fill="#2B343B"/><path d="M70 26c110 14 250 10 350-12-60 34-250 44-350 12z" fill="#1A2126"/><path d="M196 38h70l-9 15h-52z" fill="#14191D"/><g fill="#F2B84B"><path d="M210 42h6v5h-6zM224 42h6v5h-6zM238 42h6v5h-6zM150 20h4v4h-4zM176 21h4v4h-4zM202 21h4v4h-4zM228 21h4v4h-4zM254 20h4v4h-4zM280 18h4v4h-4z"/></g>
  <path d="M0 74l26-28 26 28v62H0zM52 82h12v-9h9v-9h22v9h9v9h10v54H52zM250 80l30-34 30 34v56h-60zM310 78h9V67h9v-9h20v9h12v69h-50z" fill="#232C33"/><path d="M114 88l24-24 24 24v48h-48zM162 92h11v-9h9v-8h20v8h9v9h11v44h-60zM222 94l14-16 14 16v42h-28z" fill="#33404A"/><g fill="#F2B84B"><path d="M14 84h8v11h-8zM32 84h8v11h-8zM74 90h8v11h-8zM270 88h8v12h-8zM290 88h8v12h-8zM328 82h8v12h-8zM132 96h7v10h-7zM186 98h7v10h-7z"/></g>
  <path d="M0 132h360v218H0z" fill="#8B8574"/><path d="M0 132h360v7H0z" fill="#6C6758"/><path d="M0 176h360M0 226h360M0 286h360" stroke="#7B7565" stroke-width="2"/>`;

export function createStreet({ $, show, sfx, buzz, isOpen, disc, onEnd, settings, about }) {
  let run = 0, seed = "", S = null, done = [], selling = false, price = R.START, waitT = null;
  const sleep = (ms) => new Promise((r) => { waitT = setTimeout(r, ms); });
  const awake = async () => { while (document.hidden || isOpen()) await sleep(200); };

  function draw() {
    show("street");
    $("s-street").innerHTML = `<div class="k-top"><div class="k-goal"><span id="k-gt"></span><i><em id="k-gb"></em></i></div><button type="button" class="lk" id="k-set">${NEW["NK-set"]}</button></div>
      <div class="k-price"><small>${NEW["NK-price"]}</small><b id="k-x">${R.START}</b></div>
      <div class="k-view" id="k-view"><svg viewBox="0 0 360 350" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${NEW["NK-alt"]}">${BACK}<g id="k-ps">${S.people.slice().sort((a, b) => a.id % 4 - b.id % 4).map(person).join("")}</g><g id="k-me" transform="translate(180 306)"><ellipse cy="34" rx="30" ry="7" fill="#0006"/><g transform="scale(1.250)">${body("#8E3F22")}</g><g id="k-fl" transform="translate(25 -10) scale(1.500)">${FLOWER}</g><text y="-26" x="-2" text-anchor="middle" class="k-you">${NEW["NK-you"]}</text></g></svg><div id="k-msg" hidden></div></div>
      <div class="k-bar" id="k-bar"><span class="w"><b id="k-w"></b> ${NEW["NK-want"]}</span><span class="h">${NEW["NK-has"]} <b id="k-h"></b></span></div>
      <button type="button" class="btn pri" id="k-sell">${NEW["NK-sell"]}</button>${disc}`;
    $("k-set").onclick = settings; $("k-sell").onclick = () => { if (S.over || S.sold || selling || !$("k-msg").hidden) return; selling = true; sfx("tap"); $("k-sell").textContent = NEW["NK-call"]; $("k-sell").classList.add("on"); };
    paint();
  }
  function paint() {
    const w = R.wants(S).length, h = R.sellers(S), t = R.total(done) + (done.includes(S) ? 0 : S.sold?.x ?? 0);
    $("k-w").textContent = w; $("k-h").textContent = h; $("k-bar").style.setProperty("--w", w + h ? w / (w + h) : 0); $("k-gt").textContent = F("NK-goal", { t, g: R.GOAL }); $("k-gb").style.width = Math.min(100, t / R.GOAL * 100) + "%"; $("k-x").textContent = S.price;
    for (const p of S.people) { const e = $("k-" + p.id), q = SPOT(p.id); e.setAttribute("class", "k-p " + p.st); if (p.st !== "away") e.style.transform = `translate(${q.x}px,${q.y}px) scale(${q.s})`; }
    $("k-fl").style.display = S.sold ? "none" : "";
  }
  /** 疊在街上的一塊：一句話加按鈕。 */
  const msg = (html, btns) => new Promise((res) => { const m = $("k-msg"); m.innerHTML = html + btns.map(([t, , c = "pri"], i) => `<button type="button" class="${c === "lk" ? "lk" : "btn " + c}" data-i="${i}">${t}</button>`).join(""); m.hidden = false; $("k-sell").disabled = true; m.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { sfx("tap"); m.hidden = true; $("k-sell").disabled = S.over; res(btns[+b.dataset.i][1]); })); m.querySelector(".btn").focus({ preventScroll: true }); });

  async function street(my) {
    selling = false;
    while (!S.over) {
      await sleep(S.sold ? 420 : R.wants(S).length > S.people.length * .6 ? 950 : 1400); await awake(); if (my !== run) return;
      const before = S.sold, o = R.step(S, selling && !S.sold);
      if (o.crash) { document.querySelector("#s-street").classList.add("crash"); sfx("crash"); buzz([40, 60, 40]); paint(); $("k-sell").textContent = S.sold ? F("NK-sold", { x: S.sold.x }) : NEW["NK-none"]; $("k-sell").classList.remove("on"); $("k-sell").disabled = true; await sleep(1500); break; }
      paint(); if (!before && S.sold) { sfx("out"); buzz(30); $("k-sell").textContent = F("NK-sold", { x: S.sold.x }); $("k-sell").disabled = true; $("k-sell").classList.remove("on"); $("s-street").classList.add("sold"); await sleep(500); } else if (o.miss) { sfx("haz"); $("k-sell").textContent = NEW["NK-miss"]; } else if (!S.sold) sfx("flip");
      if (!S.sold && !R.wants(S).length && !S.people.some((p) => p.st === "away")) { $("k-sell").textContent = NEW["NK-none"]; $("k-sell").disabled = true; $("k-sell").classList.remove("on"); }
    }
  }
  const chart = () => `<div class="k-res">${done.map((s) => `<div><i style="height:${s.top / 100}em"><em style="height:${(s.sold?.x ?? 0) / 100}em"></em></i><b>${s.sold?.x ?? 0}</b><small>${F("NK-top", { x: s.top })}</small></div>`).join("")}</div>`;

  async function play(sd) {
    const my = ++run; clearTimeout(waitT); seed = sd; done = [];
    for (let no = 0; no < R.STREETS.length; no++) {
      S = R.newStreet(seed, no); draw(); $("s-street").classList.remove("crash", "sold");
      if (!no) { const go = await msg(`<h1>${NEW["NK-title"]}</h1>${KEY()}<p>${NEW["NK-how"]}</p>`, [[NEW["NK-start"], 1]]); if (my !== run || !go) return; }
      await street(my); if (my !== run) return; done.push(S); paint();
      const last = no === R.STREETS.length - 1;
      await msg(`<h1>${S.sold ? F("NK-got", { x: S.sold.x }) : NEW["NK-zero"]}</h1><p>${S.sold ? F("NK-left", { n: S.sold.left, x: S.top }) : NEW["NK-why"]}</p>${last ? "" : `<p class="k-tip">${[NEW["NK-tip1"], NEW["NK-tip2"]][no]}</p>`}`, [[last ? NEW["NK-result"] : NEW["NK-next"], 1]]); if (my !== run) return;
    }
    const t = R.total(done), win = t >= R.GOAL; if (win) sfx("stamp"); onEnd({ t, win });
    for (;;) { const v = await msg(`<h1>${win ? NEW["NK-win"] : F("NK-lose", { n: R.GOAL - t })}</h1>${chart()}<p>${NEW["NK-learn"]}</p>`, [[NEW["NK-again"], 1], [NEW["NK-real"], 2, "lk"]]); if (my !== run) return; if (v === 1) return play(`${Date.now()}-${Math.random()}`); await about(); }
  }
  return { play };
}

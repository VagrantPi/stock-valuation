/** 故事版的畫面：一次只出現一件事（一句話，或一個選擇）。規則在 bubble-tale.js，劇情在 bubble-1637.js。
 *  畫面最多四塊：目標、場景與說話的人、一句話、按鈕。 */
import * as S from "./bubble-tale.js";
import { scene, face } from "./bubble-art.js";
import { NEW } from "./bubble-new.js";

export function createTale({ $, show, sfx, buzz, me, name, ask, srcList, disc, onEnd, home }) {
  let run = 0;  // 離開或重來時加 1，舊的流程就停下來
  const F = (id, v = {}) => NEW[id].replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const who = (w) => (w === "me" ? me() : w === "yan" ? "阿研" : name(w));

  function frame({ art, goal = "", person = null, body, buttons = "", cls = "" }) {
    $("s-tale").innerHTML = `<div class="bar"><h2 id="a-goal">${goal}</h2><button type="button" class="lk" id="a-quit">${NEW["NA-quit"]}</button></div>
      <div class="astage">${scene(art)}${person ? `<span class="aface">${face(person, 104)}</span>` : ""}</div><div class="abody ${cls}">${body}</div>${buttons ? `<div class="btns">${buttons}</div>` : ""}${disc}`;
    $("a-quit").onclick = async () => { if (await ask(`<h2>${NEW["NA-quit2"]}</h2><p>${NEW["NA-quit3"]}</p>`, [[NEW["NA-stay"], 0], [NEW["NA-quit"], 1, ""]], 0)) { run++; home(); } };
  }
  const click = (map) => new Promise((res) => { for (const [id, v] of Object.entries(map)) $(id).onclick = () => { sfx("tap"); res(v); }; });
  const btn = (id, t, small = "", c = "pri") => `<button type="button" class="btn ${c}" id="${id}">${t}${small ? `<small>${small}</small>` : ""}</button>`;

  /** 一句一句說，點一下換下一句。 */
  async function talk(lines, { art, goal, v = {}, roles = {}, skip = false }) {
    const my = run;
    for (const [w, t] of lines) {
      const text = t.replace(/\{(\w+)\}/g, (_, k) => (k === "me" ? me() : v[k]));
      frame({ art, goal, person: w || null, cls: "say", body: `<button type="button" id="a-say" class="${w ? "" : "act"}">${w ? `<b>${who(w)}${roles[w] ? `<i>${roles[w]}</i>` : ""}</b>` : ""}<span aria-live="polite">${text}</span><em>${NEW["NA-next"]}</em></button>`, buttons: skip ? `<button type="button" class="lk" id="a-skip">${NEW["NA-skip"]}</button>` : "" });
      $("a-say").focus({ preventScroll: true }); const go = await click(skip ? { "a-say": 1, "a-skip": 0 } : { "a-say": 1 }); if (my !== run) throw STOP; if (!go) return true;
    }
  }
  const STOP = new Error("離開故事");

  /** 價錢的線：到今天為止，虛線是船票。 */
  function line(T, upto, mark = null) {
    const W = 320, H = 96, top = Math.max(S.TICKET * 1.15, ...T.price.slice(0, upto + 1)) * 1.05, x = (d) => 14 + (d * (W - 44)) / S.DAYS, y = (p) => H - 8 - ((p - 60) / (top - 60)) * (H - 22);
    const P = T.price.slice(0, upto + 1).map((p, d) => [x(d), y(p)]), [ex, ey] = P.at(-1), fall = mark === null ? "" : `<path d="M${ex} ${ey}L${x(mark)} ${H - 6}" class="fall"/><text x="${x(mark) + (mark > 6 ? -14 : 8)}" y="${H - 12}" text-anchor="${mark > 6 ? "end" : "start"}" class="ft">${NEW["NA-zero"]}</text>`;
    return `<svg class="aline" viewBox="0 0 ${W} ${H}" role="img" aria-label="${F("NA-line", { p: T.price[upto] })}"><path d="M10 ${y(S.TICKET)}H${W - 6}" class="tk"/><text x="12" y="${y(S.TICKET) - 4}" class="tt">${F("NA-ticket", { n: S.TICKET })}</text><path d="M${P.map((q) => q.join(" ")).join("L")}" class="ln"/><circle cx="${ex}" cy="${ey}" r="5"/>${fall}</svg>`;
  }
  const goalText = (T) => (T.sold ? F("NA-have", { x: T.sold.x }) : F("NA-goal", { t: S.TICKET, p: S.now(T) }));

  async function play(D, { seed, first }) {
    const my = ++run, chk = () => { if (my !== run) throw STOP; }; show("tale");
    try {
      const opt = { roles: D.roles };
      // 開場
      for (const s of D.open) if (await talk(s.lines, { ...opt, art: s.art, skip: D.open.length > 1, goal: s.goal ? F("NA-aim", { t: S.TICKET }) : "" })) { await talk(D.skip, { ...opt, art: "room", goal: F("NA-aim", { t: S.TICKET }) }); break; }
      // 每天：漲價 → 問一個人 → 賣或等
      const T = S.newTale({ seed, first });
      while (!T.over) {
        const p = S.now(T), up = p - T.price[T.day - 1], left = S.TICKET - p;
        frame({ art: "room", goal: goalText(T), body: `<h1 class="aday">${D.dates[T.day]}</h1><p>${D.days[T.day]}</p>${line(T, T.day)}<p class="aprice">${F("NA-price", { p, up })}</p>`, buttons: btn("a-go", NEW["NA-find"]) });
        sfx("gain"); await click({ "a-go": 1 }); chk();
        const A = S.around(T), gone = T.asked[T.day - 2]?.who;
        frame({ art: "street", goal: goalText(T), body: `<h1 class="aday">${NEW["NA-who"]}</h1>${gone ? `<p class="sm">${F("NA-gone", { w: name(gone) })}</p>` : ""}<div class="awho">${A.map((w) => `<button type="button" id="a-${w}">${face(w, 64)}<b>${name(w)}</b><small>${D.who[w]}</small></button>`).join("")}</div>` });
        const c = S.askOne(T, await click(Object.fromEntries(A.map((w) => ["a-" + w, w])))); chk();
        await talk(D.clues[c.who][c.weak ? "weak" : "good"][c.n].lines, { ...opt, art: D.place[c.who], goal: goalText(T) }); chk();
        const notes = T.asked.slice(-3).map((a) => `<li><i>${D.dates[a.day].replace(/^.* (\d+) 日$/, "$1 日")}</i>${D.clues[a.who][a.weak ? "weak" : "good"][a.n].note}</li>`).join("");
        frame({ art: "room", goal: goalText(T), body: `<h1 class="aday">${NEW["NA-sell"]}</h1><p class="sm">${NEW["NA-heard"]}</p><ul class="anote">${notes}</ul>`, buttons: btn("a-sell", F("NA-take", { p }), left > 0 ? F("NA-short", { n: left }) : left > -S.DEBT ? NEW["NA-enough"] : F("NA-more", { n: -left }), "") + btn("a-wait", NEW["NA-wait"], NEW["NA-wait2"], "") });
        const out = await click({ "a-sell": true, "a-wait": false }); chk(); if (out) { S.sell(T); sfx("out"); } else S.wait(T);
      }
      // 崩盤：不管有沒有賣，都看到那一天
      const e = S.ending(T), say = (L, art, v) => talk(L, { ...opt, art, goal: T.sold ? goalText(T) : art === "home" ? "" : NEW["NA-none"], v });
      if (T.sold) await say(D.sold, "room", { x: T.sold.x });
      sfx("crash"); buzz([40, 60, 40]); await say(D.crash, "empty", { date: D.dates[T.crash] });
      if (!T.sold) await say(D.crashMe, "empty");
      frame({ art: "empty", goal: T.sold ? goalText(T) : NEW["NA-none"], body: `<h1 class="aday">${F("NA-day0", { d: D.dates[T.crash] })}</h1>${line(T, T.crash - 1, T.crash)}<p class="aprice">${T.sold ? F(T.crash - T.sold.day === 1 ? "NA-just" : "NA-early", { x: T.sold.x, k: T.crash - T.sold.day }) : NEW["NA-lost"]}</p>`, buttons: btn("a-go", NEW["NA-on"]) });
      await click({ "a-go": 1 }); chk();
      await say(D.after, "empty");
      const n = T.sold ? Math.abs(T.sold.x - S.TICKET) : 0; let gave = false;
      await say(D.end[e], e === "extra" ? "empty" : "home", { n });
      if (e === "extra") {
        frame({ art: "empty", goal: goalText(T), person: "an", body: `<h1 class="aday">${NEW["NA-give"]}</h1>`, buttons: btn("a-yes", D.choice[0], F("NA-rest", { n: T.sold.x - S.DEBT }), "") + btn("a-no", D.choice[1], "", "") });
        gave = await click({ "a-yes": true, "a-no": false }); chk(); await say(gave ? D.gave : D.kept, "empty");
      }
      // 帶回今天的三句話
      frame({ art: "p0", body: `<h1 class="aday">${NEW["NA-three"]}</h1><p class="sm">${NEW["NA-three2"]}</p><ol class="aasks">${D.asks.map((q) => { const a = T.asked.filter((x) => x.who === q.who); return `<li>${face(q.who, 40)}<div><b>${q.q}</b><p>${a.some((x) => x.weak) ? q.seen : a.length ? q.met : q.none}</p></div></li>`; }).join("")}</ol>`, buttons: btn("a-go", NEW["NA-real"]), cls: "long" });
      sfx("stamp"); await click({ "a-go": 1 }); chk();
      frame({ art: D.era, body: `<h1 class="aday">${NEW["NA-real2"]}</h1>${D.real.map((t) => `<p>${t}</p>`).join("")}<p class="sm">${D.note}</p><button type="button" class="lk" id="a-src">${NEW["NR-src"]}</button>`, buttons: btn("a-again", NEW["NA-again"], NEW["NA-again2"]) + btn("a-home", NEW["NA-home"], "", ""), cls: "long" });
      $("a-src").onclick = () => ask(`<h2>${D.name}</h2>${srcList(D.src, "2026-12-25")}`, [[NEW["NA-ok"], 0]], 0);
      onEnd({ end: e, x: T.sold?.x ?? 0, gave });
      const again = await click({ "a-again": true, "a-home": false }); chk(); if (again) return replay(D); run++; home();
    } catch (err) { if (err !== STOP) throw err; }
  }
  /** 再玩一次：略過開場，直接從第一天開始；崩盤日換一天。 */
  const replay = (D) => play({ ...D, open: [{ art: "room", goal: true, lines: [["yan", NEW["NA-replay"]]] }] }, { seed: `${Date.now()}-${Math.random()}`, first: false });
  return { play, replay };
}

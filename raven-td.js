// 「渡鴉的預言」塔防版的畫面與流程：封面 → 序章 → 地圖 → 每關（開場 → 每年 → 結束）。規則在 raven-td-rules.js，劇本在 raven-td-story.js，毯子在 raven-weave.js。
import * as R from "./raven-td-rules.js?v=202701021437";
import * as U from "./raven-ui.js?v=202701021437";
import * as V from "./raven-weave.js?v=202701021437";
import * as T from "./raven-td-story.js?v=202701021437";
import * as A from "./raven-td-sound.js?v=202701021437";

const { esc } = U, C = R.CFG, $ = (id) => document.getElementById(id), KEY = "sv.raven-td", q = new URLSearchParams(location.search), seedArg = q.has("seed") ? +q.get("seed") : null;
const still = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 1000px)"), fill = (str, v = {}) => str.replace(/\{([^}]+)\}/g, (a, k) => (k in v ? v[k] : a));
// 介面上的字，暫定，等使用者審（清單在 TODO.md）；故事和結語在 raven-td-story.js
const W = {
  title: "渡鴉的預言", hook: "大寒冬會來。哪一年，沒有人知道。", start: "開始", skip: "跳過", tap: "點一下繼續", close: "關閉",
  warn: "教育用途，不構成投資或保險建議", legal1: "數字都是遊戲設定，不代表真實的投資或保單。", legalMore: "看完整說明", legalTitle: "關於渡鴉的預言",
  kind: { reserve: "預備金", invest: "投資", insure: "保險" }, kindRole: { reserve: "擋住意外", invest: "每年生錢，不擋意外", insure: "接住大意外，每年付保費" },
  name: { granary: "糧倉", ice: "冰窖", shed: "工具棚", ranch: "牧場", field: "麥田", ship: "商船", pact: "互助盟約", comp: "賠償金互助", charm: "護身符" },
  real: { granary: "緊急預備金", ice: "定存", shed: "平時保養", ranch: "股票", field: "債券", ship: "押單一檔", pact: "醫療險", comp: "責任險", charm: "小額保險" },
  role: { granary: "修得快，存糧用完要花錢補", ice: "修得慢，存糧每年自己長回來", shed: "意外變小變慢，每年付 {n} 萬", ranch: "每年生 {n} 萬，壞年頭停擺", field: "每年生 {n} 萬，壞年頭剩七成", ship: "每年 {n} 萬的 0～3 倍，看運氣", pact: "接雪原的病倒，每年付 {n} 萬", comp: "接山路的誤傷，每年付 {n} 萬", charm: "接森林 1 件小事，每年付 {n} 萬" }, hotShip: "今年一艘賺 {n} 萬，越來越貴",
  upRole: { granary: "修得快一倍，存糧多一倍", ice: "修得更快，存得更多", ranch: "每年多賺八成", field: "每年多賺八成", ship: "每年多賺八成" },
  fork: { vault: ["大糧窖", "存糧變成三倍"], swift: ["快手倉", "修得快一倍，省兩成的糧"], deep: ["深窖", "存更多，每年長回九成"], gate: ["活門", "修得快將近一倍，省一點糧"], grind: ["磨刀石", "意外再變小"], block: ["路障", "顧得更遠，意外走得更慢"],
    mix: ["混養", "少賺一成，壞年頭還有一半"], focus: ["專養", "多賺四成，壞年頭全停"], rotate: ["輪作", "多賺兩成，壞年頭照收"], wide: ["擴田", "多賺六成，壞年頭剩四成"], fleet: ["船隊", "每年 1～2 倍，不會落空"], far: ["遠航", "可能 0，也可能 5 倍"], more: ["加保", "一年接兩次，保費多五成"], less: ["自付額", "保費剩四分之一，一成自己修"] },
  fill: "補滿存糧", fillRole: "沒補的糧倉，只剩去年用剩的糧", filled: "存糧是滿的", free: "不用錢", easy: "普通", hard: "困難", move: "搬到別處", moveRole: "連糧食一起搬", moving: "點一塊空地，就搬過去。", noRoom: "沒有空地了", early: "年初才能補糧、搬家", saved: "付 {n} 萬", poor: "錢不夠，要 {n} 萬",
  up: "擴建", borrow: "借 {n} 萬", repay: "還 {n} 萬", owe: "欠 {n}", sell: "拆掉", sellRole: "空出這塊地", noMoney: "錢不夠", noReach: "這塊地顧不到{路}",
  teach: { busy: "今年會來的意外，都寫在路口。先看哪條路最忙。", save: "糧倉來不及修？點一下意外，付錢馬上修好。但是比先存糧貴很多。", shift: "忙的路每年不一樣！點糧倉，可以補糧，也可以搬家。", slot: "點這塊空地。", granary: "蓋糧倉，擋住今年的意外。", up: "糧倉可以擴建了，點它看看。", ranch: "新開放：牧場！每年會生錢。", fork: "擴建過的可以再升級。兩種只能選一種。", shed: "新建築：工具棚！蓋在大意外會走的路。", basket: "投資多了兩種：麥田比較穩，商船看運氣。", ice: "新建築：冰窖！糧會自己長回來，但是修得慢。", loan: "錢不夠蓋糧倉？可以先借。沒還的，每年多三成。", deal: "保險塔可以升級了。大事多就加保，想省錢就選自付額。", fair: "商船的價錢，現在一年比一年高。", insure: "這種大意外很難修。新的保險塔能接住它。", price: "東西變貴了，薪水也變多。早點蓋，比較便宜。", idle: "有一年會完全沒薪水，生活費還是要付 {n} 萬。手上要留錢。", goal: "第 {年} 年要付 {n} 萬。付不夠，就拆長屋去抵。", age: "投資放越久，每年生越多。拆掉就從頭算。", cut: "牧場生得多，可是每年被抽走一大半。先比一比麥田。", notes: "手上沒什麼錢，可以先借。兩張借據的利息差很多。", sea: "商船遇到風暴就沒收入，那時薪水也會變少。", retire: "薪水只領到第 {年} 年，之後只能靠存糧和投資。", tide: "薪水每年都不一樣，生活費 {n} 萬卻年年要付。手上要留錢。", craft: "付 {n} 萬學手藝，明年起薪水每年多 {m} 萬。", swing: "今年的投資特別貴。可以先等等，明年再看。", dud: "這座舊牧場，每年要付 {n} 萬修理費。點它看看。", lease: "這次要住 {年} 年。每年付 {n} 萬房租，或一次付 {m} 萬買下。", fog: "起霧了，這條路看不清有幾件。兩邊都要留一點。", rates: "現在每年多還 {n} 成。第 {年} 年起，變成 {m} 成。", kid: "家裡多了孩子，從今年起每年多花 {n} 萬。", climb: "保費每年都會變貴。之後可以改成自付額，比較省。" },
  learn: "付 {n} 萬學手藝，每年多 {m} 萬", own: "付 {n} 萬買下房子，不用再付房租", stay: "還要住 {n} 年", tag: "投資價錢 {n} 倍。", tagSame: "投資價錢照舊。", dud: "快塌的牧場", old: "快塌的", dudRole: "每年生 {n} 萬，卻要付 {m} 萬修理",
  cupAsk: "看看這只金杯！現在不用付，明年起每年只要 {n} 萬。", cupTip: "掛著金杯，鄰居會來幫忙，每年少 {n} 件小意外。", cupYes: "分期：每年 {n} 萬，付 {k} 年", cupCash: "付現：一次 {n} 萬", cupNo: "不買",
  goldTip: "你多了 {n} 萬。", goldAsk: "天上掉下來的錢，不花白不花！換一扇金門吧，長屋馬上多一格。", goldYes: "花掉 {n} 萬", goldNo: "先存起來", fog: "霧裡看不清",
  friend: "老朋友來借錢", lendAsk: "我最近手頭很緊。能不能借我一點？", lendTip: "他會來幫忙，每年少 {n} 件小意外。錢不一定會還。", lendYes: "借 {n} 萬", lendNo: "這次不借",
  pick: "點地圖上的空地來蓋", go: "開始這一年", pause: "暫停", resume: "繼續", speed: "{n} 倍", hp: "糧倉會拉住意外，慢慢修好。", noPromise: "真實投資不保證漲回來。", unsure: "之後會補回多少，沒人知道。",
  loki: "洛基的耳語", whisper: { herd: "牛羊都病了，還留著牧場做什麼？拆了換錢吧！", basket: "什麼都在跌，還等什麼？趁現在全部換成錢吧！", fair: "大家都賺翻了，你還在等什麼？把錢全拿來買商船！", winter: "三個冬天都沒有收入喔。現在拆，至少拿得回一些。", boat: "新船的錢還沒湊齊吧？牛羊快拆了換錢！", flock: "養了這麼多年，一病就全沒了。快拆了吧！", feast: "錢變多了，當然要年年辦宴會！先送你 {n} 萬當禮金。", recipe: "今年交給我 {n} 萬，明年還你兩倍。怎麼賺的？這個不方便說。", recipe2: "看吧，大家都拿到兩倍了！這次把錢全部交給我，明年再還兩倍。", heir: "壞年頭來了，還留著做什麼？全部拆了換錢吧！", slump: "價錢掉成這樣，還會再跌喔！快拆了換錢！", weed: "牛羊都病了，通通拆掉，心裡多輕鬆！", far: "這裡又不是你家，拆了換錢就走吧！", nest: "加薪了，又要添孩子，當然要年年辦宴會！先送你 {n} 萬當禮金。", storm: "霧這麼大，還留著牧場做什麼？拆了換錢吧！", trick: "欠了錢很煩吧？今年交給我 {n} 萬，明年還你兩倍，債就還清了。", dark: "看不見路，也看不見春天。快拆了換錢吧！", crash: "整個市集都在買船，就差你了！把錢全拿來買商船！", last: "這個冬天不會結束了。拆了換錢，至少現在好過一點。" }, bad: { herd: "牛瘟來了，牧場今年不生錢。", basket: "牛瘟來了，牧場暫時不生錢。", fair: "商船又漲價了，市集擠滿了人。", winter: "大寒冬來了，牧場三年不生錢。", boat: "牛瘟來了，牧場暫時不生錢。", flock: "牛瘟來了，牧場今年不生錢。", feast: "薪水變多了，大家都很高興。", recipe: "洛基手上拿著一個小瓶子。", heir: "壞年頭來了，牧場暫時不生錢。", slump: "牛瘟來了，牧場暫時不生錢。", weed: "牛瘟來了，牧場暫時不生錢。", far: "寒冬來了，牧場暫時不生錢。", nest: "薪水變多了，大家都很高興。", storm: "寒冬來了，牧場暫時不生錢。", trick: "洛基聽說你缺錢，又帶著小瓶子來了。", dark: "寒冬來了，牧場暫時不生錢。", crash: "商船又漲價了，市集擠滿了人。", last: "最長的冬天來了，牧場暫時不生錢。" }, lokiYes: "全部拆掉，拿回 {n} 萬", lokiNo: "留著，不賣", lokiBuy: "把 {n} 萬全拿去買", lokiPass: "不跟", feastYes: "好，之後每年花 {n} 萬", feastNo: "不辦，錢存起來", scamYes: "交出 {n} 萬", scamNo: "不交", due: "付 {n} 萬，開始這一年", dueSoon: "第 {年} 年要付 {n} 萬", notes: "看兩張借據", lender: ["村裡的公庫", "霜巨人"], noteB: "{誰}：借 {n} 萬，每年多還 {利}%", noteR: "還{誰} {n} 萬", owes: "欠公庫 {a} 萬・欠霜巨人 {b} 萬", aged: "放第 {n} 年，每年生 {m} 萬", cutRole: "每年生 {n} 萬，被抽走 {c} 萬",
  win: "你守住了長屋！", lose: "長屋沒守住", loseAt: "撐到第 {年} 年", again: "再玩一次", retry: "再來一次", next: "繼續", home: "回地圖", redo: "重來這一關", life: "現實中", pace: "遊戲裡的投資賺得比真實投資快很多。",
  play: "開始第 {n} 關", cont: "繼續第 {n} 關（第 {年} 年）", locked: "守住第 {n} 關就開放", drop: "第 {n} 關玩到一半。開始別關，那一局就不保留。", codex: "圖鑑", set: "設定", lock: "玩到第 {n} 關解鎖", lore: "神話與歷史", term: "理財名詞",
  soundOn: "聲音：開", soundOff: "聲音：關", story: "再看一次序章", wipe: "清除所有進度", wipeAsk: "星星和圖鑑都會清掉，不能復原。", wipeYes: "清除", cancel: "取消",
};

let save, s = null, snap = null, hold = 0, sel = -1, speed = 1, paused = false, floats = [], hov = -1, moving = -1, cell = 3, cols = V.COLS, P = null, mapKey = "", mapLevel = -1;
const L = () => R.rules(s), roadX = (r, y) => R.roadX(s.level, r, y), opened = () => (q.has("all") ? R.LEVELS.length - 1 : save.open);
const faster = () => { speed = (speed % 5) + 1; };  // 1→2→3→4→5 倍，再點回 1 倍
/** 存檔只記年初的樣子：年度中離開，回來從這一年的年初重來。 */
const store = () => { if (s?.phase === "plan") snap = JSON.stringify(s); try { localStorage.setItem(KEY, JSON.stringify({ ...save, s: snap && JSON.parse(snap) })); } catch { /* 存不了就只玩這一次 */ } };
const announce = (x) => { $("live").textContent = x; };
const say = (x, bad, sub) => { const n = $("note"); n.innerHTML = x ? `<span>${esc(x)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>` : ""; n.className = bad ? "bad" : ""; if (x) announce(x + (sub || "")); };
/** 年初：渡鴉的話，下面一行是帳目；還有先講好的大筆支出就一直提醒。 */
const news = () => { const g = L().goal, k = R.tag(s); say(T.raven(s) + (s.tag && R.open(s, "ranch") ? (k === 1 ? W.tagSame : fill(W.tag, { n: k })) : ""), R.plagued(s) || g?.year === s.year, [s.bill, R.renting(s) && fill(W.stay, { n: s.stay - s.year + 1 }), g && s.year < g.year && fill(W.dueSoon, { 年: g.year, n: g.cost })].filter(Boolean).join("・")); };
const btn = (act, label, cls = "b") => `<button class="${cls}" data-act="${act}">${esc(label)}</button>`;

/* ── 抽屜 ── */
function sheet(html, { cls = "", cancel } = {}) {
  const el = $("dlg"); hold++; el.className = cls; el.innerHTML = html;
  const h = el.querySelector("h2"); if (h) { h.id = "dlg-h"; el.setAttribute("aria-labelledby", "dlg-h"); }
  return new Promise((ok) => {
    const done = (act) => { el.onclick = el.oncancel = null; el.close(); hold--; ok(act); };
    el.oncancel = (e) => { e.preventDefault(); if (cancel) done(cancel); };
    el.onclick = (e) => { const b = e.target.closest("[data-act]"); if (b) done(b.dataset.act); else if (e.target === el && cancel && e.clientY < el.getBoundingClientRect().top) done(cancel); };
    el.showModal(); el.scrollTop = 0; el.querySelector("[data-act]")?.focus({ preventScroll: true });
  });
}
const legal = () => sheet(`<h2>${esc(W.legalTitle)}</h2>${T.LEGAL.map((x) => `<p>${esc(x)}</p>`).join("")}<p class="warn">${esc(W.warn)}</p><div class="btns">${btn("x", W.close, "go")}</div>`, { cancel: "x" });

/* ── 封面與故事 ── */
function page(cls) {
  hold++; const el = document.createElement("div"); el.id = "intro"; el.className = cls; $("rv").append(el);
  let pic = "cover"; const draw = () => { const cv = el.querySelector("canvas"); if (cv?.clientWidth) V.scene(cv, pic, U.ICON, wide.matches ? Math.max(100, Math.floor((cv.clientWidth / cv.clientHeight) * 108)) : undefined); };
  addEventListener("resize", draw);
  return { el, show: (name, html) => { pic = name; el.innerHTML = html; draw(); }, close: () => { removeEventListener("resize", draw); el.remove(); hold--; } };
}
function cover() {
  const p = page("cover");
  p.show("cover", `<canvas aria-hidden="true"></canvas><div class="cap"><h2>${esc(W.title)}</h2><p>${esc(W.hook)}</p><p class="warn">${esc(W.warn)}</p><p class="fine">${esc(W.legal1)}</p>${btn("go", W.start, "go")}${btn("more", W.legalMore, "link")}</div>`);
  p.el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { p.el.onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "more") legal(); else if (act === "go") { p.close(); ok(); } }; });
}
/** 一格一格講故事：點任何地方換下一格，可以跳過。 */
function tell(panels) {
  if (!panels.length) return Promise.resolve();
  const p = page("story"); p.el.tabIndex = 0; p.el.setAttribute("role", "button");
  return new Promise((ok) => {
    let i = -1; const done = () => { p.close(); ok(); };
    const next = () => { if (++i >= panels.length) return done(); const [who, text, pic] = panels[i]; if (i) A.play("page");
      p.show(pic, `<canvas aria-hidden="true"></canvas><button class="skip">${esc(W.skip)}</button><div class="cap" data-pic="${pic}"><b class="who">${esc(who)}</b><p>${esc(who ? `「${text}」` : text)}</p><div class="nx"><span aria-hidden="true">${panels.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</span><small>${esc(W.tap)} ▸</small></div></div>`); announce((who ? who + "：" : "") + text); };
    p.el.onclick = (e) => (e.target.closest(".skip") ? done() : next());
    p.el.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(); } else if (e.target === p.el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); } };
    next(); p.el.focus({ preventScroll: true });
  });
}
/** 只講一次的故事。 */
const once = async (id, panels) => { if (save.seen.includes(id)) return; await tell(panels); save.seen.push(id); store(); };

/* ── 峽灣地圖：選關卡。回傳第幾關，resume＝接著玩存檔那一局 ── */
const starText = (n) => "★".repeat(n) + "☆".repeat(3 - n);
function world() {
  hold++; const el = document.createElement("div"), mid = snap && JSON.parse(snap), top = opened(); el.id = "intro"; el.className = "world"; $("rv").append(el);
  const CH = 10, nodes = R.LEVELS.map((_, i) => V.nodesOf(Math.floor(i / CH))[i % CH]); let pick = mid ? mid.level : Math.min(top, save.stars.findIndex((n) => !n) < 0 ? top : save.stars.findIndex((n) => !n));
  let ch = Math.floor(pick / CH);
  el.innerHTML = `<div class="tabs">${T.CHAPTERS.map((x, i) => `<button data-ch="${i}" aria-label="第${T.CN[i]}章　${esc(x)}"><span>第</span>${T.CN[i]}<span>章</span><span class="nm">　${esc(x)}</span>${i * CH > top ? " 🔒" : ""}</button>`).join("")}</div><div class="pic"><div class="land"><canvas aria-hidden="true"></canvas><button class="sign prev"></button><button class="sign next"></button>${T.LEVELS.map((l, i) => `<button class="node${i >= 20 && !(i % 5) ? " flag" : ""}" data-n="${i}" style="left:${nodes[i][0] * 100}%;top:${nodes[i][1] * 100}%"><b>${i > top ? "🔒" : i + 1}</b><span><i>${esc(l.name)}</i><small>${i > top ? "" : starText(save.stars[i])}</small></span></button>`).join("")}</div></div><div class="cap"></div>`;
  const land = el.querySelector(".land"), draw = () => { const cv = land.querySelector("canvas"); if (cv.clientWidth) V.world(cv, top - ch * CH, save.stars[ch * CH + CH - 1] > 0, ch, wide.matches && ch < T.CHAPTERS.length - 1); };
  const isMid = () => mid?.level === pick && (!R.LEVELS[pick].easy || mid.hard === !!save.mode);
  const card = () => { const l = T.LEVELS[pick], lock = pick > top, go = isMid(), mode = (hard, w, n) => `<button data-act="${hard ? "hard" : "easy"}" aria-pressed="${!!save.mode === hard}" aria-label="${w}，${n} 顆星">${w}　${starText(n)}</button>`;
    el.querySelectorAll(".tabs button").forEach((b, i) => b.setAttribute("aria-pressed", i === ch)); land.querySelectorAll(".sign").forEach((b, i) => { const to = ch + (i ? 1 : -1), x = T.CHAPTERS[to]; b.hidden = !x; if (!x) return; b.dataset.to = to; b.textContent = `${to * CH > top ? "🔒 " : ""}${x}`; b.setAttribute("aria-label", `第${T.CN[to]}章　${x}`); });
    land.querySelectorAll(".node").forEach((b, i) => { b.hidden = Math.floor(i / CH) !== ch; b.classList.toggle("sel", i === pick); b.classList.toggle("lock", i > top); b.setAttribute("aria-label", `第 ${i + 1} 關 ${T.LEVELS[i].name}，${i > top ? fill(W.locked, { n: i }) : `${save.stars[i]} 顆星`}`); });
    el.querySelector(".cap").innerHTML = `<small class="ttl">★ ${save.stars.reduce((a, b) => a + b)}／${3 * R.LEVELS.length}</small><h2>第 ${pick + 1} 關　${esc(l.name)}</h2><p>${esc(l.news)}</p><p class="fine">${mid && !go && !lock ? esc(fill(W.drop, { n: mid.level + 1 })) : `${R.LEVELS[pick].years} 個冬天・${esc(l.goal)}`}</p>
      ${R.LEVELS[pick].easy ? `<div class="mode">${mode(false, W.easy, save.stars[pick])}${mode(true, W.hard, save.hard[pick])}</div>` : ""}<button class="go" data-act="go" ${lock ? "disabled" : ""}>${esc(lock ? fill(W.locked, { n: pick }) : go ? fill(W.cont, { n: pick + 1, 年: mid.year }) : fill(W.play, { n: pick + 1 }))}</button><div class="two">${btn("codex", W.codex)}${btn("set", W.set)}</div>`; };
  // 換章：整張織毯像長卷一樣橫著捲過去；舊的那張先留一份影像，捲完就拿掉
  const turn = (to) => {
    const dir = Math.sign(to - ch), old = still.matches ? null : land.cloneNode(true); el.querySelector(".ghost")?.remove(); land.getAnimations().forEach((a) => a.cancel());
    if (old) { old.classList.add("ghost"); old.inert = true; old.querySelectorAll("button").forEach((b) => { delete b.dataset.n; delete b.dataset.to; }); old.querySelector("canvas").getContext("2d").drawImage(land.querySelector("canvas"), 0, 0); }
    ch = to; pick = Math.max(ch * CH, Math.min(top, ch * CH + CH - 1)); A.play("page"); card(); draw(); if (!old) return;
    const opt = { duration: 700, easing: "cubic-bezier(.45,0,.2,1)" }; land.before(old);
    old.animate([{ transform: "none" }, { transform: `translateX(${-100 * dir}%)` }], opt).onfinish = () => old.remove(); land.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: "none" }], opt);
  };
  addEventListener("resize", draw); card(); draw(); el.querySelector(".go").focus({ preventScroll: true });
  return new Promise((ok) => { el.onclick = async (e) => { const n = e.target.closest(".node"), tab = e.target.closest("[data-ch]"), sign = e.target.closest("[data-to]"), act = e.target.closest("[data-act]")?.dataset.act; if (n) { pick = +n.dataset.n; card(); announce(el.querySelector(".cap").innerText); }
    if (tab && +tab.dataset.ch !== ch) turn(+tab.dataset.ch);
    if (sign) { turn(+sign.dataset.to); el.querySelector(`[data-ch="${ch}"]`).focus({ preventScroll: true }); }
    if (act === "easy" || act === "hard") { save.mode = act === "hard"; store(); card(); el.querySelector(`[data-act="${act}"]`).focus({ preventScroll: true }); }
    if (act === "codex") await codex(); if (act === "set") await settings();
    if (act === "go") { removeEventListener("resize", draw); el.remove(); hold--; ok({ level: pick, resume: isMid() }); } }; });
}
function codex() {
  const got = opened() + 1, part = (lore) => `<h3>${esc(lore ? W.lore : W.term)}</h3>${T.CODEX.filter((c) => !!c.lore === lore).map((c) => (c.at > got ? `<p class="fine lockd">🔒 ${esc(fill(W.lock, { n: c.at }))}</p>` : `<details><summary>${esc(c.t)}<small>${esc(c.g)}</small></summary><p>${esc(c.x)}</p></details>`)).join("")}`;
  return sheet(`<h2>${esc(W.codex)}</h2>${part(false)}${part(true)}<div class="btns">${btn("x", W.close, "go")}</div>`, { cancel: "x", cls: "codex" });
}
async function settings() {
  for (;;) {
    const act = await sheet(`<h2>${esc(W.set)}</h2><div class="btns">${btn("sound", save.sound ? W.soundOn : W.soundOff)}${btn("story", W.story)}${btn("legal", W.legalMore)}${btn("wipe", W.wipe)}${btn("x", W.close, "go")}</div>`, { cancel: "x" });
    if (act === "sound") { save.sound = !save.sound; A.setSound(save.sound); store(); A.play("go"); }
    if (act === "story") { const el = $("intro"); if (el) { el.id = ""; el.hidden = true; } await tell(T.PROLOGUE); if (el) { el.id = "intro"; el.hidden = false; } } if (act === "legal") await legal();
    if (act === "wipe" && (await sheet(`<h2>${esc(W.wipe)}？</h2><p>${esc(W.wipeAsk)}</p><div class="btns two">${btn("x", W.cancel)}${btn("yes", W.wipeYes, "b red")}</div>`, { cancel: "x" })) === "yes") { localStorage.removeItem(KEY); location.reload(); return; }
    if (act === "x") return;
  }
}

/* ── 教學：聚光燈，每台裝置每一步只教一次 ── */
/** target() 回傳要亮的元素；must＝一定要按到亮的地方才過，其他點一下就過。 */
function teach(id, target, must, v) {
  const text = fill(W.teach[id], v);
  if (save.taught.includes(id) || !target()) return Promise.resolve();
  hold++; const el = document.createElement("div"); el.id = "spot"; el.dataset.k = id;
  el.innerHTML = `<div class="dark"></div><div class="ring"></div><div class="tip">${esc(text)}${must ? "" : `<small>${esc(W.tap)} ▸</small>`}</div><i class="arrow"></i>`;
  document.body.append(el); announce(text);
  const q = (x) => el.querySelector(x), px = (e, o) => { for (const k in o) e.style[k] = o[k] + "px"; };
  const place = () => {
    const x = target(); if (!x) return; const g = x.getBoundingClientRect(), rv = $("rv").getBoundingClientRect(), l = g.left - 5, r = g.right + 5, t = g.top - 5, b = g.bottom + 5;
    q(".dark").style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`;
    px(q(".ring"), { left: l, top: t, width: r - l, height: b - t }); const tip = q(".tip"), w = Math.min(398, rv.width - 32); px(tip, { left: Math.max(rv.left + 16, Math.min(rv.right - 16 - w, (l + r - w) / 2)), width: w });
    const up = t - tip.offsetHeight - 20 > rv.top; px(tip, { top: up ? t - tip.offsetHeight - 18 : b + 18 });
    q(".arrow").className = "arrow " + (up ? "down" : "up"); px(q(".arrow"), { left: Math.max(rv.left + 34, Math.min(rv.right - 34, (l + r) / 2)) - 12, top: up ? t - 19 : b + 5 });
  };
  return new Promise((ok) => {
    const done = () => { save.taught.push(id); store(); el.remove(); removeEventListener("resize", place); removeEventListener("keydown", key, true); removeEventListener("click", tap, true); hold--; setTimeout(ok); };  // 晚一拍：讓這一下點擊先做完它的事
    const tap = (e) => { if (!must || target()?.contains(e.target)) done(); };
    const key = (e) => { if (!must && ["Enter", " ", "Escape"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); done(); } };
    place(); if (must) target().focus({ preventScroll: true }); addEventListener("resize", place); addEventListener("keydown", key, true); addEventListener("click", tap, true);
  });
}

/* ── 地圖 ── */
const pt = (r, y) => [(roadX(r, y) * cols / V.COLS + 0.5) * cell, V.tdY(y, P) * cell], at = (i) => [Math.round(L().slots[i][0] * cols / V.COLS) * cell, V.tdY(L().slots[i][1], P) * cell];
/** 空地 i 顧得到哪幾條路（第幾條）；type 是保險塔時只看它管的那一條。 */
const reach = (i, type) => L().roads.flatMap((r, n) => { for (let y = 0; y < 100; y += 4) if (R.sees(s.level, i, n, y, type, s.slots[i]?.fork)) return [n]; return []; });
/** 二選一選了第幾個（0＝還沒選）。 */
const forkNo = (b) => (b.fork ? Object.keys(C[b.type].forks).indexOf(b.fork) + 1 : 0), label = (b) => (b.dud ? W.old : b.fork ? W.fork[b.fork][0] + "・" : b.tier ? "擴建的" : "") + W.name[b.type];
function drawMap() {
  const el = $("map"), W0 = el.clientWidth;
  // 桌面：格子放大到直的約 130 列，橫的多出來的格子讓路攤開
  cols = wide.matches ? Math.max(V.COLS, Math.floor(W0 / (el.clientHeight / 130))) : V.COLS; cell = W0 / cols; const rows = Math.floor(el.clientHeight / cell), l = L(), sick = (b) => R.plagued(s) && (R.fair(s) ? b.type === "ship" : R.struck(s, b.type) && (b.type === "ranch" ? !R.stat(b, "bad") : b.type === "ship" && !!l.bad.hits));
  if (mapLevel !== s.level) {
    mapLevel = s.level; mapKey = "";
    el.innerHTML = `<canvas role="img" aria-label="${l.roads.length} 條路通到長屋，路邊有 ${l.slots.length} 塊空地"></canvas><svg id="fx" aria-hidden="true"></svg>${l.roads.map((r, i) => `<div class="road" data-r="${i}" style="left:${((r.pts[0][0] + 0.5) / V.COLS) * 100}%"></div>`).join("")}${l.slots.map((_, i) => `<button class="slot" data-i="${i}"></button>`).join("")}`;
    el.onclick = (e) => { const b = e.target.closest(".slot"); if (e.target.closest("#pop")) return;
      if (moving >= 0) { const i = moving; moving = -1; el.classList.remove("moving"); if (b && R.move(s, i, +b.dataset.i)) { A.play("granary"); store(); } news(); draw(); return; }
      if (!b && sel < 0 && paySave(e)) return; if (b && +b.dataset.i !== sel) openPop(+b.dataset.i); else closePop(); };
    el.onpointerover = el.onpointerout = (e) => { if (e.pointerType !== "mouse") return; const b = e.type === "pointerover" && e.target.closest(".slot"); hov = b ? +b.dataset.i : -1; drawFx(); };
  }
  const snow = R.winter(s) > 0, built = s.slots.map((b) => b && { type: b.type, tier: b.tier, fork: forkNo(b), sick: b.dud || sick(b) }), key = [W0, cols, rows, snow, JSON.stringify(built)].join();
  if (key !== mapKey) {
    mapKey = key; P = V.tdPlan(rows); V.weave(el.querySelector("canvas"), V.tdMap(rows, { roads: l.roads.map((r, i) => ({ k: r.k, x: (y) => roadX(i, y) })), slots: l.slots, built, snow, roof: { pact: C.pact.on, comp: C.comp.on, charm: C.charm.on } }, cols)); el.querySelectorAll(".road").forEach((b) => { b.style.top = wide.matches ? 7 * cell + 4 + "px" : ""; });
    el.querySelectorAll(".slot").forEach((b, i) => { const [x, y] = at(i), w = Math.max(44, 16 * cell), o = s.slots[i]; b.toggleAttribute("data-e", !o); Object.assign(b.style, { left: x - w / 2 + "px", top: y - w / 2 + "px", width: w + "px", height: w + "px" });
      b.setAttribute("aria-label", `${o ? label(o) : "空地"} ${i + 1}，顧得到${reach(i, o?.type).map((r) => l.roads[r].name).join("、")}`); });
  }
}
/** 點路上的意外：付現金馬上修好。手指粗、意外會動，所以找 36px 內最近的一件。 */
function paySave(e) {
  if (s.phase !== "run") return false; const m = $("map").getBoundingClientRect(), [x, y] = [e.clientX - m.left, e.clientY - m.top];
  const hit = s.foes.map((f, i) => { if (f.state !== "walk") return [99, i]; const [a, b] = pt(f.road, f.y); return [Math.hypot(a - x, b - y), i]; }).sort((a, b) => a[0] - b[0])[0]; if (!hit || hit[0] > 36 * Math.max(1, cell / 3.6)) return false;
  const i = hit[1], n = R.saveCost(s, i), [a, b] = pt(s.foes[i].road, s.foes[i].y); if (R.save(s, i)) { float(a, b, fill(W.saved, { n }), V.YARN.y); A.play("fixed"); } else float(a, b, fill(W.poor, { n }), "#F08A72");
  draw(); return true;
}
/** 渡鴉的預告：每條路還有幾件意外沒來。 */
function drawRoads() {
  document.querySelectorAll(".road").forEach((el, r) => { const w = s.foes.filter((f) => f.road === r && f.state === "wait"), n = w.filter((f) => !f.big).length, big = w.length - n, dim = R.hidden(s, r) && s.foes.some((f) => f.state === "wait");  // 起霧的路不說有幾件，也不說還剩幾件
    const h = `<span style="border-bottom:3px solid ${V.YARN[V.ROAD_C[L().roads[r].k]]}">${L().roads[r].name}</span><div>${dim ? `<b aria-label="${W.fog}">？</b>` : n || (L().fog && !big && s.phase === "plan" && s.year >= L().fog.from) ? `<b>${n} 件</b>` : ""}${big && !dim ? `<b class="big">大 ${big}</b>` : ""}</div>`; if (el.innerHTML !== h && el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } });
}
function drawFx() {
  let h = ""; const look = sel >= 0 ? sel : hov, z = wide.matches ? Math.max(1, cell / 3.6) : 1;  // z：桌面的格子大，意外也跟著放大
  if (look >= 0) for (const r of reach(look, s.slots[look]?.type)) { let seg = []; for (let y = 0; y <= 100; y += 2) { const on = R.sees(s.level, look, r, y, s.slots[look]?.type, s.slots[look]?.fork); if (on) seg.push(pt(r, y).map((v) => v.toFixed(1)).join(" ")); if ((!on || y === 100) && seg.length > 1) h += `<path class="reach" d="M${seg.join("L")}"/>`; if (!on) seg = []; } }
  s.slots.forEach((b, i) => { if (!b || C[b.type].kind === "invest") return; const [x, y] = at(i), w = 15 * cell, grain = R.full(b) > 0, k = grain ? b.stock / R.full(b) : b.left / R.stat(b, "times");
    h += `<path d="M${x - w / 2} ${y + 9.5 * cell}h${w}" stroke="#0B101B" stroke-width="7"/><path d="M${x - w / 2} ${y + 9.5 * cell}h${w * k}" stroke="${grain ? V.YARN.y : V.YARN.b}" stroke-width="5"/>`;
    if (b.on >= 0 && s.phase === "run" && s.foes[b.on]?.state === "walk") { const f = s.foes[b.on], [a, c] = pt(f.road, f.y), t = still.matches ? 0 : Math.sin(performance.now() / 90) * 8; h += `<path class="yarn" d="M${x} ${y}Q${(x + a) / 2 + t} ${(y + c) / 2 - 12 + t} ${a} ${c}"/>`; } });
  s.foes.forEach((f, i) => { if (f.state !== "walk") return; const [x, y] = pt(f.road, f.y); h += `<g data-f="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((f.big ? 1.15 : 0.78) * z).toFixed(2)})">${f.big ? `<path d="M-24 -22H24V22H-24Z" fill="${V.YARN.r}"/>` : ""}${U.token(L().roads[f.road][f.big ? "big" : "small"], `${R.saveCost(s, i)} 萬`)}</g>`; });
  const now = performance.now(); floats = floats.filter((f) => f.till > now); for (const f of floats) { const k = (f.till - now) / 1100; h += `<text class="float" x="${Math.max(44, Math.min($("map").clientWidth - 44, f.x))}" y="${f.y - (still.matches ? 14 : (1 - k) * 28)}" fill="${f.c}" opacity="${Math.min(1, k * 2)}">${esc(f.t)}</text>`; }
  $("fx").innerHTML = h;
}
const float = (x, y, t, c) => floats.push({ x, y, t, c, till: performance.now() + 1100 });
function drawPanel() {
  $("year").innerHTML = `第 ${s.year} 年／${L().years}<small>　${esc(T.LEVELS[s.level].name)}</small>`;
  const run = s.phase !== "plan", loan = L().loan, due = R.goalDue(s), owe = s.debt + (s.soft || 0), key = [owe, s.money, s.house, run, paused, speed].join(); if ($("panel").dataset.k === key) return; $("panel").dataset.k = key;
  $("panel").innerHTML = `<div class="bar"><span>錢<b id="money">${s.money} 萬</b>${owe ? `<i class="owe">${fill(W.owe, { n: owe })}</i>` : ""}</span><span class="${s.house < C.house / 2 ? "low" : ""}" role="img" aria-label="長屋還有 ${s.house} 格，共 ${C.house} 格">長屋<span class="pips">${Array.from({ length: C.house }, (_, i) => `<i class="${i < s.house ? "" : "off"}"></i>`).join("")}</span></span></div>
    ${run ? `<div class="ctl"><button class="b" data-act="pause">${paused ? "▶ " + W.resume : "⏸ " + W.pause}</button><button class="b" data-act="fast" aria-label="速度 ${speed} 倍，點一下換下一段">▶▶ ${fill(W.speed, { n: speed })}</button></div>` : (L().learn && !s.skill ? `<div class="ctl loan"><button class="b both" data-act="learn" ${R.canLearn(s) ? "" : "disabled"}>${fill(W.learn, { n: L().learn.cost, m: L().learn.add })}</button></div>` : "") + (R.renting(s) ? `<div class="ctl loan"><button class="b both" data-act="own" ${R.canOwn(s) ? "" : "disabled"}>${fill(W.own, { n: L().rent.buy })}</button></div>` : "") + (L().cheap ? `<div class="ctl loan"><button class="b both" data-act="notes">${W.notes}</button></div>` : loan ? `<div class="ctl loan"><button class="b" data-act="borrow" ${R.canBorrow(s) ? "" : "disabled"}>${fill(W.borrow, { n: loan.lot })}</button><button class="b" data-act="repay" ${s.debt && s.money ? "" : "disabled"}>${fill(W.repay, { n: Math.min(loan.lot, s.debt || loan.lot, s.money || loan.lot) })}</button></div>` : "") + btn("go", due ? fill(W.due, { n: due }) : W.go, "go")}`;
}
/** 兩張借據：借和還都在這裡，利息並排看。 */
async function notes() {
  for (;;) {
    const l = L(), b = (act, k, who) => { const n = act === "borrow" ? l[k || "loan"].lot : Math.min(5, (k ? s.soft : s.debt) || 0, s.money), on = act === "borrow" ? R.canBorrow(s, k) : n > 0; return `<button class="b" data-act="${act}-${k || ""}" ${on ? "" : "disabled"}>${esc(fill(act === "borrow" ? W.noteB : W.noteR, { 誰: who, n: n || 5, 利: Math.round(l[k || "loan"].rate * 100) }))}</button>`; };
    const act = await sheet(`<h2>${esc(W.lender.join("、"))}</h2><p>${esc(fill(W.owes, { a: s.soft || 0, b: s.debt }))}</p><div class="btns">${b("borrow", "cheap", W.lender[0])}${b("borrow", "", W.lender[1])}${b("repay", "cheap", W.lender[0])}${b("repay", "", W.lender[1])}${btn("x", W.close, "go")}</div>`, { cancel: "x" });
    if (act === "x") return; const [f, k] = act.split("-"); R[f](s, k || undefined); A.play("page"); store(); drawPanel();
  }
}
const draw = () => { drawMap(); drawRoads(); drawFx(); drawPanel(); };

/* ── 蓋東西：選單開著時遊戲停住 ── */
function closePop() { if (sel < 0) return; const i = sel; sel = -1; hold--; $("pop")?.remove(); document.querySelector(".slot.sel")?.classList.remove("sel"); draw(); document.querySelector(`.slot[data-i="${i}"]`)?.focus({ preventScroll: true }); }
function openPop(i) {
  if (s.phase === "over" || s.phase === "done") return; if (sel >= 0) closePop(); sel = i; hold++; draw();
  const b = s.slots[i], plan = s.phase === "plan", row = (act, name, price, role, on, why = W.noMoney) => `<button data-b="${act}" ${on ? "" : "disabled"}><span>${esc(name)}</span><em>${esc(price)}</em><small>${esc(on ? role : why)}</small></button>`;
  const amount = (t) => (C[t].kind === "invest" ? Math.round(C[t].pay * (L().boost?.[t] || 1) * (L().price || 1) ** (s.year - 1) * (t === "ship" && R.fair(s) && s.year < s.cold ? R.fair(s).pay : 1)) : C[t].fee && R.fee(s, { type: t })), item = (t) => row(t, `${W.name[t]}（${W.real[t]}）`, R.cost(s, t) + " 萬", fill(t === "ship" && R.fair(s) && s.year < s.cold ? W.hotShip : L().cut?.[t] ? W.cutRole : W.role[t], { n: amount(t), c: Math.round(amount(t) * (L().cut?.[t] || 0)) }), reach(i, t).length && R.canBuild(s, i, t), reach(i, t).length ? W.noMoney : fill(W.noReach, { 路: R.PLACE[C[t].on]?.name }));
  // 空地：種類少就直接列；多了先選預備金、投資或保險
  const types = R.TYPES.filter((t) => R.open(s, t)), kinds = R.KINDS.map((k) => [k, types.filter((t) => C[t].kind === k)]).filter(([, l]) => l.length), shop = () => (types.length < 4 ? types.map(item) : kinds.map(([k, l]) => (l.length === 1 ? item(l[0]) : row("kind-" + k, W.kind[k], "▸", W.kindRole[k], true)))).join("");
  const own = () => { const fc = R.fillCost(s, i), rows = []; if (b.type === "granary") rows.push(row("fill", W.fill, fc ? fc + " 萬" : "", W.fillRole, plan && fc && s.money >= fc, !plan ? W.early : fc ? W.noMoney : W.filled));
    if (R.movable(b)) rows.push(row("move", W.move, L().move ? L().move + " 萬" : W.free, b.type === "granary" ? W.moveRole : "", R.canMove(s, i) && s.slots.includes(null), !plan ? W.early : s.slots.includes(null) ? W.noMoney : W.noRoom));
    for (const u of R.ups(s, i)) rows.push(row(u, u === "up" ? W.up : W.fork[u][0], R.upCost(s, i, u) + " 萬", u === "up" ? W.upRole[b.type] : W.fork[u][1], R.canUp(s, i, u)));
    if (b.type !== "granary") rows.push(row("sell", `${W.sell}${b.dud ? W.dud : W.name[b.type]}`, `+${R.refund(s, i)} 萬`, W.sellRole, true)); return rows.join(""); };
  const el = document.createElement("div"); el.id = "pop"; el.innerHTML = b ? `<p>${esc(label(b))}${b.dud ? `<br>${esc(fill(W.dudRole, { n: L().dud.pay, m: L().dud.fee }))}` : `（${esc(W.real[b.type])}）`}${L().age && C[b.type].kind === "invest" && !b.dud ? `<br>${esc(fill(W.aged, { n: (b.age || 0) + 1, m: Math.round(R.stat(b, "pay") * (1 + L().age * (b.age || 0))) }))}` : ""}</p>${own()}` : shop();
  $(wide.matches ? "shop" : "map").append(el); const place = () => { const [x, y] = at(i), m = $("map"), r = Math.max(22, 8 * cell) + 14, h = el.offsetHeight, above = y - r - h;
  if (!wide.matches) { el.style.left = Math.max(4, Math.min(m.clientWidth - el.offsetWidth - 4, x - el.offsetWidth / 2)) + "px"; el.style.top = (above >= 2 && y > m.clientHeight / 2 || y + r + h > innerHeight - m.getBoundingClientRect().top - 4 ? above : y + r) + "px";  /* 矮螢幕放不下時蓋到下面的按鈕區，不壓住選的空地 */ } }; place();
  document.querySelector(`.slot[data-i="${i}"]`).classList.add("sel"); el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  el.onclick = (e) => { const act = e.target.closest("button:not(:disabled)")?.dataset.b; if (!act) return;
    if (act.startsWith("kind-")) { e.stopPropagation(); el.innerHTML = kinds.find(([k]) => k === act.slice(5))[1].map(item).join(""); place(); el.querySelector("button:not(:disabled)")?.focus({ preventScroll: true }); return; }  // 再選一次；不讓地圖收到這一下，否則會把選單關掉
    if (act === "move") { closePop(); moving = i; $("map").classList.add("moving"); say(W.moving); e.stopPropagation(); return; }
    if (act === "fill") R.fill(s, i); else if (act === "sell") R.sell(s, i); else if (C[act]) R.build(s, i, act); else R.upgrade(s, i, act); A.play(act === "sell" || act === "ranch" ? act : act === "fill" || act === "granary" || act === "ice" || act === "field" ? "granary" : C[act] ? "insure" : "up"); store(); closePop(); };
}

/* ── 一年 ── */
const busiest = () => { const n = L().roads.map((_, r) => s.foes.filter((f) => f.road === r).length); return document.querySelector(`.road[data-r="${n.indexOf(Math.max(...n))}"] div`); };
async function planYear() {
  const l = L(), w = R.winter(s), n = R.of(s, "invest").filter((i) => !s.slots[i].dud).length, hot = R.fair(s); floats = []; draw();
  if (w && l.id === "winter" && s.told !== s.year) { A.play("cold"); await tell(T.WINTER[w - 1]); s.told = s.year; store(); }
  if (R.lendYear(s)) {
    const { ask, help } = l.lend, act = await sheet(`<h2>${esc(W.friend)}</h2><p class="q">「${esc(W.lendAsk)}」</p><p>${esc(fill(W.lendTip, { n: help }))}</p><div class="btns">${ask.map((n, k) => `<button class="b" data-act="lend${k}" ${s.money >= n ? "" : "disabled"}>${esc(fill(W.lendYes, { n }))}</button>`).join("")}${btn("lend-1", W.lendNo)}</div>`, { cls: "lend" });
    R.lend(s, +act.slice(4)); A.play("page"); store(); draw();
  }
  if (R.lokiYear(s) && (l.plan || l.gold) && s.asked !== s.year) {
    s.asked = s.year; A.play("loki"); const p = l.plan, n = p ? p.each : Math.min(s.money, l.gold.sum);
    const act = await sheet(`<h2>${esc(W.loki)}</h2><p class="q">「${esc(fill(p ? W.cupAsk : W.goldAsk, { n }))}」</p><p>${esc(fill(p ? W.cupTip : W.goldTip, { n: p ? p.help : l.gold.sum }))}</p><div class="btns">${btn("yes", fill(p ? W.cupYes : W.goldYes, { n, k: R.planLeft(s) }))}${p ? `<button class="b" data-act="cash" ${R.canCup(s) ? "" : "disabled"}>${esc(fill(W.cupCash, { n: p.price }))}</button>` : ""}${btn("no", p ? W.cupNo : W.goldNo)}</div>`, { cls: "loki" });
    if (act === "yes") R.lokiYes(s); if (act === "cash") R.cup(s); store(); draw();
  } else if (R.lokiYear(s) && (l.feast || l.scam) && s.asked !== s.year && (l.feast || s.money > 0)) {
    s.asked = s.year; A.play("loki"); const f = l.feast, again = l.scam && s.year > l.scam.year, n = f ? f.gift : R.scamAsk(s);
    const act = await sheet(`<h2>${esc(W.loki)}</h2><p>${esc(W.bad[l.id])}</p><p class="q">「${esc(fill(W.whisper[again ? "recipe2" : l.id], { n }))}」</p><div class="btns">${btn("yes", fill(f ? W.feastYes : W.scamYes, { n: f ? f.cost : n }))}${btn("no", f ? W.feastNo : W.scamNo)}</div>`, { cls: "loki" });
    if (act === "yes") R.lokiYes(s); store(); draw();
  } else if (R.lokiYear(s) && !l.feast && !l.scam && s.asked !== s.year && (hot ? s.money >= R.cost(s, "ship") && s.slots.includes(null) : n)) {
    s.asked = s.year; A.play("loki"); const got = hot ? s.money : R.of(s, "invest").reduce((a, i) => a + R.refund(s, i), 0);
    const act = await sheet(`<h2>${esc(W.loki)}</h2><p>${esc(W.bad[l.id] + (hot ? "" : W.unsure))}</p><p class="q">「${esc(W.whisper[l.id])}」</p><div class="btns">${btn("yes", fill(hot ? W.lokiBuy : W.lokiYes, { n: got }))}${btn("no", hot ? W.lokiPass : W.lokiNo)}</div>`, { cls: "loki" });
    if (act === "yes") (hot ? R.lokiBuy : R.lokiSell)(s); store(); draw();
  }
  const first = s.foes[0].road ? 2 : 0, slot = (i) => () => document.querySelector(`.slot[data-i="${i}"]`), empty = s.slots.indexOf(null), gran = s.slots.findIndex((b) => b?.type === "granary" && !b.tier), find = (f) => s.slots.findIndex((b, i) => b && f(b, i));
  if (l.id === "home" && s.year === 1 && !s.slots.some(Boolean)) { await teach("busy", () => busiest()); await teach("slot", slot(first), true); if (!save.taught.includes("granary") && sel === first) await teach("granary", () => document.querySelector('#pop [data-b="granary"]'), true); }
  if (s.year === 2 && l.id === "home" && gran >= 0) await teach("shift", slot(gran), true);
  if (s.year === 3 && l.id === "home" && gran >= 0) await teach("up", slot(gran), true);
  if (l.id === "herd" && s.year === l.from.ranch && empty >= 0) await teach("ranch", slot(empty));
  if (l.id === "herd" && s.year >= l.from.fork) { const i = find((b, i) => R.ups(s, i).length === 2); if (i >= 0) await teach("fork", slot(i)); }
  const one = { roof: ["shed", 1, () => document.querySelector(".road .big") || document.querySelector('.road[data-r="1"]')], basket: ["basket", 1, slot(empty)], wolf: ["ice", 1, slot(empty)], debt: ["loan", 1, () => document.querySelector('[data-act="borrow"]')], deal: ["deal", l.from.deal, () => slot(find((b) => C[b.type].kind === "insure"))() || document.querySelector(".road .big")], fair: ["fair", 1, slot(empty)],
    idle: ["idle", 1, () => $("money"), { n: l.bad?.live }], boat: ["goal", 1, () => $("note"), { 年: l.goal?.year, n: l.goal?.cost }], flock: ["age", 1, slot(empty)], cut: ["cut", 1, slot(empty)], notes: ["notes", 1, () => document.querySelector('[data-act="notes"]')], sea: ["sea", 1, slot(empty)], rest: ["retire", 1, () => $("money"), { 年: l.retire - 1 }],
    tide: ["tide", 2, () => $("money"), { n: l.live?.each }], craft: ["craft", 1, () => document.querySelector('[data-act="learn"]'), { n: l.learn?.cost, m: l.learn?.add }], swing: ["swing", 1, slot(empty)], dud: ["dud", 1, slot(0), { n: l.dud?.fee }], lease: ["lease", 1, () => document.querySelector('[data-act="own"]'), { 年: s.stay, n: l.rent?.each, m: l.rent?.buy }],
    fog: ["fog", l.fog?.from, () => document.querySelector(`.road[data-r="${l.roads.findIndex((_, r) => R.hidden(s, r))}"]`)], rates: ["rates", 1, () => document.querySelector('[data-act="borrow"]'), { 年: l.rise?.year, n: l.loan?.rate * 10, m: l.rise?.rate * 10 }], baby: ["kid", l.kid?.year, () => $("money"), { n: l.kid?.each }], climb: ["climb", 1, slot(empty)] }[l.id];
  if (one && s.year === one[1]) await teach(one[0], one[2], false, one[3]);
  if (l.id === "pact" && s.year >= l.from.pact && document.querySelector(".road .big")) await teach("insure", () => document.querySelector(".road .big"));
  if (l.id === "wolf" && s.year === 2) await teach("price", () => $("money"));
}
const runYear = () => new Promise((ok) => {
  store(); A.play("go");
  const short = R.start(s); paused = false; say(short ? `錢不夠付，長屋被拆走 ${short} 格。` : s.level === 0 && s.year === 1 && s.had.granary ? W.hp : "", short > 0); if (s.phase !== "plan") moving = -1; $("map").classList.remove("moving"); draw(); let prev = 0, acc = 0;
  const tick = (now) => {
    const dt = Math.min(100, now - (prev || now)) / 1000; prev = now;
    if (!hold && !paused) acc += dt * speed;
    while (acc >= 0.05 && s.phase === "run") { acc -= 0.05; for (const e of R.step(s, 0.05)) happen(e); }
    drawRoads(); drawFx(); drawPanel(); if (!hold && !save.taught.includes("save")) { const i = s.foes.findIndex((f) => f.state === "walk" && f.y > 9); if (i >= 0) teach("save", () => document.querySelector(`[data-f="${i}"]`)); }
    if (s.phase === "run") requestAnimationFrame(tick); else { closePop(); setTimeout(ok, 700); }
  };
  requestAnimationFrame(tick);
});
function happen(e) {
  if (e.k !== "yearEnd" && e.k !== "over") A.play(e.k); const f = s.foes[e.i]; if (f) { const [x, y] = pt(f.road, Math.min(96, f.y));
    if (e.k === "fixed") float(x, y, "修好了", V.YARN.y);
    if (e.k === "covered") { float(x, Math.max(y, V.tdY(12, P) * cell), e.d ? "保險接了大半" : "保險接住了", V.YARN.b); say(`${W.name[s.slots[e.n].type]}接住了${L().roads[f.road][f.big ? "big" : "small"]}${e.d ? "的大半，剩下自己修" : ""}。${s.slots[e.n].left ? "" : "今年的額度用完了。"}`); }
    if (e.k === "leak") { float(x, y, `長屋 −${e.d}`, "#F08A72"); say(`${L().roads[f.road][f.big ? "big" : "small"]}走進長屋，少了 ${e.d} 格。`, true); } }
  if (e.k === "debt") say(`債沒還清，長屋被拆走 ${e.d} 格。`, true);
  if (e.k === "empty") { const [x, y] = at(e.n); float(x, y - 20, "存糧用完", "#F08A72"); }
}

/* ── 結束：只講最要緊的一件 ── */
/** 回傳 "again"（重玩這關）或 "map"。 */
async function finish() {
  const n = R.stars(s), lv = s.level, [what, life] = T.lesson(s), first = !save.stars[lv]; snap = null; A.play(n ? "win" : "lose");
  save.records.push({ at: new Date().toISOString(), level: lv + 1, stars: n, year: s.year, house: s.house, had: s.had, loki: s.loki, stats: s.stats });
  save.stars[lv] = Math.max(save.stars[lv], n); if (s.hard) save.hard[lv] = Math.max(save.hard[lv], n); if (n) save.open = Math.max(save.open, Math.min(lv + 1, R.LEVELS.length - 1)); store();
  const act = await sheet(`<h2>${esc(n ? W.win : W.lose)}</h2><p class="stars" role="img" aria-label="${n} 顆星">${starText(n)}</p><p class="big">${esc(n ? `長屋剩 ${s.house} 格` : fill(W.loseAt, { 年: s.year }))}</p>
    ${n ? "" : `<p>穆寧：「${esc(T.LOSE)}」</p>`}<p class="q">${esc(what)}</p><div class="card"><b>${esc(W.life)}</b><p>${esc(life)}</p></div>${s.had.ranch || s.had.field || s.had.ship ? `<p class="fine">${esc(W.pace + W.noPromise)}</p>` : ""}
    <div class="btns">${n ? btn("map", W.next, "go") + btn("again", W.again) : btn("again", W.retry, "go") + btn("map", W.home)}</div>`);
  if (n && act === "map") { if (T.ENDINGS[lv]) await tell(T.ENDINGS[lv](n)); else if (first) await tell(T.LEVELS[lv].done || []); }
  return act;
}
const fresh = (level) => { s = R.newGame(level, seedArg ?? (Math.random() * 2 ** 32) >>> 0, !!save.mode); paused = false; floats = []; mapKey = ""; say(""); store(); };

async function menu() {
  if (hold && sel < 0) return; closePop();
  const act = await sheet(`<h2>第 ${s.level + 1} 關　${esc(T.LEVELS[s.level].name)}${s.hard ? `（${W.hard}）` : ""}</h2><div class="btns">${btn("x", W.resume, "go")}${btn("redo", W.redo)}${btn("home", W.home)}${btn("codex", W.codex)}${btn("set", W.set)}</div>`, { cancel: "x" });
  if (act === "codex") await codex(); if (act === "set") await settings();
  // 從年度中間跳走：記下要去哪裡，重新載入最乾淨
  if (act === "redo") { save.goto = s.level; const now = s; snap = null; s = null; store(); s = now; location.reload(); } if (act === "home") { save.goto = "map"; store(); location.reload(); }
}
let go = null;
/** 玩一關，從 s 現在的年初開始。 */
async function playLevel() {
  if (s.level === 10) await once("chapter2", T.CHAPTER2);
  await once("open-" + L().id, T.LEVELS[s.level].open || []); news(); draw();
  for (;;) {
    const wait = new Promise((ok) => { go = ok; }); await planYear(); news(); await wait; go = null; await runYear();
    if (s.phase === "over") return finish();
    const a = R.nextYear(s); s.bill = [["薪水", a.salary], ["投資", (a.got.ranch || 0) + (a.got.field || 0), a.got.ranch !== undefined || a.got.field !== undefined], ["商船", a.got.ship, a.got.ship !== undefined], ["朋友還錢", a.home, a.home], ["抽成", -a.cut, a.cut], ["意外之財", a.gold, a.gold], ["分期", -a.plan, a.plan], ["祕方", a.gain, a.gain], ["宴會", -a.feast, a.feast], [L().dud ? "保費和修理" : "保費和保養", -a.fee, a.fee], ["欠款", a.interest, a.interest]].filter(([, , on = true]) => on).map(([k, n]) => `${k} ${n < 0 ? "−" : "+"}${Math.abs(n)}`).join("・") + " 萬"; store(); news();
  }
}
async function main() {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* 壞掉的存檔當沒有 */ }
  // 完整版之前的存檔（沒有 stars）：只留遊玩紀錄，故事和教學都換新了，重看一次
  save = old?.stars ? old : { records: old?.records || [], taught: [], seen: [], stars: R.LEVELS.map(() => 0), open: 0, sound: true }; save.hard ||= R.LEVELS.map(() => 0);
  // 關卡改過順序：用代號對，星星、開放到哪一關都留著（第一版只有五關，沒記代號）
  const now = R.LEVELS.map((l) => l.id), was = save.ids || (save.stars.length === 5 ? ["home", "herd", "pact", "wolf", "winter"] : now);
  if (was.join() !== now.join()) { const at = (a) => now.map((id) => a[was.indexOf(id)] || 0); save.open = Math.min(now.length - 1, now.indexOf(was[save.open]) + (save.stars[was.length - 1] > 0));  /* 打完舊版最後一關，接著開下一關 */ save.stars = at(save.stars); save.hard = at(save.hard); save.seen = save.seen.map((x) => (/^open\d$/.test(x) ? "open-" + was[x[4]] : x)); }
  save.ids = now;
  const to = save.goto; delete save.goto; if (save.s?.v === R.VERSION && save.s.phase === "plan") snap = JSON.stringify(save.s); delete save.s; A.setSound(save.sound);
  addEventListener("pointerdown", A.wake, true); addEventListener("keydown", A.wake, true);
  $("shop").firstElementChild.textContent = W.pick; $("menu").onclick = menu; $("cm").onclick = () => { if (!$("dlg").open) legal(); }; document.documentElement.style.setProperty("--trim", `url(${V.trim()})`);
  $("panel").innerHTML = ""; $("panel").onclick = (e) => { const act = e.target.closest("[data-act]")?.dataset.act; if (act === "go") { closePop(); if (!hold) go?.(); } if (act === "pause") paused = !paused; if (act === "fast") faster(); if (act === "notes") return void notes(); if (["borrow", "repay", "learn", "own"].includes(act)) { R[act](s); if (act === "learn" || act === "own") news(); A.play("page"); store(); } drawPanel(); };
  document.onkeydown = (e) => { if (!s || $("dlg").open || $("intro") || $("spot")) return; if (e.key === "Escape") { if (moving >= 0) { moving = -1; $("map").classList.remove("moving"); news(); } else if (sel >= 0) closePop(); else if (s.phase === "run") paused = !paused; } else if (e.key.toLowerCase() === "f") faster(); else return; drawPanel(); };
  document.onvisibilitychange = () => { if (document.hidden && s?.phase === "run") { paused = true; drawPanel(); } };
  new ResizeObserver(() => { if (!s) return; const i = sel; closePop(); draw(); if (i >= 0) openPop(i); }).observe($("map"));
  let next = null; const load = () => { s = JSON.parse(snap); mapKey = ""; if (L().easy) save.mode = s.hard; };
  if (!save.seen.includes("prologue")) { await cover(); await once("prologue", T.PROLOGUE); next = 0; }
  else if (typeof to === "number") next = to; else if (snap && to !== "map" && !q.has("all")) { load(); next = -1; }
  for (;;) {
    if (next === null) { const w = await world(); if (w.resume) load(); else fresh(w.level); } else if (next >= 0) fresh(next);
    const lv = s.level, act = await playLevel(); next = act === "again" ? lv : null;
  }
}
main().catch((e) => { console.error(e); $("panel").innerHTML = `<p class="wait">畫面沒有載入成功。</p><button class="go" onclick="location.reload()">再試一次</button>`; });

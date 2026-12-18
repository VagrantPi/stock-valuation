// 自由之路後端：發種子票、用同一份規則重玩整局、記選擇比例與排行榜。
// 免費額度（每天 08:00 台灣時間歸零）：請求 10 萬次、D1 讀 500 萬列、寫 10 萬列。設計原則：
//   每個請求最多讀約 50 列 → 永遠是請求次數先到上限，D1 不會先爆；寫入另有每日預算（BUDGET）。
//   全站共用的統計都是一列 JSON，讀寫各算一列；常用的結果在記憶體快取 60 秒（不需要強一致）。
// 超過額度時 Cloudflare 直接回錯誤，遊戲端遇到錯誤就不顯示這些區塊，所以不會有帳單。
import * as G from "../../web/game-rules.js";
import CARDS from "../../web/game/cards.json";
import HIST from "../../web/game/history.json";
import QS from "../../../../web/static/learn/questions.json";

const Q = QS.themes.flatMap((t) => t.qs);
const MODES = ["normal", "hard", "real"];          // 第一世不算
const EDITION = Object.fromEntries([...MODES, "first"].map((m) => [m, G.edition(CARDS, HIST, m)]));
const TTL = 30 * 864e5, MIN_PICKS = 30, TOP = 10, CACHE = 6e4;
const COST = { run: 2, row: 1, board: 5 };         // 寫入列數：run＝預算 1＋票 1，再加每份要更新的統計（選擇比例、成就人數）各 1；board＝預算 1＋board 3＋分布 1
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function sign(env, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.SEED_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u((await crypto.subtle.sign("HMAC", key, enc.encode(msg))).slice(0, 18));
}
/** 票：種子.開局.發出時間.簽章。開局寫在票裡，玩家不能事後改。 */
async function ticket(env, mode) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, body = `${seed}.${mode}.${Date.now()}`;
  return { seed, tok: `${body}.${await sign(env, body)}` };
}
/** 第一世的票：種子能被 LUCK（預設 1000）整除才是幸運局，所以機率由伺服器決定，玩家改票會對不上簽章。 */
const lucky = (env, t) => t.mode === "first" && t.seed % (+env.LUCK || 1000) === 0;
async function readTicket(env, tok) {
  const m = /^(\d{1,10})\.(normal|hard|real|first)\.(\d{13})\.([\w-]{24})$/.exec(typeof tok === "string" ? tok : "");
  if (!m || Date.now() - +m[3] > TTL || +m[3] > Date.now() + 6e4) return null;
  const good = await sign(env, `${m[1]}.${m[2]}.${m[3]}`);
  return good === m[4] ? { seed: +m[1], mode: m[2], sig: m[4] } : null;
}
const replay = (env, t, body) => (t.mode === "first" ? G.replayFirst(EDITION.first, { lucky: lucky(env, t), acts: body.acts })
  : G.replay(EDITION[t.mode], Q, { seed: t.seed, mode: t.mode, life: body.life || {}, acts: body.acts }));

/* ── 記憶體快取：每個 isolate 各自一份，60 秒過期；自己剛寫入的直接換成新值 ── */
const mem = new Map();
async function cached(key, load) {
  const c = mem.get(key);
  if (c && Date.now() - c.t < CACHE) return c.v;
  const v = await load(); mem.set(key, { v, t: Date.now() }); return v;
}
const put = (key, v) => mem.set(key, { v, t: Date.now() });
const json = (j) => { try { return JSON.parse(j || "{}"); } catch { return {}; } };

/** 三個開局的前 10 名（一次 batch，最多讀 30 列）。 */
const tops = (env) => cached("tops", async () => {
  const rs = await env.DB.batch(MODES.map((m) => env.DB.prepare("SELECT id, steps, worth, mem, name FROM board WHERE mode = ? ORDER BY steps, worth DESC, id LIMIT ?").bind(m, TOP)));
  return Object.fromEntries(MODES.map((m, i) => [m, rs[i].results]));
});
/** 上榜的局的分布（三列）。 */
const hists = (env) => cached("hist", async () => {
  const { results } = await env.DB.prepare("SELECT k, j FROM stat WHERE k IN ('hist:normal', 'hist:hard', 'hist:real')").all();
  return Object.fromEntries(MODES.map((m) => [m, json(results.find((r) => r.k === "hist:" + m)?.j)]));
});
const picksRaw = (env) => cached("picks", async () => json((await env.DB.prepare("SELECT j FROM stat WHERE k = 'picks'").first())?.j));
/** 全站成就人數 {"end:<結局>": 人數, "ch:<挑戰>": 人數, "first:escape": 人數}（一列）。 */
const featRaw = (env) => cached("feat", async () => json((await env.DB.prepare("SELECT j FROM stat WHERE k = 'feat'").first())?.j));
/** {"關頭:選項": 次數} → {關頭: {選項: 次數}}；人太少的關頭不公布。 */
function picksOut(raw) {
  const out = {};
  for (const [k, n] of Object.entries(raw)) { const i = k.lastIndexOf(":"); (out[k.slice(0, i)] ||= {})[k.slice(i + 1)] = n; }
  for (const [ev, x] of Object.entries(out)) if (Object.values(x).reduce((a, b) => a + b, 0) < MIN_PICKS) delete out[ev];
  return out;
}
/** 把鍵一句加進某一列 JSON，並回傳加完的整份（讀 2 列、寫 1 列，不論幾個鍵）。鍵只會是規則算出來的代號。
 *  keys 的每一項是鍵（加 1）或 [鍵, 加幾]；同一個鍵不可出現兩次（json_extract 讀的是更新前的值）。 */
async function bump(env, k, keys) {
  const ks = keys.map((x) => (Array.isArray(x) ? x : [x, 1])).filter(([x, d]) => /^[\w:-]+$/.test(x) && Number.isInteger(d));
  if (!ks.length) return null;
  const sets = ks.map(() => "?, COALESCE(json_extract(j, ?), 0) + ?").join(", ");
  const r = await env.DB.prepare(`UPDATE stat SET j = json_set(j, ${sets}) WHERE k = ? RETURNING j`).bind(...ks.flatMap(([x, d]) => [`$."${x}"`, `$."${x}"`, d]), k).first();
  return r ? json(r.j) : null;
}

/* ── 名次：打得進前 10 名就用列表比；打不進就用分布估（淨資產 1% 一級），至少第 11 名 ── */
const lvl = (w) => (w > 0 ? Math.floor(Math.log(w) / Math.log(1.01)) : -1);
const hkey = (steps, worth) => `${steps}:${lvl(worth)}`;
const ahead = (x, steps, worth, id) => x.steps < steps || (x.steps === steps && (x.worth > worth || (x.worth === worth && (id == null || x.id < id))));
function rankOf(top, hist, steps, worth, id) {
  const total = Object.values(hist).reduce((a, b) => a + b, 0);  // 目前上榜的局數（id 為空＝還沒上榜，不含自己）
  if (top.length < TOP || !ahead(top[TOP - 1], steps, worth, id) || top.some((x) => x.id === id)) {
    const i = top.findIndex((x) => x.id === id);
    return { rank: i >= 0 ? i + 1 : 1 + top.filter((x) => ahead(x, steps, worth, id)).length, total };
  }
  const L = lvl(worth);
  let n = 0;
  for (const [k, c] of Object.entries(hist)) { const [s, l] = k.split(":").map(Number); if (s < steps || (s === steps && l > L)) n += c; }
  return { rank: Math.max(TOP + 1, n + 1), total };
}
const row = (mode, r) => ({ id: r.id, name: r.name, age: G.ageAt(EDITION[mode], r.steps), worth: r.worth, mem: r.mem || null });  // age 可能是 x.5（一格半年）
const ids = (v) => [...new Set((Array.isArray(v) ? v : String(v || "").split(",")).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))].slice(0, 4);
/** 三個開局的排行榜；me 是這個瀏覽器記得的上榜編號，回傳每個開局裡最好那一筆的名次。 */
async function boards(env, me) {
  const [T, H] = await Promise.all([tops(env), hists(env)]);
  const mine = me.length ? (await env.DB.prepare(`SELECT id, mode, steps, worth, mem, name FROM board WHERE id IN (${me.map(() => "?").join(",")})`).bind(...me).all()).results : [];
  return Object.fromEntries(MODES.map((m) => {
    const b = mine.filter((r) => r.mode === m).sort((a, c) => (ahead(a, c.steps, c.worth, c.id) ? -1 : 1))[0];
    const out = { top: T[m].map((r) => row(m, r)), total: Object.values(H[m]).reduce((a, c) => a + c, 0) };
    if (b && !T[m].some((x) => x.id === b.id)) out.me = { ...row(m, b), rank: rankOf(T[m], H[m], b.steps, b.worth, b.id).rank };
    return [m, out];
  }));
}

/* ── 每日寫入預算：先扣再寫；扣不下去就是今天額滿，什麼都不寫 ── */
let fullDay = "";
async function spend(env, cost) {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  if (fullDay === d) return false;
  const r = await env.DB.prepare("INSERT INTO stat (k, j) VALUES (?, CAST(? AS INTEGER)) ON CONFLICT DO UPDATE SET j = CAST(j AS INTEGER) + excluded.j WHERE CAST(j AS INTEGER) + excluded.j <= ? RETURNING j").bind("day:" + d, cost, +env.BUDGET || 90000).first();
  if (!r) fullDay = d;
  return !!r;
}
/* ── 同一個 IP 10 分鐘最多送幾次（只在這個 isolate 的記憶體，不寫資料庫；盡力而為） ── */
const hits = new Map();
function limited(env, ip) {
  const now = Date.now(); let h = hits.get(ip);
  if (!h || now - h.t > 6e5) { if (hits.size > 1e4) hits.clear(); h = { t: now, n: 0 }; hits.set(ip, h); }
  return ++h.n > (+env.IP_MAX || 20);
}

async function start(env) {
  const tk = Object.fromEntries(await Promise.all([...MODES, "first"].map(async (m) => [m, await ticket(env, m)])));
  tk.first.lucky = lucky(env, { mode: "first", seed: tk.first.seed });  // 只是告訴遊戲要不要出隱藏選項；送結算時伺服器會自己再算一次
  return [200, { tk, picks: picksOut(await picksRaw(env)) }];
}
async function run(env, body) {
  const t = await readTicket(env, body?.tok);
  if (!t) return [400, { error: "ticket" }];
  const s = replay(env, t, body);
  if (!s) return [422, { error: "replay" }];
  const out = { mode: t.mode, over: s.over, end: s.end, age: Math.floor(G.ageAt(EDITION[t.mode], s.steps)) };
  if (t.mode !== "first") out.tk = await ticket(env, t.mode);
  // 要寫的統計：史實開局各關頭的選擇；成就只算「這個瀏覽器第一次拿到」（feat，用戶端記在 sv.feat）而且重玩確實拿到的
  const picks = t.mode === "real" ? Object.entries(s.hs || {}).map(([ev, c]) => `${ev}:${c}`) : [];
  const got = G.feats(s, EDITION[t.mode]), feat = [...new Set(Array.isArray(body.feat) ? body.feat : [])].filter((k) => got.includes(k));
  let raw = null, fr = null;
  if (picks.length || feat.length) {  // 同一張票只算一次；先讀再扣預算，重送同一張票不會燒預算；今天額滿就不記
    if (await env.DB.prepare("SELECT 1 FROM used WHERE sig = ?").bind(t.sig).first()) return [409, { error: "used" }];
    if (await spend(env, COST.run + (picks.length ? COST.row : 0) + (feat.length ? COST.row : 0))) {
      const first = await env.DB.prepare("INSERT OR IGNORE INTO used (sig, t) VALUES (?, ?)").bind(t.sig, Date.now()).run();
      if (!first.meta.changes) return [409, { error: "used" }];
      if (picks.length && (raw = await bump(env, "picks", picks))) put("picks", raw);
      if (feat.length && (fr = await bump(env, "feat", feat))) { put("feat", fr); out.feat = Object.fromEntries(feat.map((k) => [k, fr[k]])); }  // 你是第幾位
    }
  }
  if (t.mode === "real") out.picks = picksOut(raw || (await picksRaw(env)));
  if (s.over === "win") {
    const [T, H] = await Promise.all([tops(env), hists(env)]);
    Object.assign(out, { board: true, ...rankOf(T[t.mode], H[t.mode], s.steps, Math.round(G.netWorth(s))) });
    if (T[t.mode][0]) out.first = { steps: T[t.mode][0].steps, worth: T[t.mode][0].worth };  // 第 1 名：結算時顯示差多少
  }
  return [200, out];
}
async function board(env, body) {
  const t = await readTicket(env, body?.tok);
  if (!t) return [400, { error: "ticket" }];
  if (t.mode === "first") return [400, { error: "win" }];
  const s = replay(env, t, body);
  if (!s) return [422, { error: "replay" }];
  if (s.over !== "win") return [400, { error: "win" }];
  if (await env.DB.prepare("SELECT 1 FROM board WHERE sig = ?").bind(t.sig).first()) return [409, { error: "board" }];
  const worth = Math.round(G.netWorth(s)), name = G.cleanName(body.name) || "匿名";
  // 每個瀏覽器每個開局只留最好的一筆：own 是這個瀏覽器上榜過的局的票簽章（只有自己知道，API 不會回傳），找得到就比好壞
  const own = [...new Set(Array.isArray(body.own) ? body.own : [])].filter((x) => typeof x === "string" && /^[\w-]{24}$/.test(x)).slice(0, 5);
  const mine = own.length ? (await env.DB.prepare(`SELECT id, steps, worth FROM board WHERE mode = ? AND sig IN (${own.map(() => "?").join(",")})`).bind(t.mode, ...own).all()).results.sort((a, c) => (ahead(a, c.steps, c.worth, c.id) ? -1 : 1))[0] : null;
  if (mine && !(s.steps < mine.steps || (s.steps === mine.steps && worth > mine.worth))) return [409, { error: "worse", steps: mine.steps, worth: mine.worth }];  // 一樣好也不換
  if (!(await spend(env, COST.board))) return [429, { error: "full" }];
  const r = mine
    ? await env.DB.prepare("UPDATE board SET steps = ?, worth = ?, mem = ?, name = ?, sig = ?, t = ? WHERE id = ? RETURNING id").bind(s.steps, worth, s.mem || null, name, t.sig, Date.now(), mine.id).first()
    : await env.DB.prepare("INSERT OR IGNORE INTO board (mode, steps, worth, mem, name, sig, t) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id").bind(t.mode, s.steps, worth, s.mem || null, name, t.sig, Date.now()).first();
  if (!r) return [409, { error: "board" }];
  const k0 = mine && hkey(mine.steps, mine.worth), k1 = hkey(s.steps, worth);  // 名次分布：換掉的那一筆先減掉
  const h = k0 === k1 ? null : await bump(env, "hist:" + t.mode, mine ? [[k0, -1], [k1, 1]] : [k1]);
  if (h) { const H = await hists(env); put("hist", { ...H, [t.mode]: h }); }
  mem.delete("tops");  // 榜變了：這個 isolate 下次重讀；其他 isolate 最多晚 60 秒
  const all = await boards(env, ids([r.id, ...ids(body.me)])), [T, H] = await Promise.all([tops(env), hists(env)]);
  return [200, { id: r.id, rank: rankOf(T[t.mode], H[t.mode], s.steps, worth, r.id).rank, boards: all }];  // 名次是剛上榜這一筆的（me 是這個瀏覽器最好的那一筆）
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin") || "", ok = env.ORIGINS.split(",").includes(origin);
    const head = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin", ...(ok ? { "Access-Control-Allow-Origin": origin } : {}) };
    const send = ([code, data], cache) => new Response(JSON.stringify(data), { status: code, headers: cache && code === 200 ? { ...head, "Cache-Control": cache } : head });
    try {
      if (!ok) return send([403, { error: "origin" }]);  // 只認自己的網站（擋亂逛的爬蟲；真正的保證是每個請求的讀寫上限）
      if (req.method === "GET" && url.pathname === "/v1/start") return send(await start(env));
      if (req.method === "GET" && url.pathname === "/v1/feat") return send([200, await featRaw(env)], "public, max-age=300");
      if (req.method === "GET" && url.pathname === "/v1/board") return send([200, await boards(env, ids(url.searchParams.get("me")).slice(0, 3))], "private, max-age=60");
      if (req.method === "POST" && (url.pathname === "/v1/run" || url.pathname === "/v1/board")) {
        if (limited(env, req.headers.get("CF-Connecting-IP") || "?")) return send([429, { error: "slow" }]);
        const text = await req.text();  // 用 text/plain 送 JSON：瀏覽器不會先送預檢請求，一局少用一次額度
        if (text.length > 16384) return send([413, { error: "size" }]);
        let body; try { body = JSON.parse(text); } catch { return send([400, { error: "json" }]); }
        return send(await (url.pathname === "/v1/run" ? run(env, body) : board(env, body)));
      }
      return send([404, { error: "path" }]);
    } catch (e) {
      console.error(e);
      return send([503, { error: "busy" }]);
    }
  },
};

// 自由之路後端：發種子票、用同一份規則重玩整局、記選擇比例與排行榜。
// 免費方案超過每日額度時 Cloudflare 會直接回錯誤，遊戲端遇到錯誤就不顯示這些區塊，所以不會有帳單。
import * as G from "../../web/static/game-rules.js";
import CARDS from "../../web/static/game/cards.json";
import HIST from "../../web/static/game/history.json";
import QS from "../../web/static/learn/questions.json";

const Q = QS.themes.flatMap((t) => t.qs);
const MODES = ["normal", "hard", "real"];          // 第一世不算
const EDITION = Object.fromEntries(MODES.map((m) => [m, G.edition(CARDS, HIST, m)]));
const TTL = 30 * 864e5, MIN_PICKS = 30;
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
async function readTicket(env, tok) {
  const m = /^(\d{1,10})\.(normal|hard|real)\.(\d{13})\.([\w-]{24})$/.exec(typeof tok === "string" ? tok : "");
  if (!m || Date.now() - +m[3] > TTL || +m[3] > Date.now() + 6e4) return null;
  const good = await sign(env, `${m[1]}.${m[2]}.${m[3]}`);
  return good === m[4] ? { seed: +m[1], mode: m[2], sig: m[4] } : null;
}
const score = (s) => (s.over === "win" ? 200 - s.steps : Math.min(99, Math.floor(100 * G.progress(s, EDITION[s.mode]))));
const ageOf = (mode, steps) => Math.floor(G.ageAt(EDITION[mode], steps));

const row = (mode, r) => ({ id: r.id, name: r.name, age: G.ageAt(EDITION[mode], r.steps), worth: r.worth });  // age 可能是 x.5（一格半年）
async function top(env, mode) {
  const { results } = await env.DB.prepare("SELECT id, name, steps, worth FROM board WHERE mode = ? AND listed = 1 ORDER BY steps, worth DESC, id LIMIT 10").bind(mode).all();
  return results.map((r) => row(mode, r));
}
/** 自己（瀏覽器記得的上榜編號，最多 5 個）不在前 10 名時：回傳其中最好那一筆的名次。 */
async function mine(env, mode, ids, list) {
  if (!ids.length || list.some((x) => ids.includes(x.id))) return null;
  const { results } = await env.DB.prepare(`SELECT id, name, steps, worth FROM board WHERE mode = ? AND listed = 1 AND id IN (${ids.map(() => "?").join(",")}) ORDER BY steps, worth DESC, id LIMIT 1`).bind(mode, ...ids).all();
  const b = results[0]; if (!b) return null;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM board WHERE mode = ? AND listed = 1 AND (steps < ? OR (steps = ? AND (worth > ? OR (worth = ? AND id < ?))))").bind(mode, b.steps, b.steps, b.worth, b.worth, b.id).first();
  return { ...row(mode, b), rank: n.n + 1 };
}
const ids = (v) => [...new Set(String(v || "").split(",").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))].slice(0, 5);
async function boardOf(env, mode, me) { const list = await top(env, mode); return { top: list, me: await mine(env, mode, me, list) }; }
async function picks(env) {
  const { results } = await env.DB.prepare("SELECT ev, c, n FROM picks").all(), out = {};
  for (const r of results) (out[r.ev] ||= {})[r.c] = r.n;
  for (const [ev, x] of Object.entries(out)) if (Object.values(x).reduce((a, b) => a + b, 0) < MIN_PICKS) delete out[ev];  // 人太少不公布
  return out;
}
async function rank(env, mode, k) {
  const r = await env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN k > ? THEN n END), 0) AS better, COALESCE(SUM(n), 0) AS total FROM ages WHERE mode = ?").bind(k, mode).first();
  return { rank: r.better + 1, total: r.total };
}

async function start(env, url) {
  const mode = url.searchParams.get("mode");
  if (!MODES.includes(mode)) return [400, { error: "mode" }];
  return [200, { ...(await ticket(env, mode)), top: await top(env, mode), ...(mode === "real" ? { picks: await picks(env) } : {}) }];
}
async function run(env, body) {
  const t = await readTicket(env, body?.tok);
  if (!t) return [400, { error: "ticket" }];
  const C = EDITION[t.mode], s = G.replay(C, Q, { seed: t.seed, mode: t.mode, life: body.life || {}, acts: body.acts });
  if (!s) return [422, { error: "replay" }];
  const first = await env.DB.prepare("INSERT OR IGNORE INTO used (sig, t) VALUES (?, ?)").bind(t.sig, Date.now()).run();
  if (!first.meta.changes) return [409, { error: "used" }];
  const k = score(s), pct = Math.min(999, Math.floor(100 * G.progress(s, C))), ops = [env.DB.prepare("INSERT INTO ages (mode, k, n) VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1").bind(t.mode, k)];
  for (const [ev, c] of Object.entries(s.hs || {})) ops.push(env.DB.prepare("INSERT INTO picks (ev, c, n) VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1").bind(ev, c));
  if (s.over === "win") ops.push(env.DB.prepare("INSERT INTO board (mode, steps, pct, worth, sig, t) VALUES (?, ?, ?, ?, ?, ?)").bind(t.mode, s.steps, pct, Math.round(G.netWorth(s)), t.sig, Date.now()));
  await env.DB.batch(ops);
  return [200, { mode: t.mode, over: s.over, end: s.end, age: ageOf(t.mode, s.steps), ...(await rank(env, t.mode, k)), board: s.over === "win" }];
}
async function board(env, body) {
  const t = await readTicket(env, body?.tok), name = G.cleanName(body?.name) || "匿名";
  if (!t) return [400, { error: "ticket" }];
  const r = await env.DB.prepare("UPDATE board SET listed = 1, name = ? WHERE sig = ? AND listed = 0 RETURNING id").bind(name, t.sig).first();
  if (!r) return [409, { error: "board" }];
  return [200, { id: r.id, ...(await boardOf(env, t.mode, [r.id, ...ids(body.me)].slice(0, 5))) }];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin") || "", ok = env.ORIGINS.split(",").includes(origin);
    const head = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin", ...(ok ? { "Access-Control-Allow-Origin": origin } : {}) };
    const send = ([code, data]) => new Response(JSON.stringify(data), { status: code, headers: head });
    try {
      if (req.method === "GET" && url.pathname === "/v1/start") return send(await start(env, url));
      if (req.method === "GET" && url.pathname === "/v1/board") { const mode = url.searchParams.get("mode"); return send(MODES.includes(mode) ? [200, await boardOf(env, mode, ids(url.searchParams.get("me")))] : [400, { error: "mode" }]); }
      if (req.method === "POST" && (url.pathname === "/v1/run" || url.pathname === "/v1/board")) {
        if (!ok) return send([403, { error: "origin" }]);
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

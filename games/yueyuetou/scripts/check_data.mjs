// 資料檢查：node games/yueyuetou/scripts/check_data.mjs
import { readFileSync } from "node:fs";
import { checkGroup, face, isJoker } from "../web/yue-rules.js";
const get = (f) => JSON.parse(readFileSync(new URL(`../web/yue/${f}.json`, import.meta.url), "utf8"));
const [L, Q, C, S] = ["levels", "questions", "copy", "story"].map(get), bad = [], need = (ok, t) => ok || bad.push(t);
need(L.length === 12, "要有 12 關");
for (const l of L) {
  const all = [...l.board.flat(), ...l.hand], n = {};
  need(new Set(all).size === all.length, `第 ${l.n} 關：牌編號重複`);
  for (const t of all) n[face(t)] = (n[face(t)] || 0) + 1;
  for (const [f, k] of Object.entries(n)) need(k <= 2, `第 ${l.n} 關：${f} 有 ${k} 張`);
  for (const b of l.board) need(checkGroup(b).ok, `第 ${l.n} 關：桌面不合法 ${b}`);
  need(l.board.length >= 3 && l.board.length <= 8 && l.hand.length >= 2 && l.hand.length <= 6, `第 ${l.n} 關：組數或手牌數超出範圍`);
  need(l.hand.every((t) => !isJoker(t)), `第 ${l.n} 關：手牌不放金幣`);
  need(all.some((t) => face(t) === l.hint.tile), `第 ${l.n} 關：提示的牌不在場上`);
  need(l.say.length === 2 && l.say.every(Boolean), `第 ${l.n} 關：缺時間到解說`);
}
for (const q of Q) {
  need(q.q.length <= 40, `${q.id} 題幹超過 40 字`); need(q.why.length <= 60, `${q.id} 解說超過 60 字`);
  need(q.opts.length === 4 && new Set(q.opts).size === 4 && q.opts.every((o) => o && o.length <= 12), `${q.id} 選項不對`); need(q.a >= 0 && q.a < 4, `${q.id} 沒有正解`);
  for (const t of q.terms) need(Object.values(C).includes(t), `${q.id} 名詞沒有名詞卡：${t}`);
}
const CNT = [0, 7, 4, 7, 5, 2, 3, 7, 4];
need(S.ch.o13?.lines.length === 3, "少了加場故事"); for (const l of L) need(!!l.stages === (l.n >= 5 && l.n <= 8), `第 ${l.n} 關：委託設定不對`);
for (let n = 1; n <= 8; n++) { need(Q.filter((q) => q.lv === n).length === CNT[n], `第 ${n} 章題數不是 ${CNT[n]}`); for (const k of ["o", "e"]) need(S.ch[k + n]?.lines.length >= 2, `第 ${n} 章少了故事 ${k + n}`); }
need(new Set(Q.map((q) => q.id)).size === Q.length, "題號重複");
need(S.prologue.length === 6, "序章要有 6 格"); for (const s of [...S.prologue, ...Object.values(S.ch)]) for (const l of s.lines) need((l.t || l.act).replaceAll("**", "").length <= 42, `故事一句超過 42 字：${l.t || l.act}`);
const text = JSON.stringify([L, Q, C, S]);
for (const w of ["拉密", "Rummikub", "RUMMIKUB", "以色列麻將", "穩賺", "財富自由"]) need(!text.includes(w), `出現禁用字：${w}`);
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`資料檢查通過：${L.length} 關、${Q.length} 題、${Object.keys(C).length} 條文案`);

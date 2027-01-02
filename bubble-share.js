/** 挑戰連結、玩法稱號、分享文字：純計算，不碰畫面。連結只帶牌的種子、每一波第幾張走、暱稱；沒有伺服器。
 *  網址裡的東西任何人都能改，所以全部用白名單檢查，不對就當作沒有挑戰。 */
/** 規則版本：會改變「同一個種子發出的牌」的修改，這個數字要加 1，舊連結才不會對到不同的牌。 */
export const VER = 2;
const MAX = 27;
/** 暱稱：只留文字、數字、空白、表情符號和 . _ -，最多 6 個字。 */
export const clean = (s) => [...String(s ?? "").normalize("NFC").replace(/[^\p{L}\p{N}\p{Extended_Pictographic} ._-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 6).join("").trim();
/** 連結最後的 -l<n> 是第幾關（0–5）；沒有就是自由牌局。 */
/** 每一波第幾張走；0＝抱到崩盤。 */
export const times = (G, p = 0) => G.log.map((o) => (o[p].crash ? 0 : o[p].at));
export const encode = (G) => [VER, G.seed, ...times(G)].join("-") + (G.lv == null ? "" : `-l${G.lv}`);
export function decode(f, n) {
  const m = /^(\d+)-([a-z0-9]{1,12})-(\d{1,2})-(\d{1,2})-(\d{1,2})(?:-l([0-5]))?$/.exec(f || ""); if (!m || +m[1] !== VER) return null;
  const at = m.slice(3, 6).map(Number); return at.some((x) => x > MAX) ? null : { seed: m[2], at, name: clean(n), lv: m[6] === undefined ? null : +m[6] };
}
export const link = (base, G, name) => { const n = clean(name); return `${base}?f=${encode(G)}${n ? `&n=${encodeURIComponent(n)}` : ""}`; };
/** 這一局的打法。回傳 [稱號編號, 依據用的數字]。只看玩家自己做過的事。 */
export function style(G) {
  const me = G.log.map((o) => o[0]), ok = me.filter((o) => !o.crash), bust = me.length - ok.length, k = ok.length ? ok.reduce((a, o) => a + o.k, 0) / ok.length : 0, after = ok.filter((o) => o.after).length, n = k.toFixed(1).replace(".0", "");
  if (bust === me.length) return [0, bust]; if (bust >= 2) return [6, bust]; if (bust && me[0].crash) return [1, 1]; if (after >= 2) return [2, after]; if (k >= 2.3) return [3, n]; if (k <= 1) return [4, n]; return [5, n];
}

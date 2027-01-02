// 「渡鴉的預言」路上意外的圖示：織目點陣（#＝深色，其他字母＝YARN 的毛線色）。只回傳字串。
import { YARN } from "./raven-weave.js?v=202701021437";

export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NIGHT = "#111827", WOOL = "#EFE4CC", BOAT = ["......#......", ".....w#......", "....ww#ww....", "...www#www...", "......#......", "#############", ".####rr#####.", "..###rr####..", "...#######..."];
export const ICON = {
  漁船補破洞: BOAT, 漁船大修: BOAT.map((r, i) => (i > 5 ? r.replace(/####/, "#rr#") : r)),
  斧頭崩口: ["..bbb........", ".bbbbbo......", "bbbbbboo.....", ".bb.bbo......", "..b...oo.....", ".......oo....", "........oo...", ".........oo..", "..........oo."],
  屋頂壓壞: ["..ggg........", ".ggggg.......", "..ggg.o......", "....#oo......", "...##.o##....", "..###.r###...", ".####rr####..", "..#######....", "..###o###...."],
  風寒: ["....bbb......", "...b...b.....", ".......b.....", "bbbbbbb......", ".............", "bbbbbbbbbb...", "..........b..", ".......b..b..", "........bb..."],
  病倒: ["...b..b......", "..b..b..b....", "...b..b......", ".............", "#############", ".#rrrrrrrrr#.", ".###########.", "..#########..", "....#####...."],
  鄰村婚宴送禮: ["...rr.rr.....", "..r..r..r....", "...rrrrr.....", ".####r####...", ".yyyyryyyy...", ".yyyyryyyy...", ".rrrrrrrrr...", ".yyyyryyyy...", ".yyyyryyyy..."],
  誤傷鄰人: [".............", "..........o..", "...rrrrr..o..", ".oooooooooo..", ".o..o..o..o..", ".o..o..o..o..", "#..........#.", "############.", "............."],
};
const pixels = (name) => ICON[name].map((row, j) => [...row].map((c, i) => (c === "." ? "" : `<path d="M${i - 6.5} ${j - 4.5}h1.04v1.04h-1.04z" fill="${c === "#" ? NIGHT : c === "w" ? "#fff" : YARN[c]}"/>`)).join("")).join("");
/** 沿路走的意外：一塊織片＋還要修多少。 */
export const token = (name, label) => `<path d="M-19 -17H19V17H-19Z" fill="${WOOL}" stroke="${NIGHT}" stroke-width="3"/><path d="M-19 -15H19M-19 15H19" stroke="${YARN.r}" stroke-width="3" stroke-dasharray="4 3"/><g transform="scale(2.3)">${pixels(name)}</g>
  <g transform="translate(0 27)"><path d="M-25 -9H25V9H-25Z" fill="${NIGHT}"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="700" fill="${WOOL}">${esc(label)}</text></g>`;

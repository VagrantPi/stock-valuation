// 「渡鴉的預言」塔防版的規則：純計算、不碰 DOM，狀態可以直接存成 JSON。每關的數值都在 LEVELS（scripts/td-sim.mjs 的門檻要過）。
// 座標是抽象的棋盤：x 0～130、y 0（路口）～100（長屋門口），畫面大小怎麼變都不影響規則。
export const VERSION = 6;
export const PLACE = {
  sea: { name: "峽灣海面", small: "漁船補破洞", big: "漁船大修" }, wood: { name: "森林", small: "斧頭崩口", big: "屋頂壓壞" },
  snow: { name: "雪原", small: "風寒", big: "病倒" }, hill: { name: "山路", small: "鄰村婚宴送禮", big: "誤傷鄰人" },
};
export const KINDS = ["reserve", "invest", "insure"];
// 每種建築一筆。cost 價錢；back 拆掉拿回幾成；fee 每年要付的錢（付不出來，今年就停擺）；up 擴建；forks 二選一（有 up 的要先擴建）
// up／forks 裡：mul＝乘上去、set＝直接換掉
// 預備金：rate 每秒修多少、stock 存糧、use 修一點用掉多少糧、grow 每年自己長回幾成；工具棚：slow 走多慢、cut 修理量先少幾成、range 顧多遠（沒寫照這一關的）
// 投資：pay 每年生多少、bad 壞年頭剩幾成、rolls 每年抽一個倍數；保險：只接 on 那條路（big＝大意外），一年 times 次、ded 剩幾成要自己修
const INS = { more: { cost: 2, mul: { fee: 1.5 }, set: { times: 2 } }, less: { cost: 1, mul: { fee: 0.25 }, set: { ded: 0.1 } } };
export const CFG = {
  house: 10, small: { speed: 9.7, dmg: 1 }, big: { speed: 4.2, dmg: 3 }, gap: 1.3, rebound: [1, 2, 3], range: 30,  // gap：兩件意外隔幾秒；range：保險塔顧多遠
  granary: { kind: "reserve", cost: 6, back: 0.5, rate: 6, stock: 60, use: 1, up: { cost: 10, mul: { rate: 2, stock: 2 } }, forks: { vault: { cost: 4, mul: { stock: 3 } }, swift: { cost: 4, mul: { rate: 2, use: 0.8 } } } },
  ice: { kind: "reserve", cost: 6, back: 0.5, rate: 5, stock: 60, use: 1, grow: 0.5, up: { cost: 6, mul: { rate: 1.6, stock: 1.6 } }, forks: { deep: { cost: 3, mul: { stock: 1.5 }, set: { grow: 0.9 } }, gate: { cost: 3, mul: { rate: 1.8, use: 0.85 } } } },
  shed: { kind: "reserve", cost: 3, fee: 1, back: 0.5, times: 1, slow: 0.6, cut: 0.4, forks: { grind: { cost: 3, set: { cut: 0.65 } }, block: { cost: 3, set: { slow: 0.4, range: 45 } } } },
  ranch: { kind: "invest", cost: 4, back: 1, pay: 5, bad: 0, up: { cost: 5, mul: { pay: 1.8 } }, forks: { mix: { cost: 2, mul: { pay: 0.9 }, set: { bad: 0.5 } }, focus: { cost: 2, mul: { pay: 1.4 } } } },
  field: { kind: "invest", cost: 4, back: 1, pay: 4, bad: 0.7, up: { cost: 4, mul: { pay: 1.8 } }, forks: { rotate: { cost: 2, mul: { pay: 1.2 }, set: { bad: 1 } }, wide: { cost: 2, mul: { pay: 1.6 }, set: { bad: 0.4 } } } },
  ship: { kind: "invest", cost: 4, back: 1, pay: 5, bad: 0.5, rolls: [0, 0, 1, 2, 3], up: { cost: 4, mul: { pay: 1.8 } }, forks: { fleet: { cost: 2, set: { rolls: [1, 1, 2, 2, 2] } }, far: { cost: 2, set: { rolls: [0, 0, 1, 5, 5] } } } },
  pact: { kind: "insure", cost: 3, fee: 2, back: 0.5, on: "snow", big: true, times: 1, ded: 0, forks: INS }, comp: { kind: "insure", cost: 3, fee: 2, back: 0.5, on: "hill", big: true, times: 1, ded: 0, forks: INS },
  charm: { kind: "insure", cost: 4, fee: 2, back: 0.5, on: "wood", big: false, times: 1, ded: 0 },
};
export const TYPES = ["granary", "ice", "shed", "ranch", "field", "ship", "pact", "comp", "charm"];
const road = (k, ...pts) => ({ k, ...PLACE[k], pts });
// from：第幾年開放（up 擴建、fork 二選一、deal 保險的二選一；沒寫＝這關沒有）；waves：每年 [小意外, 大意外]；bigOn：大意外走哪幾條路；hp／grow：[小, 大] 要修多少、每年變多少
// vary：每年狀況不同 { share 小意外有幾成走最忙的那條路, size 各年件數乘幾倍（每局洗牌） }；fill 補一整倉多少萬；move 搬家多少萬；save：1 萬能付現修多少；range 顧多遠
// 每塊空地只能顧一條路：有一塊能同時守兩條，擴建它就贏了，不用看預告（td.test.mjs 會擋）
// easy：普通難度蓋掉哪些數字；bigDmg：大意外扣幾格；price：物價每年漲幾倍；fee：保費貴幾倍；loan：借糧（見 borrow）
// bad：壞年頭 { from 抽一年開始, len 幾年, rebound 過後牧場抽幾倍, pay 薪水剩幾成（有這項＝大寒冬）, fill 補糧貴幾倍, boom 市集 { loki 第幾年來, price 每年漲幾倍, pay 漲的時候賺幾倍 } }
export const LEVELS = [
  { id: "home", years: 4, start: 9, salary: 6, vary: { share: 1, size: [0.6, 1, 1.5] }, fill: 2, move: 1, save: 2, range: 26,
    easy: { salary: 8, fill: 1, move: 0, save: 3, bigDmg: 2, hp: [9, 17] }, from: { granary: 1, up: 2 }, bigOn: ["sea"], hp: [9, 19], grow: [1, 1.03], waves: [[5, 0], [7, 0], [8, 1], [9, 1]],
    roads: [road("sea", [24, 0], [24, 30], [34, 60], [55, 100]), road("wood", [106, 0], [106, 30], [96, 60], [75, 100])], slots: [[48, 30], [10, 41], [84, 21], [119, 54], [58, 54]] },
  { id: "herd", years: 6, start: 23, salary: 10, bad: { from: [4], len: 1 }, vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 2, start: 22, salary: 6, fill: 6, hp: [10, 25], vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, waves: [[3, 0], [4, 0], [6, 0], [7, 2], [9, 1], [11, 2]], grow: [1, 1.02] }, from: { granary: 1, ranch: 2, up: 3, fork: 4 }, bigOn: ["sea", "wood", "snow"], hp: [10, 26], grow: [1.03, 1], waves: [[4, 0], [6, 1], [8, 2], [10, 2], [12, 0], [15, 2]],
    roads: [road("sea", [16, 0], [16, 40], [28, 70], [50, 100]), road("wood", [65, 0], [65, 30], [58, 60], [65, 100]), road("snow", [114, 0], [114, 40], [102, 70], [80, 100])], slots: [[80, 43], [30, 19], [9, 67], [97, 37], [118, 74], [51, 15], [83, 65]] },
  { id: "roof", years: 5, start: 16, salary: 10, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 16, salary: 8, fill: 2, hp: [8, 36], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [4, 3], [5, 1], [7, 2], [7, 1]], grow: [1.02, 1.03] }, from: { granary: 1, shed: 1, ranch: 2, up: 2, fork: 3 }, bigOn: ["wood"], hp: [9, 40], grow: [1.03, 1.05], waves: [[5, 0], [6, 3], [9, 2], [9, 1], [10, 1]],
    roads: [road("sea", [30, 0], [30, 30], [16, 58], [50, 100]), road("wood", [72, 0], [72, 45], [65, 100]), road("hill", [108, 0], [108, 20], [118, 55], [80, 100])], slots: [[11, 30], [57, 42], [96, 54], [58, 14], [117, 83], [10, 80], [86, 31], [37, 54]] },
  { id: "pact", years: 6, start: 25, salary: 3, vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 7, fill: 5, hp: [7, 73], vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, waves: [[5, 0], [5, 1], [5, 0], [5, 3], [5, 1], [6, 2]], grow: [1.02, 1.07] }, from: { granary: 1, ranch: 1, pact: 2, comp: 2, charm: 2, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [8, 59], grow: [1.02, 1.05], waves: [[5, 0], [5, 1], [5, 3], [7, 2], [9, 2], [10, 2]],
    roads: [road("wood", [20, 0], [14, 35], [26, 68], [50, 100]), road("snow", [60, 0], [66, 40], [65, 100]), road("hill", [110, 0], [116, 35], [104, 68], [80, 100])], slots: [[49, 38], [98, 27], [19, 88], [79, 19], [109, 90], [37, 14], [51, 61], [81, 57]] },
  { id: "basket", years: 6, start: 19, salary: 3, bad: { from: [3, 4], len: 2, rebound: [0.5, 1, 1.5] }, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 25, salary: 3, fill: 5, hp: [7, 18], vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, waves: [[4, 0], [6, 1], [7, 1], [7, 1], [7, 0], [8, 3]], grow: [1.07, 1] }, from: { granary: 1, ranch: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood", "snow"], hp: [7, 17], grow: [1, 1.05], waves: [[4, 0], [5, 2], [6, 1], [6, 3], [6, 0], [7, 3]],
    roads: [road("sea", [14, 0], [26, 35], [14, 65], [50, 100]), road("wood", [70, 0], [60, 35], [70, 65], [65, 100]), road("snow", [116, 0], [106, 35], [116, 65], [80, 100])], slots: [[35, 61], [117, 88], [82, 33], [8, 35], [46, 15], [8, 83], [54, 69], [93, 58]] },
  { id: "wolf", years: 7, start: 22, salary: 4, price: 1.11, vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 8, fill: 5, hp: [10, 73], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[5, 0], [5, 1], [5, 0], [5, 1], [5, 0], [5, 0], [5, 2]], grow: [1.02, 1.03], price: 1.11 }, from: { granary: 1, ice: 1, ranch: 1, field: 1, pact: 3, comp: 3, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [9, 47], grow: [1.02, 1.05], waves: [[5, 0], [5, 1], [5, 1], [5, 1], [5, 0], [5, 0], [7, 2]],
    roads: [road("sea", [34, 0], [18, 30], [18, 65], [50, 100]), road("snow", [65, 0], [72, 40], [65, 100]), road("hill", [98, 0], [116, 35], [112, 70], [80, 100])], slots: [[87, 60], [37, 33], [97, 36], [117, 89], [53, 66], [34, 57], [13, 86], [56, 39]] },
  { id: "debt", years: 6, start: 3, salary: 15, loan: {lot: 5, rate: 0.3, max: 15, per: 3}, vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 2, start: 3, salary: 14, fill: 1, hp: [7, 23], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[5, 1], [7, 1], [9, 1], [9, 2], [9, 0], [11, 1]], grow: [1.07, 1.05], loan: {lot: 5, rate: 0.3, max: 15, per: 3} }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood", "hill"], hp: [7, 13], grow: [1.02, 1], waves: [[7, 1], [7, 2], [7, 1], [7, 1], [7, 0], [12, 0]],
    roads: [road("sea", [14, 0], [14, 55], [50, 100]), road("wood", [52, 0], [62, 35], [62, 70], [65, 100]), road("hill", [96, 0], [114, 40], [108, 70], [80, 100])], slots: [[48, 48], [95, 47], [13, 84], [74, 17], [29, 43], [28, 19], [122, 15], [76, 48]] },
  { id: "deal", years: 6, start: 28, salary: 5, fee: 4, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 20, salary: 7, fill: 2, hp: [11, 45], vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, waves: [[4, 1], [4, 3], [4, 3], [4, 0], [4, 0], [4, 3]], grow: [1.07, 1.02], fee: 2 }, from: { granary: 1, ranch: 1, field: 1, pact: 1, comp: 1, up: 2, fork: 3, deal: 2 }, bigOn: ["snow", "hill"], hp: [8, 67], grow: [1.05, 1.07], waves: [[4, 1], [4, 3], [4, 1], [4, 1], [4, 0], [4, 3]],
    roads: [road("sea", [36, 0], [20, 40], [20, 72], [52, 100]), road("snow", [76, 0], [66, 40], [66, 100]), road("hill", [116, 0], [116, 60], [80, 100])], slots: [[101, 44], [37, 43], [81, 51], [102, 18], [55, 17], [41, 67], [10, 14], [121, 80]] },
  { id: "fair", years: 7, start: 23, salary: 4, bad: { from: [4, 5, 6], len: 1, boom: { loki: 3, price: 1.5, pay: 1.5 } }, vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 21, salary: 3, fill: 4, hp: [7, 22], vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, waves: [[3, 0], [5, 3], [7, 2], [8, 1], [8, 1], [8, 1], [9, 2]], grow: [1.07, 1.07] }, from: { granary: 1, shed: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood"], hp: [7, 41], grow: [1.07, 1.05], waves: [[3, 0], [6, 3], [9, 2], [9, 1], [9, 0], [9, 1], [9, 3]],
    roads: [road("sea", [28, 0], [14, 30], [20, 62], [50, 100]), road("wood", [65, 0], [70, 40], [65, 100]), road("snow", [102, 0], [118, 32], [108, 64], [80, 100])], slots: [[54, 61], [15, 85], [100, 37], [115, 86], [33, 28], [53, 29], [82, 14], [34, 53]] },
  { id: "winter", years: 9, start: 17, salary: 9, bad: { from: [4, 5, 6], len: 3, pay: 0.7, fill: 2 }, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 2, start: 19, salary: 8, fill: 3, hp: [11, 60], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [5, 0], [5, 2], [5, 1], [5, 2], [5, 2], [5, 0], [5, 2]], grow: [1.07, 1.05] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, ship: 1, pact: 2, comp: 2, charm: 2, up: 2, fork: 3, deal: 4 }, bigOn: ["snow", "hill"], hp: [10, 97], grow: [1, 1.07], waves: [[4, 0], [5, 1], [5, 1], [5, 2], [5, 3], [5, 1], [5, 2], [5, 0], [5, 3]],
    roads: [road("wood", [12, 0], [22, 30], [12, 60], [50, 100]), road("snow", [62, 0], [62, 40], [72, 62], [65, 100]), road("hill", [112, 0], [118, 35], [112, 66], [80, 100])], slots: [[76, 17], [31, 56], [100, 16], [36, 15], [82, 45], [119, 83], [53, 60], [14, 86], [102, 40]] },
  // ── 第二章：每關多一條新規則 ──
  // bad.hits：壞年頭只打中哪些投資（沒寫＝全部）；bad.again：第二次壞年頭從哪年抽；goal：第 year 年開始時要付 cost 萬，每少 per 萬拆一格；age：投資每多放一年多生幾成
  // cut：每年被抽走幾成；boost：這關某種投資多生幾倍；raise：第 year 年起薪水多 add；feast／scam：洛基的宴會、祕方；cheap：第二張便宜的借據；retire：第幾年起沒有薪水
  { id: "idle", years: 6, start: 37, salary: 7, bad: { from: [3, 4, 5], len: 1, pay: 0, hits: ["ranch"], live: 20, per: 1 }, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { bad: {from: [3, 4, 5], len: 1, pay: 0, hits: ["ranch"], live: 14, per: 1}, move: 0, save: 3, bigDmg: 3, start: 35, salary: 6, fill: 5, hp: [10, 64], vary: {share: 1, size: [0.6, 0.8, 1, 1.2, 1.4]}, waves: [[3, 0], [4, 1], [4, 1], [4, 2], [4, 1], [4, 2]], grow: [1.03, 1] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [8, 44], grow: [1.03, 1.07], waves: [[4, 0], [4, 0], [4, 3], [5, 3], [5, 0], [5, 2]],
    roads: [road("sea", [22, 0], [10, 35], [26, 68], [50, 100]), road("snow", [66, 0], [60, 45], [65, 100]), road("hill", [108, 0], [104, 30], [118, 62], [80, 100])], slots: [[76, 60], [91, 14], [16, 84], [30, 26], [122, 25], [95, 59], [76, 37], [47, 49]] },
  { id: "boat", years: 6, start: 28, salary: 10, bad: { from: [3, 4], len: 2 }, goal: {year: 4, cost: 26, per: 1}, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 2, move: 1, save: 2, range: 24,
    easy: { goal: { year: 4, cost: 25, per: 4 }, move: 0, save: 3, bigDmg: 3, start: 22, salary: 9, fill: 2, hp: [7, 22], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [6, 1], [6, 2], [7, 1], [8, 2]], grow: [1.03, 1.05] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood"], hp: [9, 36], grow: [1.07, 1], waves: [[4, 0], [5, 1], [5, 2], [5, 1], [5, 1], [5, 2]],
    roads: [road("sea", [40, 0], [18, 28], [18, 62], [50, 100]), road("wood", [80, 0], [70, 38], [65, 100]), road("hill", [118, 0], [112, 45], [104, 72], [80, 100])], slots: [[38, 30], [83, 49], [111, 90], [14, 85], [58, 21], [101, 20], [35, 55], [54, 64]] },
  { id: "flock", years: 8, start: 16, salary: 3, bad: { from: [5], len: 1 }, age: 0.2, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 13, salary: 4, fill: 4, hp: [7, 42], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [5, 1], [6, 3], [6, 2], [6, 1], [6, 1], [6, 2]], grow: [1.04, 1.07] }, from: { granary: 1, ranch: 1, field: 1, pact: 2, comp: 2, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [9, 64], grow: [1.02, 1.05], waves: [[4, 0], [5, 1], [5, 0], [6, 2], [6, 3], [6, 1], [6, 1], [6, 2]],
    roads: [road("wood", [14, 0], [22, 45], [12, 70], [50, 100]), road("snow", [56, 0], [68, 35], [60, 68], [65, 100]), road("hill", [100, 0], [118, 30], [110, 66], [80, 100])], slots: [[35, 39], [75, 70], [98, 29], [35, 67], [94, 59], [41, 14], [78, 14], [112, 89]] },
  { id: "cut", years: 6, start: 26, salary: 5, cut: {ranch: 0.7}, boost: {ranch: 1.5}, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 14, salary: 3, fill: 3, hp: [7, 22], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [6, 1], [7, 2], [8, 1], [8, 2]], grow: [1.03, 1.05] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [10, 44], grow: [1.05, 1], waves: [[4, 0], [5, 1], [6, 1], [7, 2], [8, 1], [10, 2]],
    roads: [road("sea", [30, 0], [12, 40], [22, 70], [52, 100]), road("wood", [64, 0], [64, 55], [66, 100]), road("snow", [96, 0], [118, 45], [106, 72], [78, 100])], slots: [[30, 39], [79, 61], [98, 48], [51, 38], [13, 86], [120, 82], [77, 37], [38, 62]] },
  { id: "feast", years: 6, start: 19, salary: 4, raise: {year: 2, add: 4}, feast: {year: 2, gift: 5, cost: 8}, vary: {share: 1, size: [0.6, 0.8, 1, 1.2, 1.4]}, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 16, salary: 3, fill: 4, hp: [8, 29], vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, waves: [[4, 0], [5, 1], [7, 1], [7, 2], [8, 1], [9, 2]], grow: [1.04, 1.06] }, from: { granary: 1, shed: 1, field: 1, ranch: 1, up: 2, fork: 3 }, bigOn: ["wood", "hill"], hp: [9, 53], grow: [1.02, 1.05], waves: [[5, 0], [6, 1], [7, 1], [7, 2], [7, 1], [8, 2]],
    roads: [road("sea", [12, 0], [20, 30], [10, 64], [50, 100]), road("wood", [74, 0], [58, 32], [70, 66], [65, 100]), road("hill", [116, 0], [108, 40], [116, 68], [80, 100])], slots: [[44, 23], [32, 54], [95, 38], [9, 86], [51, 63], [95, 64], [76, 33], [98, 14]] },
  { id: "recipe", years: 6, start: 16, salary: 3, scam: {year: 2, ask: 4}, vary: {share: 1, size: [0.6, 0.8, 1, 1.2, 1.4]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 17, salary: 3, fill: 2, hp: [9, 50], vary: {share: 1, size: [0.6, 0.8, 1, 1.2, 1.4]}, waves: [[4, 0], [6, 1], [7, 2], [7, 2], [8, 0], [10, 2]], grow: [1.03, 1] }, from: { granary: 1, ranch: 1, field: 1, pact: 1, comp: 1, charm: 1, up: 2, fork: 3, deal: 3 }, bigOn: ["snow", "hill"], hp: [6, 84], grow: [1, 1.02], waves: [[4, 0], [6, 1], [8, 2], [8, 0], [9, 0], [10, 2]],
    roads: [road("wood", [26, 0], [16, 50], [50, 100]), road("snow", [60, 0], [72, 45], [62, 72], [65, 100]), road("hill", [104, 0], [116, 50], [80, 100])], slots: [[48, 22], [8, 15], [96, 42], [12, 75], [53, 50], [116, 79], [34, 46], [80, 14]] },
  { id: "notes", years: 6, start: 2, salary: 10, loan: {lot: 5, rate: 0.6, max: 15, per: 3}, cheap: { lot: 5, rate: 0.05, max: 10, per: 3 }, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 3, salary: 12, fill: 3, hp: [6, 20], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [6, 2], [7, 2], [8, 2], [11, 2]], grow: [1.03, 1], loan: {lot: 5, rate: 0.6, max: 15, per: 3} }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood", "hill"], hp: [7, 28], grow: [1.03, 1], waves: [[4, 0], [5, 1], [6, 1], [7, 2], [8, 1], [10, 2]],
    roads: [road("sea", [10, 0], [26, 42], [14, 72], [50, 100]), road("wood", [68, 0], [74, 34], [62, 66], [65, 100]), road("hill", [120, 0], [106, 34], [118, 68], [80, 100])], slots: [[56, 30], [34, 66], [96, 62], [122, 88], [35, 20], [77, 71], [86, 17], [8, 42]] },
  { id: "sea", years: 7, start: 21, salary: 8, bad: { from: [3, 4, 5], len: 2, pay: 0.3, hits: ["ship"] }, boost: {ship: 1.4}, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 4, fill: 4, hp: [7, 29], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [6, 2], [6, 2], [6, 1], [6, 0], [6, 2]], grow: [1.03, 1.02] }, from: { granary: 1, ranch: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [8, 52], grow: [1.07, 1.05], waves: [[5, 0], [6, 1], [9, 2], [9, 1], [9, 1], [9, 1], [9, 3]],
    roads: [road("sea", [34, 0], [26, 30], [10, 60], [50, 100]), road("snow", [76, 0], [66, 55], [65, 100]), road("hill", [112, 0], [120, 40], [104, 70], [80, 100])], slots: [[101, 33], [51, 58], [16, 90], [54, 31], [8, 29], [109, 90], [81, 59], [31, 58]] },
  { id: "rest", years: 9, start: 19, salary: 6, retire: 6, vary: {share: 1, size: [0.7, 0.8, 1, 1.2, 1.3]}, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 6, fill: 1, hp: [7, 35], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [6, 1], [6, 1], [6, 1], [6, 1], [8, 2], [8, 2], [8, 1], [8, 2]], grow: [1.05, 1] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, pact: 1, comp: 1, up: 2, fork: 3, deal: 3 }, bigOn: ["snow", "hill"], hp: [8, 63], grow: [1.05, 1.05], waves: [[4, 0], [5, 1], [5, 0], [5, 2], [5, 3], [5, 1], [5, 2], [5, 1], [5, 2]],
    roads: [road("wood", [18, 0], [12, 30], [26, 60], [50, 100]), road("snow", [58, 0], [62, 30], [72, 60], [65, 100]), road("hill", [98, 0], [116, 28], [110, 64], [80, 100])], slots: [[45, 14], [99, 32], [21, 87], [47, 63], [118, 85], [85, 56], [80, 29], [43, 37], [10, 64]] },
  { id: "heir", years: 9, start: 28, salary: 8, bad: { from: [3, 4], again: [7, 8], len: 2, pay: 0.7, fill: 1.5 }, vary: {share: 1, size: [0.7, 0.7, 1, 1.3, 1.3]}, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 20, salary: 5, fill: 2, hp: [8, 60], vary: {share: 1, size: [0.7, 0.8, 1, 1.1, 1.2]}, waves: [[4, 0], [5, 1], [5, 0], [5, 3], [5, 2], [6, 2], [6, 1], [6, 1], [6, 2]], grow: [1.05, 1.03] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, ship: 1, pact: 2, comp: 2, charm: 2, up: 2, fork: 3, deal: 4 }, bigOn: ["snow", "hill"], hp: [10, 178], grow: [1.07, 1.06], waves: [[4, 0], [6, 1], [6, 0], [6, 3], [6, 1], [7, 2], [7, 2], [7, 1], [7, 1]],
    roads: [road("wood", [23, 0], [24, 33], [24, 64], [12, 78], [50, 100]), road("snow", [73, 0], [69, 34], [62, 58], [65, 100]), road("hill", [108, 0], [108, 34], [119, 60], [80, 100])], slots: [[11, 45], [98, 52], [49, 42], [37, 16], [56, 19], [95, 22], [121, 23], [38, 72], [77, 63]] },
  // ── 第三章：故事每五關一段；新規則見下，其他是舊規則疊起來 ──
  // pays：每年薪水抽幾倍；live：第 2 年起每年一定要付的生活費，每少 per 萬拆一格；learn：付 cost 學手藝，隔年起薪水多 add；swing：投資的價錢每年抽幾倍（第 1 年一定最貴，壞年頭一定最便宜）；dud：開局就有一座賠錢的牧場
  // lend：第 year 年朋友來借錢（ask 少借／多借），借了之後每年幫忙擋 help 件小意外，odds 抽到 1 才還；rent：每年房租 each，或花 buy 買下；stay 抽這次住幾年
  { id: "tide", years: 7, start: 26, salary: 14, live: { each: 7, per: 1 }, boost: { ranch: 0.7, field: 0.5 }, pays: [0, 0, 1, 2, 2], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 26, salary: 14, fill: 2, hp: [8, 31], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 2], [7, 2], [7, 1], [8, 1], [8, 2]], grow: [1.03, 1.07] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [9, 36], grow: [1.03, 1.07], waves: [[4, 0], [5, 1], [7, 2], [8, 2], [8, 1], [9, 1], [9, 2]],
    roads: [road("sea", [30, 0], [26, 27], [22, 65], [50, 100]), road("wood", [62, 0], [67, 35], [65, 60], [65, 100]), road("hill", [105, 0], [105, 30], [113, 69], [80, 100])], slots: [[51, 32], [12, 21], [90, 67], [8, 47], [81, 44], [91, 19], [121, 29], [38, 58]] },
  { id: "craft", years: 7, start: 30, salary: 2, boost: { ranch: 1.2, field: 0.6 }, learn: { cost: 8, add: 9 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 27, salary: 2, fill: 4, hp: [8, 55], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [7, 1], [7, 2], [7, 1], [8, 0], [8, 2]], grow: [1.03, 1.05] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [9, 59], grow: [1.03, 1], waves: [[5, 0], [7, 1], [11, 1], [11, 2], [11, 1], [12, 0], [12, 2]],
    roads: [road("sea", [20, 0], [24, 27], [15, 56], [50, 100]), road("snow", [68, 0], [63, 31], [63, 68], [65, 100]), road("hill", [105, 0], [105, 41], [118, 71], [80, 100])], slots: [[76, 43], [11, 78], [90, 19], [36, 53], [95, 64], [48, 29], [8, 26], [122, 37]] },
  { id: "swing", years: 7, start: 37, salary: 12, swing: [0.5, 1, 1, 3, 4], boost: { ranch: 0.8, field: 0.6 }, vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 26, salary: 10, fill: 4, hp: [7, 40], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 2], [8, 1], [8, 2], [8, 1], [9, 1], [9, 2]], grow: [1.03, 1.07] }, from: { granary: 1, ranch: 1, field: 1, pact: 2, comp: 2, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [7, 99], grow: [1.07, 1.03], waves: [[4, 0], [5, 2], [10, 1], [11, 2], [11, 1], [11, 1], [11, 3]],
    roads: [road("wood", [21, 0], [24, 35], [17, 71], [50, 100]), road("snow", [64, 0], [62, 38], [74, 63], [65, 100]), road("hill", [103, 0], [118, 27], [108, 65], [80, 100])], slots: [[80, 38], [122, 73], [38, 62], [37, 39], [100, 36], [49, 16], [8, 39], [57, 68]] },
  { id: "rain", years: 7, start: 18, salary: 18, live: { each: 3, per: 1 }, boost: { ranch: 0.7, field: 0.8 }, pays: [0, 0.5, 1, 1.5, 2], vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 19, salary: 16, fill: 2, hp: [7, 44], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[3, 0], [5, 1], [6, 1], [6, 2], [7, 1], [8, 1], [9, 1]], grow: [1.03, 1.03], boost: { ranch: 0.7, field: 1.4 }, pays: [0.2, 0.5, 1, 1.5, 1.8] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [7, 43], grow: [1, 1.03], waves: [[3, 0], [4, 1], [6, 1], [6, 2], [6, 1], [6, 1], [6, 1]],
    roads: [road("sea", [30, 0], [21, 39], [25, 65], [50, 100]), road("wood", [65, 0], [65, 34], [64, 66], [65, 100]), road("snow", [114, 0], [106, 43], [118, 67], [80, 100])], slots: [[97, 63], [10, 62], [79, 19], [51, 42], [8, 30], [122, 39], [78, 50], [51, 19]] },
  { id: "slump", years: 7, start: 26, salary: 6, bad: { from: [3, 4], len: 2 }, swing: [0.5, 1, 1, 2, 3], boost: { ranch: 0.6, field: 0.5 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 28, salary: 5, fill: 4, hp: [9, 26], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [4, 1], [5, 1], [5, 2], [5, 1], [6, 1], [7, 2]], grow: [1.03, 1.05], boost: { ranch: 0.8, field: 0.7 }, swing: [0.5, 0.75, 1, 2, 3] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["wood", "hill"], hp: [9, 28], grow: [1.03, 1], waves: [[4, 0], [5, 1], [7, 1], [7, 2], [7, 1], [8, 0], [8, 2]],
    roads: [road("wood", [34, 0], [21, 27], [18, 74], [50, 100]), road("snow", [56, 0], [62, 37], [72, 62], [65, 100]), road("hill", [107, 0], [106, 30], [109, 68], [80, 100])], slots: [[93, 31], [54, 66], [34, 65], [94, 56], [74, 15], [34, 40], [122, 62], [122, 36]] },
  { id: "dud", years: 6, start: 13, salary: 7, dud: { pay: 1, fee: 3, back: 2 }, vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 12, salary: 8, fill: 2, hp: [7, 34], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [7, 0], [7, 2], [8, 1], [9, 2]], grow: [1.03, 1] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [8, 35], grow: [1.02, 1], waves: [[4, 0], [5, 1], [8, 0], [8, 2], [8, 1], [9, 2]],
    roads: [road("sea", [28, 0], [22, 35], [11, 61], [50, 100]), road("wood", [73, 0], [65, 40], [74, 64], [65, 100]), road("hill", [115, 0], [106, 31], [114, 65], [80, 100])], slots: [[53, 23], [13, 89], [113, 90], [34, 56], [83, 31], [57, 64], [96, 54], [10, 19], [122, 31]] },
  { id: "friend", years: 6, start: 19, salary: 3, lend: { year: 2, ask: [3, 12], help: 1, odds: [0, 0, 0, 1] }, vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 16, salary: 4, fill: 3, hp: [7, 47], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [6, 1], [8, 0], [8, 2], [8, 1], [8, 2]], grow: [1.03, 1.03], lend: { year: 2, ask: [3, 15], help: 2, odds: [0, 0, 1] } }, from: { granary: 1, ranch: 1, field: 1, pact: 1, comp: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [10, 64], grow: [1.02, 1], waves: [[4, 0], [5, 1], [8, 0], [8, 3], [8, 1], [9, 2]],
    roads: [road("sea", [21, 0], [24, 33], [15, 57], [50, 100]), road("snow", [59, 0], [59, 33], [70, 62], [65, 100]), road("hill", [115, 0], [105, 44], [107, 68], [80, 100])], slots: [[92, 28], [34, 53], [73, 23], [121, 50], [8, 75], [8, 20], [54, 66], [92, 52]] },
  { id: "lease", years: 7, start: 43, salary: 4, rent: { each: 9, buy: 16, stay: [2, 7], per: 1 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 43, salary: 7, fill: 4, hp: [8, 39], vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, waves: [[5, 0], [6, 2], [8, 2], [9, 3], [9, 2], [10, 0], [11, 2]], grow: [1.02, 1.05] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [9, 36], grow: [1.02, 1.05], waves: [[5, 0], [6, 2], [9, 2], [10, 3], [10, 2], [11, 0], [13, 2]],
    roads: [road("sea", [13, 0], [25, 40], [13, 70], [50, 100]), road("wood", [70, 0], [64, 42], [59, 62], [65, 100]), road("snow", [118, 0], [119, 38], [117, 60], [80, 100])], slots: [[102, 47], [35, 64], [50, 33], [76, 62], [8, 38], [121, 80], [81, 30], [104, 18]] },
  { id: "weed", years: 7, start: 23, salary: 2, bad: { from: [4, 5], len: 2, rebound: [0.5, 1, 1.5] }, dud: { pay: 1, fee: 3, back: 2 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 2, fill: 2, hp: [8, 19], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 2], [7, 1], [7, 2], [7, 1], [8, 1], [8, 2]], grow: [1.07, 1.05] }, from: { granary: 1, ranch: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "wood"], hp: [9, 29], grow: [1.07, 1.05], waves: [[4, 0], [5, 2], [8, 0], [8, 2], [8, 1], [8, 1], [8, 2]],
    roads: [road("sea", [19, 0], [20, 27], [16, 72], [50, 100]), road("wood", [57, 0], [57, 29], [70, 60], [65, 100]), road("hill", [107, 0], [109, 36], [111, 57], [80, 100])], slots: [[90, 22], [54, 66], [33, 15], [31, 63], [83, 54], [113, 83], [70, 17], [122, 24], [33, 38]] },
  { id: "far", years: 9, start: 31, salary: 9, bad: { from: [4, 5], len: 3, pay: 0.7, fill: 1.5 }, pays: [0, 0.4, 1, 1.6, 2], swing: [0.5, 0.75, 1, 2, 3], dud: { pay: 1, fee: 6, back: 2 }, learn: { cost: 12, add: 4 }, boost: { ranch: 1.2, field: 0.5 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 28, salary: 9, fill: 3, hp: [6, 85], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [6, 1], [6, 1], [6, 2], [6, 1], [6, 3], [6, 1], [7, 1], [7, 3]], grow: [1.02, 1.05] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, ship: 1, pact: 2, comp: 2, up: 2, fork: 3, deal: 4 }, bigOn: ["snow", "hill"], hp: [7, 117], grow: [1.02, 1.05], waves: [[4, 0], [6, 1], [6, 1], [6, 2], [7, 1], [7, 3], [7, 1], [8, 1], [8, 3]],
    roads: [road("wood", [11, 0], [25, 29], [19, 61], [50, 100]), road("snow", [71, 0], [69, 37], [70, 61], [65, 100]), road("hill", [108, 0], [107, 31], [111, 68], [80, 100])], slots: [[12, 80], [121, 30], [56, 30], [8, 36], [55, 66], [36, 56], [83, 56], [113, 90], [94, 19]] },
  // ── 第四章 ──
  // fog：第 from 年起起霧，每年只看得到一條路的件數；rise：第 year 年起借糧的利息變成 rate；kid：第 year 年起每年多付 each
  // plan：洛基賣金杯，付現 price 或每年付 each 到最後（有了金杯，鄰居每年幫忙擋 help 件）；gold：第 year 年多拿到 sum；climb：保費每年漲幾倍
  { id: "fog", years: 7, start: 21, salary: 2, fog: { from: 2 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 2, fill: 4, hp: [9, 23], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 2], [6, 1], [6, 3], [6, 1], [6, 0], [7, 1]], grow: [1.07, 1] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [9, 28], grow: [1.07, 1.02], waves: [[4, 0], [5, 2], [7, 1], [7, 2], [7, 1], [7, 0], [8, 1]],
    roads: [road("sea", [26, 0], [8, 28], [24, 61], [50, 100]), road("wood", [63, 0], [63, 30], [61, 64], [65, 100]), road("snow", [119, 0], [108, 38], [119, 67], [80, 100])], slots: [[28, 28], [95, 37], [77, 72], [97, 64], [11, 71], [48, 28], [76, 27], [99, 14]] },
  { id: "rates", years: 7, start: 3, salary: 9, loan: { lot: 5, rate: 0.2, max: 15, per: 4 }, rise: { year: 4, rate: 0.6 }, vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 4, salary: 11, fill: 1, hp: [7, 28], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[3, 0], [4, 1], [5, 1], [5, 2], [5, 1], [5, 1], [5, 2]], grow: [1.03, 1] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["wood", "hill"], hp: [8, 32], grow: [1.03, 1], waves: [[3, 0], [4, 1], [6, 1], [6, 2], [6, 1], [6, 1], [6, 2]],
    roads: [road("wood", [25, 0], [24, 36], [13, 60], [50, 100]), road("snow", [62, 0], [68, 33], [61, 68], [65, 100]), road("hill", [105, 0], [106, 26], [115, 70], [80, 100])], slots: [[78, 71], [35, 58], [122, 20], [11, 24], [92, 39], [52, 28], [98, 62], [12, 86]] },
  { id: "baby", years: 7, start: 34, salary: 14, kid: { year: 3, each: 11, per: 1 }, boost: { ranch: 0.6, field: 0.8 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 32, salary: 13, fill: 3, hp: [10, 38], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [6, 2], [7, 0], [9, 1], [9, 1], [11, 1], [12, 2]], grow: [1.07, 1.03] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [11, 44], grow: [1.07, 1.03], waves: [[4, 0], [6, 2], [8, 0], [10, 1], [10, 1], [12, 1], [13, 2]],
    roads: [road("sea", [19, 0], [18, 38], [15, 71], [50, 100]), road("snow", [77, 0], [59, 28], [71, 61], [65, 100]), road("hill", [110, 0], [104, 38], [120, 66], [80, 100])], slots: [[32, 37], [52, 68], [96, 60], [121, 26], [36, 14], [79, 33], [33, 65], [120, 88]] },
  { id: "mist", years: 6, start: 22, salary: 11, fog: { from: 2 }, goal: { year: 4, cost: 30, per: 1 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 28, salary: 9, fill: 3, hp: [6, 31], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[5, 0], [5, 1], [6, 1], [6, 2], [7, 1], [7, 0]], grow: [1.07, 1.07], goal: { year: 4, cost: 27, per: 2 } }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [6, 32], grow: [1.03, 1.02], waves: [[4, 0], [5, 1], [7, 1], [7, 2], [8, 1], [9, 2]],
    roads: [road("sea", [11, 0], [16, 30], [13, 67], [50, 100]), road("wood", [65, 0], [67, 36], [63, 65], [65, 100]), road("hill", [108, 0], [106, 31], [118, 63], [80, 100])], slots: [[49, 59], [31, 24], [93, 22], [122, 29], [77, 68], [29, 49], [50, 35], [98, 58]] },
  { id: "port", years: 7, start: 3, salary: 14, loan: { lot: 5, rate: 0.2, max: 15, per: 3 }, rise: { year: 4, rate: 0.6 }, pays: [0.2, 0.5, 1, 1.5, 1.8], live: { each: 3, per: 1 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 2, salary: 14, fill: 1, hp: [7, 20], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 1], [6, 2], [6, 1], [7, 1], [7, 3]], grow: [1.03, 1.03] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [8, 23], grow: [1.03, 1.03], waves: [[4, 0], [5, 1], [7, 1], [7, 2], [7, 1], [8, 1], [8, 3]],
    roads: [road("sea", [27, 0], [25, 41], [19, 66], [50, 100]), road("wood", [71, 0], [61, 40], [63, 66], [65, 100]), road("snow", [116, 0], [106, 34], [112, 65], [80, 100])], slots: [[84, 25], [11, 17], [122, 82], [51, 15], [37, 61], [95, 55], [76, 49], [122, 37], [8, 45]] },
  { id: "cup", years: 7, start: 17, salary: 3, plan: { year: 2, price: 12, each: 7, help: 1 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 3, fill: 3, hp: [7, 37], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 1], [6, 2], [6, 1], [7, 1], [7, 2]], grow: [1.03, 1.03] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [8, 43], grow: [1.03, 1.03], waves: [[4, 0], [5, 1], [7, 0], [7, 2], [7, 1], [7, 1], [7, 2]],
    roads: [road("wood", [25, 0], [22, 40], [22, 73], [50, 100]), road("snow", [61, 0], [62, 35], [69, 63], [65, 100]), road("hill", [114, 0], [108, 41], [107, 70], [80, 100])], slots: [[78, 26], [92, 59], [9, 66], [48, 19], [122, 74], [9, 17], [35, 55], [54, 68], [122, 46]] },
  { id: "gold", years: 7, start: 21, salary: 2, gold: { year: 3, sum: 14 }, boost: { ranch: 0.8, field: 0.6 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 2, fill: 3, hp: [8, 27], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [6, 0], [6, 2], [6, 1], [6, 1], [6, 3]], grow: [1.07, 1] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [9, 31], grow: [1.07, 1], waves: [[5, 0], [6, 1], [8, 0], [8, 2], [8, 1], [8, 1], [8, 3]],
    roads: [road("sea", [22, 0], [24, 34], [12, 73], [50, 100]), road("wood", [62, 0], [61, 31], [63, 64], [65, 100]), road("hill", [101, 0], [114, 36], [119, 69], [80, 100])], slots: [[33, 64], [78, 60], [95, 33], [102, 59], [48, 41], [8, 22], [76, 22], [47, 16]] },
  { id: "climb", years: 7, start: 19, salary: 12, climb: 1.3, fee: 2.5, vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 20, salary: 8, fill: 3, hp: [8, 85], vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, waves: [[4, 0], [4, 1], [5, 1], [5, 2], [5, 1], [5, 1], [5, 2]], grow: [1.03, 1.02] }, from: { granary: 1, ranch: 1, field: 1, pact: 1, comp: 1, up: 2, fork: 3, deal: 3 }, bigOn: ["snow", "hill"], hp: [6, 142], grow: [1.03, 1.03], waves: [[4, 0], [4, 1], [6, 1], [6, 2], [6, 0], [6, 1], [7, 2]],
    roads: [road("sea", [25, 0], [22, 39], [12, 58], [50, 100]), road("snow", [74, 0], [57, 44], [71, 65], [65, 100]), road("hill", [103, 0], [114, 36], [112, 65], [80, 100])], slots: [[99, 49], [33, 53], [49, 20], [53, 68], [16, 87], [119, 84], [77, 39], [9, 24]] },
  { id: "nest", years: 7, start: 29, salary: 7, raise: { year: 2, add: 2 }, feast: { year: 2, gift: 5, cost: 9 }, kid: { year: 4, each: 10, per: 1 }, boost: { ranch: 0.7, field: 0.6 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 20, salary: 5, fill: 2, hp: [7, 26], vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, waves: [[4, 0], [6, 1], [7, 2], [7, 2], [7, 1], [8, 1], [8, 2]], grow: [1, 1.03], feast: { year: 2, gift: 3, cost: 6 }, kid: { year: 4, each: 5, per: 2 }, boost: { ranch: 0.8, field: 0.5 } }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [9, 22], grow: [1, 1.03], waves: [[4, 0], [6, 1], [8, 2], [8, 2], [8, 1], [8, 1], [8, 2]],
    roads: [road("sea", [34, 0], [23, 31], [22, 74], [50, 100]), road("wood", [77, 0], [63, 44], [60, 67], [65, 100]), road("hill", [108, 0], [109, 28], [117, 65], [80, 100])], slots: [[55, 16], [10, 19], [95, 22], [8, 68], [122, 16], [47, 58], [98, 59], [78, 58], [9, 45]] },
  { id: "storm", years: 9, start: 22, salary: 10, bad: { from: [4, 5], len: 3, pay: 0.7, fill: 1.5 }, fog: { from: 3 }, kid: { year: 3, each: 3, per: 1 }, climb: 1.15, vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 8, fill: 4, hp: [6, 49], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [5, 1], [5, 2], [5, 1], [5, 2], [5, 1], [5, 1], [5, 2]], grow: [1.03, 1.05] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, ship: 1, pact: 2, comp: 2, up: 2, fork: 3, deal: 4 }, bigOn: ["snow", "hill"], hp: [7, 56], grow: [1.03, 1.05], waves: [[4, 0], [5, 1], [6, 1], [6, 2], [6, 1], [7, 2], [7, 1], [7, 1], [7, 2]],
    roads: [road("sea", [15, 0], [16, 32], [16, 57], [50, 100]), road("snow", [64, 0], [67, 33], [65, 68], [65, 100]), road("hill", [109, 0], [111, 36], [118, 68], [80, 100])], slots: [[11, 78], [99, 63], [79, 70], [52, 60], [31, 18], [92, 15], [52, 27], [94, 40], [32, 48]] },
  // ── 第五章：全部是前面規則的組合 ──
  { id: "aged", years: 8, start: 16, salary: 6, age: 0.4, cut: { ranch: 0.8 }, boost: { ranch: 0.8 }, vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 16, salary: 6, fill: 2, hp: [9, 35], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[5, 0], [7, 1], [7, 1], [7, 3], [8, 2], [8, 1], [9, 1], [11, 2]], grow: [1.03, 1.03], age: 0.15, boost: { ranch: 1 } }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [10, 56], grow: [1.03, 1.03], waves: [[5, 0], [6, 1], [7, 1], [7, 3], [8, 2], [8, 1], [9, 1], [11, 2]],
    roads: [road("sea", [19, 0], [20, 41], [15, 62], [50, 100]), road("snow", [55, 0], [70, 30], [65, 59], [65, 100]), road("hill", [104, 0], [109, 42], [120, 65], [80, 100])], slots: [[33, 23], [98, 60], [52, 59], [91, 18], [33, 46], [52, 34], [79, 69], [122, 17]] },
  { id: "dock", years: 7, start: 36, salary: 8, bad: { from: [5, 6], len: 1, pay: 0, hits: ["ranch"], live: 18, per: 1 }, goal: { year: 3, cost: 25, per: 1 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, fill: 2, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 35, salary: 8, fill: 2, hp: [6, 28], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [7, 1], [8, 2], [8, 0], [8, 0], [8, 2]], grow: [1.02, 1.02], goal: { year: 3, cost: 20, per: 1 } }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [6, 32], grow: [1.02, 1.02], waves: [[4, 0], [5, 1], [8, 1], [9, 2], [9, 0], [9, 0], [9, 1]],
    roads: [road("sea", [26, 0], [22, 27], [23, 70], [50, 100]), road("wood", [70, 0], [73, 34], [74, 65], [65, 100]), road("hill", [99, 0], [106, 36], [120, 65], [80, 100])], slots: [[37, 24], [58, 26], [122, 31], [39, 60], [58, 57], [98, 57], [9, 58], [9, 16]] },
  { id: "trick", years: 6, start: 3, salary: 10, loan: { lot: 5, rate: 0.2, max: 20, per: 4 }, scam: { year: 2, ask: 5 }, vary: { share: 1, size: [0.6, 0.8, 1, 1.2, 1.4] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 3, salary: 12, fill: 1, hp: [6, 24], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [6, 1], [7, 2], [7, 1], [8, 2]], grow: [1.03, 1.03] }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [7, 28], grow: [1.03, 1.03], waves: [[4, 0], [5, 1], [7, 1], [8, 2], [8, 1], [9, 2]],
    roads: [road("sea", [31, 0], [24, 40], [19, 70], [50, 100]), road("wood", [69, 0], [64, 44], [74, 61], [65, 100]), road("hill", [113, 0], [119, 43], [117, 60], [80, 100])], slots: [[121, 84], [82, 39], [37, 61], [52, 25], [9, 42], [101, 26], [12, 15], [57, 65], [103, 49]] },
  { id: "late", years: 9, start: 21, salary: 2, price: 1.11, retire: 6, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 5, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 3, fill: 4, hp: [7, 34], vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, waves: [[4, 0], [5, 1], [5, 1], [5, 2], [5, 1], [6, 2], [7, 1], [7, 1], [7, 1]], grow: [1.07, 1], price: 1.13 }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [8, 39], grow: [1.05, 1], waves: [[4, 0], [5, 1], [6, 1], [6, 2], [6, 1], [7, 2], [8, 1], [8, 0], [8, 1]],
    roads: [road("snow", [14, 0], [25, 31], [19, 63], [50, 100]), road("wood", [59, 0], [60, 44], [69, 58], [65, 100]), road("hill", [113, 0], [104, 27], [112, 68], [80, 100])], slots: [[75, 35], [37, 55], [119, 84], [16, 87], [93, 64], [122, 27], [8, 31], [46, 19]] },
  { id: "dark", years: 9, start: 24, salary: 6, bad: { from: [4, 5, 6], len: 3, pay: 0.7, fill: 1.5 }, fog: { from: 2 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 24, salary: 6, fill: 2, hp: [8, 41], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 0], [6, 2], [6, 1], [6, 2], [7, 1], [7, 1], [7, 2]], grow: [1.07, 1.05] }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [9, 47], grow: [1.07, 1.05], waves: [[4, 0], [5, 1], [7, 0], [7, 2], [7, 1], [7, 2], [8, 1], [8, 1], [8, 2]],
    roads: [road("sea", [27, 0], [25, 35], [27, 68], [50, 100]), road("snow", [61, 0], [68, 30], [65, 58], [65, 100]), road("hill", [109, 0], [109, 42], [108, 72], [80, 100])], slots: [[53, 32], [95, 16], [12, 68], [10, 44], [79, 59], [122, 32], [52, 60], [12, 19], [122, 56]] },
  { id: "tabs", years: 7, start: 18, salary: 2, lend: { year: 3, ask: [4, 14], help: 1, odds: [0, 0, 1] }, plan: { year: 2, price: 11, each: 5, help: 2 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 18, salary: 2, fill: 1, hp: [7, 31], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 0], [6, 2], [6, 1], [6, 1], [6, 2]], grow: [1.03, 1.03], plan: { year: 2, price: 10, each: 6, help: 1 } }, from: { granary: 1, shed: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["snow", "hill"], hp: [8, 36], grow: [1.02, 1.07], waves: [[4, 0], [5, 1], [7, 0], [7, 2], [7, 1], [7, 1], [7, 3]],
    roads: [road("wood", [23, 0], [25, 32], [26, 62], [50, 100]), road("snow", [67, 0], [66, 33], [61, 63], [65, 100]), road("hill", [102, 0], [106, 34], [107, 72], [80, 100])], slots: [[11, 54], [52, 19], [92, 55], [121, 56], [39, 47], [80, 21], [10, 28], [122, 23]] },
  { id: "busy", years: 7, start: 30, salary: 2, kid: { year: 3, each: 10, per: 1 }, learn: { cost: 9, add: 12 }, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 4, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 41, salary: 2, fill: 5, hp: [7, 59], vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, waves: [[5, 0], [7, 1], [9, 1], [9, 2], [9, 1], [9, 1], [9, 2]], grow: [1.05, 1], kid: { year: 3, each: 10, per: 2 }, learn: { cost: 8, add: 8 } }, from: { granary: 1, ice: 1, ranch: 1, field: 1, up: 2, fork: 3 }, bigOn: ["sea", "snow"], hp: [10, 48], grow: [1.05, 1], waves: [[4, 0], [6, 1], [9, 1], [9, 1], [9, 1], [10, 1], [10, 2]],
    roads: [road("sea", [10, 0], [10, 34], [16, 67], [50, 100]), road("wood", [67, 0], [57, 38], [68, 59], [65, 100]), road("snow", [116, 0], [112, 37], [119, 72], [80, 100])], slots: [[30, 53], [97, 16], [75, 37], [101, 64], [46, 20], [25, 28], [98, 39], [81, 71]] },
  { id: "crash", years: 8, start: 33, salary: 2, bad: { from: [4, 5], len: 1, boom: { loki: 3, price: 1.5, pay: 1.3 } }, swing: [0.5, 0.5, 1, 3, 4], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, fill: 3, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 31, salary: 2, fill: 3, hp: [6, 34], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[3, 0], [4, 1], [4, 1], [4, 2], [5, 2], [5, 1], [5, 1], [6, 3]], grow: [1.02, 1.07] }, from: { granary: 1, shed: 1, field: 1, ship: 1, up: 2, fork: 3 }, bigOn: ["sea", "hill"], hp: [8, 39], grow: [1.02, 1.07], waves: [[3, 0], [4, 1], [5, 2], [5, 1], [6, 2], [6, 1], [6, 1], [6, 3]],
    roads: [road("sea", [29, 0], [24, 39], [25, 72], [50, 100]), road("wood", [65, 0], [66, 38], [62, 62], [65, 100]), road("hill", [104, 0], [107, 44], [111, 64], [80, 100])], slots: [[79, 31], [11, 54], [119, 17], [9, 27], [79, 62], [52, 26], [38, 53], [122, 43]] },
  { id: "elder", years: 9, start: 21, salary: 2, retire: 6, climb: 1.3, fee: 2, vary: { share: 1, size: [0.7, 0.7, 1, 1.3, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 25, salary: 2, fill: 2, hp: [7, 62], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[3, 0], [4, 1], [4, 2], [4, 0], [4, 1], [4, 2], [5, 1], [5, 0], [5, 2]], grow: [1, 1.07], climb: 1.4 }, from: { granary: 1, ranch: 1, field: 1, pact: 1, comp: 1, up: 2, fork: 3, deal: 3 }, bigOn: ["snow", "hill"], hp: [6, 62], grow: [1.03, 1.07], waves: [[4, 0], [5, 1], [6, 1], [6, 1], [6, 1], [6, 2], [6, 1], [6, 0], [6, 2]],
    roads: [road("snow", [21, 0], [21, 34], [22, 60], [50, 100]), road("wood", [58, 0], [70, 41], [70, 59], [65, 100]), road("hill", [105, 0], [106, 32], [117, 58], [80, 100])], slots: [[95, 48], [17, 83], [56, 49], [120, 23], [36, 50], [80, 20], [115, 87], [46, 20], [8, 23]] },
  { id: "last", years: 10, start: 20, salary: 7, bad: { from: [4, 5], len: 4, pay: 0.7, fill: 1.5 }, fog: { from: 3 }, kid: { year: 3, each: 3, per: 1 }, climb: 1.1, age: 0.25, vary: { share: 1, size: [0.7, 0.8, 1, 1.2, 1.3] }, fill: 1, move: 1, save: 2, range: 24,
    easy: { move: 0, save: 3, bigDmg: 3, start: 23, salary: 7, fill: 1, hp: [7, 49], vary: { share: 1, size: [0.7, 0.8, 1, 1.1, 1.2] }, waves: [[4, 0], [5, 1], [6, 1], [6, 2], [6, 1], [6, 2], [7, 1], [7, 1], [7, 1], [7, 2]], grow: [1.03, 1.03] }, from: { granary: 1, ice: 1, shed: 1, ranch: 1, field: 1, ship: 1, pact: 2, comp: 2, charm: 2, up: 2, fork: 3, deal: 4 }, bigOn: ["snow", "hill"], hp: [8, 56], grow: [1.03, 1.03], waves: [[4, 0], [5, 1], [7, 1], [7, 2], [7, 1], [7, 2], [8, 1], [8, 1], [8, 1], [8, 2]],
    roads: [road("wood", [21, 0], [22, 31], [12, 67], [50, 100]), road("snow", [73, 0], [70, 29], [63, 60], [65, 100]), road("hill", [113, 0], [109, 32], [108, 63], [80, 100])], slots: [[36, 34], [85, 20], [113, 85], [55, 22], [95, 50], [8, 21], [50, 64], [122, 43], [30, 60]] },
];
/** 普通難度：把 easy 蓋上去（只放寬數字，地圖和規則一樣）。 */
const EASY = LEVELS.map((l) => ({ ...l, ...l.easy }));
export const rules = (s) => (s.hard ? LEVELS : EASY)[s.level];
const L = rules;

/** 路 r 在 y 的 x。 */
export function roadX(l, r, y) {
  const p = LEVELS[l].roads[r].pts; let i = 1; while (i < p.length - 1 && y > p[i][1]) i++;
  const [x0, y0] = p[i - 1], [x1, y1] = p[i]; return x0 + (x1 - x0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
}
export const covers = (l, slot, r, y, range = LEVELS[l].range) => Math.hypot(roadX(l, r, y) - LEVELS[l].slots[slot][0], y - LEVELS[l].slots[slot][1]) <= range;
/** 這種建築在這塊地顧得到路 r 的 y 嗎。保險塔看得比較遠，但只管自己那條路。 */
export const sees = (l, slot, r, y, type, fork) => (CFG[type]?.kind === "insure" ? LEVELS[l].roads[r].k === CFG[type].on && covers(l, slot, r, y, CFG.range) : covers(l, slot, r, y, CFG[type]?.forks?.[fork]?.set?.range));

function rng(s) { let a = s.seed >>> 0; s.seed = (a + 0x6d2b79f5) >>> 0; a = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
const pick = (s, a) => a[Math.floor(rng(s) * a.length)];
/** 洗牌輪流抽：不會整年都擠同一條路（少看一點運氣）。 */
const dealer = (s, all) => { let bag = []; return () => { if (!bag.length) { bag = [...all]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); }; };
/** 這一年會來什麼：年初就排好，渡鴉照這張表預告。 */
function wave(s) {
  const l = L(s), out = [], y = s.year - 1, z = s.size[y], a = dealer(s, l.roads.map((_, i) => i)), b = dealer(s, l.roads.flatMap((r, i) => (l.bigOn.includes(r.k) ? [i] : [])));
  const small = Math.max(1, Math.round(l.waves[y][0] * z) - (s.friend || 0)), big = Math.max(0, l.waves[y][1] + (z > 1 ? 1 : z < 1 ? -1 : 0));
  for (let i = 0; i < small; i++) out.push({ road: i < small * l.vary.share ? s.busy[y] : a(), big: false });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  for (let i = 0; i < big; i++) out.splice(Math.min(1, out.length) + Math.floor(rng(s) * out.length), 0, { road: b(), big: true });
  const hp = (big) => Math.round(l.hp[+big] * (l.grow[+big] * (l.price || 1)) ** y);
  return out.map((e, i) => ({ ...e, at: 0.5 + i * CFG.gap, y: -1, hp: hp(e.big), max: hp(e.big), state: "wait" }));
}

export function newGame(level, seed, hard = false) {
  const l = rules({ level, hard }), s = { v: VERSION, level, hard, seed: seed >>> 0, year: 1, money: l.start, house: CFG.house, slots: l.slots.map(() => null), phase: "plan", t: 0, foes: [], loki: false, sold: 0, rebound: 0, debt: 0, stats: { fixed: 0, covered: 0, lostSmall: 0, lostBig: 0, empty: 0, fee: 0, saved: 0, cash: 0, debt: 0 }, had: {} };
  s.cold = l.bad ? pick(s, l.bad.from) : 0;  // 壞年頭從第幾年開始
  if (l.bad?.again) s.cold2 = pick(s, l.bad.again);
  // 每年哪條路最忙（busy）、是平年還是荒年（size），整局抽好；每局的總量一樣，只有順序不同
  const a = dealer(s, l.roads.map((_, i) => i)), z = dealer(s, l.vary.size); s.busy = l.waves.map(a); s.size = l.waves.map((_, i) => (i ? z() : 1));
  if (l.pays) s.luck = l.waves.map(dealer(s, l.pays));
  if (l.swing) s.tag = l.waves.map(dealer(s, l.swing)); // 第 1 年一定最貴：等得住的人才買得便宜
  if (l.swing) s.tag[0] = Math.max(...l.swing);
  if (l.rent) s.stay = pick(s, l.rent.stay);
  if (l.fog) s.clear = l.waves.map(dealer(s, l.roads.map((_, i) => i)));
  if (l.dud) s.slots[0] = { type: "ranch", tier: 0, fork: "", stock: 0, left: 0, paid: 0, dud: true };
  s.foes = wave(s); return s;
}
/** 起霧：今年看不到路 r 有幾件。 */
export const hidden = (s, r) => !!L(s).fog && s.year >= L(s).fog.from && s.clear[s.year - 1] !== r;
const len = (s) => L(s).bad?.len || 1;
/** 壞年頭：牛瘟、大寒冬（投資收入變少或沒有）、市集崩跌（只有商船）。 */
export const since = (s) => [s.cold, s.cold2].find((c) => c > 0 && s.year >= c && s.year < c + len(s)) || 0;  // 現在這次壞年頭從哪年開始，0＝不是
export const plagued = (s) => since(s) > 0;
/** 壞年頭有沒有打中這種投資。 */
export const struck = (s, type) => plagued(s) && !fair(s) && (L(s).bad.hits?.includes(type) ?? true);
/** 大寒冬第幾年，0＝不是。 */
export const winter = (s) => (L(s).bad?.fill && plagued(s) ? s.year - since(s) + 1 : 0);
export const fair = (s) => L(s).bad?.boom;
/** 洛基來的那一年：壞年頭的第一年勸你賣；市集那關是漲得最熱的時候勸你加碼。 */
export const lokiYear = (s) => { const l = L(s), t = l.feast || l.scam || l.plan || l.gold; return t ? s.year === t.year || (!!l.scam && s.year === t.year + 1) : fair(s) ? s.year === fair(s).loki : !l.bad?.hits && s.cold > 0 && s.year === since(s) && (s.year === s.cold || s.year === s.cold2); };

/* ── 建築的數值：底價 → 擴建 → 二選一 ── */
const apply = (u, k, v) => u?.set?.[k] ?? (u?.mul?.[k] ? v * u.mul[k] : v);
export function stat(b, k) { const c = CFG[b.type]; let v = c[k] ?? 0; if (b.tier) v = apply(c.up, k, v); if (b.fork) v = apply(c.forks[b.fork], k, v); return v; }
const priced = (s, n) => Math.round(n * (L(s).price || 1) ** (s.year - 1));
/** 市集那關，商船的價錢跟著熱度漲，崩跌後打回原價。 */
const hot = (s) => { const f = fair(s); return f && s.year < s.cold ? f.price ** (s.year - 1) : 1; };
/** 投資今年貴還是便宜（swing）：壞年頭一定最便宜。 */
export const tag = (s) => (!s.tag ? 1 : plagued(s) ? Math.min(...L(s).swing) : s.tag[s.year - 1]);
export const cost = (s, type) => priced(s, CFG[type].cost * (type === "ship" ? hot(s) : 1) * (CFG[type].kind === "invest" ? tag(s) : 1));
export const fee = (s, b) => (b.dud ? L(s).dud.fee : priced(s, stat(b, "fee") * (CFG[b.type].kind === "insure" ? (L(s).fee || 1) * (L(s).climb || 1) ** (s.year - 1) : 1)));
export const open = (s, k) => s.year >= (L(s).from[k] || Infinity);
export const full = (b) => stat(b, "stock");
export const canBuild = (s, i, type) => !s.slots[i] && open(s, type) && s.money >= cost(s, type) && s.phase !== "over";
export function build(s, i, type) {
  if (!canBuild(s, i, type)) return false;
  const b = { type, tier: 0, fork: "", stock: 0, left: CFG[type].times || 0, paid: cost(s, type) }; b.stock = full(b);
  if (tag(s) > 1.5 && CFG[type].kind === "invest") s.stats.dear = (s.stats.dear || 0) + 1;
  s.money -= b.paid; s.had[type] = (s.had[type] || 0) + 1; s.slots[i] = b; return true;
}
/** 這座下一步能怎麼升級：["up"]、兩個二選一，或沒有。保險的二選一另外開放（deal）。 */
export function ups(s, i) {
  const b = s.slots[i], c = b && CFG[b.type]; if (!b || b.fork || b.dud) return [];
  if (c.up && !b.tier) return open(s, "up") ? ["up"] : [];
  return c.forks && open(s, c.kind === "insure" ? "deal" : "fork") ? Object.keys(c.forks) : [];
}
export const upCost = (s, i, k) => { const c = CFG[s.slots[i].type]; return priced(s, (k === "up" ? c.up : c.forks[k]).cost); };
export const canUp = (s, i, k) => ups(s, i).includes(k) && s.money >= upCost(s, i, k) && s.phase !== "over";
export function upgrade(s, i, k) {
  if (!canUp(s, i, k)) return false; const b = s.slots[i], c = upCost(s, i, k), was = full(b), t = stat(b, "times");
  s.money -= c; if (k === "up") b.tier = 1; else b.fork = k; b.stock += full(b) - was; if (b.left) b.left += stat(b, "times") - t; s.had[k] = (s.had[k] || 0) + 1; return true;
}
/** 補滿這座糧倉要多少錢（大寒冬比較貴）。只有年初能補、能搬；冰窖像定存，補不了也搬不動。 */
export const fillCost = (s, i) => { const b = s.slots[i]; return b?.type === "granary" ? Math.ceil(((full(b) - b.stock) / CFG.granary.stock) * priced(s, L(s).fill * 10) / 10 * (winter(s) ? L(s).bad.fill : 1) - 1e-9) : 0; };
export function fill(s, i) { const c = fillCost(s, i); if (!c || s.money < c || s.phase !== "plan") return false; s.money -= c; s.slots[i].stock = full(s.slots[i]); return true; }
/** 把糧倉或工具棚 i 連糧食一起搬到空地 j。 */
export const movable = (b) => b?.type === "granary" || b?.type === "shed";
export const canMove = (s, i) => movable(s.slots[i]) && s.phase === "plan" && s.money >= L(s).move;
export function move(s, i, j) { if (!canMove(s, i) || s.slots[j]) return false; s.money -= L(s).move; s.slots[j] = s.slots[i]; s.slots[i] = null; return true; }
/** 付現金馬上修好一件走在路上的意外（save：1 萬能修多少；比先存糧貴）。 */
export const saveCost = (s, i) => (s.foes[i]?.state === "walk" ? Math.ceil(s.foes[i].hp / L(s).save) : 0);
export function save(s, i) { const c = saveCost(s, i); if (!c || s.money < c || s.phase !== "run") return false; s.money -= c; s.stats.saved++; s.stats.cash += c; s.foes[i].hp = 0; s.foes[i].state = "fixed"; return true; }
/** 拆掉拿回多少：投資平常拿回買價，壞年頭剩一半；崩跌的商船只剩兩成。升級的錢拿不回來。 */
export function refund(s, i) {
  const b = s.slots[i]; if (!b) return 0; if (b.dud) return L(s).dud.back; const c = CFG[b.type], f = fair(s);
  if (c.kind !== "invest") return Math.floor(cost(s, b.type) * c.back);
  if (f && b.type === "ship") return Math.floor(plagued(s) ? b.paid * 0.2 : s.year > s.cold ? Math.min(b.paid, cost(s, "ship")) : cost(s, "ship")); return Math.floor(b.paid * (struck(s, b.type) ? 0.5 : 1));
}
export function sell(s, i) { const x = refund(s, i); if (s.slots[i]) { s.money += x; s.slots[i] = null; } return x; }
export const of = (s, kind) => s.slots.flatMap((b, i) => (b && CFG[b.type].kind === kind ? [i] : []));
/** 聽洛基的：壞年頭把投資全拆了；市集那關把錢全拿去買商船。回傳拿回多少／花了多少。 */
export function lokiSell(s) { const a = of(s, "invest"); s.sold = a.length; s.loki = true; return a.reduce((x, i) => x + sell(s, i), 0); }
export function lokiBuy(s) { const m = s.money; s.loki = true; s.slots.forEach((_, i) => build(s, i, "ship")); return m - s.money; }
/** 宴會：先收到禮金，之後每年都要花錢。祕方：第一次交一點、明年真的還兩倍；第二次全交，就沒有了。 */
export function lokiFeast(s) { s.loki = true; s.feast = L(s).feast.cost; s.money += L(s).feast.gift; return s.feast; }
export const scamAsk = (s) => (s.year === L(s).scam.year ? Math.min(s.money, L(s).scam.ask) : s.money);
export function lokiScam(s) { const x = scamAsk(s); s.money -= x; if (s.year === L(s).scam.year) s.scam = x; else { s.loki = true; s.lost = x; } return x; }
/** 金杯：分期每年付 each 到最後一年，或付現 price 一次買斷。 */
export const planLeft = (s) => L(s).years - s.year;
export function lokiPlan(s) { s.loki = true; s.plan = L(s).plan.each; s.friend = (s.friend || 0) + L(s).plan.help; return s.plan; }
export const canCup = (s) => s.money >= L(s).plan.price;
export function cup(s) { if (!canCup(s)) return false; s.money -= L(s).plan.price; s.cup = true; s.friend = (s.friend || 0) + L(s).plan.help; return true; }
/** 意外之財：聽洛基的，馬上換成金門，長屋多一格。 */
export function lokiGold(s) { const x = Math.min(s.money, L(s).gold.sum); s.loki = true; s.money -= x; s.spent = x; s.house = Math.min(CFG.house, s.house + 1); return x; }
/** 答應洛基：看這一關他要什麼。 */
export const lokiYes = (s) => (L(s).plan ? lokiPlan : L(s).gold ? lokiGold : L(s).feast ? lokiFeast : L(s).scam ? lokiScam : fair(s) ? lokiBuy : lokiSell)(s);
/** 學手藝：付一次學費，隔年起薪水變多。 */
export const canLearn = (s) => !!L(s).learn && !s.skill && s.phase === "plan" && s.money >= L(s).learn.cost;
export function learn(s) { if (!canLearn(s)) return false; s.money -= L(s).learn.cost; s.skill = L(s).learn.add; s.had.learn = s.year; return true; }
/** 朋友來借錢：k＝0 少借一點、1 借很多。借了他就會來幫忙（隔年起少幾件小意外），錢不一定還。 */
export const lendYear = (s) => L(s).lend?.year === s.year && s.lent === undefined;
export const canLend = (s, k) => lendYear(s) && s.money >= L(s).lend.ask[k];
export function lend(s, k) { if (k < 0) { s.lent = 0; return true; } if (!canLend(s, k)) return false; s.lent = L(s).lend.ask[k]; s.money -= s.lent; s.friend = (s.friend || 0) + L(s).lend.help; return true; }
/** 房子：這次住 stay 年，每年付房租，或一次買下。 */
export const renting = (s) => !!L(s).rent && !s.own && s.year <= s.stay;
export const canOwn = (s) => renting(s) && s.phase === "plan" && s.money >= L(s).rent.buy;
export function own(s) { if (!canOwn(s)) return false; s.money -= L(s).rent.buy; s.own = s.year; return true; }
/** 向霜巨人借糧換錢（loan：lot 一次多少、rate 每年滾幾成、max 最多欠多少、per 結束時每欠多少拆一格）。 */
// 有兩張借據的關：k＝"cheap" 是便宜的那張，欠的記在 s.soft
const owed = (k) => (k ? "soft" : "debt"), note = (s, k) => L(s)[k || "loan"];
export const canBorrow = (s, k) => !!note(s, k) && (s[owed(k)] || 0) + note(s, k).lot <= note(s, k).max && (s.phase === "plan" || s.phase === "run");
export function borrow(s, k) { if (!canBorrow(s, k)) return false; const { lot } = note(s, k); s.money += lot; s[owed(k)] = (s[owed(k)] || 0) + lot; s.had[k || "loan"] = (s.had[k || "loan"] || 0) + 1; return true; }
export function repay(s, k) { const x = Math.min(s[owed(k)] || 0, s.money, note(s, k)?.lot || 0); s.money -= x; if (x) s[owed(k)] -= x; return x; }
export const debtHit = (s) => (s.debt || s.soft ? Math.ceil((s.debt + (s.soft || 0)) / L(s).loan.per) : 0);

/** 今年開始時一定要付的錢：先講好的大筆支出（goal），或停工那年的生活費（bad.live）。0＝今年沒有。 */
export const goalDue = (s) => (L(s).goal?.year === s.year ? L(s).goal.cost : (plagued(s) && L(s).bad.live) || 0) + (renting(s) ? L(s).rent.each : 0) + (s.year > 1 && L(s).live ? L(s).live.each : 0) + (s.year >= L(s).kid?.year ? L(s).kid.each : 0);
/** 開始這一年。有大筆支出就先付，付不夠的拆長屋；回傳拆了幾格。 */
export function start(s) {
  if (s.phase !== "plan") return 0; s.phase = "run"; s.t = 0; const due = goalDue(s), x = Math.max(0, Math.min(due, s.money)), d = Math.ceil((due - x) / ((L(s).goal || L(s).bad)?.per || (L(s).rent || L(s).live || L(s).kid)?.per || 1));
  s.money -= x; if (due) s.stats.goal = (s.stats.goal || 0) + d; s.house = Math.max(0, s.house - d); return d;
}
/** 走 dt 秒。回傳這一步發生的事：{ k: "fixed"｜"covered"｜"leak"｜"empty"｜"debt"｜"yearEnd"｜"over", … } */
export function step(s, dt) {
  if (s.phase !== "run") return [];
  const ev = [], sheds = s.slots.flatMap((b, n) => (b?.type === "shed" && b.left ? [n] : [])); s.t += dt;
  const hurt = (d) => { s.house = Math.max(0, s.house - d); };
  s.foes.forEach((f, i) => {
    if (f.state === "wait" && s.t >= f.at) { f.state = "walk"; f.y = 0; }
    if (f.state !== "walk") return; let slow = 1;
    for (const n of sheds) if (sees(s.level, n, f.road, f.y, "shed", s.slots[n].fork)) { const b = s.slots[n]; slow = Math.min(slow, stat(b, "slow")); if (!f.cut) { f.cut = true; f.hp *= 1 - stat(b, "cut"); } }
    f.y += (f.big ? CFG.big : CFG.small).speed * slow * dt;
    if (f.y >= 100) { f.state = "leak"; const d = f.big && !f.ins ? L(s).bigDmg || CFG.big.dmg : CFG.small.dmg;  // 保險接過的（自付額）只剩一小部分，漏了也只扣 1 格
      hurt(d); s.stats[f.big ? "lostBig" : "lostSmall"] += d; ev.push({ k: "leak", i, d }); }
  });
  s.slots.forEach((b, n) => {
    if (!b) return; b.on = -1; const c = CFG[b.type]; if (c.kind === "invest" || b.type === "shed") return;
    // 先顧離長屋最近的
    let best = -1; s.foes.forEach((f, i) => { if (f.state === "walk" && (c.kind === "reserve" || f.big === c.big) && !(c.kind === "insure" && f.ins) && sees(s.level, n, f.road, f.y, b.type) && (best < 0 || f.y > s.foes[best].y)) best = i; });
    if (best < 0) return; const f = s.foes[best];
    if (c.kind === "insure") { if (b.left > 0) { b.left--; f.ins = true; s.stats.covered++; const d = stat(b, "ded"); f.hp *= d; if (!d) f.state = "covered"; ev.push({ k: "covered", i: best, n, d }); } return; }
    if (b.stock <= 0) return;
    const u = stat(b, "use"), x = Math.min(stat(b, "rate") * dt, b.stock / u, f.hp); b.stock -= x * u; f.hp -= x; b.on = best;
    if (b.stock <= 1e-9) { b.stock = 0; s.stats.empty++; ev.push({ k: "empty", n }); }
    if (f.hp <= 1e-9) { f.hp = 0; f.state = "fixed"; s.stats.fixed++; ev.push({ k: "fixed", i: best, n }); }
  });
  if (s.house <= 0) { s.phase = "over"; ev.push({ k: "over" }); }
  else if (s.foes.every((f) => f.state !== "wait" && f.state !== "walk")) {
    const end = s.year >= L(s).years; if (end && (s.debt || s.soft)) { const d = debtHit(s); hurt(d); s.stats.debt = d; ev.push({ k: "debt", d }); }
    s.phase = end ? "over" : "done"; ev.push({ k: end ? "over" : "yearEnd" });
  }
  return ev;
}
/** 今年這座投資生多少（商船每年抽一次）。 */
function income(s, b, back) {
  if (b.dud) return L(s).dud.pay;
  const l = L(s), base = priced(s, stat(b, "pay") * (l.boost?.[b.type] || 1) * (1 + (l.age || 0) * (b.age || 0))), f = fair(s), bad = f ? plagued(s) : struck(s, b.type);
  if (b.type === "ship") { const m = f && s.year <= s.cold ? (bad ? 0 : f.pay) : pick(s, stat(b, "rolls")); b.roll = m; return Math.round(base * m * (bad && !f ? (l.bad.hits ? 0 : stat(b, "bad")) : 1)); }
  return Math.round(base * (bad && !f ? stat(b, "bad") : back && b.type === "ranch" && !stat(b, "bad") ? s.rebound : 1));
}
/** 借糧今年滾幾成（rise：中途變高）。 */
export const rateOf = (s, year = s.year) => (year >= L(s).rise?.year ? L(s).rise.rate : L(s).loan.rate);
/** 進下一年：領薪水、投資生錢、付保費和保養、冰窖長回來、欠的錢滾利息。回傳帳目給畫面講。 */
export function nextYear(s) {
  if (s.phase !== "done") return null;
  s.year++; const l = L(s), back = [s.cold, s.cold2].some((c) => c > 0 && s.year === c + len(s)) && !fair(s) && !l.bad.hits, got = {}; let paid = 0, cut = 0;
  const salary = s.year >= (l.retire || Infinity) ? 0 : Math.round(priced(s, l.salary + (s.year >= l.raise?.year ? l.raise.add : 0) + (s.skill || 0)) * (s.luck ? s.luck[s.year - 1] : 1) * (plagued(s) ? l.bad.pay ?? 1 : 1));
  if (back) s.rebound = pick(s, l.bad.rebound || CFG.rebound);
  for (const i of of(s, "invest")) { const b = s.slots[i], x = income(s, b, back), c = Math.round(x * (l.cut?.[b.type] || 0)); got[b.type] = (got[b.type] || 0) + x; cut += c; if (l.age) b.age = (b.age || 0) + 1; }
  s.money += salary + Object.values(got).reduce((a, b) => a + b, 0) - cut;
  const gain = (s.scam || 0) * 2, feast = s.feast ? Math.min(Math.max(0, s.money), s.feast) : 0; s.scam = 0; s.money += gain - feast;
  const plan = s.plan ? Math.min(Math.max(0, s.money), s.plan) : 0, gold = l.gold?.year === s.year ? l.gold.sum : 0; s.money += gold - plan;
  const home = s.lent && l.lend.year === s.year - 1 ? s.lent * pick(s, l.lend.odds) : 0; s.money += home; if (home) s.repaid = home;
  s.slots.forEach((b) => {
    if (!b) return; b.on = -1; const c = CFG[b.type];
    if (c.grow) b.stock = Math.min(full(b), b.stock + full(b) * stat(b, "grow"));
    if (c.fee || b.dud) { const x = fee(s, b), ok = s.money >= x; b.left = ok ? stat(b, "times") : 0; if (ok) { s.money -= x; paid += x; } }
  });
  const old = s.debt ? Math.ceil(s.debt * rateOf(s)) : 0, soft = s.soft ? Math.ceil(s.soft * l.cheap.rate) : 0, interest = old + soft; s.debt += old; if (soft) s.soft += soft;
  s.stats.fee += paid; s.foes = wave(s); s.phase = "plan"; s.t = 0;
  return { salary, got, cut, gain, feast, plan, gold, home, fee: paid, interest, back: back && !!got.ranch };
}
export const stars = (s) => (s.house <= 0 ? 0 : s.house >= CFG.house * 0.8 ? 3 : s.house >= CFG.house / 2 ? 2 : 1);

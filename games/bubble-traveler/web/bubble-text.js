/** 玩家看得到的所有文字。牌文每句 16 字以內；五個年代的牌文和結局（ND-z）要對得上 SOURCES（順序：1637、1720、1929、1990、2000），改了先查證。「現在」不寫公司名、不給買賣建議。
 *  CM、FI、ST、HM 開頭的是定稿原文（含免責說明），不要改寫；AB 開頭的是配合這一版改寫的說明，要請律師一起看。 */
export const TEXT = {
  "ND-goal": "崩盤前出場，收得比對手多。",
  "ND-pt": "點",
  "ND-tt": "練習",
  "ND-t0": "好消息！四人平分，你先記 2 點。<br>按「續抱」，再翻一張。",
  "ND-t1": "警訊亮燈！同一種再來，就崩盤。<br>按「續抱」，再試一張。",
  "ND-t2": "小安走了，剩下的人分更多。<br>按「續抱」，再翻一張。",
  "ND-t4": "只有你會走，大買家歸你。<br>按「出場」，全部收下。",
  "ND-sc": "大買家",
  "ND-sc1": "一個人出場，多收下 {x} 點",
  "ND-sc2": "兩人以上同時走，誰都拿不到",
  "ND-pot": "大買家 +{x}",
  "ND-took": "出場 +{x}",
  "ND-mine": "成交 +{x}",
  "ND-clash": "沒人拿到",
  "ND-s5": "只有你一個人走，大買家的 {x} 點歸你。",
  "ND-s6": "同時走的不只你，大買家誰也沒拿到。",
  "ND-t3": "沒走的老K、阿凡，全部歸零。",
  "ND-zero": "歸零",
  "ND-tskip": "跳過",
  "ND-tgo": "換你了",
  "ND-tut": "重看教學",
  "ND-e0": "1637 荷蘭",
  "ND-e1": "1990 台北",
  "ND-wave": "第 {n} 波／共 {all} 波",
  "ND-has": "收下 {x}",
  "ND-held": "還沒收下",
  "ND-safe": "已收下",
  "ND-hold": "續抱",
  "ND-hold2": "再翻一張",
  "ND-out": "出場",
  "ND-out2": "收下 {x} 點",
  "ND-skip": "直接看結果",
  "ND-n1": "小安",
  "ND-n2": "老K",
  "ND-n3": "阿凡",
  "ND-m1": "容易怕",
  "ND-m2": "會算",
  "ND-m3": "愛跟風",
  "ND-n4": "阿樂",
  "ND-m4": "從不先走",
  "ND-n5": "梅姐",
  "ND-m5": "賺了就走",
  "ND-n6": "小反",
  "ND-m6": "唱反調",
  "ND-n7": "阿衡",
  "ND-m7": "只看警訊",
  "ND-meet": "這桌坐了誰",
  "ND-new": "換人",
  "ND-got": "稱號 {n}／{all}",
  "ND-got1": "新稱號！",
  "ND-got2": "稱號收集",
  "ND-got3": "換個打法，就會拿到不同的稱號。",
  "ND-me": "你",
  "ND-k0": "人人在談",
  "ND-k1": "新手湧入",
  "ND-k2": "價格離譜",
  "ND-k3": "熱錢湧入",
  "ND-k4": "風向變了",
  "ND-a0": "酒館變成交易場，人人喊價",
  "ND-a1": "便宜品種也有人買，加入的人變多",
  "ND-a2": "一顆球根，抵工人好幾年工資",
  "ND-a3": "先簽約，開花後才付錢",
  "ND-a4": "拍賣會上，喊價沒人接",
  "ND-b0": "群組整天在聊同一檔",
  "ND-b1": "從不投資的同事也開戶了",
  "ND-b2": "還沒賺錢的公司，價格翻三倍",
  "ND-b3": "同事借錢買，說賺了再還",
  "ND-b4": "利率調高，買的人變少",
  "ND-c0": "火焰紋鬱金香，一顆上千盾",
  "ND-c1": "價錢一週比一週高",
  "ND-c2": "拍賣會又拍出高價",
  "ND-c3": "一磅球根，有人出一千一百盾",
  "ND-c4": "上百個品種，收藏家搶著要",
  "ND-c5": "球根還在土裡，合約照樣簽",
  "ND-d0": "收盤又創新高",
  "ND-d1": "公司說明年會更好",
  "ND-d2": "新產品賣到缺貨",
  "ND-d3": "大筆買單湧進來",
  "ND-d4": "專家調高了目標價",
  "ND-d5": "一開盤就往上跳",
  "ND-share": "{n} 人平分，每人 {x} 點",
  "ND-solo": "只剩你，{x} 點全拿",
  "ND-one": "第 1 次：亮燈。再來一次就崩盤",
  "ND-two": "第 2 次：崩盤！",
  "ND-old": "{y} 也有：{t}",
  "ND-i0": "泡沫號載你來到鬱金香拍賣場。",
  "ND-i1": "泡沫號載你來到股市最熱的台北。",
  "ND-go": "開始",
  "ND-next": "搭泡沫號離開",
  "ND-see": "看誰贏了",
  "ND-again": "再玩一局",
  "ND-e3": "1720 英國",
  "ND-e4": "1929 美國",
  "ND-e5": "2000 美國",
  "ND-y3": "1720",
  "ND-y4": "1929",
  "ND-y5": "2000",
  "ND-i3": "泡沫號載你來到倫敦的交易巷。",
  "ND-i4": "泡沫號載你來到華爾街。",
  "ND-i5": "泡沫號載你來到網路剛起飛的年代。",
  "ND-h0": "咖啡館擠滿人，都在談南海",
  "ND-h1": "男僕也拿積蓄搶著買",
  "ND-h2": "承諾的貿易利潤，一直沒出現",
  "ND-h3": "公司借錢給人買自家股票",
  "ND-h4": "國會通過《泡沫法》管募股",
  "ND-o0": "南海公司接手國債",
  "ND-o1": "國會通過換債方案",
  "ND-o2": "新股只付頭期款就能買",
  "ND-o3": "連國王都買了南海股票",
  "ND-o4": "半年從一百多鎊漲到上千鎊",
  "ND-o5": "巴黎、阿姆斯特丹也在漲",
  "ND-j0": "雜誌教大家：人人都該變有錢",
  "ND-j1": "上班族把積蓄投進股市",
  "ND-j2": "景氣已放慢，股價還在衝",
  "ND-j3": "只付一成現金，九成用借的",
  "ND-j4": "聯準會警告，貼現率升到 6%",
  "ND-p0": "美股指數八年變成六倍",
  "ND-p1": "汽車、冰箱，新產品接連上市",
  "ND-p2": "投資信託一家家成立",
  "ND-p3": "小跌後銀行出手，行情回來",
  "ND-p4": "新型收報機，行情傳得更快",
  "ND-p5": "名經濟學家：站上永久高原",
  "ND-l0": "網路聊天室互相推薦股票",
  "ND-l1": "網路券商一天開上萬新帳戶",
  "ND-l2": "還沒賺錢，有「.com」就搶",
  "ND-l3": "借錢買股比率創近三十年新高",
  "ND-l4": "聯準會不到一年升息六次",
  "ND-q0": "科技股指數衝破五千點",
  "ND-q1": "新股第一天就漲兩倍多",
  "ND-q2": "在家上網就能下單",
  "ND-q3": "券商廣告：上網投資變有錢",
  "ND-q4": "撥接上網走進家庭",
  "ND-q5": "網路公司一家家上市",
  "ND-z0": "二月初，拍賣突然沒人出價，許多買家不肯照約付錢。",
  "ND-z1": "股價夏天衝到一千鎊上下，九月底跌到兩百鎊以下。",
  "ND-z2": "道瓊指數從 381 點跌到 41 點，不到三年少了 89%。",
  "ND-z3": "指數從 12,682 點跌到 2,485 點，大約八個月少了八成。",
  "ND-z4": "科技股指數從 5,048 點跌到 1,114 點，15 年後才再創新高。",
  "ND-tla": "晚上十一點，捷運上。<br>群組又跳出一則訊息。",
  "ND-tlb": "「這次不一樣！」「再不買就來不及了！」<br>你的手指，停在「買進」上。",
  "ND-tlc": "車窗外忽然暗了下來。<br>一艘巨大的飛船，貼著車廂慢慢飛。",
  "ND-tld": "船長：「先別按。<br>這句話，我在五個年代都聽過。」",
  "ND-tle": "船長：「上來吧，帶你各看一次。<br>回來再決定，不遲。」",
  "ND-tl0a": "泡沫號穿出雲層。<br>下面是 1637 年的荷蘭，酒館裡燈火通明。",
  "ND-tl0b": "船長：「他們搶的是鬱金香球根。<br>你坐進去，跟著買賣一輪。」",
  "ND-tl0z": "船長：「走吧。<br>再過不久，這裡的拍賣會就沒人出價了。」",
  "ND-tl1a": "1720 年，倫敦。<br>窄巷裡的咖啡館，擠得走不動。",
  "ND-tl1b": "船長：「八十多年了，球根沒人提了。<br>這次大家搶的，是南海公司的股票。」",
  "ND-tl1z": "船長：「走吧。<br>連大科學家牛頓，都在這裡賠了一大筆。」",
  "ND-tl2a": "1929 年，紐約。<br>樓一棟比一棟高，街上人人在談股票。",
  "ND-tl2b": "船長：「又過了兩百年。<br>這次，很多人是借錢來買的。」",
  "ND-tl2z": "船長：「走吧。<br>借錢買的人，跌的時候連等都等不了。」",
  "ND-tl3a": "1990 年，台北。<br>證券行門口，排著長長的隊。",
  "ND-tl3b": "船長：「這一站，你爸媽可能還記得。<br>你問過他們嗎？」",
  "ND-tl3z": "船長：「走吧。<br>回去問問爸媽，那年他們在不在隊伍裡。」",
  "ND-tl4a": "2000 年，美國。<br>家家戶戶，剛接上網路。",
  "ND-tl4b": "船長：「才過十年。<br>這次大家搶的，是名字裡有『.com』的公司。」",
  "ND-tl4z": "船長：「走吧。<br>網路後來真的改變了世界，指數卻等了十五年才回來。」",
  "ND-tl5a": "泡沫號停回捷運窗外。<br>你的手機還亮著，群組還在跳。",
  "ND-tl5b": "船長：「最後一站，是你自己的年代。<br>這次我不提醒，你認得出幾種警訊？」",
  "ND-tl6a": "船長：「五個年代，五種警訊，<br>一種都沒少。」",
  "ND-tl6b": "船長：「哪天崩盤，沒人知道。<br>我也從來沒算準過。」",
  "ND-tl6c": "飛船升進雲裡。你的手指還停在「買進」上。<br>要不要按，你自己決定。只是這次，你會多想一下。",
  "ND-tgo": "繼續",
  "ND-tskip": "略過故事",
  "ND-zh": "後來呢？",
  "ND-same2": "換了年代，警訊還是這幾種",
  "ND-wv": "第 {n} 波",
  "ND-nextw": "下一波",
  "ND-lvn": "第 {n} 關",
  "ND-lt0": "鬱金香",
  "ND-lt1": "南海公司",
  "ND-lt2": "華爾街股市",
  "ND-lt3": "台股",
  "ND-lt4": "網路股",
  "ND-lt5": "你每天看到的事",
  "ND-mh": "選關卡",
  "ND-mlock": "先過上一關",
  "ND-mnew": "還沒玩",
  "ND-free": "自由牌局",
  "ND-free2": "三個年代，隨機對手",
  "ND-free3": "六關都過了才開放",
  "ND-nl": "下一關",
  "ND-pal": "朋友",
  "ND-pal2": "真人打法",
  "ND-vs": "{p} 下戰帖",
  "ND-vs2": "同一副牌，看誰收得多",
  "ND-vs3": "這副牌你玩過，已經知道會翻到什麼",
  "ND-at": "第 {n} 張走，{x} 點",
  "ND-sum": "合計",
  "ND-dw": "你贏了{p}！",
  "ND-dl": "{p}贏了你",
  "ND-de": "和{p}平手",
  "ND-back": "換一副牌回敬",
  "ND-back2": "這副牌對方玩過了",
  "ND-chal": "挑戰朋友",
  "ND-chal2": "比同一副牌",
  "ND-send": "傳回去",
  "ND-send2": "讓{p}也玩這副",
  "ND-v0": "抱到最後型",
  "ND-w0": "{n} 波都沒來得及走",
  "ND-v1": "一次學乖型",
  "ND-w1": "第一波歸零，後面都有收下",
  "ND-v2": "看人臉色型",
  "ND-w2": "有 {n} 波是別人先走，你才走",
  "ND-v3": "走鋼索型",
  "ND-w3": "平均亮 {n} 盞燈才走",
  "ND-v4": "見好就收型",
  "ND-w4": "警訊還少，就先收下",
  "ND-v5": "冷靜盤算型",
  "ND-w5": "平均亮 {n} 盞燈時走",
  "ND-v6": "再等一張型",
  "ND-w6": "有 {n} 波多等了，結果歸零",
  "ND-sh": "挑戰朋友",
  "ND-sh1": "對方會玩到同一副牌，和你同桌。",
  "ND-sh2": "你的暱稱（可不填）",
  "ND-sh3": "貼文內容",
  "ND-sh4": "發到 Threads",
  "ND-sh5": "複製文字和連結",
  "ND-sh6": "已複製，貼給朋友就能玩",
  "ND-sh7": "沒辦法自動複製，請長按上面的文字",
  "ND-sh8": "用其他 App 分享",
  "ND-x0": "泡沫時光旅人｜{t}",
  "ND-x1": "{y}　✅ 收下 {x} 點",
  "ND-x2": "{y}　💥 歸零",
  "ND-x3": "同一副牌，你能收得比我多嗎？",
  "ND-x4": "對戰結果 {a} 比 {b}",
  "AB08": "玩法稱號只描述這一局的打法，不是投資性格分析。挑戰連結裡只有牌的編號、你每一波第幾張走和你填的暱稱；連結由你自己傳出去，我們不會收到，也不會存。",
  "ND-src": "這些事是真的嗎？",
  "ND-r0": "崩盤，{x} 點歸零",
  "ND-r1": "你收下 {x} 點",
  "ND-s0": "「{w}」來了第 2 次。沒賣掉，就不算賺到。",
  "ND-s1": "你走後翻 {n} 張就崩盤，走得剛好。",
  "ND-s2": "多等最多記到 {m} 點。少賺，但沒有賠。",
  "ND-s3": "後來還是崩盤了，你早就收好了。",
  "ND-s4": "大家都收下了，這波沒有崩盤。",
  "ND-win": "你第一名！",
  "ND-lose": "你第 {n} 名",
  "ND-same": "隔了快四百年，警訊還是這幾種",
  "ND-e2": "現在",
  "ND-f0": "證券行大排長龍，擠滿看盤的人",
  "ND-f1": "新開戶的人一批又一批",
  "ND-f2": "指數三年多變成十倍以上",
  "ND-f3": "民間存款大搬家，湧進股市",
  "ND-f4": "央行調高利率，收緊資金",
  "ND-g0": "指數衝過一萬點大關",
  "ND-g1": "新台幣一路升值",
  "ND-g2": "經濟成長率超過 8%",
  "ND-g3": "台北房價三年漲了好幾倍",
  "ND-g4": "金融股一股喊到上千元",
  "ND-g5": "成交量天天爆大",
  "ND-y0": "1637",
  "ND-y1": "1990",
  "ND-y2": "現在",
  "ND-i2": "泡沫號載你回來了。留意眼熟的警訊。",
  "ND-rec": "玩過 {n} 局，拿過 {w} 次第一",
  "ND-real": "兩次就崩盤是遊戲規則。現實中，沒有人算得準哪天崩盤。",
  "ND-srcp": "五個年代的牌依史實改寫；點數、對手和大買家是遊戲設定；「現在」是舉例。",
  "CM01": "教育遊戲・不構成投資建議・歷史改編，點數不能兌換 ⓘ",
  "CM02": "看完整說明",
  "CM03": "關於泡沫時光旅人：熱錢行情",
  "CM04": "這是教育用的遊戲，用來認識泡沫的徵兆、風險怎麼累積、為什麼要事先定好規則。不是投資建議，也不推薦任何股票、基金、ETF、券商或投資方法。",
  "CM09": "本遊戲使用常見的推運氣規則，與任何桌遊品牌沒有合作、授權或背書關係。",
  "CM10": "本站不是證券投資顧問事業，阿研和所有角色都是虛構的。投資前請先存好緊急預備金，了解商品的費用與風險，必要時請教合格的專業人士。",
  "CM11": "知道了",
  "CM14": "設定",
  "CM15": "關於本遊戲",
  "CM16": "隱私說明",
  "FI01": "開始之前",
  "FI02": "開始前請先看：這是教育遊戲，不是投資建議；故事依史實改編，點數不能兌換；本站不是證券投資顧問事業。",
  "FI03": "未滿 18 歲的玩家，建議和家長一起看完整說明。",
  "FI04": "看完整說明",
  "FI05": "我了解",
  "HM01": "泡沫時光旅人",
  "ST06": "開",
  "ST07": "關",
  "ST14": "音效",
  "ST16": "震動",
  "ST17": "此裝置不支援",
  "ST18": "減少動態",
  "ST19": "跟隨系統",
  "ST20": "大字模式",
  "ST27": "iPhone 靜音模式開著時不會出聲。",
  "AB05": "1637 荷蘭鬱金香、1720 英國南海公司、1929 美國股市、1990 台股、2000 美國網路股五個年代依史實改編；「現在」那一波是舉例。牌上的點數、角色和「大買家」都是遊戲設定，不代表真實的價格或人物。現代的公司一律不出現。",
  "AB06": "遊戲裡的「還沒收下」「已收下」都是點數，只在這一局有效，不能儲值、不能兌換、不能轉讓，也不代表真實的報酬。",
  "AB07": "結算會告訴你多等最多能記到幾點，但那是事後才知道的。真實市場裡沒有人看得到下一張牌，也沒有人一定能在崩盤前出場。同一種警訊來兩次就崩盤是遊戲規則，不是買賣訊號。",
  "SRCD": "資料查證日期：{d}",
};
/** 出處：[1637, 1990]。 */
export const CHECKED = "2026-12-21";
export const SOURCES = [
  [
    {
      "t": "Anne Goldgar, Tulipmania: An Overblown Crisis?（History Today，2007 年 6 月號，網頁 2018-04-17）",
      "u": "https://www.historytoday.com/miscellanies/tulipmania-overblown-crisis"
    },
    {
      "t": "Fitzwilliam Museum（劍橋大學）, Tulipomania",
      "u": "https://fitzmuseum.cam.ac.uk/explore-our-collection/highlights/context/stories-and-histories/tulipomania"
    },
    {
      "t": "McClure & Thomas (2017), Explaining the timing of tulipmania's boom and bust, Financial History Review 24(2)",
      "u": "https://www.cambridge.org/core/journals/financial-history-review/article/explaining-the-timing-of-tulipmanias-boom-and-bust-historical-context-sequestered-capital-and-market-signals/20BEB345A7BB4BF2E84C07F9077361A1"
    },
    {
      "t": "Reviews in History：Tulipmania: Money, Honour, and Knowledge in the Dutch Golden Age 書評（2008）",
      "u": "https://reviews.history.ac.uk/review/666"
    }
  ],
  [
    {
      "t": "Baker Library, Harvard Business School, South Sea Bubble 1720",
      "u": "https://www.library.hbs.edu/hc/ssb/whatis.html"
    },
    {
      "t": "UK National Archives 部落格，Alice Marples, The South Sea Bubble of 1720（2020）",
      "u": "https://blog.nationalarchives.gov.uk/the-south-sea-bubble-of-1720"
    },
    {
      "t": "Royal Museums Greenwich, South Sea Bubble",
      "u": "https://www.rmg.co.uk/stories/maritime-history/south-sea-bubble"
    },
    {
      "t": "Andrew Odlyzko, Isaac Newton and the perils of the financial South Sea（2020 修訂；原文 Notes and Records 73(1), 2019）",
      "u": "https://www-users.cse.umn.edu/%7Eodlyzko/doc/mania13c.pdf"
    },
    {
      "t": "Yale SOM International Center for Finance, The South Sea Bubble: 14 June 1720（Leydse Courant 剪報，2020-06-26）",
      "u": "https://som.yale.edu/blog/the-south-sea-bubble-14-june-1720"
    },
    {
      "t": "Ron Harris (1994), The Bubble Act: Its Passage and Its Effects on Business Organization, Journal of Economic History（經 Wikipedia〈Bubble Act〉條目轉引，本次未讀原文）",
      "u": "https://en.wikipedia.org/wiki/Bubble_Act"
    },
    {
      "t": "Yale SOM International Center for Finance, Looking Back 300 Years at the South Sea Bubble of 1720（2020-02-25，引 Frehen, Goetzmann & Rouwenhorst, JFE 2013）",
      "u": "https://som.yale.edu/blog/looking-back-300-years-at-the-south-sea-bubble-of-1720"
    },
    {
      "t": "Federal Reserve Bank of New York, Liberty Street Economics, Historical Echoes: South Sea Bubble Deals Speculators a Bad Hand（2011-07-22）",
      "u": "https://libertystreeteconomics.newyorkfed.org/2011/07/historical-echoes-south-sea-bubble-deals-speculators-a-bad-hand"
    },
    {
      "t": "Harvard Library 特展 South Sea Bubble 1720: Narratives of the First International Crash（2023-02-03 至 10-15，Baker Library）",
      "u": "https://library.harvard.edu/exhibits/south-sea-bubble-1720-narratives-first-international-crash"
    }
  ],
  [
    {
      "t": "Teaching American History, Everybody Ought to Be Rich（Ladies' Home Journal 1929 年 8 月，一手文件）",
      "u": "https://teachingamericanhistory.org/document/everybody-ought-to-be-rich"
    },
    {
      "t": "Federal Reserve History, Stock Market Crash of 1929（Richardson 等，2013-11-22）",
      "u": "https://www.federalreservehistory.org/essays/stock-market-crash-of-1929"
    },
    {
      "t": "Jeff Nilsson, 6 Myths about the Stock Market Crash of 1929, Saturday Evening Post（2019-10-29，引 David M. Kennedy、Galbraith）",
      "u": "https://www.saturdayeveningpost.com/2019/10/6-myths-about-the-stock-market-crash-of-1929/"
    },
    {
      "t": "PBS American Experience, Optimism in the 1920s（Robert Sobel、Galbraith 訪談）",
      "u": "https://www.pbs.org/wgbh/americanexperience/features/crash-optimism-1920s/"
    },
    {
      "t": "PBS American Experience, The Crash of 1929: Selected Wall Street Chronology",
      "u": "https://www.pbs.org/wgbh/americanexperience/features/crash-selected-wall-street-chronology/"
    },
    {
      "t": "Smithsonian National Museum of American History, Stock Ticker（1873）",
      "u": "https://si.edu/object/stock-ticker%3Anmah_703474"
    },
    {
      "t": "UW News, Documents that changed the world: Delayed stock market ticker tape, October 1929（2017-05-02）",
      "u": "https://www.washington.edu/news/2017/05/02/documents-that-changed-the-world-delayed-stock-market-ticker-tape-october-1929/"
    }
  ],
  [
    {
      "t": "商業周刊，陳慶徽，2020-07-27",
      "u": "https://www.businessweekly.com.tw/focus/blog/3003302"
    },
    {
      "t": "Michael Fritzell, Speculation in 1980s Taiwan（主要引 Steven Champion, The Great Taiwan Bubble, 1998）",
      "u": "https://www.asiancenturystocks.com/boombusttaiwan/"
    },
    {
      "t": "Market Histories, Taiwan's Stock Bubble and the 80% Crash of 1990",
      "u": "https://www.markethistories.com/en/the-taiwan-stock-bubble-how-the-taiex-rose-twelvefold-then-fell-80-percent-1986-1990"
    },
    {
      "t": "Nan-Kuang Chen (2001), Asset price fluctuations in Taiwan: Evidence from stock and real estate prices 1973 to 1992, Journal of Asian Economics 12",
      "u": "https://homepage.ntu.edu.tw/~ntuperc/docs/publication/2001_02_Chen.pdf"
    },
    {
      "t": "今周刊，2021-01-04",
      "u": "https://www.businesstoday.com.tw/article/category/80402/post/202101040028/"
    },
    {
      "t": "陳南光、徐之強〈資產價格與中央銀行政策——台灣的實證分析〉，中央銀行季刊 24 卷 1 期（2002-03）",
      "u": "https://www.cbc.gov.tw/tw/public/Attachment/832411153971.pdf"
    },
    {
      "t": "工商時報，于國欽〈1990泡沫紀實〉，2024-03-25",
      "u": "https://www.ctee.com.tw/news/20240325700288-431301"
    },
    {
      "t": "TVBS 新聞網〈台股史上最大跌點紀錄改寫！歷年股災跌幅、底部訊號一次看〉",
      "u": "https://news.tvbs.com.tw/money/3260284"
    }
  ],
  [
    {
      "t": "SEC 主委 Arthur Levitt 國家記者俱樂部演講（1999-05-04）",
      "u": "https://www.sec.gov/news/speech/speecharchive/1999/spch274.htm"
    },
    {
      "t": "NPR, A Decade Later, Nasdaq Is Half Its All-Time High（2010-03-10）",
      "u": "https://www.npr.org/2010/03/10/124537450/a-decade-later-nasdaq-is-half-its-all-time-high"
    },
    {
      "t": "Ofek & Richardson, DotCom Mania: The Rise and Fall of Internet Stock Prices（NBER w8630；Journal of Finance 58(3), 2003）",
      "u": "https://www.nber.org/papers/w8630"
    },
    {
      "t": "Simon Kwan, Margin Requirements as a Policy Tool?, FRBSF Economic Letter 2000-09（2000-03-24）",
      "u": "https://www.frbsf.org/research-and-insights/publications/economic-letter/2000/03/margin-requirements-as-a-policy-tool/"
    },
    {
      "t": "Board of Governors of the Federal Reserve System, Open Market Operations 歷史紀錄",
      "u": "https://www.federalreserve.gov/monetarypolicy/openmarket_archive.htm"
    },
    {
      "t": "CBS News, Almanac: The dot-com bubble（2019-03-10）",
      "u": "https://cbsnews.com/news/almanac-the-dot-com-bubble"
    },
    {
      "t": "Science Museum Group Collection, 56K external modem（約 1995）",
      "u": "https://collection.sciencemuseumgroup.org.uk/objects/co8103427/jetway-56k-external-modem-modem"
    },
    {
      "t": "NPR, 15 Years After The Dot-Com Bust, A Nasdaq Record（2015-04-23）",
      "u": "https://www.npr.org/sections/thetwo-way/2015/04/23/397113284/15-years-after-the-dot-com-bust-nasdaq-closes-at-new-record"
    },
    {
      "t": "FOX Business, Milestones for the Nasdaq composite",
      "u": "https://www.foxbusiness.com/markets/milestones-for-the-nasdaq-composite"
    }
  ]
];

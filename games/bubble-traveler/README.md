# 泡沫時光旅人（副標：熱錢行情）

**主玩法（2026-12-27 起）飛船版**：按住上船（買）、放開下船（賣）。船被跑來的人推高，沒有人來就會墜落；在船上時船升就賺。一局約 40 秒，三關（1637、1929、1990）操作相同，只差來的人。規則在 `SPEC.md` 第 0 節。街上版三關留在 `?street=1`。

**試玩中：精簡牌桌（`?deal=1`）**：回到翻牌、同時選續抱或出場的桌遊機制，兩波（1637、現在）。規則在 `SPEC.md` 第 0.02 節，測試是 `deal.test.mjs`、`deal_sim.mjs`、`smoke_deal.mjs`。

**試玩中：船員版（`?crew=1`）**：走勢由船下三種人現場決定，帶錢一趟一趟飛到付不出船票。規則在 `SPEC.md` 第 0.05 節，測試是 `crew.test.mjs`、`crew_sim.mjs`、`smoke_crew.mjs`。

**前一版：卸貨版（`?box=1`）**：5 箱貨在船上，點一下卸一箱＝賣一份；偶爾有沒預兆的閃電。只有 1637 一關，規則在 `SPEC.md` 第 0.1 節，測試是 `box.test.mjs`、`box_sim.mjs`、`smoke_box.mjs`。

故事版（`?tale=1`，1637 一站）：手上有一張鬱金香合約，每天聽一個人說話，決定賣掉或再等一天，在崩盤前湊到 200 點買船票回家。規則在 `SPEC.md` 第 0.5 節。

舊玩法（網址加 `?old=1` 才進得去，新玩法確認後會移除）是四人桌的推運氣遊戲：五波行情＝五場歷史泡沫（1637 鬱金香、1720 南海公司、1929 美股、1990 台股、2000 網路）。翻一張牌，大家同時選「續抱」或「出場」；同一種警訊出現第二張就崩盤，還在場的人這波帳面歸零。每站結束講判斷回顧與真實的結局。教帳面與落袋、風險累積、從眾、停利單。

- 規則與數值：**`SPEC.md`**；進度與待辦：**`TODO.md`**
- 目前是**試玩版**：入口只在 `learn.html?dev=1`。

## 檔案地圖

```
design/                     使用者提供的定稿（含法務筆記，不進 git）
web/bubble.html             頁面與樣式
web/bubble.js               流程：同意頁、首頁、劇情、教學、選桌、波開場、結算、圖鑑、設定、存檔（localStorage 的 sv.bubble）
web/bubble-street.js        主玩法規則（純計算）
web/bubble-street-ui.js     主玩法畫面
web/bubble-tale.js          故事版規則（純計算）：價錢、崩盤日、線索、結局
web/bubble-1637.js          1637 這一站的劇情、線索、出處（純資料；其他站照同一格式）
web/bubble-tale-ui.js       故事版畫面：一次只出現一句話或一個選擇
web/bubble-table.js         牌桌：畫牌、倒數、同時亮出、崩盤演出，把一波打完
web/bubble-rules.js         規則（純計算，瀏覽器、測試、模擬共用）
web/bubble-bots.js          六個對手與三張桌子（純計算）
web/bubble-tutorial.js      教學 5 關的牌序、對手出場時機、阿研的台詞順序
web/bubble-new.js           定稿沒有、或試玩後改寫的句子（前情故事、基本練習、五站的背景與真實結局含出處，待審）
web/bubble-settle.js        每波結算要講哪一句（純計算）
web/bubble-art.js           佔位圖（正式美術之前先用）
web/bubble/*.json           文案與內容：由 scripts/build_data.mjs 從 design/ 轉出，不要手改
scripts/build_data.mjs      轉資料
scripts/check_data.mjs      資料檢查（文案編號、禁用詞）
scripts/rules.test.mjs      規則測試＋教學 5 關逐格核對
scripts/sim.mjs             勝率模擬，和定稿的數字比對
scripts/street.test.mjs、street_sim.mjs、smoke_street.mjs   主玩法的規則測試、模擬、冒煙測試
scripts/tale.test.mjs       故事版規則測試
scripts/tale_sim.mjs        故事版各種玩法的結果模擬（沒達標會失敗）
scripts/smoke_tale.mjs      故事版冒煙測試（四種結局、略過、離開、大字）
scripts/smoke.mjs           舊牌桌冒煙測試（Playwright）
```

## 常用指令（repo 根目錄）

```bash
node --test games/bubble-traveler/scripts/street.test.mjs  # 改主玩法規則必跑
node games/bubble-traveler/scripts/street_sim.mjs          # 同上
node --test games/bubble-traveler/scripts/tale.test.mjs    # 改故事版規則必跑
node games/bubble-traveler/scripts/tale_sim.mjs            # 同上
node --test games/bubble-traveler/scripts/rules.test.mjs   # 改規則、教學牌序必跑
node games/bubble-traveler/scripts/sim.mjs                 # 改對手必跑（約 25 秒）
node games/bubble-traveler/scripts/build_data.mjs          # 定稿改了才跑（需要 design/）
node games/bubble-traveler/scripts/check_data.mjs          # 改資料或文案編號必跑
python3 web/server.py 8793 &                               # 冒煙測試用的本機伺服器
NODE_PATH=<playwright 所在的 node_modules> node games/bubble-traveler/scripts/smoke_street.mjs [網址] [截圖資料夾] [寬x高]
```

本機試玩：http://127.0.0.1:8788/bubble.html 。網址加 `?seed=任意字` 可以固定牌序。

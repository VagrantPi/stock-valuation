# 開發文件：股價合理性看板

網站：https://vagrantpi.github.io/stock-valuation/ （GitHub Pages，`gh-pages` 分支）
程式碼：`main` 分支。使用說明與指標意義見 `README.md`、`docs/valuation-guide.md`。

---

## 1. 架構

```
SEC EDGAR 財報 + yfinance 股價
   │  scripts/build_history.py   → data/history/<代號>.json（季度 TTM、週股價、同業、price_date）
   │  scripts/build_logos.py     → data/logos/<代號>.svg|png|…（公司 logo，Simple Icons 優先）
   │  scripts/build_summary.mjs  → data/summary.json（總覽卡片；用 web/static/engine.js 在 Node vm 裡算）
   │  scripts/build_events.py    → data/events.json（行事曆）
   ▼
web/static/（純靜態網頁，全部在瀏覽器計算）
   index.html + overview.js      總覽（全體量尺、卡片／手機精簡列）
   stock.html + engine.js + app.js  個股估值（engine.js＝計算、app.js＝畫面）
   calendar.html + calendar.js   行事曆
   glossary.js                   名詞「?」說明抽屜
   settings.js                   設定（漲跌顏色、安裝成 App）、頁尾免責、註冊 service worker
   sw.js / manifest.webmanifest  PWA 與快取
```

- **engine.js 是前後端共用**：瀏覽器直接載入；`build_summary.mjs` 用 Node `vm` 執行同一份檔案，總覽數字才會跟個股頁一致。
  不要在 engine.js 用瀏覽器專屬 API；改了計算一定要做「估值 baseline 比對」（第 8 節）。
- 網頁一律用**相對路徑**讀 `data/*.json`，所以本機伺服器與 Pages 是同一套檔案。
- `config/watchlist.json`：追蹤清單、市場、分組、同業、CIK。

## 2. 每日排程與發布

- launchd `com.stockval.daily`：台灣時間週二～週六 07:37 跑 `scripts/daily_update.sh`
  順序：`build_history.py` → `build_logos.py` → `build_summary.mjs` → `build_events.py` → `publish_pages.sh`（估值與總覽成功才發布；logo 失敗不影響）。紀錄在 `logs/daily_update.log`。
- 排程跑在本機 Mac；Mac 睡眠或關機時可能延後或跳過，網站會停在前一天的資料。
- `scripts/publish_pages.sh`：
  1. 把 `web/static/` ＋ data 組成 `_site/`（不帶隱藏檔）
  2. HTML 裡的 CSS/JS 網址加 `?v=<YYYYMMDDHHMM>`
  3. **把 `_site/sw.js` 與 `_site/*.html` 裡的 `__V__` 換成同一個版本號**（快取機制的開關，見第 3 節）
  4. `gh-pages` 單一 commit force push
- 本機伺服器：launchd `com.stockval.web`，`web/server.py`，http://127.0.0.1:8788 （`/data/` 只開白名單檔案）。
  重啟：`launchctl kickstart -k gui/$(id -u)/com.stockval.web`

## 3. 快取機制（⚠ 改成即時股價前必讀）

**前提：資料一天只在每日發布時變一次。** 因此資料網址帶「發布版本號」，同一版本內一律用快取。

| 項目 | 位置 | 行為 |
|---|---|---|
| 版本號 | 三頁 `<head>` 的 `window.SV_Q`／`SV_OPT` | 發布後 `SV_Q = "?v=<版本>"`、`SV_OPT = {}`；本機（`__V__` 未替換）`SV_Q = ""`、`SV_OPT = {cache:"no-cache"}` |
| 資料請求 | head 預抓（`window.SV_PRE`）、`overview.js`、`app.js`（route 換股票、init）、`calendar.js` | 一律 `data/xxx.json + SV_Q` |
| Service worker | `web/static/sw.js` | 帶 `?v=` 的請求與 `vendor/`：**cache-first**；其餘（HTML、本機開發）：network-first，斷線退回快取 |
| 預先快取 | `sw.js` 的 `precache()` | 安裝時抓本版的三頁 HTML、CSS/JS、字體、echarts、summary、events、**所有個股歷史 JSON 與 logo** |
| 換版 | `publish_pages.sh` 換掉 `__V__` | HTML（network-first）帶新版本號 → 資料網址變了 → 自動抓新資料；新 SW 啟用時刪除舊版快取 |

注意事項：
- 新增 JS 檔或頁面時，要把檔名加進 `sw.js` 的 `precache()` 清單（不加也能用，只是不會預先快取）。
- 本機開發不受快取影響（不帶版本號、network-first），改檔重新整理即生效。
- 使用者看到的資料最多晚到「下次開啟網頁」；HTML 本身仍走網路，所以發布後第一次開啟就會拿到新版本。

### 改成即時／盤中股價時必做（否則頁面整天不會動）

1. **股價資料不能再用「發布版本號」快取**：把會即時變動的資料（例如另開 `data/quote.json` 或 API）改成 network-first
   或很短的快取時間；不要帶 `SV_Q`，也不要放進 `precache()`。
2. 若仍沿用 `summary.json`／`history/*.json` 放即時價：拿掉這些檔案的 `SV_Q`、把 `SV_OPT` 改回 `{cache:"no-cache"}`，
   並把 `sw.js` 裡 `data/` 的請求排除在 cache-first 之外。
3. Pages 的 HTTP 快取是 10 分鐘（`max-age=600`）；更即時的資料需要其他來源（直接呼叫報價 API）。
4. 更新畫面上的時效標記：`overview.js` 的 `#asof` 與狀態列、`app.js` 大股價旁「收盤，非即時」、`settings.js` 頁尾免責文字、
   `README.md`／本文件的更新頻率說明。
5. 改完用第 8 節方法驗證：線上連續兩次開啟，資料時間要會變。

## 4. 資料時效標記（網站有分享給別人看）

- `build_history.py` 存 `price_date`：最近一個交易日（日線最後一筆，美東日期）；週線最後一根的收盤就是這天收盤（腳本會比對、不同時印警告）。
- `build_summary.mjs` 帶出每檔 `priceDate` 與頂層 `priceDate`。
- 畫面：總覽狀態列「美股 12/10（四）收盤」、主視覺下方「不是即時報價；每個交易日隔天早上 8 點前更新」、
  個股大股價旁「收盤，非即時」、每頁底部免責（手機版桌遊頁除外）。舊資料沒有 `price_date` 時退回「YYYY-MM-DD 當週」。
- 樣式一律用警示紅 `--alert`（`.hero-asof` 紅框、`.stale` 紅 pill、`.alert` 紅字、`.disc` 紅字），都帶 ⚠ 或底框，
  與台股「漲」紅（純數字）區隔。使用者要求「要紅字、要明顯」，不要改回灰字。

## 5. 設計系統

詳見 `web/static/style.css` 檔頭。重點：
- 概念「量尺」：股價落在合理價量尺的哪裡；量尺與黃銅指針是唯一主角。
- 色票：底 `#0F1A17`、面 `#15231F`、凸起 `#1C2C27`；文字 `#E7EEE8`／`#A9B8B0`／`#7D8F86`；黃銅 `#C9A35B`。
- **顏色語意分三組不混用**：
  - 估值 `.pos/.mid/.neg`＝便宜藍 `--cheap`／合理沙 `--fairc`／偏貴橙 `--exp`（類別名沿用 engine.js `verdict()` 的回傳值）
  - 股價漲跌 `.up/.down`＝`--up/--down`，依 `<html data-updown="tw|us">` 切換（設定存 localStorage `sv.updown`，head 內聯腳本先套用不閃爍）
  - 品質 `.ok/.so/.bad`（F 分數、持有檢查；`app.js` 的 `qClass()` 把 engine 的 `fClass()` 轉過來），一律搭配 ✓✗ 或分數
- 字體：數字與拉丁字用自架 Archivo 可變字體（`vendor/fonts/`，OFL），中文用系統字；不用等寬字。
- 動態：只有總覽量尺第一次載入時指針從合理價滑入；`prefers-reduced-motion` 全關。
- 總覽量尺兩種模式（`overview.js` `drawRuler()`，門檻 `SWARM = 10`，以篩選後的檔數判斷）：
  - ≤10 檔：每檔一根帶標籤指針，`lanes()` 把標籤分層避免重疊。
  - >10 檔：`swarm()` 點陣分布，每檔一個點（顏色＝估值區），同位置往上堆，太高自動縮小點徑；
    只有最便宜／最貴各 3 檔掛標籤（從按鈕篩選後剩下的股票挑），其他點滑過或觸控點一下顯示提示框，再點一下進個股頁。
  - 測試多檔：在瀏覽器把 `S.stocks` 換成假資料後呼叫 `render()`（30、100 檔，390／768／1440 寬），不需改程式。
- 公司 logo：`glossary.js` 的 `LOGO(s)`（三頁共用），白底圓角方塊；沒有圖或載入失敗顯示代號首字。
  用在總覽卡片、手機列、量尺標籤／提示框、個股頁標題。

## 6. 手機版（≤720px，同一份程式）

- `MOBILE = matchMedia("(max-width: 720px)")`；CSS `.m-only`／`.d-only`。
- 底部分頁列 `.tabbar`（總覽｜行事曆｜設定）；桌遊頁在手機上不顯示，改由頁首的標誌與「← 學習」離開；總覽精簡列 `.sr` ＋「排序與篩選」底部抽屜。
- 總覽精簡列 `.sr`（`overview.js` `row()`）：左欄 logo＋代號／公司名；右欄股價＋結論 chip＋相對合理價，下面重用卡片的 `gauge()` 迷你量尺，
  三個價格只留數字並上色（便宜藍／合理沙／昂貴橙）。使用者嫌擠，所以手機列**不放**週漲跌與小走勢（在桌面卡片與個股頁）。
- 個股頁：`#stocknav` 與 `#subtabs` 頂部固定，`[data-mp]` 分頁一次顯示一塊；`stackTables()` 把寬表格轉成一列一張卡。

## 7. PWA 與分享預覽

- `manifest.webmanifest`、`icon.svg`、`icon-192/512.png`、`icon-maskable-512.png`、`apple-touch-icon.png`。
- 設定面板「安裝成 App」：Android／桌面 Chrome 用 `beforeinstallprompt` 顯示安裝按鈕；iPhone 顯示「分享 → 加入主畫面」；已安裝顯示提示。
- og／twitter 標籤在三頁 `<head>`；`og:image` 是寫死的 Pages 絕對網址 `…/og.png`（1200×630，靜態品牌圖）。改 repo 名稱時要一起改。
  **桌遊頁用自己的 `og-game-3.png`**（和封面同一張 3D 海報＋「重生 25 歲」）。社群平台會快取預覽圖，換圖時用新檔名比較快生效。
- 桌遊分享圖卡上的 QR Code 是 `game-share.js` 裡的 `QR_N`／`QR` 常數（內容固定是桌遊網址）；史實開局的圖卡改用 `vendor/qrcode/qrcode.js`（qrcode-generator 2.0.4，MIT，檔頭有授權）當場產生帶 `?f=` 的 QR，失敗時才退回固定的。網址變了要重新產生，並用解碼工具確認：
  `uv run --with segno python -c 'import segno; segno.make("<網址>", error="m").save("qr.svg", border=0)'`，把 svg 的 `d` 貼進 `QR`、格數填進 `QR_N`；`game.js` 的 `URL1` 也要改。
- 圖示與預覽圖是用 HTML 排版後以 browse 截圖產生，原始 HTML 未進 repo；要改就重做一張同尺寸 PNG。

## 8. 驗證方法

- **估值 baseline 比對**（改了 engine.js、app.js 計算或資料流程時必做）：在個股頁 console 執行，四檔結果要與改版前相同
  ```js
  const r=state.lastRes,l=r.rows.at(-1),v={};for(const k in l.v) if(l.v[k]!=null) v[k]=+l.v[k].toFixed(4);
  const t=threePrices(r);JSON.stringify({v,t:{cheap:t.cheap,fair:t.fair,exp:t.exp},h:holdChecks(state.holdN).score,f:state.qs.at(-1).f.score})
  ```
- **模擬正式發布測快取**：照 `publish_pages.sh` 步驟把 `_site` 組到暫存資料夾、`__V__` 換成假版本，`python3 -m http.server` 開起來；
  載入一次後關掉伺服器，未造訪的個股與行事曆仍能開＝預快取正常。
- 版面：390／768／1440 三種寬度無橫向捲動（`document.documentElement.scrollWidth`）、無 console error。
- Lighthouse（本機 Chromium：`~/Library/Caches/ms-playwright/chromium-*/…/Google Chrome for Testing`，設 `CHROME_PATH`）：
  `npx lighthouse@12` 量效能／無障礙；`npx lighthouse@11 --only-categories=pwa` 量可安裝性。本機伺服器不壓縮，效能以線上為準。

## 9. 新增股票

在 `config/watchlist.json` 的 `stocks` 加一筆（ticker、market、group、cik、peers；同業 CIK 補進 `peer_cik`），新分組加進 `groups`，
再跑 `scripts/daily_update.sh`（或依序跑 build 腳本後 `publish_pages.sh`）。service worker 會從 summary 自動預快取新股票。
- 新增前先確認 SEC companyfacts 的 tag 對得到（`build_history.py` 會印出季數；同業沒有可用財報會略過並警告，主股則直接報錯）：
  - 金融業總營收在 `RevenuesNetOfInterestExpense`（已排在營收候選第二順位）；發卡／放款機構不設 `debt_tags`（借款是營運資金）。
    沒有營收 tag 的銀行（如 SYF）、沒有稀釋股數 tag 的公司（如 V）不適合當同業。
  - `shares_from_eps: true`：多類股公司早年只按類別揭露股數（GOOGL 2022 年前），缺股數的期間用淨利 ÷ 稀釋 EPS 推算。
  - `ttm_annualize: true`：剛上市、還沒有年報的公司（SPCX），近四季改用年初至今年化暫估，季資料標 `est`，
    總覽與個股頁顯示「暫估」；首份年報後新季度自動回到正規算法（之後可把這個設定拿掉）。
  - ETF（VOO、QQQ）沒有公司財報，目前不支援。
- logo 由 `build_logos.py` 產生，來源順序：
  1. `config/logos/<代號>.svg|png`：手工圖（進版控、最優先、每次覆蓋）
  2. **Simple Icons**（CC0 圖庫，https://simpleicons.org ，`simple-icons@16`）：做成「品牌色底＋白色圖形」方塊 SVG，風格統一（使用者選定的風格）。
     用公司名比對（去掉 Inc／Corporation／The 等字尾）；比對不到或比錯時在該股設 `"icon": "<slug>"`（slug 查 simpleicons.org）。每次執行重產
  3. 沒收錄才用：`"logo": "<圖片網址>"` → 官網 apple-touch-icon／icon（≥64px）→ Google favicon（只補缺的，要重抓就刪 `data/logos/<代號>.*`）
- 商標屬各公司所有；有公司標誌的頁面（總覽、個股、行事曆）底部有「公司標誌來自 Simple Icons」標示，不要拿掉。桌遊與學習頁沒有公司標誌，所以不顯示。

## 10. 學習頁（是非滑卡，`learn.html`）

給新手的理財入門練習：選主題 → 5 題是非題 → 每題翻面看白話解釋（可帶真實股票數字）→ 結算與名詞複習。

- **檔案**：`web/static/learn.html`（版面與 `.lv-*` 樣式寫在頁內）、`learn.js`（ES module：流程、計分、3D 卡片）、
  `learn/questions.json`（題庫，**進版控**，屬網站內容不是 `data/`）。進度存 `localStorage` 的 `sv.learn`（`{best:{主題id: 最佳答對數}}`）。
- **題庫格式**：`themes[] → {id, name, desc, qs[]}`；每題 `{id, s 敘述, a 對或錯, why 解釋, term?, ex?}`。
  `term` 是 `glossary.js` 的 key（會出現「名詞：…」按鈕）；`ex` 用 `data/summary.json` 舉例：
  `{k:"yield", t:"KO"}` 殖利率、`{k:"prem", t:"max"|"min"|代號}` 股價比合理價高／低多少、`{k:"trap"}` 目前被標成價值陷阱的股票（沒有就不顯示）。
  解釋盡量 45 字內（3D 卡片背面放得下）。**新增或改題目後要給真人新手讀過**，看不懂就重寫。
- **three.js**：r187 自架在 `vendor/three/`（`three.module.min.js` 會 import 同目錄的 `three.core.js`，檔名不可改），
  只有這一頁用 import map 載入，其他頁不受影響。**不進 `sw.js` 預快取**（`vendor/` 用到才 cache-first），
  而且等頁面 `load` 後才抓，避免拖慢首屏（曾因一開始就抓，Lighthouse 效能掉到 70）。
- **3D 做法**：卡片是拉伸的圓角矩形＋正反兩面 canvas 貼圖（中文用系統字體畫，不下載字型）；`MeshBasicMaterial`、無燈光陰影、
  像素比上限 2、**沒有動畫時不重繪**；補間動畫自己寫（`anim()`），不引入其他函式庫。
- **操作三選一**：拖曳／甩出卡片、「對／錯」按鈕、鍵盤 ←／→。滑動不可以是唯一方式。
- **退回文字版**：沒有 WebGL 或使用者設定「減少動態」時不載入 three，改用 `#lv-card` 純文字卡（同一套流程；`body.has3d` 才顯示 canvas）。
  `#lv-card` 在 3D 模式下仍保留給螢幕閱讀器（`aria-live`）。
- **顏色**：答對／答錯用品質色（`.ok/.bad`），不用漲跌色或估值色。
- **入口**：三頁的導覽列與手機底部分頁「學習」；總覽頁 `#newbie` 新手提示（寫在 HTML、同步決定顯示，避免版面跳動；
  關閉記在 `sv.hint`，玩過學習頁也不再出現）。
- **測試注意**：無頭瀏覽器沒有 WebGL，只會看到文字版；要驗 3D 需用有視窗的瀏覽器（browse `--headed`）。

## 11. 桌遊「自由之路」（`game.html`）

現金流類型的單人桌遊：擲骰走一條 80 格的路，一格＝半年，從 25 歲走到 65 歲退休；分四個人生階段（起步／成家／衝刺／準備退休，各 20 格）。
**路每局動態產生**（格子排列、路線形狀、沿路景物都不同），鏡頭跟著棋子。
**被動收入 ≥ 每月支出就獲勝**；走到 65 歲就退休，看存款夠用幾年；卡債超過上限且資產也抵不完則破產。共十種結局。目的是讓新手體會資產／負債、被動收入、殖利率、本益比、槓桿、
緊急預備金、循環利息、價值陷阱、帳面損益。名稱、棋盤、卡片文字與數值都是原創，只借用這個類型的通用機制；
不要改成任何現有桌遊的名稱或卡片。**公司都是虛構的，不可用真實公司名**（避免被當成投資建議）。入口在學習頁。

- **檔案**：`game.html`（版面與 `.gm-*` 樣式）、`game.js`（流程、介面、特效、three.js 棋盤）、
  `game-scenes.js`（沿路景物、天色、天氣，只有 3D 版會載入）、
  `game-rules.js`（**規則，純計算、不碰 DOM**，瀏覽器與 Node 共用）、`game/cards.json`（卡片與數值，進版控）。
  進修格的題目直接用 `learn/questions.json`。存檔在 `localStorage` 的 `sv.game`（`{s: 進行中的狀態或 null, best, ends: 收集到的結局 id, hist: 每一世的紀錄（最多 100 筆）, ver}`；`ver` 和 `VERSION` 不同時最佳成績重新記，圖鑑與第幾世保留）；
  狀態有版本號 `v`（`game-rules.js` 的 `VERSION`），**改到狀態結構就加 1**，舊存檔會被丟棄。
- **規則重點**（`game-rules.js`）：
  - **地圖產生器 `makeMap(C, s)`**：開新局時呼叫一次，結果存在 `s.map`，所以存檔續玩地圖不變、同種子可重現：
    `t` 每格種類、`xy` 每格的 [欄, 列]（共 81 格：起點＋79 格＋終點）、`forks` 岔路、`sc` 每階段是哪一種場景、`seed` 沿路景物的亂數種子。
    種類依 `stages[].w` 權重抽，並保證：機會最多連 2 格、其他種類不連續、任意連續 6 格至少 1 個機會、每階段不算岔路至少 2 個進修、剛好 1 個地標。
    形狀由 `route()` 畫在 5 欄寬的格線上，每個階段從 `SHAPES` 四種走法抽一種（蛇行、階梯、繞大圈、長直路）；折返時至少往前 2 列，
    所以**相鄰的格子一定是連續的兩格**（路不會貼著自己；畫面靠這點才看得懂路往哪走）。5 欄寬是為了直式手機放得下。
  - **岔路**：每局 3 處（四個階段中的三個），第 `a` 格分開、第 `b` 格會合，左右對稱、一樣長，名稱與內容抽自 `cards.json` 的 `forks`。
    `t／xy` **永遠是實際要走的那條**，另一條放在 `alt`；`takeFork()` 選第二條時把兩段互換，所以位置、存檔、分享都不用特別處理岔路。
    下一次擲骰可能走進岔路時，`offerFork()` 先出選擇卡（事件與還款都處理完之後）。
  - **地標 `spot`**：擲骰經過一定停下來（`roll()` 提早結束），事件是該階段場景的 `spot`（`cards.json` 的 `stages[].scenes`），選項效果寫在 `fx`／`luck`。
  - 位置就是走了幾格（`s.pos === s.steps`）；每 `raiseEvery` 格調薪一次；走到第 `len` 格還沒自由就結算。
    `roll()` 回傳的 `pays` 是每一格各自入帳多少，畫面用它在棋子上方逐格跳出「+36,000」。
  - **物價**：`rules.inflate`（每年 2.8%）讓生活費每格上漲；誘惑與意外卡的金額由 `priced()` 依年份換算，說明文字用 `{cost}`、`{gain}`、`{baseUp}` 代入。
    進入新階段時生活費再加 `stages[].up`。誘惑的 `keep` 是買了之後每月開銷永久增加的金額（生活水準提高後回不去）。
  - **卡債與破產**：`s.why` 記錄「現在還欠的錢」的成因（利息 snow、分期與亂花 loan、意外 shock、借錢買股 hot），還款時等比例減少。
    個股可以「借錢買」（`rules.borrow`，算進卡債）。卡債超過上限六成且現金不夠還時，「銀行來電」一次（`s.warned`）；
    超過 `bustDebt` 時 `seize()` 先強制賣資產抵債，還不夠才破產。
  - **結局** `ending()`：自由依年齡分三種（`earlyAges`）、退休依 `lasts()`（現金加資產扣掉欠款後夠用幾年）分三種（`lastYears`）、
    破產依 `s.why` 最大的成因分四種（意外與借錢押寶加權兩倍，因為利息是它們的後果）。文字在 `cards.json` 的 `endings`。
  - **誘惑與心情**：`s.mood`（0–5，開局 3）。買誘惑（現金或分期）加卡片的 `joy`，不買 −1；歸零就「報復性消費」
    （花 `min(原價, bingeCap) × bingeMult`，心情回到 3）。調薪時心情 ≥ 4 多加 `moodRaise`。這是為了讓「永遠不買」不是最佳解。
    有 `perk` 的誘惑是「投資自己」（`health` 醫療意外減半、`salary` 加薪、`study` 進修加薪更多），買了記在 `s.perks`，之後不再出現。
    模擬裡「量入為出」要比「永遠不買」好至少 3 個百分點（目前約 60% 對 57%）。
  - 卡片的 `stages`（1 起算）表示只在哪些階段出現（例如出租套房從成家階段才有、看護費從衝刺階段才有）。「平安」格不抽卡，只領結餘。
  - `roll()` 每走一格呼叫 `step()`：結算六個月（`rules.months`）收支（結餘為負就變卡債）、分期遞減、**每種資產的行情各自變動**（`market()`，一季一次，所以一格跑兩次）。
  - 行情放在 `s.px[id] = {value, income}`（沒持有也會變，所以大跌後可以撿便宜）；持有放在 `s.assets[id] = {n, cost, loan}`。
    資產的 `grow／vol／incGrow／incFollow／jumps` 決定它的性格（穩健配息、成長、太貴的熱門股、價值陷阱、景氣循環、投機）。
  - **牌堆制** `draw()`：機會、誘惑、意外、市場各一副牌，洗牌後依序抽、抽完才重洗（`s.decks`），同一張不會連續重複。
  - 落點需要玩家決定時放在 `s.pending`，`choose()` 套用選項並回傳「發生什麼／學到什麼／現金與被動收入變化」。
    市場與個股新聞在落地時就套用到行情，`pending.hit` 記錄玩家持股受到的影響。
  - `sell(s, C, id, half)`：擲骰前可賣一半或全部，回傳賺賠；出租套房賣出時先還房貸。
  - `facts()`：卡片上的殖利率與本益比（本益比會隨股價與獲利成長變動）。亂數狀態存在 `s.rng`，同種子結果相同。
- **難度**（`cards.json` 的 `modes`，狀態 `s.mode`）：普通開局 2 次寒冬、天崩開局 3 次且跌得更深，另有史實開局（見下方）。最佳紀錄依難度分開存（`best[mode]`），結局圖鑑共用。
- **重生**：`deal(C, level, ends)` 發三張身世卡（`births`，依開局各 4 種；只改起始現金、薪水、支出、負債、心情），`newGame()` 的 `life` 收其中一張。
  每張附一個**前世記憶**（`memories`，id 對應結局 id，拿過那個結局才抽得到；特殊效果寫在 `fx`，規則端用 `mem()` 讀）。
  上一世的結局存在 `o.past`，`endings[].past` 就是下一世開始畫面的那句話；`o.lives` 是活過幾世，`o.tips` 是已經看過的新手提示。
  記憶讓自由率最多高約 8 個百分點，改強度後要重新比較。文字原則：只寫處境、不嘲笑貧窮；重生一律寫「醒來」，不寫死亡。「天崩開局」只當難度名稱，不放進標題、封面與分享圖。
- **封面**：`game/cover.webp`（直式，手機）與 `game/cover-w.webp`（橫式）是用遊戲的 3D 場景拍的合成圖：灰暗下雨的破產結局接上金色夕陽的起點。
  學習頁最上面的入口與遊戲開始畫面共用；圖上不放字，標題是疊上去的網頁文字。換圖時各 ≤ 150 KB。
- **大事件（時間觸發，和格子無關）**：`timeline()` 開局時排好 `s.world`＝`[{at 第幾格, id}]`，走到那半年就停下（`due()`），先 `happen()` 出大事件卡，
  處理完（`s.todo`）再 `land()` 處理腳下的格子。內容在 `cards.json` 的 `world`：`fx` 行情、`heal` 跌掉的之後兩年回升幾成、`act` 應對方式（`crash` 大跌／`hot` 狂熱：不動、賣一半、買進）、
  `then` 成對的後續（狂熱 → 退燒）、`cut` 無薪假幾個月、`base` 生活費倍數、`omen` 預兆標題（`rules.omen` 格前由 `roll()` 的 `news` 回傳）。市場格只放個別公司的新聞。
  選項代號不可用 `hold`、`go`、`close`（`game.js` 的 `onOption()` 已佔用）。
- **史實開局：1985**（`modes` 的 `real`）：80 格剛好是 1985 上半年到 2024 下半年，行情與大事件用真實歷史，每局相同；不同的是地圖、身世、抽到的卡。
  - 資料在 `game/history.json`：`q` 是 160 季的真實數字（`.venv/bin/python scripts/build_game_history.py` 產生，**不在每日更新裡**，只換 `q`、不動手寫的部分），只存季變動率，不存指數點位；
    `events` 停下來出卡片、`news` 只跳標題，**每一則都要有 `src` 來源**，查不到就不放；`cards` 是蓋過 `cards.json` 的卡片（拿掉晶片、生技、航運，換掉年代不合的手機、筆電等，加上科技股基金）。
  - `edition(C, hist, level)` 合併出這個開局用的卡片，結果有 `C.hist`；`game.js` 的 `C0` 是原本的、`C` 是合併後的，切換難度或讀存檔時由 `edition()` 換掉。規則端看到 `C.hist` 就走史實的路：
    `quarter()` 取代 `market()`（指數、科技、套房完全照真實季變動，存款與債券利息跟著利率；個別公司是 `beta` 倍大盤加自己的起伏，報紙第 30 格後換成 `later`）。
  - 價格漲到起始價兩倍就 1 份拆 2 份（`p.sp` 記拆了幾倍，算本益比與配息時要用）。`mid` 的事件發生在半年的中間（2020 年 3 月），後一季等玩家決定後才跑（`s.late`）。
  - 事件卡的 `lay` 是被裁員的機率（走 `jobless()`）、`bet`／`pay` 是 1990 年跟同事買台股與認賠、`cut` 無薪假、`gain` 消費券。
  - 結算的「如果當時全部買指數」由 `s.sh` 累計、`versus()` 算出：同樣的錢、同樣的時間買指數並抱著不動，兩邊都含配息。
  - 文字原則：天災、疫情、恐攻只用中性標題；不寫政治人物與政黨；台股高點日期各來源不同，只寫到月。說明要保留「薪水與物價是遊戲數值」與「過去的表現不代表未來」。
    指數數值有版權，**若網站商業化，S&P 500 與那斯達克的資料授權要另外確認**。
- **第一世（注定破產的序章）**：`o.lives` 是 0 的新玩家先玩這一局（2005 年底 → 2009 年 3 月，金融海嘯），輸了才看得到三種開局；可以跳過，玩過的人可從開始畫面重看（有進行中的局時不顯示，避免蓋掉進度）。
  - 資料在 `history.json` 的 `first`，規則在 `game-rules.js` 最後一段（`firstLife()` 開局、`scene()` 出卡、`act()` 套用選項），狀態有 `s.first` 就走劇本；`s.pledge` 是股票質押借款，`pledge()` 算維持率。
    骰子、地圖種子、事件、個股跌幅（`jolt`）都固定，大盤與房價用真實季變動。
  - **選項都真的算錢，不可硬寫成輸**：`sim_game.mjs` 窮舉全部選法，要求每一條路都破產、賣光後仍欠 100 萬以上、進度到不了 100%、2008 年 3 月一定會追繳。改任何數值都要重跑。
  - 結局畫面是 `death()`，不算最佳紀錄、不進圖鑑、沒有前世記憶，所以不影響三種開局的平衡；新玩家看完 `o.lives` 變 1、`o.past.end` 是 `first`。
  - 文字原則：只寫破產與「再睜開眼」，不描寫死因；房租減少的幅度是遊戲數值，說明要保留。130% 是遊戲設定，真實門檻各時期不同。
- **前世紀錄**：每一世結束時 `keep()` 記一筆到 `o.hist`（重看第一世不記），開始畫面的「前世紀錄」列出來；「刪除所有紀錄」按兩次才會清掉整個 `sv.game`（不動網站其他設定），之後等於新玩家。
- **理財挑戰**：六個，條件與文案在 `cards.json` 的 `challenges`，判定在 `game-rules.js` 的 `challenges()`。第一次自由後開放（`unlocked()`），每局結束自動檢查全部，完成記在 `o.done`。計數用 `s.ch`（新增卡債次數、賣出次數、買過的種類），新增會賣資產或刷卡的規則時要一起記；沒有 `s.ch` 的舊存檔那一局不算。`o.aim`／`s.aim` 是玩家指定的挑戰，只影響提示，不改數值；`sim_game.mjs` 檢查成功率在 8%～65%。
- **下一個目標**：`nextGoal()`，每局結算只給一個，順序是：沒自由的改進建議 → 只差一點的挑戰 → 差 3 年內的下一級結局 → 沒完成的挑戰（依 `cards.json` 的順序，由易到難）→ 沒贏過的開局 → 最佳紀錄。
- **和朋友比選擇**（史實開局，沒有後端）：`choose()` 把每個歷史關頭的選擇記在 `s.hs`（`history.json` 裡有 `after` 的事件才算），`packRun()` 壓成約 17～60 字放進 `?f=`，朋友打開後 `meetPal()` 存進 `o.pals`（最多 5 位）。代碼裡的身世、結局、關頭都是**清單順序**，`cards.json`／`history.json` 只能往後加，要改順序或刪除就把代碼版本號（第一碼）往上加。`readRun()` 會檢查每一項；名字是使用者輸入，顯示前一定要 `esc()`。「真實的後來」由 `aftermath()` 從季資料算，不手寫數字。`sim_game.mjs` 有對應檢查。
- **寒冬 `slump`**：也是大事件。資產先照 `modes[].fx` 下跌，接著 `out` 格沒有薪水（`s.out`、`wage()`），可選「接臨時工」領 `slump.partPay`。
  這是破產的主要來源：單純加重意外沒有用，因為半年結餘很快補回來；要「沒收入」和「資產不值錢」同時發生才有壓力。
- **銀行強制賣** `seize()`：卡債超過 `bustDebt` 時照市價打 `fire` 折賣，賣到還清為止；玩家自己先賣照市價。機會卡的「買 N 份」留 `reserveMonths` 個月生活費，「全押」幾乎不留。
- **平衡**：`node scripts/sim_game.mjs [局數]`，三種開局、各玩法跑一萬局，並檢查史實資料（跌幅、年份、來源、存檔續玩）、同種子可重現、1,000 張地圖（兩條岔路都算）都符合限制、逐格入帳總和等於現金變化。
  目標寫在該檔開頭。**改數值後必跑**，確認十種結局都能自然出現，而且留預備金的人破產率低於全押的人（否則遊戲會教錯觀念）；大跌時「賣一半」的自由率要低於「不動」，「加碼」不可輸給「不動」。
- **畫面**（`game.js`）：
  - 3D 畫路、棋子、骰子、金幣與沿路景物（`MeshLambertMaterial`＋半球光＋一盞會投影的太陽＋霧；three 等頁面載完才抓）。
    所有文字與按鈕是一般網頁元素。有動畫或鏡頭還在移動才重繪；等待擲骰時棋子會輕輕浮動（約 30 fps，分頁不在前景就停）。
  - **場景**（`game-scenes.js`）：每個階段從 3 種地方抽 1 種（共 81 種組合，存在 `map.sc`），開場字幕與 `places()` 會列出這一局的四個地名。
    `SCENES` 設定地面顏色、水面、景物權重（`tall` 路外面、`low` 路中間的矮景物、`float` 水上）與可能的天氣；`KIT` 用基本形狀拼出景物，合併成一個、顏色寫在頂點上。
    **加新場景**：`cards.json` 的 `stages[].scenes` 加一筆（含地標事件）、`SCENES` 加同名的一筆；每階段最多 10 種（`?card=` 用一位數存）。`low` 不可放會擋住格子的高景物。
  - **天色**：`SKY` 是清晨、正午、傍晚、夜晚，每局從其中一種開始（`map.seed % 4`），每階段換下一種；`mood()` 依鏡頭看的位置混合，交界附近平滑過渡。結算時換成 `END_SKY`（自由是金色夕陽、破產是下雨的陰天）。
    調顏色時要確認格子種類的顏色與文字在四種天色下都分得出來。
  - **天氣**：`town.step()` 更新跟著鏡頭走的粒子（雨、雪、落葉、花瓣、螢火蟲）。離開遊戲畫面（`view.rest()`）與結算 12 秒後會停，避免一直耗電。
    影子只有一張 1024 的貼圖，範圍跟著鏡頭走，位置取整數避免影子邊緣閃爍。
  - **鏡位**：`SHOTS` 有 `over`（等擲骰，俯視）、`dice`（擲骰拉近）、`walk`（壓低跟在後面）、`land`（落地低角度特寫，朝下一格的方向看）、
    `survey`（進入新階段升高）。流程只要改 `shot`，`tick()` 會把鏡頭平滑移過去；開場與獲勝時 `free = true`，由動畫自己控制鏡頭。
    壞事發生時 `rollV` 給一個衝量，鏡頭歪一下再像彈簧一樣回正。
  - **自動降畫質** `slow()`：動畫中連續 60 張平均低於約 30 fps 就降一級（先降解析度，再關影子與天氣），只影響這次瀏覽。
  - `view.build(map)` 每次開局重建場景：81 格（同種類共用貼圖與材質）、格子間的連接片、每 2 年一個年齡路標、階段交界的橫匾、
    每階段一塊不同顏色的地面、路以外空格上的景物（`InstancedMesh`，亂數種子取自地圖，所以同一局重開長得一樣）。
    畫面外的東西由 three 自動略過。
  - `view` 介面：`build()`、`intro()` 開場（鏡頭從終點沿路飛回起點，可點擊跳過）、`move(r, onStep)` 擲骰與逐格走、`screen()` 棋子在網頁上的位置、
    `gain()` 金幣、`loss()` 閃紅＋鏡頭歪一下、`survey(on)` 升高看新階段、`win()` 獲勝鏡頭、`idle()`（回到俯視）。沒有 WebGL 或「減少動態」時用 `plain`（`.gm-cells` 顯示目前這格＋接下來 6 格，同一套流程）。
  - 逐格入帳由 `stepPay()` 處理（先把 `shown.cash` 加上去，所以走完後 `hud()` 不會重複播一次）。
  - 特效由 `hud()` 統一觸發：比對畫面上的現金與被動收入（`shown`），有變化就跳動計數、浮出加減數字、噴金幣或閃紅、手機震動。
    所以規則端改了錢，畫面不用另外寫特效。「減少動態」時全部略過。
  - 事件卡 `#gm-card` 從下方滑出蓋住棋盤，上方現金與自由進度條保持可見；手機上卡片底邊在分頁列上方。
    持股面板（`holdings()`）共用同一張卡。骰子六面的材質順序與朝上角度對照表在 `make3d()` 的 `UP`。
- **結算（人生回顧）**：`result()` 先把 `#gm-stage` 搬進結算頁，棋子從 25 歲重走一遍（`view.recall()` 每個決定插一支小旗），
  決定一條一條加進 `#rv-log`、自由進度條跟著變；點畫面或「直接看結果」可跳過（`recallEnd()` 會讓還沒走完的 `recall()` 失效，否則棋子會被拉回半路；按鈕在最上面的固定列 `.rv-head`，不可移到清單下面，清單變長會被推出畫面）。走完由 `verdict()` 蓋章，顯示結局名稱、說明與學到什麼、稱號（`persona()`，由上往下第一個符合的）、
  最關鍵／最傷的一步與數字；再玩一局時 `start()` 把畫面搬回去。「減少動態」時不播，直接列出全部。
  結果下方有自由進度折線 `curve()`、最後的資產與負債 `estate()`、依人生階段收合的決定清單 `logs()`（手機只展開進度變化最大的一段）。
  規則端 `s.log` 每筆是 `{age, kind, text, good, p, d}`：`p` 是做完後的自由進度、`d` 是這個決定造成的變化（`mark()` 補上）。
  買得起卻沒買、忍住誘惑、進修答錯也都會記。
- **圖示**：`game/icons.json`（種類 → SVG），來自 Microsoft Fluent Emoji 的 Flat 樣式，**MIT 授權、可商用**，授權全文在 `game/icons-LICENSE.txt`，玩法說明最下面有標示，兩者都要保留。
  `init()` 先載成 `ICON[k]`（`<img>`），網頁用 `ic(k)`、3D 貼圖與分享圖卡用 `drawImage`。**不要改回系統表情符號**：分享圖與預覽圖會印上 Apple 等廠商的圖案。
- **手機版面（≤720px）**：開始畫面、選身世與進行中的頁面剛好一個螢幕、不捲動（螢幕太矮時改在區塊內捲），只有結算與第一世結局會捲。頁尾免責在手機上不顯示，遊戲自己的提醒在「玩法說明」與分享圖卡。進行中與回顧時 `body.gm-live`（`show()` 設定，`verdict()` 拿掉）會收起頁首與分頁列，`#gm-play` 是剛好一個螢幕高的直向 flex，3D 畫面吃掉剩餘高度、按鈕在最下面。
  加新的資訊列時要確認 360×640 仍不用捲動。3D 畫面比正方形窄時 `applyCam()` 會放寬視角，五欄才放得下。
- **電腦版面（≥721px）左右滿版**（使用者要求不要外框）：`.pg-gm` 拿掉 body 的左右邊距與最大寬度，海報和 3D 畫面貼齊視窗邊、沒有圓角；頁首高度固定在 `--hd`，頁首、頁尾與右側資訊欄自己留 28px。≥1000px 時 3D 畫面吃掉資訊欄以外的全部寬度與高度。
- **隨時看得到的資訊**：`.row.sub`（薪水、每月結餘）、`#gm-own`（負債與持股，點持股開面板），都由 `hud()` 更新。3D 版不另外列接下來的格子（和地圖重複，使用者要求拿掉，空間給地圖）。
- **分享圖卡**：`verdict()` 把內容存進 `last.card`，1.7 秒後（金幣動畫播完）由 `makeCard()` 在背景產圖，所以按「分享結果」幾乎立即看到；同一局只做一次。
  `game-share.js` 的 `drawCard()` 用 canvas 畫 1080×1350 JPEG（不上傳）。上方是 `view.photo(w, h, party)` 用當下場景另拍的一張（拍完立刻還原鏡頭與尺寸；獲勝時撒金幣、破產時變灰），平面版改畫這一局的路。
  版面由下往上排，決定越少、遊戲畫面越大；文字太寬會自動縮小。圖上的「不構成投資建議」與網址／QR 要保留（有些 App 會丟掉附帶文字）。
  - 主按鈕只有一顆，`shareMode()` 依環境決定：`share` 系統分享選單（圖＋文字；LINE 只會收圖片，所以同時把文字複製到剪貼簿）；`open` Android 的 App 內建瀏覽器（WebView 沒有 `navigator.share`，網頁無法繞過），
    用 `intent://` 跳到預設瀏覽器（LINE 用 `openExternalBrowser=1`）；`both` 其他不支援的瀏覽器，一次下載圖片並複製文字。
  - 跳轉靠 `game.html?card=…`：`pack()`／`unpack()` 把這一局的結果與路線編進網址（約 0.5 KB，無個資），打開後重建場景、重現同一張圖卡。`unpack()` 會檢查每個欄位，不合理就忽略。
    格子種類存的是 `TC` 的順序，**不要調換 `TC` 的前 9 個**，否則舊網址會畫錯。
- **玩法說明彈窗**：頁首「玩法說明」按鈕打開 `<dialog id="gm-help">`，內容在 `game.js` 的 `help()`，數字取自 `cards.json`；**改規則時要一起改這裡的文字**。
- **顏色**：格子種類的顏色（`TC`）只用在桌遊，與估值／漲跌色無關；結果好壞與賺賠用品質色 `.ok/.bad`。
- **改卡片文字**後請給真人新手讀過；金額是虛構的，但殖利率等比例盡量貼近現實。
- **測試注意**：無頭瀏覽器沒有 WebGL，只會看到平面版；3D 要用 browse `--headed`。要看獲勝動畫可改 `sv.game` 存檔讓被動收入超過支出再擲一次骰。

## 12. 後端（Cloudflare，`worker/`）：選擇比例與排行榜

靜態網站之外唯一的伺服器。Cloudflare 帳號用 **Free 方案、沒有綁信用卡**：超過每日額度（Worker 每天 10 萬次請求、D1 每天寫入 10 萬列，台灣時間早上 8 點重算）時 Cloudflare 直接回錯誤，**不會產生費用**；遊戲端遇到錯誤或 3 秒沒回應就不顯示名次與比例，照常能玩。**不要升級成付費方案**，否則超量會照用量收費。

- 網址：`https://free-road.vagrantpi.workers.dev`（`game.js` 的 `API`；在本機 127.0.0.1 時改連 `wrangler dev` 的 `http://127.0.0.1:8797`）。
- **種子票**：伺服器發的亂數種子＋開局＋時間＋HMAC 簽章，30 天內有效。`GET /v1/start` 一次給三個開局各一張，連同史實開局的選擇統計（不滿 30 人的關頭不公布）；
  瀏覽器存成票池（`sv.game` 的 `tk`，29 天內的才用）與統計快照（`crowd`，一天內有效）。每局結算時伺服器再補一張同開局的票，所以連續玩的人**每局只用 1 個請求**；
  沒有票（或史實開局沒有統計快照）時才在翻身世卡時去拿，1.5 秒內沒拿到就用本機種子，那一局不參加排行榜。用掉的票會移出票池。
- **重玩驗證**：遊戲把每一步操作記在 `S.rec.acts`（`game-rules.js` 的 `logAct`：`r` 擲骰、`c<id>` 選項、`s／h<id>` 全部／一半賣出）。
  Worker 用**同一份** `game-rules.js` 的 `replay()` 與 `cards.json`、`history.json`、`questions.json` 重玩，名次與統計只用重玩的結果。
- **API**（POST 用 `text/plain`，瀏覽器不送預檢請求；所有請求只接受 `ORIGINS` 列的網站）：
  - `POST /v1/run`：重玩，回傳結局、下一張票；史實開局記下各關頭的選擇（同一張票只算一次，用 `used` 表擋重送）並回傳最新統計；財務自由的局回傳「上榜會是第幾名、目前幾局上榜」。
    沒自由的局不排名。普通／天崩開局的 run 不寫資料庫。
  - `POST /v1/board`：按「上排行榜」時把票＋操作＋名字再送一次，**重玩確認是財務自由**才寫入 `board`（沒按的局不佔資料庫）；回傳剛上榜這一筆的名次與三個開局的榜。同一張票只能上榜一次。
  - `GET /v1/board?me=`：三個開局的前 10 名一次給（瀏覽器快取 60 秒，頁面也記 60 秒；上榜回傳的榜一併存進去）。
    `me` 是這個瀏覽器在各開局最好的那一筆（`sv.game` 的 `lb`，每個開局最多記 5 筆 `{id, a 年齡, w 淨資產}`），不在前 10 名時回傳它的名次。換瀏覽器就認不出來。
- **排序**：幾格財務自由（一格半年，顯示成「60 歲半」）越少越前 → 同一格比自由那一刻的淨資產（`netWorth`，伺服器重玩算出）→ 再相同比先上榜（`id`）。名字下方顯示那一世帶的前世記憶（`board.mem`）。
  **名次**（`rankOf`）：打得進前 10 名就用前 10 名列表比出準確名次；打不進就用分布 `hist:<開局>`（`{"格數:淨資產級距": 局數}`，級距是 1.01 的對數，差 1% 一級）加總比自己好的格子，至少第 11 名。
  所以 10 名以外的名次是估算的：淨資產差不到 1% 的算同一名。結算頁和排行榜用同一個算法，**一個人只有一個名次**。前世記憶不影響排序（伺服器驗證不了玩家拿過哪些結局）；世數存在瀏覽器裡，也驗證不了，所以不排序。
- **資料表**（`worker/schema.sql`）：`board` 上榜的局、`stat` 全站共用的 JSON（`picks` 選擇統計、`hist:<開局>` 名次分布、`day:<YYYYMMDD>` 當天用掉的寫入預算）、`used` 史實開局用過的票。不存 IP 或任何個人資料。
- **免費額度的設計**（2026-12 查官方文件：Worker 每天 10 萬次請求；D1 每天讀 500 萬列、寫 10 萬列；都在台灣時間早上 8 點重算；D1 單列最大 2 MB）：
  - **每個請求最多讀約 50 列**（500 萬 ÷ 10 萬），所以不管流量長怎樣，都是請求次數先到上限，D1 不會先爆。實測（`--remote` 的 meta）：
    拿票 0～1 列、送出一局 0～6 列（快取失效時財務自由的局最多約 40）、看排行榜最多約 36 列、上榜最多約 45 列（快取有效時都只剩個位數）。全站統計都是**一列 JSON**，用 `json_set` 在資料庫裡一句加完（讀 2、寫 1，不論加幾個鍵，同時結算也不會互相蓋掉）。
  - **每日寫入預算 9 萬列**（`BUDGET`）：寫之前先用一句有條件的 upsert 扣預算，扣不下去就是今天額滿：上榜回 429 `full`（網頁顯示「今天的排行榜名額已滿」），史實開局的統計那天不再記。
    成本：史實開局一局 3 列（預算 1＋票 1＋統計 1）、上榜 5 列（預算 1＋board 3＋分布 1）。重送用過的票會先被擋下（讀 1 列），不扣預算。
  - **記憶體快取 60 秒**（每個 isolate 各一份）：各開局前 10 名、分布、選擇統計；自己剛寫入的直接換成新值。所以別人的新紀錄最多晚 60 秒出現。
  - **同一個 IP 10 分鐘最多 20 次 POST**（`IP_MAX`，只記在 isolate 記憶體，不寫資料庫）：擋單一來源灌局把預算燒光；換 IP 或打到別的機器就擋不住，是盡力而為。
  - **擋不住的**：同一天被刷滿 10 萬次請求（workers.dev 在免費方案沒有 WAF，請求一進 Worker 就算一次）。這時那天剩下的時間後端停擺，遊戲照常能玩，只是不顯示名次與排行榜。
    額度快用完時的提醒還沒做，見 `TODO.md`。
- **⚠ 改到 `game-rules.js`、`game/cards.json`、`game/history.json` 或 `learn/questions.json` 後，要重新部署 Worker**（`cd worker && npx wrangler deploy`），否則伺服器重玩的結果對不上，那些局會被拒絕（遊戲本身不受影響）。
  規則改到會讓舊操作紀錄重玩不同時，玩到一半的舊存檔送出也會被拒絕，可以接受。`node scripts/sim_game.mjs` 的「排行榜重玩檢查」確認重玩一致。
- **本機測試**：`cd worker && npx wrangler d1 execute free-road --local --file schema.sql`（第一次）→ `npx wrangler dev --local --port 8797 --ip 127.0.0.1`；
  密鑰放 `worker/.dev.vars`（`SEED_KEY=…`，不進 git）。8787 埠被本機別的程式佔用，所以用 8797。
  測預算或 IP 限制時可以加 `--var BUDGET:30` 或 `--var IP_MAX:100000`（大量自動測試都從同一個 IP 送，要把 IP 限制放寬）。
- **第一次部署**：`npx wrangler d1 create free-road`（把 id 填進 `wrangler.jsonc` 的 `database_id`）→ `npx wrangler d1 execute free-road --remote --file schema.sql`
  → `npx wrangler secret put SEED_KEY`（貼一串隨機字，例如 `openssl rand -hex 32` 的結果）→ `npx wrangler deploy`（第一次會要求註冊 workers.dev 子網域 `vagrantpi`）。
  換密鑰會讓還沒用掉的票失效，只影響正在玩的人那一局（票池裡的舊票送出會失敗，下次會拿新的）。
- **刪除不當名字**：`npx wrangler d1 execute free-road --remote --command "SELECT id, mode, name FROM board ORDER BY id DESC LIMIT 20"` 找到 id，
  再 `... --command "DELETE FROM board WHERE id = <id>"`（分布 `hist` 裡那一局的次數不會跟著扣，10 名以外的估算名次會多算一名，可以接受）。名字最多 8 個字（`cleanName`），顯示時一律跳脫成純文字。
- **`used` 不清理**：刪除也算寫入，成本和寫入一樣；一張票約 60 bytes，每天 3 萬局也要好幾年才會碰到 500 MB。過期的票本來就會被拒絕。
- **限制**：規則公開，寫程式用最佳策略自動玩的人仍然能上榜；額度用完的那天名次與比例暫停。


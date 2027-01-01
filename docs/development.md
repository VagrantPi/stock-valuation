# 開發文件：理財白話文（原「股價合理性看板」）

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
   index.html + home.js          首頁（入口頁：新手三步、這週重點、合理價速覽、市場大事；資料自動寫成白話，估值區間用 engine.js 的 verdict()）
   fair.html + overview.js       合理價（原本的總覽：全體量尺、卡片／手機精簡列；2026-12 從 index.html 搬來）
   stock.html + engine.js + app.js  個股估值（engine.js＝計算、app.js＝畫面）
   calendar.html + calendar.js   行事曆（篩選：事件類型三選＋股票範圍＋「選股票」抽屜，存 localStorage `sv.cal`；顏色代表事件類型，不代表股票）
   fav.js                        我關注的股票（`sv.fav`，每檔記時間、取消也留紀錄，方便跨裝置合併）；星號在合理價卡片、個股頁、選股票抽屜
   sync-google.js               選用的跨裝置同步：關注清單存進使用者自己 Google 雲端硬碟的 appDataFolder（`drive.appdata`，token 只在記憶體）；開頭 `CLIENT_ID` 空字串時整段不顯示；入口在設定面板
   privacy.html                 隱私權說明（Google OAuth 同意畫面要用的網址，改同步行為時要一起改）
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
| 猜謎王圖片 | `games/night-quiz/web/quiz/img/`、`sw.js` 的 `artFirst()` | 網址帶內容雜湊 `?h=`（清單 `quiz/img/manifest.json` 由 `games/night-quiz/scripts/build_art.mjs` 產生）：cache-first，存在獨立的 `sv-art` 快取，**換版時不刪**；同一張圖換了新雜湊就刪掉舊的。不進 `precache()`（只逛其他頁的人不用下載約 2.4 MB 遊戲圖），由遊戲自己分章預載 |

注意事項：
- 新增 JS 檔或頁面時，要把檔名加進 `sw.js` 的 `precache()` 清單（不加也能用，只是不會預先快取）。
  - **刻意的例外**：測試頁 `p2p-lab.html` 和它用的 `vendor/jsqr/jsQR-1.4.0.js` 不放進 `precache()`，因為只有測試的人會開，不該讓每個訪客都下載（說明見第 10 節）。
    頁面照樣走 network-first 開得了；jsQR 在 `vendor/` 底下走 cache-first，所以**換版本要換檔名**，不要原檔覆蓋。之後新增 `vendor/` 檔案也照這個規則。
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
- 外觀：**網站預設淺色**（暖紙色），設定可選「淺色／深色／跟著手機」（localStorage `sv.theme`）。
  - 各頁 `<head>` 內聯腳本在第一次繪製前設 `<html data-theme="light|dark">` 與 `data-theme-pref`，並改 `theme-color`；設定面板只在有 `data-theme-pref` 的頁面顯示外觀選項。
  - 深色值寫在 `:root`，淺色值寫在 `html[data-theme="light"]`（只覆寫變數）。遊戲頁固定 `data-theme="dark"`、沒有 `data-theme-pref`，所以永遠深色。
  - 新增顏色一律用變數：半透明黏頂列 `--glass`、遮罩 `--scrim`、陰影 `--shadow-*`、刻度 `--tick*`、實心色塊上的字 `--on-cheap/--on-exp/--chip-ink`；
    語意色的淡底用 `color-mix(in srgb, var(--cheap) 16%, transparent)`，不要再寫死 `rgba()`。echarts 不認 `color-mix`，在 JS 裡用 `alpha(hex, a)`。
  - 右上角太陽／月亮按鈕（`settings.js` 插入到 `<header>`，`.thbtn`）可直接切淺色↔深色：新外觀從按鈕位置以圓形向外擴散（View Transitions API ＋ `clip-path`），
    不支援或「減少動態效果」時直接切換；點了會存成明確的 light／dark。手機個股頁沒有頁首，改從底部「設定」切換。
  - 切換時發 `sv:theme` 事件：個股圖表、行事曆、學習頁 3D 卡片會用新顏色重畫。
  - 淺色版所有文字需達 WCAG AA（內文 4.5:1），改色後在 390／768／1440 各頁跑對比掃描。
- 色票（深色）：底 `#0F1A17`、面 `#15231F`、凸起 `#1C2C27`；文字 `#E7EEE8`／`#A9B8B0`／`#7D8F86`；黃銅 `#C9A35B`。
  （淺色）：底 `#F0EBE1`、面 `#FCFAF6`、凸起 `#EBE5D8`；文字 `#15221C`／`#3A4A42`／`#56665E`；黃銅 `#B08636`（小字用 `--brass-2` `#80591A`）。
- **顏色語意分三組不混用**：
  - 估值 `.pos/.mid/.neg`＝便宜藍 `--cheap`／合理沙 `--fairc`／偏貴橙 `--exp`（類別名沿用 engine.js `verdict()` 的回傳值）
  - 股價漲跌 `.up/.down`＝`--up/--down`，依 `<html data-updown="tw|us">` 切換（設定存 localStorage `sv.updown`，head 內聯腳本先套用不閃爍）
  - 品質 `.ok/.so/.bad`（F 分數、持有檢查；`app.js` 的 `qClass()` 把 engine 的 `fClass()` 轉過來），一律搭配 ✓✗ 或分數
- 字體：數字與拉丁字用自架 Archivo 可變字體（`vendor/fonts/`，OFL），中文內文用系統字；不用等寬字。
  - 標題用襯線字「思源宋體」Noto Serif TC（`--serif`，OFL），只用在網站頁（`<html class="site">`）的站名、首頁標題與快訊；遊戲頁沒有 `site`，不受影響。
  - 字檔是子集化的：`scripts/build_fonts.py` 掃 `web/static` 的 html／js／json、`content/articles/*.md`、`data/summary.json`、`data/events.json` 用到的字，
    產生 `vendor/fonts/noto-serif-tc-700.woff2`（約 360KB）；900 只有「理財白話文」五個字（站名用）。
  - 來源字檔放 `fonts-src/`（不進版控，下載網址寫在腳本開頭）。`publish_pages.sh` 每次發布會依當天文字重新子集化到 `_site/`（不改工作目錄）；
    缺字檔或 fontTools 時沿用已提交的 woff2。新增大量文字（例如新文章）後手動跑一次並提交，避免本機與離線時缺字退回系統字。
- 品牌圖樣「量尺刻度」：`.tickrule`（長短刻度交錯的分隔線，`style.css`），用在首頁刊頭下緣；之後各頁區塊大標底線也用它。
- 封面：`cover.js` 的 `SVCover.cover({ term, en, big, sub, at, tone, h })` 產生 SVG 字串（深色底＋襯線大字＋量尺與黃銅指針）。
  前後端共用（不碰 DOM），首頁三張入口封面用它；之後文章頁也用它。色調 `ink/blue/rust` 只是分類，不帶估值或漲跌語意。
- 首頁（`index.html`＋`home.js`，報紙頭版）：頭條＋兩張次要入口（學習→桌遊→合理價三步，做過的標「做過了」）、右欄「市場快訊」（每天由資料自動寫成，
  分類：漲跌／估值／總經／財報）與「接下來」、下方「合理價速覽」量尺（每檔一個公司標誌，太近就往上疊）。版面樣式寫在頁內。
- 首頁的「白話／專業」說法（`sv.mode`，預設 `plain`）：`<head>` 內聯腳本先設 `<html data-mode>`；頁首開關與設定面板那一列由 `settings.js` 插入，
  **只有設了 `data-mode` 的頁面才有**（目前只有首頁，其他頁和遊戲頁不受影響），切換時發 `sv:mode`，`home.js` 重畫快訊。
  - 白話：總經用 `plainMacro()` 改寫成生活用語＋一句影響（物價／利率／工作／景氣），數字取自 `build_events.py` 固定格式的 `result` 與 `bp`；
    格式對不上就退回專業寫法。財報寫成「賺得比分析師預期多 x%」。
    「接下來」也換成白話名稱（`plainName()`，例如「美國公布上個月物價漲多少」「AXP 發股利」）與「上次公布，美股大盤當天跌 x%」。
  - 專業：原名＋數字＋10 年期美債殖利率（`tnx_bp`），換區間那則附合理價與股價變化，另列這週合理價變動 ≥3% 的股票；
    版面改成數據優先（合理價速覽置頂、新手三步縮成一列「入門」連結，樣式在頁內 `html[data-mode="pro"]`）。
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
- 底部分頁列 `.tabbar`（首頁｜合理價｜行事曆｜學習＋`settings.js` 補上的設定）；桌遊頁在手機上不顯示，改由頁首的標誌與「← 學習」離開；總覽精簡列 `.sr` ＋「排序與篩選」底部抽屜。
- 總覽精簡列 `.sr`（`overview.js` `row()`）：左欄 logo＋代號／公司名；右欄股價＋結論 chip＋相對合理價，下面重用卡片的 `gauge()` 迷你量尺，
  三個價格只留數字並上色（便宜藍／合理沙／昂貴橙）。使用者嫌擠，所以手機列**不放**週漲跌與小走勢（在桌面卡片與個股頁）。
- 個股頁：`#stocknav` 與 `#subtabs` 頂部固定，`[data-mp]` 分頁一次顯示一塊；`stackTables()` 把寬表格轉成一列一張卡。

## 7. PWA 與分享預覽

- `manifest.webmanifest`、`icon.svg`、`icon-192/512.png`、`icon-maskable-512.png`、`apple-touch-icon.png`。
- 設定面板「安裝成 App」：Android／桌面 Chrome 用 `beforeinstallprompt` 顯示安裝按鈕；iPhone 顯示「分享 → 加入主畫面」；已安裝顯示提示。
- og／twitter 標籤在各頁 `<head>`，每頁有自己的 description；`og:image` 是寫死的 Pages 絕對網址 `…/og.png`（1200×630，靜態品牌圖：品牌名＋「看懂美股貴不貴，從白話開始」＋量尺）。改 repo 名稱時要一起改。
- 桌遊頁的預覽圖與分享 QR Code 見 `games/free-road/README.md`「分享預覽」。
- 圖示與預覽圖是用 HTML 排版後以 browse 截圖產生，原始 HTML 未進 repo；要改就重做一張同尺寸 PNG。

## 8. 驗證方法

- **股數單位**：少數財報把股數填成千股或百萬股（AXP 2018Q1、NVDA 2009～2010、KO 2017），`build_history.py` 的 `fix_share_units()` 會在差到約一千倍／一百萬倍時補正並印出警告。2027-01-01 加入，當時只有 AXP 目前合理價變動（334.28 → 335.97）。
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
- 商標屬各公司所有；有公司標誌的頁面（首頁、合理價、個股、行事曆）底部有「公司標誌來自 Simple Icons」標示，不要拿掉。桌遊與學習頁沒有公司標誌，所以不顯示。

## 10. 學習頁（理財遊戲入口，`learn.html`）

學習頁只放遊戲入口（下方「遊戲入口」）。原本的是非滑卡練習（`learn.js`、3D 卡片）在 2026-12 由「深夜股海猜謎王」（`games/night-quiz/`）取代並移除。

- **題庫 `web/static/learn/questions.json` 還在用**：自由之路的進修格和 Worker 讀它（**進版控**，屬網站內容不是 `data/`）。
  格式 `themes[] → {id, name, desc, qs[]}`；每題 `{id, s 敘述, a 對或錯, why 解釋, term?, ex?}`。**新增或改題目後要給真人新手讀過**，改完要重新部署 Worker（`games/free-road/README.md`）。
- **入口**：各頁的導覽列與手機底部分頁「學習」；首頁「第一次來？照這三步走」（猜謎王 → 桌遊 → 合理價，用 `sv.quiz`／`sv.game` 同步標出做過的步驟）。舊版總覽頁的 `#newbie` 新手提示已移除（`sv.hint` 不再使用）。
- **遊戲入口**（頁面最上方，`games.js` 依 `games.json` 重畫；`learn.html` 先寫好第一個遊戲的同一份標記，沒有 JS 也看得到）：
  - 桌機（≥721px）：
    - 上方篩選列（有 JS 才顯示）：一排 tag 按鈕（「全部」＋各遊戲 `labels` 的聯集），右邊「類型」「時間（10 分鐘內／以上）」兩個下拉；都不符合時顯示「沒有符合條件的遊戲」。
    - 遊戲卡是 2:3 直式海報牆，依頁面寬度填滿（每欄至少 190px，1440 寬一排 6 張）。精選遊戲（`featured: true`，沒指定就第一個）是 2 欄 × 2 列的大卡，其他小卡自動填滿空位。
      小卡塞得進大卡旁邊兩列時，`games.js` 改成由上往下填（大卡右邊先排滿一欄兩張），不會留下半排空洞；篩選或改視窗寬度後重算。
    - 卡片滿版圖（`wide` ＞ `poster` ＞ 第一張 `shots` 裁中段 ＞ 文字版封面），下半部用遊戲主色壓暗，左下疊遊戲名、副標（hook、tag 各一行）、`labels`、類型・時間、開始玩。
    - 目前正式入口只有自由之路（使用者 12-27：產業鏈尋寶、猜謎王先改成 `show:false, dev:true`，只在 `learn.html?dev=1` 出現）；只剩一個遊戲時也用精選大卡。
    - 小卡平常只顯示遊戲名和類型・時間，海報露出大半（使用者 12-24：字把圖遮住）；滑鼠移上去或鍵盤選到時，副標、`labels`、開始玩才展開。精選大卡一律全顯示。樣式只在 `learn.html`，標記不變。
    - 滑鼠停 0.35 秒後只輪播 `shots`（封面不進輪播，移開才回到封面；橫的截圖完整放在上半部、背後模糊鋪滿；每張 1.8 秒、0.6 秒交叉淡入、慢慢放大 1→1.07、上方進度條），整張卡浮起 5px。
      截圖第一次懸停才下載。「減少動態」時不輪播、不放大。觸控裝置不觸發懸停。
  - 手機（≤720px）是紅果式：第一個遊戲整張直式海報（標題用網頁字壓在下方），其餘排成兩欄海報格。
  - `games.json`、`games.js`、`learn.html`、`poster/` 由「遊戲入口」session 維護（2026-12 起）；各遊戲 session 交素材後用訊息請它改。每筆欄位：
    `{id, href, name, hook?（手機海報上的大字，省略用 name）, tag（短句，18 字內）, desc?（約 60 字的遊戲說明，目前頁面沒有顯示，留給之後用）, labels（1～2 個 tag，篩選用）, kind, minutes?, players?, tone（深色主色）, poster?, wide?, shots[], show}`。`show:false` 不列出；再加 `dev:true` 就只在 `learn.html?dev=1` 出現（開發中試玩）。
  - 素材規格：`poster` 是 2:3、900×1350 webp，**圖上不放字**；`wide` 是 16:9、1440×810，選用；`shots` 是 16:9、1280×720，建議 4～6 張（真實遊戲畫面，涵蓋不同場景；也可放一張沒有介面的橫式主視覺），選用。
    檔案放在各遊戲自己的 `games/<遊戲>/web/promo/<id>/`（發布後是 `promo/<id>/…`）；自由之路、產業鏈尋寶的海報在網站本體的 `poster/free-road.webp`、`poster/chain-hunt.webp`；猜謎王的海報在遊戲自己的 `promo/night-quiz/poster.jpg`（使用者指定 jpg）。
  - 素材缺了會改用替代畫面：沒有 `poster` 時，畫一張文字版直式封面（遊戲名、量尺刻度）；沒有 `wide` 時，用海報模糊放大當底、清楚的海報置中；沒有 `shots` 時，懸停只浮起不輪播、不顯示進度條。
  - 精選區與封面一律用深色底（`--tone`），不隨淺色／深色主題切換。遊戲名會進襯線字子集（`build_fonts.py` 會掃 `games.json`）。
- **測試注意**：無頭瀏覽器沒有 WebGL，只會看到文字版；要驗 3D 需用有視窗的瀏覽器（browse `--headed`）。
- **面對面連線雛形 `p2p-lab.html`**（測試頁，2026-12；不掛連結、`noindex`、**刻意不進 `sw.js` 預快取**）：兩支手機互掃 QR code 交換 WebRTC 連線資訊後直連，不經過我們的伺服器，給之後的桌遊 1 對 1 對戰評估用。
  QR 只放重建 SDP 所需欄位（`P1,` 開頭，約 140 字元）；iPhone 用 `vendor/jsqr/jsQR-1.4.0.js` 掃描（`/vendor/` 走 cacheFirst，升級要換檔名），Android 用 `BarcodeDetector`。
  預設只連同一個區網；勾「允許跨網路連線」才用 Cloudflare 的 STUN（Cloudflare 會看到訪客的對外 IP）。頁上「自我測試」可在無頭瀏覽器驗證編碼與 QR 流程。

## 10-1. 入門文章（報導者式捲動故事，`read.html`＋`read-*.html`）

給新手的短篇教學：每篇約 300 字、2～3 分鐘，往下捲時旁邊固定的圖跟著變，最後用網站的真實股票資料舉例。
- **檔案**：目錄 `read.html`；每篇一頁 `read-<slug>.html`（放根目錄，資源路徑和其他頁一樣）；共用框架 `read.js`＋`read.css`；文章卡樣式 `.ac` 在 `style.css`。
- **清單只有一份**：`articles.js`（id、季、首發日期、標題、簡介），首頁頭條與文章卡、延伸閱讀都讀它。首頁頭條＝第一篇還沒讀的，全部讀過就是最新一篇；專業模式不顯示。目錄的卡片另外寫在 `read.html`（沒有 JS 也看得到，山雀推薦文章也讀它）。
- **banner**：`web/static/banner/<slug>.svg`（1200×675、不放字），由 `node scripts/build_banners.mjs` 產生，山雀直接取 `mascot.js` 的畫法，改了鳥要重跑。首頁、目錄、文章開頭、延伸閱讀用同一張。
- **blog 開頭**：`.rd-head`（全部文章 → 標籤 → 標題 → 日期 → 一句開場）→ `.rd-banner`。分享鈕與「延伸閱讀」由 `read.js` 產生。滿版場景的文章沒有靜態 banner（只放在 `<noscript>`），場景一開始裁成 banner 大小（CSS `--e` 0），頁首捲出畫面時放大到滿版（`rd:progress` 的 `detail.e`）。
- **新增一篇**：`articles.js` 一行、`read.html` 一張卡、`build_banners.mjs` 一個場景、`sw.js` 的 `precache()`、分享圖。
- **每篇的格式**：blog 開頭與 banner → 捲動段落 5～6 段（每段兩句、40 字內）→（少數幾篇）動手：按一下就有結果才放 → 真實例子 → 小測驗（三選一）→ 下一篇預告。
- **標記**：`<main class="rd" data-id="<slug>">`；捲動段落 `.rd-step`，段落要給圖的參數放在 `data-*`（例如第 1 篇的 `data-n` 年數、`data-hl` 強調哪一層、`data-note` 圖下說明）；
  `read.js` 依捲到的段落發 `rd:step` 事件（`detail.el` 是那一段），各篇頁內的 `<script>` 自己畫圖（SVG）。小測驗 `.rd-quiz`，正解按鈕加 `data-ok="1"`。
- **回目錄與上一篇**：每篇開頭 `.rd-back`（`read.html#s<季>`）、結尾 `.rd-nav`（上一篇＋全部入門文章），都寫在 HTML；讀到一半右上角的「目錄」按鈕由 `read.js` 產生。新篇要照樣放，並把上一篇填對。
- **讀過**：捲到 `.rd-after` 就記在 `localStorage` 的 `sv.read`（`{ slug: 時間 }`），目錄頁標「讀過了」。
- **真實例子**：股價類從 `data/history/<代號>.json` 現算（`prices` 每週一筆 `[日期, 收盤, 高, 低]`），資料每天更新，例子跟著變。一律註明「只算股價、不含股利，不構成投資建議」，並提醒倖存者偏誤（網站追蹤的都是活下來的公司）。總經類讀 `data/events.json`（例如第 2 篇取最近一次有「年增」的 CPI，和下一次公布日）。
- **動態**：圖的放大縮小用整組 `transform`（不重畫）；「減少動態」時（`SVRead.still()`）不跑過場。沒有 JS 時不顯示圖，文字照常全部可讀。
- **顏色**：只用墨色與黃銅色，不借估值／漲跌／品質的語意色。
- **分享圖**：每篇一張 1200×630 `og-read-<slug>.png`：上面 172px 放標題，下面裁 banner（用 Playwright 截圖產生）。
- **上線流程**：第 1 篇讀過確認後格式已定；之後的新篇直接接上目錄、首頁與上一篇結尾，但先帶 `noindex`，使用者與真人新手用手機讀過、確認看得懂才拿掉。
- **選版型**：先看 `docs/article-styles.md`（報導者六篇的做法、各自適合什麼內容、我們試過的教訓）。`.rd-flow`／`.rd-art`／`.rd-open`（`read.css`）與 `SVStory.scrub()`／`perch()`（`story.js`）是「插圖穿插繞文」的元件，目前沒有文章使用，留給有合適題材的文章。
- **滿版場景（第 1 篇〈複利〉、第 2 篇〈通膨〉；其他篇還是左文右圖）**：
  - 共用工具 `story.js`（第 2 篇起用；載入順序 `read.js` → `mascot.js` → `story.js` → 該篇 script）：停留節奏 `hold(u, 段數)`、段落間內插 `at()`、山雀 `actor()`、山 `hill()`、小測驗旁的山雀 `quizPal()`。卡片小圖用 `.st-g`、結尾的山雀用 `.nx-pal`（在 `read.css`）。
  - 版面：`<section class="rd-sc full">`，每段 `.rd-step[data-side="l|c|r"]` 決定文字在左／中／右；手機場景固定在上半部、文字在下面。**同一篇固定一邊（全 l 或全 r），主角位置、鏡頭遠近、地面高度都不動，只有內容變；只有最後的重點用 `c`**（文字黏在下方，圖移到中間）。照《報導者》「衛星圖看六輕」的做法：文字全程在同一欄、地圖不動，置中只用在開場和收尾；每段換邊會覺得晃（使用者回饋）。不同篇可以選不同邊。捲動區後的卡片單欄置中（`.rd-after.zig` 只加大間距）。
  - 連動：`read.js` 發 `rd:progress`（`detail.u` 連續段落位置，0＝開場、1＝第一段停在閱讀位置）。場景自己畫，在整數附近停住、中間才移動（`hold()`）；「減少動態」時取整數，每段一張定格。換視窗大小要重算（`ResizeObserver`）。
  - 山雀：`mascot.js` 要放在文章 script 前面，`SVBird.actor()` 產生一隻（跟設定同種），`SVBird.play(a, "joy", ms)` 播動作，`push`／`go`／`fly` 是故事用的姿勢，`SVBird.away(true)` 讓右下角那隻離開，畫面上不同時有兩隻在走動。
  - 圖要誠實：雪球三圈的「面積」＝本金／本金的利息／利息的利息；只有第 2 年那圈太薄，至少畫 2px。便當堆一盒＝10 個便當，高度＝買得到的數量，山雀腳下的高度跟著同一個數字。
- 系列規劃：每季 6 篇。第一季「錢怎麼會長大」（複利、通膨、分散、定期定額、抱著 vs 進出、緊急預備金）；第二季「看懂股價貴不貴」（股票是一小塊公司、EPS、本益比、殖利率與股利、成長、合理價量尺），還沒寫的篇在 `read.html` 標「即將推出」；之後「看懂財經新聞」。
- **「欸，這是什麼意思？」系列**（`articles.js` 的季別 3，`read.html#s3`，2026-12-29 起；使用者定調：從只會存銀行的大學生會冒出的問題出發，不要像準備理財考試）：
  - 標題就是他心裡那句問題，專有名詞在故事後段才出現，一篇只教一個；目錄卡片的標籤放那個名詞。每篇獨立、不編號、沒有篇數上限。
  - 捲動場景 5～6 段（2027-01-02 改：使用者覺得捲動越來越短、下面卡片越來越多；**查到的重點先放進捲動演出來，不要往下加卡片**，下面最多 2 張）→ 一張真實數字卡（附出處與日期）→「現在就能做」一件小事 → 接到相關文章。**不放小測驗、不放動手試試**。
  - 台灣生活類數字（利率、手續費）網站沒有自動資料，查官方或新聞來源後寫死在 HTML，一定要附日期與連結；活動類例子用虛構數字並註明「舉例」，不指名銀行。**講到容易吃虧的收費方式時，不放店家名稱、連結、型號或真實售價**（使用者 2027-01-01 定：會像在說陷阱是那家店的），出處只放法規、政府、交易所或新聞。公司砍股利、出事這類負面例子也寫「A 公司」。2027-01-01 全部文章檢查過一次；中性的股價紀錄、正面例子、官方資料可以寫名字。內文寫「2026 年」不寫「今年」，跨年才不會錯。
  - 已上線：年利率（`rate`）、循環利息（`minpay`）、ETF（`etf`）、零股（`oddlot`）、匯率（`fx`）、勞保（`pay`，2027 年費率與最低工資寫死，每年 1 月要更新）、總費用年百分率（`install`，使用者說先不開放搜尋）、信用紀錄（`credit`）、假投資詐騙（`scam`，11 月統計寫死）、升息（`hike`，2026-12 的利率寫死）。備選題目已用完，等使用者提供新問題。
- **關鍵字小卡與反向連結**（像 Obsidian 的雙向連結，2026-12-30 起，全部文章都開）：
  - 關鍵字表 `scripts/terms.json`：`id`、`t` 名稱、`m` 內文裡的寫法（長的優先）、`one` 一句白話、`main` 主要講它的文章（沒有就 null）、`nb: true` 太常見的詞（股票、利息）不列進反向連結。
  - `node scripts/build_links.mjs` 掃所有 `read-*.html`，產生 `links-data.js`（關鍵字、哪篇提到、反向連結那句話）。**新增或改寫文章、改關鍵字表後都要重跑**，產出一起 commit。小字註腳不算提到。
  - 啟用：`<main class="rd" data-links="4">`（數字＝最多標幾個字，短篇 4、深入篇 8），並在 `read.js` 後面載入 `links-data.js`、`links.js`。每個詞只標第一次；捲動故事只標最後一段；自己這篇在講的詞不標；有 `id` 的動態文字與連結裡不標。
  - 手機小卡從下面滑出，桌機出現在字旁邊；Esc 或點外面關閉，焦點回到原本的字。反向連結放在「延伸閱讀」前面，最多 5 篇。
  - 關係圖先不做：文章超過 30 篇再考慮。
- **捲動節奏（2026-12-31 改）**：文字卡像一疊卡片，每張從下面滑上來、停住等圖演完，下一張再**疊在它上面**；舊卡留在原地露出一點上緣，不往上推走（使用者指定）。原則：畫面上隨時有一段完整的字；圖連續不動不超過約 500px。
  - `read.css`：`.rd-step` 是 `position: sticky`，`top`＝停的位置、`margin-top`＝每張的間隔（要調停留長短就改這個：手機 92svh、桌機 140vh）。`read.js` 讀這兩個值算進度，不用另外改。
  - `read.js`：`--ch` 讓每張一樣高，疊起來才蓋得住；`--p` 是卡片底部的進度線；桌機收尾時旁邊那疊先淡出，鏡頭才移到中間。
  - 收尾沒有大動作的文章，最後一段加 `data-short`（目前 EPS、零股）。
- **深入篇「認真讀」**（`articles.js` 季別 4、`read.html#s4`，檔名 `read-<短篇>-deep.html`）：接在短篇結尾的 `.rd-deepl` 卡後面，約 5 分鐘。版型 `.rd-data rd-deep`：小標（寫成結論）、段落、同款 `figure`、「這些數字沒有告訴你的事」、出處 `.rd-src`。
  - 已上線：compound、inflation、etf、dca（可搜尋）；hold、emergency、minpay（可搜尋）；pe、yield、growth、ruler（可搜尋）。資料來源：Shiller（本益比）、Kenneth French（殖利率分組，含已下市公司）、SEC XBRL frames（營收）、`engine.js` 逐月重算（量尺，只給當時已公布的資料）。**量尺回測要注意**：個股頁的歷史合理價線用整段資料的倍數中位數，會偷看未來，不可直接拿來當回測（圖下方 `#hind` 有一句說明，只在綜合與倍數類方法顯示）；比較兩種算法時日期要一樣。卡債試算的每月金額不可低於當期最低應繳（10 萬第一期約 6,250 元）；主計總處的「平均失業週數」是還在找工作的人已經找了多久，不是找到工作要花的時間。
  - 數據算好寫死並註明查詢日期，內文與圖用同一組；一定要寫反面與限制。已上線：`compound`、`inflation`、`etf`、`dca`。圖用 `deep.js` 的 `SVDeep`（長條、線、最差～最好範圍）；`compound-deep` 是第一篇，圖寫在頁內。
  - 資料來源備忘：物價＝主計總處 `cpispl.xls`（到 2024 年中）＋IMF datamapper；存款利率＝央行 `A13Rate.csv`；0050 在 Yahoo 的 2014 年以前還原股價有錯（分割沒調整），不要用。
- 公司規模類的真實例子（第二季起）：市值＝`prices` 最後一筆收盤 × `quarters` 最後一季的 `shares`；EPS、淨利也從 `quarters` 取。
- 新篇要在 `settings.js` 前面加 `<script src="mascot.js"></script>`（山雀小幫手，見 10-2）。

## 10-2. 吉祥物「山雀小幫手」（`mascot.js`）

右下角的小鳥（手機在底部分頁列上方）。只放主網站頁面：首頁、合理價、個股、行事曆、隱私、入門目錄與文章，各頁在 `settings.js` 前面載入 `mascot.js`；學習頁與遊戲頁不載入（屬於其他 session）。
- **鳥種**：銀喉長尾山雀（`shimaenaga`，預設）、白頰山雀（`shijukara`）、赤腹山雀（`yamagara`）、不顯示（`off`），存 `localStorage` 的 `sv.bird`。設定面板的「山雀小幫手」只在 `<html data-bird>` 有值時出現（`mascot.js` 會設），改了發 `sv:bird` 事件。
- **畫法**：三種鳥共用一個輪廓（`BODY`，頭窄肚子寬的雞蛋形，微微側身朝左），平塗、沒有外框線、點點眼，只換花色（`PAL`）。部位：`.bd` 整隻（歪頭、前傾）、`.br` 身體（呼吸）、`.wl`/`.wr` 翅膀、`.l1`/`.l2` 腳、`.f1` 平常的臉（`.e` 眨眼）、`.f2` 說話時瞇眼張嘴的臉（`.joy`）。造型是自己畫的，不要描圖庫或現有角色。鳥用自然色，不借估值／漲跌／品質色。樣式寫在 `mascot.js` 裡（`#svb-css`），不動 `style.css`。
- **互動**：點一下說一句話，四種隨機（不連續重複）：白話小知識（`GLOSSARY` 的 `one`，點「看完整說明」開名詞抽屜；入門文章頁沒載 `glossary.js`，需要時才載入）、推薦一篇還沒讀的入門文章（讀 `read.html` 的 `.rl-list a[data-id]` 對照 `sv.read`）、啾、依頁面說話（`PAGE`，用 `<body>` 的 `pg-*` class 判斷）。
- **拖曳**：放開就停在原地（`free`）；碰到左右邊緣 6px 內放開，會被吸過去（`suck()`：拉長、加速衝出邊緣再彈回）躲著只露出臉（`hide`），點一下探出來，拖出來就停在新位置。狀態存 `sv.mascot`（`{ m, x, y, s }`，位置存視窗比例；舊格式 `{ h, y }` 視為躲在右邊），換頁與改視窗大小後照樣擺回去。躲的高度限制在頁首（70px）以下、手機分頁列以上。臉永遠朝頁面中間（左半邊時翻面），泡泡依位置放上／下、靠左／右。
- **沒人理時的小動作**：每隔 4～8 秒從洗好的牌（`DECK`）抽一個：散步（走一小段再走回原位，用 WAAPI `translate`，不改存的位置）、東張西望、啄地、伸展翅膀、抖毛、打瞌睡；躲著時只有探頭和張望。說話、按住、拖曳、分頁在背景時不播，滑鼠移到牠身上時散步會先站住；「減少動態」時全部不播。加新動作：在 `ACTS` 寫長度、`DECK` 加名字、寫同名 class 的 CSS。
- **移動動畫**：先量位置、換位置、再用 `transform` 從舊位置跑過去（FLIP），跑步時腳交替、身體上下跳；往右跑時整隻鳥翻面。「減少動態」時直接到位，沒有眨眼、跑步、拍翅。列印不顯示。
- **鍵盤**：鳥是 `<button>`；Enter／空白鍵坐著時說話、躲著時回來；Esc 關泡泡。

## 11. 桌遊「自由之路」

已搬到 `games/free-road/README.md`（遊戲說明、規則、畫面、平衡）。新增遊戲的慣例見 `games/README.md`。

## 12. 後端（Cloudflare）

已搬到 `games/free-road/README.md`「後端」。

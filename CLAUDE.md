# stock-valuation 專案指引

網站「理財白話文」（美股合理價、市場大事、理財入門；主要對象是新手）：Python／Node 腳本每天產生 `data/*.json`，`web/static/` 純靜態網頁在瀏覽器計算，發布到 GitHub Pages
（https://vagrantpi.github.io/stock-valuation/ ）。完整開發文件：**`docs/development.md`**（動手前先讀相關章節）。

## ⚠ 資料有快取（改成即時股價前必讀）

資料目前**一天只更新一次**，所以做了積極快取：資料網址帶發布版本號（三頁 `<head>` 的 `window.SV_Q`），
service worker（`web/static/sw.js`）對帶 `?v=` 的請求 **cache-first**，安裝時還會**預先快取所有資料**。
若要改成即時／盤中股價，不處理快取的話**頁面整天不會動**。必改清單在 `docs/development.md` 第 3 節「改成即時／盤中股價時必做」：
- 即時資料不可帶 `SV_Q`、不可進 `precache()`、在 `sw.js` 改 network-first
- 更新畫面上的「收盤，非即時」標記與更新頻率說明（`overview.js` `#asof`、`app.js`、`settings.js` 頁尾、README）

## 硬規則

- `web/static/engine.js` 前後端共用（`build_summary.mjs` 用 Node vm 執行），不可用瀏覽器專屬 API。
  改到計算或資料流程時，用 `docs/development.md` 第 8 節的 baseline 比對確認四檔估值數字不變（或說明為何變）。
- 顏色語意不混用：估值 `.pos/.mid/.neg`（藍／沙／橙）、股價漲跌 `.up/.down`（隨設定）、品質 `.ok/.so/.bad`。
- 網頁一律用相對路徑讀 `data/`；本機伺服器 `web/server.py` 的 `/data/` 是白名單。
- `data/` 不進版控（`data/macro_dates.json` 除外）；發布只透過 `scripts/publish_pages.sh`（會替換 `__V__` 版本號）。
- 新增 JS 檔／頁面時，記得加進 `sw.js` 的 `precache()` 清單，並在三種寬度（390／768／1440）檢查版面。
- **文章寫完一定要用 `humanizer-zh` skill 掃過一次才能發布**（使用者 2026-12-29 定）：新文章和改寫過的文章都算，範圍包含內文、圖說、小測驗、標題、摘要與分享描述。
  成稿用繁體與台灣說法（skill 的例句是簡體）；數字、假設、「不構成投資建議」與資料日期不可被改掉或刪掉。檢查重點見 `docs/article-styles.md`「文案檢查」。
  skill 裝在 `~/.claude/skills/humanizer-zh/`；如果沒有這個 skill，照「文案檢查」逐項看，並告訴使用者。
- 網站會分享給別人：資料時效標記與「不構成投資建議」不可拿掉，且維持紅色警示樣式（`--alert`）。
- SEC／yfinance 請求維持既有 User-Agent 與節流，不偽裝 UA。
- three.js 只在自由之路（`game.html`）、產業鏈尋寶（`hunt.html`）載入：three 不進 `sw.js` 預快取、要等頁面載完才抓；必須保留按鈕／鍵盤操作與無 WebGL 的退路（文字版或平面版）。
  題庫 `web/static/learn/questions.json` 改動後要給真人新手讀過（細節見 `docs/development.md` 第 10 節）；自由之路的 Worker 也用這份題庫，改完要重新部署（`games/free-road/README.md`）。
- 遊戲放在 `games/<名稱>/`（monorepo，慣例見 `games/README.md`）：每個遊戲的 `web/` 發布時合併到網站根目錄，**檔名不可和 `web/static/` 或其他遊戲重複**（`publish_pages.sh` 會擋）。
  動到某個遊戲前先讀它的 `README.md` 與 `CLAUDE.md`（自由之路：`games/free-road/`）。
- **開發中的遊戲用 `?dev=1` 試玩**（使用者 2026-12-24 定）：驗證通過就合併到 `main` 並發布到正式站，讓使用者直接在線上測。
  - `web/static/games.json` 設 `"show": false, "dev": true`：平常不顯示，學習頁網址加 `?dev=1`（`learn.html?dev=1`）才出現入口。
  - 這只是藏入口，不是權限：知道遊戲網址的人仍打得開。頁面要帶 `noindex`、標「試玩版」，不加進 `sw.js` 預快取，不放機密。
  - 使用者說正式上線時，才改成 `"show": true` 並拿掉 `dev`、`noindex`、「試玩版」，再加進預快取。

## 常用指令

```bash
.venv/bin/python scripts/build_history.py     # 財報＋股價 → data/history/
.venv/bin/python scripts/build_logos.py       # 公司 logo → data/logos/（只補缺的）
node scripts/build_summary.mjs                # 總覽 → data/summary.json
.venv/bin/python scripts/build_events.py      # 行事曆 → data/events.json
scripts/publish_pages.sh                      # 發布到 gh-pages
launchctl kickstart -k gui/$(id -u)/com.stockval.web   # 重啟本機伺服器（127.0.0.1:8788）
```

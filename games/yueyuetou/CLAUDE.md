# 月月投：硬規則

本檔路徑都相對於 `games/yueyuetou/`。動手前先讀 `SPEC.md` 相關段落與 `TODO.md`。

- 規則有疑問以 `SPEC.md` 為準；改規則先改 `SPEC.md`。
- 規則只寫在 `web/yue-rules.js`、解題只寫在 `web/yue-solver.js`：純計算、不碰 DOM。改了要跑 `node --test games/yueyuetou/scripts/rules.test.mjs`（repo 根目錄）。
- `web/yue/*.json` 由 `scripts/build_data.mjs` 從 `design/` 的定稿轉出，**不要手改、不要改寫文字**；文字有錯先跟使用者確認，改定稿再重轉。改完跑 `scripts/check_data.mjs`。
- `design/` 是使用者提供的定稿（含法務筆記），不進版控。
- 檔名一律用 `yue` 前綴（`yue.html`、`yue-*.js`、`yue/`）。試玩期間不加進 `web/static/sw.js` 的預快取，正式上線時才加。
- 每個拖曳都要有「點選再點目標」的替代，鍵盤也要能操作。
- 畫面、程式註解、宣傳都不寫原版桌遊的商標或中文俗名；牌面不模仿原版（不畫笑臉、不用彩色數字）。
- 四個公會的規則與文案要完全對稱，不能讓人覺得在推薦某個產業。
- 金幣只是牌名與劇情，**不能做成跨局累積、隨輸贏增減的餘額**（遊戲分級風險）。
- 短版聲明常駐、紅色警示樣式不可拿掉；首次進入要先按「我了解」。
- 試玩期間頁面維持 `noindex`、標「試玩版」，入口只在 `learn.html?dev=1`（`games.json` 的 `dev: true`）；正式上線由使用者決定（律師、分級、商標、審題都還沒完成）。
- 收尾前跑 `scripts/smoke.mjs`，並看 360×640、375×548、390、768、1440 的截圖。

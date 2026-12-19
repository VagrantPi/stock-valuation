# 產業鏈尋寶：硬規則

本檔路徑都相對於 `games/chain-hunt/`。動手前先讀 `SPEC.md` 相關段落與 `TODO.md`；**不要重讀整份設計文件**，需要原文時查 `design/source-*.md`。

- 規則有疑問以 `SPEC.md` 為準；改規則先改 `SPEC.md`。
- 規則只寫在 `web/hunt-rules.js`：純計算、不碰 DOM。改了要跑單元測試；改到數值或 AI 要跑 `scripts/sim.mjs`。
- 改 `web/hunt/*.json` 後跑 `node games/chain-hunt/scripts/check_data.mjs`（repo 根目錄）。
- 檔名一律用 `hunt` 前綴（`hunt.html`、`hunt-*.js`、`hunt/`），不可和 `web/static/` 或其他遊戲撞名。
- 遊戲畫面只顯示諧音名；真實公司名與代號只放在圖鑑頁。
- 題目只考不常變的事實：不寫股價、本益比、營收、排名、客戶名、買賣建議。
- 主畫面要有短版聲明「教育用途，不構成投資建議；公司名稱為諧音改編」加 ⓘ，不可拿掉。
- 入口：學習頁（`web/static/learn.html`）的「產業鏈尋寶」卡片；首頁新手三步不加。已正式上線（使用者 12-19 決定跳過律師審閱），頁面不設 `noindex`。
- 每個階段結束：更新 `TODO.md`、commit 一次。

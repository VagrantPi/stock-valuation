# 渡鴉的預言：硬規則

本檔路徑都相對於 `games/raven/`。動手前先讀 `SPEC.md` 與 `TODO.md`；準備檔在 `design/prep-blackswan/`（不進版控，內含法務筆記，**不可 commit**）。

- **還沒正式上線**：律師、商標檢索、金融與神話審稿都還沒做。目前照根目錄 `CLAUDE.md` 的 `?dev=1` 規則放線上試玩（入口 `learn.html?dev=1`），頁面維持 `noindex` 與「試玩版」；使用者說正式上線才拿掉。
- 規則有疑問以 `SPEC.md` 為準；改規則先改 `SPEC.md`。
- **塔防版（`raven-td*`）是現在的方向**：規則與數值只在 `web/raven-td-rules.js`，改了要跑 `td.test.mjs` 和 `td-sim.mjs`（七項門檻都要過）。新句子放 `raven-td.js` 的 `W`、`lesson()`。建築是「拉住、修好」意外，不射擊、不寫「擊敗」。桌面（≥1000px）和手機是兩套配置，改畫面兩邊都要看圖：手機 360／390，桌面 1000×700／1440／1920。下面幾條的數值與文案規則是舊版的。
- 規則只寫在 `web/raven-rules.js`：純計算、不碰 DOM。改了要跑 `rules.test.mjs`；動到數值或時序再跑 `sim.mjs`。
- 數值只改 `web/raven/config.json`；保費不要往下調（第 5 關「全保險存錢」會贏過平衡）。
- 文案來源是準備檔 04、14，經 `scripts/build_data.py` 產生 `copy.json`，不要直接改 `copy.json`。自己新寫的句子只放在 `web/raven.js` 的 `DRAFT`，並列進 `TODO.md` 等使用者審。
- 檔名一律用 `raven` 前綴，不可和 `web/static/` 或其他遊戲撞名；存檔 key 是 `sv.raven`。
- 「教育用途，不構成投資或保險建議」常駐，紅色樣式不可拿掉。
- 觸控按鈕至少 44px；每階段在 360×640、375×667、390、768、1440 看截圖。

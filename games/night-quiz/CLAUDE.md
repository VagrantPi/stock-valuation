# 深夜股海猜謎王：硬規則

本檔路徑都相對於 `games/night-quiz/`。動手前先讀 `SPEC.md` 相關段落與 `TODO.md`。

- 規則有疑問以 `SPEC.md` 為準；改規則先改 `SPEC.md`。
- 規則只寫在 `web/quiz-rules.js`：純計算、不碰 DOM。改了要跑 `node --test games/night-quiz/scripts/rules.test.mjs`。
- 改 `web/quiz/*.json` 後跑 `node games/night-quiz/scripts/check_data.mjs`（repo 根目錄）。
- 換或新增 `web/quiz/img/` 的圖後跑 `node games/night-quiz/scripts/build_art.mjs` 更新清單（網址帶雜湊才會重抓；`check_data` 會擋）。背景 jpg 品質約 45、立繪去背用 webp。
  立繪一律 600×624，用「臉的面積」對齊（使用者 2026-12-30 選定，比過臉寬、眼距）：露出的臉部膚色面積人約 14000px²、喵董約 28000px²，臉的重心放在 (300, 240)；瀏海和轉頭會讓面積失真，最後並排看再微調（目前梭哈哥 ×1.06、恐慌姐 ×0.94）。分享卡用的 `*-clear`、`miao-calm`、`me-rookie` 也照同一標準。
  圖片由 `quiz.js` 分章預載（開場包有進度條、標題後背景預載、每章開頭 `ready()` 把關），新增會用到圖的劇情或關卡欄位時，記得加進 `chapterArt()`。
- 每階段收尾前跑 `scripts/smoke.mjs`（至少 390 寬），並在 360×640、390、768、1440 四種寬度看截圖。
  電腦版（≥1000px）是另一套版面（直式 9:16 舞台＋右 420px 操作欄整組置中、兩側模糊背景，`quiz.html` 最後的 `@media (min-width: 1000px)`，JS 用 `WIDE` 判斷），動到版面要兩邊都看。
- 檔名一律用 `quiz` 前綴（`quiz.html`、`quiz-*.js`、`quiz/`），不可和 `web/static/` 或其他遊戲撞名。新檔要加進 `web/static/sw.js` 的 `precache()`。
- 題目與台詞以 Claude Docs 提案文件為來源；不要自己改寫題目，有錯先跟使用者確認。
  例外（使用者 2026-12-25 定）：加長的劇情、關卡開場小劇情、答題反應台詞（`config.json` 的 `react`）可以由 Claude 撰寫直接上線；題目、解說仍以提案文件為準。
- 「遊戲內容僅供學習，非投資建議」短版常駐（標題、每章結算），完整版首次開始前全螢幕出現一次、設定頁常駐；照 SPEC 的聲明位置表擺，紅色樣式不可拿掉。
- 金色只給「錢」和「喵董」用；按鈕高度至少 56px，放在畫面下半部。
- 不用真實個股舉例或報價（避免報明牌）；喵董提到具體股票或指數時要帶短版聲明。
- 已上線（2026-12-20 拿掉 `noindex`，學習頁入口卡取代了「理財入門練習」）。
  `web/static/learn/questions.json` 要留著：自由之路的進修格和 Worker 還在用。

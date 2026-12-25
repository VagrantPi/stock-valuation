# 深夜股海猜謎王

日式文字風的金融猜謎闖關：6 章、30 關、160 題，每題都有倒數。招財貓主持人喵董帶路，依序打敗五位代表新手陷阱的頭目。
已取代學習頁原本的「理財入門練習」（15 題是非滑卡）；首頁「第 1 步」也指向這裡。

- 規則與數值：**`SPEC.md`**（使用者給的 Spec 原文＋實作補充）
- 進度與待辦：**`TODO.md`**

## 檔案地圖

```
SPEC.md                  規格（規則以此為準）
TODO.md                  分階段進度與待辦
ART-PROMPTS.md           生圖 prompt 總表（已接好統一風格前綴）與交件規格
web/quiz.html            頁面與全部樣式（斜切、黑邊錯位陰影、網點）
web/quiz.js              畫面流程：標題 → 首次聲明 → 劇情 → 章節卡 → 關卡 → 結算；倒數、道具列、音效、存檔（localStorage 的 sv.quiz）
web/quiz-ui.js           題型元件（是非、三選一、四選一、配對、反駁戰…），每個回傳 Promise<{ ok, timeout }>
web/quiz-share.js        分享卡（canvas 畫 1080×1080／1200×630 PNG）
web/quiz-rules.js        規則（純計算，瀏覽器與測試共用）：本金、補底、道具、連擊、Boss 血量、稱號
web/quiz/config.json     規則數值、角色表、章節清單、聲明文字
web/quiz/story.json      主線劇情（序章、過場、尾聲）
web/quiz/ch1.json…       各章題庫與每關開場／結尾對話（ch1～ch6）
web/quiz/kline.json      走勢時光機的資料（S&P 500 日線，畫面上只畫收盤價折線；由 scripts/build_kline.py 產生）
web/quiz/img/            角色立繪與背景（正式美術是 jpg／webp，還沒交的角色用 scripts/placeholders.mjs 產生的佔位 svg）
web/quiz/img/manifest.json 圖片清單（雜湊＋大小），遊戲靠它帶 ?h= 讓瀏覽器永久快取、算載入進度；由 scripts/build_art.mjs 產生
scripts/rules.test.mjs   規則單元測試
scripts/check_data.mjs   資料檢查：題數對 SPEC、答案在選項內、說話的人在角色表、圖檔存在
scripts/smoke.mjs        冒煙測試：Playwright 自動打完已上線的章節（含一次本金歸零、一次 Boss 落敗）
scripts/placeholders.mjs 產生佔位圖
scripts/build_art.mjs    產生圖片清單 manifest.json（換圖後必跑，check_data 會擋）
scripts/og.mjs           用 quiz-share.js 畫連結預覽圖 web/quiz/og.png（先開本機伺服器）
web/quiz/og.png          連結預覽圖 1200×630
web/promo/night-quiz/    學習頁入口截圖（16:9）
scripts/build_kline.py   抓 S&P 500 日線產生 kline.json（.venv/bin/python 執行，走 yfinance）
```

`web/` 發布時合併到網站根目錄，所以網址是 `quiz.html`、資料是 `quiz/ch1.json`。本遊戲的檔名一律用 `quiz` 前綴。

## 常用指令（repo 根目錄）

```bash
node --test games/night-quiz/scripts/rules.test.mjs   # 改完規則必跑
node games/night-quiz/scripts/check_data.mjs          # 改完 quiz/*.json 必跑
node games/night-quiz/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]   # 需要 playwright 套件（本機可用 NODE_PATH 指到已安裝的位置）
node games/night-quiz/scripts/placeholders.mjs        # 重新產生佔位圖（會覆蓋同名檔）
```

本機試玩：http://127.0.0.1:8788/quiz.html（新增檔案後伺服器要重啟：`launchctl kickstart -k gui/$(id -u)/com.stockval.web`）。

## 資料來源

`web/quiz/*.json` 從 Claude Docs「股價猜謎遊戲：故事方向與關卡設計提案」各章劇本與「主線劇情」分頁轉出（勘誤表已併入文件）。
之後以本資料夾的 JSON 為準，改了再回頭更新文件。

## 美術與音效

- 角色、背景目前是 `scripts/placeholders.mjs` 產生的斜切色塊與剪影（身上一個識別字）。
- 正式生圖照 SPEC「美術與 UI」的統一風格前綴。做好後直接換掉 `web/quiz/img/` 裡同名的檔案；改用 `.webp` 的話，`quiz.js` 的 `setBg`、`portrait` 副檔名要一起改。
- 音效目前由 Web Audio 即時合成（`quiz.js` 的 `sfx`）。正式素材照 SPEC「音訊」下載，放在 `web/quiz/sfx`、`web/quiz/bgm`，並把出處寫進設定頁「素材」。

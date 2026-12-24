# 產業鏈尋寶

台股版「能力圈投資人」：拿產業研究點、買公司累積永久折扣，越懂一個產業越省力。買二、三級公司前要答對一題。
規則與數值看 **`SPEC.md`**；進度與待辦看 **`TODO.md`**。

## 檔案地圖

```
SPEC.md                 規格（實作用濃縮版，規則以此為準）
TODO.md                 分階段進度與內容待辦
design/source-*.md      設計文件全文的本機副本（不進 git；原文件在 Claude Docs）
web/hunt/config.json    規則數值、成就、產業新聞文案
web/hunt/cards.json     54 家公司：分數、成本、小卡（真實名只給圖鑑用）
web/hunt/questions.json 60 題（二、三級每家 2 題）
web/hunt/terms.json     30 張名詞卡
web/hunt/tutorial.json  新手教學局：固定牌序、劇本、教學題
web/hunt/bgm/*.m4a      配樂（CC0，來源與授權見 web/hunt/CREDITS.md）
web/og-hunt.png         分享預覽圖（1200×630），由 scripts/og.html 截圖產生
web/hunt.html           頁面（版面與樣式）
web/hunt.js             畫面流程：計時、答題、彈窗、存檔（localStorage 的 sv.hunt）
web/hunt-rules.js       規則（純計算；瀏覽器、模擬、機器人共用）
web/hunt-3d.js          3D 桌面（three.js）：只負責畫，DOM 卡片照常排版接點擊（透明），沒有 WebGL／減少動態／選單選平面時不載入
web/hunt-ai.js          電腦玩家：一般貪心、用心玩家（模擬與對戰機器人用）
scripts/rules.test.mjs  規則單元測試
scripts/sim.mjs         單人模擬，和 SPEC §9 基準比
scripts/duel.mjs        對戰模擬（玩家策略 × 三種機器人），和 SPEC §9 對戰表比
scripts/check_data.mjs  資料檢查
scripts/og.html         分享預覽圖模板（改了要重截 web/og-hunt.png）
```

`web/` 發布時合併到網站根目錄，所以資料網址是 `hunt/cards.json`；本遊戲的檔名一律用 `hunt` 前綴。

本機試玩：http://127.0.0.1:8788/hunt.html（新增檔案後伺服器要重啟：`launchctl kickstart -k gui/$(id -u)/com.stockval.web`）。

## 常用指令（repo 根目錄）

```bash
node games/chain-hunt/scripts/check_data.mjs   # 改完資料檔必跑
node --test games/chain-hunt/scripts/rules.test.mjs  # 改完規則必跑
node games/chain-hunt/scripts/sim.mjs [局數]     # 平衡檢查，預設每格 3000 局（約 1 分鐘）
node games/chain-hunt/scripts/duel.mjs [局數]    # 對戰勝率，預設每組 2000 局（約 20 秒）
# 分享預覽圖：用 Playwright 開 scripts/og.html（1200×630 視窗）截圖存成 web/og-hunt.png（模板會讀 web/static/poster/chain-hunt.webp）
```

## 資料來源

`web/hunt/*.json` 從設計文件「寶石引擎機制的金融主題包裝提案」（2026-12-18 版）轉出：卡表取自「完整內容」第 1.3 節，
小卡與題目取自第 4 項，名詞卡、成就與新聞文案取自第 6 項。之後以本資料夾的 JSON 為準，改了再回頭更新文件。

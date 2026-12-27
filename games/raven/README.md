# 渡鴉的預言

北歐神話風的單人小塔防，四章四十關、九種建築加完整故事，教緊急預備金、投資、保險、通膨、借貸、費用、詐騙、退休、收入不穩、租屋買屋和長年不景氣。**開發中**：線上試玩入口是 `learn.html?dev=1`，平常不顯示。

## 檔案

```
SPEC.md                  規則定案（有疑問以它為準）
CLAUDE.md  TODO.md       硬規則、待辦與待審文案
web/raven-td.html        頁面與樣式
web/raven-td.js          流程：封面 → 故事 → 地圖（四章）→ 四十關 → 每章一個結局；圖鑑、設定、教學
web/raven-td-rules.js    四十關規則與數值（純計算，瀏覽器與模擬共用）
web/raven-td-story.js    劇本、渡鴉的話、每關結語、圖鑑、聲明（審稿看這裡）
web/raven-td-sound.js    音效（Web Audio 合成，沒有音檔）
web/raven-weave.js       織毯圖：故事場景、峽灣地圖、關卡地圖、海報（canvas 點陣織目）
web/raven-ui.js          圖示與路上的意外（SVG）
web/promo/raven/         學習頁入口海報（scripts/poster.mjs 產生）
scripts/td-players.mjs   模擬玩家：一般人、仔細算的、無腦的、背順序的
scripts/                 模擬、測試、海報
design/                  準備檔（不進版控，含法務筆記）
```

## 試玩

```bash
python3 web/server.py 8797      # 在 worktree 根目錄；8788、8790、8791 常被佔用
```

線上：https://vagrantpi.github.io/stock-valuation/learn.html?dev=1 。本機：http://127.0.0.1:8797/raven-td.html 。
網址加 `?all=1` 開放全部四十關，加 `?seed=5` 固定每年的意外。進度只存在瀏覽器（`sv.raven-td`），不含個資。

## 檢查

```bash
node --test scripts/td.test.mjs        # 規則
node scripts/td-sim.mjs 300 3          # 第 3 關的數字門檻，300 局；99＝每種建築和升級有沒有用；不給關卡＝全部（很慢）
node scripts/check_data.mjs            # 劇本：缺圖、太長、禁用的字；檔名撞名
node scripts/td-smoke.mjs [網址] [截圖資料夾] [寬x高]   # 從序章打到結局，再測輸掉、續玩、舊存檔；需要 playwright，本機借 gstack 的
```

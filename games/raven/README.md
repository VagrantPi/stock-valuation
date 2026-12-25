# 渡鴉的預言

北歐神話風的單人小塔防，教緊急預備金、保險、投資的順序，和恐慌賣出的代價。**開發中**：線上試玩入口是 `learn.html?dev=1`，平常不顯示。

目前有兩版，存檔分開：
- **塔防版**（`raven-td.html`，入口指這版）：一關六年，在路邊蓋糧倉、牧場、保險塔。規則見 SPEC §10。
- 舊版（`raven.html`）：第 2 關「牛瘟之年」，每年拉一條拉桿。使用者決定留塔防版後就刪掉。

## 檔案

```
SPEC.md                規則定案（有疑問以它為準）
CLAUDE.md  TODO.md     硬規則、待辦與待審文案
web/raven-td.html      塔防版：頁面與樣式
web/raven-td.js        塔防版：地圖、蓋東西、教學、結束
web/raven-td-rules.js  塔防版：規則與數值（純計算）
web/raven.html         舊版：頁面與樣式
web/raven.js           流程：聲明 → 開場 → 布置 → 年度 → 年底 → 關卡結束
web/raven-weave.js     織毯：地圖、年輪邊、結束的毯子、海報（canvas 點陣織目）
web/raven-ui.js        路上的意外、行情圖、重播圖（SVG）、金額格式
web/promo/raven/       學習頁入口海報（scripts/poster.mjs 產生）
web/raven-rules.js     規則（純計算，瀏覽器與模擬共用）
web/raven/*.json       數值、文案、固定年表
scripts/               資料產生、模擬、測試
design/                準備檔（不進版控，含法務筆記）
```

## 試玩

```bash
python3 web/server.py 8797      # 在 worktree 根目錄；8788、8790、8791 常被佔用
```

線上：https://vagrantpi.github.io/stock-valuation/learn.html?dev=1 。本機：http://127.0.0.1:8797/raven-td.html （加 `?seed=5` 固定天氣）。舊版 raven.html 加 `?table=A`（B、C）用紙上原型的固定年表，換年表會開新的一局。
左上選單有規則速查、匯出紀錄、重來。紀錄只存在瀏覽器（`sv.raven`），不含個資。

## 檢查

```bash
node --test scripts/td.test.mjs        # 塔防版：規則
node scripts/td-sim.mjs                # 塔防版：七項數字門檻，每種玩法 2,000 局
node scripts/td-smoke.mjs [網址] [截圖資料夾] [寬x高]   # 塔防版：玩一局贏、一局輸
node --test scripts/rules.test.mjs     # 以下是舊版：規則
node scripts/sim.mjs                   # 五關 × 9 種玩法，對定案三星率
node scripts/check_data.mjs            # 文案編號、年表、檔名
node scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]   # 需要 playwright；本機借 gstack 的，複製到有 node_modules 連結的資料夾再跑
```

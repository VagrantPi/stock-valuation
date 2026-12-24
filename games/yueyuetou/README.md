# 月月投

「被勇者隊伍趕走的記帳員」：數字牌拼組遊戲，教定期定額、分散投資、再平衡。同公會連號＝定期定額，同月份不同公會＝分散投資，拆開重組＝再平衡。

- 規則與數值：**`SPEC.md`**；進度與待辦：**`TODO.md`**

## 檔案地圖

```
design/                  使用者提供的定稿（不進 git）
web/yue.html             頁面與樣式
web/yue.js               畫面流程：首頁、序章、地圖、殘局、教學引導、答題、設定、存檔（localStorage 的 sv.yue）
web/yue-board.js         牌桌：畫牌、拖曳、點選、鍵盤、落位動畫
web/yue-rules.js         規則（純計算，瀏覽器與測試共用）
web/yue-solver.js        解題器（列舉解法、要動幾組、排出示範步驟）
web/yue/*.json           關卡、題目、文案、劇情：由 scripts/build_data.mjs 從 design/ 轉出，不要手改
scripts/build_data.mjs   轉資料
scripts/check_data.mjs   資料檢查
scripts/rules.test.mjs   規則與解題器測試
scripts/smoke.mjs        冒煙測試（Playwright）：拖曳與點選各打完第 1～4 章
```

## 常用指令（repo 根目錄）

```bash
node --test games/yueyuetou/scripts/rules.test.mjs    # 改規則必跑
node games/yueyuetou/scripts/build_data.mjs           # 定稿改了才跑（需要 design/）
node games/yueyuetou/scripts/check_data.mjs           # 改資料必跑
node games/yueyuetou/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]   # 需要 playwright（NODE_PATH 指到已安裝的位置）
```

本機試玩：http://127.0.0.1:8788/yue.html ；練習桌（12 個盤面）：`yue.html?lab=1`。

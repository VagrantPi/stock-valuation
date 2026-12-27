# 月月投

「被勇者隊伍趕走的記帳員」：數字牌拼組遊戲，教定期定額、分散投資、再平衡。同公會連號＝定期定額，同月份不同公會＝分散投資，拆開重組＝再平衡。

- 規則與數值：**`SPEC.md`**；進度與待辦：**`TODO.md`**

## 檔案地圖

```
design/                  使用者提供的定稿（不進 git）
web/yue.html             頁面與樣式
web/yue.js               畫面流程：首頁、序章、地圖、殘局、教學引導、答題、設定、存檔（localStorage 的 sv.yue）
web/yue-board.js         牌桌：畫牌、拖曳、點選、鍵盤、落位動畫
web/yue-jobs.js          公會開工與委託判定（純計算）
web/yue-town.js          牌桌下方的小鎮街景動畫
web/yue-learn.js         出題與「動手試一次」
web/yue-rules.js         規則（純計算，瀏覽器與測試共用）
web/yue-solver.js        解題器（列舉解法、要動幾組、排出示範步驟）
web/yue/*.json           關卡、題目、文案、劇情：由 scripts/build_data.mjs 從 design/ 轉出，不要手改
scripts/build_data.mjs   轉資料
scripts/check_data.mjs   資料檢查
scripts/rules.test.mjs   規則與解題器測試
scripts/smoke.mjs        冒煙測試（Playwright）：拖曳與點選各打完第 1～8 章
```

## 常用指令（repo 根目錄）

```bash
node --test games/yueyuetou/scripts/rules.test.mjs    # 改規則必跑
node games/yueyuetou/scripts/build_data.mjs           # 定稿改了才跑（需要 design/）
node games/yueyuetou/scripts/check_data.mjs           # 改資料必跑
node games/yueyuetou/scripts/smoke.mjs [網址] [截圖資料夾] [寬x高]   # 需要 playwright（NODE_PATH 指到已安裝的位置）
```

本機試玩：http://127.0.0.1:8788/yue.html ；練習桌（12 個盤面）：`yue.html?lab=1`。

## 場景圖

`web/yue/art-*.webp`、`yan.webp` 都是程式畫的：`scripts/art/kit.js` 用 Canvas 畫點陣貼圖和角色，`scenes.js` 用 three.js 搭場景、打光、加景深，再輸出成靜態圖（手機不用跑 3D）。在 repo 根目錄重跑：

```bash
NODE_PATH=~/.claude/skills/gstack/node_modules node games/yueyuetou/scripts/art/render.mjs games/yueyuetou/web/yue \
  town:1080x1920:.84:art-town train:1080x1920:.84:art-train tent:1080x1920:.84:art-tent \
  camp:1080x1920:.84:art-camp lead:1080x1920:.84:art-lead quiet:1080x1920:.84:art-quiet \
  eve:1080x1920:.84:art-eve town:270x480:.8:art-town-s eve:270x480:.8:art-eve-s yan:20x18:1 crew:150x144:1
```

電腦版（≥1000px）用橫式圖，檔名多 `-w`；寬大於高時場景會自動換橫式鏡頭：

```bash
NODE_PATH=~/.claude/skills/gstack/node_modules node games/yueyuetou/scripts/art/render.mjs games/yueyuetou/web/yue \
  town:1920x1080:.8:art-town-w train:1920x1080:.8:art-train-w tent:1920x1080:.8:art-tent-w \
  camp:1920x1080:.8:art-camp-w lead:1920x1080:.8:art-lead-w quiet:1920x1080:.8:art-quiet-w \
  eve:1920x1080:.8:art-eve-w town:640x360:.8:art-town-s-w eve:640x360:.8:art-eve-s-w
```

`-s` 是牌桌、地圖用的小圖（本來就要糊）。公會圖形和數字是 `web/yue-board.js` 裡的點陣字串。

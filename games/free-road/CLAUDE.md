# 自由之路：硬規則

說明與設計紀錄在同資料夾的 `README.md`，動手前先讀相關段落。本檔的路徑都相對於 `games/free-road/`。

- 規則只寫在 `web/game-rules.js`。
  - 只做純計算，不可碰 DOM。
  - 瀏覽器、`scripts/sim_game.mjs`、`worker/` 三邊共用這份檔案。
- 改 `web/game/cards.json` 或 `web/game/history.json` 的數值後，在 repo 根目錄跑 `node games/free-road/scripts/sim_game.mjs` 確認平衡與各項檢查。
- 以下任一個改了，都要在 `worker/` 執行 `npx wrangler deploy` 重新部署 Worker，否則伺服器重玩對不上，那些局會被拒絕：
  - `web/game-rules.js`
  - `web/game/cards.json`
  - `web/game/history.json`
  - 根目錄的 `web/static/learn/questions.json`
- 名稱、卡片、棋盤都是原創；公司一律用虛構的，不可用真實公司名。
- 網址不可改，已分享的連結、QR code、`?f=`、`?card=` 都靠它。
  - `web/` 的檔案發布到網站根目錄。
  - 新檔名不可和 `web/static/` 撞名。
- 後端維持 Cloudflare Free 方案，不綁卡、不升級。
- `worker/.dev.vars`（`SEED_KEY`）與 wrangler 憑證不可印出、不可進 git。
- 本機 `wrangler dev` 用 8797 埠，8787 是別的程式。
- 卡片與說明的文字改完，重跑 `scripts/subset_font.py`（用法在檔案開頭）。新說明放進卡片的說明區塊（`why()`），不要加在外面；專有名詞要附白話例子。

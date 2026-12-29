# 遊戲（monorepo）

一個遊戲一個資料夾，網站本體（估值看板）在 repo 根目錄的 `web/static/`。

| 資料夾 | 遊戲 | 網址 |
|---|---|---|
| `free-road/` | 理財桌遊「自由之路」 | https://vagrantpi.github.io/stock-valuation/game.html |
| `chain-hunt/` | 台股卡牌「產業鏈尋寶」（開發中，前綴 `hunt`） | 尚未上線 |
| `night-quiz/` | 金融猜謎闖關「深夜股海猜謎王」（前綴 `quiz`；取代了學習頁的理財入門練習） | https://vagrantpi.github.io/stock-valuation/quiz.html |
| `raven/` | 塔防「渡鴉的預言」（開發中，前綴 `raven`） | 試玩入口 https://vagrantpi.github.io/stock-valuation/learn.html?dev=1 |
| `yueyuetou/` | 數字牌拼組「月月投」（開發中，前綴 `yue`） | 試玩入口 https://vagrantpi.github.io/stock-valuation/learn.html?dev=1 |
| `bubble-traveler/` | 翻牌選續抱或出場「泡沫時光旅人」（前綴 `bubble`，入口還沒公開） | 試玩入口 https://vagrantpi.github.io/stock-valuation/learn.html?dev=1 |

## 資料夾長相

```
games/<名稱>/
  README.md     這個遊戲的說明、檔案地圖、常用指令、設計紀錄
  CLAUDE.md     這個遊戲的硬規則（Claude Code 進到這個資料夾工作時會自動讀）
  TODO.md       待辦（沒有就不用建）
  web/          前端：發布時原樣合併到網站根目錄
  worker/       後端（要的話；Cloudflare Workers，各自部署）
  scripts/      模擬、資料產生等工具
```

## 新增一個遊戲時

- **`web/` 會合併到網站根目錄**，所以網址是 `<頁面>.html`，不是 `games/<名稱>/…`。
  - 好處：遊戲可以直接用相對路徑共用 `style.css`、`settings.js`、`glossary.js`、`vendor/`、`learn/questions.json`。
  - 已經分享出去的網址，搬資料夾也不會壞。
- **檔名不可和 `web/static/` 或其他遊戲重複**：`scripts/publish_pages.sh` 遇到重複會中止發布。
  - 慣例是用遊戲自己的前綴，例如 `free-road` 用 `game*.js`、`game/`。
  - 新遊戲請挑一個不同的前綴或子資料夾。
- **本機**：`web/server.py` 在 `web/static/` 找不到的檔案，會依序到 `games/*/web/` 找。
  - 不用另外開伺服器，網址照舊是 http://127.0.0.1:8788/<頁面>.html。
  - 改完 `server.py` 要重啟：`launchctl kickstart -k gui/$(id -u)/com.stockval.web`。
- **service worker**：新的頁面和 JS 要加進 `web/static/sw.js` 的 `precache()` 清單（共用一個 sw）。
- **入口**：在學習頁或導覽列加連結。
- **分享預覽圖**：放在遊戲的 `web/` 裡，`og:image` 寫 Pages 的絕對網址。
- **版面**：在 360×640、390、768、1440 四種寬度檢查。
- **後端**：每個遊戲一個獨立的 Worker 和 D1，維持 Cloudflare Free 方案，不綁卡。
  - 額度設計參考 `free-road/README.md`「後端」。

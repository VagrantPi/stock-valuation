# 泡沫時光旅人：硬規則

本檔路徑都相對於 `games/bubble-traveler/`。動手前先讀 `SPEC.md` 相關段落與 `TODO.md`。

- 規則有疑問以 `SPEC.md` 為準；改規則先改 `SPEC.md`。定稿之間有衝突時，以 `design/00-spec.md` 最後一節「12-22 定案」為準。
- 主玩法是飛船版：規則只寫在 `web/bubble-ship.js`、畫面在 `web/bubble-ship-ui.js`；改了要跑 `ship.test.mjs`、`ship_sim.mjs`、`check_data.mjs`、`smoke_ship.mjs`。三個年代的街景在 `web/bubble-scene.js`，和街上版共用。**一個動作、一個數字、一件要看的事**，不要為了回應回饋再加按鈕或數字。
- 街上版（`?street=1`）：規則只寫在 `web/bubble-street.js`、畫面在 `web/bubble-street-ui.js`；改了要跑 `street.test.mjs`、`street_sim.mjs`、`check_data.mjs`、`smoke_street.mjs`。**不加對白、不加說明文字**，要表達什麼先想能不能用看的。
- 故事版（`?tale=1`）的規則只寫在 `web/bubble-tale.js`、劇情只寫在 `web/bubble-1637.js`；改了要跑 `tale.test.mjs`、`tale_sim.mjs`、`check_data.mjs`、`smoke_tale.mjs`。畫面一次只給一件事，最多四塊；阿研不說「現在該賣／該等」。
- 舊牌桌（`?old=1`）規則只寫在 `web/bubble-rules.js`、對手只寫在 `web/bubble-bots.js`：純計算，不碰 DOM、不讀時間、不用 `Math.random`。改了要跑 `rules.test.mjs` 和 `sim.mjs`。
- 亂數只能看「種子、波、張數、角色」，不能跟呼叫順序有關（之後的每日一關要靠這個重現）。
- 對手只能看公開資訊。老K 試算時只能用「還沒翻的牌有哪些」，不能讀真正的牌序（有測試）。
- `web/bubble/*.json` 由 `scripts/build_data.mjs` 轉出，**不要手改、不要改寫文字**；文字有錯先跟使用者確認，改定稿再重轉。定稿沒有、自己補的句子只能放在 `bubble-new.js`，並列進 `TODO.md`。
- `design/` 含法務筆記，不進版控。
- 檔名一律用 `bubble` 前綴。試玩期間不加進 `web/static/sw.js` 的預快取。
- 樣式的 class 名稱先查 `web/static/style.css` 有沒有同名的（共用樣式會蓋過來；`.note`、`.cards`、`.card`、`.chips`、`.tag` 都撞過）。
- 內容界線：
  - 單位是「點」，只在這一局有效；**不做跨局累積的餘額**，不畫錢幣、籌碼、賭具。
  - 不用「下注、押、梭哈、明牌、穩賺、保證」；不出現原版桌遊的名稱。
  - 不用紅綠表示漲跌；五種警訊要同時靠外形、圖示、兩字名、顏色分辨。
  - 對戰中顯示「剩幾張、幾張會崩盤」，但**不顯示建議或期望值**，決定留給玩家（使用者 2026-12-25 核准，取代「對戰不顯示崩盤機率」）。
  - 全程不出題；史實靠翻牌、進站、離站帶出，每頁內文 60 字以內。
  - 現代公司一律不點名；1637 的文字保留「酒館」，但畫面不畫喝酒。
  - 圖鑑要保留「兩次就崩盤是遊戲規則」那一框，史實頁要附來源。
- 短版聲明常駐、紅色警示樣式不可拿掉；首次進入要先按「我了解」。
- 試玩期間頁面維持 `noindex`、標「試玩版」，入口只在 `learn.html?dev=1`；正式上線由使用者決定（律師、分級、商標、審稿都還沒完成）。
- 收尾前跑 `scripts/smoke_ship.mjs`（動到街上版、故事版、舊牌桌再跑 `smoke_street.mjs`、`smoke_tale.mjs`、`smoke.mjs`），寬度 360×640、375×548、390、768、1440 都要過。

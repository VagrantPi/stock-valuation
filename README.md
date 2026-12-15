# stock-valuation — 股價合理性研究

判斷「目前股價是否合理」的指標、財報判讀方法與個股研究紀錄。

## 結構

```
stock-valuation/
├── docs/
│   ├── valuation-guide.md   # 指標總覽、財報三表重點、檢查流程、資料來源、常見誤區
│   └── development.md       # 開發文件：架構、發布、快取機制（改即時股價前必讀）、設計系統、驗證方法
├── research/
│   ├── _template.md         # 個股研究範本（複製後改名為 <代號>-<名稱>.md）
│   ├── TSLA-Tesla.md        # 2026-12-04
│   ├── KO-CocaCola.md       # 2026-12-04
│   └── NET-Cloudflare.md    # 2026-12-04
├── config/
│   └── watchlist.json       # 追蹤清單：市場、分組、CIK、同業、個別公司負債/現金 tag（加股票只改這裡）
├── scripts/
│   ├── fetch_us.py          # yfinance 抓美股財報/估值 → data/<TICKER>.json
│   ├── reverse_dcf.py       # 反推 DCF：現價隱含的 10 年 FCF 成長率
│   ├── build_history.py     # SEC EDGAR 季報 TTM + 週股價 → data/history/<TICKER>.json（網頁用）
│   ├── publish_pages.sh     # 網頁＋資料推到 GitHub Pages（gh-pages 分支，每次只留一個 commit）
│   ├── build_logos.py       # 公司 logo（手工圖 → Simple Icons 圖庫 → 官網 icon → Google favicon）→ data/logos/
│   ├── build_summary.mjs    # 總覽卡片：用網頁同一份 engine.js 算 → data/summary.json
│   └── build_events.py      # 行事曆：聯準會/BEA/BLS/yfinance 事件與市場反應 → data/events.json
├── web/                     # 歷史股價 vs 歷史合理價看板（架構同 polymarket-btc-5m/dashboard）
│   ├── server.py            # 本機用：標準庫 http.server，唯讀，綁 127.0.0.1:8788（/data/ 只開網頁要用的 JSON）
│   └── static/              # index.html + overview.js（卡片總覽）、stock.html + engine.js（估值計算）+ app.js（畫面）、
│                            # calendar.html + calendar.js（行事曆）、glossary.js（名詞說明）、style.css、vendor/echarts.min.js
└── data/                    # 抓下來的財報 / 股價資料
```

## 網頁看板

```bash
.venv/bin/python scripts/build_history.py               # 更新 config/watchlist.json 內所有主股
node scripts/build_summary.mjs                           # 重算總覽卡片
python3 web/server.py                                    # → http://127.0.0.1:8788
```

- **每日自動更新**：launchd `com.stockval.daily`，台灣時間週二～週六 07:37 跑 `scripts/daily_update.sh`（估值資料 → 總覽卡片 → 行事曆，各段失敗互不影響；紀錄在 `logs/daily_update.log`）；安裝／停用指令寫在 `scripts/launchd/com.stockval.daily.plist` 檔頭
- **手機版**（螢幕寬 ≤ 720px 自動切換，同一份程式）：底部分頁列（總覽｜行事曆｜設定）；總覽改精簡列，排序與篩選收在「排序與篩選」底部抽屜；
  個股頁頂部固定「← 代號 股價 ◀ ▶」與分頁列（概覽｜走勢｜估值拆解｜長期持有 & 體質｜同業｜倍數歷史｜季度財報｜說明），一次看一塊，寬表格變成一列一張卡；
  行事曆格子內事件改成彩色小圓點，點日期自動捲到明細
- **設計系統**（`web/static/style.css` 檔頭有說明）：深雲杉墨底＋黃銅指針；數字用自架 Archivo 可變字體（`vendor/fonts/`，OFL 授權）。
  顏色語意分三組不混用：估值（便宜→合理→偏貴）藍→沙→橙 `.pos/.mid/.neg`、股價漲跌 `.up/.down`、品質（F 分數、持有檢查）`.ok/.so/.bad`
- **設定**（桌面頁尾、手機底部分頁列）：漲跌顏色可選台股習慣（紅漲綠跌，預設）或美股習慣（綠漲紅跌），存在瀏覽器 localStorage；另有「安裝成 App」說明（Android／桌面 Chrome 有安裝按鈕，iPhone 用 Safari「分享 → 加入主畫面」）
- **資料時效**：股價為前一個交易日（美東）收盤價、非即時，畫面上有標示；每個交易日隔天早上更新
- **可安裝（PWA）與快取**：`manifest.webmanifest`＋`sw.js`。service worker 對帶 `?v=` 的 CSS/JS 與 `vendor/` 先用快取，HTML 先走網路；`data/*.json` 網址帶發布版本號，同版本內用快取並在安裝時預先快取全部資料（詳見 `docs/development.md` 第 3 節）；
  `publish_pages.sh` 會把 `sw.js` 的 `__V__` 換成發布版本，舊快取自動清掉。各頁 `<head>` 會先並行預抓資料（`window.SV_PRE`），不等 JS 下載完
- **分享預覽**：各頁有 og／twitter 標籤，預覽圖 `og.png`（1200×630，桌遊頁是 `og-game-3.png`）與圖示 `icon.svg`、`icon-*.png`、`apple-touch-icon.png` 都在 `web/static/`；og 網址寫死為 Pages 網址
- **GitHub Pages**：https://vagrantpi.github.io/stock-valuation/ 。網頁全部在瀏覽器計算、用相對路徑讀 `data/*.json`，
  所以本機伺服器和 Pages 是同一套檔案。每日排程最後跑 `scripts/publish_pages.sh`，把 `web/static/` 與資料組成 `_site/` 後
  force push 到 `gh-pages`（估值或總覽失敗時不發布）；`main` 分支只放程式碼，`data/` 不進版控（`data/macro_dates.json` 除外）
- **網頁自動啟動**：launchd `com.stockval.web`，登入後自動啟動、掛掉自動重開；重啟／移除指令寫在 `scripts/launchd/com.stockval.web.plist` 檔頭
- **首頁＝卡片總覽**：市場切換（美股／台股，台股目前未追蹤）、分組標籤、排序（最便宜／長期持有分數／本週漲跌／代號）、只看有配息、隱藏價值陷阱、搜尋；最上方「全體量尺」：每檔股票一根指針，位置是股價相對綜合合理價（對數刻度，色帶同 ±10%／±30% 門檻），下方「便宜／合理／偏貴」按鈕可篩選。卡片含股價與週漲跌、三價落點條、5 級結論、近 1 年股價 vs 合理價小走勢、長期持有／F 分數／殖利率，整片照排序排列
  - 卡片數字由 `build_summary.mjs` 以詳情頁同一份 `engine.js` 計算（綜合、10 年、持有檢查 5 年），與詳情頁預設一致
  - 點卡片進詳情頁（`stock.html#/KO/mix`，舊網址 `/#/KO` 自動轉址）；詳情頁的「◀ ▶」依總覽當下的排序／篩選順序切換
  - **新增股票**：在 `config/watchlist.json` 的 `stocks` 加一筆（ticker、market、group、cik、peers；同業的 CIK 補進 `peer_cik`），新分組加進 `groups`，再跑 `daily_update.sh`
- **預設「綜合」**：依公司類型（近 8 季是否都獲利／近 3 年營收成長是否 ≥ 15%／是否配息）自動給權重，加權平均成一個合理價，並列出各方法的拆解
- 個別方法：本益比河流、股價營收比河流、同業倍數、DCF（扣股權激勵、加淨現金）、股利折現、成長拆解（EPV）；參考方法（不計入綜合）：本淨比河流、殖利率法、高低價法
- 版面：上方「股價落點」（便宜／合理／昂貴三價＋安全邊際折數→買進參考價）、重點卡、方法小卡（點擊切換方法）、主圖；下方分頁：估值拆解｜長期持有 & 體質｜同業｜倍數歷史｜季度財報｜說明
- 長期持有檢查（近期 5 年／長期 10 年，參考台股 app「存股評估」改成美股門檻）：市值 ≥ 100 億美元、EPS 與營收高於 N 年平均、每季配息、平均殖利率 ≥ 3%、本益比低於 N 年平均
- 高峰盈餘還原（營收年增 ≥ 50% 或淨利率 ≥ 近 5 年中位數 1.5 倍時，本益比類方法改用正常化 EPS）、價值陷阱警示（合理價高出股價 30% 但 F 分數 ≤ 4）
- 同業比較表、Piotroski F 分數（9 項財報體質檢查），同業名單在 `config/watchlist.json`
- 財報數字以 SEC EDGAR 為準（與 yfinance 偶有出入，例：NET 2026Q2 營業利益、KO 2025 全年營業利益）
- **學習**（http://127.0.0.1:8788/learn.html）：理財入門是非滑卡，一回合 5 題，答完翻面看白話解釋與真實股票例子；題庫在 `web/static/learn/questions.json`
- **桌遊**（http://127.0.0.1:8788/game.html）：「自由之路」，選難度、抽一個身世「重生」回 25 歲，擲骰走一條每局都不同的路、買資產，讓被動收入蓋過支出，共十種結局，每種結局會留下一個前世記憶給下一世；新玩家會先活過注定破產的「第一世」（2005–2009 年，滿手質押的股票遇上金融海嘯），輸了才重生；第一次自由之後開放六個「理財挑戰」（例如整局不刷卡、只買指數基金）；另有「史實開局：1985」，用 1985–2024 年的真實行情與大事件（資料與來源在 `web/static/game/history.json`），玩完可以把連結或圖卡傳給朋友，比較同一個歷史關頭各自怎麼選（選擇放在連結裡）；每一世結束時會匿名送到後端（`worker/`，Cloudflare Workers＋D1 免費方案）用同樣的規則重玩，算出名次、史實開局每個關頭的選擇比例，財務自由的局可以留名上排行榜（後端連不上時遊戲照常能玩）；從學習頁進入。卡片與數值在 `web/static/game/cards.json`，平衡模擬 `node scripts/sim_game.mjs`
- **行事曆**（http://127.0.0.1:8788/calendar.html）：月曆標出聯準會利率決議／會議紀要、非農、GDP、PCE、CPI，以及各股的財報（含電話會議）、除息、拆分；點某天看白話說明、這次結果、當天 S&P 500／個股與 10 年債反應、同類事件歷史表與「比平常波動大幾倍」統計，財報另有 EPS 驚喜 vs 股價反應散點圖
  - 非農公布日依 BLS 規則推算（參考月 12 日所在週的週五＋3 週，元旦/國慶順延）；數值是最新修正值，不是當天初值
  - **CPI 公布日需手動維護**：BLS 日程網頁擋程式，請把 https://www.bls.gov/schedule/news_release/cpi.htm 的日期填進 `data/macro_dates.json` 的 `cpi` 陣列，下次更新自動帶入
  - GDP／PCE 日程來自 BEA 的 ICS 行事曆，只涵蓋約前一年到明年；聯準會會議紀要只有 2021 年起
- NVDA 注意：淨現金只含現金＋短期有價證券（不含長期投資）；EDGAR 缺 FY2020~FY2023 部分資本支出資料，該段歷史 FCF/DCF 線有空洞，近 12 季完整
- 成長率、折現率**全部自動推算**（營收 3 年年化成長；10Y 美債 + β × 5%），需要時可手動覆寫
- 合理價為 **point-in-time**：每週只用當時已公布的財報（首次申報日，最晚以季末 + 90 天計）
- 河流圖分位數以所選區間（5 年 / 10 年 / 全部）的歷史倍數計算

## 使用方式

1. 先讀 [`docs/valuation-guide.md`](docs/valuation-guide.md)
2. 研究個股：`cp research/_template.md research/2330-台積電.md`，依檢查流程填寫
3. 美股資料：
   ```bash
   uv venv .venv && uv pip install --python .venv/bin/python yfinance pandas   # 首次
   .venv/bin/python scripts/fetch_us.py TSLA KO NET
   .venv/bin/python scripts/reverse_dcf.py
   ```

## 已研究（2026-12-04 快照）

| 代號 | 股價 | P/E (TTM) | 現價隱含 10 年 FCF 年成長 (r=10%/7%) | 結論 |
| --- | --- | --- | --- | --- |
| TSLA | $424.76 | 467x | ~53% | 傳統指標嚴重高估，價格靠新事業敘事支撐 |
| KO | $94.85 | 28x | ~8–9%（正常化 FCF） | 合理偏貴，高於自身 P/E 歷史區間 |
| NET | $373.65 | 虧損（P/S 49x） | ~50% | 品質好但已反映近乎完美的劇本 |

## TODO（可選）

- [x] 補同業比較資料（KO vs PEP/MNST/KDP；TSLA vs GM/F/RIVN；NET vs AKAM/FSLY/ZS/DDOG；NVDA vs AMD/AVGO/QCOM，TSM 申報 20-F 不在 EDGAR XBRL 故未納入）
- [ ] 寫抓取腳本：從 FinMind / MOPS 拉台股財報與月營收存到 `data/`
- [ ] 自動產生本益比 / 股價淨值比河流圖
- [ ] 簡易 DCF 計算器（含敏感度表、反推隱含成長率）

> 研究與學習用途，不構成投資建議。

# 泡沫時光旅人

四人推運氣牌桌：翻牌、同時選續抱或出場，趕在崩盤前收下點數。用五個歷史事件和「現在」六關認識泡沫的五種警訊。

- 線上：`bubble.html`（入口目前藏在 `learn.html?dev=1`）
- 規則與平衡：`SPEC.md`；硬規則：`CLAUDE.md`；待辦：`TODO.md`

| 檔案 | 內容 |
|---|---|
| `web/bubble-deal.js` | 規則與對手，純計算 |
| `web/bubble-deal-ui.js` | 牌桌、教學、結算畫面 |
| `web/bubble-share.js` | 挑戰連結、暱稱過濾、玩法稱號，純計算 |
| `web/bubble-text.js` | 所有文字與出處 |
| `web/bubble-art.js` | 向量佔位圖 |
| `web/bubble.js`、`bubble.html` | 存檔、音效、設定、同意頁、分享視窗、樣式 |
| `web/og-bubble.png` | 連結預覽圖，由 `scripts/og.mjs` 產生 |

## 測試

```bash
node games/bubble-traveler/scripts/check_data.mjs
node --test games/bubble-traveler/scripts/deal.test.mjs
node games/bubble-traveler/scripts/deal_sim.mjs
NODE_PATH=~/.claude/skills/gstack/node_modules node games/bubble-traveler/scripts/smoke_deal.mjs [網址] [截圖資料夾] [寬x高]
```

網址參數：`?f=`、`&n=` 是挑戰連結（格式見 `SPEC.md` 第 5 節，發出去的不能失效），`?seed=` 固定牌序，`?speed=` 加快（最多 8）。

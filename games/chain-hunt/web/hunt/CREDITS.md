# 素材清單（產業鏈尋寶）

設計文件第 7 項 §5.2：只用 CC0 或 CC BY；不用 NC、Sampling+；不用有人聲的素材。音效都是 Web Audio 即時合成（自製），不用音檔。

| 檔案 | 原檔 | 作者 | 來源 | 授權 | 下載日期 | 用在 |
|---|---|---|---|---|---|---|
| `bgm/calm.m4a` | `calm_track-loop.ogg` | pmiller | https://opengameart.org/content/calm-track | CC0（頁面 "License(s): CC0"） | 2026-12-19 | 單人、每日挑戰、教學、首頁 |
| `bgm/cider.m4a` | `apple_cider.wav` | Zane Little Music | https://opengameart.org/content/apple-cider | CC0（頁面 "License(s): CC0"） | 2026-12-19 | 對戰 |

轉檔：macOS `afconvert -f m4af -d aac -b 64000`（ogg 先用瀏覽器 `decodeAudioData` 解成 WAV，這台沒有 ffmpeg）。CC0 不必署名，仍在遊戲 ⓘ 聲明頁致謝。

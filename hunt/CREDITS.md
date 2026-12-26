# 素材清單（產業鏈尋寶）

設計文件第 7 項 §5.2：只用 CC0 或 CC BY；不用 NC、Sampling+；不用有人聲的素材。提示音（答對、倒數、成就）是 Web Audio 即時合成；籌碼與發牌用 Kenney 的 CC0 音檔（下表）。

| 檔案 | 原檔 | 作者 | 來源 | 授權 | 下載日期 | 用在 |
|---|---|---|---|---|---|---|
| `bgm/calm.m4a` | `calm_track-loop.ogg` | pmiller | https://opengameart.org/content/calm-track | CC0（頁面 "License(s): CC0"） | 2026-12-19 | 單人、每日挑戰、教學、首頁 |
| `bgm/cider.m4a` | `apple_cider.wav` | Zane Little Music | https://opengameart.org/content/apple-cider | CC0（頁面 "License(s): CC0"） | 2026-12-19 | 對戰 |
| `sfx/chip1～3.m4a` | `chip-lay-1～3.ogg` | Kenney | https://kenney.nl/assets/casino-audio（Casino Audio 1.1） | CC0（包內 License.txt："Creative Commons Zero, CC0"） | 2026-12-19 | 籌碼落下 |
| `sfx/pay.m4a` | `chips-handle-1.ogg` | Kenney | 同上 | CC0 | 2026-12-19 | 付出籌碼 |
| `sfx/deal.m4a` | `card-slide-1.ogg` | Kenney | 同上 | CC0 | 2026-12-19 | 發牌、補牌、牌落進持有區 |

轉檔：macOS `afconvert -f m4af -d aac -b 64000`（音效 `-b 48000`）（ogg 先用瀏覽器 `decodeAudioData` 解成 WAV，這台沒有 ffmpeg）。CC0 不必署名，仍在遊戲 ⓘ 聲明頁致謝。

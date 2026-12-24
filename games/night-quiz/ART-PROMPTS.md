# 深夜股海猜謎王：生圖 prompt 總表

來源：Claude Docs「股價猜謎遊戲：故事方向與關卡設計提案」的「背景與 UI 風格」「角色生圖 prompt」「角色表情差分」「分享素材與聲明」四個分頁。
這裡把「統一風格前綴」接好，每段 prompt 可以直接複製。角色分頁原本的「風格段」已依文件說明改用統一前綴（放最前面）。

- 負面 prompt（工具有這欄就每次都填）：
```
text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands
```
- 字一律由程式疊上去，圖上不要有任何字。
- 標 **★ 自行改寫** 的是提案文件沒有、我依遊戲實際需求補的，其餘照抄文件。

## 交件規格（換掉 `web/quiz/img/` 的佔位圖）

| 檔名 | 內容 | 規格 |
|---|---|---|
| `me` `miao` `miao-boss` `suoha` `panic` `wang` `moon` `auntie` | 角色對話立繪（各一張） | 半身、去背 PNG，約 800×960（5:6），頭在上方三分之一 |
| `bg-stage` | 節目主舞台（所有關卡） | 9:16，1080×1920，重要元素放上半部 |
| `bg-hall` | 後台走廊（過場一、三） | 同上 |
| `bg-lounge` | 休息室（過場二、四） | 同上 |
| `bg-seats` | 空的觀眾席（過場五、片尾彩蛋暫用） | 同上 |
| `bg-room-night` | 主角套房・深夜（序章） | 同上 |
| `bg-room-dawn` | 主角套房・清晨（尾聲） | 同上 |
| `web/promo/night-quiz/poster.webp` | 學習頁入口直式海報 | 2:3，900×1350 webp，圖上不放字 |

做好後給我圖檔，我轉成 webp、換掉同名檔案、改程式讀 .webp，再重拍入口截圖、重畫 og.png。
遊戲目前每個角色只用一張立繪；表情差分（第 4 節）是之後要做「依台詞換表情」時才需要。

## 建議順序（文件「生圖時的順序建議」）

1. 標題畫面定風格 → 2. 主舞台和喵董 → 3. 每個角色先生角度表定稿，再用它當參考圖生立繪 → 4. 其他背景用同一張參考圖圖生圖 → 5. UI 只生一張整體介面稿當方向。
角色一致性：先生角度表挑一張滿意的，之後立繪和表情都用「角色參考／圖生圖」帶那張，固定同一個 seed。
臉朝向固定：主角、恐慌姐、月光少爺朝左；喵董、梭哈哥、老王、定存阿姨朝右。

## 1. 第一批：換掉佔位圖必需（15 張）

### 1-1 標題畫面（先生這張定風格）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, key visual for a late-night quiz show game, silhouette of a young adult holding a smartphone on the left, white lucky cat host with a microphone on the right, city night skyline below, red diagonal light beams, large empty band across the middle for a title, vertical 9:16
```
### 1-2 學習頁入口海報 ★ 自行改寫（由標題畫面改成 2:3、上方留空給遊戲名）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, poster key visual for a late-night quiz show game, white lucky cat host in a black tuxedo with a red bow tie holding a vintage microphone in the center, young adult holding a smartphone in the lower left looking up at the cat, red diagonal light beams and halftone dots, city night skyline at the bottom, upper third left as dark empty space, vertical 2:3 poster, 900x1350
```
### 1-3 角色角度表（每個角色先生這張定稿）
**主角**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, androgynous young adult in their early twenties, short messy black hair, tired but curious eyes, oversized white button-up shirt with rolled sleeves, black slacks, red sneakers, holding a smartphone, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**喵董**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, anthropomorphic white lucky cat standing upright, round body, one paw raised in a beckoning gesture, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, oval gold coin badge on the chest, sly half-closed eyes, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**梭哈哥**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, man in his late twenties, slicked-back hair, sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, black slim trousers, holding a tall stack of casino chips in one hand, overconfident grin, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**恐慌姐**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, woman around thirty, messy high ponytail, large round glasses, beige office cardigan over a white blouse, black skirt, clutching a smartphone that shows a red falling line chart, dark circles under her eyes, nervous posture, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**老王**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, navy polo shirt, khaki trousers, small waist bag, holding a smartphone with many chat bubbles floating out of it, warm smile, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**月光少爺**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, young man in his mid twenties, styled wavy hair, trendy oversized designer-style jacket without any logos, white t-shirt, wide trousers, chunky sneakers, several shopping bags on one arm, fanning out credit cards in the other hand, carefree smile, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
**定存阿姨**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, woman in her fifties, short permed hair, cardigan over a floral blouse, long skirt, comfortable flat shoes, holding a thermos in one hand and an old bankbook in the other, warm but stern face, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background
```
### 1-4 對話立繪（遊戲裡用的那張，帶角度表當參考圖；生完去背）

用「角色表情差分」分頁的模板，表情填遊戲最常出現的那一種。

**主角 → `me`（平常）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an androgynous young adult in their early twenties, short messy black hair, oversized white button-up shirt with rolled sleeves, holding a smartphone, facing three-quarter to the left, neutral calm expression, eyes on the viewer, plain light gray background, same character design as the reference image
```
**喵董 → `miao`（主持笑）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, oval gold coin badge on the chest, facing three-quarter to the right, big cheerful grin, raised paw waving, eyes closed in a happy arc, plain light gray background, same character design as the reference image
```
**梭哈哥 → `suoha`（得意）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, slicked-back hair, sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding casino chips, facing three-quarter to the right, cocky wide grin, thumb pointing at himself, eyes gleaming, plain light gray background, same character design as the reference image
```
**恐慌姐 → `panic`（恐慌）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, eyes wide behind glasses, mouth open shouting, sweat drops, plain light gray background, same character design as the reference image
```
**老王 → `wang`（熱情）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, navy polo shirt, holding a smartphone, facing three-quarter to the right, big warm smile, waving the phone, eyebrows up, plain light gray background, same character design as the reference image
```
**月光少爺 → `moon`（炫耀）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy hair, trendy oversized jacket without any logos, white t-shirt, holding credit cards, facing three-quarter to the left, proud grin, showing off the jacket collar, credit cards fanned out, plain light gray background, same character design as the reference image
```
**定存阿姨 → `auntie`（說教）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the right, stern face, index finger raised, lecturing, plain light gray background, same character design as the reference image
```
**喵董魔王版 → `miao-boss`**（過場五、最終章；文件「魔王版立繪」）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, the same white lucky cat host seen from a low angle, single spotlight from above, shadow stretching huge behind it, eyes glowing gold, tuxedo collar turned up, menacing but playful smile, black background with red diagonal light streaks
```
### 1-5 背景（9:16）
**節目主舞台 → `bg-stage`（★ 文件只有角色分頁的舊版，已補上直式與上半部規則）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, empty game show stage at night, single spotlight, audience in silhouette, red and black diagonal light beams, vertical 9:16, main details in the upper half
```
**後台走廊 → `bg-hall`**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, narrow backstage corridor of a TV studio at night, cables on the floor, equipment cases, one flickering ceiling light, red emergency exit glow at the far end, strong diagonal perspective, empty, vertical 9:16, main details in the upper half
```
**休息室 → `bg-lounge`**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, small green room behind a TV studio, worn sofa in the corner, old television glowing on the wall showing a red falling line, vending machine light, quiet and lonely mood, empty, vertical 9:16, main details in the upper half
```
**空的觀眾席 → `bg-seats`**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, empty audience seats of a game show studio seen from the stage, rows of red seats fading into darkness, one spotlight beam cutting diagonally, dust in the light, vertical 9:16
```
**主角套房・深夜 → `bg-room-night`（★ 補上直式）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, small studio apartment at night, desk with a white lucky cat figurine and a glowing smartphone, single desk lamp, vertical 9:16
```
**主角套房・清晨 → `bg-room-dawn`（同構圖換光線，建議用深夜那張圖生圖）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, same small studio apartment, early morning, pale sunlight through blinds making diagonal stripes, desk with a white lucky cat figurine and a smartphone, calm hopeful mood, vertical 9:16
```
## 2. 第二批：加分背景（程式要加對應，生好再說）

**頭目專屬背景**（同一模板換主題物件，五張風格一致）
梭哈哥
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of towering stacks of casino chips looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character
```
恐慌姐
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a cracked red downward arrow looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character
```
老王
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of swarms of chat bubbles looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character
```
月光少爺
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a storm of receipts and credit cards looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character
```
定存阿姨
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a giant old bankbook and a thermos looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character
```
**魔王背景（最終章）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, dark throne-like stage, enormous shadow of a lucky cat with one paw raised cast on the back wall, gold coins floating, single spotlight from above, menacing yet playful, vertical 9:16, center left empty for a character
```
**宵夜攤（片尾彩蛋）**（★ 補上直式）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, late-night street food stall, five people laughing around one table, warm lanterns, vertical 9:16
```
## 3. 分享卡與 logo（分享素材與聲明分頁）

**分享卡底圖（1200×630，固定一張）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, wide banner background, crimson red and ink black split by a sharp diagonal cut from lower left to upper right, large halftone dot gradient on the red side, thin gold stripe along the cut, scattered angular shards and a faint rising candlestick chart silhouette in the black area, empty center for overlay, no characters, 1200x630
```
**分享卡角色（依稱號換，去背）**：用第 4 節模板，最後的 `plain light gray background` 改成 `transparent background`。
- 股海猜謎王：喵董「得意」，加 `holding a golden crown above its head`
- 冷靜投資人：喵董「溫柔」，加 `giving a thumbs up`
- 猜謎見習生：主角「自信」，加 `holding a red beginner badge`
- 每章通關卡：那章頭目的「釋然」或「被說服」表情

**主徽記**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, emblem icon, white lucky cat head in profile with a red collar and golden bell, a crescent moon behind it, a red candlestick chart rising through the moon, a bold question mark shape formed by the cat's raised paw, enclosed in an angular cut-out badge shape, thick black outline, centered, plain light gray background
```
**App 圖示（1024×1024）**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, app icon, rounded square, crimson red background with halftone dots, white lucky cat face front view with one eye winking, small gold coin on its forehead, thick black outline, simple and readable at small size, centered, 1024x1024
```
**標題畫面 logo 背板**（字標疊在上面）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, title screen backdrop, ink black background, explosive crimson red starburst from the center, sharp diagonal shards flying outward, halftone dots, gold sparks, empty center area for a logo, vertical 9:16
```
**稱號圖示（3 個，512×512）**
股海猜謎王
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, golden crown on top of a red badge, white lucky cat paw holding a microphone, gold sparkles, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
冷靜投資人
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, red badge with a calm white crescent moon and a steady horizontal line chart, small gold star, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
猜謎見習生
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, white badge with a red question mark and a small sprout, simple and friendly, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
**通關徽章（6 個，選配）**
不梭哈
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a pile of casino chips cut in half by a red slash, small padlock, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
不慌
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a cracked red down arrow wrapped in a calm white bandage, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
不聽明牌
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a smartphone chat bubble with a red cross mark over it, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
不月光
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a credit card locked inside a piggy bank silhouette, gold coin, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
不只定存
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, an old bankbook beside a small pie chart with three slices, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
喵董認證
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, golden lucky cat paw print stamp, crown and crescent moon, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512
```
## 4. 表情差分（之後做「依台詞換表情」時用）

每個角色的模板把 `{表情}` 換成表格的描述。要做說話嘴型，每個表情再生一張，在描述後加 `, mouth open mid-speech`。
省錢版（文件建議）：頭目各做「平常、得意、崩潰」，主角「平常、驚訝、自信」，喵董「主持笑、得意、魔王」，共 21 張。

### 主角

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an androgynous young adult in their early twenties, short messy black hair, oversized white button-up shirt with rolled sleeves, holding a smartphone, facing three-quarter to the left, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 平常 | `neutral calm expression, eyes on the viewer` |
| 疲倦猶豫 | `tired eyes, slight frown, staring at the phone, hesitant` |
| 驚訝 | `wide eyes, eyebrows raised, mouth slightly open, leaning back` |
| 思考 | `one hand on chin, eyes looking up and to the side, focused` |
| 慌張 | `sweat drop on temple, gritted teeth, eyes darting` |
| 自信 | `confident small smile, sharp eyes, chin slightly raised` |
| 安心 | `soft relieved smile, eyes half closed, shoulders relaxed` |

### 喵董

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, oval gold coin badge on the chest, facing three-quarter to the right, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 主持笑 | `big cheerful grin, raised paw waving, eyes closed in a happy arc` |
| 得意 | `smug half-closed eyes, sly smirk, paw on hip` |
| 毒舌 | `one eyebrow raised, deadpan stare, mouth flat` |
| 嚴肅 | `serious narrowed eyes, mouth closed, microphone lowered` |
| 溫柔 | `gentle soft smile, ears relaxed, paw over chest` |
| 眨眼 | `one eye winking, playful tiny smile` |
| 魔王 | `eyes glowing gold, wide menacing grin showing fangs, shadow over upper face, low angle` |

### 梭哈哥

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, slicked-back hair, sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding casino chips, facing three-quarter to the right, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 平常 | `easygoing grin, relaxed posture` |
| 得意 | `cocky wide grin, thumb pointing at himself, eyes gleaming` |
| 不屑 | `smirk, eyes rolled to the side, chin up` |
| 崩潰 | `jaw dropped, hands gripping hair, chips falling from hands, sweat flying` |
| 落寞 | `eyes downcast, small sad smile, hugging an empty chip box` |
| 釋然 | `sheepish honest smile, scratching the back of his head` |

### 恐慌姐

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 平常 | `tense polite smile, glasses slightly crooked` |
| 恐慌 | `eyes wide behind glasses, mouth open shouting, sweat drops` |
| 崩潰大哭 | `streaming tears, mouth wobbling, phone pressed to chest` |
| 低落回憶 | `eyes looking down and away, faint sad smile, phone lowered` |
| 被說服 | `blinking in surprise, hand over mouth, tension leaving her face` |
| 平靜 | `calm gentle smile, glasses straight, phone put away` |

### 老王

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, navy polo shirt, holding a smartphone, facing three-quarter to the right, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 熱情 | `big warm smile, waving the phone, eyebrows up` |
| 神秘耳語 | `leaning in, hand cupped by mouth, eyes darting sideways, secretive grin` |
| 尷尬 | `awkward laugh, rubbing the back of his neck, eyes avoiding` |
| 寂寞 | `looking at the phone with a lonely soft expression, shoulders slumped` |
| 下定決心 | `gentle determined smile, phone held to his ear` |
| 開心 | `relaxed laughing smile, eyes crinkled` |

### 月光少爺

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy hair, trendy oversized jacket without any logos, white t-shirt, holding credit cards, facing three-quarter to the left, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 炫耀 | `proud grin, showing off the jacket collar, credit cards fanned out` |
| 得意 | `carefree laugh, one hand waving dismissively` |
| 被帳單嚇到 | `face pale, eyes bulging, holding a long receipt` |
| 心虛 | `nervous smile, sweat drop, eyes sliding away` |
| 尷尬 | `flustered blush, hand raised awkwardly` |
| 下定決心 | `serious determined look, fist clenched` |

### 定存阿姨

模板：
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the right, {表情}, plain light gray background, same character design as the reference image
```
| 表情 | 填進 {表情} |
|---|---|
| 說教 | `stern face, index finger raised, lecturing` |
| 驕傲 | `proud smile, bankbook held up` |
| 驚訝 | `eyes wide, hand on cheek` |
| 懷念 | `nostalgic soft smile, looking down at the bankbook` |
| 衝過頭 | `over-excited sparkling eyes, both fists raised` |
| 釋懷 | `warm calm smile, bankbook tucked away` |

## 5. UI 參考稿（只看方向，實作用 CSS，不用交件）

**整體介面稿**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, mobile game UI mockup, vertical 9:16 phone screen, quiz show scene, top bar with a slanted gold score gauge, circular countdown timer at top right, character half-body portrait in the middle, slanted off-white dialogue box with a black name tag, four slanted black answer buttons with red number blocks at the bottom, blank placeholder bars instead of text
```
**對話框**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game dialogue box design sheet, slanted off-white parallelogram panel with thick black outline and offset hard shadow, small black name tag tab on the top left with a red stripe, blank placeholder lines, isolated on dark background
```
**選項按鈕**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, set of four slanted answer buttons for a quiz game, black parallelograms with white placeholder bars, red square number block on the left of each, one button highlighted in red and shifted right, isolated on dark background
```
**倒數計時與本金條**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game HUD elements sheet, circular countdown timer ring in red and black, slanted horizontal health gauge in gold with black outline, small gold coin icon, isolated on dark background, blank placeholder instead of numbers
```
**答對、答錯特效**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, two game effect frames side by side: left, gold radial burst lines with white flash and sparkles for a correct answer; right, red and black inverted screen with jagged crack shapes and shake lines for a wrong answer, no characters
```
**章節標題卡**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, chapter title card layout, full red background with halftone, giant black slanted band across the center left empty for a title, boss character silhouette in black on the right, burst lines, vertical 9:16
```
**頭目出場**
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, boss intro cut-in, three slanted horizontal strips sliding across the screen, top strip shows eyes, middle strip shows a hand gesture, bottom strip shows a smirk, red and black, dynamic motion lines, vertical 9:16
```

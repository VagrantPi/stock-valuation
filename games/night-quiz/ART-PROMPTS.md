# 深夜股海猜謎王：生圖 prompt（全部已組好，直接複製）

來源：Claude Docs 提案文件「背景與 UI 風格」「角色生圖 prompt」「角色表情差分」「分享素材與聲明」。每段已接好統一風格前綴、角度表寫法與負面 prompt；標 ★ 的是文件沒有、依遊戲需求補的。

## 1. 先定風格

這兩張已定稿，之後生角色與背景都拿它們當風格參考圖。主角穿黑西裝外套、喵董胸前沒有金幣徽章，都以這兩張為準。

**標題畫面**（9:16，1080×1920）✅ 已交件（`quiz/img/title.jpg`）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, key visual for a late-night quiz show game, silhouette of a young adult holding a smartphone on the left, white lucky cat host with a microphone on the right, city night skyline below, red diagonal light beams, large empty band across the middle for a title, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**學習頁入口海報 ★自行改寫**（2:3，900×1350）✅ 已交件（`promo/night-quiz/poster.jpg`）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, poster key visual for a late-night quiz show game, white lucky cat host in a black tuxedo with a red bow tie holding a vintage microphone in the center, young adult holding a smartphone in the lower left looking up at the cat, red diagonal light beams and halftone dots, city night skyline at the bottom, upper third left as dark empty space, vertical 2:3 poster, 900x1350

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

## 2. 角色角度表（定稿用）

每個角色先生這張，挑一張滿意的，之後立繪和表情都用「角色參考／圖生圖」帶這張、固定同一個 seed。

**主角**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, tired but curious eyes, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, black slacks, plain red sneakers with no logos or swoosh marks, holding a smartphone, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**喵董**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, anthropomorphic white lucky cat standing upright, round body, one paw raised in a beckoning gesture, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, sly half-closed eyes, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**梭哈哥**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, black slim trousers, holding a tall stack of plain unmarked casino chips in one hand, overconfident grin, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**恐慌姐**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, black skirt, clutching a smartphone that shows a red falling line chart, dark circles under her eyes, nervous posture, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**老王**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, khaki trousers, plain small waist bag, holding a smartphone with many chat bubbles floating out of it, warm smile, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**月光少爺**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, young man in his mid twenties, styled wavy black hair, trendy oversized designer-style jacket without any logos, white t-shirt, wide trousers, plain chunky sneakers, several plain unbranded shopping bags on one arm, fanning out blank credit cards in the other hand, carefree smile, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**定存阿姨**（全身四視角，淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, woman in her fifties, short permed black hair, cardigan over a floral blouse, long skirt, comfortable flat shoes, holding a thermos in one hand and an old bankbook in the other, warm but stern face, character turnaround sheet, the same character shown four times in a row: front view, three-quarter view, side profile view, back view, full body, neutral standing pose, consistent outfit and colors in every view, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

## 3. 對話立繪（遊戲現在用的，必交）

> 2026-12-25：對話時主角站左（程式會翻面朝中間）、其他角色站右，所以其他角色一律臉朝左（facing three-quarter to the left），才會面向畫面中間。

帶角度表當參考圖。生完去背成 PNG，約 800×960。檔名照標題括號。

**主角（me）・平常**（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, neutral calm expression, eyes on the viewer, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**喵董（miao）・主持笑**（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, big cheerful grin, raised paw waving, eyes closed in a happy arc, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**梭哈哥（suoha）・得意** ✅ 已交件（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, cocky wide grin, thumb pointing at himself, eyes gleaming, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**恐慌姐（panic）・恐慌** ✅ 已交件（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, eyes wide behind glasses, mouth open shouting, sweat drops, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**老王（wang）・熱情** ✅ 已交件（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, big warm smile, waving the phone, eyebrows up, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**月光少爺（moon）・炫耀** ✅ 已交件（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, proud grin, showing off the jacket collar, blank credit cards fanned out, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**定存阿姨（auntie）・說教** ✅ 已交件（半身、去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, stern face, index finger raised, lecturing, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**喵董魔王版（miao-boss）** ✅ 已交件（半身、去背；過場五、最終章）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of the same white lucky cat host seen from a low angle, red collar with a golden bell, black tuxedo jacket with the collar turned up, red bow tie, eyes glowing gold, menacing but playful smile, dark red shadows across the face, facing three-quarter to the left, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

## 4. 背景（必交）

9:16 直式，重要的東西放上半部（下半部會被對話框蓋住）。

**節目主舞台（bg-stage）★補直式**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, empty game show stage at night, single spotlight, audience in silhouette, red and black diagonal light beams, vertical 9:16, main details in the upper half

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**後台走廊（bg-hall）**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, narrow backstage corridor of a TV studio at night, cables on the floor, equipment cases, one flickering ceiling light, red emergency exit glow at the far end, strong diagonal perspective, empty, vertical 9:16, main details in the upper half

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**休息室（bg-lounge）**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, small green room behind a TV studio, worn sofa in the corner, old television glowing on the wall showing a red falling line, vending machine light, quiet and lonely mood, empty, vertical 9:16, main details in the upper half

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**空的觀眾席（bg-seats）**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, empty audience seats of a game show studio seen from the stage, rows of red seats fading into darkness, one spotlight beam cutting diagonally, dust in the light, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**主角套房・深夜（bg-room-night）★補直式**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, small studio apartment at night, desk with a white lucky cat figurine and a glowing smartphone, single desk lamp, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**主角套房・清晨（bg-room-dawn）用深夜那張圖生圖**（9:16，1080×1920）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, same small studio apartment, early morning, pale sunlight through blinds making diagonal stripes, desk with a white lucky cat figurine and a smartphone, calm hopeful mood, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

## 5. 加分背景（選配）

生好給我，我再接進程式。

**頭目背景：梭哈哥戰**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of towering stacks of plain unmarked casino chips looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, messy hair, wavy hair, curly hair
```

**頭目背景：恐慌姐戰**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a cracked red downward arrow looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**頭目背景：老王戰**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of swarms of chat bubbles looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**頭目背景：月光少爺戰**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a storm of receipts and blank credit cards looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**頭目背景：定存阿姨戰**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, abstract boss battle backdrop, radial burst lines from the center, giant silhouette motif of a giant old bankbook and a thermos looming in the background, red and black split diagonally, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, curly brown hair
```

**魔王背景（最終章）**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, dark throne-like stage, enormous shadow of a lucky cat with one paw raised cast on the back wall, gold coins floating, single spotlight from above, menacing yet playful, vertical 9:16, center left empty for a character

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**宵夜攤（片尾彩蛋）★補直式**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, late-night street food stall, five people laughing around one table, warm lanterns, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

## 6. 分享卡與 logo（選配）

分享卡角色要去背，背景已改成 transparent。

**分享卡底圖**（1200×630） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, wide banner background, crimson red and ink black split by a sharp diagonal cut from lower left to upper right, large halftone dot gradient on the red side, thin gold stripe along the cut, scattered angular shards and a faint rising candlestick chart silhouette in the black area, empty center for overlay, no characters, 1200x630

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**分享卡角色：股海猜謎王（喵董得意＋王冠）**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, smug half-closed eyes, sly smirk, paw on hip, transparent background, same character design as the reference image, holding a golden crown above its head

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**分享卡角色：冷靜投資人（喵董溫柔＋比讚）**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, gentle soft smile, ears relaxed, paw over chest, transparent background, same character design as the reference image, giving a thumbs up

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**分享卡角色：猜謎見習生（主角自信＋新手徽章）**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, confident small smile, sharp eyes, chin slightly raised, transparent background, same character design as the reference image, holding a red beginner badge

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**單章通關卡：梭哈哥・釋然**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, sheepish honest smile, scratching the back of his head, transparent background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**單章通關卡：恐慌姐・被說服**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, blinking in surprise, hand over mouth, tension leaving her face, transparent background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**單章通關卡：老王・開心**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, relaxed laughing smile, eyes crinkled, transparent background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**單章通關卡：月光少爺・下定決心**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, serious determined look, fist clenched, transparent background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**單章通關卡：定存阿姨・釋懷**（去背）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, warm calm smile, bankbook tucked away, transparent background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**主徽記**（淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, emblem icon, white lucky cat head in profile with a red collar and golden bell, a crescent moon behind it, a red candlestick chart rising through the moon, a bold question mark shape formed by the cat's raised paw, enclosed in an angular cut-out badge shape, thick black outline, centered, plain light gray background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**App 圖示**（1024×1024）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, app icon, rounded square, crimson red background with halftone dots, white lucky cat face front view with one eye winking, small gold coin on its forehead, thick black outline, simple and readable at small size, centered, 1024x1024

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**標題畫面 logo 背板**（9:16）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, title screen backdrop, ink black background, explosive crimson red starburst from the center, sharp diagonal shards flying outward, halftone dots, gold sparks, empty center area for a logo, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**稱號：股海猜謎王**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, golden crown on top of a red badge, white lucky cat paw holding a microphone, gold sparkles, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**稱號：冷靜投資人**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, red badge with a calm white crescent moon and a steady horizontal line chart, small gold star, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**稱號：猜謎見習生**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, white badge with a red question mark and a small sprout, simple and friendly, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：不梭哈**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a pile of plain unmarked casino chips cut in half by a red slash, small padlock, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：不慌**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a cracked red down arrow wrapped in a calm white bandage, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：不聽明牌**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a smartphone chat bubble with a red cross mark over it, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：不月光**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, a blank credit card locked inside a piggy bank silhouette, gold coin, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：不只定存**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, an old bankbook beside a small pie chart with three slices, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**徽章：喵董認證**（512×512） ✅ 已交件
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game achievement badge icon, golden lucky cat paw print stamp, crown and crescent moon, angular cut-out badge shape tilted about 10 degrees, thick black outline, hard cel shadow, centered, plain light gray background, square 512x512

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

## 7. 表情差分（之後做「依台詞換表情」才需要）

全部 44 張。只想先做一部分：頭目各做 平常／得意／崩潰，主角 平常／驚訝／自信，喵董 主持笑／得意／魔王。要做說話嘴型，每張再生一次並在最後加 , mouth open mid-speech。

**主角・平常**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, neutral calm expression, eyes on the viewer, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・疲倦猶豫**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, tired eyes, slight frown, staring at the phone, hesitant, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・驚訝**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, wide eyes, eyebrows raised, mouth slightly open, leaning back, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・思考**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, one hand on chin, eyes looking up and to the side, focused, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・慌張**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, sweat drop on temple, gritted teeth, eyes darting, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・自信**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, confident small smile, sharp eyes, chin slightly raised, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**主角・安心**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, vertical 2:3 framing, half-body portrait of an androgynous young adult in their early twenties, short spiky messy jet-black hair with loose strands over the forehead, open black blazer with sleeves pushed up over an oversized white button-up shirt, black lanyard with a blank white ID badge, holding a smartphone, facing three-quarter to the left, soft relieved smile, eyes half closed, shoulders relaxed, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, nike, brown hair, curly hair, wavy hair, brown jacket, soft painterly shading, realistic face
```

**喵董・主持笑**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, big cheerful grin, raised paw waving, eyes closed in a happy arc, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・得意**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, smug half-closed eyes, sly smirk, paw on hip, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・毒舌**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, one eyebrow raised, deadpan stare, mouth flat, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・嚴肅**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, serious narrowed eyes, mouth closed, microphone lowered, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・溫柔**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, gentle soft smile, ears relaxed, paw over chest, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・眨眼**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, one eye winking, playful tiny smile, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**喵董・魔王**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of an anthropomorphic white lucky cat host, round body, red collar with a golden bell, black tuxedo jacket and red bow tie, holding a vintage microphone, facing three-quarter to the left, eyes glowing gold, wide menacing grin showing fangs, shadow over upper face, low angle, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**梭哈哥・平常**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, easygoing grin, relaxed posture, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**梭哈哥・得意**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, cocky wide grin, thumb pointing at himself, eyes gleaming, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**梭哈哥・不屑**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, smirk, eyes rolled to the side, chin up, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**梭哈哥・崩潰**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, jaw dropped, hands gripping hair, chips falling from hands, sweat flying, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**梭哈哥・落寞**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, eyes downcast, small sad smile, hugging an empty chip box, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**梭哈哥・釋然**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a man in his late twenties, neatly slicked-back black hair, plain sunglasses pushed up on his head, open-collar red patterned shirt, thin gold chain, holding plain unmarked casino chips, facing three-quarter to the left, sheepish honest smile, scratching the back of his head, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, messy hair, wavy hair, curly hair
```

**恐慌姐・平常**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, tense polite smile, glasses slightly crooked, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**恐慌姐・恐慌**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, eyes wide behind glasses, mouth open shouting, sweat drops, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**恐慌姐・崩潰大哭**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, streaming tears, mouth wobbling, phone pressed to chest, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**恐慌姐・低落回憶**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, eyes looking down and away, faint sad smile, phone lowered, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**恐慌姐・被說服**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, blinking in surprise, hand over mouth, tension leaving her face, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**恐慌姐・平靜**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman around thirty, messy black high ponytail, large round glasses, beige office cardigan over a white blouse, clutching a smartphone, facing three-quarter to the left, calm gentle smile, glasses straight, phone put away, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**老王・熱情**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, big warm smile, waving the phone, eyebrows up, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**老王・神秘耳語**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, leaning in, hand cupped by mouth, eyes darting sideways, secretive grin, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**老王・尷尬**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, awkward laugh, rubbing the back of his neck, eyes avoiding, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**老王・寂寞**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, looking at the phone with a lonely soft expression, shoulders slumped, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**老王・下定決心**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, gentle determined smile, phone held to his ear, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**老王・開心**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a friendly retired man in his sixties, short gray hair, reading glasses on the tip of his nose, plain navy polo shirt, holding a smartphone, facing three-quarter to the left, relaxed laughing smile, eyes crinkled, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**月光少爺・炫耀**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, proud grin, showing off the jacket collar, blank credit cards fanned out, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**月光少爺・得意**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, carefree laugh, one hand waving dismissively, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**月光少爺・被帳單嚇到**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, face pale, eyes bulging, holding a long receipt, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**月光少爺・心虛**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, nervous smile, sweat drop, eyes sliding away, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**月光少爺・尷尬**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, flustered blush, hand raised awkwardly, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**月光少爺・下定決心**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a young man in his mid twenties, styled wavy black hair, trendy oversized jacket without any logos, white t-shirt, holding blank credit cards, facing three-quarter to the left, serious determined look, fist clenched, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair
```

**定存阿姨・說教**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, stern face, index finger raised, lecturing, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**定存阿姨・驕傲**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, proud smile, bankbook held up, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**定存阿姨・驚訝**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, eyes wide, hand on cheek, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**定存阿姨・懷念**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, nostalgic soft smile, looking down at the bankbook, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**定存阿姨・衝過頭**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, over-excited sparkling eyes, both fists raised, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

**定存阿姨・釋懷**（半身、淺灰底）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, half-body portrait of a woman in her fifties, short permed black hair, cardigan over a floral blouse, holding an old bankbook and a thermos, facing three-quarter to the left, warm calm smile, bankbook tucked away, plain light gray background, same character design as the reference image

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh, brown hair, curly brown hair
```

## 8. UI 參考稿（只看方向，不用交）

實作用 CSS，生一張整體介面稿看感覺就好。

**整體介面稿**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, mobile game UI mockup, vertical 9:16 phone screen, quiz show scene, top bar with a slanted gold score gauge, circular countdown timer at top right, character half-body portrait in the middle, slanted off-white dialogue box with a black name tag, four slanted black answer buttons with red number blocks at the bottom, blank placeholder bars instead of text

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**對話框**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game dialogue box design sheet, slanted off-white parallelogram panel with thick black outline and offset hard shadow, small black name tag tab on the top left with a red stripe, blank placeholder lines, isolated on dark background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**選項按鈕**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, set of four slanted answer buttons for a quiz game, black parallelograms with white placeholder bars, red square number block on the left of each, one button highlighted in red and shifted right, isolated on dark background

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**倒數與本金條**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, game HUD elements sheet, circular countdown timer ring in red and black, slanted horizontal health gauge in gold with black outline, small gold coin icon, isolated on dark background, blank placeholder instead of numbers

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**答對答錯特效**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, two game effect frames side by side: left, gold radial burst lines with white flash and sparkles for a correct answer; right, red and black inverted screen with jagged crack shapes and shake lines for a wrong answer, no characters

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**章節標題卡**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, chapter title card layout, full red background with halftone, giant black slanted band across the center left empty for a title, boss character silhouette in black on the right, burst lines, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

**頭目出場**（參考）
```
original stylish anime game art, high-contrast palette limited to crimson red #D7141A, ink black #111111 and off-white #F5F2EB with small gold #F2C230 accents, sharp diagonal composition tilted about 10 degrees, angular cut-out shapes, halftone dot shading, thick clean black outlines, flat cel shading with hard-edged shadows, graphic pop-art energy, bold negative space, crisp vector-like finish, no text, no letters, no logos, boss intro cut-in, three slanted horizontal strips sliding across the screen, top strip shows eyes, middle strip shows a hand gesture, bottom strip shows a smirk, red and black, dynamic motion lines, vertical 9:16

Negative prompt: text, letters, chinese characters, watermark, logo, brand names, signature, mask, playing cards, realistic photo, 3d render, soft gradients, pastel colors, low contrast, muddy colors, blurry, extra fingers, deformed hands, brand logo on clothing, apple logo, credit card logo, sneaker logo, swoosh
```

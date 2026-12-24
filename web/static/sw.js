// Service worker：讓網站可「安裝成 App」，並快取資源加快第二次以後的載入。
// - 帶 ?v= 的 CSS/JS（發布時加的版本號）與 vendor/（echarts、字體）：先用快取（版本一變網址就變，不會拿到舊檔）
// - 其餘（HTML、data/*.json、本機開發不帶版本號的檔案）：先走網路拿最新，斷線時退回快取
// VERSION 由 scripts/publish_pages.sh 每次發布時替換；版本變了會清掉舊快取
const VERSION = "__V__";
const CACHE = `sv-${VERSION}`;

// 安裝時預先快取本版的頁面、CSS/JS、字體、圖表程式與「全部資料」：第一次開任一頁之後，換頁、換股票都直接讀快取。
// 只在正式發布（VERSION 已被替換）時做；個別檔案失敗不影響安裝（之後用到時再抓）。
// ⚠ 資料（data/*.json?v=版本）同版本內一律走快取＝一天只更新一次。改成即時股價前先看 docs/development.md「快取」。
const DEV = VERSION.startsWith("__");
async function precache() {
  if (DEV) return;
  const q = `?v=${VERSION}`, cache = await caches.open(CACHE);
  const urls = ["./", "index.html", "fair.html", "stock.html", "calendar.html", "learn.html", "game.html", "hunt.html", "quiz.html", "yue.html", "privacy.html", "read.html", "read-compound.html", "read-inflation.html", "read-diversify.html", "read-dca.html", "read-hold.html", "read-emergency.html", "read-share.html", "read-eps.html", "read-pe.html", "read-yield.html", "read-growth.html", "read-ruler.html",
    ...["style.css", "glossary.js", "fav.js", "sync-google.js", "home.js", "overview.js", "engine.js", "cover.js", "app.js", "calendar.js", "settings.js", "learn/questions.json", "games.js", "games.json", "read.js", "read.css", "game.js", "game-share.js", "game-scenes.js", "game-paper.js", "game-rules.js", "game/cards.json", "game/history.json", "game/icons.json",
      "hunt.js", "hunt-rules.js", "hunt-ai.js", "hunt-3d.js", "hunt/config.json", "hunt/cards.json", "hunt/questions.json", "hunt/terms.json", "hunt/tutorial.json",
      "quiz.js", "quiz-rules.js", "quiz-ui.js", "quiz/config.json", "quiz/story.json", "quiz/ch1.json", "quiz/ch2.json", "quiz/ch3.json", "quiz/ch4.json", "quiz/ch5.json", "quiz/ch6.json", "quiz-share.js", "quiz/kline.json",
      "yue.js", "yue-board.js", "yue-rules.js", "yue-solver.js", "yue/levels.json", "yue/questions.json", "yue/copy.json", "yue/story.json"].map((f) => f + q), "game/cover.webp", "game/cover-w.webp", "game/births.webp", "game/round.woff2", "poster/free-road.webp",  // three.js 不預抓：進學習頁才載入（vendor/ 用到才快取）
    "vendor/fonts/archivo-latin-wdth-normal.woff2", "vendor/fonts/noto-serif-tc-700.woff2", "vendor/fonts/noto-serif-tc-900.woff2", "vendor/echarts.min.js", "vendor/qrcode/qrcode.js",
    `data/summary.json${q}`, `data/events.json${q}`];
  try {
    const sum = await (await fetch(`data/summary.json${q}`)).json();
    for (const s of sum.stocks) urls.push(`data/history/${encodeURIComponent(s.ticker)}.json${q}`, ...(s.logo ? [s.logo + q] : []));
  } catch {}
  await Promise.allSettled(urls.map(async (u) => { const r = await fetch(u); if (r.ok) await cache.put(u, r); }));
}
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(precache()); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}
async function networkFirst(req) {
  const shared = req.mode === "navigate" && /[?&](f|card)=/.test(req.url);  // 桌遊的分享連結每個人都不同，不要每個都存一份（斷線時會退回 game.html）
  try {
    const res = await fetch(req);
    if (res.ok && !shared) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const immutable = url.searchParams.has("v") || url.pathname.includes("/vendor/");
  e.respondWith(immutable ? cacheFirst(req) : networkFirst(req));
});

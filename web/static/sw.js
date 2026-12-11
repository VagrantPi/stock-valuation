// Service worker：讓網站可「安裝成 App」，並快取資源加快第二次以後的載入。
// - 帶 ?v= 的 CSS/JS（發布時加的版本號）與 vendor/（echarts、字體）：先用快取（版本一變網址就變，不會拿到舊檔）
// - 其餘（HTML、data/*.json、本機開發不帶版本號的檔案）：先走網路拿最新，斷線時退回快取
// VERSION 由 scripts/publish_pages.sh 每次發布時替換；版本變了會清掉舊快取
const VERSION = "__V__";
const CACHE = `sv-${VERSION}`;

self.addEventListener("install", () => self.skipWaiting());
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
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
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

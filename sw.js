// 離線快取。VERSION 與 FILES 由 tools/release.py 自動更新，請勿手動修改清單。
const VERSION = '1240006d35';
const FILES = [
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/audio.js",
  "js/data.js",
  "js/kit.js",
  "js/main.js",
  "js/toys.js",
  "js/world/life.js",
  "js/world/nature.js",
  "js/world/town.js",
  "fonts/kn-serif.woff2",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "vendor/gsap.min.js",
  "vendor/rapier.js",
  "vendor/three.min.js",
  "vendor/Tone.js"
];
const CACHE = 'kakunodate-' + VERSION, BASE = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  // 逐批下載，繞過瀏覽器的舊快取；任何一個檔案失敗就不啟用新版
  for (let i = 0; i < FILES.length; i += 6) await Promise.all(FILES.slice(i, i + 6).map(async f => {
    const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(new URL(f, BASE).href, r);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^kakunodate-/.test(k) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? BASE + 'index.html' : u.origin + u.pathname;
    const hit = await c.match(key); if (hit) return hit;
    try { return await fetch(e.request); } catch (err) { if (e.request.mode === 'navigate') { const p = await c.match(BASE + 'index.html'); if (p) return p; } throw err; }
  })());
});

// Keeps the home-screen app up to date and lets it work offline.
// App files: always ask the network for the newest copy (bypassing the
// browser's 10-minute cache), and fall back to the saved copy when offline.
// Recorded clips: play the saved copy at once and refresh it in the background.
const CACHE = 'masri-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Leave other sites, non-GET requests and audio streaming (Range) alone.
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  if (/\/audio\/.+\.mp3$/.test(url.pathname)) e.respondWith(clipFirst(req, e));
  else e.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.status === 200) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function clipFirst(req, e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const fresh = fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.status === 200) cache.put(req, res.clone());
    return res;
  });
  if (hit) {
    e.waitUntil(fresh.catch(() => {}));
    return hit;
  }
  return fresh;
}

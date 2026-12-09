// Keeps the home-screen app up to date and lets it work offline.
// App files: always ask the network for the newest copy (bypassing the
// browser's 10-minute cache), and fall back to the saved copy when offline.
// Recorded clips work the same way, since a clip can be remade under the same
// name (the server answers "not modified" when it wasn't, so this is cheap).
const CACHE = 'masri-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Leave other sites, non-GET requests and audio streaming (Range) alone.
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  e.respondWith(networkFirst(req));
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

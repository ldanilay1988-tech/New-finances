const CACHE = 'fino-v3.30.0';
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

// Install: cache all assets
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => {
      return cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))).catch((err) => {
        console.warn('Cache addAll failed', err);
      });
    })
  );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for offline, network update in background
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      // Return cached immediately if available
      const fetchPromise = fetch(req, { cache: 'no-cache' }).then((res) => {
        // Update cache in background
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached); // Fall back to cache if network fails

      return req.mode === 'navigate' ? fetchPromise.then((r) => r || cached) : (cached || fetchPromise);
    })
  );
});

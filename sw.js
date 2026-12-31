const CACHE = 'fino-v3.39.0';
const ASSETS = [
  './index.html',
  './app.js?v=3.39.0',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

// Install only succeeds when everything is stored, so a bad connection never replaces a working copy
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fino-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function store(req, res) {
  if (res && res.status === 200) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}

// The page opens at once from the saved copy. A new version is installed in the background
// (the browser compares sw.js) and shows on the next launch. The saved page is only written
// during install, so it always matches the saved app.js.
function page(req) {
  return caches.match('./index.html').then((hit) => hit || fetch(req, { cache: 'no-cache' }));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    event.respondWith(page(req));
    return;
  }
  const network = () => fetch(req).then((res) => store(req, res));
  // A reload (also the update button) wants a fresh copy, but still works offline
  if (req.cache === 'reload') {
    event.respondWith(network().catch(() => caches.match(req)));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || network()));
});

const V = 'FreeCloud-v4';
const SHELL = ['/', '/index.html', '/app.js', '/manifest.json', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];
const CDN = [
  'https://cdn.tailwindcss.com/3.4.17',
  'https://cdnjs.cloudflare.com/ajax/libs/localforage/1.10.0/localforage.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(V);
      await c.addAll(SHELL);
      // CDN-скрипты кладём как no-cors (opaque), этого достаточно для <script src>
      await Promise.all(
        CDN.map((u) => fetch(u, { mode: 'no-cors' }).then((r) => c.put(u, r)).catch(() => {}))
      );
      self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.startsWith('/api/')) return; // API и аудио — только сеть
  if (u.origin !== location.origin && !CDN.includes(r.url)) return; // чужие картинки не кэшируем

  e.respondWith(
    (async () => {
      try {
        const res = await fetch(r);
        if (res && (res.ok || res.type === 'opaque')) {
          const c = await caches.open(V);
          c.put(r, res.clone());
        }
        return res;
      } catch (_) {
        const hit = await caches.match(r, { ignoreSearch: true });
        if (hit) return hit;
        if (r.mode === 'navigate') return (await caches.match('/index.html')) || Response.error();
        return Response.error();
      }
    })()
  );
});

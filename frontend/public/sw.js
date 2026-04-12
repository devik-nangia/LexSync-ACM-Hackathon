/* eslint-disable no-restricted-globals */

// Simple, dependency-free service worker that:
// - Caches the app shell (index.html + manifest + icons)
// - Caches same-origin static assets as they are fetched (JS/CSS/fonts/images)
// - Avoids caching API requests
//
// This is intentionally minimal to complement LexSync's IndexedDB-first offline sync.

const CACHE_NAME = 'lexsync-shell-v2';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/lexsync_logo.png',
  '/lexsync_logo.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => (key === CACHE_NAME ? Promise.resolve() : caches.delete(key))))
    ).then(() => self.clients.claim())
  );
});

function isApiRequest(url) {
  return url.pathname.startsWith('/api') || url.pathname.startsWith('/api/v1');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Only handle same-origin requests.
  if (url.origin !== self.location.origin) return;

  // Never cache API calls.
  if (isApiRequest(url)) return;

  // SPA navigation: try network, fall back to cached index.html (or a minimal offline response).
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match('/index.html');
        return (
          cached ||
          new Response('Offline', {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        );
      })
    );
    return;
  }

  // Hashed Vite assets: network-first so new deploys always pick up fresh JS/CSS (cache-first
  // + empty 504 fallback was serving blank stylesheets when fetch failed briefly).
  const isViteHashedAsset = /\/assets\/[^/]+\.(css|js)$/.test(url.pathname);
  if (isViteHashedAsset) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok && res.type === 'basic') {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(req, res.clone());
          }
          return res;
        } catch {
          const cached = await caches.match(req);
          if (cached) return cached;
          return Response.error();
        }
      })()
    );
    return;
  }

  // Other static files: cache-first.
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) return cached;

      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put(req, copy);
        }
        return res;
      } catch {
        const again = await caches.match(req);
        if (again) return again;
        return Response.error();
      }
    })()
  );
});

const CACHE_NAME = 'quran-cognitive-os-v4';
const PRESERVED_CACHES = new Set([
  CACHE_NAME,
  'quran-cognitive-os-v2',
  'quran-models-cache-v2',
]);

const PRECACHE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192x192.svg',
  '/icons/icon-512x512.svg',
  '/fonts/UthmanicHafs1_Ver09_fixed.woff2',
  '/fonts/UthmanicHafs1_Ver09.woff2',
  '/fonts/UthmanTN1_Ver10.woff2',
  '/fonts/UthmanTN1B_Ver10.woff2',
  '/fonts/AmiriQuran-Regular.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    })
    // NOTE: no skipWaiting() here. Activating a new SW immediately would let
    // activate() delete the cache the still-open pages are running from.
    // The page asks for activation explicitly (see the message handler) once
    // it is ready to reload into the new build.
  );
});

// Explicit opt-in from the page: activate the waiting worker now.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!PRESERVED_CACHES.has(key)) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Large model chunks: do not put them through the SW stream-cloning path
  // while they are first downloaded, but DO serve them from Cache Storage when
  // they are already cached. The offline installer stores these chunks, and
  // without this the cached bytes could never satisfy an offline request.
  if (url.origin === self.origin && url.pathname.startsWith('/models/zipformer_parts/')) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  // Cache-first for fonts and static assets
  if (
    url.origin === self.origin &&
    (url.pathname.startsWith('/_next/static/') ||
     url.pathname.startsWith('/fonts/') ||
     url.pathname.startsWith('/icons/') ||
     url.pathname.startsWith('/sherpa-wasm/') ||
     url.pathname.startsWith('/models/'))
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
            }
            return networkResponse;
          })
          .catch(() => {
            return new Response('', { status: 504, statusText: 'Offline asset unavailable' });
          });
      })
    );
    return;
  }

  // Cache-first for Quran word-by-word pronunciation audio from audio.qurancdn.com
  if (url.hostname === 'audio.qurancdn.com') {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((networkResponse) => {
          // Cross-origin media/audio requested by an <audio> element is
          // no-cors, so a successful response is OPAQUE with status 0 — not
          // 200. Cache it too, otherwise word-by-word recitation audio can
          // never be served offline.
          const cacheable =
            networkResponse &&
            (networkResponse.status === 200 || networkResponse.type === 'opaque');
          if (cacheable) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        }).catch(() => {
          return new Response(new Uint8Array(0), { status: 404, statusText: 'Offline audio not cached' });
        });
      })
    );
    return;
  }

  // Stale-while-revalidate for page navigation and API requests
  event.respondWith(
    caches.match(request).then((cached) => {
      const networked = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const cacheCopy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, cacheCopy));
          }
          return response;
        })
        .catch(async () => {
          // If offline and not in cache, fallback to root for navigation or valid error Response otherwise
          if (request.mode === 'navigate') {
            return (
              (await caches.match('/')) ||
              new Response('Offline', { status: 503, statusText: 'Offline' })
            );
          }
          return Response.error();
        });

      return cached || networked;
    })
  );
});

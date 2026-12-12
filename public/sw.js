// First Pacific Bank - Cleanup Service Worker
// Automatically purges stale cached bundles and unregisters itself to prevent module duplication errors

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    }).then(() => {
      return self.clients.claim();
    }).then(() => {
      if (self.registration && typeof self.registration.unregister === 'function') {
        return self.registration.unregister();
      }
    })
  );
});

// Direct network passthrough for all traffic without caching
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});

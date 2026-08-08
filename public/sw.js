// Service Worker for Sistem Bagian Umum IAI STIBA Makassar

const CACHE_NAME = 'stiba-sarpras-cache-v3';

// Basic core assets to cache on install for full offline startup
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://ruangan.netlify.app/logo.png' // App Icon / Logo
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Warm up caching. If some fail, we can gracefully catch them.
      return Promise.allSettled(
        PRECACHE_ASSETS.map(url => cache.add(url))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Cleaning old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Stale-while-revalidate strategy for same-origin GET requests
self.addEventListener('fetch', (event) => {
  // Only handle GET requests and local same-origin pathways or assets 
  if (event.request.method !== 'GET') return;
  
  const url = new URL(event.request.url);
  
  // Skip GCP or external dynamic APIs (like Firebase Auth/Firestore) to let Firebase SDK handle them
  if (url.origin !== self.location.origin) {
    // Only cache known static images or libraries
    if (url.href.includes('googleapis') || url.href.includes('gstatic') || url.href.includes('placehold.co')) {
      event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          return fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const cacheCopy = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cacheCopy));
            }
            return networkResponse;
          }).catch(() => new Response("Offline image placeholder offline", { status: 503 }));
        })
      );
      return;
    }
    return;
  }
  
  // SPA Routing: Try to load from network first so we always display the latest build. Fallback to cache when offline.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const cacheCopy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/', cacheCopy);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match('/').then((response) => {
            return response || caches.match('/index.html');
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch in background to update cache (stale-while-revalidate)
        fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, networkResponse);
            });
          }
        }).catch(() => {/* Keep quiet on network offline */});
        
        return cachedResponse;
      }
      
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }
        
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        
        return networkResponse;
      }).catch(() => {
        // If it's a static image, maybe return placeholder
        if (event.request.destination === 'image') {
          return caches.match('https://ruangan.netlify.app/logo.png');
        }
      });
    })
  );
});

// Listen for connection recovery sync from browser
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-reports' || event.tag === 'sync') {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'SYNC_REPORTS' });
        });
      })
    );
  }
});

// Direct communication messaging
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PING') {
    event.ports[0].postMessage({ type: 'PONG' });
  }
  
  if (event.data && event.data.type === 'SYNC_NOW') {
    self.clients.matchAll().then((clients) => {
      clients.forEach((client) => {
        client.postMessage({ type: 'SYNC_REPORTS' });
      });
    });
  }
});

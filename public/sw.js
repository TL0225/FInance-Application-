// Lightweight Service Worker for Finance App
const CACHE_NAME = 'finance-app-v1';
const STATIC_CACHE_NAME = 'finance-app-static-v1';
const DYNAMIC_CACHE_NAME = 'finance-app-dynamic-v1';

// Check if we're in a supported environment
const isSupported = typeof caches !== 'undefined' && typeof importScripts !== 'undefined';

// Resources to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/src/main.tsx',
  '/src/App.tsx',
  '/styles/globals.css',
  // Add other static assets as needed
];

// Cache strategies
const CACHE_STRATEGIES = {
  CACHE_FIRST: 'cache-first',
  NETWORK_FIRST: 'network-first',
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate',
  NETWORK_ONLY: 'network-only',
  CACHE_ONLY: 'cache-only'
};

// Route-based caching rules
const CACHE_RULES = [
  {
    pattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
    strategy: CACHE_STRATEGIES.CACHE_FIRST,
    cacheName: STATIC_CACHE_NAME,
    maxEntries: 100,
    maxAgeSeconds: 30 * 24 * 60 * 60 // 30 days
  },
  {
    pattern: /\.(?:js|css)$/,
    strategy: CACHE_STRATEGIES.STALE_WHILE_REVALIDATE,
    cacheName: STATIC_CACHE_NAME,
    maxEntries: 50,
    maxAgeSeconds: 7 * 24 * 60 * 60 // 7 days
  },
  {
    pattern: /^https:\/\/fonts\.googleapis\.com/,
    strategy: CACHE_STRATEGIES.CACHE_FIRST,
    cacheName: 'google-fonts',
    maxEntries: 10,
    maxAgeSeconds: 365 * 24 * 60 * 60 // 1 year
  },
  {
    pattern: /^https:\/\/api\./,
    strategy: CACHE_STRATEGIES.NETWORK_FIRST,
    cacheName: DYNAMIC_CACHE_NAME,
    maxEntries: 100,
    maxAgeSeconds: 5 * 60 // 5 minutes
  }
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  if (!isSupported) return;
  
  console.log('[SW] Installing service worker...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        // Only cache essential assets to reduce memory usage
        return cache.addAll(['/']);
      })
      .then(() => {
        console.log('[SW] Essential assets cached');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Failed to cache static assets:', error);
      })
  );
});

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE_NAME && 
                cacheName !== DYNAMIC_CACHE_NAME &&
                cacheName !== 'google-fonts') {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] Service worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - handle requests with caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  // Find matching cache rule
  const rule = CACHE_RULES.find(rule => rule.pattern.test(request.url));
  
  if (rule) {
    event.respondWith(handleCacheStrategy(request, rule));
  } else {
    // Default strategy for unmatched requests
    event.respondWith(
      caches.match(request)
        .then((response) => {
          return response || fetch(request);
        })
    );
  }
});

// Handle different caching strategies
async function handleCacheStrategy(request, rule) {
  const cache = await caches.open(rule.cacheName);
  
  switch (rule.strategy) {
    case CACHE_STRATEGIES.CACHE_FIRST:
      return cacheFirst(request, cache, rule);
    
    case CACHE_STRATEGIES.NETWORK_FIRST:
      return networkFirst(request, cache, rule);
    
    case CACHE_STRATEGIES.STALE_WHILE_REVALIDATE:
      return staleWhileRevalidate(request, cache, rule);
    
    case CACHE_STRATEGIES.NETWORK_ONLY:
      return fetch(request);
    
    case CACHE_STRATEGIES.CACHE_ONLY:
      return cache.match(request);
    
    default:
      return cacheFirst(request, cache, rule);
  }
}

// Cache first strategy
async function cacheFirst(request, cache, rule) {
  try {
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // Check if cache is expired
      const cacheTime = cachedResponse.headers.get('sw-cache-time');
      if (cacheTime) {
        const age = Date.now() - parseInt(cacheTime);
        if (age < rule.maxAgeSeconds * 1000) {
          return cachedResponse;
        }
      }
    }
    
    // Fetch from network
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Clone the response before caching
      const responseToCache = networkResponse.clone();
      
      // Add cache timestamp
      const headers = new Headers(responseToCache.headers);
      headers.set('sw-cache-time', Date.now().toString());
      
      const modifiedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers
      });
      
      await cache.put(request, modifiedResponse);
      await cleanupCache(cache, rule.maxEntries);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Cache first strategy failed:', error);
    // Return cached response as fallback
    const cachedResponse = await cache.match(request);
    return cachedResponse || new Response('Offline', { status: 503 });
  }
}

// Network first strategy
async function networkFirst(request, cache, rule) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const responseToCache = networkResponse.clone();
      const headers = new Headers(responseToCache.headers);
      headers.set('sw-cache-time', Date.now().toString());
      
      const modifiedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers
      });
      
      await cache.put(request, modifiedResponse);
      await cleanupCache(cache, rule.maxEntries);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Network first strategy failed, falling back to cache:', error);
    const cachedResponse = await cache.match(request);
    return cachedResponse || new Response('Offline', { status: 503 });
  }
}

// Stale while revalidate strategy
async function staleWhileRevalidate(request, cache, rule) {
  const cachedResponse = await cache.match(request);
  
  // Start network request without waiting
  const networkPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse.ok) {
        const responseToCache = networkResponse.clone();
        const headers = new Headers(responseToCache.headers);
        headers.set('sw-cache-time', Date.now().toString());
        
        const modifiedResponse = new Response(responseToCache.body, {
          status: responseToCache.status,
          statusText: responseToCache.statusText,
          headers: headers
        });
        
        await cache.put(request, modifiedResponse);
        await cleanupCache(cache, rule.maxEntries);
      }
      return networkResponse;
    })
    .catch((error) => {
      console.error('[SW] Stale while revalidate network request failed:', error);
    });
  
  // Return cached response immediately if available
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // Wait for network if no cache
  return networkPromise;
}

// Cleanup cache entries when max is exceeded
async function cleanupCache(cache, maxEntries) {
  if (!maxEntries) return;
  
  const keys = await cache.keys();
  
  if (keys.length > maxEntries) {
    // Sort by cache time (oldest first)
    const sortedKeys = await Promise.all(
      keys.map(async (key) => {
        const response = await cache.match(key);
        const cacheTime = response?.headers.get('sw-cache-time') || '0';
        return { key, cacheTime: parseInt(cacheTime) };
      })
    );
    
    sortedKeys.sort((a, b) => a.cacheTime - b.cacheTime);
    
    // Delete oldest entries
    const keysToDelete = sortedKeys.slice(0, keys.length - maxEntries);
    await Promise.all(
      keysToDelete.map(({ key }) => cache.delete(key))
    );
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'finance-data-sync') {
    event.waitUntil(syncFinanceData());
  }
});

// Sync finance data when back online
async function syncFinanceData() {
  try {
    console.log('[SW] Syncing finance data...');
    
    // Get pending sync data from IndexedDB
    // This would integrate with your existing IndexedDB utils
    
    // For now, just notify the main app
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_COMPLETE',
        timestamp: Date.now()
      });
    });
    
    console.log('[SW] Finance data sync completed');
  } catch (error) {
    console.error('[SW] Finance data sync failed:', error);
  }
}

// Handle push notifications (for future use)
self.addEventListener('push', (event) => {
  console.log('[SW] Push received:', event);
  
  if (event.data) {
    const data = event.data.json();
    
    const options = {
      body: data.body || 'You have a new notification',
      icon: '/icon-192x192.png',
      badge: '/icon-72x72.png',
      data: data,
      actions: data.actions || []
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title || 'Finance App', options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event);
  
  event.notification.close();
  
  if (event.action) {
    // Handle action buttons
    console.log('[SW] Notification action:', event.action);
  }
  
  // Focus or open app
  event.waitUntil(
    clients.matchAll({ type: 'window' })
      .then((clients) => {
        if (clients.length > 0) {
          return clients[0].focus();
        }
        return self.clients.openWindow('/');
      })
  );
});

// Performance monitoring
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PERFORMANCE_REPORT') {
    console.log('[SW] Performance report:', event.data.metrics);
    
    // Store performance metrics for analysis
    // Could be sent to analytics service
  }
});
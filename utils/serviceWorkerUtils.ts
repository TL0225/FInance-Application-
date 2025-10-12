import { performanceLogger } from './performanceUtils';

export class ServiceWorkerManager {
  private static instance: ServiceWorkerManager;
  private registration: ServiceWorkerRegistration | null = null;
  private isOnline = navigator.onLine;
  private syncQueue: Array<{ action: string; data: any }> = [];

  private constructor() {
    this.setupOnlineOfflineHandlers();
  }

  static getInstance(): ServiceWorkerManager {
    if (!ServiceWorkerManager.instance) {
      ServiceWorkerManager.instance = new ServiceWorkerManager();
    }
    return ServiceWorkerManager.instance;
  }

  async register(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker not supported');
      return false;
    }

    try {
      performanceLogger.start('sw-registration');
      
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered:', this.registration);

      // Handle updates
      this.registration.addEventListener('updatefound', () => {
        const newWorker = this.registration!.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.notifyUpdate();
            }
          });
        }
      });

      // Listen for messages from service worker
      navigator.serviceWorker.addEventListener('message', this.handleServiceWorkerMessage);

      performanceLogger.end('sw-registration');
      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      performanceLogger.end('sw-registration');
      return false;
    }
  }

  async unregister(): Promise<boolean> {
    if (!this.registration) return false;

    try {
      const result = await this.registration.unregister();
      console.log('Service Worker unregistered:', result);
      return result;
    } catch (error) {
      console.error('Failed to unregister Service Worker:', error);
      return false;
    }
  }

  async update(): Promise<void> {
    if (!this.registration) return;

    try {
      await this.registration.update();
      console.log('Service Worker update check completed');
    } catch (error) {
      console.error('Service Worker update failed:', error);
    }
  }

  // Cache management
  async clearCache(cacheName?: string): Promise<void> {
    try {
      if (cacheName) {
        await caches.delete(cacheName);
        console.log(`Cache ${cacheName} cleared`);
      } else {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.log('All caches cleared');
      }
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  async getCacheInfo(): Promise<{ name: string; size: number }[]> {
    try {
      const cacheNames = await caches.keys();
      const cacheInfo = await Promise.all(
        cacheNames.map(async (name) => {
          const cache = await caches.open(name);
          const keys = await cache.keys();
          
          let size = 0;
          for (const key of keys) {
            const response = await cache.match(key);
            if (response) {
              const blob = await response.blob();
              size += blob.size;
            }
          }
          
          return { name, size };
        })
      );
      
      return cacheInfo;
    } catch (error) {
      console.error('Failed to get cache info:', error);
      return [];
    }
  }

  // Background sync
  async requestBackgroundSync(tag: string): Promise<boolean> {
    if (!this.registration) return false;

    try {
      if ('sync' in this.registration) {
        await (this.registration as any).sync.register(tag);
        console.log(`Background sync requested: ${tag}`);
        return true;
      }
      
      console.warn('Background sync not supported');
      return false;
    } catch (error) {
      console.error('Background sync request failed:', error);
      return false;
    }
  }

  // Offline queue management
  addToSyncQueue(action: string, data: any): void {
    this.syncQueue.push({ action, data });
    console.log('Added to sync queue:', action);
  }

  async processSyncQueue(): Promise<void> {
    if (!this.isOnline || this.syncQueue.length === 0) return;

    console.log(`Processing ${this.syncQueue.length} queued items`);
    
    const queue = [...this.syncQueue];
    this.syncQueue = [];

    for (const item of queue) {
      try {
        await this.processQueueItem(item);
      } catch (error) {
        console.error('Failed to process queue item:', error);
        // Re-queue failed items
        this.syncQueue.push(item);
      }
    }
  }

  private async processQueueItem(item: { action: string; data: any }): Promise<void> {
    // Emit event for the app to handle
    window.dispatchEvent(new CustomEvent('sw-sync-item', {
      detail: item
    }));
  }

  // Performance monitoring
  reportPerformanceMetrics(metrics: any): void {
    if (this.registration && this.registration.active) {
      this.registration.active.postMessage({
        type: 'PERFORMANCE_REPORT',
        metrics
      });
    }
  }

  // Push notifications (for future use)
  async subscribeToPushNotifications(): Promise<PushSubscription | null> {
    if (!this.registration) return null;

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        // You would need to generate VAPID keys for production
        applicationServerKey: this.urlBase64ToUint8Array('YOUR_VAPID_PUBLIC_KEY')
      });

      console.log('Push subscription created:', subscription);
      return subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  private setupOnlineOfflineHandlers(): void {
    window.addEventListener('online', () => {
      console.log('App is online');
      this.isOnline = true;
      this.processSyncQueue();
    });

    window.addEventListener('offline', () => {
      console.log('App is offline');
      this.isOnline = false;
    });
  }

  private handleServiceWorkerMessage = (event: MessageEvent) => {
    const { data } = event;
    
    switch (data.type) {
      case 'SYNC_COMPLETE':
        console.log('Sync completed:', data.timestamp);
        window.dispatchEvent(new CustomEvent('sw-sync-complete', { detail: data }));
        break;
        
      case 'CACHE_UPDATED':
        console.log('Cache updated:', data.url);
        break;
        
      default:
        console.log('Service Worker message:', data);
    }
  };

  private notifyUpdate(): void {
    // Notify the app that an update is available
    window.dispatchEvent(new CustomEvent('sw-update-available'));
  }

  get isServiceWorkerSupported(): boolean {
    return 'serviceWorker' in navigator;
  }

  get isRegistered(): boolean {
    return this.registration !== null;
  }

  get isOnlineStatus(): boolean {
    return this.isOnline;
  }
}

// Utility functions for performance monitoring
export const initializePerformanceMonitoring = () => {
  const swManager = ServiceWorkerManager.getInstance();
  
  // Monitor page load performance
  window.addEventListener('load', () => {
    setTimeout(() => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      const metrics = {
        loadTime: perfData.loadEventEnd - perfData.loadEventStart,
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
        firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
        firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
        timestamp: Date.now()
      };
      
      swManager.reportPerformanceMetrics(metrics);
    }, 0);
  });
  
  // Monitor memory usage
  if ('memory' in performance) {
    setInterval(() => {
      const memory = (performance as any).memory;
      swManager.reportPerformanceMetrics({
        type: 'memory',
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
        timestamp: Date.now()
      });
    }, 60000); // Every minute
  }
};

// Auto-register service worker
export const autoRegisterServiceWorker = async (): Promise<void> => {
  const swManager = ServiceWorkerManager.getInstance();
  
  if (swManager.isServiceWorkerSupported) {
    const registered = await swManager.register();
    
    if (registered) {
      console.log('Service Worker auto-registered successfully');
      initializePerformanceMonitoring();
    }
  }
};

export default ServiceWorkerManager;
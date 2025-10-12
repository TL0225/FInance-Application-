/**
 * Dynamic Memory Manager
 * Intelligently allocates and deallocates memory based on application needs
 */

interface MemoryPressureLevel {
  level: 'low' | 'medium' | 'high' | 'critical';
  percentage: number;
  shouldOptimize: boolean;
}

interface ComponentMemoryProfile {
  componentId: string;
  lastAccessed: number;
  memoryUsage: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  isActive: boolean;
}

interface MemoryAllocationStrategy {
  maxCacheSize: number;
  batchSize: number;
  virtualScrollThreshold: number;
  lazyLoadDistance: number;
  componentUnloadDelay: number;
}

class DynamicMemoryManager {
  private componentProfiles = new Map<string, ComponentMemoryProfile>();
  private memoryObserver: PerformanceObserver | null = null;
  private allocationStrategy: MemoryAllocationStrategy;
  private memoryPressure: MemoryPressureLevel = { level: 'low', percentage: 0, shouldOptimize: false };
  
  // WeakMap for automatic cleanup when components are garbage collected
  private componentCleanupRegistry = new WeakMap();
  
  // Memory pools for different data types
  private dataCache = new Map<string, { data: any; lastAccessed: number; size: number }>();
  private imageCache = new Map<string, { blob: Blob; lastAccessed: number; size: number }>();
  
  constructor() {
    this.allocationStrategy = this.getInitialStrategy();
    this.initializeMemoryMonitoring();
    this.startPeriodicOptimization();
  }

  private getInitialStrategy(): MemoryAllocationStrategy {
    const availableMemory = this.getAvailableMemory();
    
    if (availableMemory > 8000) { // 8GB+
      return {
        maxCacheSize: 500 * 1024 * 1024, // 500MB
        batchSize: 100,
        virtualScrollThreshold: 1000,
        lazyLoadDistance: 3,
        componentUnloadDelay: 30000 // 30 seconds
      };
    } else if (availableMemory > 4000) { // 4-8GB
      return {
        maxCacheSize: 200 * 1024 * 1024, // 200MB
        batchSize: 50,
        virtualScrollThreshold: 500,
        lazyLoadDistance: 2,
        componentUnloadDelay: 15000 // 15 seconds
      };
    } else { // <4GB
      return {
        maxCacheSize: 100 * 1024 * 1024, // 100MB
        batchSize: 25,
        virtualScrollThreshold: 250,
        lazyLoadDistance: 1,
        componentUnloadDelay: 5000 // 5 seconds
      };
    }
  }

  private getAvailableMemory(): number {
    // Estimate available memory in MB
    if ('memory' in performance) {
      const memInfo = (performance as any).memory;
      return memInfo.jsHeapSizeLimit / (1024 * 1024);
    }
    // Fallback estimation based on device characteristics
    return navigator.hardwareConcurrency * 1024; // Rough estimate
  }

  private initializeMemoryMonitoring(): void {
    // Monitor memory usage if supported
    if ('memory' in performance && PerformanceObserver) {
      try {
        this.memoryObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.entryType === 'measure') {
              this.updateMemoryPressure();
            }
          }
        });
        this.memoryObserver.observe({ entryTypes: ['measure'] });
      } catch (error) {
        console.warn('Memory monitoring not available:', error);
      }
    }

    // Fallback: periodic memory checks
    setInterval(() => {
      this.updateMemoryPressure();
    }, 5000);
  }

  private updateMemoryPressure(): void {
    if ('memory' in performance) {
      const memInfo = (performance as any).memory;
      const percentage = (memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit) * 100;
      
      let level: MemoryPressureLevel['level'];
      if (percentage > 90) level = 'critical';
      else if (percentage > 75) level = 'high';
      else if (percentage > 50) level = 'medium';
      else level = 'low';

      this.memoryPressure = {
        level,
        percentage,
        shouldOptimize: percentage > 60
      };

      // Adapt strategy based on memory pressure
      this.adaptAllocationStrategy();
    }
  }

  private adaptAllocationStrategy(): void {
    const currentStrategy = { ...this.allocationStrategy };
    
    switch (this.memoryPressure.level) {
      case 'critical':
        this.allocationStrategy.maxCacheSize = Math.min(currentStrategy.maxCacheSize * 0.25, 50 * 1024 * 1024);
        this.allocationStrategy.batchSize = Math.max(currentStrategy.batchSize * 0.25, 10);
        this.allocationStrategy.virtualScrollThreshold = Math.max(currentStrategy.virtualScrollThreshold * 0.5, 50);
        this.allocationStrategy.componentUnloadDelay = 1000; // Immediate cleanup
        break;
        
      case 'high':
        this.allocationStrategy.maxCacheSize = currentStrategy.maxCacheSize * 0.5;
        this.allocationStrategy.batchSize = Math.max(currentStrategy.batchSize * 0.5, 15);
        this.allocationStrategy.virtualScrollThreshold = Math.max(currentStrategy.virtualScrollThreshold * 0.75, 100);
        this.allocationStrategy.componentUnloadDelay = 2000;
        break;
        
      case 'medium':
        this.allocationStrategy.maxCacheSize = currentStrategy.maxCacheSize * 0.75;
        this.allocationStrategy.batchSize = Math.max(currentStrategy.batchSize * 0.75, 20);
        this.allocationStrategy.componentUnloadDelay = 5000;
        break;
        
      case 'low':
        // Restore to initial strategy
        this.allocationStrategy = this.getInitialStrategy();
        break;
    }
  }

  // Component lifecycle management
  registerComponent(componentId: string, priority: ComponentMemoryProfile['priority'] = 'medium'): void {
    const profile: ComponentMemoryProfile = {
      componentId,
      lastAccessed: Date.now(),
      memoryUsage: 0,
      priority,
      isActive: true
    };
    
    this.componentProfiles.set(componentId, profile);
  }

  updateComponentAccess(componentId: string): void {
    const profile = this.componentProfiles.get(componentId);
    if (profile) {
      profile.lastAccessed = Date.now();
      profile.isActive = true;
    }
  }

  unregisterComponent(componentId: string): void {
    const profile = this.componentProfiles.get(componentId);
    if (profile) {
      profile.isActive = false;
      
      // Schedule cleanup based on memory pressure
      setTimeout(() => {
        this.componentProfiles.delete(componentId);
        this.cleanupComponentData(componentId);
      }, this.allocationStrategy.componentUnloadDelay);
    }
  }

  private cleanupComponentData(componentId: string): void {
    // Remove cached data associated with this component
    for (const [key, value] of this.dataCache.entries()) {
      if (key.startsWith(componentId)) {
        this.dataCache.delete(key);
      }
    }
  }

  // Data caching with memory-aware eviction
  cacheData<T>(key: string, data: T, estimatedSize: number = 0): void {
    const actualSize = estimatedSize || this.estimateObjectSize(data);
    
    // Check if we need to evict data first
    this.ensureCacheSpace(actualSize);
    
    this.dataCache.set(key, {
      data,
      lastAccessed: Date.now(),
      size: actualSize
    });
  }

  getCachedData<T>(key: string): T | null {
    const cached = this.dataCache.get(key);
    if (cached) {
      cached.lastAccessed = Date.now();
      return cached.data as T;
    }
    return null;
  }

  private ensureCacheSpace(requiredSize: number): void {
    let currentCacheSize = 0;
    for (const cached of this.dataCache.values()) {
      currentCacheSize += cached.size;
    }

    if (currentCacheSize + requiredSize > this.allocationStrategy.maxCacheSize) {
      // Evict least recently used items
      const sortedEntries = Array.from(this.dataCache.entries())
        .sort(([, a], [, b]) => a.lastAccessed - b.lastAccessed);

      for (const [key] of sortedEntries) {
        this.dataCache.delete(key);
        currentCacheSize -= this.dataCache.get(key)?.size || 0;
        
        if (currentCacheSize + requiredSize <= this.allocationStrategy.maxCacheSize) {
          break;
        }
      }
    }
  }

  private estimateObjectSize(obj: any): number {
    const objectList: any[] = [];
    const stack = [obj];
    let bytes = 0;

    while (stack.length) {
      const value = stack.pop();

      if (typeof value === 'boolean') {
        bytes += 4;
      } else if (typeof value === 'string') {
        bytes += value.length * 2;
      } else if (typeof value === 'number') {
        bytes += 8;
      } else if (typeof value === 'object' && objectList.indexOf(value) === -1) {
        objectList.push(value);
        for (const prop in value) {
          stack.push(value[prop]);
        }
      }
    }

    return bytes;
  }

  // Memory-aware data loading strategies
  getOptimalBatchSize(): number {
    return this.allocationStrategy.batchSize;
  }

  shouldUseVirtualScroll(itemCount: number): boolean {
    return itemCount > this.allocationStrategy.virtualScrollThreshold;
  }

  getLazyLoadDistance(): number {
    return this.allocationStrategy.lazyLoadDistance;
  }

  getMemoryPressure(): MemoryPressureLevel {
    return this.memoryPressure;
  }

  // Garbage collection hints
  requestGarbageCollection(): void {
    if ('gc' in window) {
      (window as any).gc();
    }
    
    // Force cleanup of weak references
    this.componentCleanupRegistry = new WeakMap();
  }

  private startPeriodicOptimization(): void {
    setInterval(() => {
      this.optimizeMemoryUsage();
    }, 10000); // Every 10 seconds
  }

  private optimizeMemoryUsage(): void {
    if (this.memoryPressure.shouldOptimize) {
      // Clean up inactive components
      const now = Date.now();
      for (const [componentId, profile] of this.componentProfiles.entries()) {
        if (!profile.isActive && (now - profile.lastAccessed > this.allocationStrategy.componentUnloadDelay)) {
          this.componentProfiles.delete(componentId);
          this.cleanupComponentData(componentId);
        }
      }

      // Clean up old cached data
      for (const [key, cached] of this.dataCache.entries()) {
        if (now - cached.lastAccessed > 300000) { // 5 minutes
          this.dataCache.delete(key);
        }
      }

      // Clean up old images
      for (const [key, cached] of this.imageCache.entries()) {
        if (now - cached.lastAccessed > 600000) { // 10 minutes
          this.imageCache.delete(key);
        }
      }

      // Request garbage collection if memory pressure is high
      if (this.memoryPressure.level === 'high' || this.memoryPressure.level === 'critical') {
        this.requestGarbageCollection();
      }
    }
  }

  // Image caching with size limits
  cacheImage(url: string, blob: Blob): void {
    this.imageCache.set(url, {
      blob,
      lastAccessed: Date.now(),
      size: blob.size
    });

    // Ensure image cache doesn't exceed limits
    this.ensureImageCacheSpace();
  }

  getCachedImage(url: string): Blob | null {
    const cached = this.imageCache.get(url);
    if (cached) {
      cached.lastAccessed = Date.now();
      return cached.blob;
    }
    return null;
  }

  private ensureImageCacheSpace(): void {
    const maxImageCacheSize = this.allocationStrategy.maxCacheSize * 0.3; // 30% of total cache
    let currentSize = 0;
    
    for (const cached of this.imageCache.values()) {
      currentSize += cached.size;
    }

    if (currentSize > maxImageCacheSize) {
      const sortedEntries = Array.from(this.imageCache.entries())
        .sort(([, a], [, b]) => a.lastAccessed - b.lastAccessed);

      for (const [key, cached] of sortedEntries) {
        this.imageCache.delete(key);
        currentSize -= cached.size;
        
        if (currentSize <= maxImageCacheSize) {
          break;
        }
      }
    }
  }

  // Get current memory stats
  getMemoryStats(): {
    pressure: MemoryPressureLevel;
    strategy: MemoryAllocationStrategy;
    cacheSize: number;
    activeComponents: number;
    cachedImages: number;
  } {
    let cacheSize = 0;
    for (const cached of this.dataCache.values()) {
      cacheSize += cached.size;
    }

    let imageCacheSize = 0;
    for (const cached of this.imageCache.values()) {
      imageCacheSize += cached.size;
    }

    return {
      pressure: this.memoryPressure,
      strategy: this.allocationStrategy,
      cacheSize: cacheSize + imageCacheSize,
      activeComponents: Array.from(this.componentProfiles.values()).filter(p => p.isActive).length,
      cachedImages: this.imageCache.size
    };
  }

  // Clean up all resources
  destroy(): void {
    if (this.memoryObserver) {
      this.memoryObserver.disconnect();
    }
    
    this.componentProfiles.clear();
    this.dataCache.clear();
    this.imageCache.clear();
    this.componentCleanupRegistry = new WeakMap();
  }
}

export const dynamicMemoryManager = new DynamicMemoryManager();
export { DynamicMemoryManager };
export type { MemoryPressureLevel, ComponentMemoryProfile, MemoryAllocationStrategy };
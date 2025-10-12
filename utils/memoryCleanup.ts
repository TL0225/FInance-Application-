// Memory cleanup utilities for the finance app

export class MemoryManager {
  private static cleanupInterval: number | null = null;
  private static isCleanupRunning = false;
  
  // Start periodic memory cleanup
  static startMemoryManagement() {
    if (this.cleanupInterval) return;
    
    // Run cleanup every 2 minutes instead of continuously
    this.cleanupInterval = setInterval(() => {
      this.performCleanup();
    }, 120000); // 2 minutes
  }
  
  // Stop memory management
  static stopMemoryManagement() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
  
  // Perform memory cleanup
  private static performCleanup() {
    if (this.isCleanupRunning) return;
    this.isCleanupRunning = true;
    
    try {
      // Clear any large arrays or caches
      this.clearPerformanceMeasures();
      this.clearImageCache();
      this.suggestGarbageCollection();
    } catch (error) {
      console.warn('Memory cleanup failed:', error);
    } finally {
      this.isCleanupRunning = false;
    }
  }
  
  // Clear performance measures to free memory
  private static clearPerformanceMeasures() {
    if (typeof performance !== 'undefined' && performance.clearMeasures) {
      performance.clearMeasures();
    }
    if (typeof performance !== 'undefined' && performance.clearMarks) {
      performance.clearMarks();
    }
  }
  
  // Clear image caches if they exist
  private static clearImageCache() {
    // Clear any cached images from memory
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      if (!img.parentNode || !img.parentNode.isConnected) {
        img.src = '';
        img.remove();
      }
    });
  }
  
  // Suggest garbage collection if available
  private static suggestGarbageCollection() {
    // Force garbage collection if available (Chrome DevTools)
    if (typeof window !== 'undefined' && 'gc' in window) {
      try {
        (window as any).gc();
      } catch (e) {
        // Silently fail if gc is not available
      }
    }
  }
  
  // Check memory usage and warn if high
  static checkMemoryUsage(): { percentage: number; shouldCleanup: boolean } {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const percentage = (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100;
      
      return {
        percentage,
        shouldCleanup: percentage > 85 // Trigger cleanup at 85% instead of waiting for 95%
      };
    }
    
    return { percentage: 0, shouldCleanup: false };
  }
  
  // Emergency memory cleanup
  static emergencyCleanup() {
    console.warn('Performing emergency memory cleanup...');
    
    // Clear all performance data
    this.clearPerformanceMeasures();
    
    // Clear image cache
    this.clearImageCache();
    
    // Clear console history
    if (console.clear) {
      console.clear();
    }
    
    // Clear any cached responses
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          if (name.includes('dynamic')) {
            caches.delete(name);
          }
        });
      });
    }
    
    // Suggest garbage collection
    this.suggestGarbageCollection();
    
    console.log('Emergency cleanup completed');
  }
}

// Auto-start memory management
if (typeof window !== 'undefined') {
  MemoryManager.startMemoryManagement();
  
  // Emergency cleanup on page unload
  window.addEventListener('beforeunload', () => {
    MemoryManager.stopMemoryManagement();
  });
}
import React, { useCallback, useMemo, useRef, useEffect, useState } from 'react';

// Performance timing utilities
export const performanceLogger = {
  start: (label: string) => {
    if (typeof performance !== 'undefined') {
      performance.mark(`${label}-start`);
    }
    console.time(label);
  },
  
  end: (label: string) => {
    console.timeEnd(label);
    if (typeof performance !== 'undefined') {
      performance.mark(`${label}-end`);
      performance.measure(label, `${label}-start`, `${label}-end`);
    }
  },
  
  log: (label: string, data?: any) => {
    console.log(`[PERF] ${label}`, data);
  }
};

// Virtual scrolling hook for large datasets
export function useVirtualScrolling<T>(
  items: T[],
  itemHeight: number,
  containerHeight: number
) {
  const [scrollTop, setScrollTop] = useState(0);
  
  const visibleItems = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + 1,
      items.length
    );
    
    return {
      items: items.slice(startIndex, endIndex),
      startIndex,
      endIndex,
      totalHeight: items.length * itemHeight,
      offsetY: startIndex * itemHeight
    };
  }, [items, itemHeight, containerHeight, scrollTop]);
  
  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);
  
  return {
    ...visibleItems,
    onScroll
  };
}

// Debounced function hook
export function useDebounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): T {
  const timeoutRef = useRef<number>();
  
  return useCallback((...args: Parameters<T>) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      func(...args);
    }, delay);
  }, [func, delay]) as T;
}

// Throttled function hook
export function useThrottle<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): T {
  const lastCallRef = useRef<number>(0);
  
  return useCallback((...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCallRef.current >= delay) {
      lastCallRef.current = now;
      func(...args);
    }
  }, [func, delay]) as T;
}

// Intersection Observer hook for lazy loading
export const useIntersectionObserver = (
  callback: () => void,
  options: IntersectionObserverInit = {}
) => {
  const ref = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          callback();
        }
      },
      {
        threshold: 0.1,
        ...options
      }
    );
    
    observer.observe(element);
    
    return () => observer.disconnect();
  }, [callback, options]);
  
  return ref;
};

// Pagination hook
export function usePagination<T>(
  items: T[],
  itemsPerPage: number = 50
) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    
    return {
      items: items.slice(startIndex, endIndex),
      totalPages: Math.ceil(items.length / itemsPerPage),
      currentPage,
      totalItems: items.length,
      hasNext: currentPage < Math.ceil(items.length / itemsPerPage),
      hasPrev: currentPage > 1
    };
  }, [items, itemsPerPage, currentPage]);
  
  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, paginatedData.totalPages)));
  }, [paginatedData.totalPages]);
  
  const nextPage = useCallback(() => {
    if (paginatedData.hasNext) {
      setCurrentPage(prev => prev + 1);
    }
  }, [paginatedData.hasNext]);
  
  const prevPage = useCallback(() => {
    if (paginatedData.hasPrev) {
      setCurrentPage(prev => prev - 1);
    }
  }, [paginatedData.hasPrev]);
  
  return {
    ...paginatedData,
    goToPage,
    nextPage,
    prevPage,
    setCurrentPage
  };
}

// Chunking utility for large operations
export async function processInChunks<T, R>(
  items: T[],
  processor: (chunk: T[]) => Promise<R[]>,
  chunkSize: number = 100,
  onProgress?: (processed: number, total: number) => void
): Promise<R[]> {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const chunkResults = await processor(chunk);
    results.push(...chunkResults);
    
    if (onProgress) {
      onProgress(Math.min(i + chunkSize, items.length), items.length);
    }
    
    // Allow other tasks to run
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  
  return results;
}

// Memory usage tracker
export const useMemoryMonitor = () => {
  const [memoryInfo, setMemoryInfo] = useState<{
    used: number;
    total: number;
    percentage: number;
  } | null>(null);
  
  useEffect(() => {
    const updateMemoryInfo = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        setMemoryInfo({
          used: memory.usedJSHeapSize,
          total: memory.totalJSHeapSize,
          percentage: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
        });
      }
    };
    
    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  return memoryInfo;
};

// Optimistic UI update pattern
export function useOptimisticUpdate<T>(
  currentValue: T,
  updateFunction: (value: T) => Promise<T>,
  onError?: (error: Error) => void
) {
  const [optimisticValue, setOptimisticValue] = useState(currentValue);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const update = useCallback(async (newValue: T) => {
    const previousValue = optimisticValue;
    setOptimisticValue(newValue);
    setIsUpdating(true);
    
    try {
      const result = await updateFunction(newValue);
      setOptimisticValue(result);
    } catch (error) {
      // Revert to previous value on error
      setOptimisticValue(previousValue);
      if (onError) {
        onError(error as Error);
      }
    } finally {
      setIsUpdating(false);
    }
  }, [optimisticValue, updateFunction, onError]);
  
  return {
    value: optimisticValue,
    isUpdating,
    update
  };
}

// Component performance wrapper
export function withPerformanceTracking<P extends object>(
  Component: React.ComponentType<P>,
  componentName: string
) {
  return React.memo((props: P) => {
    useEffect(() => {
      performanceLogger.start(`${componentName}-render`);
      return () => {
        performanceLogger.end(`${componentName}-render`);
      };
    });
    
    return React.createElement(Component, props);
  });
}

// Background task scheduler
export class BackgroundTaskScheduler {
  private tasks: Array<{ id: string; task: () => Promise<void>; priority: number }> = [];
  private isRunning = false;
  
  addTask(id: string, task: () => Promise<void>, priority: number = 1) {
    this.tasks.push({ id, task, priority });
    this.tasks.sort((a, b) => b.priority - a.priority);
    
    if (!this.isRunning) {
      this.runTasks();
    }
  }
  
  private async runTasks() {
    this.isRunning = true;
    
    while (this.tasks.length > 0) {
      const entry = this.tasks.shift();
      if (!entry) break;
      const { id, task } = entry;
      
      try {
        performanceLogger.start(`background-task-${id}`);
        await task();
        performanceLogger.end(`background-task-${id}`);
      } catch (error) {
        console.error(`Background task ${id} failed:`, error);
      }
      
      // Yield control to avoid blocking the main thread
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    
    this.isRunning = false;
  }
  
  removeTask(id: string) {
    this.tasks = this.tasks.filter(task => task.id !== id);
  }
  
  clear() {
    this.tasks = [];
  }
}

export const backgroundTaskScheduler = new BackgroundTaskScheduler();
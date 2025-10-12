import { useCallback, useMemo, useRef, useEffect, useState } from 'react';
import { environment } from './environment';

// Lightweight performance logging (no memory monitoring by default)
export const performanceLogger = {
  start: (label: string) => {
    console.time(label);
  },
  
  end: (label: string) => {
    console.timeEnd(label);
  },
  
  log: (label: string, data?: any) => {
    if (environment.isDevelopment) {
      console.log(`[PERF] ${label}`, data);
    }
  }
};

// Simple debounced function hook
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

// Simple throttled function hook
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

// Lightweight pagination hook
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

// Optional memory monitoring (only when explicitly enabled)
export const useMemoryMonitor = (enabled: boolean = false) => {
  const [memoryInfo, setMemoryInfo] = useState<{
    used: number;
    total: number;
    percentage: number;
  } | null>(null);
  
  useEffect(() => {
    if (!enabled) return;
    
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
    // Less frequent updates to reduce overhead
    const interval = setInterval(updateMemoryInfo, 30000); // Every 30 seconds
    
    return () => clearInterval(interval);
  }, [enabled]);
  
  return memoryInfo;
};

// Lightweight intersection observer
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

// Simple optimistic updates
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
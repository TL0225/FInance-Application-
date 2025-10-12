/**
 * Memory-Aware Data Loader
 * Intelligently loads and caches data based on memory constraints and usage patterns
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { dynamicMemoryManager } from '../utils/dynamicMemoryManager';

interface DataLoaderProps<T> {
  dataKey: string;
  loadData: () => Promise<T>;
  dependencies?: any[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
  cacheTimeout?: number;
  estimatedSize?: number;
  fallback?: React.ReactNode;
  children: (data: T | null, loading: boolean, error: Error | null, reload: () => void) => React.ReactNode;
}

interface PaginatedDataLoaderProps<T> {
  dataKey: string;
  loadPage: (page: number, pageSize: number) => Promise<{ items: T[]; total: number; hasMore: boolean }>;
  dependencies?: any[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
  estimatedItemSize?: number;
  children: (data: {
    items: T[];
    loading: boolean;
    error: Error | null;
    loadMore: () => void;
    hasMore: boolean;
    reload: () => void;
  }) => React.ReactNode;
}

// Memory-aware data loader
export const MemoryAwareDataLoader = <T,>({
  dataKey,
  loadData,
  dependencies = [],
  priority = 'medium',
  cacheTimeout = 300000, // 5 minutes default
  estimatedSize = 1024, // 1KB default
  fallback = <div className="animate-pulse bg-muted rounded h-8 w-32" />,
  children
}: DataLoaderProps<T>) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const loadingRef = useRef(false);
  const lastLoadRef = useRef(0);

  // Check cache first
  const getCachedData = useCallback(() => {
    const cached = dynamicMemoryManager.getCachedData<T>(dataKey);
    if (cached) {
      return cached;
    }
    return null;
  }, [dataKey]);

  // Load data with memory awareness
  const loadDataWithMemoryCheck = useCallback(async (force = false) => {
    if (loadingRef.current) return;

    // Check cache first
    const cached = getCachedData();
    const now = Date.now();
    
    if (cached && !force && (now - lastLoadRef.current < cacheTimeout)) {
      setData(cached);
      return;
    }

    // Check memory pressure before loading
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    
    // Delay loading under high memory pressure for non-critical data
    if (priority !== 'critical' && (memoryPressure.level === 'high' || memoryPressure.level === 'critical')) {
      const delay = memoryPressure.level === 'critical' ? 2000 : 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await loadData();
      
      // Cache the result
      dynamicMemoryManager.cacheData(dataKey, result, estimatedSize);
      
      setData(result);
      lastLoadRef.current = now;
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Failed to load data');
      setError(errorObj);
      console.error(`Failed to load data for ${dataKey}:`, errorObj);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [dataKey, loadData, getCachedData, cacheTimeout, estimatedSize, priority]);

  // Reload function
  const reload = useCallback(() => {
    loadDataWithMemoryCheck(true);
  }, [loadDataWithMemoryCheck]);

  // Effect to load data when dependencies change
  useEffect(() => {
    loadDataWithMemoryCheck();
  }, [loadDataWithMemoryCheck, ...dependencies]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      loadingRef.current = false;
    };
  }, []);

  return (
    <>
      {children(data, loading, error, reload)}
    </>
  );
};

// Paginated data loader with memory optimization
export const PaginatedDataLoader = <T,>({
  dataKey,
  loadPage,
  dependencies = [],
  priority = 'medium',
  estimatedItemSize = 100, // bytes per item
  children
}: PaginatedDataLoaderProps<T>) => {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const loadingRef = useRef(false);

  // Get optimal page size based on memory pressure
  const getPageSize = useCallback(() => {
    const batchSize = dynamicMemoryManager.getOptimalBatchSize();
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    
    // Adjust page size based on memory pressure
    if (memoryPressure.level === 'critical') {
      return Math.max(Math.floor(batchSize * 0.25), 5);
    } else if (memoryPressure.level === 'high') {
      return Math.max(Math.floor(batchSize * 0.5), 10);
    }
    
    return batchSize;
  }, []);

  // Load more data
  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;

    // Check memory pressure before loading more
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    
    if (priority !== 'critical' && memoryPressure.level === 'critical') {
      console.warn('Skipping data load due to critical memory pressure');
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const pageSize = getPageSize();
      const cacheKey = `${dataKey}_page_${currentPage}`;
      
      // Check cache first
      let result = dynamicMemoryManager.getCachedData<{ items: T[]; total: number; hasMore: boolean }>(cacheKey);
      
      if (!result) {
        result = await loadPage(currentPage, pageSize);
        
        // Cache the page data
        const estimatedPageSize = result.items.length * estimatedItemSize;
        dynamicMemoryManager.cacheData(cacheKey, result, estimatedPageSize);
      }

      setItems(prev => {
        // Under high memory pressure, limit total items
        const maxItems = memoryPressure.level === 'critical' ? 100 : 
                         memoryPressure.level === 'high' ? 500 : 
                         2000;
        
        const newItems = [...prev, ...result.items];
        
        if (newItems.length > maxItems) {
          // Keep most recent items
          return newItems.slice(-maxItems);
        }
        
        return newItems;
      });
      
      setHasMore(result.hasMore);
      setCurrentPage(prev => prev + 1);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Failed to load more data');
      setError(errorObj);
      console.error(`Failed to load more data for ${dataKey}:`, errorObj);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [dataKey, loadPage, currentPage, hasMore, priority, getPageSize, estimatedItemSize]);

  // Reload from beginning
  const reload = useCallback(() => {
    setItems([]);
    setCurrentPage(0);
    setHasMore(true);
    setError(null);
    loadingRef.current = false;
    
    // Clear cached pages
    for (let i = 0; i < currentPage; i++) {
      // Note: We can't directly remove from cache, but it will be evicted naturally
    }
    
    // Load first page
    setTimeout(() => loadMore(), 0);
  }, [currentPage, loadMore]);

  // Initial load
  useEffect(() => {
    if (items.length === 0 && !loading && hasMore) {
      loadMore();
    }
  }, [dependencies]);

  // Auto-load more when reaching end (with intersection observer)
  const [loadMoreRef, setLoadMoreRef] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!loadMoreRef || !hasMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef);

    return () => {
      observer.disconnect();
    };
  }, [loadMoreRef, hasMore, loading, loadMore]);

  return (
    <>
      {children({
        items,
        loading,
        error,
        loadMore,
        hasMore,
        reload
      })}
      {hasMore && (
        <div 
          ref={setLoadMoreRef} 
          className="h-4 w-full"
          aria-hidden="true"
        />
      )}
    </>
  );
};

// Hook for memory-aware data fetching
export const useMemoryAwareData = <T,>(
  dataKey: string,
  loadData: () => Promise<T>,
  dependencies: any[] = [],
  options: {
    priority?: 'critical' | 'high' | 'medium' | 'low';
    cacheTimeout?: number;
    estimatedSize?: number;
  } = {}
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const {
    priority = 'medium',
    cacheTimeout = 300000,
    estimatedSize = 1024
  } = options;

  const loadDataCallback = useCallback(async (force = false) => {
    // Check cache first
    const cached = dynamicMemoryManager.getCachedData<T>(dataKey);
    if (cached && !force) {
      setData(cached);
      return;
    }

    // Check memory pressure
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    
    if (priority !== 'critical' && memoryPressure.level === 'critical') {
      console.warn(`Skipping data load for ${dataKey} due to critical memory pressure`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await loadData();
      dynamicMemoryManager.cacheData(dataKey, result, estimatedSize);
      setData(result);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Failed to load data');
      setError(errorObj);
    } finally {
      setLoading(false);
    }
  }, [dataKey, loadData, priority, estimatedSize]);

  useEffect(() => {
    loadDataCallback();
  }, [loadDataCallback, ...dependencies]);

  const reload = useCallback(() => loadDataCallback(true), [loadDataCallback]);

  return { data, loading, error, reload };
};
// VirtualScrollContainer.tsx
import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';

interface VirtualScrollContainerProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  className?: string;
  overscan?: number;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
  emptyState?: React.ReactNode;
}

/**
 * Note: use `T,` (trailing comma) in generic declarations in TSX files
 * to avoid the parser treating `<T>` as JSX.
 */
export function VirtualScrollContainer<T,>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  keyExtractor,
  className = '',
  overscan = 3,
  onLoadMore,
  hasMore = false,
  loading = false,
  emptyState
}: VirtualScrollContainerProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const visibleData = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    return {
      startIndex,
      endIndex,
      visibleItems: items.slice(startIndex, endIndex),
      totalHeight: items.length * itemHeight,
      offsetY: startIndex * itemHeight
    };
  }, [items, itemHeight, containerHeight, scrollTop, overscan]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const newScrollTop = e.currentTarget.scrollTop;
    setScrollTop(newScrollTop);

    if (onLoadMore && hasMore && !loading) {
      const { scrollHeight, clientHeight } = e.currentTarget;
      const scrollBottom = newScrollTop + clientHeight;
      const threshold = scrollHeight - clientHeight / 2;

      if (scrollBottom >= threshold) {
        onLoadMore();
      }
    }
  }, [onLoadMore, hasMore, loading]);

  if (items.length === 0 && !loading) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height: containerHeight }}>
        {emptyState || <div className="text-muted-foreground">No items to display</div>}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: visibleData.totalHeight, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: visibleData.offsetY,
            width: '100%'
          }}
        >
          {visibleData.visibleItems.map((item, index) => {
            const actualIndex = visibleData.startIndex + index;
            return (
              <div
                key={keyExtractor(item, actualIndex)}
                style={{ height: itemHeight }}
                className="flex-shrink-0"
              >
                {renderItem(item, actualIndex)}
              </div>
            );
          })}

          {loading && (
            <div
              className="flex items-center justify-center py-4"
              style={{ height: itemHeight }}
            >
              <div className="flex items-center space-x-2 text-muted-foreground">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                <span>Loading...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Make generic arrow function parser-safe by adding a trailing comma.
 * This avoids JSX ambiguity in TSX files.
 */
export const useVirtualScrollState = <T,>(
  allItems: T[],
  pageSize: number = 100
) => {
  const [loadedItems, setLoadedItems] = useState<T[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(false);

  const hasMore = useMemo(() => {
    return loadedItems.length < allItems.length;
  }, [loadedItems.length, allItems.length]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);

    // Simulate async loading
    await new Promise(resolve => setTimeout(resolve, 100));

    const nextPage = currentPage + 1;
    const startIndex = nextPage * pageSize;
    const endIndex = Math.min(startIndex + pageSize, allItems.length);
    const newItems = allItems.slice(startIndex, endIndex);

    setLoadedItems(prev => [...prev, ...newItems]);
    setCurrentPage(nextPage);
    setLoading(false);
  }, [allItems, currentPage, pageSize, loading, hasMore]);

  // Initialize with first page
  useEffect(() => {
    if (loadedItems.length === 0 && allItems.length > 0) {
      const firstPage = allItems.slice(0, pageSize);
      setLoadedItems(firstPage);
      setCurrentPage(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allItems, pageSize]); // intentionally not depending on loadedItems.length to avoid loop

  // Reset when allItems becomes empty
  useEffect(() => {
    const shouldReset = loadedItems.length > 0 && allItems.length === 0;
    if (shouldReset) {
      setLoadedItems([]);
      setCurrentPage(0);
    }
  }, [allItems.length, loadedItems.length]);

  return {
    items: loadedItems,
    loading,
    hasMore,
    loadMore,
    reset: () => {
      setLoadedItems([]);
      setCurrentPage(0);
    }
  };
};

// Memoized list item wrapper
export const VirtualListItem = React.memo(({
  children,
  height
}: {
  children: React.ReactNode;
  height: number;
}) => (
  <div style={{ height }} className="flex-shrink-0">
    {children}
  </div>
));

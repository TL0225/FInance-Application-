/**
 * Dynamic Data Renderer
 * Renders data with memory-aware strategies and adaptive performance optimizations
 */

import React, { useMemo, useState, useEffect } from 'react';
import { dynamicMemoryManager } from '../utils/dynamicMemoryManager';
import { AdaptiveListRenderer } from './AdaptiveComponentLoader';
import { MemoryAwareDataLoader, PaginatedDataLoader } from './MemoryAwareDataLoader';
import { VirtualScrollContainer } from './VirtualScrollContainer';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import { Skeleton } from './ui/skeleton';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface DynamicDataRendererProps<T> {
  data: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string | number;
  componentId: string;
  estimatedItemHeight?: number;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  enableVirtualization?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
  searchTerm?: string;
  filterFn?: (item: T, searchTerm: string) => boolean;
  sortFn?: (a: T, b: T) => number;
  emptyState?: React.ReactNode;
  loadingState?: React.ReactNode;
  errorState?: React.ReactNode;
}

interface InfiniteScrollDataRendererProps<T> {
  loadPage: (page: number, pageSize: number) => Promise<{ items: T[]; hasMore: boolean }>;
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string | number;
  componentId: string;
  estimatedItemHeight?: number;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  emptyState?: React.ReactNode;
}

// Main dynamic data renderer with adaptive strategies
export const DynamicDataRenderer = <T,>({
  data,
  renderItem,
  keyExtractor,
  componentId,
  estimatedItemHeight = 60,
  priority = 'medium',
  enableVirtualization = true,
  enablePagination = true,
  pageSize,
  searchTerm = '',
  filterFn,
  sortFn,
  emptyState,
  loadingState,
  errorState
}: DynamicDataRendererProps<T>) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [displayStrategy, setDisplayStrategy] = useState<'virtual' | 'paginated' | 'simple'>('virtual');

  // Memory-aware processing
  const processedData = useMemo(() => {
    let result = [...data];

    // Apply filtering
    if (searchTerm && filterFn) {
      result = result.filter(item => filterFn(item, searchTerm));
    }

    // Apply sorting
    if (sortFn) {
      result.sort(sortFn);
    }

    return result;
  }, [data, searchTerm, filterFn, sortFn]);

  // Determine optimal display strategy based on memory pressure and data size
  useEffect(() => {
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    const itemCount = processedData.length;
    const shouldUseVirtualization = dynamicMemoryManager.shouldUseVirtualScroll(itemCount);
    const optimalBatchSize = dynamicMemoryManager.getOptimalBatchSize();

    if (memoryPressure.level === 'critical') {
      setDisplayStrategy('simple');
    } else if (memoryPressure.level === 'high' || !shouldUseVirtualization) {
      setDisplayStrategy('paginated');
    } else if (enableVirtualization && itemCount > 50) {
      setDisplayStrategy('virtual');
    } else {
      setDisplayStrategy('simple');
    }
  }, [processedData.length, enableVirtualization]);

  // Get current page size based on memory constraints
  const getCurrentPageSize = () => {
    if (pageSize) return pageSize;
    return dynamicMemoryManager.getOptimalBatchSize();
  };

  // Simple rendering for small datasets or high memory pressure
  const renderSimple = () => {
    const batchSize = getCurrentPageSize();
    const displayData = processedData.slice(0, batchSize);
    
    return (
      <div className="space-y-2">
        {displayData.map((item, index) => (
          <div key={keyExtractor(item, index)}>
            {renderItem(item, index)}
          </div>
        ))}
        
        {processedData.length > batchSize && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Showing {batchSize} of {processedData.length} items (memory optimization active)
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  };

  // Paginated rendering
  const renderPaginated = () => {
    const currentPageSize = getCurrentPageSize();
    const totalPages = Math.ceil(processedData.length / currentPageSize);
    const startIndex = currentPage * currentPageSize;
    const endIndex = Math.min(startIndex + currentPageSize, processedData.length);
    const pageData = processedData.slice(startIndex, endIndex);

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          {pageData.map((item, index) => (
            <div key={keyExtractor(item, startIndex + index)}>
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
        
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {startIndex + 1}-{endIndex} of {processedData.length} items
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
              >
                Previous
              </Button>
              <span className="px-3 py-1 text-sm">
                {currentPage + 1} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage === totalPages - 1}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Virtual scrolling rendering
  const renderVirtual = () => {
    return (
      <VirtualScrollContainer
        items={processedData}
        itemHeight={estimatedItemHeight}
        containerHeight={384} // h-96 = 384px
        renderItem={(item, index) => renderItem(item, index)}
        keyExtractor={keyExtractor}
        overscan={5}
        className="h-96"
      />
    );
  };

  // Empty state
  if (processedData.length === 0) {
    return emptyState || (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No items to display</p>
      </div>
    );
  }

  // Render based on strategy
  switch (displayStrategy) {
    case 'virtual':
      return renderVirtual();
    case 'paginated':
      return renderPaginated();
    case 'simple':
    default:
      return renderSimple();
  }
};

// Infinite scroll data renderer
export const InfiniteScrollDataRenderer = <T,>({
  loadPage,
  renderItem,
  keyExtractor,
  componentId,
  estimatedItemHeight = 60,
  priority = 'medium',
  emptyState
}: InfiniteScrollDataRendererProps<T>) => {
  return (
    <PaginatedDataLoader
      dataKey={componentId}
      loadPage={loadPage}
      priority={priority}
      estimatedItemSize={estimatedItemHeight}
    >
      {({ items, loading, error, loadMore, hasMore, reload }) => {
        if (error) {
          return (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>Failed to load data: {error.message}</span>
                <Button variant="outline" size="sm" onClick={reload}>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          );
        }

        if (items.length === 0 && !loading) {
          return emptyState || (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No items to display</p>
            </div>
          );
        }

        return (
          <AdaptiveListRenderer
            items={items}
            renderItem={renderItem}
            componentId={componentId}
            estimatedItemHeight={estimatedItemHeight}
          />
        );
      }}
    </PaginatedDataLoader>
  );
};

// Memory-aware data grid renderer
interface DataGridRendererProps<T> {
  data: T[];
  columns: Array<{
    key: keyof T;
    label: string;
    render?: (value: any, item: T, index: number) => React.ReactNode;
    width?: string;
  }>;
  keyExtractor: (item: T, index: number) => string | number;
  componentId: string;
  priority?: 'critical' | 'high' | 'medium' | 'low';
}

export const DataGridRenderer = <T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  componentId,
  priority = 'medium'
}: DataGridRendererProps<T>) => {
  const memoryPressure = dynamicMemoryManager.getMemoryPressure();
  const batchSize = dynamicMemoryManager.getOptimalBatchSize();
  
  // Limit data under memory pressure
  const displayData = useMemo(() => {
    if (memoryPressure.level === 'critical') {
      return data.slice(0, Math.min(batchSize, 25));
    } else if (memoryPressure.level === 'high') {
      return data.slice(0, Math.min(batchSize, 50));
    }
    return data;
  }, [data, memoryPressure.level, batchSize]);

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-4 py-3 text-left text-sm font-medium"
                  style={{ width: column.width }}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {displayData.map((item, index) => (
              <tr key={keyExtractor(item, index)} className="hover:bg-muted/30">
                {columns.map((column, colIndex) => (
                  <td key={colIndex} className="px-4 py-3 text-sm">
                    {column.render 
                      ? column.render(item[column.key], item, index)
                      : String(item[column.key] || '')
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {data.length > displayData.length && (
        <div className="p-4 bg-muted/20 border-t">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Showing {displayData.length} of {data.length} rows (memory optimization active)
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );
};

// Loading skeleton for data renderers
export const DataRendererSkeleton: React.FC<{ rows?: number; columns?: number }> = ({ 
  rows = 5, 
  columns = 1 
}) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-12 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
};
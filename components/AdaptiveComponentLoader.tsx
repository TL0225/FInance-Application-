/**
 * Adaptive Component Loader
 * Dynamically loads and unloads components based on memory pressure and usage patterns
 */

import React, { 
  useState, 
  useEffect, 
  useRef, 
  useCallback, 
  ReactNode, 
  ComponentType,
  Suspense,
  memo
} from 'react';
import { dynamicMemoryManager } from '../utils/dynamicMemoryManager';

interface AdaptiveComponentLoaderProps {
  componentId: string;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  fallback?: ReactNode;
  unloadDelay?: number;
  children: ReactNode;
  preloadCondition?: () => boolean;
}

interface LazyComponentLoaderProps<T = any> {
  componentId: string;
  loader: () => Promise<{ default: ComponentType<T> }>;
  props?: T;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  fallback?: ReactNode;
}

// Hook for component memory management
export const useComponentMemory = (componentId: string, priority: 'critical' | 'high' | 'medium' | 'low' = 'medium') => {
  const isRegistered = useRef(false);

  useEffect(() => {
    if (!isRegistered.current) {
      dynamicMemoryManager.registerComponent(componentId, priority);
      isRegistered.current = true;
    }

    // Update access timestamp
    dynamicMemoryManager.updateComponentAccess(componentId);

    return () => {
      if (isRegistered.current) {
        dynamicMemoryManager.unregisterComponent(componentId);
        isRegistered.current = false;
      }
    };
  }, [componentId, priority]);

  const updateAccess = useCallback(() => {
    dynamicMemoryManager.updateComponentAccess(componentId);
  }, [componentId]);

  return { updateAccess };
};

// Memory-aware component loader
export const AdaptiveComponentLoader: React.FC<AdaptiveComponentLoaderProps> = memo(({
  componentId,
  priority = 'medium',
  fallback = <div className="animate-pulse bg-muted rounded h-32 w-full" />,
  children,
  preloadCondition
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);
  const { updateAccess } = useComponentMemory(componentId, priority);

  // Intersection Observer for lazy loading
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
        if (entry.isIntersecting) {
          updateAccess();
        }
      },
      {
        rootMargin: `${dynamicMemoryManager.getLazyLoadDistance() * 100}px`,
        threshold: 0.1
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [updateAccess]);

  // Determine if component should render based on memory pressure and visibility
  useEffect(() => {
    const memoryPressure = dynamicMemoryManager.getMemoryPressure();
    
    if (priority === 'critical') {
      setShouldRender(true);
      return;
    }

    if (preloadCondition && preloadCondition()) {
      setShouldRender(true);
      return;
    }

    // Memory-aware rendering logic
    if (memoryPressure.level === 'critical') {
      setShouldRender(isVisible && priority === 'high');
    } else if (memoryPressure.level === 'high') {
      setShouldRender(isVisible || priority === 'high');
    } else {
      setShouldRender(isVisible || priority === 'high' || priority === 'medium');
    }
  }, [isVisible, priority, preloadCondition]);

  return (
    <div ref={elementRef} className="adaptive-component-container">
      {shouldRender ? (
        <Suspense fallback={fallback}>
          {children}
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  );
});

// Lazy component loader with dynamic imports
export const LazyComponentLoader = <T extends Record<string, any>>({
  componentId,
  loader,
  props,
  priority = 'medium',
  fallback = <div className="animate-pulse bg-muted rounded h-32 w-full" />
}: LazyComponentLoaderProps<T>) => {
  const [Component, setComponent] = useState<ComponentType<T> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { updateAccess } = useComponentMemory(componentId, priority);

  const loadComponent = useCallback(async () => {
    if (Component || loading) return;

    setLoading(true);
    setError(null);
    updateAccess();

    try {
      const memoryPressure = dynamicMemoryManager.getMemoryPressure();
      
      // Delay loading under high memory pressure
      if (memoryPressure.level === 'high' || memoryPressure.level === 'critical') {
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const module = await loader();
      setComponent(() => module.default);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load component'));
    } finally {
      setLoading(false);
    }
  }, [Component, loading, loader, updateAccess]);

  useEffect(() => {
    loadComponent();
  }, [loadComponent]);

  if (error) {
    return (
      <div className="p-4 border border-destructive rounded-lg">
        <p className="text-destructive">Failed to load component: {error.message}</p>
        <button 
          onClick={() => {
            setError(null);
            setComponent(null);
            loadComponent();
          }}
          className="mt-2 px-3 py-1 bg-destructive text-destructive-foreground rounded text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loading || !Component) {
    return fallback;
  }

  return (
    <AdaptiveComponentLoader componentId={componentId} priority={priority}>
      <Component {...(props as T)} />
    </AdaptiveComponentLoader>
  );
};

// Memory-efficient list renderer
interface AdaptiveListRendererProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  componentId: string;
  estimatedItemHeight?: number;
  overscan?: number;
}

export const AdaptiveListRenderer = <T,>({
  items,
  renderItem,
  componentId,
  estimatedItemHeight = 60,
  overscan = 5
}: AdaptiveListRendererProps<T>) => {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  const containerRef = useRef<HTMLDivElement>(null);
  const { updateAccess } = useComponentMemory(`${componentId}-list`);

  // Adjust batch size based on memory pressure
  const batchSize = dynamicMemoryManager.getOptimalBatchSize();
  const shouldUseVirtualization = dynamicMemoryManager.shouldUseVirtualScroll(items.length);

  const updateVisibleRange = useCallback(() => {
    if (!containerRef.current || !shouldUseVirtualization) return;

    const container = containerRef.current;
    const scrollTop = container.scrollTop;
    const containerHeight = container.clientHeight;

    const start = Math.max(0, Math.floor(scrollTop / estimatedItemHeight) - overscan);
    const end = Math.min(
      items.length,
      Math.ceil((scrollTop + containerHeight) / estimatedItemHeight) + overscan
    );

    setVisibleRange({ start, end });
    updateAccess();
  }, [items.length, estimatedItemHeight, overscan, shouldUseVirtualization, updateAccess]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !shouldUseVirtualization) return;

    container.addEventListener('scroll', updateVisibleRange);
    window.addEventListener('resize', updateVisibleRange);

    // Initial calculation
    updateVisibleRange();

    return () => {
      container.removeEventListener('scroll', updateVisibleRange);
      window.removeEventListener('resize', updateVisibleRange);
    };
  }, [updateVisibleRange, shouldUseVirtualization]);

  if (!shouldUseVirtualization) {
    // Render limited items for low-end devices
    const limitedItems = items.slice(0, batchSize);
    return (
      <div ref={containerRef} className="space-y-2">
        {limitedItems.map((item, index) => (
          <div key={index}>
            {renderItem(item, index)}
          </div>
        ))}
        {items.length > batchSize && (
          <div className="p-4 text-center">
            <p className="text-muted-foreground">
              Showing {batchSize} of {items.length} items (memory optimization active)
            </p>
          </div>
        )}
      </div>
    );
  }

  // Virtual scrolling for better performance
  const visibleItems = items.slice(visibleRange.start, visibleRange.end);
  const totalHeight = items.length * estimatedItemHeight;
  const offsetY = visibleRange.start * estimatedItemHeight;

  return (
    <div 
      ref={containerRef} 
      className="overflow-auto h-full"
      style={{ height: '100%' }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div 
          style={{ 
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0
          }}
        >
          {visibleItems.map((item, index) => (
            <div key={visibleRange.start + index} style={{ height: estimatedItemHeight }}>
              {renderItem(item, visibleRange.start + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

AdaptiveComponentLoader.displayName = 'AdaptiveComponentLoader';
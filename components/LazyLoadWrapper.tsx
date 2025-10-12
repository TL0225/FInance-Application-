import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useIntersectionObserver } from '../utils/lightweightPerformanceUtils';
import { Skeleton } from './ui/skeleton';

interface LazyLoadWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  threshold?: number;
  rootMargin?: string;
  className?: string;
  minHeight?: number;
  once?: boolean;
}

export const LazyLoadWrapper: React.FC<LazyLoadWrapperProps> = ({
  children,
  fallback,
  threshold = 0.1,
  rootMargin = '50px',
  className = '',
  minHeight = 100,
  once = true
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  
  const ref = useIntersectionObserver(
    () => {
      setIsVisible(true);
      if (once) {
        setHasLoaded(true);
      }
    },
    {
      threshold,
      rootMargin
    }
  );
  
  const shouldRender = isVisible || hasLoaded;
  
  return (
    <div ref={ref} className={className} style={{ minHeight: shouldRender ? 'auto' : minHeight }}>
      {shouldRender ? (
        <Suspense fallback={fallback || <LazyLoadingSkeleton />}>
          {children}
        </Suspense>
      ) : (
        fallback || <LazyLoadingSkeleton />
      )}
    </div>
  );
};

// Default loading skeleton
const LazyLoadingSkeleton: React.FC = () => (
  <div className="space-y-2 p-4">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-8 w-full" />
  </div>
);

// Image lazy loading component
interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  placeholder?: string;
  fallback?: React.ReactNode;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  placeholder,
  fallback,
  className = '',
  onLoad,
  onError,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  
  const observerRef = useIntersectionObserver(
    () => setIsVisible(true),
    { threshold: 0.1, rootMargin: '50px' }
  );
  
  useEffect(() => {
    if (!isVisible || hasError) return;
    
    const img = new Image();
    
    img.onload = () => {
      setIsLoaded(true);
      onLoad?.();
    };
    
    img.onerror = () => {
      setHasError(true);
      onError?.();
    };
    
    img.src = src;
  }, [isVisible, src, onLoad, onError, hasError]);
  
  if (hasError) {
    return (
      <div ref={observerRef} className={`bg-muted flex items-center justify-center ${className}`}>
        {fallback || (
          <div className="text-muted-foreground text-sm">
            Failed to load image
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div ref={observerRef} className={`relative ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-muted animate-pulse flex items-center justify-center">
          {placeholder ? (
            <img src={placeholder} alt="" className="opacity-50" />
          ) : (
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          )}
        </div>
      )}
      
      {isVisible && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'} ${className}`}
          {...props}
        />
      )}
    </div>
  );
};

// Component lazy loading HOC
export const withComponentLazyLoading = <P extends object>(
  Component: React.ComponentType<P>,
  fallback?: React.ReactNode
) => {
  return React.memo((props: P) => (
    <LazyLoadWrapper fallback={fallback}>
      <Component {...props} />
    </LazyLoadWrapper>
  ));
};

// Progressive loading container
interface ProgressiveLoadingProps {
  phases: Array<{
    component: React.ComponentType<any>;
    props?: any;
    priority: number;
    delay?: number;
  }>;
  className?: string;
}

export const ProgressiveLoadingContainer: React.FC<ProgressiveLoadingProps> = ({
  phases,
  className = ''
}) => {
  const [loadedPhases, setLoadedPhases] = useState<number[]>([]);
  
  useEffect(() => {
    const sortedPhases = phases
      .map((phase, index) => ({ ...phase, index }))
      .sort((a, b) => b.priority - a.priority);
    
    sortedPhases.forEach((phase, i) => {
      const delay = phase.delay || i * 100;
      
      setTimeout(() => {
        setLoadedPhases(prev => [...prev, phase.index]);
      }, delay);
    });
  }, [phases]);
  
  return (
    <div className={className}>
      {phases.map((phase, index) => {
        const isLoaded = loadedPhases.includes(index);
        const Component = phase.component;
        
        return (
          <div
            key={index}
            className={`transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {isLoaded && <Component {...(phase.props || {})} />}
          </div>
        );
      })}
    </div>
  );
};

// Memoized wrapper for expensive components
export const MemoizedWrapper = <P extends object>(
  Component: React.ComponentType<P>,
  areEqual?: (prevProps: P, nextProps: P) => boolean
) => {
  return React.memo(Component, areEqual);
};
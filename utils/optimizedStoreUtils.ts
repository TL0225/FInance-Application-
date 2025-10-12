import { useCallback, useMemo } from 'react';
import { AppState, ProfileData } from '../types';
import { useDebounce, backgroundTaskScheduler, performanceLogger } from './performanceUtils';
import { CompressionUtils, IndexedDBOptimizer, IncrementalBackupManager, BackgroundSyncManager } from './storageOptimization';

// Optimized store operations with performance enhancements
export class OptimizedStoreOperations {
  private static instance: OptimizedStoreOperations;
  private updateQueue: Map<string, any> = new Map();
  private isProcessingQueue = false;

  private constructor() {}

  static getInstance(): OptimizedStoreOperations {
    if (!OptimizedStoreOperations.instance) {
      OptimizedStoreOperations.instance = new OptimizedStoreOperations();
    }
    return OptimizedStoreOperations.instance;
  }

  // Batched updates for better performance
  queueUpdate(key: string, updateFn: () => void): void {
    this.updateQueue.set(key, updateFn);
    
    if (!this.isProcessingQueue) {
      this.processUpdateQueue();
    }
  }

  private async processUpdateQueue(): Promise<void> {
    this.isProcessingQueue = true;
    
    // Process updates in next tick
    await new Promise(resolve => setTimeout(resolve, 0));
    
    const updates = Array.from(this.updateQueue.values());
    this.updateQueue.clear();
    
    performanceLogger.start('batch-updates');
    
    updates.forEach(updateFn => {
      try {
        updateFn();
      } catch (error) {
        console.error('Update failed:', error);
      }
    });
    
    performanceLogger.end('batch-updates');
    this.isProcessingQueue = false;
  }

  // Optimistic updates with rollback capability
  createOptimisticUpdate<T>(
    currentValue: T,
    optimisticValue: T,
    updateFn: (value: T) => Promise<T>,
    onSuccess?: (result: T) => void,
    onError?: (error: Error, rollbackValue: T) => void
  ) {
    return {
      execute: async () => {
        try {
          const result = await updateFn(optimisticValue);
          onSuccess?.(result);
          return result;
        } catch (error) {
          onError?.(error as Error, currentValue);
          throw error;
        }
      }
    };
  }

  // Memoized selectors for computed values
  createMemoizedSelector<T, R>(
    selector: (state: T) => R,
    dependencies: (state: T) => any[]
  ) {
    let lastDeps: any[] = [];
    let lastResult: R;
    
    return (state: T): R => {
      const currentDeps = dependencies(state);
      const depsChanged = currentDeps.some((dep, index) => dep !== lastDeps[index]);
      
      if (depsChanged || lastDeps.length !== currentDeps.length) {
        lastResult = selector(state);
        lastDeps = currentDeps;
      }
      
      return lastResult;
    };
  }

  // Efficient deep comparison for state updates
  shallowEqual(objA: any, objB: any): boolean {
    if (objA === objB) return true;
    
    const keysA = Object.keys(objA);
    const keysB = Object.keys(objB);
    
    if (keysA.length !== keysB.length) return false;
    
    for (const key of keysA) {
      if (objA[key] !== objB[key]) return false;
    }
    
    return true;
  }

  // Chunked operations for large datasets
  async processInChunks<T, R>(
    items: T[],
    processor: (item: T) => R,
    chunkSize: number = 100
  ): Promise<R[]> {
    const results: R[] = [];
    
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      const chunkResults = chunk.map(processor);
      results.push(...chunkResults);
      
      // Yield control to prevent blocking
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    
    return results;
  }
}

// Performance-optimized store hooks
export const useOptimizedFinanceStore = () => {
  const storeOps = OptimizedStoreOperations.getInstance();

  // Debounced save operations
  const debouncedSave = useDebounce(async (state: AppState, password?: string) => {
    performanceLogger.start('debounced-save');
    
    try {
      // Compress data before saving
      const compressed = await CompressionUtils.compress(JSON.stringify(state));
      
      // Schedule background backup
      BackgroundSyncManager.scheduleSync(state);
      
      performanceLogger.log('Save operation completed', {
        originalSize: JSON.stringify(state).length,
        compressedSize: compressed.length,
        compressionRatio: CompressionUtils.getCompressionRatio(JSON.stringify(state), compressed)
      });
    } catch (error) {
      console.error('Save operation failed:', error);
    } finally {
      performanceLogger.end('debounced-save');
    }
  }, 500);

  // Memoized computed values
  const createComputedValues = useCallback((profileData: ProfileData | null) => {
    if (!profileData) return null;

    return useMemo(() => {
      const totalBalance = profileData.accounts.reduce((sum, account) => {
        return account.type === "credit_card" 
          ? sum - account.balance 
          : sum + account.balance;
      }, 0);

      const totalAssets = [
        ...profileData.stockAssets,
        ...profileData.realEstateAssets,
        ...profileData.cryptoAssets,
        ...profileData.dynamicAssets
      ].reduce((sum, asset) => sum + (asset.currentValue || 0), 0);

      const recentTransactions = profileData.transactions
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10);

      const upcomingGoals = profileData.goals
        .filter(goal => new Date(goal.targetDate) > new Date())
        .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
        .slice(0, 5);

      return {
        totalBalance,
        totalAssets,
        recentTransactions,
        upcomingGoals,
        netWorth: totalBalance + totalAssets
      };
    }, [
      profileData.accounts,
      profileData.stockAssets,
      profileData.realEstateAssets,
      profileData.cryptoAssets,
      profileData.dynamicAssets,
      profileData.transactions,
      profileData.goals
    ]);
  }, []);

  // Optimized transaction operations
  const optimizedTransactionOps = useMemo(() => ({
    addTransaction: (transaction: any, profileId: string, setState: any) => {
      storeOps.queueUpdate(`add-transaction-${Date.now()}`, () => {
        setState((prev: AppState) => {
          const profile = prev.profileData[profileId];
          if (!profile) return prev;

          const newTransaction = {
            ...transaction,
            id: Date.now().toString()
          };

          return {
            ...prev,
            profileData: {
              ...prev.profileData,
              [profileId]: {
                ...profile,
                transactions: [...profile.transactions, newTransaction]
              }
            }
          };
        });
      });
    },

    updateTransaction: (transactionId: string, updates: any, profileId: string, setState: any) => {
      storeOps.queueUpdate(`update-transaction-${transactionId}`, () => {
        setState((prev: AppState) => {
          const profile = prev.profileData[profileId];
          if (!profile) return prev;

          return {
            ...prev,
            profileData: {
              ...prev.profileData,
              [profileId]: {
                ...profile,
                transactions: profile.transactions.map(t =>
                  t.id === transactionId ? { ...t, ...updates } : t
                )
              }
            }
          };
        });
      });
    },

    deleteTransaction: (transactionId: string, profileId: string, setState: any) => {
      storeOps.queueUpdate(`delete-transaction-${transactionId}`, () => {
        setState((prev: AppState) => {
          const profile = prev.profileData[profileId];
          if (!profile) return prev;

          return {
            ...prev,
            profileData: {
              ...prev.profileData,
              [profileId]: {
                ...profile,
                transactions: profile.transactions.filter(t => t.id !== transactionId)
              }
            }
          };
        });
      });
    }
  }), [storeOps]);

  // Background tasks
  const scheduleBackgroundTasks = useCallback(() => {
    // Schedule maintenance tasks
    backgroundTaskScheduler.addTask(
      'maintenance',
      async () => {
        await BackgroundSyncManager.performMaintenanceTasks();
      },
      1
    );

    // Schedule index optimization
    backgroundTaskScheduler.addTask(
      'index-optimization',
      async () => {
        performanceLogger.start('index-optimization');
        IndexedDBOptimizer.clearIndexes();
        performanceLogger.end('index-optimization');
      },
      2
    );
  }, []);

  return {
    debouncedSave,
    createComputedValues,
    optimizedTransactionOps,
    scheduleBackgroundTasks,
    storeOps
  };
};

// Performance monitoring for store operations
export class StorePerformanceMonitor {
  private static metrics: Map<string, number[]> = new Map();

  static startOperation(operationName: string): string {
    const id = `${operationName}-${Date.now()}-${Math.random()}`;
    performanceLogger.start(id);
    return id;
  }

  static endOperation(id: string, operationName: string): void {
    performanceLogger.end(id);
    
    if (performance.getEntriesByName) {
      const entries = performance.getEntriesByName(id);
      if (entries.length > 0) {
        const duration = entries[0].duration;
        
        if (!this.metrics.has(operationName)) {
          this.metrics.set(operationName, []);
        }
        
        const operationMetrics = this.metrics.get(operationName)!;
        operationMetrics.push(duration);
        
        // Keep only last 100 measurements
        if (operationMetrics.length > 100) {
          operationMetrics.shift();
        }
      }
    }
  }

  static getMetrics(operationName: string): {
    average: number;
    min: number;
    max: number;
    count: number;
  } | null {
    const metrics = this.metrics.get(operationName);
    if (!metrics || metrics.length === 0) return null;

    return {
      average: metrics.reduce((sum, val) => sum + val, 0) / metrics.length,
      min: Math.min(...metrics),
      max: Math.max(...metrics),
      count: metrics.length
    };
  }

  static getAllMetrics(): Record<string, any> {
    const result: Record<string, any> = {};
    
    for (const [operationName] of this.metrics) {
      result[operationName] = this.getMetrics(operationName);
    }
    
    return result;
  }

  static clearMetrics(): void {
    this.metrics.clear();
  }
}

// Export singleton instance
export const optimizedStoreOps = OptimizedStoreOperations.getInstance();
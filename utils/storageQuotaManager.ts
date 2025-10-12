/**
 * Storage Quota Management System
 * Manages browser storage quotas and requests additional storage capacity
 */

interface StorageEstimate {
  quota?: number;
  usage?: number;
  usageDetails?: {
    indexedDB?: number;
    caches?: number;
    serviceWorkerRegistrations?: number;
  };
}

interface QuotaManagerState {
  currentQuota: number;
  currentUsage: number;
  usagePercentage: number;
  isPersistent: boolean;
  hasUnlimitedQuota: boolean;
}

class StorageQuotaManager {
  private static instance: StorageQuotaManager;
  private state: QuotaManagerState = {
    currentQuota: 0,
    currentUsage: 0,
    usagePercentage: 0,
    isPersistent: false,
    hasUnlimitedQuota: false
  };

  private constructor() {}

  static getInstance(): StorageQuotaManager {
    if (!StorageQuotaManager.instance) {
      StorageQuotaManager.instance = new StorageQuotaManager();
    }
    return StorageQuotaManager.instance;
  }

  /**
   * Initialize storage quota management
   */
  async initialize(): Promise<QuotaManagerState> {
    try {
      // Check if Storage API is supported
      if (!('storage' in navigator)) {
        console.warn('Storage API not supported');
        return this.state;
      }

      // Get current storage estimate
      await this.updateStorageEstimate();

      // Request persistent storage
      await this.requestPersistentStorage();

      // Try to request unlimited quota for PWAs
      await this.requestUnlimitedQuota();

      console.log('✅ Storage Quota Manager initialized:', this.state);
      return this.state;
    } catch (error) {
      console.error('❌ Failed to initialize storage quota manager:', error);
      return this.state;
    }
  }

  /**
   * Update current storage usage and quota
   */
  async updateStorageEstimate(): Promise<StorageEstimate> {
    try {
      if (!('storage' in navigator) || !navigator.storage.estimate) {
        return {};
      }

      const estimate = await navigator.storage.estimate();
      
      this.state.currentQuota = estimate.quota || 0;
      this.state.currentUsage = estimate.usage || 0;
      this.state.usagePercentage = this.state.currentQuota > 0 
        ? (this.state.currentUsage / this.state.currentQuota) * 100 
        : 0;

      return estimate;
    } catch (error) {
      console.error('Failed to get storage estimate:', error);
      return {};
    }
  }

  /**
   * Request persistent storage to prevent data eviction
   */
  async requestPersistentStorage(): Promise<boolean> {
    try {
      if (!('storage' in navigator) || !navigator.storage.persist) {
        console.warn('Persistent storage not supported');
        return false;
      }

      // Check if already persistent
      this.state.isPersistent = await navigator.storage.persisted();
      
      if (!this.state.isPersistent) {
        // Request persistent storage
        this.state.isPersistent = await navigator.storage.persist();
        
        if (this.state.isPersistent) {
          console.log('✅ Persistent storage granted');
          // Update estimate after getting persistent storage
          await this.updateStorageEstimate();
        } else {
          console.warn('⚠️ Persistent storage denied');
        }
      } else {
        console.log('✅ Already have persistent storage');
      }

      return this.state.isPersistent;
    } catch (error) {
      console.error('Failed to request persistent storage:', error);
      return false;
    }
  }

  /**
   * Request unlimited quota for PWA applications
   */
  async requestUnlimitedQuota(): Promise<boolean> {
    try {
      // This is more of a suggestion to the browser
      // Some browsers may grant more storage to PWAs or frequently used apps
      
      if ('serviceWorker' in navigator) {
        // Having a service worker may influence storage allocation
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          console.log('✅ Service Worker detected - may get increased storage allocation');
        }
      }

      // Check if we got increased storage after persistent request
      const newEstimate = await this.updateStorageEstimate();
      const increasedQuota = this.state.currentQuota > 100 * 1024 * 1024; // > 100MB suggests increased allocation
      
      this.state.hasUnlimitedQuota = increasedQuota;
      
      if (increasedQuota) {
        console.log('✅ Received increased storage allocation:', this.formatBytes(this.state.currentQuota));
      }

      return increasedQuota;
    } catch (error) {
      console.error('Failed to request unlimited quota:', error);
      return false;
    }
  }

  /**
   * Get current storage state
   */
  getState(): QuotaManagerState {
    return { ...this.state };
  }

  /**
   * Get formatted storage information
   */
  getFormattedInfo(): {
    quota: string;
    usage: string;
    available: string;
    percentage: string;
    status: string;
  } {
    const available = this.state.currentQuota - this.state.currentUsage;
    
    return {
      quota: this.formatBytes(this.state.currentQuota),
      usage: this.formatBytes(this.state.currentUsage),
      available: this.formatBytes(available),
      percentage: `${this.state.usagePercentage.toFixed(1)}%`,
      status: this.getStorageStatus()
    };
  }

  /**
   * Get storage status description
   */
  private getStorageStatus(): string {
    if (this.state.hasUnlimitedQuota) return 'Unlimited';
    if (this.state.isPersistent) return 'Persistent';
    if (this.state.usagePercentage > 90) return 'Critical';
    if (this.state.usagePercentage > 75) return 'High Usage';
    if (this.state.usagePercentage > 50) return 'Moderate Usage';
    return 'Normal';
  }

  /**
   * Format bytes to human readable format
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Check if storage cleanup is needed
   */
  shouldCleanup(): boolean {
    return this.state.usagePercentage > 85;
  }

  /**
   * Get recommended actions based on current storage state
   */
  getRecommendedActions(): string[] {
    const actions: string[] = [];

    if (!this.state.isPersistent) {
      actions.push('Request persistent storage to prevent data loss');
    }

    if (this.state.usagePercentage > 90) {
      actions.push('Urgent: Clean up old data or export/archive');
    } else if (this.state.usagePercentage > 75) {
      actions.push('Consider cleaning up old transactions or receipts');
    }

    if (!this.state.hasUnlimitedQuota && this.state.currentQuota < 200 * 1024 * 1024) {
      actions.push('Consider installing as PWA for increased storage');
    }

    return actions;
  }

  /**
   * Monitor storage usage and trigger callbacks when thresholds are exceeded
   */
  async monitorStorage(callbacks: {
    onHighUsage?: (state: QuotaManagerState) => void;
    onCriticalUsage?: (state: QuotaManagerState) => void;
    onQuotaIncrease?: (state: QuotaManagerState) => void;
  }): Promise<void> {
    const previousQuota = this.state.currentQuota;
    
    await this.updateStorageEstimate();
    
    // Check for quota increase
    if (this.state.currentQuota > previousQuota && callbacks.onQuotaIncrease) {
      callbacks.onQuotaIncrease(this.state);
    }
    
    // Check usage thresholds
    if (this.state.usagePercentage > 90 && callbacks.onCriticalUsage) {
      callbacks.onCriticalUsage(this.state);
    } else if (this.state.usagePercentage > 75 && callbacks.onHighUsage) {
      callbacks.onHighUsage(this.state);
    }
  }
}

// Export singleton instance
export const storageQuotaManager = StorageQuotaManager.getInstance();

// Export types
export type { StorageEstimate, QuotaManagerState };
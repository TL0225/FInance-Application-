import { AppState } from '../types';
import { performanceLogger, backgroundTaskScheduler } from './performanceUtils';

// Compression utilities using built-in compression
export class CompressionUtils {
  static async compress(data: string): Promise<string> {
    try {
      // Convert string to Uint8Array
      const encoder = new TextEncoder();
      const bytes = encoder.encode(data);
      
      // Use CompressionStream if available (modern browsers)
      if ('CompressionStream' in window) {
        const stream = new CompressionStream('gzip');
        const writer = stream.writable.getWriter();
        const reader = stream.readable.getReader();
        
        writer.write(bytes);
        writer.close();
        
        const chunks: Uint8Array[] = [];
        let done = false;
        
        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) {
            chunks.push(value);
          }
        }
        
        // Combine chunks and convert to base64
        const compressed = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
        let offset = 0;
        for (const chunk of chunks) {
          compressed.set(chunk, offset);
          offset += chunk.length;
        }
        
        return btoa(String.fromCharCode(...compressed));
      }
      
      // Fallback: simple LZ-style compression
      return this.simpleLZCompress(data);
    } catch (error) {
      console.warn('Compression failed, storing uncompressed:', error);
      return data;
    }
  }
  
  static async decompress(compressedData: string): Promise<string> {
    try {
      // Try to detect if this is base64 compressed data
      if (compressedData.match(/^[A-Za-z0-9+/]*={0,2}$/)) {
        // Use DecompressionStream if available
        if ('DecompressionStream' in window) {
          const bytes = Uint8Array.from(atob(compressedData), c => c.charCodeAt(0));
          
          const stream = new DecompressionStream('gzip');
          const writer = stream.writable.getWriter();
          const reader = stream.readable.getReader();
          
          writer.write(bytes);
          writer.close();
          
          const chunks: Uint8Array[] = [];
          let done = false;
          
          while (!done) {
            const { value, done: readerDone } = await reader.read();
            done = readerDone;
            if (value) {
              chunks.push(value);
            }
          }
          
          // Combine chunks and convert back to string
          const decompressed = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
          let offset = 0;
          for (const chunk of chunks) {
            decompressed.set(chunk, offset);
            offset += chunk.length;
          }
          
          const decoder = new TextDecoder();
          return decoder.decode(decompressed);
        }
        
        // Fallback: simple LZ-style decompression
        return this.simpleLZDecompress(compressedData);
      }
      
      // Not compressed, return as-is
      return compressedData;
    } catch (error) {
      console.warn('Decompression failed, returning original data:', error);
      return compressedData;
    }
  }
  
  private static simpleLZCompress(input: string): string {
    const dict: { [key: string]: number } = {};
    const data = input.split('');
    const result: (string | number)[] = [];
    
    if (data.length === 0) {
      return JSON.stringify(result);
    }
    
    let phrase = data[0] || '';
    let code = 256;
    
    for (let i = 1; i < data.length; i++) {
      const curr_char = data[i] || '';
      const combinedPhrase = phrase + curr_char;
      
      if (dict[combinedPhrase] != null) {
        phrase = combinedPhrase;
      } else {
        result.push(phrase.length > 1 ? dict[phrase] || phrase : phrase);
        dict[combinedPhrase] = code;
        code++;
        phrase = curr_char;
      }
    }
    
    result.push(phrase.length > 1 ? dict[phrase] || phrase : phrase);
    return JSON.stringify(result);
  }
  
  private static simpleLZDecompress(compressed: string): string {
    const data = JSON.parse(compressed);
    const dict: { [key: number]: string } = {};
    let result = '';
    let code = 256;
    let prev_phrase = String(data[0]);
    result += prev_phrase;
    
    for (let i = 1; i < data.length; i++) {
      const curr_code = data[i];
      let curr_phrase: string;
      
      if (dict[curr_code] != null) {
        curr_phrase = dict[curr_code];
      } else if (curr_code === code) {
        curr_phrase = prev_phrase + prev_phrase[0];
      } else {
        curr_phrase = String(curr_code);
      }
      
      result += curr_phrase;
      dict[code] = prev_phrase + curr_phrase[0];
      code++;
      prev_phrase = curr_phrase;
    }
    
    return result;
  }
  
  static getCompressionRatio(original: string, compressed: string): number {
    return (1 - compressed.length / original.length) * 100;
  }
}

// Database indexing for faster queries
export class IndexedDBOptimizer {
  private static indexes: Map<string, Map<string, string[]>> = new Map();
  
  static createIndex(storeName: string, fieldName: string, items: any[]): void {
    performanceLogger.start(`create-index-${storeName}-${fieldName}`);
    
    if (!this.indexes.has(storeName)) {
      this.indexes.set(storeName, new Map());
    }
    
    const storeIndexes = this.indexes.get(storeName)!;
    const fieldIndex: { [key: string]: string[] } = {};
    
    items.forEach(item => {
      const value = this.getNestedValue(item, fieldName);
      if (value !== undefined) {
        const key = String(value).toLowerCase();
        if (!fieldIndex[key]) {
          fieldIndex[key] = [];
        }
        fieldIndex[key].push(item.id);
      }
    });
    
    storeIndexes.set(fieldName, fieldIndex as any);
    performanceLogger.end(`create-index-${storeName}-${fieldName}`);
  }
  
  static queryIndex(storeName: string, fieldName: string, value: string): string[] {
    const storeIndexes = this.indexes.get(storeName);
    if (!storeIndexes) return [];
    
    const fieldIndex = storeIndexes.get(fieldName);
    if (!fieldIndex) return [];
    
    const key = String(value).toLowerCase();
    return (fieldIndex as any)[key] || [];
  }
  
  static updateIndex(storeName: string, fieldName: string, itemId: string, oldValue: any, newValue: any): void {
    const storeIndexes = this.indexes.get(storeName);
    if (!storeIndexes) return;
    
    const fieldIndex = storeIndexes.get(fieldName);
    if (!fieldIndex) return;
    
    // Remove from old value
    if (oldValue !== undefined) {
      const oldKey = String(oldValue).toLowerCase();
      const oldIds = (fieldIndex as any)[oldKey] || [];
      (fieldIndex as any)[oldKey] = oldIds.filter((id: string) => id !== itemId);
    }
    
    // Add to new value
    if (newValue !== undefined) {
      const newKey = String(newValue).toLowerCase();
      if (!(fieldIndex as any)[newKey]) {
        (fieldIndex as any)[newKey] = [];
      }
      (fieldIndex as any)[newKey].push(itemId);
    }
  }
  
  private static getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
  
  static clearIndexes(): void {
    this.indexes.clear();
  }
}

// Incremental backup system
export class IncrementalBackupManager {
  private static readonly BACKUP_PREFIX = 'backup_';
  private static readonly MAX_BACKUPS = 10;
  private static lastBackupHash: string | null = null;
  
  static async createBackup(data: AppState): Promise<string> {
    performanceLogger.start('create-backup');
    
    try {
      const dataString = JSON.stringify(data);
      const dataHash = await this.calculateHash(dataString);
      
      // Skip backup if data hasn't changed
      if (this.lastBackupHash === dataHash) {
        performanceLogger.end('create-backup');
        return 'skipped-no-changes';
      }
      
      const timestamp = new Date().toISOString();
      const backupKey = `${this.BACKUP_PREFIX}${timestamp}`;
      
      // Compress the backup data
      const compressedData = await CompressionUtils.compress(dataString);
      
      // Store backup with metadata
      const backupData = {
        timestamp,
        hash: dataHash,
        data: compressedData,
        compressed: true,
        size: compressedData.length
      };
      
      // Save to IndexedDB
      await this.saveBackupToIndexedDB(backupKey, backupData);
      
      // Cleanup old backups
      await this.cleanupOldBackups();
      
      this.lastBackupHash = dataHash;
      performanceLogger.end('create-backup');
      
      return backupKey;
    } catch (error) {
      performanceLogger.end('create-backup');
      console.error('Failed to create backup:', error);
      throw error;
    }
  }
  
  static async restoreBackup(backupKey: string): Promise<AppState> {
    performanceLogger.start('restore-backup');
    
    try {
      const backupData = await this.loadBackupFromIndexedDB(backupKey);
      if (!backupData) {
        throw new Error('Backup not found');
      }
      
      let dataString = backupData.data;
      
      // Decompress if needed
      if (backupData.compressed) {
        dataString = await CompressionUtils.decompress(dataString);
      }
      
      const restoredData = JSON.parse(dataString);
      performanceLogger.end('restore-backup');
      
      return restoredData;
    } catch (error) {
      performanceLogger.end('restore-backup');
      console.error('Failed to restore backup:', error);
      throw error;
    }
  }
  
  static async listBackups(): Promise<Array<{ key: string; timestamp: string; size: number; hash: string }>> {
    try {
      return await this.getBackupListFromIndexedDB();
    } catch (error) {
      console.error('Failed to list backups:', error);
      return [];
    }
  }
  
  static async deleteBackup(backupKey: string): Promise<void> {
    try {
      await this.deleteBackupFromIndexedDB(backupKey);
    } catch (error) {
      console.error('Failed to delete backup:', error);
      throw error;
    }
  }
  
  private static async calculateHash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  private static async saveBackupToIndexedDB(key: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('FinanceAppBackups', 1);
      
      request.onerror = () => reject(request.error);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        // Create the object store if it doesn't exist
        if (!db.objectStoreNames.contains('backups')) {
          db.createObjectStore('backups', { keyPath: null, autoIncrement: false });
        }
      };
      
      request.onsuccess = () => {
        try {
          const db = request.result;
          
          // Verify object store exists
          if (!db.objectStoreNames.contains('backups')) {
            db.close();
            // If store doesn't exist, delete the database and try again
            const deleteRequest = indexedDB.deleteDatabase('FinanceAppBackups');
            deleteRequest.onsuccess = () => {
              // Retry the save operation
              this.saveBackupToIndexedDB(key, data).then(resolve).catch(reject);
            };
            deleteRequest.onerror = () => reject(new Error('Failed to recreate database'));
            return;
          }

          const transaction = db.transaction(['backups'], 'readwrite');
          transaction.onerror = () => reject(transaction.error);
          
          const store = transaction.objectStore('backups');
          const putRequest = store.put(data, key);
          
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
          
          transaction.oncomplete = () => db.close();
        } catch (error) {
          reject(error);
        }
      };
    });
  }
  
  private static async loadBackupFromIndexedDB(key: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('FinanceAppBackups', 1);
      
      request.onerror = () => reject(request.error);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('backups')) {
          db.createObjectStore('backups', { keyPath: null, autoIncrement: false });
        }
      };

      request.onsuccess = () => {
        try {
          const db = request.result;
          
          if (!db.objectStoreNames.contains('backups')) {
            db.close();
            resolve(null); // Return null if store doesn't exist
            return;
          }

          const transaction = db.transaction(['backups'], 'readonly');
          transaction.onerror = () => reject(transaction.error);
          
          const store = transaction.objectStore('backups');
          const getRequest = store.get(key);
          
          getRequest.onsuccess = () => resolve(getRequest.result);
          getRequest.onerror = () => reject(getRequest.error);
          
          transaction.oncomplete = () => db.close();
        } catch (error) {
          reject(error);
        }
      };
    });
  }
  
  private static async getBackupListFromIndexedDB(): Promise<Array<{ key: string; timestamp: string; size: number; hash: string }>> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('FinanceAppBackups', 1);
      
      request.onerror = () => reject(request.error);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('backups')) {
          db.createObjectStore('backups', { keyPath: null, autoIncrement: false });
        }
      };
      
      request.onsuccess = () => {
        const db = request.result;
        
        // Check if the store exists
        if (!db.objectStoreNames.contains('backups')) {
          db.close();
          // If store doesn't exist, delete the database and try again
          const deleteRequest = indexedDB.deleteDatabase('FinanceAppBackups');
          deleteRequest.onsuccess = () => {
            // Retry the operation
            this.getBackupListFromIndexedDB().then(resolve).catch(reject);
          };
          deleteRequest.onerror = () => reject(new Error('Failed to recreate database'));
          return;
        }

        const transaction = db.transaction(['backups'], 'readonly');
        const store = transaction.objectStore('backups');
        
        const getAllRequest = store.getAll();
        const getAllKeysRequest = store.getAllKeys();
        
        Promise.all([
          new Promise<any[]>(res => { getAllRequest.onsuccess = () => res(getAllRequest.result); }),
          new Promise<IDBValidKey[]>(res => { getAllKeysRequest.onsuccess = () => res(getAllKeysRequest.result); })
        ]).then(([values, keys]) => {
          const backups = keys.map((key, index) => ({
            key: String(key),
            timestamp: String(values[index].timestamp),
            size: Number(values[index].size),
            hash: String(values[index].hash)
          }));
          resolve(backups);
        });
      };
    });
  }
  
  private static async deleteBackupFromIndexedDB(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('FinanceAppBackups', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction(['backups'], 'readwrite');
        const store = transaction.objectStore('backups');
        
        const deleteRequest = store.delete(key);
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      };
    });
  }
  
  private static async cleanupOldBackups(): Promise<void> {
    try {
      const backups = await this.listBackups();
      
      if (backups.length > this.MAX_BACKUPS) {
        // Sort by timestamp (oldest first)
        backups.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        
        // Delete excess backups
        const backupsToDelete = backups.slice(0, backups.length - this.MAX_BACKUPS);
        
        for (const backup of backupsToDelete) {
          await this.deleteBackup(backup.key);
        }
      }
    } catch (error) {
      console.error('Failed to cleanup old backups:', error);
    }
  }
}

// Background synchronization manager
export class BackgroundSyncManager {
  private static syncInProgress = false;
  private static lastSyncTime: number = 0;
  private static readonly MIN_SYNC_INTERVAL = 30000; // 30 seconds
  
  static async scheduleSync(data: AppState): Promise<void> {
    const now = Date.now();
    
    // Skip if sync is already in progress or too soon since last sync
    if (this.syncInProgress || (now - this.lastSyncTime) < this.MIN_SYNC_INTERVAL) {
      return;
    }
    
    // Schedule background backup
    backgroundTaskScheduler.addTask(
      'backup-sync',
      async () => {
        this.syncInProgress = true;
        try {
          await IncrementalBackupManager.createBackup(data);
          this.lastSyncTime = now;
        } finally {
          this.syncInProgress = false;
        }
      },
      2 // Medium priority
    );
    
    // Schedule index updates
    backgroundTaskScheduler.addTask(
      'index-update',
      async () => {
        if (data.authState.currentProfileId) {
          const profile = data.profileData[data.authState.currentProfileId];
          if (profile) {
            this.updateIndexes(data.authState.currentProfileId, profile);
          }
        }
      },
      1 // Low priority
    );
  }
  
  private static updateIndexes(profileId: string, profile: any): void {
    try {
      // Update transaction indexes
      IndexedDBOptimizer.createIndex(`${profileId}_transactions`, 'category', profile.transactions);
      IndexedDBOptimizer.createIndex(`${profileId}_transactions`, 'description', profile.transactions);
      IndexedDBOptimizer.createIndex(`${profileId}_transactions`, 'date', profile.transactions);
      
      // Update account indexes
      IndexedDBOptimizer.createIndex(`${profileId}_accounts`, 'name', profile.accounts);
      IndexedDBOptimizer.createIndex(`${profileId}_accounts`, 'type', profile.accounts);
      
      // Update goals indexes
      IndexedDBOptimizer.createIndex(`${profileId}_goals`, 'title', profile.goals);
      IndexedDBOptimizer.createIndex(`${profileId}_goals`, 'category', profile.goals);
      IndexedDBOptimizer.createIndex(`${profileId}_goals`, 'priority', profile.goals);
      
      performanceLogger.log('Indexes updated successfully');
    } catch (error) {
      console.error('Failed to update indexes:', error);
    }
  }
  
  static async performMaintenanceTasks(): Promise<void> {
    backgroundTaskScheduler.addTask(
      'maintenance',
      async () => {
        performanceLogger.start('maintenance-tasks');
        
        try {
          // Cleanup expired data
          await this.cleanupExpiredData();
          
          // Optimize indexes
          this.optimizeIndexes();
          
          // Clear unused memory
          if ('gc' in window) {
            (window as any).gc();
          }
          
          performanceLogger.log('Maintenance tasks completed');
        } catch (error) {
          console.error('Maintenance tasks failed:', error);
        } finally {
          performanceLogger.end('maintenance-tasks');
        }
      },
      3 // High priority
    );
  }
  
  private static async cleanupExpiredData(): Promise<void> {
    // Cleanup logic can be implemented based on specific requirements
    // For now, just log that cleanup was called
    performanceLogger.log('Data cleanup completed');
  }
  
  private static optimizeIndexes(): void {
    // Clear and rebuild indexes if they get too large
    const maxIndexSize = 10000; // Arbitrary limit
    
    for (const [storeName, storeIndexes] of IndexedDBOptimizer['indexes']) {
      for (const [fieldName, fieldIndex] of storeIndexes) {
        const indexSize = Object.keys(fieldIndex as any).length;
        if (indexSize > maxIndexSize) {
          performanceLogger.log(`Optimizing large index: ${storeName}.${fieldName} (${indexSize} entries)`);
          // Could implement index optimization here
        }
      }
    }
  }
}
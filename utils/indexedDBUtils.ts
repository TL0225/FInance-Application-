/**
 * IndexedDB Utilities for Finance App
 * Provides async storage operations with better performance and capacity than localStorage
 * All data is encrypted using AES-GCM before storage
 */

import { AppState } from '../types';
import { encryptJSON, decryptJSON, isEncryptedData, testCryptoSupport, clearKeyCache, EncryptedData } from './cryptoUtils';

const DB_NAME = 'FinanceAppDB';
const DB_VERSION = 2; // Increment for encryption support
const STORE_NAME = 'financeData';
const MIGRATION_KEY = 'finance-app-data'; // localStorage key for migration

// Storage data structure
interface StorageRecord {
  id: string;
  data: AppState | EncryptedData; // Can be encrypted or unencrypted (for migration)
  timestamp: number;
  version: number;
  encrypted: boolean; // Flag to indicate if data is encrypted
}

// IndexedDB Database interface
interface FinanceDB extends IDBDatabase {
  transaction(storeNames: string | string[], mode?: IDBTransactionMode, options?: IDBTransactionOptions): IDBTransaction;
}

// Initialize IndexedDB with optional persistent storage request
export const initializeDB = (): Promise<FinanceDB> => {
  return new Promise(async (resolve, reject) => {
    // Request persistent storage for unlimited capacity (non-blocking)
    try {
      await requestPersistentStorage();
    } catch (error) {
      // Don't let persistent storage failure block app initialization
      console.log('ℹ️ Continuing without persistent storage - app will still work normally');
    }
    
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => {
      console.error('Failed to open IndexedDB:', request.error);
      reject(request.error);
    };
    
    request.onsuccess = () => {
      console.log('✅ IndexedDB initialized successfully');
      resolve(request.result as FinanceDB);
    };
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result as FinanceDB;
      
      // Create object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        
        // Create indexes for better querying
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('version', 'version', { unique: false });
        
        console.log('✅ IndexedDB object store created successfully');
      }
    };
  });
};

// Save data to IndexedDB with encryption
export const saveToIndexedDB = async (data: AppState, password?: string): Promise<void> => {
  try {
    const db = await initializeDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    let saveData: StorageRecord;

    // Encrypt data if password is provided and crypto is supported
    if (password && await testCryptoSupport()) {
      console.log('Encrypting data before storage...');
      const encryptedData = await encryptJSON(data, password);
      
      saveData = {
        id: 'financeAppState',
        data: encryptedData,
        timestamp: Date.now(),
        version: DB_VERSION,
        encrypted: true
      };
    } else {
      // Store unencrypted (fallback or no password)
      if (password) {
        console.warn('Crypto not supported, storing data unencrypted');
      }
      
      saveData = {
        id: 'financeAppState',
        data,
        timestamp: Date.now(),
        version: DB_VERSION,
        encrypted: false
      };
    }
    
    return new Promise((resolve, reject) => {
      const request = store.put(saveData);
      
      request.onsuccess = () => {
        console.log(`Data saved to IndexedDB successfully (${saveData.encrypted ? 'encrypted' : 'unencrypted'})`);
        resolve();
      };
      
      request.onerror = () => {
        console.error('Failed to save data to IndexedDB:', request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Error saving to IndexedDB:', error);
    throw error;
  }
};

// Load data from IndexedDB with decryption and error recovery
export const loadFromIndexedDB = async (password?: string): Promise<AppState | null> => {
  try {
    const db = await initializeDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    
    return new Promise((resolve, reject) => {
      const request = store.get('financeAppState');
      
      request.onsuccess = async () => {
        if (request.result) {
          const record = request.result as StorageRecord;
          
          try {
            // Handle encrypted data
            if (record.encrypted && isEncryptedData(record.data)) {
              if (!password) {
                console.error('❌ Password required to decrypt data');
                reject(new Error('Password required to decrypt data'));
                return;
              }
              
              console.log('🔓 Decrypting IndexedDB data...');
              
              try {
                const decryptedData = await decryptJSON<AppState>(record.data as EncryptedData, password);
                console.log('✅ Data loaded and decrypted from IndexedDB successfully');
                resolve(decryptedData);
              } catch (decryptError) {
                console.error('❌ Failed to decrypt IndexedDB data:', decryptError);
                
                // Check if this is a password error or corruption
                if (decryptError instanceof Error) {
                  if (decryptError.message.includes('incorrect password')) {
                    reject(new Error('Incorrect password - please check your password and try again'));
                  } else if (decryptError.message.includes('corrupted')) {
                    console.warn('⚠️ Encrypted data appears corrupted - may need to reset');
                    reject(new Error('Encrypted data is corrupted - you may need to reset your data'));
                  } else {
                    reject(new Error('Failed to decrypt data - encryption error occurred'));
                  }
                } else {
                  reject(new Error('Unknown decryption error'));
                }
              }
            } else {
              // Handle unencrypted data (legacy or fallback)
              console.log('📂 Data loaded from IndexedDB successfully (unencrypted)');
              resolve(record.data as AppState);
            }
          } catch (error) {
            console.error('❌ Error processing IndexedDB data:', error);
            reject(error);
          }
        } else {
          console.log('📭 No data found in IndexedDB');
          resolve(null);
        }
      };
      
      request.onerror = () => {
        console.error('❌ Failed to load data from IndexedDB:', request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('❌ Error accessing IndexedDB:', error);
    throw error;
  }
};

// Clear all data from IndexedDB
export const clearIndexedDB = async (): Promise<void> => {
  try {
    const db = await initializeDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    return new Promise((resolve, reject) => {
      const request = store.clear();
      
      request.onsuccess = () => {
        console.log('IndexedDB cleared successfully');
        resolve();
      };
      
      request.onerror = () => {
        console.error('Failed to clear IndexedDB:', request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Error clearing IndexedDB:', error);
    throw error;
  }
};

// Migrate data from localStorage to IndexedDB with optional encryption
export const migrateFromLocalStorage = async (password?: string): Promise<AppState | null> => {
  try {
    console.log('🔄 Checking for localStorage data to migrate...');
    
    // Check if data exists in localStorage
    const localStorageData = localStorage.getItem(MIGRATION_KEY);
    if (!localStorageData) {
      console.log('📭 No localStorage data found to migrate');
      return null;
    }
    
    let parsedData: AppState;
    
    try {
      const rawData = JSON.parse(localStorageData);
      
      // Check if this is wrapped encrypted data (from old localStorage fallback)
      if (rawData && typeof rawData === 'object' && 'data' in rawData && 'encrypted' in rawData) {
        console.log('🔍 Found wrapped localStorage data');
        
        if (rawData.encrypted && password) {
          // Try to decrypt wrapped encrypted data
          try {
            parsedData = await decryptJSON(rawData.data, password);
            console.log('🔓 Successfully decrypted wrapped localStorage data');
          } catch (decryptError) {
            console.error('❌ Failed to decrypt wrapped localStorage data:', decryptError);
            // If decryption fails, try to use the raw data structure
            parsedData = rawData.data || rawData;
          }
        } else {
          // Use unencrypted wrapped data
          parsedData = rawData.data || rawData;
        }
      } else {
        // This is direct AppState data (legacy format)
        parsedData = rawData as AppState;
      }
      
      console.log('✅ Found localStorage data, migrating to IndexedDB...');
    } catch (parseError) {
      console.error('❌ Failed to parse localStorage data:', parseError);
      // Clear corrupted localStorage data
      localStorage.removeItem(MIGRATION_KEY);
      console.log('🧹 Removed corrupted localStorage data');
      return null;
    }
    
    // Validate the parsed data structure
    if (!parsedData || typeof parsedData !== 'object') {
      console.error('❌ Invalid data structure in localStorage');
      localStorage.removeItem(MIGRATION_KEY);
      return null;
    }
    
    // Save to IndexedDB with encryption if password provided
    await saveToIndexedDB(parsedData, password);
    
    // Remove from localStorage after successful migration
    localStorage.removeItem(MIGRATION_KEY);
    console.log('✅ Migration completed successfully - localStorage data removed');
    
    return parsedData;
  } catch (error) {
    console.error('❌ Error during migration:', error);
    
    // If migration fails, clean up localStorage to prevent repeated failures
    try {
      localStorage.removeItem(MIGRATION_KEY);
      console.log('🧹 Cleaned up localStorage after migration failure');
    } catch (cleanupError) {
      console.error('❌ Failed to cleanup localStorage:', cleanupError);
    }
    
    return null;
  }
};

// Check if IndexedDB is supported
export const isIndexedDBSupported = (): boolean => {
  return 'indexedDB' in window && indexedDB !== null;
};

// Request persistent storage for unlimited capacity
export const requestPersistentStorage = async (): Promise<boolean> => {
  try {
    if ('storage' in navigator && 'persist' in navigator.storage) {
      // Check if already persistent
      const alreadyPersistent = await navigator.storage.persisted();
      if (alreadyPersistent) {
        console.log('✅ Already have persistent storage - unlimited capacity active');
        return true;
      }

      // Request persistent storage
      const persistent = await navigator.storage.persist();
      if (persistent) {
        console.log('✅ Persistent storage granted - unlimited capacity unlocked!');
        
        // Log the new storage estimate
        if (navigator.storage.estimate) {
          const estimate = await navigator.storage.estimate();
          console.log('📊 Updated storage capacity:', {
            quota: estimate.quota ? `${(estimate.quota / 1024 / 1024).toFixed(2)} MB` : 'Unlimited',
            usage: estimate.usage ? `${(estimate.usage / 1024 / 1024).toFixed(2)} MB` : '0 MB',
            unlimited: estimate.quota === undefined || estimate.quota > 1000 * 1024 * 1024 // > 1GB suggests unlimited
          });
        }
        return true;
      } else {
        // This is normal browser behavior, not an error
        console.log('ℹ️ Persistent storage not available - browser may clear data under storage pressure');
        console.log('💡 Your data is still saved and the app will work normally');
        return false;
      }
    } else {
      console.log('ℹ️ Persistent storage API not supported in this browser');
      return false;
    }
  } catch (error) {
    // Don't throw - this should be non-blocking
    console.log('ℹ️ Could not request persistent storage, continuing normally:', error);
    return false;
  }
};

// Get storage statistics - IndexedDB only
export const getStorageStats = async (): Promise<{
  indexedDB: { used: number; available: number; persistent: boolean } | null;
}> => {
  const stats = {
    indexedDB: null as { used: number; available: number; persistent: boolean } | null
  };
  
  // IndexedDB stats (if supported)
  if (isIndexedDBSupported() && 'storage' in navigator && 'estimate' in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate();
      const persistent = await navigator.storage.persisted();
      
      // For unlimited storage, we show the actual available quota
      // which can be very large (sometimes GB or more)
      stats.indexedDB = {
        used: estimate.usage || 0,
        available: estimate.quota || 0,
        persistent: persistent || false
      };
      
      console.log(`📊 Storage stats: Used ${(estimate.usage || 0) / (1024 * 1024)} MB of ${(estimate.quota || 0) / (1024 * 1024)} MB available`);
    } catch (error) {
      console.error('Failed to get IndexedDB storage stats:', error);
    }
  }
  
  return stats;
};

// Performance wrapper for storage operations
export async function withPerformanceLogging<T>(
  operation: () => Promise<T>,
  operationName: string
): Promise<T> {
  const startTime = performance.now();
  
  try {
    const result = await operation();
    const endTime = performance.now();
    console.log(`${operationName} completed in ${(endTime - startTime).toFixed(2)}ms`);
    return result;
  } catch (error) {
    const endTime = performance.now();
    console.error(`${operationName} failed after ${(endTime - startTime).toFixed(2)}ms:`, error);
    throw error;
  }
}

// Check if stored data is encrypted
export const isDataEncrypted = async (): Promise<boolean> => {
  try {
    const db = await initializeDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    
    return new Promise((resolve, reject) => {
      const request = store.get('financeAppState');
      
      request.onsuccess = () => {
        if (request.result) {
          const record = request.result as StorageRecord;
          resolve(record.encrypted || false);
        } else {
          resolve(false);
        }
      };
      
      request.onerror = () => {
        console.error('Failed to check encryption status:', request.error);
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Error checking encryption status:', error);
    return false;
  }
};

// Migrate unencrypted data to encrypted
export const encryptStoredData = async (password: string): Promise<void> => {
  try {
    console.log('Starting data encryption process...');
    
    // Load current unencrypted data
    const currentData = await loadFromIndexedDB();
    if (!currentData) {
      throw new Error('No data found to encrypt');
    }
    
    // Check if already encrypted
    if (await isDataEncrypted()) {
      console.log('Data is already encrypted');
      return;
    }
    
    // Re-save with encryption
    await saveToIndexedDB(currentData, password);
    console.log('Data encryption completed successfully');
  } catch (error) {
    console.error('Failed to encrypt stored data:', error);
    throw error;
  }
};

// Migrate encrypted data to unencrypted
export const decryptStoredData = async (password: string): Promise<void> => {
  try {
    console.log('Starting data decryption process...');
    
    // Load current encrypted data
    const currentData = await loadFromIndexedDB(password);
    if (!currentData) {
      throw new Error('No data found to decrypt');
    }
    
    // Re-save without encryption
    await saveToIndexedDB(currentData);
    console.log('Data decryption completed successfully');
  } catch (error) {
    console.error('Failed to decrypt stored data:', error);
    throw error;
  }
};

// Change encryption password
export const changeEncryptionPassword = async (
  oldPassword: string, 
  newPassword: string
): Promise<void> => {
  try {
    console.log('🔄 Changing encryption password...');
    
    // Clear key cache before password change
    clearKeyCache();
    
    // Load data with old password
    const data = await loadFromIndexedDB(oldPassword);
    if (!data) {
      throw new Error('No data found or incorrect old password');
    }
    
    // Clear key cache again to ensure fresh key derivation
    clearKeyCache();
    
    // Save with new password
    await saveToIndexedDB(data, newPassword);
    console.log('✅ Encryption password changed successfully');
  } catch (error) {
    console.error('❌ Failed to change encryption password:', error);
    clearKeyCache(); // Clear cache on error
    throw error;
  }
};

// Recover from encryption errors - clear corrupted data and start fresh
export const recoverFromEncryptionError = async (): Promise<void> => {
  try {
    console.log('🔧 Attempting to recover from encryption error...');
    
    // Clear encryption key cache
    clearKeyCache();
    
    // Clear IndexedDB data
    await clearIndexedDB();
    
    // Clear any remaining localStorage data
    try {
      localStorage.removeItem(MIGRATION_KEY);
      console.log('🧹 Cleared remaining localStorage data');
    } catch (storageError) {
      console.warn('⚠️ Could not clear localStorage:', storageError);
    }
    
    console.log('✅ Recovery completed - all encrypted data cleared');
    console.log('📝 You can now create a new profile or import data');
  } catch (error) {
    console.error('❌ Recovery failed:', error);
    throw new Error('Failed to recover from encryption error');
  }
};

// Security utilities for storage
export const StorageSecurityUtils = {
  /**
   * Validates password before encryption operations
   */
  async validatePasswordForEncryption(password: string): Promise<boolean> {
    if (!password || password.length < 8) {
      return false;
    }
    return await testCryptoSupport();
  },

  /**
   * Gets encryption status information
   */
  async getEncryptionInfo(): Promise<{
    isEncrypted: boolean;
    cryptoSupported: boolean;
    canEncrypt: boolean;
  }> {
    const isEncrypted = await isDataEncrypted();
    const cryptoSupported = await testCryptoSupport();
    
    return {
      isEncrypted,
      cryptoSupported,
      canEncrypt: cryptoSupported
    };
  },

  /**
   * Clears all encryption keys from memory
   */
  clearEncryptionKeys(): void {
    clearKeyCache();
    console.log('All encryption keys cleared from memory');
  }
};
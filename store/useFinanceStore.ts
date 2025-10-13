import { useState, useEffect, useMemo } from "react";
import {
  Account,
  Transaction,
  StockAsset,
  CustomStockPrice,
  RealEstateAsset,
  CryptoAsset,
  DynamicAsset,
  LoginSession,
  Goal,
  GoalContribution,
  GoalMilestone,
  GoalFile,
  User,
  Due,
  DueFile,
  Receipt,
  InventoryItem,
  AppState,
  ProfileData,
  UserProfile,
  AuthAttempt,
  SessionConfig,
  SecurityQuestions,
  AuditLogEntry,
} from "../types";
import {
  getClientInfo,
  getInitialLoginSessions
} from "../data/initialData";
import {
  exportAsJSON as exportJSON,
  exportAsCSV as exportCSV,
  exportAsTextSummary as exportTextSummary,
  exportAsEncryptedJSON as exportEncrypted,
  importEncryptedJSON as importEncrypted,
  importJSON as importPlainJSON,
  validateExportData,
} from "../utils/exportData";
import {
  saveToIndexedDB,
  loadFromIndexedDB,
  migrateFromLocalStorage,
  isIndexedDBSupported,
  withPerformanceLogging,
  isDataEncrypted,
  encryptStoredData,
  decryptStoredData,
  changeEncryptionPassword,
  StorageSecurityUtils,
  requestPersistentStorage,
  recoverFromEncryptionError
} from "../utils/indexedDBUtils";

interface ImportedStock{
    symbol: string;
    name: string;
    quantity: number;
    avgPrice: number;
    costBasis: number;
    unrealizedGainPercent: number;
     unrealizedGainDollar: number;
     value: number;
}

const STORAGE_KEY = 'finance-app-data';

// Helper to create empty profile data
const createEmptyProfileData = (user: User): ProfileData => ({
  user,
  accounts: [],
  transactions: [],
  stockAssets: [],
  customStockPrices: [],
  realEstateAssets: [],
  cryptoAssets: [],
  dynamicAssets: [],
  assetBoxOrder: ['total', 'stocks', 'realEstate', 'crypto'],
  loginSessions: getInitialLoginSessions(),
  goals: [],
  goalContributions: [],
  goalMilestones: [],
  goalFiles: [],
  dues: [],
  dueFiles: [],
  receipts: [],
  inventoryItems: [],
  auditLogs: []
});


// Default state
const getDefaultState = (): AppState => ({
  isLoaded: false,
  authState: {
    isAuthenticated: false,
    currentProfileId: null,
    profiles: [],
    failedAttempts: [],
    isLockedOut: false,
    lockoutUntil: null,
    sessionConfig: {
      requireReauthOnClose: false,
      sessionDuration: 0,
      lastSessionTimestamp: null
    }
  },
  profileData: {},
  auditLogs: []
});

let store: {
  state: AppState;
  listeners: Set<() => void>;
  setState: (updater: (prevState: AppState) => AppState) => void;
  getState: () => AppState;
} = {
  state: getDefaultState(),
  listeners: new Set(),
  setState(updater) {
    store.state = updater(store.state);
    store.listeners.forEach((listener) => listener());
  },
  getState() {
    return store.state;
  },
};

// Load data from IndexedDB
const loadFromStorage = async (password?: string): Promise<AppState> => {
  try {
    if (!isIndexedDBSupported()) throw new Error('IndexedDB not supported');
    await requestPersistentStorage();
    let data = await withPerformanceLogging(() => loadFromIndexedDB(password), 'Load from IndexedDB');
    if (!data) data = await withPerformanceLogging(() => migrateFromLocalStorage(password), 'Migrate from localStorage');
    if (!data) return { ...getDefaultState(), isLoaded: true };
    return {
      isLoaded: true,
      authState: data.authState || getDefaultState().authState,
      profileData: data.profileData || {},
      auditLogs: data.auditLogs || []
    };
  } catch (error) {
    console.error('❌ Error loading data from storage:', error);
    if (error instanceof Error) {
        if (error.message.includes('IndexedDB not supported')) throw error;
        if (error.message.includes('decrypt') || error.message.includes('password') || error.message.includes('corrupted')) throw error;
    }
    return { ...getDefaultState(), isLoaded: true };
  }
};

// Save data to IndexedDB
const saveToStorage = async (data: AppState, password?: string): Promise<void> => {
    try {
        if (!isIndexedDBSupported()) throw new Error('IndexedDB not supported');
        await withPerformanceLogging(() => saveToIndexedDB(data, password), 'Save to IndexedDB');
    } catch (error) {
        console.error('❌ Error saving data to IndexedDB:', error);
        if (error instanceof Error && error.name === 'QuotaExceededError') {
            await requestPersistentStorage();
        }
        throw error;
    }
};

// Helper function to update profile data
const updateProfileData = (
  prev: AppState,
  profileId: string,
  updates: Partial<ProfileData>
): AppState => {
  const currentProfile = prev.profileData[profileId];
  if (!currentProfile) return prev;
  return {
    ...prev,
    profileData: {
      ...prev.profileData,
      [profileId]: { ...currentProfile, ...updates } as ProfileData
    }
  };
};

let isStoreInitialized = false;

export const useFinanceStore = () => {
    const [state, setState] = useState<AppState>(store.getState());
    const [encryptionPassword, setEncryptionPassword] = useState<string | null>(null);
    const [isEncryptionEnabled, setIsEncryptionEnabled] = useState<boolean>(false);

    useEffect(() => {
        const listener = () => setState(store.getState());
        store.listeners.add(listener);
        return () => { store.listeners.delete(listener); };
    }, []);

    useEffect(() => {
        const checkEncryption = async () => {
            try { setIsEncryptionEnabled(await isDataEncrypted()); } 
            catch { setIsEncryptionEnabled(false); }
        };
        checkEncryption();
    }, []);

    useEffect(() => {
        if (isStoreInitialized) return;
        isStoreInitialized = true;
        const initializeStore = async () => {
            try {
                const loadedState = await loadFromStorage();
                store.setState(() => ({ ...loadedState, isLoaded: true }));
            } catch (error) {
                if (error instanceof Error && error.message.includes('Password required')) {
                    setIsEncryptionEnabled(true);
                }
                store.setState(() => ({ ...getDefaultState(), isLoaded: true }));
            }
        };
        initializeStore();
    }, []);

    useEffect(() => {
        if (!state.isLoaded) return;
        const timeoutId = setTimeout(() => {
            const password = isEncryptionEnabled && encryptionPassword ? encryptionPassword : undefined;
            saveToStorage(store.getState(), password).catch(err => console.error(err));
        }, 1000);
        return () => clearTimeout(timeoutId);
    }, [state, encryptionPassword, isEncryptionEnabled]);

    const currentProfile = useMemo((): ProfileData | null => {
        if (!state.authState.currentProfileId || !state.authState.isAuthenticated) return null;
        return state.profileData[state.authState.currentProfileId] || null;
    }, [state.authState.currentProfileId, state.authState.isAuthenticated, state.profileData]);

    const totalBalance = currentProfile?.accounts.reduce((sum, account) => account.type === "credit" ? sum - account.balance : sum + account.balance, 0) || 0;

    const calculateAPYInterest = (account: Account): number => {
        if (!account.apy || account.apy <= 0 || !account.createdDate) return 0;
        const daysDiff = Math.floor((new Date().getTime() - new Date(account.createdDate).getTime()) / 86400000);
        if (daysDiff <= 0) return 0;
        return account.balance * (account.apy / 100 / 365) * daysDiff;
    };

    const addAccount = (account: Omit<Account, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newAccount: Account = { ...account, id: Date.now().toString(), createdDate: account.createdDate || new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { accounts: [...(prev.profileData[profileId]?.accounts || []), newAccount] }));
    };

    const updateAccount = (accountId: string, updatedAccount: Partial<Account>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            accounts: (prev.profileData[profileId]?.accounts || []).map(acc => acc.id === accountId ? { ...acc, ...updatedAccount } : acc)
        }));
    };

    const deleteAccount = (accountId: string): boolean => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return false;
        const profile = store.getState().profileData[profileId];
        if (!profile || profile.transactions.some(t => t.accountId === accountId)) return false;
        store.setState(prev => updateProfileData(prev, profileId, {
            accounts: profile.accounts.filter(acc => acc.id !== accountId)
        }));
        return true;
    };

    const addTransaction = (transaction: Omit<Transaction, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newTransaction: Transaction = { ...transaction, id: Date.now().toString() };
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const updatedAccounts = profile.accounts.map(account => {
                if (account.id === transaction.accountId) {
                    const newBalance = account.type === "credit" ? account.balance - transaction.amount : account.balance + transaction.amount;
                    return { ...account, balance: newBalance };
                }
                return account;
            });
            return updateProfileData(prev, profileId, { transactions: [...profile.transactions, newTransaction], accounts: updatedAccounts });
        });
    };

    const updateTransaction = (transactionId: string, updatedTransaction: Partial<Transaction>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const oldTransaction = profile.transactions.find(t => t.id === transactionId);
            if (!oldTransaction) return prev;
            const newTransactions = profile.transactions.map(t => t.id === transactionId ? { ...t, ...updatedTransaction } : t);
            let updatedAccounts = profile.accounts;
            if (updatedTransaction.amount !== undefined || updatedTransaction.accountId !== undefined) {
                updatedAccounts = profile.accounts.map(account => {
                    let newBalance = account.balance;
                    if (account.id === oldTransaction.accountId) {
                        newBalance += account.type === 'credit' ? oldTransaction.amount : -oldTransaction.amount;
                    }
                    if (account.id === (updatedTransaction.accountId || oldTransaction.accountId)) {
                        newBalance += account.type === 'credit' ? -(updatedTransaction.amount || oldTransaction.amount) : (updatedTransaction.amount || oldTransaction.amount);
                    }
                    return { ...account, balance: newBalance };
                });
            }
            return updateProfileData(prev, profileId, { transactions: newTransactions, accounts: updatedAccounts });
        });
    };

    const deleteTransaction = (transactionId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const transactionToDelete = profile.transactions.find(t => t.id === transactionId);
            if (!transactionToDelete) return prev;
            const updatedAccounts = profile.accounts.map(account => {
                if (account.id === transactionToDelete.accountId) {
                    const newBalance = account.type === 'credit' ? account.balance + transactionToDelete.amount : account.balance - transactionToDelete.amount;
                    return { ...account, balance: newBalance };
                }
                return account;
            });
            return updateProfileData(prev, profileId, {
                transactions: profile.transactions.filter(t => t.id !== transactionId),
                accounts: updatedAccounts
            });
        });
    };
    
    const addStockAsset = (stockAsset: Omit<StockAsset, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newStockAsset: StockAsset = { ...stockAsset, id: Date.now().toString() };
        store.setState(prev => updateProfileData(prev, profileId, { stockAssets: [...(prev.profileData[profileId]?.stockAssets || []), newStockAsset] }));
    };

    const updateStockAsset = (stockAssetId: string, updatedStockAsset: Partial<StockAsset>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            stockAssets: (prev.profileData[profileId]?.stockAssets || []).map(asset => asset.id === stockAssetId ? { ...asset, ...updatedStockAsset } : asset)
        }));
    };

    const deleteStockAsset = (stockAssetId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            stockAssets: (prev.profileData[profileId]?.stockAssets || []).filter(asset => asset.id !== stockAssetId)
        }));
    };

    const addCustomStockPrice = (customPrice: Omit<CustomStockPrice, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newCustomPrice: CustomStockPrice = { ...customPrice, id: Date.now().toString(), lastUpdated: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { customStockPrices: [...(prev.profileData[profileId]?.customStockPrices || []), newCustomPrice] }));
    };

    const updateCustomStockPrice = (customPriceId: string, updatedPrice: Partial<CustomStockPrice>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            customStockPrices: (prev.profileData[profileId]?.customStockPrices || []).map(price => price.id === customPriceId ? { ...price, ...updatedPrice, lastUpdated: new Date().toISOString() } : price)
        }));
    };

    const deleteCustomStockPrice = (customPriceId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            customStockPrices: (prev.profileData[profileId]?.customStockPrices || []).filter(price => price.id !== customPriceId)
        }));
    };
    
    const addRealEstateAsset = (realEstateAsset: Omit<RealEstateAsset, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newRealEstateAsset: RealEstateAsset = { ...realEstateAsset, id: Date.now().toString() };
        store.setState(prev => updateProfileData(prev, profileId, { realEstateAssets: [...(prev.profileData[profileId]?.realEstateAssets || []), newRealEstateAsset] }));
    };

    const updateRealEstateAsset = (realEstateAssetId: string, updatedRealEstateAsset: Partial<RealEstateAsset>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            realEstateAssets: (prev.profileData[profileId]?.realEstateAssets || []).map(asset => asset.id === realEstateAssetId ? { ...asset, ...updatedRealEstateAsset } : asset)
        }));
    };

    const deleteRealEstateAsset = (realEstateAssetId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            realEstateAssets: (prev.profileData[profileId]?.realEstateAssets || []).filter(asset => asset.id !== realEstateAssetId)
        }));
    };

    const addCryptoAsset = (cryptoAsset: Omit<CryptoAsset, "id">) => {
    const profileId = store.getState().authState.currentProfileId;
    if (!profileId) return;
    
    const profile = store.getState().profileData[profileId];
    if (!profile) return;
    
    // ✅ Check if crypto with same symbol already exists
    const existingCrypto = profile.cryptoAssets.find(
        crypto => crypto.symbol.toUpperCase() === cryptoAsset.symbol.toUpperCase()
    );
    
    if (existingCrypto) {
        // ✅ Combine with existing: calculate weighted average purchase price
        const totalAmount = existingCrypto.amount + cryptoAsset.amount;
        const totalCost = (existingCrypto.amount * existingCrypto.purchasePrice) + 
                         (cryptoAsset.amount * cryptoAsset.purchasePrice);
        const weightedAvgPrice = totalCost / totalAmount;
        
        // ✅ Update existing crypto
        store.setState(prev => updateProfileData(prev, profileId, {
            cryptoAssets: profile.cryptoAssets.map(crypto => 
                crypto.id === existingCrypto.id 
                    ? { 
                        ...crypto, 
                        amount: totalAmount,
                        purchasePrice: weightedAvgPrice,
                        // Keep the earliest purchase date
                        purchaseDate: new Date(crypto.purchaseDate) < new Date(cryptoAsset.purchaseDate) 
                            ? crypto.purchaseDate 
                            : cryptoAsset.purchaseDate
                      }
                    : crypto
            )
        }));
    } else {
        // ✅ Add new crypto asset
        const newCryptoAsset: CryptoAsset = { ...cryptoAsset, id: Date.now().toString() };
        store.setState(prev => updateProfileData(prev, profileId, { 
            cryptoAssets: [...profile.cryptoAssets, newCryptoAsset] 
        }));
    }
};

    const updateCryptoAsset = (cryptoAssetId: string, updatedCryptoAsset: Partial<CryptoAsset>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            cryptoAssets: (prev.profileData[profileId]?.cryptoAssets || []).map(asset => asset.id === cryptoAssetId ? { ...asset, ...updatedCryptoAsset } : asset)
        }));
    };

    const deleteCryptoAsset = (cryptoAssetId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            cryptoAssets: (prev.profileData[profileId]?.cryptoAssets || []).filter(asset => asset.id !== cryptoAssetId)
        }));
    };

    const addDynamicAsset = (dynamicAsset: Omit<DynamicAsset, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newDynamicAsset: DynamicAsset = { ...dynamicAsset, id: Date.now().toString() };
        store.setState(prev => updateProfileData(prev, profileId, { dynamicAssets: [...(prev.profileData[profileId]?.dynamicAssets || []), newDynamicAsset] }));
    };

    const updateDynamicAsset = (dynamicAssetId: string, updatedDynamicAsset: Partial<DynamicAsset>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dynamicAssets: (prev.profileData[profileId]?.dynamicAssets || []).map(asset => asset.id === dynamicAssetId ? { ...asset, ...updatedDynamicAsset } : asset)
        }));
    };

    const deleteDynamicAsset = (dynamicAssetId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dynamicAssets: (prev.profileData[profileId]?.dynamicAssets || []).filter(asset => asset.id !== dynamicAssetId)
        }));
    };

    const setAssetBoxOrder = (order: string[]) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, { assetBoxOrder: order }));
    };

    const addLoginSession = () => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const clientInfo = getClientInfo();
        const newSession: LoginSession = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            ipAddress: clientInfo.ipAddress,
            userAgent: clientInfo.userAgent,
            location: clientInfo.location,
            isActive: true
        };
        store.setState(prev => updateProfileData(prev, profileId, {
            loginSessions: [newSession, ...(prev.profileData[profileId]?.loginSessions || []).map(s => ({ ...s, isActive: false }))]
        }));
    };

    const revokeLoginSession = (sessionId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            loginSessions: (prev.profileData[profileId]?.loginSessions || []).filter(s => s.id !== sessionId)
        }));
    };

    const calculatePriorityByDate = (targetDate: string): "low" | "medium" | "high" | "critical" => {
        const diffDays = Math.ceil((new Date(targetDate).getTime() - new Date().getTime()) / 86400000);
        if (diffDays < 0 || diffDays <= 7) return "critical";
        if (diffDays <= 30) return "high";
        if (diffDays <= 90) return "medium";
        return "low";
    };

    const addGoal = (goal: Omit<Goal, "id" | "createdDate" | "lastUpdated">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newGoal: Goal = {
            ...goal,
            id: Date.now().toString(),
            calculatedPriority: calculatePriorityByDate(goal.targetDate),
            files: [],
            createdDate: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
        };
        store.setState(prev => updateProfileData(prev, profileId, { goals: [...(prev.profileData[profileId]?.goals || []), newGoal] }));
    };
    
    const updateGoal = (goalId: string, updatedGoal: Partial<Goal>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goals: (prev.profileData[profileId]?.goals || []).map(goal => {
                if (goal.id === goalId) {
                    const updated = { ...goal, ...updatedGoal, lastUpdated: new Date().toISOString() };
                    if (updatedGoal.targetDate) {
                        updated.calculatedPriority = calculatePriorityByDate(updatedGoal.targetDate);
                    }
                    return updated;
                }
                return goal;
            })
        }));
    };

    const updateGoalPriorities = () => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goals: (prev.profileData[profileId]?.goals || []).map(goal => ({ ...goal, calculatedPriority: calculatePriorityByDate(goal.targetDate) }))
        }));
    };

    const deleteGoal = (goalId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goals: (prev.profileData[profileId]?.goals || []).filter(g => g.id !== goalId),
            goalContributions: (prev.profileData[profileId]?.goalContributions || []).filter(c => c.goalId !== goalId),
            goalMilestones: (prev.profileData[profileId]?.goalMilestones || []).filter(m => m.goalId !== goalId),
            goalFiles: (prev.profileData[profileId]?.goalFiles || []).filter(f => f.goalId !== goalId),
        }));
    };
    
    const addGoalContribution = (contribution: Omit<GoalContribution, "id" | "date">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newContribution: GoalContribution = { ...contribution, id: Date.now().toString(), date: new Date().toISOString() };
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const updatedGoals = profile.goals.map(goal => goal.id === contribution.goalId ? { ...goal, currentAmount: goal.currentAmount + contribution.amount, lastUpdated: new Date().toISOString() } : goal);
            return updateProfileData(prev, profileId, { goalContributions: [...profile.goalContributions, newContribution], goals: updatedGoals });
        });
    };

    const updateGoalContribution = (contributionId: string, updatedContribution: Partial<GoalContribution>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goalContributions: (prev.profileData[profileId]?.goalContributions || []).map(c => c.id === contributionId ? { ...c, ...updatedContribution } : c)
        }));
    };

    const deleteGoalContribution = (contributionId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const contribution = profile.goalContributions.find(c => c.id === contributionId);
            if (!contribution) return prev;
            const updatedGoals = profile.goals.map(goal => goal.id === contribution.goalId ? { ...goal, currentAmount: goal.currentAmount - contribution.amount, lastUpdated: new Date().toISOString() } : goal);
            return updateProfileData(prev, profileId, {
                goalContributions: profile.goalContributions.filter(c => c.id !== contributionId),
                goals: updatedGoals
            });
        });
    };

    const addGoalMilestone = (milestone: Omit<GoalMilestone, "id">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newMilestone: GoalMilestone = { ...milestone, id: Date.now().toString() };
        store.setState(prev => updateProfileData(prev, profileId, { goalMilestones: [...(prev.profileData[profileId]?.goalMilestones || []), newMilestone] }));
    };

    const updateGoalMilestone = (milestoneId: string, updatedMilestone: Partial<GoalMilestone>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goalMilestones: (prev.profileData[profileId]?.goalMilestones || []).map(m => m.id === milestoneId ? { ...m, ...updatedMilestone } : m)
        }));
    };
    
    const deleteGoalMilestone = (milestoneId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goalMilestones: (prev.profileData[profileId]?.goalMilestones || []).filter(m => m.id !== milestoneId)
        }));
    };

    const addGoalFile = (file: Omit<GoalFile, "id" | "uploadDate">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newFile: GoalFile = { ...file, id: Date.now().toString(), uploadDate: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { goalFiles: [...(prev.profileData[profileId]?.goalFiles || []), newFile] }));
    };

    const updateGoalFile = (fileId: string, updatedFile: Partial<GoalFile>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goalFiles: (prev.profileData[profileId]?.goalFiles || []).map(f => f.id === fileId ? { ...f, ...updatedFile } : f)
        }));
    };

    const deleteGoalFile = (fileId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            goalFiles: (prev.profileData[profileId]?.goalFiles || []).filter(f => f.id !== fileId)
        }));
    };
    
    const setUser = (user: Omit<User, "id" | "createdDate" | "lastLogin">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newUser: User = { ...user, id: profileId, createdDate: new Date().toISOString(), lastLogin: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { user: newUser }));
    };
    
    const updateUser = (updatedUser: Partial<User>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const profileUpdates: Partial<UserProfile> = {};
            if (updatedUser.name !== undefined) profileUpdates.name = updatedUser.name;
            if (updatedUser.username !== undefined) profileUpdates.username = updatedUser.username;
            return {
                ...prev,
                profileData: {
                    ...prev.profileData,
                    [profileId]: { ...profile, user: { ...profile.user, ...updatedUser, lastLogin: new Date().toISOString() } } as ProfileData
                },
                authState: {
                    ...prev.authState,
                    profiles: prev.authState.profiles.map(p => p.id === profileId ? { ...p, ...profileUpdates } : p)
                }
            };
        });
    };
    
    const clearUser = () => {};

    const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId'>) => {
        const auditEntry: AuditLogEntry = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            userId: store.getState().authState.currentProfileId || undefined,
            ...entry
        };
        store.setState(prev => ({ ...prev, auditLogs: [...prev.auditLogs, auditEntry] }));
    };

    const getAuditLogs = (limit?: number): AuditLogEntry[] => {
        const logs = state.auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        return limit ? logs.slice(0, limit) : logs;
    };

    const clearAuditLogs = () => store.setState(prev => ({ ...prev, auditLogs: [] }));
    
    const createProfile = (name: string, username: string, password: string, securityQuestions?: SecurityQuestions): { success: boolean; error?: string } => {
        if (store.getState().authState.profiles.find(p => p.username === username)) {
            return { success: false, error: "Username already exists" };
        }
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return { success: false, error: "Password must be at least 8 characters with uppercase, lowercase, number, and special character" };
        }
        const newProfile: UserProfile = {
            id: Date.now().toString(),
            name,
            username,
            password,
            createdDate: new Date().toISOString(),
            lastLogin: new Date().toISOString()
        };
        const newUser: User = { ...newProfile, securityQuestions };
        store.setState(prev => ({
            ...prev,
            authState: {
                ...prev.authState,
                profiles: [...prev.authState.profiles, newProfile],
                isAuthenticated: true,
                currentProfileId: newProfile.id,
                sessionConfig: { ...prev.authState.sessionConfig, lastSessionTimestamp: new Date().toISOString() }
            },
            profileData: { ...prev.profileData, [newProfile.id]: createEmptyProfileData(newUser) }
        }));
        return { success: true };
    };

    const authenticateUser = (username: string, password: string): { success: boolean; error?: string } => {
        const currentState = store.getState();
        if (currentState.authState.isLockedOut && currentState.authState.lockoutUntil) {
            const lockoutTime = new Date(currentState.authState.lockoutUntil);
            if (new Date() < lockoutTime) {
                const remainingTime = Math.ceil((lockoutTime.getTime() - new Date().getTime()) / (1000 * 60 * 60));
                return { success: false, error: `Account locked. Try again in ${remainingTime} hours.` };
            } else {
                store.setState(prev => ({
                    ...prev,
                    authState: { ...prev.authState, isLockedOut: false, lockoutUntil: null, failedAttempts: [] }
                }));
            }
        }

        const trimmedUsername = username.trim();
        const profile = currentState.authState.profiles.find(p => p.username === trimmedUsername && p.password === password);

        if (profile) {
            const newAuthState = {
                ...currentState.authState,
                isAuthenticated: true,
                currentProfileId: profile.id,
                failedAttempts: [],
                profiles: currentState.authState.profiles.map(p =>
                    p.id === profile.id ? { ...p, lastLogin: new Date().toISOString() } : p
                ),
                sessionConfig: {
                    ...currentState.authState.sessionConfig,
                    lastSessionTimestamp: new Date().toISOString()
                }
            };
            store.setState(prev => ({ ...prev, authState: newAuthState }));
            return { success: true };
        } else {
            const newAttempt: AuthAttempt = {
                timestamp: new Date().toISOString(),
                success: false,
                profileId: currentState.authState.profiles.find(p => p.username === trimmedUsername)?.id
              };
        
              const updatedAttempts = [...currentState.authState.failedAttempts, newAttempt];
              const recentFailedAttempts = updatedAttempts.filter(attempt => 
                !attempt.success && 
                new Date().getTime() - new Date(attempt.timestamp).getTime() < 24 * 60 * 60 * 1000
              );
        
              const shouldLockout = recentFailedAttempts.length >= 3;
        
              store.setState(prev => ({
                ...prev,
                authState: {
                  ...prev.authState,
                  failedAttempts: updatedAttempts,
                  isLockedOut: shouldLockout,
                  lockoutUntil: shouldLockout ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null
                }
              }));
        
              if (shouldLockout) {
                return { success: false, error: "Too many failed attempts. Account locked for 24 hours." };
              } else {
                const remainingAttempts = 3 - recentFailedAttempts.length;
                const usernameExists = currentState.authState.profiles.some(p => p.username === trimmedUsername);
                if (usernameExists) {
                  return { success: false, error: `Incorrect password. ${remainingAttempts} attempts remaining.` };
                } else {
                  return { success: false, error: `Username not found. ${remainingAttempts} attempts remaining.` };
                }
              }
        }
    };

    const logoutUser = () => {
        store.setState(prev => ({
            ...prev,
            authState: { ...prev.authState, isAuthenticated: false, currentProfileId: null }
        }));
    };
    
    const updatePassword = (currentPassword: string, newPassword: string): { success: boolean; error?: string } => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return { success: false, error: "No user logged in" };
        const profile = store.getState().profileData[profileId];
        if (!profile) return { success: false, error: "Profile not found" };
        const currentProfile = store.getState().authState.profiles.find(p => p.id === profileId);
        if (!currentProfile || currentProfile.password !== currentPassword) return { success: false, error: "Current password is incorrect" };
        store.setState(prev => ({
            ...prev,
            authState: {
                ...prev.authState,
                profiles: prev.authState.profiles.map(p => p.id === profileId ? { ...p, password: newPassword } : p)
            },
            profileData: {
                ...prev.profileData,
                [profileId]: { ...profile, user: { ...profile.user, password: newPassword } } as ProfileData
            }
        }));
        return { success: true };
    };

    const deleteProfile = (profileId: string): { success: boolean; error?: string } => {
        if (!store.getState().authState.profiles.find(p => p.id === profileId)) {
            return { success: false, error: "Profile not found" };
        }
        const isCurrentProfile = store.getState().authState.currentProfileId === profileId;
        store.setState(prev => {
            const { [profileId]: _, ...restProfileData } = prev.profileData;
            return {
                ...prev,
                authState: {
                    ...prev.authState,
                    profiles: prev.authState.profiles.filter(p => p.id !== profileId),
                    isAuthenticated: isCurrentProfile ? false : prev.authState.isAuthenticated,
                    currentProfileId: isCurrentProfile ? null : prev.authState.currentProfileId,
                    failedAttempts: prev.authState.failedAttempts.filter(a => a.profileId !== profileId),
                },
                profileData: restProfileData
            };
        });
        return { success: true };
    };

    const updateSessionConfig = (config: Partial<SessionConfig>) => {
        store.setState(prev => ({
            ...prev,
            authState: { ...prev.authState, sessionConfig: { ...prev.authState.sessionConfig, ...config } }
        }));
    };
    
    const establishSession = () => {
        store.setState(prev => ({
            ...prev,
            authState: { ...prev.authState, sessionConfig: { ...prev.authState.sessionConfig, lastSessionTimestamp: new Date().toISOString() } }
        }));
    };

    const addDue = (due: Omit<Due, "id" | "createdDate" | "attachments">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newDue: Due = { ...due, id: Date.now().toString(), createdDate: new Date().toISOString(), attachments: [] };
        store.setState(prev => updateProfileData(prev, profileId, { dues: [...(prev.profileData[profileId]?.dues || []), newDue] }));
    };

    const updateDue = (dueId: string, updatedDue: Partial<Due>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dues: (prev.profileData[profileId]?.dues || []).map(d => d.id === dueId ? { ...d, ...updatedDue } : d)
        }));
    };

    const deleteDue = (dueId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dues: (prev.profileData[profileId]?.dues || []).filter(d => d.id !== dueId),
            dueFiles: (prev.profileData[profileId]?.dueFiles || []).filter(f => f.dueId !== dueId),
        }));
    };
    
    const addDueFile = (file: Omit<DueFile, "id" | "uploadDate">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newFile: DueFile = { ...file, id: Date.now().toString(), uploadDate: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { dueFiles: [...(prev.profileData[profileId]?.dueFiles || []), newFile] }));
    };

    const updateDueFile = (fileId: string, updatedFile: Partial<DueFile>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dueFiles: (prev.profileData[profileId]?.dueFiles || []).map(f => f.id === fileId ? { ...f, ...updatedFile } : f)
        }));
    };

    const deleteDueFile = (fileId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            dueFiles: (prev.profileData[profileId]?.dueFiles || []).filter(f => f.id !== fileId)
        }));
    };
    
    const getNextReceiptNumber = (): number => {
        const profile = currentProfile;
        if (!profile || profile.receipts.length === 0) return 1;
        return Math.max(...profile.receipts.map(r => r.number)) + 1;
    };

    const addReceipt = (receipt: Omit<Receipt, "id" | "number" | "createdDate">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newReceipt: Receipt = { ...receipt, id: Date.now().toString(), number: getNextReceiptNumber(), createdDate: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { receipts: [...(prev.profileData[profileId]?.receipts || []), newReceipt] }));
    };

    const updateReceipt = (receiptId: string, updatedReceipt: Partial<Receipt>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            receipts: (prev.profileData[profileId]?.receipts || []).map(r => r.id === receiptId ? { ...r, ...updatedReceipt } : r)
        }));
    };

    const deleteReceipt = (receiptId: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => {
            const profile = prev.profileData[profileId];
            if (!profile) return prev;
            const deletedReceipt = profile.receipts.find(r => r.id === receiptId);
            if (!deletedReceipt) return prev;
            const renumberedReceipts = profile.receipts
                .filter(r => r.id !== receiptId)
                .map(r => r.number > deletedReceipt.number ? { ...r, number: r.number - 1 } : r);
            return updateProfileData(prev, profileId, { receipts: renumberedReceipts });
        });
    };

    const addInventoryItem = (item: Omit<InventoryItem, "id" | "createdDate">) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        const newItem: InventoryItem = { ...item, id: Date.now().toString(), createdDate: new Date().toISOString() };
        store.setState(prev => updateProfileData(prev, profileId, { inventoryItems: [...(prev.profileData[profileId]?.inventoryItems || []), newItem] }));
    };

    const updateInventoryItem = (id: string, updatedItem: Partial<InventoryItem>) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            inventoryItems: (prev.profileData[profileId]?.inventoryItems || []).map(item => item.id === id ? { ...item, ...updatedItem } : item)
        }));
    };

    const deleteInventoryItem = (id: string) => {
        const profileId = store.getState().authState.currentProfileId;
        if (!profileId) return;
        store.setState(prev => updateProfileData(prev, profileId, {
            inventoryItems: (prev.profileData[profileId]?.inventoryItems || []).filter(item => item.id !== id)
        }));
    };

    const checkLockoutStatus = (): {
        isLockedOut: boolean;
        remainingTime?: string;
        remainingAttempts: number;
        lockedUntil?: string;
      } => {
        const { failedAttempts, isLockedOut, lockoutUntil } = store.getState().authState;
        const recentFailedAttempts = failedAttempts.filter(attempt => 
          !attempt.success && 
          new Date().getTime() - new Date(attempt.timestamp).getTime() < 24 * 60 * 60 * 1000
        );
        const remainingAttempts = Math.max(0, 3 - recentFailedAttempts.length);
    
        if (!isLockedOut || !lockoutUntil) {
          return { isLockedOut: false, remainingAttempts };
        }
    
        const lockoutTime = new Date(lockoutUntil);
        const now = new Date();
        
        if (now >= lockoutTime) {
          store.setState(prev => ({
            ...prev,
            authState: {
              ...prev.authState,
              isLockedOut: false,
              lockoutUntil: null,
              failedAttempts: []
            }
          }));
          return { isLockedOut: false, remainingAttempts: 3 };
        }
    
        const timeDiff = lockoutTime.getTime() - now.getTime();
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        
        let timeRemaining = "";
        if (hours > 0) {
          timeRemaining = `${hours}h ${minutes}m`;
        } else {
          timeRemaining = `${minutes}m`;
        }
    
        return { 
          isLockedOut: true, 
          remainingTime: timeRemaining,
          remainingAttempts: 0,
          lockedUntil: lockoutUntil || undefined
        };
      };
    
      const checkSessionExpiration = (): boolean => {
        const { sessionConfig, isAuthenticated } = store.getState().authState;
        
        if (!isAuthenticated) {
          return false;
        }
    
        if (sessionConfig.requireReauthOnClose && sessionConfig.sessionDuration === 0) {
          return true;
        }
    
        if (!sessionConfig.requireReauthOnClose) {
          return false;
        }
    
        if (sessionConfig.lastSessionTimestamp && sessionConfig.sessionDuration > 0) {
          const lastSession = new Date(sessionConfig.lastSessionTimestamp);
          const now = new Date();
          const daysDiff = Math.floor((now.getTime() - lastSession.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff >= sessionConfig.sessionDuration) {
            return true;
          }
        }
    
        return false;
      };

    const exportDataAsJSON = () => { if (currentProfile) exportJSON(currentProfile); };
    const exportDataAsCSV = () => { if (currentProfile) exportCSV(currentProfile); };
    const exportDataAsTextSummary = () => { if (currentProfile) exportTextSummary(currentProfile); };
    const exportDataAsEncryptedJSON = async (password: string) => { if (currentProfile) await exportEncrypted(currentProfile, password); };
    const importDataFromJSON = async (file: File) => {
        try {
            const data = await importPlainJSON(file);
            if (!validateExportData(data)) return { success: false, error: 'Invalid data' };
            const profileId = store.getState().authState.currentProfileId;
            if (!profileId) return { success: false, error: 'No active profile' };
            store.setState(prev => updateProfileData(prev, profileId, data));
            return { success: true };
        } catch (e) {
            return { success: false, error: (e as Error).message };
        }
    };
    const importDataFromEncryptedJSON = async (file: File, password: string) => {
        try {
            const data = await importEncrypted(file, password);
            if (!validateExportData(data)) return { success: false, error: 'Invalid data' };
            const profileId = store.getState().authState.currentProfileId;
            if (!profileId) return { success: false, error: 'No active profile' };
            store.setState(prev => updateProfileData(prev, profileId, data));
            return { success: true };
        } catch (e) {
            return { success: false, error: (e as Error).message };
        }
    };

    return {
        user: currentProfile?.user || null,
        authState: state.authState,
        isLoaded: state.isLoaded,
        accounts: currentProfile?.accounts || [],
        transactions: currentProfile?.transactions || [],
        stockAssets: currentProfile?.stockAssets || [],
        customStockPrices: currentProfile?.customStockPrices || [],
        realEstateAssets: currentProfile?.realEstateAssets || [],
        cryptoAssets: currentProfile?.cryptoAssets || [],
        dynamicAssets: currentProfile?.dynamicAssets || [],
        assetBoxOrder: currentProfile?.assetBoxOrder || ['total', 'stocks', 'realEstate', 'crypto'],
        loginSessions: currentProfile?.loginSessions || [],
        goals: currentProfile?.goals || [],
        goalContributions: currentProfile?.goalContributions || [],
        goalMilestones: currentProfile?.goalMilestones || [],
        goalFiles: currentProfile?.goalFiles || [],
        dues: currentProfile?.dues || [],
        dueFiles: currentProfile?.dueFiles || [],
        receipts: currentProfile?.receipts || [],
        inventoryItems: currentProfile?.inventoryItems || [],
        totalBalance,
        addAccount,
        updateAccount,
        deleteAccount,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addStockAsset,
        updateStockAsset,
        deleteStockAsset,
        addCustomStockPrice,
        updateCustomStockPrice,
        deleteCustomStockPrice,
        addRealEstateAsset,
        updateRealEstateAsset,
        deleteRealEstateAsset,
        addCryptoAsset,
        updateCryptoAsset,
        deleteCryptoAsset,
        addDynamicAsset,
        updateDynamicAsset,
        deleteDynamicAsset,
        setAssetBoxOrder,
        addLoginSession,
        revokeLoginSession,
        addGoal,
        updateGoal,
        updateGoalPriorities,
        deleteGoal,
        addGoalContribution,
        updateGoalContribution,
        deleteGoalContribution,
        addGoalMilestone,
        updateGoalMilestone,
        deleteGoalMilestone,
        addGoalFile,
        updateGoalFile,
        deleteGoalFile,
        setUser,
        updateUser,
        clearUser,
        createProfile,
        authenticateUser,
        logoutUser,
        updatePassword,
        deleteProfile,
        checkLockoutStatus,
        updateSessionConfig,
        checkSessionExpiration,
        establishSession,
        addDue,
        updateDue,
        deleteDue,
        addDueFile,
        updateDueFile,
        deleteDueFile,
        addReceipt,
        updateReceipt,
        deleteReceipt,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        calculateAPYInterest,
        exportDataAsJSON,
        exportDataAsCSV,
        exportDataAsTextSummary,
        exportDataAsEncryptedJSON,
        importDataFromJSON,
        importDataFromEncryptedJSON,
        getCurrentUser: () => currentProfile?.user || null,
        clearAllData: async () => {
            const { clearIndexedDB } = await import('../utils/indexedDBUtils');
            await clearIndexedDB();
            localStorage.removeItem('finance-app-data');
            store.setState(() => getDefaultState());
        },
        reloadData: async () => {
            const password = isEncryptionEnabled && encryptionPassword ? encryptionPassword : undefined;
            const loadedState = await loadFromStorage(password);
            store.setState(() => loadedState);
        },
        setEncryptionPassword: (password: string | null) => {
            setEncryptionPassword(password);
            if (password) setIsEncryptionEnabled(true);
        },
        clearEncryptionPassword: () => {
            setEncryptionPassword(null);
            StorageSecurityUtils.clearEncryptionKeys();
        },
        enableEncryption: async (password: string) => {
            if (!password || password.length < 8) throw new Error('Password must be at least 8 characters');
            await encryptStoredData(password);
            setEncryptionPassword(password);
            setIsEncryptionEnabled(true);
            return true;
        },
        disableEncryption: async (password: string) => {
            await decryptStoredData(password);
            setEncryptionPassword(null);
            setIsEncryptionEnabled(false);
            StorageSecurityUtils.clearEncryptionKeys();
            return true;
        },
        changeEncryptionPassword: async (oldPassword: string, newPassword: string) => {
            if (!newPassword || newPassword.length < 8) throw new Error('New password must be at least 8 characters');
            await changeEncryptionPassword(oldPassword, newPassword);
            setEncryptionPassword(newPassword);
            return true;
        },
        isEncryptionEnabled: () => isEncryptionEnabled,
        hasEncryptionPassword: () => !!encryptionPassword,
        loadDataWithPassword: async (password: string) => {
            const loadedState = await loadFromStorage(password);
            store.setState(() => loadedState);
            setEncryptionPassword(password);
            setIsEncryptionEnabled(true);
            return loadedState;
        },
        addAuditLog,
        getAuditLogs,
        clearAuditLogs,
        resetPassword: (username: string, answer1: string, answer2: string, newPassword: string): { success: boolean; error?: string } => {
            const profile = store.getState().authState.profiles.find(p => p.username === username);
            if (!profile) return { success: false, error: "User not found" };
            const profileData = store.getState().profileData[profile.id];
            if (!profileData || !profileData.user.securityQuestions) return { success: false, error: "Security questions not set up" };
            const { securityQuestions } = profileData.user;
            if (
                securityQuestions.answer1.toLowerCase().trim() !== answer1.toLowerCase().trim() ||
                securityQuestions.answer2.toLowerCase().trim() !== answer2.toLowerCase().trim()
            ) {
                addAuditLog({ action: 'password_reset_failed', details: 'Incorrect security answers' , ipAddress: 'local', userAgent: navigator.userAgent});
                return { success: false, error: "Security answers are incorrect" };
            }
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            if (!passwordRegex.test(newPassword)) {
                return { success: false, error: "Password does not meet strength requirements" };
            }
            store.setState(prev => ({
                ...prev,
                authState: {
                    ...prev.authState,
                    profiles: prev.authState.profiles.map(p => p.id === profile.id ? { ...p, password: newPassword } : p)
                },
                profileData: {
                    ...prev.profileData,
                    [profile.id]: { ...profileData, user: { ...profileData.user, password: newPassword } }
                }
            }));
            addAuditLog({ action: 'password_reset_success', details: 'Password reset successful' , ipAddress: 'local', userAgent: navigator.userAgent});
            return { success: true };
        },
        profiles: state.authState.profiles,
        recoverFromEncryptionError: async () => {
            await recoverFromEncryptionError();
            store.setState(() => getDefaultState());
            setEncryptionPassword(null);
            setIsEncryptionEnabled(false);
        },
        addStocksFromImport: (accountId: string, stocks: ImportedStock[]) => {
            const state = store.getState();
            const currentProfileId = state.authState.currentProfileId;
            
            if (!currentProfileId) {
                throw new Error('No active profile');
            }

            // Verify the account exists and is an investment account
            const account = state.profileData[currentProfileId]?.accounts.find(
                acc => acc.id === accountId && acc.type === 'investment'
            );

            if (!account) {
                throw new Error('Invalid investment account');
            }

            const newStockAssets: StockAsset[] = [];
            const timestamp = new Date().toISOString();

            stocks.forEach((stock) => {
                // Check if this stock already exists in custom stock prices
                const existingPrice = state.profileData[currentProfileId]?.customStockPrices?.find(
                price => price.symbol === stock.symbol
                );

                // Calculate current price from value and quantity
                const currentPrice = stock.quantity > 0 ? stock.value / stock.quantity : stock.avgPrice;

                // Add or update custom stock price
                if (!existingPrice) {
                    const customPrice: CustomStockPrice = {
                        id: `custom-${Date.now()}-${stock.symbol}`,
                        symbol: stock.symbol,
                        exchange: 'Unknown',
                        stockType: 'Individual',
                        typeOfStock: 'Growth',
                        dividendPercentage: 0,
                        currentPrice: currentPrice,
                        lastUpdated: timestamp,
                    };

                    store.setState((prev) => updateProfileData(prev, currentProfileId, {
                    customStockPrices: [
                        ...(prev.profileData[currentProfileId]?.customStockPrices || []),
                        customPrice,
        ],
    }));
                } else {
                    // Update existing price
                    store.setState((prev) => updateProfileData(prev, currentProfileId, {
                        customStockPrices: (prev.profileData[currentProfileId]?.customStockPrices || []).map(price => 
                            price.id === existingPrice.id 
                                ? { ...price, currentPrice, lastUpdated: timestamp }
                                : price
                        )
                    }));
                }

                // Create stock asset
                const stockAsset: StockAsset = {
                    id: `stock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    accountId: accountId,
                    symbol: stock.symbol,
                    name: stock.name,
                    shares: stock.quantity,
                    purchasePrice: stock.avgPrice,
                    purchaseDate: timestamp,
                    currentPrice: currentPrice,
                    createdAt: timestamp,
                };

                newStockAssets.push(stockAsset);
            });

            // Add all stock assets at once
            store.setState((prev) => updateProfileData(prev, currentProfileId, {
                stockAssets: [
                    ...(prev.profileData[currentProfileId].stockAssets || []),
                    ...newStockAssets,
                ],
            }));

            console.log(`✅ Imported ${newStockAssets.length} stocks to account ${accountId}`);
            
            return {
                success: true,
                importedCount: newStockAssets.length,
                stocks: newStockAssets,
            };
        },

        exportStocksToCSV: (accountId?: string): string => {
            const state = store.getState();
            const currentProfileId = state.authState.currentProfileId;
            
            if (!currentProfileId) {
                throw new Error('No active profile');
            }

            let stocks = state.profileData[currentProfileId].stockAssets || [];

            // Filter by account if specified
            if (accountId) {
                stocks = stocks.filter(stock => stock.accountId === accountId);
            }

            // Create CSV header
            const header = 'Symbol,Name,Quantity,Avg. Price,Cost Basis,Unrealized Gain %,Unrealized Gain $,Value\n';

            // Create CSV rows
            const rows = stocks.map(stock => {
                const costBasis = stock.shares * stock.purchasePrice;
                const currentValue = stock.shares * (stock.currentPrice || stock.purchasePrice);
                const unrealizedGainDollar = currentValue - costBasis;
                const unrealizedGainPercent = costBasis > 0 ? (unrealizedGainDollar / costBasis) * 100 : 0;

                return [
                    stock.symbol,
                    `"${stock.name || stock.symbol}"`,
                    stock.shares.toFixed(4),
                    stock.purchasePrice.toFixed(2),
                    costBasis.toFixed(2),
                    unrealizedGainPercent.toFixed(2) + '%',
                    unrealizedGainDollar.toFixed(2),
                    currentValue.toFixed(2),
                ].join(',');
            }).join('\n');

            return header + rows;
        },

        downloadStocksCSV: (accountId?: string, filename?: string) => {
            const csv = store.getState().exportStocksToCSV ? 
                (store.getState() as any).exportStocksToCSV(accountId) : '';
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', filename || `stock-portfolio-${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        },
    };
};
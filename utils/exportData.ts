import { Account, Transaction, StockAsset, CustomStockPrice, RealEstateAsset, CryptoAsset, DynamicAsset, Goal, Due, Receipt, InventoryItem, User } from "../types";
import { encryptJSON, decryptJSON, EncryptedData } from "./cryptoUtils";

// Type for export data
export type ExportData = {
  user: User;
  accounts: Account[];
  transactions: Transaction[];
  stockAssets: StockAsset[];
  customStockPrices: CustomStockPrice[];
  realEstateAssets: RealEstateAsset[];
  cryptoAssets: CryptoAsset[];
  dynamicAssets: DynamicAsset[];
  goals: Goal[];
  dues: Due[];
  receipts: Receipt[];
  inventoryItems: InventoryItem[];
};

// Export data as JSON
export const exportAsJSON = (data: ExportData) => {
  const exportData = {
    exportInfo: {
      exportDate: new Date().toISOString(),
      appName: "Personal Finance Manager",
      version: "1.0.0"
    },
    data,
    summary: {
      totalAccounts: data.accounts.length,
      totalTransactions: data.transactions.length,
      totalStockAssets: data.stockAssets.length,
      totalRealEstateAssets: data.realEstateAssets.length,
      totalCryptoAssets: data.cryptoAssets.length,
      totalDynamicAssets: data.dynamicAssets.length,
      totalCustomStockPrices: data.customStockPrices.length,
      totalGoals: data.goals.length,
      totalDues: data.dues.length,
      totalReceipts: data.receipts.length,
      totalInventoryItems: data.inventoryItems.length
    }
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `finance-data-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Convert data to CSV format
const convertToCSV = (data: any[], headers: string[]) => {
  const csvHeaders = headers.join(',');
  const csvRows = data.map(item => {
    return headers.map(header => {
      const value = item[header];
      // Handle nested objects and arrays
      if (typeof value === 'object' && value !== null) {
        return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
      }
      // Escape commas and quotes in strings
      if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value || '';
    }).join(',');
  });
  
  return [csvHeaders, ...csvRows].join('\n');
};

// Export data as CSV (multiple files in a zip would be ideal, but for simplicity, we'll create separate downloads)
export const exportAsCSV = (data: ExportData) => {
  const timestamp = new Date().toISOString().split('T')[0];
  
  // Export Accounts
  if (data.accounts.length > 0) {
    const accountHeaders = ['id', 'name', 'type', 'balance', 'bank', 'routingNumber', 'accountNumber', 'websiteUrl'];
    const accountsCSV = convertToCSV(data.accounts, accountHeaders);
    downloadCSV(accountsCSV, `accounts-${timestamp}.csv`);
  }
  
  // Export Transactions
  if (data.transactions.length > 0) {
    const transactionHeaders = ['id', 'accountId', 'type', 'description', 'amount', 'category', 'location', 'date', 'status', 'isRecurring', 'recurringFrequency', 'dueDate'];
    const transactionsCSV = convertToCSV(data.transactions, transactionHeaders);
    downloadCSV(transactionsCSV, `transactions-${timestamp}.csv`);
  }
  
  // Export Stock Assets
  if (data.stockAssets.length > 0) {
    const stockHeaders = ['id', 'accountId', 'symbol', 'shares', 'purchasePrice', 'purchaseDate', 'currentPrice'];
    const stocksCSV = convertToCSV(data.stockAssets, stockHeaders);
    downloadCSV(stocksCSV, `stock-assets-${timestamp}.csv`);
  }
  
  // Export Real Estate Assets
  if (data.realEstateAssets.length > 0) {
    const realEstateHeaders = ['id', 'name', 'type', 'currentValue', 'purchasePrice', 'purchaseDate', 'address', 'notes'];
    const realEstateCSV = convertToCSV(data.realEstateAssets, realEstateHeaders);
    downloadCSV(realEstateCSV, `real-estate-${timestamp}.csv`);
  }
  
  // Export Crypto Assets
  if (data.cryptoAssets.length > 0) {
    const cryptoHeaders = ['id', 'symbol', 'name', 'amount', 'purchasePrice', 'purchaseDate'];
    const cryptoCSV = convertToCSV(data.cryptoAssets, cryptoHeaders);
    downloadCSV(cryptoCSV, `crypto-assets-${timestamp}.csv`);
  }
  
  // Export Dynamic Assets
  if (data.dynamicAssets.length > 0) {
    const dynamicHeaders = ['id', 'type', 'name', 'value', 'purchasePrice', 'purchaseDate', 'description', 'notes'];
    const dynamicCSV = convertToCSV(data.dynamicAssets, dynamicHeaders);
    downloadCSV(dynamicCSV, `dynamic-assets-${timestamp}.csv`);
  }
  
  // Export Custom Stock Prices
  if (data.customStockPrices.length > 0) {
    const priceHeaders = ['id', 'symbol', 'currentPrice', 'lastUpdated'];
    const pricesCSV = convertToCSV(data.customStockPrices, priceHeaders);
    downloadCSV(pricesCSV, `custom-stock-prices-${timestamp}.csv`);
  }
};

const downloadCSV = (csvContent: string, filename: string) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export as readable text summary
export const exportAsTextSummary = (data: ExportData) => {
  const timestamp = new Date().toLocaleString();
  const totalBalance = data.accounts.reduce((sum, account) => {
    if (account.type === "credit_card") {
      return sum - account.balance;
    }
    return sum + account.balance;
  }, 0);

  let textContent = `PERSONAL FINANCE DATA EXPORT\n`;
  textContent += `Generated: ${timestamp}\n`;
  textContent += `${'='.repeat(50)}\n\n`;

  // Summary
  textContent += `SUMMARY\n`;
  textContent += `${'='.repeat(20)}\n`;
  textContent += `Total Net Worth: $${totalBalance.toFixed(2)}\n`;
  textContent += `Total Accounts: ${data.accounts.length}\n`;
  textContent += `Total Transactions: ${data.transactions.length}\n`;
  textContent += `Stock Assets: ${data.stockAssets.length}\n`;
  textContent += `Real Estate Assets: ${data.realEstateAssets.length}\n`;
  textContent += `Crypto Assets: ${data.cryptoAssets.length}\n`;
  textContent += `Other Assets: ${data.dynamicAssets.length}\n\n`;

  // Accounts
  if (data.accounts.length > 0) {
    textContent += `ACCOUNTS\n`;
    textContent += `${'='.repeat(20)}\n`;
    data.accounts.forEach(account => {
      textContent += `• ${account.name} (${account.type})\n`;
      textContent += `  Bank: ${account.bank}\n`;
      textContent += `  Balance: $${account.balance.toFixed(2)}\n`;
      if (account.accountNumber) {
        textContent += `  Account #: ${account.accountNumber}\n`;
      }
      textContent += `\n`;
    });
  }

  // Recent Transactions (last 10)
  if (data.transactions.length > 0) {
    const recentTransactions = [...data.transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
    
    textContent += `RECENT TRANSACTIONS (Last 10)\n`;
    textContent += `${'='.repeat(35)}\n`;
    recentTransactions.forEach(transaction => {
      const account = data.accounts.find(a => a.id === transaction.accountId);
      textContent += `• ${transaction.date} - ${transaction.description}\n`;
      textContent += `  Amount: $${transaction.amount.toFixed(2)}\n`;
      textContent += `  Category: ${transaction.category}\n`;
      textContent += `  Account: ${account?.name || 'Unknown'}\n`;
      if (transaction.location) {
        textContent += `  Location: ${transaction.location}\n`;
      }
      textContent += `\n`;
    });
  }

  // Assets Summary
  const totalStockValue = data.stockAssets.reduce((sum, asset) => {
    const customPrice = data.customStockPrices.find(p => p.symbol === asset.symbol);
    const currentPrice = customPrice?.currentPrice || asset.currentPrice || asset.purchasePrice;
    return sum + (asset.shares * currentPrice);
  }, 0);

  const totalRealEstateValue = data.realEstateAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
  const totalCryptoValue = data.cryptoAssets.reduce((sum, asset) => sum + (asset.amount * asset.purchasePrice), 0);
  const totalDynamicValue = data.dynamicAssets.reduce((sum, asset) => sum + asset.value, 0);

  if (totalStockValue + totalRealEstateValue + totalCryptoValue + totalDynamicValue > 0) {
    textContent += `ASSET PORTFOLIO\n`;
    textContent += `${'='.repeat(25)}\n`;
    if (totalStockValue > 0) {
      textContent += `Stock Investments: $${totalStockValue.toFixed(2)}\n`;
    }
    if (totalRealEstateValue > 0) {
      textContent += `Real Estate: $${totalRealEstateValue.toFixed(2)}\n`;
    }
    if (totalCryptoValue > 0) {
      textContent += `Cryptocurrency: $${totalCryptoValue.toFixed(2)}\n`;
    }
    if (totalDynamicValue > 0) {
      textContent += `Other Assets: $${totalDynamicValue.toFixed(2)}\n`;
    }
    textContent += `Total Asset Value: $${(totalStockValue + totalRealEstateValue + totalCryptoValue + totalDynamicValue).toFixed(2)}\n\n`;
  }

  textContent += `${'='.repeat(50)}\n`;
  textContent += `End of Report\n`;

  const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `finance-summary-${new Date().toISOString().split('T')[0]}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Enhanced export structure for encrypted exports
export interface EncryptedExportData {
  exportInfo: {
    exportDate: string;
    appName: string;
    version: string;
    encrypted: true;
    encryptionMethod: string;
  };
  encryptedData: EncryptedData;
  checksum: string; // Data integrity check
}

/**
 * Export data as encrypted JSON with AES-256 encryption
 */
export const exportAsEncryptedJSON = async (data: ExportData, password: string): Promise<void> => {
  try {
    console.log('🔐 Starting encrypted export...');
    
    // Create export data structure
    const exportData = {
      exportInfo: {
        exportDate: new Date().toISOString(),
        appName: "Personal Finance Manager",
        version: "2.0.0",
        dataFormat: "encrypted"
      },
      data,
      summary: {
        totalAccounts: data.accounts.length,
        totalTransactions: data.transactions.length,
        totalStockAssets: data.stockAssets.length,
        totalRealEstateAssets: data.realEstateAssets.length,
        totalCryptoAssets: data.cryptoAssets.length,
        totalDynamicAssets: data.dynamicAssets.length,
        totalCustomStockPrices: data.customStockPrices.length,
        totalGoals: data.goals.length,
        totalDues: data.dues.length,
        totalReceipts: data.receipts.length,
        totalInventoryItems: data.inventoryItems.length
      }
    };

    // Encrypt the data using AES-256
    const encryptedData = await encryptJSON(exportData, password);
    
    // Create checksum for integrity verification
    const dataString = JSON.stringify(exportData);
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(dataString));
    const checksum = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    // Create final encrypted export structure
    const encryptedExport: EncryptedExportData = {
      exportInfo: {
        exportDate: new Date().toISOString(),
        appName: "Personal Finance Manager",
        version: "2.0.0",
        encrypted: true,
        encryptionMethod: `AES-256-GCM with ${encryptedData.method || 'PBKDF2'} key derivation`
      },
      encryptedData,
      checksum
    };

    // Download the encrypted file
    const jsonString = JSON.stringify(encryptedExport, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `finance-data-encrypted-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    console.log('✅ Encrypted export completed successfully');
  } catch (error) {
    console.error('❌ Encrypted export failed:', error);
    throw new Error('Failed to create encrypted export');
  }
};

/**
 * Import and decrypt encrypted JSON data
 */
export const importEncryptedJSON = async (file: File, password: string): Promise<ExportData> => {
  try {
    console.log('🔓 Starting encrypted import...');
    
    // Read the file
    const fileContent = await file.text();
    const encryptedExport: EncryptedExportData = JSON.parse(fileContent);
    
    // Validate the encrypted export structure
    if (!encryptedExport.exportInfo || !encryptedExport.exportInfo.encrypted) {
      throw new Error('File is not an encrypted export');
    }
    
    if (!encryptedExport.encryptedData) {
      throw new Error('Invalid encrypted file format');
    }
    
    console.log(`📦 Importing encrypted data (${encryptedExport.exportInfo.encryptionMethod})`);
    
    // Decrypt the data
    const decryptedData = await decryptJSON(encryptedExport.encryptedData, password);
    
    // Verify data integrity if checksum is available
    if (encryptedExport.checksum) {
      const dataString = JSON.stringify(decryptedData);
      const encoder = new TextEncoder();
      const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(dataString));
      const checksum = Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      if (checksum !== encryptedExport.checksum) {
        console.warn('⚠️ Data integrity check failed - file may be corrupted');
      } else {
        console.log('✅ Data integrity verified');
      }
    }
    
    // Validate the decrypted data structure
    if (!decryptedData.data) {
      throw new Error('Invalid decrypted data structure');
    }
    
    console.log('✅ Encrypted import completed successfully');
    return decryptedData.data as ExportData;
  } catch (error) {
    console.error('❌ Encrypted import failed:', error);
    if (error instanceof Error && error.message.includes('decrypt')) {
      throw new Error('Failed to decrypt file - incorrect password or corrupted data');
    }
    throw new Error('Failed to import encrypted file');
  }
};

/**
 * Import regular (unencrypted) JSON data
 */
export const importJSON = async (file: File): Promise<ExportData> => {
  try {
    console.log('📂 Starting regular import...');
    
    const fileContent = await file.text();
    const importData = JSON.parse(fileContent);
    
    // Check if this is an encrypted file
    if (importData.exportInfo && importData.exportInfo.encrypted) {
      throw new Error('This is an encrypted file. Please use the encrypted import option.');
    }
    
    // Extract data based on file structure
    let data: ExportData;
    if (importData.data) {
      // Standard export format
      data = importData.data;
    } else {
      // Direct data format
      data = importData;
    }
    
    // Basic validation
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid file format');
    }
    
    console.log('✅ Regular import completed successfully');
    return data;
  } catch (error) {
    console.error('❌ Import failed:', error);
    throw new Error('Failed to import file - invalid format or corrupted data');
  }
};

/**
 * Validate export data structure
 */
export const validateExportData = (data: any): data is ExportData => {
  return (
    data &&
    typeof data === 'object' &&
    Array.isArray(data.accounts) &&
    Array.isArray(data.transactions) &&
    data.user &&
    typeof data.user === 'object'
  );
};
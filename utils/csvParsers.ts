export interface ParsedStock {
  symbol: string;
  name?: string;
  shares: number;
  avgPrice?: number;
  costBasis?: number;
  currentValue?: number;
  unrealizedGain?: number;
  unrealizedGainPercent?: number;
}

export interface CSVParseResult {
  success: boolean;
  stocks: ParsedStock[];
  error?: string;
}

export interface CoinbaseTransaction {
  id: string;
  timestamp: string;
  transactionType: 'Buy' | 'Sell' | 'Send' | 'Receive' | 'Learning Reward' | 'Convert' | string;
  asset: string;
  quantityTransacted: number;
  priceCurrency: string;
  priceAtTransaction: number;
  subtotal: number;
  total: number;
  feesAndSpread: number;
  notes: string;
}

export interface ParsedCoinbaseData {
  transactions: CoinbaseTransaction[];
  cryptoAssets: Map<string, {
    symbol: string;
    totalQuantity: number;
    averagePurchasePrice: number;
    totalInvested: number;
  }>;
  summary: {
    totalInvested: number;
    totalFees: number;
    transactionCount: number;
    assets: string[];
  };
}

// ✅ ADD THIS: Coinbase result interface for consistency
export interface CoinbaseCSVResult {
  success: boolean;
  cryptoAssets: Array<{
    symbol: string;
    name: string;
    amount: number;
    purchasePrice: number;
    purchaseDate: string;
  }>;
  summary?: {
    totalInvested: number;
    totalFees: number;
    transactionCount: number;
    assets: string[];
  };
  error?: string;
}

// M1 Finance Parser (Functionality Implemented)
function parseM1FinanceCSV(csvText: string): CSVParseResult {
  try {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      return { success: false, stocks: [], error: 'CSV file is empty or invalid' };
    }

    // Parse CSV with proper quote handling
    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let insideQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };
      const firstLine = lines[0];
    if (!firstLine) {
      return { success: false, stocks: [], error: 'CSV file is empty or invalid' };
    }
    const headers = parseCSVLine(firstLine);
    const stocks: ParsedStock[] = [];

    // M1 Finance CSV format (from your sample):
    // Symbol,Name,Quantity,Avg. Price,Cost Basis,Unrealized Gain ($),Unrealized Gain (%),Value
    const symbolIdx = headers.findIndex(h => h === 'Symbol');
    const nameIdx = headers.findIndex(h => h === 'Name');
    const quantityIdx = headers.findIndex(h => h === 'Quantity');
    const avgPriceIdx = headers.findIndex(h => h === 'Avg. Price');
    const costBasisIdx = headers.findIndex(h => h === 'Cost Basis');
    const unrealizedGainDollarIdx = headers.findIndex(h => h === 'Unrealized Gain ($)');
    const unrealizedGainPercentIdx = headers.findIndex(h => h === 'Unrealized Gain (%)');
    const valueIdx = headers.findIndex(h => h === 'Value');

    if (symbolIdx === -1 || quantityIdx === -1) {
      return { 
        success: false, 
        stocks: [], 
        error: 'CSV must contain Symbol and Quantity columns. This may not be a valid M1 Finance CSV export.' 
      };
    }

    // Parse number helper - handles currency symbols, commas, and quotes
    const parseNumber = (value: string | undefined): number => {
      if (!value || value.trim() === '') return 0;
      // Remove quotes, dollar signs, commas, and spaces
      const cleaned = value.replace(/["$,\s]/g, '');
      return parseFloat(cleaned) || 0;
    };

    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line || line.trim() === '') continue;

      const values = parseCSVLine(line);
      
      // Skip if no symbol or invalid row
      const symbol = values[symbolIdx];
      if (!symbol || symbol.trim() === '') continue;

      const shares = parseNumber(values[quantityIdx]);
      const avgPrice = avgPriceIdx !== -1 ? parseNumber(values[avgPriceIdx]) : 0;
      const costBasis = costBasisIdx !== -1 ? parseNumber(values[costBasisIdx]) : 0;
      const currentValue = valueIdx !== -1 ? parseNumber(values[valueIdx]) : 0;
      const unrealizedGain = unrealizedGainDollarIdx !== -1 ? parseNumber(values[unrealizedGainDollarIdx]) : 0;
      const unrealizedGainPercent = unrealizedGainPercentIdx !== -1 ? parseNumber(values[unrealizedGainPercentIdx]) : 0;

      stocks.push({
        symbol: symbol.trim(),
        name: nameIdx !== -1 && values[nameIdx] ? values[nameIdx].trim() : undefined,
        shares,
        avgPrice: avgPrice !== 0 ? avgPrice : undefined,
        costBasis: costBasis !== 0 ? costBasis : undefined,
        currentValue: currentValue !== 0 ? currentValue : undefined,
        unrealizedGain: unrealizedGain !== 0 ? unrealizedGain : undefined,
        unrealizedGainPercent: unrealizedGainPercent !== 0 ? unrealizedGainPercent : undefined,
      });
    }

    if (stocks.length === 0) {
      return { success: false, stocks: [], error: 'No valid stock data found in CSV' };
    }

    return { success: true, stocks };
  } catch (error) {
    return {
      success: false,
      stocks: [],
      error: error instanceof Error ? error.message : 'Unknown parsing error'
    };
  }
}

// Fidelity Parser (No Functionality yet)
function parseFidelityCSV(csvText: string): CSVParseResult {
  // TODO: Implement Fidelity-specific parsing
  return {
    success: false,
    stocks: [],
    error: 'Fidelity CSV parser not yet implemented'
  };
}

// ==================== ✅ COINBASE PARSER - ADD THIS SECTION ====================

// Helper function to parse CSV line with proper quote handling for Coinbase
function parseCoinbaseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function parseCoinbaseCSV(csvText: string): CoinbaseCSVResult {
  try {
    const lines = csvText.trim().split('\n');
    
    // Coinbase format: First 3 lines are headers
    // Line 1: "Transactions,,,,,,,,,,"
    // Line 2: "User,<name>,,,,,,,,,"
    // Line 3: Column headers: ID,Timestamp,Transaction Type,Asset,Quantity Transacted,Price Currency,Price at Transaction,Subtotal,Total (inclusive of fees and/or spread),Fees and/or Spread,Notes
    if (lines.length < 4) {
      return { 
        success: false, 
        cryptoAssets: [], 
        error: 'CSV file is empty or invalid. Expected Coinbase format with at least 4 lines.' 
      };
    }

    // ✅ Verify it's a Coinbase CSV by checking first line (now safe because we checked length above)
    const firstLine = lines[0];
    if (!firstLine || !firstLine.trim().toLowerCase().startsWith('transactions')) {
      return {
        success: false,
        cryptoAssets: [],
        error: 'Not a valid Coinbase CSV. First line should start with "Transactions".'
      };
    }

    // Skip first 3 header rows
    const dataLines = lines.slice(3);
    
    const transactions: CoinbaseTransaction[] = [];
    const cryptoAssets = new Map<string, {
      symbol: string;
      totalQuantity: number;
      averagePurchasePrice: number;
      totalInvested: number;
      lastPurchaseDate: string;
    }>();
    
    let totalInvested = 0;
    let totalFees = 0;

    dataLines.forEach((line, lineIndex) => {
      if (!line.trim()) return;

      const values = parseCoinbaseCSVLine(line);
      
      // Coinbase CSV has 11 columns
      if (values.length < 11) {
        console.warn(`Skipping line ${lineIndex + 4}: Expected 11 columns, got ${values.length}`);
        return;
      }

      // Extract all fields with proper indexing
      const id = values[0] || '';
      const timestamp = values[1] || '';
      const transactionType = values[2] || '';
      const asset = values[3] || '';
      const quantityTransactedStr = values[4] || '0';
      const priceCurrency = values[5] || 'USD';
      const priceAtTransactionStr = values[6] || '0';
      const subtotalStr = values[7] || '0';
      const totalStr = values[8] || '0';
      const feesAndSpreadStr = values[9] || '0';
      const notes = values[10] || '';

      // Validate required fields
      if (!id || !timestamp || !transactionType || !asset) {
        console.warn(`Skipping line ${lineIndex + 4}: Missing required fields`);
        return;
      }

      // Clean and parse numeric values
      const quantityTransacted = parseFloat(quantityTransactedStr.replace(/,/g, '')) || 0;
      const priceAtTransaction = parseFloat(priceAtTransactionStr.replace(/[\$,\s]/g, '')) || 0;
      const subtotal = parseFloat(subtotalStr.replace(/[\$,]/g, '')) || 0;
      const total = parseFloat(totalStr.replace(/[\$,]/g, '')) || 0;
      const feesAndSpread = parseFloat(feesAndSpreadStr.replace(/[\$,]/g, '')) || 0;

      const transaction: CoinbaseTransaction = {
        id,
        timestamp,
        transactionType,
        asset,
        quantityTransacted,
        priceCurrency,
        priceAtTransaction,
        subtotal,
        total,
        feesAndSpread,
        notes
      };

      transactions.push(transaction);

      // Aggregate crypto holdings (only for Buy, Learning Reward, Receive)
      if (transactionType === 'Buy' || transactionType === 'Learning Reward' || transactionType === 'Receive') {
        if (!cryptoAssets.has(asset)) {
          cryptoAssets.set(asset, {
            symbol: asset,
            totalQuantity: 0,
            averagePurchasePrice: 0,
            totalInvested: 0,
            lastPurchaseDate: ''
          });
        }

        const assetData = cryptoAssets.get(asset)!;
        assetData.totalQuantity += quantityTransacted;
        assetData.totalInvested += total;
        
        // Calculate weighted average purchase price
        if (assetData.totalQuantity > 0) {
          assetData.averagePurchasePrice = assetData.totalInvested / assetData.totalQuantity;
        }

        // Update last purchase date
        // Coinbase timestamp format: "2025-07-11 05:59:35 UTC"
        // Extract just the date part (YYYY-MM-DD)
        const timestampParts = timestamp.split(' ');
        if (timestampParts.length > 0 && timestampParts[0]) {
          assetData.lastPurchaseDate = timestampParts[0];
        }

        totalInvested += total;
        totalFees += feesAndSpread;
      }
    });

    if (cryptoAssets.size === 0) {
      return { 
        success: false, 
        cryptoAssets: [], 
        error: 'No crypto assets found in Coinbase CSV. File may contain only sell/send transactions.' 
      };
    }

    // Convert to result format
    const resultAssets: Array<{
      symbol: string;
      name: string;
      amount: number;
      purchasePrice: number;
      purchaseDate: string;
    }> = [];

    const defaultDate = new Date().toISOString().split('T')[0];

    cryptoAssets.forEach((asset) => {
      // Use the last purchase date we stored, or fall back to today
      const purchaseDate: string = asset.lastPurchaseDate ?? defaultDate;

      resultAssets.push({
        symbol: asset.symbol,
        name: asset.symbol, // Coinbase doesn't provide full names in CSV
        amount: asset.totalQuantity,
        purchasePrice: asset.averagePurchasePrice,
        purchaseDate: purchaseDate 
      });
    });

    return {
      success: true,
      cryptoAssets: resultAssets,
      summary: {
        totalInvested,
        totalFees,
        transactionCount: transactions.length,
        assets: Array.from(cryptoAssets.keys())
      }
    };
  } catch (error) {
    return {
      success: false,
      cryptoAssets: [],
      error: error instanceof Error ? error.message : 'Unknown parsing error occurred'
    };
  }
}

// ==================== END COINBASE PARSER ====================

// Helper to detect brokerage from account name or bank field
export function detectBrokerage(accountBank: string): string {
  const normalized = accountBank.toLowerCase();
  
  if (normalized.includes('m1 finance') || normalized.includes('m1finance')) {
    return 'M1 Finance';
  }
  if (normalized.includes('coinbase')) {
    return 'Coinbase';
  }
  if (normalized.includes('fidelity')) {
    return 'Fidelity';
  }
  if (normalized.includes('charles schwab') || normalized.includes('schwab')) {
    return 'Charles Schwab';
  }
  if (normalized.includes('vanguard')) {
    return 'Vanguard';
  }
  if (normalized.includes('robinhood')) {
    return 'Robinhood';
  }
  if (normalized.includes('td ameritrade') || normalized.includes('ameritrade')) {
    return 'TD Ameritrade';
  }
  if (normalized.includes('e*trade') || normalized.includes('etrade')) {
    return 'E*TRADE';
  }
  if (normalized.includes('webull')) {
    return 'Webull';
  }
  if (normalized.includes('interactive brokers') || normalized.includes('ibkr')) {
    return 'Interactive Brokers';
  }
  if (normalized.includes('merrill') || normalized.includes('merrill edge')) {
    return 'Merrill Edge';
  }
  
  return 'Other';
}

// Main parser factory
export function parseCSVByBrokerage(
  csvText: string,
  accountBank: string
): CSVParseResult {
  const brokerage = detectBrokerage(accountBank);
  
  switch (brokerage) {
    case 'M1 Finance':
      return parseM1FinanceCSV(csvText);
    case 'Fidelity':
      return parseFidelityCSV(csvText);
    // Add more cases as you build parsers
    default:
      return {
        success: false,
        stocks: [],
        error: `No CSV parser available for ${brokerage}. Please select an account with a supported brokerage.`
      };
  }
}

// ✅ ADD THIS: Coinbase-specific parser export
export function parseCoinbaseCSVFile(csvText: string): CoinbaseCSVResult {
  return parseCoinbaseCSV(csvText);
}

// Helper function to check if a brokerage has CSV support
export function hasCsvSupport(accountBank: string): boolean {
  const brokerage = detectBrokerage(accountBank);
  return ['M1 Finance', 'Coinbase'].includes(brokerage); // ✅ Added Coinbase
}
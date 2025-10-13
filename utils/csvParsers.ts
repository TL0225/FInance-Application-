import { SupportedBrokerage } from '../types';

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

// M1 Finance Parser
function parseM1FinanceCSV(csvText: string): CSVParseResult {
  try {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) {
      return { success: false, stocks: [], error: 'CSV file is empty or invalid' };
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const stocks: ParsedStock[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle quoted values with commas (like "2,058.65")
      const values: string[] = [];
      let currentValue = '';
      let insideQuotes = false;

      for (let char of line) {
        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          values.push(currentValue.trim());
          currentValue = '';
        } else {
          currentValue += char;
        }
      }
      values.push(currentValue.trim());

      const rowData: { [key: string]: string } = {};
      headers.forEach((header, index) => {
        rowData[header] = values[index] || '';
      });

      const parseNumber = (value: string): number => {
        if (!value) return 0;
        return parseFloat(value.replace(/[,$]/g, '')) || 0;
      };

      stocks.push({
        symbol: rowData['Symbol'] || rowData['Ticker'] || '',
        name: rowData['Name'] || '',
        shares: parseNumber(rowData['Quantity'] || rowData['Shares']),
        avgPrice: parseNumber(rowData['Avg Price'] || rowData['Average Price']),
        costBasis: parseNumber(rowData['Cost Basis']),
        currentValue: parseNumber(rowData['Value'] || rowData['Current Value']),
        unrealizedGain: parseNumber(rowData['Unrealized Gain $']),
        unrealizedGainPercent: parseNumber(rowData['Unrealized Gain %']),
      });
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

// Fidelity Parser (placeholder - add when you get Fidelity format)
function parseFidelityCSV(csvText: string): CSVParseResult {
  // TODO: Implement Fidelity-specific parsing
  return {
    success: false,
    stocks: [],
    error: 'Fidelity CSV parser not yet implemented'
  };
}

// Add more parsers as needed...

// Main parser factory
export function parseCSVByBrokerage(
  csvText: string,
  brokerage: string
): CSVParseResult {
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
        error: `No CSV parser available for ${brokerage}`
      };
  }
}

// Helper function to check if a brokerage has CSV support
export function hasCsvSupport(brokerage: string): boolean {
  return ['M1 Finance'].includes(brokerage);
  // Add more supported brokerages here as you build them
}
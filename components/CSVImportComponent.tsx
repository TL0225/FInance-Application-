import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Badge } from './ui/badge';
import type { Account } from '../types';

// Types
interface ParsedStock {
  symbol: string;
  name: string;
  quantity: number;
  avgPrice: number;
  costBasis: number;
  unrealizedGainPercent: number;
  unrealizedGainDollar: number;
  value: number;
}

interface CSVImportComponentProps {
  accounts: Account[];
  onImport?: (accountId: string, stocks: ParsedStock[]) => Promise<any>;
}

export function CSVImportComponent({ accounts, onImport }: CSVImportComponentProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedStocks, setParsedStocks] = useState<ParsedStock[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [importStatus, setImportStatus] = useState<'idle' | 'parsing' | 'ready' | 'importing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter to only show investment accounts
  const investmentAccounts = accounts.filter(acc => acc.type === 'investment');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.csv')) {
        setErrorMessage('Please select a valid CSV file');
        setImportStatus('error');
        return;
      }
      setSelectedFile(file);
      setImportStatus('idle');
      setErrorMessage('');
    }
  };

  const parseCSV = async () => {
    if (!selectedFile) return;

    setImportStatus('parsing');
    setErrorMessage('');

    try {
      const text = await selectedFile.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        throw new Error('CSV file is empty or invalid');
      }

      // Improved CSV parsing that handles quoted values
      const parseCSVLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result;
      };

      // Parse header - FIX: Handle undefined from array access
      const firstLine = lines[0];
      if (!firstLine) {
        throw new Error('CSV file is empty or invalid');
      }
      const headers = parseCSVLine(firstLine).map(h => h.toLowerCase());
      
      // Find column indices with specific pattern matching
      const getColumnIndex = (possibleNames: string[]): number => {
        for (const name of possibleNames) {
          const index = headers.findIndex(h => h === name);
          if (index !== -1) return index;
        }
        for (const name of possibleNames) {
          const index = headers.findIndex(h => h.includes(name));
          if (index !== -1) return index;
        }
        return -1;
      };

      const symbolIdx = getColumnIndex(['symbol', 'ticker']);
      const nameIdx = getColumnIndex(['name', 'description', 'company']);
      const quantityIdx = getColumnIndex(['quantity', 'shares', 'qty']);
      const avgPriceIdx = getColumnIndex(['avg. price', 'average price', 'avg price', 'price']);
      const costBasisIdx = getColumnIndex(['cost basis', 'total cost', 'cost']);

      // Improved detection for M1 Finance format
      const unrealizedGainDollarIdx = headers.findIndex(h => 
        h.includes('unrealized gain ($)') || 
        h.includes('unrealized gain $') ||
        (h.includes('gain') && h.includes('$') && !h.includes('%'))
      );

      const unrealizedGainPercentIdx = headers.findIndex(h => 
        h.includes('unrealized gain (%)') ||
        h.includes('unrealized gain %') || 
        (h.includes('gain') && h.includes('%') && !h.includes('$'))
      );

      const valueIdx = headers.findIndex(h => 
        h === 'value' || 
        h === 'market value' || 
        h === 'current value'
      );

      if (symbolIdx === -1 || quantityIdx === -1) {
        throw new Error('CSV must contain at least Symbol and Quantity columns');
      }

      // Parse data rows
      const stocks: ParsedStock[] = [];
      for (let i = 1; i < lines.length; i++) {
        const currentLine = lines[i];
        if (!currentLine) continue; // FIX: Handle undefined
        
        const values = parseCSVLine(currentLine);
        
        if (values.length < 2 || !values[symbolIdx]) continue;

        const parseNumber = (idx: number): number => {
          if (idx === -1 || idx >= values.length) return 0;
          const valueStr = values[idx]?.replace(/[$,%"]/g, '').trim() || '0';
          return parseFloat(valueStr) || 0;
        };

        const symbolValue = values[symbolIdx] || '';
        const nameValue = nameIdx !== -1 && values[nameIdx] ? values[nameIdx] : symbolValue;

        const stock: ParsedStock = {
          symbol: symbolValue.toUpperCase(),
          name: nameValue,
          quantity: parseNumber(quantityIdx),
          avgPrice: parseNumber(avgPriceIdx),
          costBasis: parseNumber(costBasisIdx),
          unrealizedGainPercent: parseNumber(unrealizedGainPercentIdx),
          unrealizedGainDollar: parseNumber(unrealizedGainDollarIdx),
          value: parseNumber(valueIdx),
        };

        // Calculate missing values if possible
        if (stock.costBasis === 0 && stock.quantity > 0 && stock.avgPrice > 0) {
          stock.costBasis = stock.quantity * stock.avgPrice;
        }
        if (stock.value === 0 && stock.costBasis > 0 && stock.unrealizedGainDollar !== 0) {
          stock.value = stock.costBasis + stock.unrealizedGainDollar;
        }
        if (stock.avgPrice === 0 && stock.quantity > 0 && stock.costBasis > 0) {
          stock.avgPrice = stock.costBasis / stock.quantity;
        }

        stocks.push(stock);
      }

      if (stocks.length === 0) {
        throw new Error('No valid stock data found in CSV');
      }

      setParsedStocks(stocks);
      setImportStatus('ready');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to parse CSV file');
      setImportStatus('error');
    }
  };

  const handleImport = async () => {
    if (!selectedAccount || parsedStocks.length === 0) {
      setErrorMessage('Please select an account and parse the CSV first');
      setImportStatus('error');
      return;
    }

    setImportStatus('importing');

    try {
      if (onImport) {
        await onImport(selectedAccount, parsedStocks);
      }

      setImportStatus('success');
      
      // Reset after success
      setTimeout(() => {
        setSelectedFile(null);
        setParsedStocks([]);
        setSelectedAccount('');
        setImportStatus('idle');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 3000);
    } catch (error) {
      setErrorMessage('Failed to import stocks. Please try again.');
      setImportStatus('error');
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedStocks([]);
    setSelectedAccount('');
    setImportStatus('idle');
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="w-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <Upload className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle>Import Stock Holdings</CardTitle>
            <CardDescription>
              Import your stock portfolio from CSV files (M1 Finance, Robinhood, etc.)
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* File Selection */}
        <div className="space-y-2">
          <Label htmlFor="csv-file">Select CSV File</Label>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="relative"
            >
              Choose File
              <input
                ref={fileInputRef}
                id="csv-file"
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="sr-only"
              />
            </Button>
            <span className="text-sm text-muted-foreground flex-1">
              {selectedFile ? selectedFile.name : 'No file chosen'}
            </span>
            {selectedFile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Parse Button */}
        {selectedFile && importStatus === 'idle' && (
          <Button onClick={parseCSV} className="w-full">
            <FileText className="w-4 h-4 mr-2" />
            Parse CSV File
          </Button>
        )}

        {/* Parsing Status */}
        {importStatus === 'parsing' && (
          <Alert>
            <FileText className="h-4 w-4 animate-pulse" />
            <AlertTitle>Parsing CSV...</AlertTitle>
            <AlertDescription>Reading and validating stock data</AlertDescription>
          </Alert>
        )}

        {/* Error Message */}
        {importStatus === 'error' && errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        {/* Preview Parsed Data */}
        {importStatus === 'ready' && parsedStocks.length > 0 && (
          <div className="space-y-4">
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle>CSV Parsed Successfully</AlertTitle>
              <AlertDescription>
                Found {parsedStocks.length} stock{parsedStocks.length !== 1 ? 's' : ''} in the file
              </AlertDescription>
            </Alert>

            {/* Account Selection */}
            <div className="space-y-2">
              <Label htmlFor="account-select">Select Investment Account</Label>
              {investmentAccounts.length === 0 ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>No Investment Accounts</AlertTitle>
                  <AlertDescription>
                    Please create an investment account first before importing stocks.
                  </AlertDescription>
                </Alert>
              ) : (
                <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                  <SelectTrigger id="account-select">
                    <SelectValue placeholder="Choose account for these stocks" />
                  </SelectTrigger>
                  <SelectContent>
                    {investmentAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} ({account.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Preview Table */}
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-muted px-4 py-3 border-b">
                <h4 className="font-medium text-sm">Preview Import Data</h4>
              </div>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      <th className="text-left p-2 font-medium">Symbol</th>
                      <th className="text-left p-2 font-medium">Name</th>
                      <th className="text-right p-2 font-medium">Shares</th>
                      <th className="text-right p-2 font-medium">Avg Price</th>
                      <th className="text-right p-2 font-medium">Value</th>
                      <th className="text-right p-2 font-medium">Gain/Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedStocks.map((stock, index) => (
                      <tr key={index} className="border-t hover:bg-muted/30">
                        <td className="p-2">
                          <Badge variant="outline">{stock.symbol}</Badge>
                        </td>
                        <td className="p-2">{stock.name}</td>
                        <td className="p-2 text-right font-mono">{stock.quantity.toFixed(4)}</td>
                        <td className="p-2 text-right font-mono">${stock.avgPrice.toFixed(2)}</td>
                        <td className="p-2 text-right font-mono">${stock.value.toFixed(2)}</td>
                        <td className="p-2 text-right">
                          <span className={stock.unrealizedGainDollar >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ${stock.unrealizedGainDollar.toFixed(2)} ({stock.unrealizedGainPercent.toFixed(2)}%)
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Import Button */}
            {investmentAccounts.length > 0 && (
              <div className="flex gap-2">
                <Button
                  onClick={handleImport}
                  disabled={!selectedAccount}
                  className="flex-1"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import {parsedStocks.length} Stock{parsedStocks.length !== 1 ? 's' : ''}
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Importing Status */}
        {importStatus === 'importing' && (
          <Alert>
            <Upload className="h-4 w-4 animate-pulse" />
            <AlertTitle>Importing Stocks...</AlertTitle>
            <AlertDescription>Adding stocks to your portfolio</AlertDescription>
          </Alert>
        )}

        {/* Success Message */}
        {importStatus === 'success' && (
          <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-900 dark:text-green-100">Import Successful!</AlertTitle>
            <AlertDescription className="text-green-700 dark:text-green-300">
              Successfully imported {parsedStocks.length} stock{parsedStocks.length !== 1 ? 's' : ''} to your portfolio
            </AlertDescription>
          </Alert>
        )}

        {/* Help Text */}
        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg space-y-2">
          <p className="font-medium">📋 Supported CSV Format:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Required: Symbol/Ticker, Quantity/Shares</li>
            <li>Optional: Name, Avg Price, Cost Basis, Unrealized Gain (% and $), Value</li>
            <li>Supports formats from M1 Finance, Robinhood, and other brokerages</li>
          </ul>
          <p className="mt-2">
            <strong>Example:</strong> Symbol, Name, Quantity, Avg. Price, Cost Basis, Unrealized Gain %, Unrealized Gain $, Value
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
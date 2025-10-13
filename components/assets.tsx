import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { 
  TrendingUp, 
  TrendingDown, 
  Coins, 
  PieChart as PieChartIcon,
  Plus,
  Calendar,
  Edit3,
  Home,
  Bitcoin,
  BarChart3,
  DollarSign,
  GripVertical
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip
} from "recharts";

import { Account, StockAsset, Transaction, CustomStockPrice, RealEstateAsset, CryptoAsset, DynamicAsset } from "../types";

interface AssetsProps {
  accounts: Account[];
  transactions: Transaction[];
  stockAssets: StockAsset[];
  customStockPrices: CustomStockPrice[];
  realEstateAssets: RealEstateAsset[];
  cryptoAssets: CryptoAsset[];
  dynamicAssets: DynamicAsset[];
  assetBoxOrder: string[];
  setAssetBoxOrder: (order: string[]) => void;
  addStockAsset: (stockAsset: Omit<StockAsset, "id">) => void;
  updateStockAsset: (stockAssetId: string, updatedStockAsset: Partial<StockAsset>) => void;
  deleteStockAsset: (stockAssetId: string) => void;
  addRealEstateAsset: (realEstateAsset: Omit<RealEstateAsset, "id">) => void;
  updateRealEstateAsset: (realEstateAssetId: string, updatedRealEstateAsset: Partial<RealEstateAsset>) => void;
  deleteRealEstateAsset: (realEstateAssetId: string) => void;
  addCryptoAsset: (cryptoAsset: Omit<CryptoAsset, "id">) => void;
  updateCryptoAsset: (cryptoAssetId: string, updatedCryptoAsset: Partial<CryptoAsset>) => void;
  deleteCryptoAsset: (cryptoAssetId: string) => void;
  addDynamicAsset: (dynamicAsset: Omit<DynamicAsset, "id">) => void;
  updateDynamicAsset: (dynamicAssetId: string, updatedDynamicAsset: Partial<DynamicAsset>) => void;
  deleteDynamicAsset: (dynamicAssetId: string) => void;
}

// Calculate stock portfolio value based on current prices from settings
const calculateStockPortfolioValue = (stockAssets: StockAsset[], customPrices: CustomStockPrice[]): number => {
  return stockAssets.reduce((total, stock) => {
    let customPrice = 0;
    if (stock.symbol.includes(':')) {
      const [exchange, symbol] = stock.symbol.split(':');
      customPrice = customPrices.find(cp => cp.exchange === exchange && cp.symbol === symbol)?.currentPrice || 0;
    } else {
      customPrice = customPrices.find(cp => cp.symbol === stock.symbol)?.currentPrice || 0;
    }
    return total + (customPrice * stock.shares);
  }, 0);
};

// Calculate crypto portfolio value using settings prices
const calculateCryptoValue = (cryptoAssets: CryptoAsset[], customPrices: CustomStockPrice[]): number => {
  return cryptoAssets.reduce((total, asset) => {
    const customPrice = customPrices.find(cp => cp.symbol === asset.symbol)?.currentPrice;
    const currentPrice = customPrice || asset.purchasePrice;
    return total + (currentPrice * asset.amount);
  }, 0);
};

// Calculate real estate portfolio value
const calculateRealEstateValue = (realEstateAssets: RealEstateAsset[]): number => {
  return realEstateAssets.reduce((total, asset) => total + asset.currentValue, 0);
};

// Calculate dynamic assets value by type
const calculateDynamicAssetValue = (dynamicAssets: DynamicAsset[], type: string): number => {
  return dynamicAssets.filter(asset => asset.type === type).reduce((total, asset) => total + asset.value, 0);
};

// Calculate portfolio performance change
const calculateStockPortfolioChange = (stockAssets: StockAsset[], customPrices: CustomStockPrice[]): number => {
  let currentValue = 0;
  let purchaseValue = 0;
  
  stockAssets.forEach(stock => {
    let customPrice = 0;
    if (stock.symbol.includes(':')) {
      const [exchange, symbol] = stock.symbol.split(':');
      customPrice = customPrices.find(cp => cp.exchange === exchange && cp.symbol === symbol)?.currentPrice || 0;
    } else {
      customPrice = customPrices.find(cp => cp.symbol === stock.symbol)?.currentPrice || 0;
    }
    currentValue += customPrice * stock.shares;
    purchaseValue += stock.purchasePrice * stock.shares;
  });
  
  if (purchaseValue === 0) return 0;
  return ((currentValue - purchaseValue) / purchaseValue) * 100;
};

// Calculate crypto portfolio change using settings prices
const calculateCryptoChange = (cryptoAssets: CryptoAsset[], customPrices: CustomStockPrice[]): number => {
  let currentValue = 0;
  let purchaseValue = 0;
  
  cryptoAssets.forEach(asset => {
    const customPrice = customPrices.find(cp => cp.symbol === asset.symbol)?.currentPrice;
    const currentPrice = customPrice || asset.purchasePrice;
    currentValue += currentPrice * asset.amount;
    purchaseValue += asset.purchasePrice * asset.amount;
  });
  
  if (purchaseValue === 0) return 0;
  return ((currentValue - purchaseValue) / purchaseValue) * 100;
};

// Calculate real estate portfolio change
const calculateRealEstateChange = (realEstateAssets: RealEstateAsset[]): number => {
  let currentValue = 0;
  let purchaseValue = 0;
  
  realEstateAssets.forEach(asset => {
    currentValue += asset.currentValue;
    purchaseValue += asset.purchasePrice;
  });
  
  if (purchaseValue === 0) return 0;
  return ((currentValue - purchaseValue) / purchaseValue) * 100;
};

// Calculate dynamic asset change
const calculateDynamicAssetChange = (dynamicAssets: DynamicAsset[], type: string): number => {
  const assets = dynamicAssets.filter(asset => asset.type === type);
  let currentValue = 0;
  let purchaseValue = 0;
  
  assets.forEach(asset => {
    currentValue += asset.value;
    purchaseValue += asset.purchasePrice;
  });
  
  if (purchaseValue === 0) return 0;
  return ((currentValue - purchaseValue) / purchaseValue) * 100;
};

// Calculate account balance at a specific point in time
const calculateAccountBalanceHistory = (accounts: Account[], transactions: Transaction[], daysBack: number) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysBack);
  
  let initialBalance = 0;
  
  accounts.forEach(account => {
    let accountBalance = account.balance;
    
    const recentTransactions = transactions.filter(t => 
      t.accountId === account.id && new Date(t.date) > cutoffDate
    );
    
    recentTransactions.forEach(transaction => {
      if (account.type === 'credit') {
        accountBalance += transaction.amount;
      } else {
        accountBalance -= transaction.amount;
      }
    });
    
    if (account.type === 'credit') {
      initialBalance -= accountBalance;
    } else {
      initialBalance += accountBalance;
    }
  });
  
  return { initialBalance };
};

// Generate real portfolio data based on actual user data
const generateRealPortfolioData = (
  accounts: Account[], 
  transactions: Transaction[], 
  stockAssets: StockAsset[], 
  customStockPrices: CustomStockPrice[], 
  realEstateAssets: RealEstateAsset[],
  cryptoAssets: CryptoAsset[],
  dynamicAssets: DynamicAsset[],
  period: string
) => {
  const data = [];
  const now = new Date();
  
  let points = 0;
  let interval = 1;
  
  switch (period) {
    case '1W':
      points = 7;
      interval = 1;
      break;
    case '1M':
      points = 30;
      interval = 1;
      break;
    case '3M':
      points = 12;
      interval = 7;
      break;
    case 'YTD':
      const daysSinceYearStart = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (1000 * 60 * 60 * 24));
      points = Math.min(12, Math.floor(daysSinceYearStart / 30));
      interval = 30;
      break;
    case '1Y':
      points = 12;
      interval = 30;
      break;
    default:
      points = 7;
      interval = 1;
  }
  
  const currentStockValue = calculateStockPortfolioValue(stockAssets, customStockPrices);
  const currentRealEstateValue = calculateRealEstateValue(realEstateAssets);
  const currentCryptoValue = calculateCryptoValue(cryptoAssets, customStockPrices);
  
  for (let i = points - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - (i * interval));
    
    let label = '';
    if (interval === 1) {
      label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (interval === 7) {
      label = `Week ${Math.ceil((points - i) / 4)}`;
    } else {
      label = date.toLocaleDateString('en-US', { month: 'short' });
    }
    
    const historicalBalance = calculateAccountBalanceHistory(accounts, transactions, i * interval).initialBalance;
    
    let historicalStockValue = 0;
    let historicalRealEstateValue = 0;
    let historicalCryptoValue = 0;
    
    if (stockAssets.length > 0) {
      const totalStockGrowth = currentStockValue - stockAssets.reduce((sum, s) => sum + (s.purchasePrice * s.shares), 0);
      const growthFactor = Math.min(1, (points - i) / points);
      historicalStockValue = stockAssets.reduce((sum, s) => sum + (s.purchasePrice * s.shares), 0) + (totalStockGrowth * growthFactor);
    }
    
    if (realEstateAssets.length > 0) {
      const totalRealEstateGrowth = currentRealEstateValue - realEstateAssets.reduce((sum, s) => sum + s.purchasePrice, 0);
      const growthFactor = Math.min(1, (points - i) / points);
      historicalRealEstateValue = realEstateAssets.reduce((sum, s) => sum + s.purchasePrice, 0) + (totalRealEstateGrowth * growthFactor);
    }
    
    if (cryptoAssets.length > 0) {
      const totalCryptoGrowth = currentCryptoValue - cryptoAssets.reduce((sum, s) => sum + (s.purchasePrice * s.amount), 0);
      const growthFactor = Math.min(1, (points - i) / points);
      historicalCryptoValue = cryptoAssets.reduce((sum, s) => sum + (s.purchasePrice * s.amount), 0) + (totalCryptoGrowth * growthFactor);
    }
    
    const totalValue = historicalBalance + historicalStockValue + historicalRealEstateValue + historicalCryptoValue;
    
    data.push({
      period: label,
      stocks: Math.floor(historicalStockValue),
      realEstate: Math.floor(historicalRealEstateValue),
      crypto: Math.floor(historicalCryptoValue),
      cash: Math.floor(historicalBalance),
      total: Math.floor(totalValue)
    });
  }
  
  return data;
};

export function Assets({ 
  accounts, 
  transactions, 
  stockAssets, 
  customStockPrices, 
  realEstateAssets,
  cryptoAssets,
  dynamicAssets,
  assetBoxOrder,
  setAssetBoxOrder,
  addStockAsset, 
  updateStockAsset, 
  deleteStockAsset,
  addRealEstateAsset,
  updateRealEstateAsset,
  deleteRealEstateAsset,
  addCryptoAsset,
  updateCryptoAsset,
  deleteCryptoAsset,
  addDynamicAsset,
  updateDynamicAsset,
  deleteDynamicAsset
}: AssetsProps) {
  const [selectedTab, setSelectedTab] = useState(() => {
    return localStorage.getItem('assetsSelectedTab') || 'overview';
  });
  const [selectedPeriod, setSelectedPeriod] = useState("1Y");
  const [editingStock, setEditingStock] = useState<StockAsset | null>(null);
  const [editingRealEstate, setEditingRealEstate] = useState<RealEstateAsset | null>(null);
  const [editingCrypto, setEditingCrypto] = useState<CryptoAsset | null>(null);
  const [editingDynamic, setEditingDynamic] = useState<DynamicAsset | null>(null);
  const [showAddAssetDialog, setShowAddAssetDialog] = useState(false);
  const [newAssetType, setNewAssetType] = useState("");
  const [draggedBox, setDraggedBox] = useState<string | null>(null);
  const [selectedStockAccount, setSelectedStockAccount] = useState<string>('all');

  const [newStock, setNewStock] = useState({
    accountId: "",
    symbol: "",
    shares: 0,
    purchasePrice: 0,
    purchaseDate: new Date().toISOString().substring(0,10)
  });
  const [newRealEstate, setNewRealEstate] = useState<{
  name: string;
  type: "house" | "condo" | "apartment" | "land" | "commercial" | "other";
  currentValue: number;
  purchasePrice: number;
  purchaseDate: string;
  address: string;
  notes: string;
}>({
  name: "",
  type: "house",  // TypeScript will now enforce it can be any of the types above
  currentValue: 0,
  purchasePrice: 0,
  purchaseDate: new Date().toISOString().split('T')[0] || new Date().toISOString().substring(0, 10),
  address: "",
  notes: ""
});

const [newCrypto, setNewCrypto] = useState<{
  symbol: string;
  name: string;
  amount: number;
  purchasePrice: number;
  purchaseDate: string;
}>({
  symbol: "",
  name: "",
  amount: 0,
  purchasePrice: 0,
  purchaseDate: new Date().toISOString().split('T')[0] || new Date().toISOString().substring(0, 10)
  });

const [newDynamic, setNewDynamic] = useState<{
  type: string;
  name: string;
  value: number;
  purchasePrice: number;
  purchaseDate: string;
  description: string;
  notes: string;
}>({
  type: "",
  name: "",
  value: 0,
  purchasePrice: 0,
  purchaseDate: new Date().toISOString().split('T')[0] || new Date().toISOString().substring(0, 10),
  description: "",
  notes: ""
});

  // Calculate real portfolio metrics
  const portfolioData = generateRealPortfolioData(accounts, transactions, stockAssets, customStockPrices, realEstateAssets, cryptoAssets, dynamicAssets, selectedPeriod);
  
  // Calculate current values based on actual data
  const currentAccountBalance = accounts.reduce((sum, account) => {
    return account.type === 'credit' ? sum - account.balance : sum + account.balance;
  }, 0);
  
  const currentStockValue = calculateStockPortfolioValue(stockAssets, customStockPrices);
  const currentRealEstateValue = calculateRealEstateValue(realEstateAssets);
  const currentCryptoValue = calculateCryptoValue(cryptoAssets, customStockPrices);
  
  // Calculate dynamic asset values
  const baseTabs = ['total', 'stocks', 'realEstate', 'crypto'];
  const dynamicAssetTypes = assetBoxOrder.filter(boxId => !baseTabs.includes(boxId));
  const dynamicAssetValues = dynamicAssetTypes.reduce((acc, type) => {
    acc[type] = calculateDynamicAssetValue(dynamicAssets, type);
    return acc;
  }, {} as Record<string, number>);
  
  const totalDynamicValue = Object.values(dynamicAssetValues).reduce((sum, val) => sum + val, 0);
  const totalPortfolioValue = currentAccountBalance + currentStockValue + currentRealEstateValue + currentCryptoValue + totalDynamicValue;
  
  // Calculate percentage changes based on real data
  const monthAgoBalance = calculateAccountBalanceHistory(accounts, transactions, 30);
  
  const totalPortfolioChange = monthAgoBalance.initialBalance > 0 
    ? ((totalPortfolioValue - monthAgoBalance.initialBalance) / monthAgoBalance.initialBalance) * 100 
    : 0;
  const stockPortfolioChange = stockAssets.length > 0 ? calculateStockPortfolioChange(stockAssets, customStockPrices) : 0;
  const realEstatePortfolioChange = realEstateAssets.length > 0 ? calculateRealEstateChange(realEstateAssets) : 0;
  const cryptoPortfolioChange = cryptoAssets.length > 0 ? calculateCryptoChange(cryptoAssets, customStockPrices) : 0;

  // Filter investment accounts for stock assets
  const investmentAccounts = accounts.filter(account => account.type === "investment");
  
  // Asset allocation with real data
  const realAssetAllocation = [
    { name: "Stocks", value: Math.floor(currentStockValue), color: "#8B5CF6", icon: BarChart3 },
    { name: "Real Estate", value: Math.floor(currentRealEstateValue), color: "#10B981", icon: Home },
    { name: "Crypto", value: Math.floor(currentCryptoValue), color: "#F59E0B", icon: Bitcoin },
    { name: "Cash & Banking", value: Math.floor(currentAccountBalance), color: "#3B82F6", icon: DollarSign },
    ...dynamicAssetTypes.map((type, index) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: Math.floor(dynamicAssetValues[type] || 0),
      color: ['#EC4899', '#6366F1', '#84CC16', '#F97316', '#14B8A6'][index % 5],
      icon: Coins
    }))
  ].filter(item => item.value > 0);

  const getChangeColor = (change: number) => {
    return change >= 0 ? "text-emerald-500" : "text-red-500";
  };

  const getChangeBgColor = (change: number) => {
    return change >= 0 ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20";
  };

  const handleAddStock = () => {
    const currentPrice = getCurrentPrice(newStock.symbol);
    const purchaseDate = newStock.purchaseDate || new Date().toISOString().split('T')[0]; 

    if (newStock.accountId && newStock.symbol.trim() && newStock.shares > 0 && currentPrice > 0 && newStock.purchaseDate) {
      addStockAsset({
        ...newStock,
        symbol: newStock.symbol,
        purchasePrice: currentPrice
      });
      setNewStock({
        accountId: "",
        symbol: "",
        shares: 0,
        purchasePrice: 0,
        purchaseDate: new Date().toISOString().substring(0,10)
      });
      toast("Stock asset added successfully!");
    } else {
      if (currentPrice === 0) {
        toast("Please select a stock from the dropdown or add it in Settings first");
      } else {
        toast("Please fill in all required fields");
      }
    }
  };

  const handleAddRealEstate = () => {
    if (newRealEstate.name.trim() && newRealEstate.currentValue > 0 && newRealEstate.purchasePrice > 0 && newRealEstate.purchaseDate) {
      addRealEstateAsset(newRealEstate);
      setNewRealEstate({
        name: "",
        type: "house",
        currentValue: 0,
        purchasePrice: 0,
        purchaseDate: new Date().toISOString().substring(0,10),
        address: "",
        notes: ""
      });
      toast("Real estate asset added successfully!");
    } else {
      toast("Please fill in all required fields");
    }
  };

  const handleAddCrypto = () => {
    if (newCrypto.symbol.trim() && newCrypto.amount > 0 && newCrypto.purchasePrice > 0 && newCrypto.purchaseDate) {
      addCryptoAsset({
        ...newCrypto,
        symbol: newCrypto.symbol.toUpperCase(),
      });
      setNewCrypto({
        symbol: "",
        name: "",
        amount: 0,
        purchasePrice: 0,
        purchaseDate: new Date().toISOString().substring(0,10)
      });
      toast("Crypto asset added successfully!");
    } else {
      toast("Please fill in all required fields");
    }
  };

  const handleAddDynamic = () => {
    if (newDynamic.type.trim() && newDynamic.name.trim() && newDynamic.value > 0 && newDynamic.purchasePrice > 0 && newDynamic.purchaseDate) {
      addDynamicAsset(newDynamic);

      setNewDynamic({
        type: "",
        name: "",
        value: 0,
        purchasePrice: 0,
        purchaseDate: new Date().toISOString().substring(0,10),
        description: "",
        notes: ""
      });
      setShowAddAssetDialog(false);
      setNewAssetType("");
      toast("Asset added successfully!");
    } else {
      toast("Please fill in all required fields");
    }
  };

  // Get current price for a stock/crypto symbol from settings
  const getCurrentPrice = (symbol: string): number => {
    if (symbol.includes(':')) {
      const [exchange, tickerSymbol] = symbol.split(':');
      const customPrice = customStockPrices.find(cp => cp.exchange === exchange && cp.symbol === tickerSymbol)?.currentPrice;
      return customPrice || 0;
    } else {
      const customPrice = customStockPrices.find(cp => cp.symbol === symbol)?.currentPrice;
      return customPrice || 0;
    }
  };

  // Helper function to extract just the symbol part for display
  const getDisplaySymbol = (fullSymbol: string): string => {
    if (fullSymbol.includes(':')) {
      return fullSymbol.split(':')[1] || '';
    }
    return fullSymbol;
  };

  // Get stock with current price and calculate differences
  const getStockWithCurrentPrice = (stock: StockAsset) => {
    const currentPrice = getCurrentPrice(stock.symbol);
    const currentValue = currentPrice * stock.shares;
    const purchaseValue = stock.purchasePrice * stock.shares;
    const totalGainLoss = currentValue - purchaseValue;
    const gainLossPercent = purchaseValue > 0 ? (totalGainLoss / purchaseValue) * 100 : 0;
    
    return {
      ...stock,
      currentPrice,
      currentValue,
      purchaseValue,
      totalGainLoss,
      gainLossPercent,
      hasCustomPrice: currentPrice > 0
    };
  };

  // Get crypto with current price and calculate differences  
  const getCryptoWithCurrentPrice = (crypto: CryptoAsset) => {
    const currentPrice = getCurrentPrice(crypto.symbol);
    const currentValue = currentPrice * crypto.amount;
    const purchaseValue = crypto.purchasePrice * crypto.amount;
    const totalGainLoss = currentValue - purchaseValue;
    const gainLossPercent = purchaseValue > 0 ? (totalGainLoss / purchaseValue) * 100 : 0;
    
    return {
      ...crypto,
      currentPrice,
      currentValue,
      purchaseValue,
      totalGainLoss,
      gainLossPercent,
      hasCustomPrice: currentPrice > 0
    };
  };

  // Consolidate stocks by symbol - combine duplicate stocks
  const consolidateStocks = (stocks: ReturnType<typeof getStockWithCurrentPrice>[]) => {
    const consolidated = new Map<string, ReturnType<typeof getStockWithCurrentPrice> & { originalIds: string[] }>();
    
    stocks.forEach(stock => {
      const key = stock.symbol;
      
      if (consolidated.has(key)) {
        const existing = consolidated.get(key)!;
        const totalShares = existing.shares + stock.shares;
        const totalPurchaseValue = existing.purchaseValue + stock.purchaseValue;
        const avgPurchasePrice = totalPurchaseValue / totalShares;
        const currentValue = existing.currentPrice * totalShares;
        const totalGainLoss = currentValue - totalPurchaseValue;
        const gainLossPercent = totalPurchaseValue > 0 ? (totalGainLoss / totalPurchaseValue) * 100 : 0;
        
        consolidated.set(key, {
          ...existing,
          shares: totalShares,
          purchasePrice: avgPurchasePrice,
          purchaseValue: totalPurchaseValue,
          currentValue,
          totalGainLoss,
          gainLossPercent,
          originalIds: [...existing.originalIds, stock.id]
        });
      } else {
        consolidated.set(key, {
          ...stock,
          originalIds: [stock.id]
        });
      }
    });
    
    return Array.from(consolidated.values());
  };

  const userStocksWithPrices = stockAssets.map(getStockWithCurrentPrice);
  const userCryptoWithPrices = cryptoAssets.map(getCryptoWithCurrentPrice);

  // Filter stocks by selected account
  const filteredStocks = selectedStockAccount === 'all' 
    ? userStocksWithPrices 
    : userStocksWithPrices.filter(stock => stock.accountId === selectedStockAccount);

  // Consolidate filtered stocks
  const consolidatedStocks = consolidateStocks(filteredStocks);

  // Drag and drop for asset boxes
  const handleBoxDragStart = (e: React.DragEvent, boxId: string) => {
    setDraggedBox(boxId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleBoxDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleBoxDrop = (e: React.DragEvent, targetBoxId: string) => {
    e.preventDefault();
    if (draggedBox && draggedBox !== targetBoxId) {
      const newOrder = [...assetBoxOrder];
      const draggedIndex = newOrder.indexOf(draggedBox);
      const targetIndex = newOrder.indexOf(targetBoxId);
      
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedBox);
      
      setAssetBoxOrder(newOrder);
    }
    setDraggedBox(null);
  };

  // Create asset summary boxes with dynamic types
  const getAssetSummaryBoxes = () => {
    const baseBoxes = [
      {
        id: 'total',
        title: 'Total Portfolio',
        value: totalPortfolioValue,
        change: totalPortfolioChange,
        color: 'blue' as const,
        icon: PieChartIcon,
        description: `Across ${accounts.length} accounts`
      },
      {
        id: 'stocks',
        title: 'Stock Portfolio',
        value: currentStockValue,
        change: stockPortfolioChange,
        color: 'purple' as const,
        icon: BarChart3,
        description: 'total return'
      },
      {
        id: 'realEstate',
        title: 'Real Estate',
        value: currentRealEstateValue,
        change: realEstatePortfolioChange,
        color: 'green' as const,
        icon: Home,
        description: 'total return'
      },
      {
        id: 'crypto',
        title: 'Cryptocurrency',
        value: currentCryptoValue,
        change: cryptoPortfolioChange,
        color: 'orange' as const,
        icon: Bitcoin,
        description: 'total return'
      }
    ];

    const dynamicBoxes = dynamicAssetTypes.map((type, index) => ({
      id: type,
      title: type.charAt(0).toUpperCase() + type.slice(1),
      value: dynamicAssetValues[type] || 0,
      change: calculateDynamicAssetChange(dynamicAssets, type),
      color: ['pink', 'indigo', 'lime', 'orange', 'teal'][index % 5] || 'blue' as 'pink' | 'indigo' | 'lime' | 'orange' | 'teal' | 'blue',
      icon: Coins,
      description: 'total return'
    }));

    return [...baseBoxes, ...dynamicBoxes];
  };

  const assetSummaryBoxes = getAssetSummaryBoxes();

  // Order the boxes according to user preference
  const orderedBoxes = assetBoxOrder
    .map(boxId => assetSummaryBoxes.find(box => box.id === boxId))
    .filter((box): box is NonNullable<typeof box> => box !== null && box !== undefined)
    .concat(assetSummaryBoxes.filter(box => !assetBoxOrder.includes(box.id)));

  const getColorClasses = (color: string) => {
    const colors: Record<string, { border: string; bg: string; text: string; gradient: string }> = {
      blue: { border: 'border-l-blue-500', bg: 'from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900', text: 'text-blue-700 dark:text-blue-300', gradient: 'from-blue-500 to-blue-600' },
      purple: { border: 'border-l-purple-500', bg: 'from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900', text: 'text-purple-700 dark:text-purple-300', gradient: 'from-purple-500 to-purple-600' },
      green: { border: 'border-l-green-500', bg: 'from-green-50 to-green-100 dark:from-green-950 dark:to-green-900', text: 'text-green-700 dark:text-green-300', gradient: 'from-green-500 to-green-600' },
      orange: { border: 'border-l-orange-500', bg: 'from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900', text: 'text-orange-700 dark:text-orange-300', gradient: 'from-orange-500 to-orange-600' },
      pink: { border: 'border-l-pink-500', bg: 'from-pink-50 to-pink-100 dark:from-pink-950 dark:to-pink-900', text: 'text-pink-700 dark:text-pink-300', gradient: 'from-pink-500 to-pink-600' },
      indigo: { border: 'border-l-indigo-500', bg: 'from-indigo-50 to-indigo-100 dark:from-indigo-950 dark:to-indigo-900', text: 'text-indigo-700 dark:text-indigo-300', gradient: 'from-indigo-500 to-indigo-600' },
      lime: { border: 'border-l-lime-500', bg: 'from-lime-50 to-lime-100 dark:from-lime-950 dark:to-lime-900', text: 'text-lime-700 dark:text-lime-300', gradient: 'from-lime-500 to-lime-600' },
      teal: { border: 'border-l-teal-500', bg: 'from-teal-50 to-teal-100 dark:from-teal-950 dark:to-teal-900', text: 'text-teal-700 dark:text-teal-300', gradient: 'from-teal-500 to-teal-600' }
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent text-[24px]">Assets Overview</h1>
          <p className="text-muted-foreground mt-2">Track your investments and portfolio performance</p>
        </div>
        
        {/* Add Asset Button */}
        <Dialog open={showAddAssetDialog} onOpenChange={setShowAddAssetDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors">
              <Plus className="w-4 h-4" />
              Add an Asset
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Asset</DialogTitle>
              <DialogDescription>
                Create a new asset type or add to existing categories
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="asset-type">Asset Type</Label>
                <div className="flex gap-2">
                  <Input 
                    id="asset-type"
                    placeholder="e.g., Art, Collectibles, etc."
                    value={newAssetType}
                    onChange={(e) => {
                      setNewAssetType(e.target.value);
                      setNewDynamic(prev => ({ ...prev, type: e.target.value }));
                    }}
                  />
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSelectedTab('stocks');
                      setShowAddAssetDialog(false);
                    }}
                  >
                    Stock
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSelectedTab('real-estate');
                      setShowAddAssetDialog(false);
                    }}
                  >
                    Real Estate
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSelectedTab('crypto');
                      setShowAddAssetDialog(false);
                    }}
                  >
                    Crypto
                  </Button>
                </div>
              </div>

              {newAssetType && (
                <>
                  <div>
                    <Label htmlFor="asset-name">Asset Name</Label>
                    <Input 
                      id="asset-name"
                      placeholder="Name of the specific asset"
                      value={newDynamic.name}
                      onChange={(e) => setNewDynamic(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="current-value">Current Value</Label>
                    <Input 
                      id="current-value"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newDynamic.value || ""}
                      onChange={(e) => setNewDynamic(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="purchase-price">Purchase Price</Label>
                    <Input 
                      id="purchase-price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newDynamic.purchasePrice || ""}
                      onChange={(e) => setNewDynamic(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="purchase-date">Purchase Date</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                      <Input 
                        id="purchase-date"
                        type="date"
                        value={newDynamic.purchaseDate}
                        onChange={(e) => setNewDynamic(prev => ({ ...prev, purchaseDate: e.target.value }))}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Input 
                      id="description"
                      placeholder="Additional details about the asset"
                      value={newDynamic.description}
                      onChange={(e) => setNewDynamic(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <Button 
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600" 
                    onClick={handleAddDynamic}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Asset
                  </Button>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Portfolio Summary - Draggable cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {orderedBoxes.map((box) => {
          const colors = getColorClasses(box.color || 'blue');
          const Icon = box.icon;
          
          return (
            <Card 
              key={box.id}
              className={`${colors.border} bg-gradient-to-br ${colors.bg} cursor-move transition-all hover:scale-105 ${
                draggedBox === box.id ? 'opacity-50 scale-95' : ''
              }`}
              draggable
              onDragStart={(e) => handleBoxDragStart(e, box.id)}
              onDragOver={handleBoxDragOver}
              onDrop={(e) => handleBoxDrop(e, box.id)}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
                <CardTitle className={`text-sm font-medium ${colors.text}`}>
                  {box.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 bg-gradient-to-br ${colors.gradient} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-3 h-3 text-white" />
                  </div>
                  <GripVertical className="w-3 h-3 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent className="pt-1">
                <div className={`text-xl font-bold ${colors.text.replace('text-', 'text-').replace('dark:text-', 'dark:text-').replace('-700', '-900').replace('-300', '-100')}`}>
                  ${box.value.toLocaleString()}
                </div>
                <div className={`flex items-center text-xs ${getChangeColor(box.change)}`}>
                  {box.change >= 0 ? (
                    <TrendingUp className="w-3 h-3 mr-1" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1" />
                  )}
                  {box.change >= 0 ? '+' : ''}{box.change.toFixed(2)}% {box.description}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs 
        value={selectedTab} 
        onValueChange={(value) => {
          setSelectedTab(value);
          localStorage.setItem('assetsSelectedTab', value);
        }} 
        className="space-y-6"
      >
        <TabsList className="bg-white dark:bg-slate-800 p-1 rounded-lg shadow-sm flex-wrap h-auto w-full justify-start">
          <TabsTrigger value="overview" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white flex-shrink-0">Overview</TabsTrigger>
          <TabsTrigger value="stocks" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white flex-shrink-0">Stocks</TabsTrigger>
          <TabsTrigger value="real-estate" className="data-[state=active]:bg-green-500 data-[state=active]:text-white flex-shrink-0">Real Estate</TabsTrigger>
          <TabsTrigger value="crypto" className="data-[state=active]:bg-orange-500 data-[state=active]:text-white flex-shrink-0">Crypto</TabsTrigger>
          {dynamicAssetTypes.map((type, index) => {
            const colorIndex = index % 5;
            const getActiveClasses = (idx: number) => {
              switch (idx) {
                case 0: return "data-[state=active]:bg-pink-500 data-[state=active]:text-white";
                case 1: return "data-[state=active]:bg-indigo-500 data-[state=active]:text-white";
                case 2: return "data-[state=active]:bg-lime-500 data-[state=active]:text-white";
                case 3: return "data-[state=active]:bg-orange-500 data-[state=active]:text-white";
                case 4: return "data-[state=active]:bg-teal-500 data-[state=active]:text-white";
                default: return "data-[state=active]:bg-blue-500 data-[state=active]:text-white";
              }
            };
            
            return (
              <TabsTrigger 
                key={type} 
                value={type} 
                className={`${getActiveClasses(colorIndex)} flex-shrink-0`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Portfolio Performance Chart and Asset Allocation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-blue-700 dark:text-blue-300">Portfolio Performance</CardTitle>
                <div className="flex items-center space-x-2">
                  {['1W', '1M', '3M', 'YTD', '1Y'].map((period) => (
                    <Button
                      key={period}
                      variant={selectedPeriod === period ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedPeriod(period)}
                      className={selectedPeriod === period ? "bg-blue-500 hover:bg-blue-600" : ""}
                    >
                      {period}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={portfolioData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="period" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="total" 
                        stroke="#3B82F6" 
                        strokeWidth={3}
                        dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, fill: '#1D4ED8' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Asset Allocation */}
            {realAssetAllocation.length > 0 && (
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-blue-700 dark:text-blue-300">Asset Allocation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={realAssetAllocation}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {realAssetAllocation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  {/* Legend with icons */}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {realAssetAllocation.map((item, index) => {
                      const IconComponent = item.icon;
                      return (
                        <div key={index} className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: item.color }}
                          />
                          <IconComponent className="w-4 h-4" style={{ color: item.color }} />
                          <span className="text-sm font-medium">{item.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="stocks" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Stock Form */}
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
              <CardHeader>
                <CardTitle className="text-purple-700 dark:text-purple-300">Add New Stock</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="account">Investment Account</Label>
                  <Select value={newStock.accountId} onValueChange={(value) => setNewStock(prev => ({ ...prev, accountId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select investment account" />
                    </SelectTrigger>
                    <SelectContent>
                      {investmentAccounts.map(account => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} - {account.bank}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {investmentAccounts.length === 0 && (
                    <p className="text-sm text-muted-foreground mt-1">
                      No investment accounts found. Create one in the Banking section.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="symbol">Stock Ticker Symbol</Label>
                  <Select
                    value={newStock.symbol}
                    onValueChange={(value) => {
                      if (value !== "no-stocks-configured") {
                        setNewStock(prev => ({ ...prev, symbol: value }));
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a stock from settings" />
                    </SelectTrigger>
                    <SelectContent>
                      {customStockPrices.length === 0 ? (
                        <SelectItem value="no-stocks-configured" disabled>
                          No stocks configured in Settings
                        </SelectItem>
                      ) : (
                        customStockPrices.map((stock) => (
                          <SelectItem key={stock.id} value={`${stock.exchange}:${stock.symbol}`}>
                            <div className="flex items-center justify-between w-full">
                              <span className="font-medium">{stock.exchange}:{stock.symbol}</span>
                              <span className="text-xs text-muted-foreground ml-2">
                                ${stock.currentPrice.toFixed(stock.currentPrice >= 100 ? 0 : 2)}
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {newStock.symbol && getCurrentPrice(newStock.symbol) > 0 && (
                    <p className="text-xs text-green-600 mt-1">
                      Current price: ${getCurrentPrice(newStock.symbol).toFixed(getCurrentPrice(newStock.symbol) >= 100 ? 0 : 2)}
                    </p>
                  )}
                  {customStockPrices.length === 0 && (
                    <p className="text-xs text-amber-600 mt-1">
                      No stocks found. Add stocks in Settings → Stock Prices first.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="shares">Number of Shares</Label>
                  <Input 
                    id="shares"
                    type="number"
                    step="0.001"
                    placeholder="0"
                    value={newStock.shares || ""}
                    onChange={(e) => setNewStock(prev => ({ ...prev, shares: parseFloat(e.target.value) || 0 }))}
                  />
                </div>

                <div>
                  <Label htmlFor="stockValue">Value of Stock</Label>
                  <Input 
                    id="stockValue"
                    type="text"
                    readOnly
                    value={`${((getCurrentPrice(newStock.symbol) || 0) * newStock.shares).toLocaleString()}`}
                    className="bg-muted/50 cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Calculated as: {newStock.shares} shares × ${getCurrentPrice(newStock.symbol) > 0 ? (getCurrentPrice(newStock.symbol) >= 100 ? getCurrentPrice(newStock.symbol).toFixed(0) : getCurrentPrice(newStock.symbol).toFixed(2)) : '0.00'} = ${((getCurrentPrice(newStock.symbol) || 0) * newStock.shares).toLocaleString()}
                  </p>
                </div>

                <div>
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                    <Input 
                      id="purchaseDate"
                      type="date"
                      value={newStock.purchaseDate}
                      onChange={(e) => setNewStock(prev => ({ ...prev, purchaseDate: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <Button 
                  className="w-full bg-purple-500 hover:bg-purple-600" 
                  onClick={handleAddStock}
                  disabled={investmentAccounts.length === 0}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Stock
                </Button>
              </CardContent>
            </Card>

            {/* Stock Portfolio Display */}
            <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-purple-700 dark:text-purple-300">Your Stock Portfolio</CardTitle>
                  {userStocksWithPrices.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete all ${userStocksWithPrices.length} stocks? This action cannot be undone.`)) {
                          userStocksWithPrices.forEach(stock => {
                            deleteStockAsset(stock.id);
                          });
                          toast.success('All stocks deleted successfully!');
                        }
                      }}
                      className="h-8"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete All
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {/* Account Filter Dropdown */}
                {userStocksWithPrices.length > 0 && (
                  <div className="mb-4">
                    <Label htmlFor="account-filter">Filter by Investment Account</Label>
                    <Select value={selectedStockAccount} onValueChange={setSelectedStockAccount}>
                      <SelectTrigger id="account-filter">
                        <SelectValue placeholder="All Accounts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Accounts ({userStocksWithPrices.length} stocks)</SelectItem>
                        {investmentAccounts.map(account => {
                          const accountStocks = userStocksWithPrices.filter((s: { accountId: string; }) => s.accountId === account.id);
                          return (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name} - {account.bank} ({accountStocks.length} stocks)
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-3">
                  {consolidatedStocks.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <BarChart3 className="w-12 h-12 mx-auto mb-4 text-purple-300" />
                      <p>No stocks added yet.</p>
                      <p className="text-sm">Add your first stock using the form on the left.</p>
                    </div>
                  ) : (
                    consolidatedStocks.map((stock) => {
                      const stockAccounts = stock.originalIds
                        .map((id: string) => {
                          const originalStock = userStocksWithPrices.find((s: { id: string; }) => s.id === id);
                          return originalStock ? accounts.find((acc: { id: string; }) => acc.id === originalStock.accountId) : null;
                        })
                        .filter((acc): acc is Account => acc !== null && acc !== undefined);

                      const accountNames = [...new Set(stockAccounts.map(acc => acc.name))].join(', ');  // ✅ Then map - now acc is guaranteed to be Account
                      const isConsolidated = stock.originalIds.length > 1;
                      return (
                        <div key={stock.symbol} className="flex items-center justify-between py-3 px-4 rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-sm font-bold text-white">{getDisplaySymbol(stock.symbol)}</span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-purple-700 dark:text-purple-300">{getDisplaySymbol(stock.symbol)}</p>
                                {isConsolidated && (
                                  <Badge variant="outline" className="text-xs">
                                    {stock.originalIds.length} positions
                                  </Badge>
                                )}
                                {!isConsolidated && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingStock(userStocksWithPrices.find((s: { id: string; }) => s.id === stock.originalIds[0])!)}
                                    className="p-1 h-6 w-6"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {stock.shares.toFixed(4)} shares • {accountNames || 'Unknown Account'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Avg. Purchase Price: ${stock.purchasePrice.toFixed(2)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {stock.hasCustomPrice ? (
                              <>
                                <p className="font-semibold text-lg">${stock.currentValue.toLocaleString()}</p>
                                <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getChangeBgColor(stock.totalGainLoss)} ${getChangeColor(stock.totalGainLoss)}`}>
                                  {stock.gainLossPercent > 0 ? '+' : ''}{stock.gainLossPercent.toFixed(2)}%
                                </div>
                              </>
                            ) : (
                              <>
                                <p className="font-semibold text-lg">-</p>
                                <p className="text-xs text-amber-600">
                                  Set price in settings to see performance
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="real-estate" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Real Estate Form */}
            <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
              <CardHeader>
                <CardTitle className="text-green-700 dark:text-green-300">Add Real Estate Property</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="re-name">Property Name</Label>
                  <Input 
                    id="re-name"
                    placeholder="e.g., Primary Residence, Rental Property"
                    value={newRealEstate.name}
                    onChange={(e) => setNewRealEstate(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="re-type">Property Type</Label>
                  <Select value={newRealEstate.type} onValueChange={(value: "house" | "condo" | "apartment" | "land" | "commercial" | "other") => setNewRealEstate(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="house">House</SelectItem>
                      <SelectItem value="condo">Condominium</SelectItem>
                      <SelectItem value="apartment">Apartment</SelectItem>
                      <SelectItem value="land">Land</SelectItem>
                      <SelectItem value="commercial">Commercial</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="re-current-value">Current Value</Label>
                  <Input 
                    id="re-current-value"
                    type="number"
                    step="100"
                    placeholder="0"
                    value={newRealEstate.currentValue || ""}
                    onChange={(e) => setNewRealEstate(prev => ({ ...prev, currentValue: parseFloat(e.target.value) || 0 }))}
                  />
                </div>

                <div>
                  <Label htmlFor="re-purchase-price">Purchase Price</Label>
                  <Input 
                    id="re-purchase-price"
                    type="number"
                    step="100"
                    placeholder="0"
                    value={newRealEstate.purchasePrice || ""}
                    onChange={(e) => setNewRealEstate(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))}
                  />
                </div>

                <div>
                  <Label htmlFor="re-purchase-date">Purchase Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                    <Input 
                      id="re-purchase-date"
                      type="date"
                      value={newRealEstate.purchaseDate}
                      onChange={(e) => setNewRealEstate(prev => ({ ...prev, purchaseDate: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="re-address">Address (Optional)</Label>
                  <Input 
                    id="re-address"
                    placeholder="Property address"
                    value={newRealEstate.address}
                    onChange={(e) => setNewRealEstate(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>

                <Button 
                  className="w-full bg-green-500 hover:bg-green-600" 
                  onClick={handleAddRealEstate}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Property
                </Button>
              </CardContent>
            </Card>

            {/* Real Estate Portfolio Display */}
            <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-green-700 dark:text-green-300">Your Real Estate Portfolio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {realEstateAssets.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Home className="w-12 h-12 mx-auto mb-4 text-green-300" />
                      <p>No real estate properties added yet.</p>
                      <p className="text-sm">Add your first property using the form on the left.</p>
                    </div>
                  ) : (
                    realEstateAssets.map((asset) => {
                      const gainLoss = asset.currentValue - asset.purchasePrice;
                      const gainLossPercent = asset.purchasePrice > 0 ? (gainLoss / asset.purchasePrice) * 100 : 0;
                      
                      return (
                        <div key={asset.id} className="flex items-center justify-between py-3 px-4 rounded-lg bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 border border-green-200 dark:border-green-800 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                              <Home className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-green-700 dark:text-green-300">{asset.name}</p>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditingRealEstate(asset)}
                                  className="p-1 h-6 w-6"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </Button>
                              </div>
                              <p className="text-sm text-muted-foreground capitalize">
                                {asset.type} • Purchased: {new Date(asset.purchaseDate).toLocaleDateString()}
                              </p>
                              {asset.address && (
                                <p className="text-xs text-muted-foreground">{asset.address}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-lg">${asset.currentValue.toLocaleString()}</p>
                            <p className="text-xs text-muted-foreground">
                              Purchase price: ${asset.purchasePrice.toLocaleString()}
                            </p>
                            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getChangeBgColor(gainLoss)} ${getChangeColor(gainLoss)}`}>
                              {gainLoss > 0 ? '+' : ''}${gainLoss.toFixed(0)} ({gainLossPercent > 0 ? '+' : ''}{gainLossPercent.toFixed(1)}%)
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="crypto" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Crypto Form */}
            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800">
              <CardHeader>
                <CardTitle className="text-orange-700 dark:text-orange-300">Add Cryptocurrency</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="crypto-symbol">Crypto Symbol</Label>
                  <Input 
                    id="crypto-symbol"
                    placeholder="e.g., BTC, ETH, ADA"
                    value={newCrypto.symbol}
                    onChange={(e) => setNewCrypto(prev => ({ ...prev, symbol: e.target.value.toUpperCase() }))}
                  />
                  {newCrypto.symbol && getCurrentPrice(newCrypto.symbol) > 0 && (
                    <p className="text-xs text-green-600 mt-1">
                      Current price in settings: ${getCurrentPrice(newCrypto.symbol).toFixed(getCurrentPrice(newCrypto.symbol) >= 100 ? 0 : 2)}
                    </p>
                  )}
                  {newCrypto.symbol && getCurrentPrice(newCrypto.symbol) === 0 && (
                    <p className="text-xs text-amber-600 mt-1">
                      No price set in settings for {newCrypto.symbol}. Add it in Settings → Stock Prices.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="crypto-name">Crypto Name (Optional)</Label>
                  <Input 
                    id="crypto-name"
                    placeholder="e.g., Bitcoin, Ethereum"
                    value={newCrypto.name}
                    onChange={(e) => setNewCrypto(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="crypto-amount">Amount</Label>
                  <Input 
                    id="crypto-amount"
                    type="number"
                    step="0.00000001"
                    placeholder="0"
                    value={newCrypto.amount || ""}
                    onChange={(e) => setNewCrypto(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                  />
                </div>

                <div>
                  <Label htmlFor="crypto-purchase-price">Purchase Price per Unit</Label>
                  <Input 
                    id="crypto-purchase-price"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newCrypto.purchasePrice || ""}
                    onChange={(e) => setNewCrypto(prev => ({ ...prev, purchasePrice: parseFloat(e.target.value) || 0 }))}
                  />
                </div>

                <div>
                  <Label htmlFor="crypto-purchase-date">Purchase Date</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                    <Input 
                      id="crypto-purchase-date"
                      type="date"
                      value={newCrypto.purchaseDate}
                      onChange={(e) => setNewCrypto(prev => ({ ...prev, purchaseDate: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                <Button 
                  className="w-full bg-orange-500 hover:bg-orange-600" 
                  onClick={handleAddCrypto}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Crypto
                </Button>
              </CardContent>
            </Card>

            {/* Crypto Portfolio Display */}
            <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
              <CardHeader>
                <div className = "flex items-center justify-between">
                <CardTitle className="text-orange-700 dark:text-orange-300">Your Crypto Portfolio</CardTitle>
                {userCryptoWithPrices.length > 0 && (
        <Button
          variant="destructive"
          size="sm"
          onClick={() => {
            if (window.confirm(`Are you sure you want to delete all ${userCryptoWithPrices.length} crypto assets?`)) {
              userCryptoWithPrices.forEach(crypto => deleteCryptoAsset(crypto.id));
              toast.success('All crypto assets deleted successfully!');
            }
          }}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Delete All
        </Button>
      )}
    </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {userCryptoWithPrices.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Bitcoin className="w-12 h-12 mx-auto mb-4 text-orange-300" />
                      <p>No cryptocurrencies added yet.</p>
                      <p className="text-sm">Add your first crypto using the form on the left.</p>
                    </div>
                  ) : (
                    userCryptoWithPrices.map((asset) => {
                      return (
                        <div key={asset.id} className="flex items-center justify-between py-3 px-4 rounded-lg bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center">
                              <span className="text-sm font-bold text-white">{asset.symbol}</span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-orange-700 dark:text-orange-300">{asset.symbol}</p>
                                {asset.name && <span className="text-sm text-muted-foreground">({asset.name})</span>}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setEditingCrypto(asset)}
                                  className="p-1 h-6 w-6"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </Button>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {asset.amount} {asset.symbol} • Purchased: {new Date(asset.purchaseDate).toLocaleDateString()}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Purchase price: ${asset.purchasePrice.toFixed(2)} per unit
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-lg">${asset.purchaseValue.toLocaleString()}</p>
                            {asset.hasCustomPrice ? (
                              <>
                                <p className="text-xs text-muted-foreground">
                                  Current value: ${asset.currentValue.toLocaleString()}
                                </p>

                                <div className="text-sm">
                      <span className={`font-medium ${asset.totalGainLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {asset.totalGainLoss >= 0 ? '+' : ''}${asset.totalGainLoss.toFixed(2)}
                      </span>
                      {' '}
                      <span className={asset.totalGainLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
                      ({asset.gainLossPercent >= 0 ? '+' : ''}{asset.gainLossPercent.toFixed(2)}%)
                      </span>
                      </div>
                  </>
                ) : (
                  <p className="text-xs text-amber-600">
                    Set price in settings to see performance
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Dynamic Asset Type Tabs */}
        {dynamicAssetTypes.map((type, index) => {
          const colorIndex = index % 5;
          const getColorClasses = (colorIndex: number) => {
            switch (colorIndex) {
              case 0: return {
                title: "text-pink-700 dark:text-pink-300",
                icon: "text-pink-300",
                card: "bg-gradient-to-r from-pink-50 to-blue-50 dark:from-pink-900/20 dark:to-blue-900/20 border border-pink-200 dark:border-pink-800",
                avatar: "bg-gradient-to-br from-pink-400 to-blue-500",
                text: "text-pink-700 dark:text-pink-300"
              };
              case 1: return {
                title: "text-indigo-700 dark:text-indigo-300",
                icon: "text-indigo-300",
                card: "bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 border border-indigo-200 dark:border-indigo-800",
                avatar: "bg-gradient-to-br from-indigo-400 to-blue-500",
                text: "text-indigo-700 dark:text-indigo-300"
              };
              case 2: return {
                title: "text-lime-700 dark:text-lime-300",
                icon: "text-lime-300",
                card: "bg-gradient-to-r from-lime-50 to-blue-50 dark:from-lime-900/20 dark:to-blue-900/20 border border-lime-200 dark:border-lime-800",
                avatar: "bg-gradient-to-br from-lime-400 to-blue-500",
                text: "text-lime-700 dark:text-lime-300"
              };
              case 3: return {
                title: "text-orange-700 dark:text-orange-300",
                icon: "text-orange-300",
                card: "bg-gradient-to-r from-orange-50 to-blue-50 dark:from-orange-900/20 dark:to-blue-900/20 border border-orange-200 dark:border-orange-800",
                avatar: "bg-gradient-to-br from-orange-400 to-blue-500",
                text: "text-orange-700 dark:text-orange-300"
              };
              case 4: return {
                title: "text-teal-700 dark:text-teal-300",
                icon: "text-teal-300",
                card: "bg-gradient-to-r from-teal-50 to-blue-50 dark:from-teal-900/20 dark:to-blue-900/20 border border-teal-200 dark:border-teal-800",
                avatar: "bg-gradient-to-br from-teal-400 to-blue-500",
                text: "text-teal-700 dark:text-teal-300"
              };
              default: return {
                title: "text-blue-700 dark:text-blue-300",
                icon: "text-blue-300",
                card: "bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-900/20 dark:to-blue-900/20 border border-blue-200 dark:border-blue-800",
                avatar: "bg-gradient-to-br from-blue-400 to-blue-500",
                text: "text-blue-700 dark:text-blue-300"
              };
            }
          };
          
          const colors = getColorClasses(colorIndex);
          
          return (
            <TabsContent key={type} value={type} className="space-y-4">
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className={colors.title}>
                    Your {type.charAt(0).toUpperCase() + type.slice(1)} Portfolio
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {dynamicAssets.filter(asset => asset.type === type).length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Coins className={`w-12 h-12 mx-auto mb-4 ${colors.icon}`} />
                        <p>No {type} assets added yet.</p>
                        <p className="text-sm">Use the "Add an Asset" button to add assets to this category.</p>
                      </div>
                    ) : (
                      dynamicAssets
                        .filter(asset => asset.type === type)
                        .map((asset) => {
                          const gainLoss = asset.value - asset.purchasePrice;
                          const gainLossPercent = asset.purchasePrice > 0 ? (gainLoss / asset.purchasePrice) * 100 : 0;
                          
                          return (
                            <div key={asset.id} className={`flex items-center justify-between py-3 px-4 rounded-lg ${colors.card} hover:shadow-md transition-shadow`}>
                              <div className="flex items-center gap-3">
                                <div className={`w-12 h-12 ${colors.avatar} rounded-full flex items-center justify-center`}>
                                  <Coins className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className={`font-semibold ${colors.text}`}>{asset.name}</p>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setEditingDynamic(asset)}
                                      className="p-1 h-6 w-6"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                  <p className="text-sm text-muted-foreground">
                                    Purchased: {new Date(asset.purchaseDate).toLocaleDateString()}
                                  </p>
                                  {asset.description && (
                                    <p className="text-xs text-muted-foreground">{asset.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-lg">${asset.value.toLocaleString()}</p>
                                <p className="text-xs text-muted-foreground">
                                  Purchase price: ${asset.purchasePrice.toLocaleString()}
                                </p>
                                <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getChangeBgColor(gainLoss)} ${getChangeColor(gainLoss)}`}>
                                  {gainLoss > 0 ? '+' : ''}${gainLoss.toFixed(0)} ({gainLossPercent > 0 ? '+' : ''}{gainLossPercent.toFixed(1)}%)
                                </div>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      {/* Edit Stock Dialog */}
      <Dialog open={!!editingStock} onOpenChange={() => setEditingStock(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Stock: {editingStock?.symbol}</DialogTitle>
            <DialogDescription>
              Update your stock information
            </DialogDescription>
          </DialogHeader>
          {editingStock && (
            <div className="space-y-4">
              <div>
                <Label>Investment Account</Label>
                <Select value={editingStock.accountId} onValueChange={(value) => setEditingStock(prev => prev ? { ...prev, accountId: value } : null)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {investmentAccounts.map(account => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} - {account.bank}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Stock Ticker Symbol</Label>
                <Select
                  value={editingStock.symbol}
                  onValueChange={(value) => {
                    if (value !== "no-stocks-configured") {
                      setEditingStock(prev => prev ? { ...prev, symbol: value } : null);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a stock from settings" />
                  </SelectTrigger>
                  <SelectContent>
                    {customStockPrices.length === 0 ? (
                      <SelectItem value="no-stocks-configured" disabled>
                        No stocks configured in Settings
                      </SelectItem>
                    ) : (
                      customStockPrices.map((stock) => (
                        <SelectItem key={stock.id} value={`${stock.exchange}:${stock.symbol}`}>
                          <div className="flex items-center justify-between w-full">
                            <span className="font-medium">{stock.exchange}:{stock.symbol}</span>
                            <span className="text-xs text-muted-foreground ml-2">
                              ${stock.currentPrice.toFixed(stock.currentPrice >= 100 ? 0 : 2)}
                            </span>
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Number of Shares</Label>
                <Input 
                  type="number"
                  step="0.001"
                  value={editingStock.shares}
                  onChange={(e) => setEditingStock(prev => prev ? { ...prev, shares: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Value of Stock</Label>
                <Input 
                  type="text"
                  readOnly
                  value={`${((getCurrentPrice(editingStock.symbol) || 0) * editingStock.shares).toLocaleString()}`}
                  className="bg-muted/50 cursor-not-allowed"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Calculated as: {editingStock.shares} shares × ${getCurrentPrice(editingStock.symbol) > 0 ? (getCurrentPrice(editingStock.symbol) >= 100 ? getCurrentPrice(editingStock.symbol).toFixed(0) : getCurrentPrice(editingStock.symbol).toFixed(2)) : '0.00'} = ${((getCurrentPrice(editingStock.symbol) || 0) * editingStock.shares).toLocaleString()}
                </p>
              </div>
              <div>
                <Label>Purchase Date</Label>
                <Input 
                  type="date"
                  value={editingStock.purchaseDate}
                  onChange={(e) => setEditingStock(prev => prev ? { ...prev, purchaseDate: e.target.value } : null)}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    if (editingStock) {
                      const currentPrice = getCurrentPrice(editingStock.symbol);
                      updateStockAsset(editingStock.id, {
                        ...editingStock,
                        purchasePrice: currentPrice
                      });
                      setEditingStock(null);
                      toast("Stock updated successfully!");
                    }
                  }}
                  className="bg-purple-500 hover:bg-purple-600"
                >
                  Save Changes
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (editingStock) {
                      deleteStockAsset(editingStock.id);
                      setEditingStock(null);
                      toast("Stock deleted successfully!");
                    }
                  }}
                >
                  Delete Stock
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Real Estate Dialog */}
      <Dialog open={!!editingRealEstate} onOpenChange={() => setEditingRealEstate(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Property: {editingRealEstate?.name}</DialogTitle>
            <DialogDescription>
              Update your real estate information
            </DialogDescription>
          </DialogHeader>
          {editingRealEstate && (
            <div className="space-y-4">
              <div>
                <Label>Property Name</Label>
                <Input 
                  value={editingRealEstate.name}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Property Type</Label>
                <Select value={editingRealEstate.type} onValueChange={(value: "house" | "condo" | "apartment" | "land" | "commercial" | "other") => setEditingRealEstate(prev => prev ? { ...prev, type: value } : null)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="house">House</SelectItem>
                    <SelectItem value="condo">Condominium</SelectItem>
                    <SelectItem value="apartment">Apartment</SelectItem>
                    <SelectItem value="land">Land</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Current Value</Label>
                <Input 
                  type="number"
                  step="100"
                  value={editingRealEstate.currentValue}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, currentValue: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Price</Label>
                <Input 
                  type="number"
                  step="100"
                  value={editingRealEstate.purchasePrice}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, purchasePrice: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Date</Label>
                <Input 
                  type="date"
                  value={editingRealEstate.purchaseDate}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, purchaseDate: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Address</Label>
                <Input 
                  value={editingRealEstate.address || ""}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, address: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Input 
                  value={editingRealEstate.notes || ""}
                  onChange={(e) => setEditingRealEstate(prev => prev ? { ...prev, notes: e.target.value } : null)}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    if (editingRealEstate) {
                      updateRealEstateAsset(editingRealEstate.id, editingRealEstate);
                      setEditingRealEstate(null);
                      toast("Property updated successfully!");
                    }
                  }}
                  className="bg-green-500 hover:bg-green-600"
                >
                  Save Changes
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (editingRealEstate) {
                      deleteRealEstateAsset(editingRealEstate.id);
                      setEditingRealEstate(null);
                      toast("Property deleted successfully!");
                    }
                  }}
                >
                  Delete Property
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Crypto Dialog */}
      <Dialog open={!!editingCrypto} onOpenChange={() => setEditingCrypto(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Crypto: {editingCrypto?.symbol}</DialogTitle>
            <DialogDescription>
              Update your cryptocurrency information
            </DialogDescription>
          </DialogHeader>
          {editingCrypto && (
            <div className="space-y-4">
              <div>
                <Label>Crypto Symbol</Label>
                <Input 
                  value={editingCrypto.symbol}
                  onChange={(e) => setEditingCrypto(prev => prev ? { ...prev, symbol: e.target.value.toUpperCase() } : null)}
                />
              </div>
              <div>
                <Label>Crypto Name</Label>
                <Input 
                  value={editingCrypto.name || ""}
                  onChange={(e) => setEditingCrypto(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Amount</Label>
                <Input 
                  type="number"
                  step="0.00000001"
                  value={editingCrypto.amount}
                  onChange={(e) => setEditingCrypto(prev => prev ? { ...prev, amount: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Price per Unit</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={editingCrypto.purchasePrice}
                  onChange={(e) => setEditingCrypto(prev => prev ? { ...prev, purchasePrice: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Date</Label>
                <Input 
                  type="date"
                  value={editingCrypto.purchaseDate}
                  onChange={(e) => setEditingCrypto(prev => prev ? { ...prev, purchaseDate: e.target.value } : null)}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    if (editingCrypto) {
                      updateCryptoAsset(editingCrypto.id, editingCrypto);
                      setEditingCrypto(null);
                      toast("Crypto updated successfully!");
                    }
                  }}
                  className="bg-orange-500 hover:bg-orange-600"
                >
                  Save Changes
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (editingCrypto) {
                      deleteCryptoAsset(editingCrypto.id);
                      setEditingCrypto(null);
                      toast("Crypto deleted successfully!");
                    }
                  }}
                >
                  Delete Crypto
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dynamic Asset Dialog */}
      <Dialog open={!!editingDynamic} onOpenChange={() => setEditingDynamic(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Asset: {editingDynamic?.name}</DialogTitle>
            <DialogDescription>
              Update your asset information
            </DialogDescription>
          </DialogHeader>
          {editingDynamic && (
            <div className="space-y-4">
              <div>
                <Label>Asset Type</Label>
                <Input 
                  value={editingDynamic.type}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, type: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Asset Name</Label>
                <Input 
                  value={editingDynamic.name}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Current Value</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={editingDynamic.value}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, value: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Price</Label>
                <Input 
                  type="number"
                  step="0.01"
                  value={editingDynamic.purchasePrice}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, purchasePrice: parseFloat(e.target.value) || 0 } : null)}
                />
              </div>
              <div>
                <Label>Purchase Date</Label>
                <Input 
                  type="date"
                  value={editingDynamic.purchaseDate}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, purchaseDate: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input 
                  value={editingDynamic.description || ""}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Input 
                  value={editingDynamic.notes || ""}
                  onChange={(e) => setEditingDynamic(prev => prev ? { ...prev, notes: e.target.value } : null)}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    if (editingDynamic) {
                      updateDynamicAsset(editingDynamic.id, editingDynamic);
                      setEditingDynamic(null);
                      toast("Asset updated successfully!");
                    }
                  }}
                  className="bg-blue-500 hover:bg-blue-600"
                >
                  Save Changes
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => {
                    if (editingDynamic) {
                      deleteDynamicAsset(editingDynamic.id);
                      setEditingDynamic(null);
                      toast("Asset deleted successfully!");
                    }
                  }}
                >
                  Delete Asset
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
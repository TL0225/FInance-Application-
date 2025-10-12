import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  DollarSign,
  Eye,
  EyeOff,
  Wallet,
  PiggyBank,
  CreditCard,
  Building,
  TrendingUp,
  Receipt as ReceiptIcon,
  Target,
  Activity,
  Package
} from "lucide-react";
import { useState } from "react";
import { 
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip
} from "recharts";
import { Account, Transaction, User, StockAsset, RealEstateAsset, CryptoAsset, DynamicAsset, Receipt, Goal, InventoryItem } from "../types";

interface SimplifiedDashboardProps {
  accounts: Account[];
  transactions: Transaction[];
  totalBalance: number;
  user: User | null;
  stockAssets: StockAsset[];
  realEstateAssets: RealEstateAsset[];
  cryptoAssets: CryptoAsset[];
  dynamicAssets: DynamicAsset[];
  receipts: Receipt[];
  goals: Goal[];
  inventoryItems: InventoryItem[];
  onNavigate?: (view: string) => void;
}

export function SimplifiedDashboard({ 
  accounts, 
  transactions, 
  totalBalance, 
  user,
  stockAssets,
  realEstateAssets,
  cryptoAssets,
  dynamicAssets,
  receipts,
  goals,
  inventoryItems,
  onNavigate
}: SimplifiedDashboardProps) {
  const [balanceVisible, setBalanceVisible] = useState(true);

  // Calculate total portfolio value from all assets
  const calculateTotalPortfolio = () => {
    const stockValue = stockAssets.reduce((sum, asset) => {
      const currentPrice = asset.currentPrice || asset.purchasePrice;
      return sum + (currentPrice * asset.shares);
    }, 0);
    const realEstateValue = realEstateAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
    const cryptoValue = cryptoAssets.reduce((sum, asset) => {
      // CryptoAsset uses 'amount' instead of quantity and doesn't have currentPrice
      return sum + (asset.purchasePrice * asset.amount);
    }, 0);
    const dynamicValue = dynamicAssets.reduce((sum, asset) => sum + asset.value, 0);
    return stockValue + realEstateValue + cryptoValue + dynamicValue;
  };

  const totalPortfolio = calculateTotalPortfolio();

  // Calculate total receipts value
  const totalReceiptsValue = receipts.reduce((sum, receipt) => sum + receipt.amount, 0);

  // Get top 4 goals by priority (critical > high > medium > low)
  const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
  const topGoals = goals
    .sort((a, b) => {
      const aPriority = priorityOrder[a.calculatedPriority];
      const bPriority = priorityOrder[b.calculatedPriority];
      if (aPriority !== bPriority) {
        return bPriority - aPriority; // Higher priority first
      }
      // If same priority, sort by target date (closer date first)
      return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime();
    })
    .slice(0, 4);

  // Account type distribution
  const accountsByType = accounts.reduce((acc, account) => {
    const type = account.type;
    const balance = account.type === 'credit_card' ? -account.balance : account.balance;
    
    if (!acc[type]) {
      acc[type] = { count: 0, balance: 0 };
    }
    acc[type].count += 1;
    acc[type].balance += balance;
    return acc;
  }, {} as Record<string, { count: number; balance: number }>);

  const pieData = Object.entries(accountsByType)
    .filter(([_, data]) => data.balance > 0)
    .map(([type, data]) => ({
      name: type.replace('_', ' ').split(' ').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' '),
      value: data.balance,
      count: data.count
    }));

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  // Recent transactions (last 5)
  const recentTransactions = transactions
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const getAccountTypeIcon = (type: string) => {
    switch (type) {
      case 'checking':
      case 'savings':
        return Wallet;
      case 'credit_card':
        return CreditCard;
      case 'investment':
        return TrendingUp;
      case 'money_market':
      case 'certificate_of_deposit':
        return PiggyBank;
      default:
        return Building;
    }
  };

  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case 'checking':
        return 'from-blue-500 to-blue-600';
      case 'savings':
        return 'from-green-500 to-green-600';
      case 'credit_card':
        return 'from-red-500 to-red-600';
      case 'investment':
        return 'from-purple-500 to-purple-600';
      case 'money_market':
        return 'from-orange-500 to-orange-600';
      case 'certificate_of_deposit':
        return 'from-indigo-500 to-indigo-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6">
      {/* Header - Consistent Format */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-[24px]">
            Financial Dashboard
          </h1>
          <p className="text-muted-foreground mt-2">
            Welcome back{user ? ` ${user.name}` : ''}! Here's your financial overview.
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => setBalanceVisible(!balanceVisible)}
          className="gap-2 bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
        >
          {balanceVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {balanceVisible ? 'Hide' : 'Show'} Balances
        </Button>
      </div>

      {/* Key Metrics - Total Portfolio, Total Receipts, and Inventory */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card 
          className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('assets')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">
              Total Portfolio
            </CardTitle>
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
              {balanceVisible ? `$${totalBalance.toLocaleString()}` : "••••••"}
            </div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              <Activity className="w-3 h-3 mr-1" />
              Total account balance
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border-l-4 border-l-teal-500 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-950 dark:to-teal-900 cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('receipts')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-teal-700 dark:text-teal-300">
              Total Receipts
            </CardTitle>
            <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
              <ReceiptIcon className="w-4 h-4 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-900 dark:text-teal-100">
              {receipts.length}
            </div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              <Activity className="w-3 h-3 mr-1" />
              Total value: {balanceVisible ? `$${totalReceiptsValue.toLocaleString()}` : "••••••"}
            </div>
          </CardContent>
        </Card>

        <Card 
          className="border-l-4 border-l-emerald-500 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950 dark:to-emerald-900 cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('inventory')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              Inventory Items
            </CardTitle>
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">
              {inventoryItems.length}
            </div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              <Activity className="w-3 h-3 mr-1" />
              {inventoryItems.length > 0 ? 
                `${Object.keys(inventoryItems.reduce((acc, item) => {
                  acc[item.category] = true;
                  return acc;
                }, {} as Record<string, boolean>)).length} categories` : 
                "No items yet"
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Overview */}
        <Card 
          className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('banking')}
        >
          <CardHeader>
            <CardTitle className="text-xl font-bold text-blue-700 dark:text-blue-300">Account Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {accounts.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No accounts added yet. Add your first account in the Banking section.
                </p>
              ) : (
                accounts.map((account) => {
                  const Icon = getAccountTypeIcon(account.type);
                  const colorClass = getAccountTypeColor(account.type);
                  
                  return (
                    <div 
                      key={account.id} 
                      className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-blue-900 border border-border hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorClass} flex items-center justify-center shadow-sm`}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{account.name}</p>
                          <p className="text-sm text-muted-foreground capitalize">
                            {account.type.replace('_', ' ')} • {account.bank}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${account.type === 'credit_card' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                          {balanceVisible ? (
                            account.type === 'credit_card' 
                              ? `-$${Math.abs(account.balance).toLocaleString()}`
                              : `$${account.balance.toLocaleString()}`
                          ) : '••••••'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account Distribution */}
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-green-700 dark:text-green-300">Account Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No account data available for distribution chart.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'Balance']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card 
          className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('banking')}
        >
          <CardHeader>
            <CardTitle className="text-xl font-bold text-orange-700 dark:text-orange-300">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTransactions.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No transactions yet. Add your first transaction in the Banking section.
                </p>
              ) : (
                recentTransactions.map((transaction) => {
                  const account = accounts.find(a => a.id === transaction.accountId);
                  return (
                    <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-slate-50 to-orange-50 dark:from-slate-800 dark:to-orange-900 border border-border">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-8 rounded-full ${transaction.amount >= 0 ? 'bg-green-500' : 'bg-red-500'}`} />
                        <div>
                          <p className="font-medium text-foreground">{transaction.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {account?.name} • {new Date(transaction.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${transaction.amount >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {balanceVisible ? (
                            transaction.amount >= 0 
                              ? `+$${transaction.amount.toLocaleString()}`
                              : `-$${Math.abs(transaction.amount).toLocaleString()}`
                          ) : '••••••'}
                        </p>
                        <Badge variant="secondary" className="text-xs">
                          {transaction.category}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Goals Overview */}
        <Card 
          className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => onNavigate?.('goals')}
        >
          <CardHeader>
            <CardTitle className="text-xl font-bold text-purple-700 dark:text-purple-300">Active Goals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topGoals.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No goals set yet. Create your first goal in the Goals section.
                </p>
              ) : (
                topGoals.map((goal) => {
                  const progress = (goal.currentAmount / goal.targetAmount) * 100;
                  const priorityColor = getPriorityColor(goal.calculatedPriority || goal.priority);
                  
                  return (
                    <div key={goal.id} className="p-3 rounded-lg bg-gradient-to-r from-slate-50 to-purple-50 dark:from-slate-800 dark:to-purple-900 border border-border">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-purple-600" />
                          <span className="font-medium text-foreground">{goal.name}</span>
                        </div>
                        <Badge className={`text-xs ${priorityColor}`}>
                          {goal.calculatedPriority || goal.priority}
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            {balanceVisible ? `$${goal.currentAmount.toLocaleString()}` : '••••••'} 
                            of {balanceVisible ? `$${goal.targetAmount.toLocaleString()}` : '••••••'}
                          </span>
                          <span className="font-medium">{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(progress, 100)}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Target: {new Date(goal.targetDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
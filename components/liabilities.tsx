import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { 
  AlertTriangle, 
  TrendingDown, 
  CreditCard,
  Calendar,
  DollarSign,
  BarChart3,
  Plus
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
  BarChart,
  Bar,
  Tooltip
} from "recharts";

import { Account, Transaction, Due } from "../types";
import { useFinanceStore } from "../store/useFinanceStore";

interface LiabilitiesProps {
  accounts: Account[];
  transactions: Transaction[];
  dues: Due[]; // Connect with dues from Banking
  setCurrentView: (view: string) => void; // For navigation to Banking
}

// Calculate total debt from credit cards
const calculateTotalDebt = (accounts: Account[]): number => {
  return accounts
    .filter(account => account.type === "credit_card")
    .reduce((sum, account) => sum + account.balance, 0);
};

// Calculate debt performance change over time
const calculateDebtChange = (accounts: Account[], transactions: Transaction[]): number => {
  const creditCardTransactions = transactions.filter(t => {
    const account = accounts.find(acc => acc.id === t.accountId);
    return account?.type === "credit_card";
  });

  // Calculate change from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentTransactions = creditCardTransactions.filter(t => 
    new Date(t.date) >= thirtyDaysAgo
  );

  return recentTransactions.reduce((sum, t) => sum + t.amount, 0);
};

// Generate debt trend data from real account data
const generateDebtTrendData = (accounts: Account[], transactions: Transaction[]) => {
  const creditCardAccounts = accounts.filter(acc => acc.type === "credit_card");
  const creditCardTransactions = transactions.filter(t => {
    const account = accounts.find(acc => acc.id === t.accountId);
    return account?.type === "credit_card";
  });

  // Create monthly data for the last 6 months
  const months = [];
  const currentDate = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(currentDate);
    monthDate.setMonth(monthDate.getMonth() - i);
    
    // Calculate debt for this month by simulating account balance progression
    let totalDebt = 0;
    
    creditCardAccounts.forEach(account => {
      // Start with current balance and work backwards
      let monthlyBalance = account.balance;
      
      // Find transactions for months after this month and subtract their effect
      const futureTransactions = creditCardTransactions.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate > monthDate && 
               t.accountId === account.id;
      });
      
      // Reverse the effect of future transactions to get historical balance
      futureTransactions.forEach(transaction => {
        monthlyBalance += transaction.amount; // Reverse credit card logic
      });
      
      totalDebt += Math.max(0, monthlyBalance);
    });
    
    months.push({
      month: monthDate.toLocaleDateString('en-US', { month: 'short' }),
      debt: totalDebt
    });
  }

  // If no real data, show current debt across all months
  if (months.every(m => m.debt === 0)) {
    const currentTotalDebt = calculateTotalDebt(accounts);
    return months.map(m => ({ ...m, debt: currentTotalDebt }));
  }

  return months;
};

// Generate liabilities breakdown including credit cards and dues
const generateLiabilitiesBreakdown = (accounts: Account[], dues: Due[]) => {
  const breakdown = [];
  
  // Add credit card accounts
  const creditCardAccounts = accounts.filter(acc => acc.type === "credit_card");
  creditCardAccounts.forEach((account, index) => {
    breakdown.push({
      name: account.name,
      value: account.balance,
      bank: account.bank,
      type: 'Credit Card',
      color: `hsl(${index * 30}, 70%, 50%)`
    });
  });
  
  // Add unpaid dues
  const unpaidDues = dues.filter(due => !due.isPaid);
  unpaidDues.forEach((due, index) => {
    breakdown.push({
      name: due.personName,
      value: due.amount,
      bank: due.whatFor,
      type: 'Personal Due',
      color: `hsl(${(creditCardAccounts.length + index) * 30 + 180}, 70%, 50%)`
    });
  });
  
  return breakdown;
};

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00'];

export function Liabilities({ accounts, transactions, dues, setCurrentView }: LiabilitiesProps) {
  const { addDue } = useFinanceStore();
  const [isAddDueDialogOpen, setIsAddDueDialogOpen] = useState(false);
  const [newDue, setNewDue] = useState({
    personName: '',
    amount: '',
    whatFor: '',
    notes: '',
    dueDate: ''
  });

  const totalDebt = calculateTotalDebt(accounts);
  const debtChange = calculateDebtChange(accounts, transactions);
  const debtTrendData = generateDebtTrendData(accounts, transactions);
  const liabilitiesBreakdown = generateLiabilitiesBreakdown(accounts, dues);

  const creditCardAccounts = accounts.filter(acc => acc.type === "credit_card");
  
  // Calculate total dues amount
  const totalDuesAmount = dues.reduce((sum, due) => sum + (due.isPaid ? 0 : due.amount), 0);
  const totalLiabilities = totalDebt + totalDuesAmount;

  const handleAddDue = () => {
    // Validate mandatory fields: whatFor and dueDate are mandatory, personName should be "Person", notes is optional
    if (!newDue.whatFor || !newDue.dueDate || !newDue.amount) return;
    
    addDue({
      personName: "Person", // Always set to "Person" as requested
      amount: parseFloat(newDue.amount.replace(/,/g, '')), // Remove commas before parsing
      whatFor: newDue.whatFor,
      notes: newDue.notes,
      date: new Date().toISOString(),
      isPaid: false,
      dueDate: newDue.dueDate
    });

    setNewDue({
      personName: '',
      amount: '',
      whatFor: '',
      notes: '',
      dueDate: ''
    });
    setIsAddDueDialogOpen(false);
  };

  // Format amount with commas
  const formatAmountWithCommas = (value: string) => {
    // Remove any non-digit characters except decimal point
    const numbers = value.replace(/[^\d.]/g, '');
    // Add commas
    const parts = numbers.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-red-50 dark:from-slate-900 dark:to-red-900 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent text-[24px]">Liabilities Overview</h1>
          <p className="text-muted-foreground mt-2">Track your debts and liability management</p>
        </div>
        <Dialog open={isAddDueDialogOpen} onOpenChange={setIsAddDueDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Personal Due
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Personal Due</DialogTitle>
              <DialogDescription>
                Add a new personal debt or money you owe to someone.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="personName">Person/Company Name</Label>
                <Input
                  id="personName"
                  value={newDue.personName}
                  onChange={(e) => setNewDue({ ...newDue, personName: e.target.value })}
                  placeholder="Enter name"
                />
              </div>
              <div>
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  value={newDue.amount}
                  onChange={(e) => setNewDue({ ...newDue, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="whatFor">What For</Label>
                <Input
                  id="whatFor"
                  value={newDue.whatFor}
                  onChange={(e) => setNewDue({ ...newDue, whatFor: e.target.value })}
                  placeholder="Purpose of debt"
                />
              </div>
              <div>
                <Label htmlFor="dueDate">Due Date (Optional)</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={newDue.dueDate}
                  onChange={(e) => setNewDue({ ...newDue, dueDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={newDue.notes}
                  onChange={(e) => setNewDue({ ...newDue, notes: e.target.value })}
                  placeholder="Additional notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDueDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddDue}>
                Add Due
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-700 dark:text-red-300">Total Liabilities</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              ${totalLiabilities.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Credit cards + Personal dues
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300">Credit Cards</CardTitle>
            <CreditCard className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {creditCardAccounts.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Active credit accounts
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-700 dark:text-red-300">Avg. Balance</CardTitle>
            <BarChart3 className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              ${creditCardAccounts.length > 0 ? (totalDebt / creditCardAccounts.length).toLocaleString() : '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Per credit card
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300">Personal Dues</CardTitle>
            <DollarSign className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              ${totalDuesAmount.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Unpaid personal debt
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Debt Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-red-700 dark:text-red-300">Value of Debt</CardTitle>
            <div className="flex items-center space-x-2">
              {['1W', '1M', '3M', 'YTD', '1Y'].map((period) => (
                <Button key={period} variant="ghost" size="sm" className="h-6 px-2 text-xs">
                  {period}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={debtTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="month" 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickFormatter={(value) => `${value}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value: number) => [`${value.toLocaleString()}`, 'Debt']} 
                />
                <Line 
                  type="monotone" 
                  dataKey="debt" 
                  stroke="#dc2626" 
                  strokeWidth={2}
                  dot={{ fill: '#dc2626', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-red-700 dark:text-red-300">Debt Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {liabilitiesBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={liabilitiesBreakdown}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {liabilitiesBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => [`${value.toLocaleString()}`, 'Balance']} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                <div className="text-center">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No credit card debt found</p>
                  <p className="text-sm">Great job on staying debt-free!</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Credit Card Accounts List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-red-700 dark:text-red-300">Credit Card Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            {creditCardAccounts.length > 0 ? (
              <div className="space-y-4">
                {creditCardAccounts.map((account) => (
                  <div 
                    key={account.id} 
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 rounded-lg border border-red-200 dark:border-red-800 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setCurrentView('banking')}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-medium text-red-900 dark:text-red-100">{account.name}</h3>
                        <p className="text-sm text-red-700 dark:text-red-300">{account.bank}</p>
                        {account.accountNumber && (
                          <p className="text-xs text-muted-foreground">
                            ****{account.accountNumber.slice(-4)}
                          </p>
                        )}
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          Click to manage in Banking →
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-red-600 dark:text-red-400">
                        ${account.balance.toLocaleString()}
                      </div>
                      <Badge variant="destructive" className="text-xs">
                        DEBT
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No Credit Card Debt</h3>
                <p>You don't have any credit card accounts with outstanding balances.</p>
                <p className="text-sm mt-1">Keep up the great financial management!</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Personal Dues List */}
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-purple-700 dark:text-purple-300">Personal Dues</CardTitle>
          </CardHeader>
          <CardContent>
            {dues && dues.length > 0 ? (
              <div className="space-y-4">
                {dues.filter(due => !due.isPaid).map((due) => (
                  <div 
                    key={due.id} 
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg border border-purple-200 dark:border-purple-800 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setCurrentView('banking')}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-medium text-purple-900 dark:text-purple-100">{due.personName}</h3>
                        <p className="text-sm text-purple-700 dark:text-purple-300">{due.whatFor}</p>
                        {due.dueDate && (
                          <p className="text-xs text-muted-foreground">
                            Due: {new Date(due.dueDate).toLocaleDateString()}
                          </p>
                        )}
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          Click to manage in Banking →
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-purple-600 dark:text-purple-400">
                        ${due.amount.toLocaleString()}
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        DUE
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No Personal Dues</h3>
                <p>You don't have any outstanding personal debts.</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => setCurrentView('banking')}
                >
                  Manage in Banking
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
import { useState } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Switch } from "./ui/switch";
import { SUPPORTED_BROKERAGES } from "../types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "./ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar as CalendarComponent } from "./ui/calendar";
import { StoreIcon } from "./store-icon-detector";
import { DuesSection } from "./dues-section";
import { toast } from "sonner";
import { 
  CreditCard, 
  Building2, 
  Plus,
  Filter,
  Search,
  Upload,
  X,
  FileText,
  Calendar,
  MapPin,
  Edit,
  Trash2,
  ExternalLink,
  Copy,
  GripVertical
} from "lucide-react";

import { Account, Transaction, Due, DueFile, INVESTMENT_SUBTYPES } from "../types";

interface BankingProps {
  accounts: Account[];
  transactions: Transaction[];
  dues: Due[];
  dueFiles: DueFile[];
  addAccount: (account: Omit<Account, "id">) => void;
  addTransaction: (transaction: Omit<Transaction, "id">) => void;
  updateTransaction: (transactionId: string, updatedTransaction: Partial<Transaction>) => void;
  deleteTransaction: (transactionId: string) => void;
  updateAccount: (accountId: string, updatedAccount: Partial<Account>) => void;
  deleteAccount: (accountId: string) => boolean;
  addDue: (due: Omit<Due, "id" | "createdDate" | "attachments">) => void;
  updateDue: (dueId: string, updatedDue: Partial<Due>) => void;
  deleteDue: (dueId: string) => void;
  addDueFile: (file: Omit<DueFile, "id" | "uploadDate">) => void;
  deleteDueFile: (fileId: string) => void;
}

const transactionCategories = [
  "Income",
  "Groceries", 
  "Restaurants & Dining",
  "Transportation",
  "Gas & Fuel",
  "Shopping",
  "Entertainment",
  "Bills & Utilities",
  "Healthcare",
  "Education",
  "Travel",
  "Home & Garden",
  "Personal Care",
  "Gifts & Donations",
  "Investment",
  "Other"
];

const billCategories = [
  "Bill",
  "Rent/Mortgage",
  "Utilities",
  "Internet",
  "Phone", 
  "Insurance",
  "Credit Card",
  "Loan Payment",
  "Subscription",
  "Tax Payment",
  "Other"
];

// Utility function to mask account/card numbers (show only last 4 digits)
const maskAccountNumber = (accountNumber: string | undefined, accountType: string): string => {
  if (!accountNumber) return "";
  
  if (accountNumber.length <= 4) return accountNumber;
  
  const lastFour = accountNumber.slice(-4);
  if (accountType === "credit_card") {
    return `•••• •••• •••• ${lastFour}`;
  } else {
    return `•••••${lastFour}`;
  }
};

export function Banking({ accounts, transactions, dues, dueFiles, addAccount, addTransaction, updateTransaction, deleteTransaction, updateAccount, deleteAccount, addDue, updateDue, deleteDue, addDueFile, deleteDueFile }: BankingProps) {
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [showEditTransaction, setShowEditTransaction] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showEditAccount, setShowEditAccount] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [currentAccountTab, setCurrentAccountTab] = useState<string>("all");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [showEditCustomCategoryInput, setShowEditCustomCategoryInput] = useState(false);
  const [editCustomCategoryInput, setEditCustomCategoryInput] = useState("");
  const [accountOrder, setAccountOrder] = useState<string[]>(accounts.map(a => a.id));
  
  // Drag and drop state
  const [draggedAccountId, setDraggedAccountId] = useState<string | null>(null);
  const [dragOverAccountId, setDragOverAccountId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // Date editing state
  const [editingDateTransactionId, setEditingDateTransactionId] = useState<string | null>(null);

  // Add Account Form State
  const [newAccount, setNewAccount] = useState({
    name: "",
    type: "checking" as Account["type"],
    investmentSubtype: undefined,
    balance: 0,
    bank: "",
    routingNumber: "",
    accountNumber: "",
    websiteUrl: "",
    apy: 0,
    createdDate: new Date().toISOString().split('T')[0]
  });

  // Add Transaction/Bill Form State  
  const [transactionType, setTransactionType] = useState<"transaction" | "bill">("transaction");
  const [newTransaction, setNewTransaction] = useState({
    accountId: "",
    description: "",
    amount: 0,
    category: "",
    location: "",
    date: new Date().toISOString().split('T')[0],
    receipt: null as string | null,
    receiptName: "",
    isRecurring: false,
    recurringFrequency: "monthly" as "weekly" | "monthly" | "yearly",
    dueDate: ""
  });

  // Update account order when accounts change
  useState(() => {
    const newAccountIds = accounts.map(a => a.id);
    const updatedOrder = accountOrder.filter(id => newAccountIds.includes(id));
    const missingIds = newAccountIds.filter(id => !accountOrder.includes(id));
    setAccountOrder([...updatedOrder, ...missingIds]);
  });

  const filteredTransactions = transactions
    .filter(t => t.type === "transaction" || (t.type === "bill" && t.category === "Bill"))
    .filter(t => {
      if (currentAccountTab === "all") return true;
      if (currentAccountTab === "bills") return t.type === "bill";
      return t.accountId === currentAccountTab;
    })
    .filter(t => filterCategory === "all" || t.category.toLowerCase() === filterCategory.toLowerCase())
    .filter(t => {
      if (!searchTerm.trim()) return true;
      
      const keywords = searchTerm.toLowerCase().split(',').map(k => k.trim()).filter(k => k);
      const searchableText = `${t.description} ${t.location || ""} ${accounts.find(acc => acc.id === t.accountId)?.name || ""}`.toLowerCase();
      
      return keywords.some(keyword => searchableText.includes(keyword));
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredBills = transactions
    .filter(t => t.type === "bill")
    .filter(t => {
      if (currentAccountTab === "all" || currentAccountTab === "bills") return true;
      return t.accountId === currentAccountTab;
    })
    .filter(t => filterCategory === "all" || t.category.toLowerCase() === filterCategory.toLowerCase())
    .filter(t => {
      if (!searchTerm.trim()) return true;
      
      const keywords = searchTerm.toLowerCase().split(',').map(k => k.trim()).filter(k => k);
      const searchableText = `${t.description} ${t.location || ""} ${accounts.find(acc => acc.id === t.accountId)?.name || ""}`.toLowerCase();
      
      return keywords.some(keyword => searchableText.includes(keyword));
    })
    .sort((a, b) => new Date(a.dueDate || a.date).getTime() - new Date(b.dueDate || b.date).getTime());

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "scheduled": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getBillStatus = (bill: Transaction) => {
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    const dueDate = new Date(bill.dueDate || bill.date);
    dueDate.setHours(0, 0, 0, 0);
    
    if (bill.type === "bill" && dueDate < currentDate) {
      return "completed";
    }
    return bill.status;
  };

  const handleDragStart = (e: React.DragEvent, accountId: string) => {
    e.dataTransfer.setData("text/plain", accountId);
    setDraggedAccountId(accountId);
    setIsDragging(true);
    
    // Create a custom drag image
    const account = accounts.find(a => a.id === accountId);
    if (account) {
      const dragImage = document.createElement('div');
      dragImage.className = 'p-3 rounded-lg border bg-card shadow-lg';
      dragImage.style.position = 'absolute';
      dragImage.style.top = '-1000px';
      dragImage.innerHTML = `
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
            <span class="text-xs font-medium">${account.type.charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <h4 class="font-medium text-sm">${account.name}</h4>
            <div class="text-xs text-muted-foreground">${account.bank}</div>
          </div>
        </div>
      `;
      document.body.appendChild(dragImage);
      e.dataTransfer.setDragImage(dragImage, 50, 25);
      setTimeout(() => document.body.removeChild(dragImage), 0);
    }
  };

  const handleDragOver = (e: React.DragEvent, accountId: string) => {
    e.preventDefault();
    setDragOverAccountId(accountId);
  };

  const handleDragLeave = () => {
    setDragOverAccountId(null);
  };

  const handleDrop = (e: React.DragEvent, targetAccountId: string) => {
    e.preventDefault();
    const draggedAccountId = e.dataTransfer.getData("text/plain");
    
    if (draggedAccountId !== targetAccountId) {
      const newOrder = [...accountOrder];
      const draggedIndex = newOrder.indexOf(draggedAccountId);
      const targetIndex = newOrder.indexOf(targetAccountId);
      
      // Remove dragged item and insert at target position
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedAccountId);
      
      setAccountOrder(newOrder);
    }
    
    // Reset drag state
    setDraggedAccountId(null);
    setDragOverAccountId(null);
    setIsDragging(false);
  };

  const handleDragEnd = () => {
    setDraggedAccountId(null);
    setDragOverAccountId(null);
    setIsDragging(false);
  };

  const orderedAccounts = accountOrder
    .map(id => accounts.find(acc => acc.id === id))
    .filter(Boolean) as Account[];

  // Handle date change for transactions
  const handleDateChange = (transactionId: string, newDate: Date) => {
    const dateString = format(newDate, 'yyyy-MM-dd');
    updateTransaction(transactionId, { date: dateString });
    setEditingDateTransactionId(null);
    toast("Transaction date updated successfully!");
  };

  // Account type configuration
  const accountTypes = [
    { value: "checking", label: "Checking" },
    { value: "savings", label: "Savings" },
    { value: "money_market", label: "Money Market" },
    { value: "certificate_of_deposit", label: "Certificate of Deposit" },
    { value: "credit_card", label: "Credit Card" },
    { value: "investment", label: "Investment" }
  ] as const;

  // Group accounts by type
  const groupedAccounts = accountTypes.reduce((groups, type) => {
    const typeAccounts = orderedAccounts.filter(account => account.type === type.value);
    if (typeAccounts.length > 0) {
      groups[type.value] = {
        label: type.label,
        accounts: typeAccounts
      };
    }
    return groups;
  }, {} as Record<string, { label: string; accounts: Account[] }>);

  // Calculate total balance (credit cards reduce total)
  const totalAccountsBalance = orderedAccounts.reduce((sum, account) => {
    if (account.type === "credit_card") {
      return sum - account.balance; // Credit card balances reduce total
    }
    return sum + account.balance; // All other account types (including investment) add to total
  }, 0);

  // Other handler functions remain the same as before...
  const handleAddAccount = () => {
    if (newAccount.name.trim() && newAccount.type && newAccount.bank.trim()) {
      addAccount(newAccount);
      setNewAccount({
        name: "",
        type: "checking",
        balance: 0,
        bank: "",
        routingNumber: "",
        accountNumber: "",
        websiteUrl: "",
        apy: 0,
        createdDate: new Date().toISOString().split('T')[0]
      });
      setShowAddAccount(false);
      toast("Account added successfully!");
    } else {
      toast("Please fill in all required fields");
    }
  };

  const handleAddTransaction = () => {
    if (newTransaction.accountId && newTransaction.description.trim() && newTransaction.amount && newTransaction.category && newTransaction.date && newTransaction.location.trim()) {
      const transactionData: Omit<Transaction, "id"> = {
        ...newTransaction,
        type: transactionType,
        status: transactionType === "bill" && newTransaction.dueDate ? "scheduled" : "completed",
        amount: transactionType === "transaction" 
          ? (newTransaction.category === "Income" ? Math.abs(newTransaction.amount) : -Math.abs(newTransaction.amount))
          : -Math.abs(newTransaction.amount)
      };
      
      addTransaction(transactionData);
      setNewTransaction({
        accountId: "",
        description: "",
        amount: 0,
        category: "",
        location: "",
        date: new Date().toISOString().split('T')[0],
        receipt: null,
        receiptName: "",
        isRecurring: false,
        recurringFrequency: "monthly",
        dueDate: ""
      });
      setShowAddTransaction(false);
      toast("Transaction added successfully!");
    } else {
      toast("Please fill in all required fields");
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-green-50 dark:from-slate-900 dark:to-green-900 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent text-[24px] font-bold">Banking</h1>
          <p className="text-muted-foreground">Manage your accounts and transactions</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showAddAccount} onOpenChange={setShowAddAccount}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Account</DialogTitle>
                <DialogDescription>
                  Create a new bank account to track your finances.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="account-name">Account Name <span className="text-red-500">*</span></Label>
                  <Input 
                    id="account-name" 
                    placeholder="e.g., Main Checking"
                    value={newAccount.name}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="account-type">Account Type <span className="text-red-500">*</span></Label>
                  <Select value={newAccount.type} onValueChange={(value: Account["type"]) => setNewAccount(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking</SelectItem>
                      <SelectItem value="savings">Savings</SelectItem>
                      <SelectItem value="money_market">Money Market</SelectItem>
                      <SelectItem value="certificate_of_deposit">Certificate of Deposit</SelectItem>
                      <SelectItem value="credit_card">Credit Card</SelectItem>
                      <SelectItem value="investment">Investment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {newAccount.type === 'investment' && (
  <div>
    <Label htmlFor="investment-subtype">Investment Account Type <span className="text-red-500">*</span></Label>
    <Select
      value={newAccount.investmentSubtype}
      onValueChange={(value) => setNewAccount(prev => ({ ...prev, investmentSubtype: value }))}
    >
      <SelectTrigger id="investment-subtype">
        <SelectValue placeholder="Select investment type" />
      </SelectTrigger>
      <SelectContent className="max-h-[300px]">
        {INVESTMENT_SUBTYPES.map((type) => (
          <SelectItem key={type} value={type}>
            {type}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    <p className="text-xs text-muted-foreground mt-1">
      Select the specific type of investment account
    </p>
  </div>
)}

                <div>
  <Label htmlFor="bank-name">
    {newAccount.type === 'investment' ? 'Brokerage Institution' : 'Bank/Institution'} 
    <span className="text-red-500">*</span>
  </Label>
  
  {newAccount.type === 'investment' ? (
    // Dropdown for investment accounts
    <Select
      value={newAccount.bank}
      onValueChange={(value) => {
        if (value === 'Other') {
          // Allow manual entry for "Other"
          setNewAccount(prev => ({ ...prev, bank: '', brokerage: 'Other' }));
        } else {
          setNewAccount(prev => ({ ...prev, bank: value, brokerage: value }));
        }
      }}
    >
      <SelectTrigger id="bank-name">
        <SelectValue placeholder="Select brokerage" />
      </SelectTrigger>
      <SelectContent>
        {SUPPORTED_BROKERAGES.map((brokerage) => (
          <SelectItem key={brokerage} value={brokerage}>
            {brokerage}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    // Text input for non-investment accounts
    <Input 
      id="bank-name" 
      placeholder="e.g., Chase Bank or Personal Account"
      value={newAccount.bank}
      onChange={(e) => setNewAccount(prev => ({ ...prev, bank: e.target.value }))}
    />
  )}
</div>







                <div>
                  <Label htmlFor="initial-balance">Initial Balance <span className="text-red-500">*</span></Label>
                  <Input 
                    id="initial-balance" 
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    value={newAccount.balance || ""}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, balance: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="account-number">
                    {newAccount.type === "credit_card" ? "Credit Card Number" : "Account Number"} (Optional)
                  </Label>
                  <Input 
                    id="account-number" 
                    placeholder={newAccount.type === "credit_card" ? "e.g., 4532123456789012" : "e.g., 123456789"}
                    value={newAccount.accountNumber}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, accountNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="website-url">Bank Website (Optional)</Label>
                  <Input 
                    id="website-url" 
                    placeholder="e.g., https://chase.com"
                    value={newAccount.websiteUrl}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, websiteUrl: e.target.value }))}
                  />
                </div>
                <Button 
                  className="w-full" 
                  onClick={handleAddAccount}
                >
                  Add Account
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showAddTransaction} onOpenChange={setShowAddTransaction}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Transaction / Bill
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Transaction or Bill</DialogTitle>
                <DialogDescription>
                  Record a new transaction or upcoming bill for one of your accounts.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6">
                <div>
                  <Label>Type</Label>
                  <RadioGroup value={transactionType} onValueChange={(value: "transaction" | "bill") => setTransactionType(value)}>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div 
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          transactionType === "transaction" 
                            ? "border-primary bg-primary/5" 
                            : "border-muted bg-muted/20 opacity-60"
                        }`}
                        onClick={() => setTransactionType("transaction")}
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="transaction" id="transaction" />
                          <Label htmlFor="transaction" className="cursor-pointer">Transaction (Completed)</Label>
                        </div>
                      </div>
                      <div 
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          transactionType === "bill" 
                            ? "border-primary bg-primary/5" 
                            : "border-muted bg-muted/20 opacity-60"
                        }`}
                        onClick={() => setTransactionType("bill")}
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="bill" id="bill" />
                          <Label htmlFor="bill" className="cursor-pointer">Bill (Upcoming/Recurring)</Label>
                        </div>
                      </div>
                    </div>
                  </RadioGroup>
                </div>

                <div>
                  <Label htmlFor="account">Account <span className="text-red-500">*</span></Label>
                  <Select value={newTransaction.accountId} onValueChange={(value) => setNewTransaction(prev => ({ ...prev, accountId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map(account => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.name} - {account.bank} - ${account.balance.toLocaleString()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
                  <Input 
                    id="description" 
                    placeholder="e.g., Grocery Store, Salary, Electric Bill"
                    value={newTransaction.description}
                    onChange={(e) => setNewTransaction(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="amount">Amount ($) <span className="text-red-500">*</span></Label>
                    <Input 
                      id="amount" 
                      type="number" 
                      step="0.01"
                      placeholder="0.00"
                      value={newTransaction.amount || ""}
                      onChange={(e) => setNewTransaction(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Category <span className="text-red-500">*</span></Label>
                    <Select 
                      value={newTransaction.category} 
                      onValueChange={(value) => {
                        if (value === "Other") {
                          setShowCustomCategoryInput(true);
                          setCustomCategoryInput("");
                        } else {
                          setShowCustomCategoryInput(false);
                          setNewTransaction(prev => ({ ...prev, category: value }));
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {(transactionType === "transaction" ? transactionCategories : billCategories).map(category => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                        {customCategories.map(category => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {showCustomCategoryInput && (
                  <div className="space-y-2">
                    <Input
                      placeholder="Enter custom category name"
                      value={customCategoryInput}
                      onChange={(e) => setCustomCategoryInput(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (customCategoryInput.trim()) {
                            const newCategory = customCategoryInput.trim();
                            setCustomCategories(prev => [...prev, newCategory]);
                            setNewTransaction(prev => ({ ...prev, category: newCategory }));
                            setShowCustomCategoryInput(false);
                            setCustomCategoryInput("");
                          }
                        }}
                      >
                        Add Category
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowCustomCategoryInput(false);
                          setCustomCategoryInput("");
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="location">Location/Store/Website <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      id="location" 
                      placeholder="e.g., Whole Foods, amazon.com, Shell Gas Station"
                      value={newTransaction.location}
                      onChange={(e) => setNewTransaction(prev => ({ ...prev, location: e.target.value }))}
                      className="pl-10"
                    />
                  </div>
                </div>

                {transactionType === "bill" ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="date">Bill Date <span className="text-red-500">*</span></Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                        <Input 
                          id="date" 
                          type="date"
                          value={newTransaction.date}
                          onChange={(e) => setNewTransaction(prev => ({ ...prev, date: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="due-date">Due Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                        <Input 
                          id="due-date" 
                          type="date"
                          value={newTransaction.dueDate}
                          onChange={(e) => setNewTransaction(prev => ({ ...prev, dueDate: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="date">Transaction Date <span className="text-red-500">*</span></Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                      <Input 
                        id="date" 
                        type="date"
                        value={newTransaction.date}
                        onChange={(e) => setNewTransaction(prev => ({ ...prev, date: e.target.value }))}
                        className="pl-10"
                      />
                    </div>
                  </div>
                )}

                {transactionType === "bill" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="status">Status</Label>
                      <Select 
                        value="scheduled"
                        onValueChange={() => {}}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="frequency">Frequency</Label>
                      <Select 
                        value={newTransaction.isRecurring ? (newTransaction.recurringFrequency || "monthly") : "none"}
                        onValueChange={(value) => {
                          if (value === "none") {
                            setNewTransaction(prev => ({ ...prev, isRecurring: false, recurringFrequency: "monthly" }));
                          } else {
                            setNewTransaction(prev => ({ 
                              ...prev, 
                              isRecurring: true, 
                              recurringFrequency: value as "weekly" | "monthly" | "yearly" 
                            }));
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">One-time</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                <Button className="w-full" onClick={handleAddTransaction}>
                  Add {transactionType === "transaction" ? "Transaction" : "Bill"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - Accounts and Bills */}
        <div className="lg:col-span-3 space-y-4">
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-green-200 dark:border-green-800">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-green-700 dark:text-green-300">Accounts</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={() => setShowAddAccount(true)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <div className={`font-semibold ${totalAccountsBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${Math.abs(totalAccountsBalance).toLocaleString()}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Tabs value={currentAccountTab} onValueChange={setCurrentAccountTab} className="w-full">
                <TabsList className="grid w-full grid-cols-1">
                  <TabsTrigger value="all">All Accounts</TabsTrigger>
                </TabsList>
                <TabsContent value="all" className="space-y-4 mt-4">
                  {Object.entries(groupedAccounts).map(([type, group]) => (
                    <div key={type} className="space-y-3">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h3 className="font-medium text-sm text-muted-foreground">{group.label}</h3>
                        <div className={`text-sm font-medium ${
                          type === 'credit_card' 
                            ? group.accounts.reduce((sum, acc) => sum + acc.balance, 0) > 0 ? 'text-red-600' : 'text-green-600'
                            : 'text-green-600'
                        }`}>
                          ${group.accounts.reduce((sum, acc) => sum + acc.balance, 0).toLocaleString()}
                        </div>
                      </div>
                      
                      {group.accounts.map((account, index) => {
                        const isFirstInGroup = index === 0;
                        const accountIndex = orderedAccounts.indexOf(account);
                        
                        return (
                          <div key={`${account.id}-container`}>
                            {/* Drop zone before the current account */}
                            {isDragging && isFirstInGroup && (
                              <div 
                                className={`h-2 rounded-md transition-all mb-2 ${
                                  dragOverAccountId === account.id ? 'bg-primary/20 border-2 border-dashed border-primary' : 'bg-transparent'
                                }`}
                                onDragOver={(e) => handleDragOver(e, account.id)}
                                onDrop={(e) => handleDrop(e, account.id)}
                              />
                            )}
                            
                            <div
                              key={account.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, account.id)}
                              onDragOver={(e) => handleDragOver(e, account.id)}
                              onDragLeave={handleDragLeave}
                              onDrop={(e) => handleDrop(e, account.id)}
                              onDragEnd={handleDragEnd}
                              className={`p-3 rounded-lg border bg-card cursor-move hover:shadow-md transition-all ${
                                draggedAccountId === account.id ? 'opacity-50 scale-95' : ''
                              } ${
                                dragOverAccountId === account.id && draggedAccountId !== account.id 
                                  ? 'border-primary/50 bg-primary/5 ring-2 ring-primary/20' 
                                  : ''
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2 flex-1">
                                  <GripVertical className="w-4 h-4 text-muted-foreground" />
                                  <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                      <h4 className="font-medium">
                                        {account.name} - {account.websiteUrl ? (
                                          <a
                                            href={account.websiteUrl.startsWith('http') ? account.websiteUrl : `https://${account.websiteUrl}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hover:text-primary hover:underline"
                                          >
                                            {account.bank}
                                          </a>
                                        ) : (
                                          <span>{account.bank}</span>
                                        )}
                                      </h4>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 w-6 p-0"
                                        onClick={() => {
                                          setEditingAccount(account);
                                          setShowEditAccount(true);
                                        }}
                                      >
                                        <Edit className="w-3 h-3" />
                                      </Button>
                                    </div>

                                    {account.accountNumber && (
                                      <div className="text-xs text-muted-foreground">
                                        {maskAccountNumber(account.accountNumber, account.type)}
                                      </div>
                                    )}
                                    <div className={`text-lg font-semibold ${
                                      type === 'credit_card' && account.balance > 0 ? 'text-red-600' : 'text-green-600'
                                    }`}>
                                      ${account.balance.toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          
                            {/* Drop zone after the current account */}
                            {isDragging && (
                              <div 
                                className={`h-2 rounded-md transition-all mt-2 ${
                                  dragOverAccountId === account.id ? 'bg-primary/20 border-2 border-dashed border-primary' : 'bg-transparent'
                                }`}
                                onDragOver={(e) => handleDragOver(e, account.id)}
                                onDrop={(e) => handleDrop(e, account.id)}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          {/* Dues Section */}
          <DuesSection
            dues={dues}
            dueFiles={dueFiles}
            addDue={addDue}
            updateDue={updateDue}
            deleteDue={deleteDue}
            addDueFile={addDueFile}
            deleteDueFile={deleteDueFile}
          />
        </div>

        {/* Right Column - Transactions */}
        <div className="lg:col-span-9 space-y-6">
          {/* Filter and Search */}
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {[...new Set([...transactionCategories, ...billCategories, ...customCategories])]
                    .filter(category => category !== "Other")
                    .map(category => (
                      <SelectItem key={category} value={category.toLowerCase()}>{category}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Transactions List */}
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <CardTitle className="text-green-700 dark:text-green-300">
                  {currentAccountTab === "all" ? "All Transactions" : 
                   orderedAccounts.find(a => a.id === currentAccountTab)?.name || "Transactions"}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant={currentAccountTab === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentAccountTab("all")}
                  >
                    All Transactions
                  </Button>
                  {orderedAccounts
                    .filter(account => transactions.some(t => t.accountId === account.id))
                    .map(account => (
                      <Button
                        key={account.id}
                        variant={currentAccountTab === account.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentAccountTab(account.id)}
                      >
                        {account.name} - {account.bank}
                      </Button>
                    ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-blue-900 border border-border hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        transaction.amount > 0 
                          ? 'bg-gradient-to-br from-green-400 to-green-500' 
                          : 'bg-gradient-to-br from-red-400 to-red-500'
                      }`}>
                        <StoreIcon storeName={transaction.location || ""} />
                      </div>
                      <div>
                        <h3 className="font-medium">{transaction.description}</h3>
                        <div className="text-sm text-muted-foreground flex items-center gap-1">
                          <Popover 
                            open={editingDateTransactionId === transaction.id}
                            onOpenChange={(open) => setEditingDateTransactionId(open ? transaction.id : null)}
                          >
                            <PopoverTrigger asChild>
                              <button className="hover:text-primary hover:underline cursor-pointer">
                                {transaction.date ? format(new Date(transaction.date), 'MMM dd, yyyy') : 'No date'}
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <CalendarComponent
                                mode="single"
                                selected={transaction.date ? new Date(transaction.date) : undefined}
                                onSelect={(date) => {
                                  if (date) {
                                    handleDateChange(transaction.id, date);
                                  }
                                }}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          {accounts.find(a => a.id === transaction.accountId)?.name && <span>•</span>}
                          {accounts.find(a => a.id === transaction.accountId)?.name && (
                            <span>{accounts.find(a => a.id === transaction.accountId)?.name}</span>
                          )}
                          {transaction.location && accounts.find(a => a.id === transaction.accountId)?.name && <span>•</span>}
                          {transaction.location && (
                            <span>{transaction.location}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className={`font-semibold ${transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.amount >= 0 ? '+' : ''}${Math.abs(transaction.amount).toFixed(2)}
                        </div>
                        <div className="flex items-center gap-2 mt-1 justify-end">
                          <Badge variant="secondary" className="text-xs">{transaction.category}</Badge>
                          <Badge className={`text-xs ${getStatusColor(transaction.type === "bill" ? getBillStatus(transaction) : transaction.status)}`}>
                            {transaction.type === "bill" ? getBillStatus(transaction) : transaction.status}
                          </Badge>
                          {transaction.type === "bill" && <Badge variant="outline" className="text-xs">Bill</Badge>}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingTransaction(transaction);
                          setShowEditTransaction(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                
                {filteredTransactions.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No transactions found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Transaction Dialog */}
      <Dialog open={showEditTransaction} onOpenChange={setShowEditTransaction}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit {editingTransaction?.type === "transaction" ? "Transaction" : "Bill"}</DialogTitle>
            <DialogDescription>
              Update the details of this {editingTransaction?.type === "transaction" ? "transaction" : "bill"}.
            </DialogDescription>
          </DialogHeader>
          {editingTransaction && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-description">Description <span className="text-red-500">*</span></Label>
                <Input 
                  id="edit-description" 
                  value={editingTransaction.description}
                  onChange={(e) => setEditingTransaction(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-amount">Amount ($) <span className="text-red-500">*</span></Label>
                  <Input 
                    id="edit-amount" 
                    type="number" 
                    step="0.01"
                    value={Math.abs(editingTransaction.amount)}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value) || 0;
                      const amount = editingTransaction.amount < 0 ? -value : value;
                      setEditingTransaction(prev => prev ? { ...prev, amount } : null);
                    }}
                  />
                </div>

                <div>
                  <Label htmlFor="edit-category">Category <span className="text-red-500">*</span></Label>
                  <Select 
                    value={editingTransaction.category} 
                    onValueChange={(value) => {
                      if (value === "Other") {
                        setShowEditCustomCategoryInput(true);
                        setEditCustomCategoryInput("");
                      } else {
                        setShowEditCustomCategoryInput(false);
                        setEditingTransaction(prev => prev ? { ...prev, category: value } : null);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {(editingTransaction.type === "transaction" ? transactionCategories : billCategories).map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                      {customCategories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {showEditCustomCategoryInput && (
                <div className="space-y-2">
                  <Input
                    placeholder="Enter custom category name"
                    value={editCustomCategoryInput}
                    onChange={(e) => setEditCustomCategoryInput(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        if (editCustomCategoryInput.trim()) {
                          const newCategory = editCustomCategoryInput.trim();
                          setCustomCategories(prev => [...prev, newCategory]);
                          setEditingTransaction(prev => prev ? { ...prev, category: newCategory } : null);
                          setShowEditCustomCategoryInput(false);
                          setEditCustomCategoryInput("");
                        }
                      }}
                    >
                      Add Category
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setShowEditCustomCategoryInput(false);
                        setEditCustomCategoryInput("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="edit-location">Location/Store <span className="text-red-500">*</span></Label>
                <Input 
                  id="edit-location" 
                  value={editingTransaction.location || ""}
                  onChange={(e) => setEditingTransaction(prev => prev ? { ...prev, location: e.target.value } : null)}
                />
              </div>

              {editingTransaction.type === "bill" ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-date">Bill Date <span className="text-red-500">*</span></Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                      <Input 
                        id="edit-date" 
                        type="date"
                        value={editingTransaction.date}
                        onChange={(e) => setEditingTransaction(prev => prev ? { ...prev, date: e.target.value } : null)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="edit-due-date">Due Date</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                      <Input 
                        id="edit-due-date" 
                        type="date"
                        value={editingTransaction.dueDate || ""}
                        onChange={(e) => setEditingTransaction(prev => prev ? { ...prev, dueDate: e.target.value } : null)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <Label htmlFor="edit-date">Transaction Date <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground" />
                    <Input 
                      id="edit-date" 
                      type="date"
                      value={editingTransaction.date}
                      onChange={(e) => setEditingTransaction(prev => prev ? { ...prev, date: e.target.value } : null)}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-status">Status</Label>
                  <Select 
                    value={editingTransaction.status} 
                    onValueChange={(value: "completed" | "pending" | "scheduled") => setEditingTransaction(prev => prev ? { ...prev, status: value } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {editingTransaction.type === "bill" && (
                  <div>
                    <Label htmlFor="edit-frequency">Frequency</Label>
                    <Select 
                      value={editingTransaction.isRecurring ? (editingTransaction.recurringFrequency || "monthly") : "none"}
                      onValueChange={(value) => {
                        if (value === "none") {
                          setEditingTransaction(prev => prev ? { ...prev, isRecurring: false, recurringFrequency: undefined } : null);
                        } else {
                          setEditingTransaction(prev => prev ? { 
                            ...prev, 
                            isRecurring: true, 
                            recurringFrequency: value as "weekly" | "monthly" | "yearly" 
                          } : null);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">One-time</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  className="flex-1" 
                  onClick={() => {
                    if (editingTransaction) {
                      const updatedData: Partial<Transaction> = {
                        ...editingTransaction,
                        amount: editingTransaction.type === "transaction" 
                          ? (editingTransaction.category === "Income" ? Math.abs(editingTransaction.amount) : -Math.abs(editingTransaction.amount))
                          : -Math.abs(editingTransaction.amount)
                      };
                      
                      updateTransaction(editingTransaction.id, updatedData);
                      setShowEditTransaction(false);
                      setEditingTransaction(null);
                      toast("Transaction updated successfully!");
                    }
                  }}
                >
                  Update {editingTransaction.type === "transaction" ? "Transaction" : "Bill"}
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => {
                    if (editingTransaction && confirm("Are you sure you want to delete this transaction?")) {
                      deleteTransaction(editingTransaction.id);
                      setShowEditTransaction(false);
                      setEditingTransaction(null);
                      toast("Transaction deleted successfully!");
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Account Dialog */}
      <Dialog open={showEditAccount} onOpenChange={setShowEditAccount}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Account</DialogTitle>
            <DialogDescription>
              Update the details of this account.
            </DialogDescription>
          </DialogHeader>
          {editingAccount && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-account-name">Account Name</Label>
                <Input 
                  id="edit-account-name" 
                  value={editingAccount.name}
                  onChange={(e) => setEditingAccount(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="edit-account-type">Account Type</Label>
                <Select 
                  value={editingAccount.type} 
                  onValueChange={(value: Account["type"]) => setEditingAccount(prev => prev ? { ...prev, type: value } : null)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checking">Checking</SelectItem>
                    <SelectItem value="savings">Savings</SelectItem>
                    <SelectItem value="money_market">Money Market</SelectItem>
                    <SelectItem value="certificate_of_deposit">Certificate of Deposit</SelectItem>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="investment">Investment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-bank-name">Bank/Institution</Label>
                <Input 
                  id="edit-bank-name" 
                  value={editingAccount.bank}
                  onChange={(e) => setEditingAccount(prev => prev ? { ...prev, bank: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="edit-account-number">
                  {editingAccount.type === "credit_card" ? "Credit Card Number" : "Account Number"} (Optional)
                </Label>
                <Input 
                  id="edit-account-number" 
                  placeholder={editingAccount.type === "credit_card" ? "e.g., 4532123456789012" : "e.g., 123456789"}
                  value={editingAccount.accountNumber || ""}
                  onChange={(e) => setEditingAccount(prev => prev ? { ...prev, accountNumber: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="edit-website-url">Bank Website (Optional)</Label>
                <Input 
                  id="edit-website-url" 
                  value={editingAccount.websiteUrl || ""}
                  onChange={(e) => setEditingAccount(prev => prev ? { ...prev, websiteUrl: e.target.value } : null)}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  className="flex-1" 
                  onClick={() => {
                    if (editingAccount) {
                      updateAccount(editingAccount.id, editingAccount);
                      setShowEditAccount(false);
                      setEditingAccount(null);
                      toast("Account updated successfully!");
                    }
                  }}
                >
                  Update Account
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => {
                    if (editingAccount && confirm(`Are you sure you want to delete "${editingAccount.name}"?`)) {
                      const success = deleteAccount(editingAccount.id);
                      if (success) {
                        setShowEditAccount(false);
                        setEditingAccount(null);
                        toast("Account deleted successfully!");
                        if (currentAccountTab === editingAccount.id) {
                          setCurrentAccountTab("all");
                        }
                      } else {
                        toast("Cannot delete account with existing transactions.");
                      }
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


    </div>
  );
}
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { 
  Receipt as ReceiptIcon, 
  Plus, 
  FileText, 
  Building, 
  User, 
  MapPin, 
  DollarSign,
  Upload,
  Calendar,
  Trash2,
  Edit,
  Download,
  PieChart as PieChartIcon
} from "lucide-react";
import { useFinanceStore } from "../store/useFinanceStore";
import { Receipt } from "../types";

const expenseCategories = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Bills & Utilities",
  "Healthcare",
  "Education",
  "Travel",
  "Groceries",
  "Gas",
  "Clothing",
  "Home & Garden",
  "Electronics",
  "Insurance",
  "Professional Services",
  "Office Supplies",
  "Software",
  "Equipment",
  "Marketing",
  "Other"
];

export function Receipts() {
  const { receipts, addReceipt, updateReceipt, deleteReceipt } = useFinanceStore();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [newReceipt, setNewReceipt] = useState({
    name: '',
    type: 'Personal' as 'Personal' | 'Business',
    category: '',
    location: '',
    amount: '',
    upload: '',
    uploadName: '',
    uploadType: 'pdf' as 'pdf' | 'png' | 'jpg' | 'jpeg',
    uploadSize: 0
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        const base64Content = base64.split(',')[1]; // Remove data:type;base64, prefix
        const fileExtension = file.name.split('.').pop()?.toLowerCase() as 'pdf' | 'png' | 'jpg' | 'jpeg';
        
        setNewReceipt(prev => ({
          ...prev,
          upload: base64Content,
          uploadName: file.name,
          uploadType: fileExtension || 'pdf',
          uploadSize: file.size
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddReceipt = () => {
    if (!newReceipt.name || !newReceipt.category || !newReceipt.location || !newReceipt.amount) return;

    const receiptData = {
      name: newReceipt.name,
      type: newReceipt.type,
      category: newReceipt.category,
      location: newReceipt.location,
      amount: parseFloat(newReceipt.amount),
      upload: newReceipt.upload || undefined,
      uploadName: newReceipt.uploadName || undefined,
      uploadType: newReceipt.uploadType || undefined,
      uploadSize: newReceipt.uploadSize || undefined,
    };

    if (editingReceipt) {
      updateReceipt(editingReceipt.id, receiptData);
      setEditingReceipt(null);
    } else {
      addReceipt(receiptData);
    }

    setNewReceipt({
      name: '',
      type: 'Personal',
      category: '',
      location: '',
      amount: '',
      upload: '',
      uploadName: '',
      uploadType: 'pdf',
      uploadSize: 0
    });
    setIsAddDialogOpen(false);
  };

  const handleEditReceipt = (receipt: Receipt) => {
    setEditingReceipt(receipt);
    setNewReceipt({
      name: receipt.name,
      type: receipt.type,
      category: receipt.category,
      location: receipt.location,
      amount: receipt.amount.toString(),
      upload: receipt.upload || '',
      uploadName: receipt.uploadName || '',
      uploadType: receipt.uploadType || 'pdf',
      uploadSize: receipt.uploadSize || 0
    });
    setIsAddDialogOpen(true);
  };

  const handleDeleteReceipt = (receiptId: string) => {
    if (confirm('Are you sure you want to delete this receipt?')) {
      deleteReceipt(receiptId);
    }
  };

  const downloadReceipt = (receipt: Receipt) => {
    if (!receipt.upload || !receipt.uploadName) return;
    
    const link = document.createElement('a');
    link.href = `data:application/${receipt.uploadType};base64,${receipt.upload}`;
    link.download = receipt.uploadName;
    link.click();
  };

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const totalReceiptsValue = receipts.reduce((sum, receipt) => sum + receipt.amount, 0);

  // Calculate category data for pie chart
  const categoryData = receipts.reduce((acc, receipt) => {
    const category = receipt.category;
    if (!acc[category]) {
      acc[category] = { name: category, value: 0, count: 0 };
    }
    acc[category].value += receipt.amount;
    acc[category].count += 1;
    return acc;
  }, {} as Record<string, { name: string; value: number; count: number }>);

  const pieChartData = Object.values(categoryData).map((item, index) => ({
    ...item,
    percentage: receipts.length > 0 ? ((item.count / receipts.length) * 100).toFixed(1) : 0,
    fill: `hsl(var(--chart-${(index % 5) + 1}))`
  }));

  const CHART_COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))'
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-teal-50 dark:from-slate-900 dark:to-teal-900 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent text-[24px]">Receipts Storage</h1>
          <p className="text-muted-foreground mt-2">Store and manage all your receipts in one place</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
          setIsAddDialogOpen(open);
          if (!open) {
            setEditingReceipt(null);
            setNewReceipt({
              name: '',
              type: 'Personal',
              category: '',
              location: '',
              amount: '',
              upload: '',
              uploadName: '',
              uploadType: 'pdf',
              uploadSize: 0
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Receipt
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingReceipt ? 'Edit Receipt' : 'Add New Receipt'}</DialogTitle>
              <DialogDescription>
                {editingReceipt ? 'Update receipt information.' : 'Add a new receipt to your storage.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  value={newReceipt.location}
                  onChange={(e) => setNewReceipt({ ...newReceipt, location: e.target.value })}
                  placeholder="Store/business location"
                />
              </div>
              <div>
                <Label htmlFor="type">Personal or Business *</Label>
                <Select 
                  value={newReceipt.type} 
                  onValueChange={(value: 'Personal' | 'Business') => setNewReceipt({ ...newReceipt, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Personal">Personal</SelectItem>
                    <SelectItem value="Business">Business</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="category">Category (Type of Expense) *</Label>
                <Select 
                  value={newReceipt.category} 
                  onValueChange={(value) => setNewReceipt({ ...newReceipt, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={newReceipt.name}
                  onChange={(e) => setNewReceipt({ ...newReceipt, name: e.target.value })}
                  placeholder="Receipt description"
                />
              </div>
              <div>
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={newReceipt.amount}
                  onChange={(e) => setNewReceipt({ ...newReceipt, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="upload">Upload Receipt (Optional)</Label>
                <Input
                  id="upload"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileUpload}
                  className="cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                />
                {newReceipt.uploadName && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Uploaded: {newReceipt.uploadName}
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddReceipt}
                disabled={!newReceipt.name || !newReceipt.category || !newReceipt.location || !newReceipt.amount}
              >
                {editingReceipt ? 'Update Receipt' : 'Add Receipt'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-teal-700 dark:text-teal-300">Total Receipts</CardTitle>
            <ReceiptIcon className="h-4 w-4 text-teal-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-600 dark:text-teal-400">
              {receipts.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Stored receipts
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-cyan-700 dark:text-cyan-300">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-cyan-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
              ${formatAmount(totalReceiptsValue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Combined receipt value
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-teal-700 dark:text-teal-300">Category Distribution</CardTitle>
            <PieChartIcon className="h-4 w-4 text-teal-500" />
          </CardHeader>
          <CardContent>
            {receipts.length > 0 ? (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={30}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="count"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.fill || CHART_COLORS[index % CHART_COLORS.length]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number, name: string, props: any) => [
                        `${value} receipts (${props.payload.percentage}%)`,
                        'Count'
                      ]}
                      labelFormatter={(label) => `Category: ${label}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 w-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <PieChartIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Receipts List */}
      <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-teal-700 dark:text-teal-300">All Receipts</CardTitle>
        </CardHeader>
        <CardContent>
          {receipts.length > 0 ? (
            <div className="space-y-4">
              {receipts
                .sort((a, b) => b.number - a.number) // Sort by receipt number descending
                .map((receipt) => (
                <div 
                  key={receipt.id} 
                  className="flex items-center justify-between p-4 bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg border border-teal-200 dark:border-teal-800 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center">
                      {receipt.type === 'Business' ? (
                        <Building className="w-5 h-5 text-white" />
                      ) : (
                        <User className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-teal-900 dark:text-teal-100">
                          #{receipt.number} - {receipt.name}
                        </h3>
                        <Badge variant={receipt.type === 'Business' ? 'default' : 'secondary'} className="text-xs">
                          {receipt.type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-teal-700 dark:text-teal-300">
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {receipt.category}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {receipt.location}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(receipt.createdDate).toLocaleDateString()}
                        </span>
                      </div>
                      {receipt.upload && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Upload className="w-3 h-3" />
                          {receipt.uploadName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right mr-4">
                      <div className="text-xl font-bold text-teal-600 dark:text-teal-400">
                        ${formatAmount(receipt.amount)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {receipt.upload && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadReceipt(receipt)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditReceipt(receipt)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteReceipt(receipt.id)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <ReceiptIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Receipts Yet</h3>
              <p>Start by adding your first receipt to keep track of your expenses.</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setIsAddDialogOpen(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Receipt
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
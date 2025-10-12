import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Alert, AlertDescription } from "./ui/alert";
import { 
  Target,
  Plus,
  Calendar,
  DollarSign,
  TrendingUp,
  Edit3,

  Trophy,
  AlertTriangle,
  CheckCircle,
  Clock,
  PiggyBank,
  Car,
  Home,
  GraduationCap,
  Heart,

  Briefcase,
  CreditCard,
  Plane,
  MoreHorizontal,
  FileText,
  Upload,
  Download,

  X
} from "lucide-react";
import { toast } from "sonner";
import { Goal, GoalContribution, GoalMilestone, GoalFile, Account } from "../types";

interface GoalsProps {
  goals: Goal[];
  goalContributions: GoalContribution[];
  goalMilestones: GoalMilestone[];
  goalFiles: GoalFile[];
  accounts: Account[];
  addGoal: (goal: Omit<Goal, "id" | "createdDate" | "lastUpdated">) => void;
  updateGoal: (goalId: string, updatedGoal: Partial<Goal>) => void;
  updateGoalPriorities: () => void;
  deleteGoal: (goalId: string) => void;
  addGoalContribution: (contribution: Omit<GoalContribution, "id">) => void;
  updateGoalContribution: (contributionId: string, updatedContribution: Partial<GoalContribution>) => void;
  deleteGoalContribution: (contributionId: string) => void;
  addGoalMilestone: (milestone: Omit<GoalMilestone, "id">) => void;
  updateGoalMilestone: (milestoneId: string, updatedMilestone: Partial<GoalMilestone>) => void;
  deleteGoalMilestone: (milestoneId: string) => void;
  addGoalFile: (file: Omit<GoalFile, "id" | "uploadDate">) => void;
  updateGoalFile: (fileId: string, updatedFile: Partial<GoalFile>) => void;
  deleteGoalFile: (fileId: string) => void;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "vacation": return <Plane className="w-4 h-4" />;
    case "emergency_fund": return <PiggyBank className="w-4 h-4" />;
    case "car": return <Car className="w-4 h-4" />;
    case "house": return <Home className="w-4 h-4" />;
    case "education": return <GraduationCap className="w-4 h-4" />;
    case "retirement": return <Clock className="w-4 h-4" />;
    case "wedding": return <Heart className="w-4 h-4" />;
    case "debt_payoff": return <CreditCard className="w-4 h-4" />;
    case "business": return <Briefcase className="w-4 h-4" />;
    case "other": return <MoreHorizontal className="w-4 h-4" />;
    default: return <Target className="w-4 h-4" />;
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "critical": return "bg-red-500";
    case "high": return "bg-orange-500";
    case "medium": return "bg-yellow-500";
    case "low": return "bg-green-500";
    default: return "bg-gray-500";
  }
};

const getEffectivePriority = (goal: Goal) => {
  return goal.calculatedPriority || goal.priority;
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case "vacation": return "from-blue-500 to-cyan-500";
    case "emergency_fund": return "from-green-500 to-emerald-500";
    case "car": return "from-gray-500 to-slate-500";
    case "house": return "from-purple-500 to-violet-500";
    case "education": return "from-indigo-500 to-blue-500";
    case "retirement": return "from-orange-500 to-red-500";
    case "wedding": return "from-pink-500 to-rose-500";
    case "debt_payoff": return "from-red-500 to-pink-500";
    case "business": return "from-yellow-500 to-orange-500";
    case "other": return "from-gray-500 to-gray-600";
    default: return "from-blue-500 to-purple-500";
  }
};

export function Goals({
  goals,
  goalContributions,
  goalMilestones,
  goalFiles,
  accounts,
  addGoal,
  updateGoal,
  updateGoalPriorities,
  addGoalContribution,
  addGoalFile,
}: GoalsProps) {
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isEditGoalOpen, setIsEditGoalOpen] = useState(false);
  const [isAddContributionOpen, setIsAddContributionOpen] = useState(false);
  const [isFileUploadOpen, setIsFileUploadOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string>("");
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  
  // Form states
  const [goalForm, setGoalForm] = useState({
    name: "",
    targetAmount: "",
    targetDate: "",
    priority: "medium" as const,
    category: "other" as const,
    term: "medium" as const,
    description: "",
    fundingMethod: "manual" as const,
    isActive: true,
    currentAmount: 0,
    contributions: [] as GoalContribution[],
    milestones: [] as GoalMilestone[],
    automatedDetails: {},
    recurringDetails: { amount: 0, frequency: "monthly" as const },
    roundupDetails: {}
  });

  const [contributionForm, setContributionForm] = useState({
    amount: "",
    note: "",
    type: "manual" as const,
    date: new Date().toISOString().split('T')[0],
    accountId: ""
  });

  const [fileUploadForm, setFileUploadForm] = useState({
    files: [] as File[],
    description: ""
  });

  const [editForm, setEditForm] = useState({
    name: "",
    targetAmount: "",
    targetDate: "",
    priority: "medium" as const,
    category: "other" as const,
    term: "medium" as const,
    description: "",
    fundingMethod: "manual" as const
  });

  const resetGoalForm = () => {
    setGoalForm({
      name: "",
      targetAmount: "",
      targetDate: "",
      priority: "medium",
      category: "other",
      term: "medium",
      description: "",
      fundingMethod: "manual",
      isActive: true,
      currentAmount: 0,
      contributions: [],
      milestones: [],
      automatedDetails: {},
      recurringDetails: { amount: 0, frequency: "monthly" as const},
      roundupDetails: {}
    });
  };

  const resetContributionForm = () => {
    setContributionForm({
      amount: "",
      note: "",
      type: "manual",
      date: new Date().toISOString().split('T')[0],
      accountId: ""
    });
  };

  const handleAddGoal = () => {
    if (!goalForm.name.trim() || !goalForm.targetAmount || !goalForm.targetDate) {
      toast("Please fill in all required fields.");
      return;
    }

    const targetAmount = parseFloat(goalForm.targetAmount);
    if (isNaN(targetAmount) || targetAmount <= 0) {
      toast("Please enter a valid target amount.");
      return;
    }

    addGoal({
      name: goalForm.name.trim(),
      targetAmount,
      currentAmount: 0,
      targetDate: goalForm.targetDate,
      priority: goalForm.priority,
      category: goalForm.category,
      term: goalForm.term,
      description: goalForm.description,
      fundingMethod: goalForm.fundingMethod,
      automatedDetails: goalForm.automatedDetails,
      recurringDetails: goalForm.recurringDetails,
      roundupDetails: goalForm.roundupDetails,
      contributions: [],
      milestones: [],
      files: [],
      isActive: true
    });

    resetGoalForm();
    setIsAddGoalOpen(false);
    toast(`Goal "${goalForm.name}" created successfully!`);
  };

  const handleAddContribution = () => {
    if (!selectedGoalId || !contributionForm.amount || !contributionForm.accountId) {
      toast("Please fill in all required fields.");
      return;
    }

    const amount = parseFloat(contributionForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast("Please enter a valid contribution amount.");
      return;
    }

    // Check if account has sufficient balance (except for credit cards)
    const account = accounts.find(acc => acc.id === contributionForm.accountId);
    if (account && account.type !== "credit" && account.balance < amount) {
      toast("Insufficient account balance for this contribution.");
      return;
    }

    addGoalContribution({
      goalId: selectedGoalId,
      amount,
      date: (contributionForm.date ?? new Date().toISOString().split('T')[0]) as string,
      type: contributionForm.type,
      note: contributionForm.note,
      accountId: contributionForm.accountId
    });

    setContributionForm({
      amount: "",
      note: "",
      type: "manual",
      date: new Date().toISOString().split('T')[0],
      accountId: ""
    });
    setIsAddContributionOpen(false);
    setSelectedGoalId("");
    
    const goal = goals.find(g => g.id === selectedGoalId);
    const accountName = account?.name || "Unknown Account";
    toast(`${amount.toFixed(2)} contributed to "${goal?.name}" from ${accountName}!`);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles = files.filter(file => {
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      if (!validTypes.includes(file.type)) {
        toast(`${file.name}: Only PDF, PNG, and JPG files are allowed`);
        return false;
      }
      
      if (file.size > maxSize) {
        toast(`${file.name}: File size must be less than 10MB`);
        return false;
      }
      
      return true;
    });

    if (validFiles.length > 0) {
      setFileUploadForm(prev => ({
        ...prev,
        files: [...prev.files, ...validFiles]
      }));
    }
  };

  const handleUploadFiles = async () => {
    if (!selectedGoalId || fileUploadForm.files.length === 0) {
      toast("Please select files to upload.");
      return;
    }

    try {
      for (const file of fileUploadForm.files) {
        const reader = new FileReader();
        
        await new Promise((resolve) => {
          reader.onload = () => {
            const base64Content = reader.result as string;
            const fileType = file.type.includes('pdf') ? 'pdf' : 
                           file.type.includes('png') ? 'png' : 'jpg';
            
            addGoalFile({
              goalId: selectedGoalId,
              name: file.name,
              type: fileType as "pdf" | "png" | "jpg" | "jpeg",
              size: file.size,
              content: base64Content,
              description: fileUploadForm.description
            });
            
            resolve(true);
          };
          reader.readAsDataURL(file);
        });
      }

      setFileUploadForm({ files: [], description: "" });
      setIsFileUploadOpen(false);
      setSelectedGoalId("");
      
      toast(`${fileUploadForm.files.length} file(s) uploaded successfully!`);
    } catch (error) {
      toast("Error uploading files. Please try again.");
    }
  };

  const downloadFile = (file: GoalFile) => {
    try {
      const link = document.createElement('a');
      link.href = file.content;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      toast("Error downloading file.");
    }
  };

  const openEditGoal = (goal: Goal) => {
    setEditingGoal(goal);
    setEditForm({
      name: goal.name,
      targetAmount: goal.targetAmount.toString(),
      targetDate: goal.targetDate,
      priority: goal.priority as typeof editForm.priority,
      category: goal.category as typeof editForm.category,
      term: goal.term as typeof editForm.term,
      description: goal.description || "",
      fundingMethod: goal.fundingMethod as typeof editForm.fundingMethod
    });
    setIsEditGoalOpen(true);
  };

  const handleEditGoal = () => {
    if (!editingGoal || !editForm.name.trim() || !editForm.targetAmount || !editForm.targetDate) {
      toast("Please fill in all required fields.");
      return;
    }

    const targetAmount = parseFloat(editForm.targetAmount);
    if (isNaN(targetAmount) || targetAmount <= 0) {
      toast("Please enter a valid target amount.");
      return;
    }

    updateGoal(editingGoal.id, {
      name: editForm.name.trim(),
      targetAmount,
      targetDate: editForm.targetDate,
      priority: editForm.priority,
      category: editForm.category,
      term: editForm.term,
      description: editForm.description,
      fundingMethod: editForm.fundingMethod
    });

    setIsEditGoalOpen(false);
    setEditingGoal(null);
    toast(`Goal "${editForm.name}" updated successfully!`);
  };

  const resetEditForm = () => {
    setEditForm({
      name: "",
      targetAmount: "",
      targetDate: "",
      priority: "medium",
      category: "other",
      term: "medium",
      description: "",
      fundingMethod: "manual"
    });
  };

  // Update goal priorities only when goals change, not on every mount
  useEffect(() => {
    if (goals.length > 0) {
      updateGoalPriorities();
    }
  }, [goals.length]); // Only update when number of goals changes

  const calculateProgress = (goal: Goal) => {
    return goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
  };

  const calculateTimeRemaining = (targetDate: string) => {
    const target = new Date(targetDate);
    const now = new Date();
    const diffTime = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return "Overdue";
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "1 day";
    if (diffDays < 30) return `${diffDays} days`;
    if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months`;
    return `${Math.ceil(diffDays / 365)} years`;
  };

  const getProgressStatus = (goal: Goal) => {
    const progress = calculateProgress(goal);
    const timeRemaining = calculateTimeRemaining(goal.targetDate);
    
    if (progress >= 100) return { status: "completed", color: "text-green-600", icon: CheckCircle };
    if (timeRemaining === "Overdue") return { status: "overdue", color: "text-red-600", icon: AlertTriangle };
    if (progress < 25 && timeRemaining.includes("days") && parseInt(timeRemaining) < 30) {
      return { status: "behind", color: "text-orange-600", icon: AlertTriangle };
    }
    return { status: "on-track", color: "text-blue-600", icon: TrendingUp };
  };

  const activeGoals = goals.filter(goal => goal.isActive);
  const completedGoals = goals.filter(goal => calculateProgress(goal) >= 100);
  const totalGoalsValue = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const totalSaved = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-900 dark:to-gray-900 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-500 to-yellow-500 bg-clip-text text-transparent text-[24px]">Goals & Savings</h1>
          <p className="text-muted-foreground mt-2">Track your financial goals and savings progress</p>
        </div>
        <Dialog open={isAddGoalOpen} onOpenChange={setIsAddGoalOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors">
              <Plus className="w-4 h-4" />
              Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Goal</DialogTitle>
              <DialogDescription>
                Set up a new savings goal with target amount and timeline
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="goalName">Goal Name *</Label>
                  <Input
                    id="goalName"
                    value={goalForm.name}
                    onChange={(e) => setGoalForm({...goalForm, name: e.target.value})}
                    placeholder="e.g., Emergency Fund"
                  />
                </div>
                <div>
                  <Label htmlFor="targetAmount">Target Amount *</Label>
                  <Input
                    id="targetAmount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={goalForm.targetAmount}
                    onChange={(e) => setGoalForm({...goalForm, targetAmount: e.target.value})}
                    placeholder="10000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="targetDate">Target Date *</Label>
                  <Input
                    id="targetDate"
                    type="date"
                    value={goalForm.targetDate}
                    onChange={(e) => setGoalForm({...goalForm, targetDate: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={goalForm.priority} onValueChange={(value: any) => setGoalForm({...goalForm, priority: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="term">Time Frame</Label>
                  <Select value={goalForm.term} onValueChange={(value: any) => setGoalForm({...goalForm, term: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Short-term (weeks/months)</SelectItem>
                      <SelectItem value="medium">Medium-term (1-3 years)</SelectItem>
                      <SelectItem value="long">Long-term (3+ years)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={goalForm.category} onValueChange={(value: any) => setGoalForm({...goalForm, category: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vacation">Vacation</SelectItem>
                    <SelectItem value="emergency_fund">Emergency Fund</SelectItem>
                    <SelectItem value="car">Car Purchase</SelectItem>
                    <SelectItem value="house">House Down Payment</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="retirement">Retirement</SelectItem>
                    <SelectItem value="wedding">Wedding</SelectItem>
                    <SelectItem value="debt_payoff">Debt Payoff</SelectItem>
                    <SelectItem value="business">Business Investment</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  value={goalForm.description}
                  onChange={(e) => setGoalForm({...goalForm, description: e.target.value})}
                  placeholder="Describe your goal and any additional details..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="fundingMethod">Funding Method</Label>
                <Select value={goalForm.fundingMethod} onValueChange={(value: any) => setGoalForm({...goalForm, fundingMethod: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual Contributions</SelectItem>
                    <SelectItem value="automated">Automated from Income</SelectItem>
                    <SelectItem value="recurring">Recurring Deposits</SelectItem>
                    <SelectItem value="roundup">Round-up Savings</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsAddGoalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddGoal}>
                  Create Goal
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border-blue-200 dark:border-blue-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 dark:text-blue-400">Active Goals</p>
                <p className="font-semibold text-blue-900 dark:text-blue-100">{activeGoals.length}</p>
              </div>
              <Target className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 dark:text-green-400">Completed Goals</p>
                <p className="font-semibold text-green-900 dark:text-green-100">{completedGoals.length}</p>
              </div>
              <Trophy className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 dark:text-purple-400">Total Saved</p>
                <p className="font-semibold text-purple-900 dark:text-purple-100">${totalSaved.toFixed(2)}</p>
              </div>
              <PiggyBank className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-600 dark:text-orange-400">Total Goal Value</p>
                <p className="font-semibold text-orange-900 dark:text-orange-100">${totalGoalsValue.toFixed(2)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {goals.length === 0 ? (
        <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
          <CardContent className="text-center py-12">
            <Target className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-medium mb-2">No Goals Yet</h3>
            <p className="text-muted-foreground mb-6">
              Start your savings journey by creating your first financial goal.
            </p>
            <Button 
              onClick={() => setIsAddGoalOpen(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Goal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="bg-white dark:bg-slate-800 p-1 rounded-lg shadow-sm">
            <TabsTrigger value="active" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              Active Goals ({activeGoals.length})
            </TabsTrigger>
            <TabsTrigger value="completed" className="data-[state=active]:bg-green-500 data-[state=active]:text-white">
              Completed ({completedGoals.length})
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeGoals.map((goal) => {
              const progress = calculateProgress(goal);
              const status = getProgressStatus(goal);
              const StatusIcon = status.icon;
              const effectivePriority = getEffectivePriority(goal);
              const goalContributions_filtered = goalContributions.filter(c => c.goalId === goal.id);
              const goalMilestones_filtered = goalMilestones.filter(m => m.goalId === goal.id);
              const goalFiles_filtered = goalFiles.filter(f => f.goalId === goal.id);

              return (
                <Card key={goal.id} className={`bg-gradient-to-r ${getCategoryColor(goal.category)} p-1 rounded-lg`}>
                  <div className="bg-white dark:bg-slate-800 rounded-lg p-6">
                    <div className="flex flex-col lg:flex-row gap-6">
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-12 h-12 bg-gradient-to-br ${getCategoryColor(goal.category)} rounded-lg flex items-center justify-center`}>
                              {getCategoryIcon(goal.category)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">{goal.name}</h3>
                              <div className="flex items-center gap-2">
                                <Badge className={`${getPriorityColor(effectivePriority)} text-white`}>
                                  {effectivePriority.charAt(0).toUpperCase() + effectivePriority.slice(1)}
                                  {goal.calculatedPriority && goal.calculatedPriority !== goal.priority && (
                                    <span className="ml-1 text-xs opacity-75">(Auto)</span>
                                  )}
                                </Badge>
                                <Badge variant="outline">
                                  {goal.term.charAt(0).toUpperCase() + goal.term.slice(1)}-term
                                </Badge>
                                <StatusIcon className={`w-4 h-4 ${status.color}`} />
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => openEditGoal(goal)}
                            >
                              <Edit3 className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedGoalId(goal.id);
                                setIsAddContributionOpen(true);
                              }}
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Add
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedGoalId(goal.id);
                                setIsFileUploadOpen(true);
                              }}
                            >
                              <Upload className="w-4 h-4 mr-1" />
                              Files
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Progress</span>
                            <span className="text-sm font-medium">{progress.toFixed(1)}%</span>
                          </div>
                          <Progress value={progress} className="h-3" />
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Current: </span>
                              <span className="font-medium">${goal.currentAmount.toFixed(2)}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Target: </span>
                              <span className="font-medium">${goal.targetAmount.toFixed(2)}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Remaining: </span>
                              <span className="font-medium">${(goal.targetAmount - goal.currentAmount).toFixed(2)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4 text-muted-foreground" />
                              <span className="text-muted-foreground">Target: {new Date(goal.targetDate).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4 text-muted-foreground" />
                              <span className="text-muted-foreground">{calculateTimeRemaining(goal.targetDate)} remaining</span>
                            </div>
                          </div>
                          {goal.description && (
                            <p className="text-sm text-muted-foreground mt-2">{goal.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="w-full lg:w-80 space-y-4">
                        {goalContributions_filtered.length > 0 && (
                          <div>
                            <h4 className="font-medium mb-3">Recent Contributions</h4>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                              {goalContributions_filtered
                                .slice(-3)
                                .reverse()
                                .map((contribution) => (
                                  <div key={contribution.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                    <div>
                                      <p className="text-sm font-medium">${contribution.amount.toFixed(2)}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {new Date(contribution.date).toLocaleDateString()}
                                      </p>
                                    </div>
                                    <Badge variant="outline" className="text-xs">
                                      {contribution.type}
                                    </Badge>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}

                        {goalFiles_filtered.length > 0 && (
                          <div>
                            <h4 className="font-medium mb-3">Files ({goalFiles_filtered.length})</h4>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                              {goalFiles_filtered.slice(-3).map((file) => (
                                <div key={file.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-sm font-medium truncate">{file.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {(file.size / 1024).toFixed(1)} KB
                                      </p>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => downloadFile(file)}
                                    className="flex-shrink-0"
                                  >
                                    <Download className="w-3 h-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedGoals.length === 0 ? (
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardContent className="text-center py-8">
                  <Trophy className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium mb-2">No Completed Goals</h3>
                  <p className="text-muted-foreground">
                    Your completed goals will appear here once you reach your targets.
                  </p>
                </CardContent>
              </Card>
            ) : (
              completedGoals.map((goal) => (
                <Card key={goal.id} className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                          <Trophy className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{goal.name}</h3>
                          <p className="text-sm text-green-600 dark:text-green-400">
                            Completed • ${goal.targetAmount.toFixed(2)} saved
                          </p>
                        </div>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Savings Rate Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {activeGoals.map((goal) => {
                      const daysRemaining = Math.max(1, Math.ceil((new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));
                      const dailyRequired = (goal.targetAmount - goal.currentAmount) / daysRemaining;
                      const monthlyRequired = dailyRequired * 30;

                      return (
                        <div key={goal.id} className="p-4 border rounded-lg">
                          <h4 className="font-medium mb-2">{goal.name}</h4>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Daily needed:</span>
                              <p className="font-medium">${dailyRequired.toFixed(2)}</p>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Monthly needed:</span>
                              <p className="font-medium">${monthlyRequired.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Goal Status Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {activeGoals.map((goal) => {
                      const status = getProgressStatus(goal);
                      const StatusIcon = status.icon;
                      return (
                        <div key={goal.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-2">
                            <StatusIcon className={`w-4 h-4 ${status.color}`} />
                            <span className="text-sm">{goal.name}</span>
                          </div>
                          <Badge variant="outline" className={status.color}>
                            {status.status.replace('-', ' ')}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Edit Goal Dialog */}
      <Dialog open={isEditGoalOpen} onOpenChange={setIsEditGoalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Goal</DialogTitle>
            <DialogDescription>
              Update your financial goal details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editName">Goal Name *</Label>
                <Input
                  id="editName"
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  placeholder="Emergency Fund"
                />
              </div>
              <div>
                <Label htmlFor="editTargetAmount">Target Amount *</Label>
                <Input
                  id="editTargetAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editForm.targetAmount}
                  onChange={(e) => setEditForm({...editForm, targetAmount: e.target.value})}
                  placeholder="5000.00"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editTargetDate">Target Date *</Label>
                <Input
                  id="editTargetDate"
                  type="date"
                  value={editForm.targetDate}
                  onChange={(e) => setEditForm({...editForm, targetDate: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="editPriority">Priority</Label>
                <Select value={editForm.priority} onValueChange={(value: any) => setEditForm({...editForm, priority: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editCategory">Category</Label>
                <Select value={editForm.category} onValueChange={(value: any) => setEditForm({...editForm, category: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vacation">Vacation</SelectItem>
                    <SelectItem value="emergency_fund">Emergency Fund</SelectItem>
                    <SelectItem value="car">Car</SelectItem>
                    <SelectItem value="house">House</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="retirement">Retirement</SelectItem>
                    <SelectItem value="wedding">Wedding</SelectItem>
                    <SelectItem value="debt_payoff">Debt Payoff</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="editTerm">Term</Label>
                <Select value={editForm.term} onValueChange={(value: any) => setEditForm({...editForm, term: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="short">Short-term (weeks/months)</SelectItem>
                    <SelectItem value="medium">Medium-term (1-3 years)</SelectItem>
                    <SelectItem value="long">Long-term (3+ years)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="editDescription">Description</Label>
              <Textarea
                id="editDescription"
                value={editForm.description}
                onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                placeholder="Describe your goal..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="editFundingMethod">Funding Method</Label>
              <Select value={editForm.fundingMethod} onValueChange={(value: any) => setEditForm({...editForm, fundingMethod: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual Contributions</SelectItem>
                  <SelectItem value="automated">Automated (% of income)</SelectItem>
                  <SelectItem value="roundup">Round-up Savings</SelectItem>
                  <SelectItem value="recurring">Recurring Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsEditGoalOpen(false);
                setEditingGoal(null);
                resetEditForm();
              }}>
                Cancel
              </Button>
              <Button onClick={handleEditGoal}>
                Update Goal
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Contribution Dialog */}
      <Dialog open={isAddContributionOpen} onOpenChange={setIsAddContributionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Contribution</DialogTitle>
            <DialogDescription>
              Add money to your goal: {goals.find(g => g.id === selectedGoalId)?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contributionAmount">Amount *</Label>
                <Input
                  id="contributionAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={contributionForm.amount}
                  onChange={(e) => setContributionForm({...contributionForm, amount: e.target.value})}
                  placeholder="100.00"
                />
              </div>
              <div>
                <Label htmlFor="contributionAccount">From Account *</Label>
                <Select value={contributionForm.accountId} onValueChange={(value) => setContributionForm({...contributionForm, accountId: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} - ${account.balance.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="contributionDate">Date</Label>
              <Input
                id="contributionDate"
                type="date"
                value={contributionForm.date}
                onChange={(e) => setContributionForm({...contributionForm, date: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="contributionNote">Note</Label>
              <Input
                id="contributionNote"
                value={contributionForm.note}
                onChange={(e) => setContributionForm({...contributionForm, note: e.target.value})}
                placeholder="Birthday money, overtime pay, etc."
              />
            </div>
            {contributionForm.accountId && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  This will deduct ${contributionForm.amount || "0.00"} from {accounts.find(acc => acc.id === contributionForm.accountId)?.name} and create a transaction record.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsAddContributionOpen(false);
                resetContributionForm();
              }}>
                Cancel
              </Button>
              <Button onClick={handleAddContribution}>
                Add Contribution
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* File Upload Dialog */}
      <Dialog open={isFileUploadOpen} onOpenChange={setIsFileUploadOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Files</DialogTitle>
            <DialogDescription>
              Upload files for goal: {goals.find(g => g.id === selectedGoalId)?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="fileUpload">Select Files (PDF, PNG, JPG)</Label>
              <Input
                id="fileUpload"
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileUpload}
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Max file size: 10MB per file. You can select multiple files.
              </p>
            </div>
            
            {fileUploadForm.files.length > 0 && (
              <div>
                <Label>Selected Files</Label>
                <div className="space-y-2 mt-2 max-h-40 overflow-y-auto">
                  {fileUploadForm.files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setFileUploadForm(prev => ({
                          ...prev,
                          files: prev.files.filter((_, i) => i !== index)
                        }))}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="fileDescription">Description (Optional)</Label>
              <Textarea
                id="fileDescription"
                value={fileUploadForm.description}
                onChange={(e) => setFileUploadForm({...fileUploadForm, description: e.target.value})}
                placeholder="Add a description for these files..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setIsFileUploadOpen(false);
                setFileUploadForm({ files: [], description: "" });
              }}>
                Cancel
              </Button>
              <Button 
                onClick={handleUploadFiles}
                disabled={fileUploadForm.files.length === 0}
              >
                Upload {fileUploadForm.files.length} File(s)
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
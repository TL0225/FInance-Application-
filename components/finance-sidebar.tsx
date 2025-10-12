import { 
  LayoutDashboard, 
  CreditCard, 
  TrendingUp, 
  Settings as SettingsIcon,
  DollarSign,
  Calendar,
  Menu,
  Moon,
  Sun,
  Target,
  AlertTriangle,
  Receipt,
  Package,
  ChevronDown,
  ChevronRight,
  Wallet,
  PieChart,
  FileText,
  CheckCircle2
} from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "./ui/utils";
import { useTheme } from "./theme-provider";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "./ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useFinanceStore } from "../store/useFinanceStore";
import { MemoryStatusBadge } from "./MemoryStatusIndicator";

// -------------------- Types --------------------
interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  isCollapsed?: boolean;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
  textColor: string;
  hasSubsections?: boolean;
  subsections?: {
    id: string;
    label: string;
    icon: React.ComponentType<any>;
  }[];
}

// -------------------- Navigation Items --------------------
const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "from-blue-500 to-cyan-500", bgColor: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800", textColor: "text-blue-700 dark:text-blue-300" },
  { id: "banking", label: "Banking", icon: CreditCard, color: "from-green-500 to-emerald-500", bgColor: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800", textColor: "text-green-700 dark:text-green-300" },
  { id: "calendar", label: "Calendar", icon: Calendar, color: "from-indigo-500 to-blue-500", bgColor: "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800", textColor: "text-indigo-700 dark:text-indigo-300" },
  { id: "assets", label: "Assets", icon: TrendingUp, color: "from-purple-500 to-pink-500", bgColor: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800", textColor: "text-purple-700 dark:text-purple-300" },
  { id: "liabilities", label: "Liabilities", icon: AlertTriangle, color: "from-red-500 to-orange-500", bgColor: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800", textColor: "text-red-700 dark:text-red-300" },
  { id: "inventory", label: "Inventory", icon: Package, color: "from-teal-500 to-cyan-500", bgColor: "bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800", textColor: "text-teal-700 dark:text-teal-300" },
  { id: "receipts", label: "Receipts", icon: Receipt, color: "from-amber-500 to-orange-500", bgColor: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800", textColor: "text-amber-700 dark:text-amber-300" },
  { id: "goals", label: "Goals", icon: Target, color: "from-orange-500 to-yellow-500", bgColor: "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800", textColor: "text-orange-700 dark:text-orange-300" },
  { id: "settings", label: "Settings", icon: SettingsIcon, color: "from-gray-500 to-slate-500", bgColor: "bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800", textColor: "text-gray-700 dark:text-gray-300" },
];

// -------------------- Sidebar Content --------------------
function SidebarContent({ currentView, setCurrentView, isCollapsed = false }: SidebarProps) {
  const { theme, setTheme } = useTheme();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['inventory']));

  // Get user from store
  const { user } = useFinanceStore();

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) newSet.delete(sectionId);
      else newSet.add(sectionId);
      return newSet;
    });
  };

  const getUserInitials = () => {
    if (!user?.name) return "U";
    const names = user.name.split(" ").filter(Boolean);
    if (names.length >= 2) {
      // TypeScript needs explicit checks even though we know these exist
      const firstName = names[0] ?? "";
      const secondName = names[1] ?? "";
      return `${firstName.charAt(0)}${secondName.charAt(0)}`.toUpperCase();
    }
    return user.name.slice(0, 2).toUpperCase();
  };

  const quickAccessItems: NavItem[] = [
    { id: "banking", label: "Accounts", icon: Wallet, color: "", bgColor: "", textColor: "" },
    { id: "assets", label: "Portfolio", icon: PieChart, color: "", bgColor: "", textColor: "" },
    { id: "receipts", label: "Documents", icon: FileText, color: "", bgColor: "", textColor: "" }
  ];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 font-sans font-semibold">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center">
          <DollarSign className="w-6 h-6 text-blue-600 dark:text-blue-400" />
        </div>
      </div>

      {/* Navigation */}
      {!isCollapsed && (
        <div className="px-4 mb-3">
          <h2 className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Navigation</h2>
        </div>
      )}

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto scrollbar-hide">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          const hasSubsections = item.hasSubsections && item.subsections;
          const isExpanded = expandedSections.has(item.id);

          return (
            <div key={item.id}>
              <button
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group",
                  isCollapsed ? "justify-start pl-2" : "justify-start",
                  isActive
                    ? "bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-white" 
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-300"
                )}
                onClick={() => {
                  setCurrentView(item.id);
                  if (hasSubsections && !isCollapsed) toggleSection(item.id);
                }}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left text-sm">{item.label}</span>
                    {hasSubsections && (isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />)}
                  </>
                )}
              </button>

              {hasSubsections && isExpanded && !isCollapsed && (
                <div className="ml-8 mt-1 space-y-1">
                  {item.subsections!.map(sub => {
                    const SubIcon = sub.icon;
                    const isSubActive = currentView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 text-sm",
                          isSubActive 
                            ? "bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-white" 
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-300"
                        )}
                        onClick={() => setCurrentView(sub.id)}
                      >
                        <SubIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="flex-1 text-left">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Quick Access */}
      <div className="px-3 mt-6">
        {!isCollapsed && (
          <div className="px-1 mb-3">
            <h2 className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Quick Access</h2>
          </div>
        )}
        <div className="space-y-1">
          {quickAccessItems.map(item => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                className={cn(
                  "w-full flex items-center gap-3 py-2.5 rounded-lg transition-all duration-200",
                  isCollapsed ? "justify-start pl-2 px-2" : "justify-start px-3",
                  isActive
                    ? "bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-white" 
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-300"
                )}
                onClick={() => setCurrentView(item.id)}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && <span className="flex-1 text-left text-sm">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* User / Theme Section */}
      <div className="mt-auto px-3 pb-4">
        {/* Theme Toggle */}
        <button
          className={cn(
            "w-full flex items-center gap-3 py-2.5 rounded-lg transition-all duration-200 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-300 mb-3",
            isCollapsed ? "justify-start pl-2 px-2" : "justify-start px-3"
          )}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={isCollapsed ? (theme === "dark" ? "Light Mode" : "Dark Mode") : undefined}
        >
          {theme === "dark" ? <Sun className="w-5 h-5 flex-shrink-0" /> : <Moon className="w-5 h-5 flex-shrink-0" />}
          {!isCollapsed && <span className="flex-1 text-left text-sm">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>

        {/* Memory Status */}
        {!isCollapsed && (
          <div className="mb-3 px-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Memory</span>
              <MemoryStatusBadge />
            </div>
          </div>
        )}

        {/* User Profile */}
        {!isCollapsed ? (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50">
            <Avatar className="w-8 h-8">
              <AvatarImage src="" alt={user?.name ?? "User"} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">{getUserInitials()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-900 dark:text-white truncate">{user?.name ?? "User"}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">@{user?.username ?? "username"}</p>
            </div>
            <CheckCircle2 className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
          </div>
        ) : (
          <div className="flex justify-.center">
            <Avatar className="w-8 h-8">
              <AvatarImage src="" alt={user?.name || "User"} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">{getUserInitials()}</AvatarFallback>
            </Avatar>
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------- Sidebar Wrapper --------------------
export function Sidebar({ currentView, setCurrentView, isCollapsed = false }: SidebarProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const checkIsMobile = () => setIsMobile(window.innerWidth < 768);
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  if (isMobile) {
    return (
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800" aria-describedby={undefined}>
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <SheetDescription className="sr-only">Access different sections of the finance app</SheetDescription>
              <SidebarContent 
                currentView={currentView} 
                setCurrentView={(view) => { setCurrentView(view); setIsOpen(false); }}
                isCollapsed={false}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    );
  }

  return <SidebarContent currentView={currentView} setCurrentView={setCurrentView} isCollapsed={isCollapsed} />;
}

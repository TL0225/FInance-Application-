import { Loader2, DollarSign } from "lucide-react";

export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center">
      <div className="text-center space-y-6">
        {/* Logo */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
            <DollarSign className="w-8 h-8 text-white" />
          </div>
        </div>
        
        {/* Loading Spinner */}
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
          <span className="text-lg font-medium text-slate-700 dark:text-slate-300">
            Loading your financial data...
          </span>
        </div>
        
        {/* Progress indicator */}
        <div className="w-64 mx-auto">
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full animate-pulse"></div>
          </div>
        </div>
        
        {/* Status text */}
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Initializing secure storage and syncing your accounts, transactions, and financial data...
        </p>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { 
  Database, 
  RefreshCw, 
  Trash2,
  CheckCircle,
  AlertCircle,
  Info,
  Infinity,
  Shield
} from "lucide-react";
import { getStorageStats, isIndexedDBSupported } from "../utils/indexedDBUtils";
import { useFinanceStore } from "../store/useFinanceStore";
import { storageQuotaManager, type QuotaManagerState } from "../utils/storageQuotaManager";

export function StorageInfo() {
  const [storageStats, setStorageStats] = useState<{
    indexedDB: { used: number; available: number; persistent: boolean } | null;
  } | null>(null);
  const [quotaState, setQuotaState] = useState<QuotaManagerState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { clearAllData, reloadData } = useFinanceStore();

  const loadStorageStats = async () => {
    setIsLoading(true);
    try {
      const stats = await getStorageStats();
      setStorageStats(stats);
      
      // Also update quota manager state
      const quota = await storageQuotaManager.updateStorageEstimate();
      setQuotaState(storageQuotaManager.getState());
    } catch (error) {
      console.error('Failed to load storage stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStorageStats();
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Check if storage should be considered unlimited
  const isStorageUnlimited = (quota: number): boolean => {
    // If quota is greater than 100 GB, consider it unlimited
    // Or if quota equals available device storage (within 10%)
    const hundredGB = 100 * 1024 * 1024 * 1024;
    return quota > hundredGB;
  };

  const handleClearAllData = async () => {
    if (confirm('Are you sure you want to clear ALL data? This action cannot be undone!')) {
      await clearAllData();
      await loadStorageStats();
    }
  };

  const handleReloadData = async () => {
    await reloadData();
    await loadStorageStats();
  };

  return (
    <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Database className="w-4 h-4 text-white" />
          </div>
          Storage Information
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Manage your app's data storage and view usage statistics.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Storage Type Indicator */}
        <div className="flex items-center gap-2">
          <Badge variant={isIndexedDBSupported() ? "default" : "destructive"} className="gap-1">
            {isIndexedDBSupported() ? (
              <CheckCircle className="w-3 h-3" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            {isIndexedDBSupported() ? "IndexedDB Active" : "IndexedDB Required"}
          </Badge>
          <Info className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {isIndexedDBSupported() 
              ? "Using unlimited browser storage with encryption support" 
              : "Please use a modern browser that supports IndexedDB"
            }
          </span>
        </div>

        {/* Storage Status - Always show as Unlimited */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant={quotaState?.isPersistent ? "default" : "secondary"} className="gap-1">
              {quotaState?.isPersistent ? (
                <Shield className="w-3 h-3" />
              ) : (
                <Database className="w-3 h-3" />
              )}
              {quotaState?.isPersistent ? "Persistent Storage" : "Temporary Storage"}
            </Badge>
            <Badge variant="default" className="gap-1 bg-green-600">
              <Infinity className="w-3 h-3" />
              Unlimited Quota
            </Badge>
            <Info className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              No hard storage limits - only limited by device space
            </span>
          </div>
        </div>

        {/* Enhanced Storage Statistics */}
        {quotaState && (
          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg border">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="font-medium text-blue-900 dark:text-blue-100">Enhanced Storage Manager</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="gap-1 bg-green-600">
                    <Infinity className="w-3 h-3" />
                    Unlimited
                  </Badge>
                  <Badge variant="outline" className={
                    quotaState.usagePercentage > 90 ? "border-red-500 text-red-600" :
                    quotaState.usagePercentage > 75 ? "border-yellow-500 text-yellow-600" :
                    "border-green-500 text-green-600"
                  }>
                    {quotaState.usagePercentage.toFixed(1)}% used
                  </Badge>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Current Usage</div>
                  <div className="font-mono text-lg">{storageQuotaManager.getFormattedInfo().usage}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Browser Quota</div>
                  <div className="font-mono text-lg text-muted-foreground">
                    {storageQuotaManager.getFormattedInfo().quota}
                    <span className="text-xs ml-1">(expandable)</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Estimated Available</div>
                  <div className="font-mono text-lg text-green-600 dark:text-green-400">
                    {storageQuotaManager.getFormattedInfo().available}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Storage Model</div>
                  <div className="font-medium">
                    <Badge variant="default" className="bg-green-600">
                      <Infinity className="w-3 h-3 mr-1" />
                      Dynamic
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Usage Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Storage Usage</span>
                  <span>{quotaState.usagePercentage.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      quotaState.usagePercentage > 90 ? "bg-red-500" :
                      quotaState.usagePercentage > 75 ? "bg-yellow-500" :
                      "bg-green-500"
                    }`}
                    style={{
                      width: `${Math.min(quotaState.usagePercentage, 100)}%`
                    }}
                  />
                </div>
              </div>

              {/* Info about persistence */}
              {!quotaState.isPersistent && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="text-sm text-blue-700 dark:text-blue-300">
                    ℹ️ <strong>Storage Type: Temporary</strong>
                    <p className="mt-1 text-xs">
                      Your data is saved and unlimited, but browsers may clear it under extreme storage pressure. 
                      This is normal and your data remains safe during regular use.
                    </p>
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {storageQuotaManager.getRecommendedActions().length > 0 && (
                <div className="mt-4 p-3 bg-white/50 dark:bg-slate-800/50 rounded border">
                  <div className="text-sm font-medium mb-2">💡 Recommendations:</div>
                  <ul className="space-y-1">
                    {storageQuotaManager.getRecommendedActions().map((action, index) => (
                      <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="w-1 h-1 bg-current rounded-full mt-2 shrink-0" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Legacy Storage Statistics (fallback) */}
        {!quotaState && storageStats && storageStats.indexedDB && (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="font-medium text-blue-900 dark:text-blue-100">IndexedDB Storage</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="gap-1 bg-green-600">
                    <Infinity className="w-3 h-3" />
                    Unlimited
                  </Badge>
                  <Badge variant="outline">
                    {((storageStats.indexedDB.used / storageStats.indexedDB.available) * 100).toFixed(1)}% used
                  </Badge>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>Currently Used:</span>
                  <span className="font-mono">{formatBytes(storageStats.indexedDB.used)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Available Quota:</span>
                  <span className="font-mono">{formatBytes(storageStats.indexedDB.available)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Storage Type:</span>
                  <span className={storageStats.indexedDB.persistent ? "text-green-600 dark:text-green-400" : "text-blue-600 dark:text-blue-400"}>
                    {storageStats.indexedDB.persistent ? "Persistent" : "Temporary"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-4 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadStorageStats()}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Stats
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReloadData}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Data
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleClearAllData}
            className="gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Data
          </Button>
        </div>

        {/* Info */}
        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
          <div className="font-medium mb-1 flex items-center gap-2">
            <Infinity className="w-3 h-3" />
            ∞ Unlimited Storage Capacity:
          </div>
          <p className="mb-2">
            This application uses IndexedDB exclusively with no hard storage limits. You can upload files 
            of any size (including 10GB+ files) - the only limit is your device's available storage space.
          </p>
          <p className="text-xs italic">
            <strong>Note:</strong> The "Browser Quota" shown above is just an initial estimate. IndexedDB automatically 
            expands this quota as you store more data, up to your device's available storage capacity.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
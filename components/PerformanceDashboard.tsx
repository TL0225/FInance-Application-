import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert, AlertDescription } from './ui/alert';
import { 
  Activity, 
  Database, 
  HardDrive, 
  Zap, 
  RefreshCw, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Info
} from 'lucide-react';
import { useMemoryMonitor } from '../utils/lightweightPerformanceUtils';
import { StorePerformanceMonitor } from '../utils/optimizedStoreUtils';
import { IncrementalBackupManager, CompressionUtils } from '../utils/storageOptimization';
import ServiceWorkerManager from '../utils/serviceWorkerUtils';

interface PerformanceDashboardProps {
  className?: string;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({ 
  className = '' 
}) => {
  const [cacheInfo, setCacheInfo] = useState<Array<{ name: string; size: number }>>([]);
  const [backupList, setBackupList] = useState<Array<{ key: string; timestamp: string; size: number }>>([]);
  const [storeMetrics, setStoreMetrics] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  
  const memoryInfo = useMemoryMonitor(true); // Explicitly enable monitoring only when viewing dashboard
  const swManager = ServiceWorkerManager.getInstance();

  // Load performance data
  const loadPerformanceData = async () => {
    setIsLoading(true);
    try {
      // Get cache information
      const cacheData = await swManager.getCacheInfo();
      setCacheInfo(cacheData);

      // Get backup information
      const backups = await IncrementalBackupManager.listBackups();
      setBackupList(backups);

      // Get store metrics
      const metrics = StorePerformanceMonitor.getAllMetrics();
      setStoreMetrics(metrics);

      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to load performance data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPerformanceData();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadPerformanceData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Calculate total cache size
  const totalCacheSize = useMemo(() => {
    return cacheInfo.reduce((total, cache) => total + cache.size, 0);
  }, [cacheInfo]);

  // Format bytes to human readable
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get performance status
  const getPerformanceStatus = () => {
    const issues = [];
    const warnings = [];
    
    if (memoryInfo && memoryInfo.percentage > 90) {
      issues.push('Critical memory usage');
    } else if (memoryInfo && memoryInfo.percentage > 75) {
      warnings.push('High memory usage');
    }
    
    if (totalCacheSize > 100 * 1024 * 1024) { // 100MB
      warnings.push('Large cache size');
    }
    
    if (backupList.length === 0) {
      warnings.push('No backups available');
    }

    return { issues, warnings };
  };

  const { issues, warnings } = getPerformanceStatus();

  // Clear all caches
  const handleClearCaches = async () => {
    setIsLoading(true);
    try {
      await swManager.clearCache();
      await loadPerformanceData();
    } catch (error) {
      console.error('Failed to clear caches:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Create manual backup
  const handleCreateBackup = async () => {
    setIsLoading(true);
    try {
      // This would need to access the actual app state
      // For now, just trigger a refresh
      await loadPerformanceData();
    } catch (error) {
      console.error('Failed to create backup:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Performance Dashboard</h2>
          <p className="text-muted-foreground">
            Monitor app performance and optimize resources
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-xs">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </Badge>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadPerformanceData}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Status Alerts */}
      {issues.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Critical Issues:</strong> {issues.join(', ')}
          </AlertDescription>
        </Alert>
      )}

      {warnings.length > 0 && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Warnings:</strong> {warnings.join(', ')}
          </AlertDescription>
        </Alert>
      )}

      {issues.length === 0 && warnings.length === 0 && (
        <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            All systems performing optimally
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="memory">Memory</TabsTrigger>
          <TabsTrigger value="storage">Storage</TabsTrigger>
          <TabsTrigger value="operations">Operations</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {memoryInfo ? `${memoryInfo.percentage.toFixed(1)}%` : 'N/A'}
                </div>
                {memoryInfo && (
                  <>
                    <Progress value={memoryInfo.percentage} className="mt-2" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatBytes(memoryInfo.used)} / {formatBytes(memoryInfo.total)}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cache Size</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatBytes(totalCacheSize)}</div>
                <p className="text-xs text-muted-foreground">
                  {cacheInfo.length} cache{cacheInfo.length !== 1 ? 's' : ''}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Backups</CardTitle>
                <HardDrive className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{backupList.length}</div>
                <p className="text-xs text-muted-foreground">
                  {backupList.length > 0 
                    ? `Latest: ${new Date(backupList[0]?.timestamp).toLocaleDateString()}`
                    : 'No backups'
                  }
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Service Worker</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {swManager.isRegistered ? 'Active' : 'Inactive'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {swManager.isOnlineStatus ? 'Online' : 'Offline'}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Memory Tab */}
        <TabsContent value="memory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Memory Usage Details</CardTitle>
            </CardHeader>
            <CardContent>
              {memoryInfo ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Used Heap</span>
                      <span>{formatBytes(memoryInfo.used)}</span>
                    </div>
                    <Progress value={memoryInfo.percentage} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Total Heap:</span>
                      <div className="font-mono">{formatBytes(memoryInfo.total)}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Usage:</span>
                      <div className="font-mono">{memoryInfo.percentage.toFixed(2)}%</div>
                    </div>
                  </div>
                  
                  {memoryInfo.percentage > 80 && (
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        High memory usage detected. Consider refreshing the page or closing unused tabs.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">Memory monitoring not available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Storage Tab */}
        <TabsContent value="storage" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Cache Storage</CardTitle>
                <Button variant="outline" size="sm" onClick={handleClearCaches}>
                  Clear All
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {cacheInfo.map((cache, index) => (
                    <div key={index} className="flex justify-between items-center p-2 border rounded">
                      <span className="text-sm">{cache.name}</span>
                      <Badge variant="outline">{formatBytes(cache.size)}</Badge>
                    </div>
                  ))}
                  {cacheInfo.length === 0 && (
                    <p className="text-muted-foreground text-sm">No cache data available</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Backups</CardTitle>
                <Button variant="outline" size="sm" onClick={handleCreateBackup}>
                  Create Backup
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {backupList.slice(0, 5).map((backup, index) => (
                    <div key={index} className="flex justify-between items-center p-2 border rounded">
                      <div>
                        <div className="text-sm font-medium">
                          {new Date(backup.timestamp).toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {backup.key}
                        </div>
                      </div>
                      <Badge variant="outline">{formatBytes(backup.size)}</Badge>
                    </div>
                  ))}
                  {backupList.length === 0 && (
                    <p className="text-muted-foreground text-sm">No backups available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Operations Tab */}
        <TabsContent value="operations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Store Operations Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(storeMetrics).map(([operation, metrics]) => (
                  <div key={operation} className="p-3 border rounded">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-medium">{operation}</h4>
                      <Badge variant="outline">{metrics.count} ops</Badge>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Avg:</span>
                        <div className="font-mono">{metrics.average.toFixed(2)}ms</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Min:</span>
                        <div className="font-mono">{metrics.min.toFixed(2)}ms</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Max:</span>
                        <div className="font-mono">{metrics.max.toFixed(2)}ms</div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {Object.keys(storeMetrics).length === 0 && (
                  <p className="text-muted-foreground">No operation metrics available yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PerformanceDashboard;
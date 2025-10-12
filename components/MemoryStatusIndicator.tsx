/**
 * Memory Status Indicator
 * Visual indicator showing current memory usage and allocation strategy
 */

import React, { useState, useEffect } from 'react';
import { dynamicMemoryManager, MemoryPressureLevel } from '../utils/dynamicMemoryManager';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Info,
  MemoryStick,
  Trash2,
  RefreshCw,
  Database,
  Infinity
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { storageQuotaManager } from '../utils/storageQuotaManager';

interface MemoryStats {
  pressure: MemoryPressureLevel;
  cacheSize: number;
  activeComponents: number;
  cachedImages: number;
  strategy: {
    maxCacheSize: number;
    batchSize: number;
    virtualScrollThreshold: number;
    componentUnloadDelay: number;
  };
}

export const MemoryStatusIndicator: React.FC = () => {
  const [memoryStats, setMemoryStats] = useState<MemoryStats | null>(null);
  const [storageInfo, setStorageInfo] = useState<{ quota: string; usage: string; percentage: string; unlimited: boolean } | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const updateStats = () => {
      const stats = dynamicMemoryManager.getMemoryStats();
      setMemoryStats(stats);
      
      // Update storage quota info
      const quotaState = storageQuotaManager.getState();
      const formattedInfo = storageQuotaManager.getFormattedInfo();
      setStorageInfo({
        quota: formattedInfo.quota,
        usage: formattedInfo.usage,
        percentage: formattedInfo.percentage,
        unlimited: quotaState.hasUnlimitedQuota
      });
    };

    // Initial update
    updateStats();

    // Update every 5 seconds
    const interval = setInterval(updateStats, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleOptimizeMemory = () => {
    dynamicMemoryManager.requestGarbageCollection();
    // Force update stats after cleanup
    setTimeout(() => {
      setMemoryStats(dynamicMemoryManager.getMemoryStats());
    }, 1000);
  };

  if (!memoryStats) {
    return null;
  }

  const { pressure, cacheSize, activeComponents, cachedImages, strategy } = memoryStats;

  const getPressureColor = (level: string) => {
    switch (level) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'default';
      default: return 'default';
    }
  };

  const getPressureIcon = (level: string) => {
    switch (level) {
      case 'critical': return <AlertTriangle className="w-3 h-3" />;
      case 'high': return <AlertTriangle className="w-3 h-3" />;
      case 'medium': return <Activity className="w-3 h-3" />;
      case 'low': return <CheckCircle className="w-3 h-3" />;
      default: return <Info className="w-3 h-3" />;
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Popover open={isExpanded} onOpenChange={setIsExpanded}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 h-8 px-2"
        >
          <MemoryStick className="w-4 h-4" />
          <Badge variant={getPressureColor(pressure.level)} className="gap-1 text-xs">
            {getPressureIcon(pressure.level)}
            {pressure.percentage.toFixed(0)}%
          </Badge>
          {storageInfo && storageInfo.unlimited && (
            <Badge variant="default" className="gap-1 text-xs bg-green-600">
              <Infinity className="w-3 h-3" />
              ∞
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-80" align="end">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MemoryStick className="w-4 h-4" />
              Memory Status
              <Badge variant={getPressureColor(pressure.level)} className="gap-1">
                {getPressureIcon(pressure.level)}
                {pressure.level}
              </Badge>
            </CardTitle>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Memory Usage Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>Memory Usage</span>
                <span>{pressure.percentage.toFixed(1)}%</span>
              </div>
              <Progress 
                value={pressure.percentage} 
                className="h-2"
                style={{
                  '--progress-background': pressure.level === 'critical' ? '#ef4444' :
                                          pressure.level === 'high' ? '#f97316' :
                                          pressure.level === 'medium' ? '#eab308' : '#22c55e'
                } as React.CSSProperties}
              />
            </div>

            {/* Current Allocation Strategy */}
            <div className="space-y-2">
              <h4 className="text-xs font-medium">Current Strategy</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Cache Size:</span>
                  <div className="font-mono">{formatBytes(cacheSize)}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Batch Size:</span>
                  <div className="font-mono">{strategy.batchSize}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Active Components:</span>
                  <div className="font-mono">{activeComponents}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Cached Images:</span>
                  <div className="font-mono">{cachedImages}</div>
                </div>
              </div>
            </div>

            {/* Storage Quota Info */}
            {storageInfo && (
              <div className="space-y-2 border-t pt-2">
                <h4 className="text-xs font-medium flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  Storage Capacity
                  {storageInfo.unlimited && <Infinity className="w-3 h-3 text-green-500" />}
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Used:</span>
                    <div className="font-mono">{storageInfo.usage}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Quota:</span>
                    <div className="font-mono">{storageInfo.unlimited ? 'Unlimited' : storageInfo.quota}</div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Storage Usage</span>
                    <span>{storageInfo.percentage}</span>
                  </div>
                  <Progress 
                    value={parseFloat(storageInfo.percentage)} 
                    className="h-1"
                  />
                </div>
                {storageInfo.unlimited && (
                  <div className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950 p-2 rounded">
                    ✅ Unlimited storage active
                  </div>
                )}
              </div>
            )}

            {/* Memory Optimization Info */}
            <div className="space-y-2 border-t pt-2">
              <h4 className="text-xs font-medium">Memory Optimization</h4>
              <div className="text-xs text-muted-foreground space-y-1">
                <div>Max Cache: {formatBytes(strategy.maxCacheSize)}</div>
                <div>Virtual Scroll: {strategy.virtualScrollThreshold}+ items</div>
                <div>Unload Delay: {strategy.componentUnloadDelay / 1000}s</div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleOptimizeMemory}
                className="flex-1 gap-2"
              >
                <Trash2 className="w-3 h-3" />
                Optimize
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setMemoryStats(dynamicMemoryManager.getMemoryStats())}
                className="gap-2"
              >
                <RefreshCw className="w-3 h-3" />
              </Button>
            </div>

            {/* Pressure-specific recommendations */}
            {pressure.level === 'high' || pressure.level === 'critical' ? (
              <div className="p-2 rounded-md bg-destructive/10 border border-destructive/20">
                <p className="text-xs text-destructive">
                  {pressure.level === 'critical' 
                    ? 'Critical memory usage! Some features may be limited.'
                    : 'High memory usage detected. Consider closing unused tabs or components.'
                  }
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </PopoverContent>
    </Popover>
  );
};

// Compact version for mobile/smaller screens
export const MemoryStatusBadge: React.FC = () => {
  const [pressure, setPressure] = useState<MemoryPressureLevel>({ 
    level: 'low', 
    percentage: 0, 
    shouldOptimize: false 
  });

  useEffect(() => {
    const updatePressure = () => {
      const stats = dynamicMemoryManager.getMemoryStats();
      setPressure(stats.pressure);
    };

    updatePressure();
    const interval = setInterval(updatePressure, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  const getPressureColor = (level: string) => {
    switch (level) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'default';
      default: return 'default';
    }
  };

  const getPressureIcon = (level: string) => {
    switch (level) {
      case 'critical': return <AlertTriangle className="w-3 h-3" />;
      case 'high': return <AlertTriangle className="w-3 h-3" />;
      case 'medium': return <Activity className="w-3 h-3" />;
      case 'low': return <CheckCircle className="w-3 h-3" />;
      default: return <Info className="w-3 h-3" />;
    }
  };

  return (
    <Badge variant={getPressureColor(pressure.level)} className="gap-1">
      {getPressureIcon(pressure.level)}
      {pressure.percentage.toFixed(0)}%
    </Badge>
  );
};
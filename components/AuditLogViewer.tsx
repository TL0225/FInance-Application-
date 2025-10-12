import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AlertTriangle, CheckCircle, Info, Shield, Trash2, User, Key, Database } from 'lucide-react';
import { useFinanceStore } from '../store';
import { AuditLogEntry } from '../types';

const getActionIcon = (action: string) => {
  if (action.includes('login')) return <User className="w-4 h-4" />;
  if (action.includes('password')) return <Key className="w-4 h-4" />;
  if (action.includes('register')) return <User className="w-4 h-4" />;
  if (action.includes('encrypt')) return <Shield className="w-4 h-4" />;
  if (action.includes('data')) return <Database className="w-4 h-4" />;
  return <Info className="w-4 h-4" />;
};

const getActionVariant = (action: string): 'default' | 'destructive' | 'secondary' | 'outline' => {
  if (action.includes('failed') || action.includes('error')) return 'destructive';
  if (action.includes('success') || action.includes('login')) return 'default';
  return 'secondary';
};

const formatTimestamp = (timestamp: string) => {
  return new Date(timestamp).toLocaleString();
};

interface AuditLogViewerProps {
  className?: string;
}

export function AuditLogViewer({ className }: AuditLogViewerProps) {
  const { getAuditLogs, clearAuditLogs } = useFinanceStore();
  const [filter, setFilter] = useState<string>('all');
  const [limit, setLimit] = useState<number>(50);

  const logs = getAuditLogs(limit);
  
  const filteredLogs = logs.filter(log => {
    if (filter === 'all') return true;
    if (filter === 'security') return log.action.includes('login') || log.action.includes('password') || log.action.includes('register');
    if (filter === 'errors') return log.action.includes('failed') || log.action.includes('error');
    if (filter === 'data') return log.action.includes('encrypt') || log.action.includes('data');
    return log.action.includes(filter);
  });

  const handleClearLogs = () => {
    if (window.confirm('Are you sure you want to clear all audit logs? This action cannot be undone.')) {
      clearAuditLogs();
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Audit Log
            </CardTitle>
            <CardDescription>
              Security and activity log for this account
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="security">Security</SelectItem>
                <SelectItem value="errors">Errors</SelectItem>
                <SelectItem value="data">Data</SelectItem>
              </SelectContent>
            </Select>
            <Select value={limit.toString()} onValueChange={(value) => setLimit(Number(value))}>
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                <SelectItem value="200">200</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleClearLogs}
              className="flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No audit logs found</p>
              <p className="text-sm">Activity will appear here as you use the app</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 rounded-lg border bg-card/50 hover:bg-card transition-colors"
                >
                  <div className="flex-shrink-0 mt-0.5">
                    {getActionIcon(log.action)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={getActionVariant(log.action)} className="text-xs">
                        {log.action.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-foreground">{log.details}</p>
                    {(log.ipAddress !== 'local' || log.userAgent !== navigator.userAgent) && (
                      <div className="text-xs text-muted-foreground mt-1 space-y-1">
                        {log.ipAddress !== 'local' && (
                          <div>IP: {log.ipAddress}</div>
                        )}
                        {log.userAgent !== navigator.userAgent && (
                          <div className="truncate">Agent: {log.userAgent}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
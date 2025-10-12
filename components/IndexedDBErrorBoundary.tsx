import React, { Component, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class IndexedDBErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    // Check if this is an IndexedDB related error
    if (error.message.includes('IndexedDB not supported') || 
        error.message.includes('indexedDB') ||
        error.name === 'InvalidStateError') {
      return { hasError: true, error };
    }
    
    // For other errors, don't catch them
    return { hasError: false, error: null };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('IndexedDB Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <CardTitle className="text-xl">Browser Not Supported</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-muted-foreground">
                This finance application requires IndexedDB for unlimited storage capacity. 
                Your current browser doesn't support this feature.
              </p>
              
              <div className="bg-muted/50 p-3 rounded-lg text-sm text-left">
                <div className="font-medium mb-2">Supported browsers:</div>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>Chrome 24+</li>
                  <li>Firefox 16+</li>
                  <li>Safari 10+</li>
                  <li>Edge 12+</li>
                </ul>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={() => window.location.reload()} 
                  className="flex-1 gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.open('https://browsehappy.com/', '_blank')}
                  className="flex-1"
                >
                  Update Browser
                </Button>
              </div>
              
              {this.state.error && (
                <details className="mt-4 text-xs text-muted-foreground">
                  <summary className="cursor-pointer">Technical Details</summary>
                  <pre className="mt-2 p-2 bg-muted/50 rounded text-left overflow-auto">
                    {this.state.error.message}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { 
  AlertTriangle, 
  RefreshCw, 
  Trash2, 
  Shield, 
  Key,
  Info,
  CheckCircle
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';

interface EncryptionErrorHandlerProps {
  error: Error;
  onRetry: () => void;
  onRecovery: () => void;
}

export function EncryptionErrorHandler({ error, onRetry, onRecovery }: EncryptionErrorHandlerProps) {
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryComplete, setRecoveryComplete] = useState(false);
  const { recoverFromEncryptionError } = useFinanceStore();

  const handleRecovery = async () => {
    setIsRecovering(true);
    try {
      await recoverFromEncryptionError();
      setRecoveryComplete(true);
      setTimeout(() => {
        onRecovery();
      }, 2000);
    } catch (recoveryError) {
      console.error('Recovery failed:', recoveryError);
      alert('Recovery failed. Please try refreshing the page or contact support.');
    } finally {
      setIsRecovering(false);
    }
  };

  const getErrorType = (errorMessage: string) => {
    if (errorMessage.includes('incorrect password')) {
      return 'password';
    } else if (errorMessage.includes('corrupted')) {
      return 'corruption';
    } else if (errorMessage.includes('OperationError')) {
      return 'crypto';
    }
    return 'unknown';
  };

  const errorType = getErrorType(error.message);

  if (recoveryComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-xl">Recovery Complete</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">
              Your data has been reset and the encryption error has been resolved. 
              You can now create a new profile or import your data.
            </p>
            <Badge variant="default" className="gap-1">
              <Shield className="w-3 h-3" />
              Ready to Continue
            </Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center p-4">
      <Card className="max-w-lg w-full">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <CardTitle className="text-xl">Encryption Error</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              {errorType === 'password' && 
                "The password you entered is incorrect or the encryption keys don't match."
              }
              {errorType === 'corruption' && 
                "Your encrypted data appears to be corrupted and cannot be decrypted."
              }
              {errorType === 'crypto' && 
                "A cryptographic operation failed. This may be due to browser compatibility or corrupted data."
              }
              {errorType === 'unknown' && 
                "An unknown encryption error occurred while accessing your data."
              }
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <div className="p-3 bg-muted/50 rounded-lg">
              <div className="font-medium mb-1 flex items-center gap-2">
                <Key className="w-4 h-4" />
                What you can try:
              </div>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                {errorType === 'password' && (
                  <>
                    <li>Double-check your password for typos</li>
                    <li>Try the password you used when setting up encryption</li>
                    <li>Ensure Caps Lock is not enabled</li>
                  </>
                )}
                {(errorType === 'corruption' || errorType === 'crypto') && (
                  <>
                    <li>Try refreshing the page and entering your password again</li>
                    <li>Clear your browser cache and try again</li>
                    <li>Use a different browser to see if the issue persists</li>
                  </>
                )}
                {errorType === 'unknown' && (
                  <>
                    <li>Refresh the page and try again</li>
                    <li>Restart your browser</li>
                    <li>Try using a different browser</li>
                  </>
                )}
              </ul>
            </div>

            <div className="p-3 bg-orange-50 dark:bg-orange-950/50 rounded-lg border border-orange-200 dark:border-orange-800">
              <div className="font-medium mb-1 text-orange-800 dark:text-orange-200 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Last Resort:
              </div>
              <p className="text-sm text-orange-700 dark:text-orange-300 mb-2">
                If the error persists, you can reset all encrypted data. This will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-xs text-orange-600 dark:text-orange-400">
                <li>Clear all your stored data (accounts, transactions, etc.)</li>
                <li>Remove encryption settings</li>
                <li>Allow you to start fresh or import backup data</li>
              </ul>
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={onRetry}
              className="flex-1 gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
            <Button
              variant="destructive"
              onClick={handleRecovery}
              disabled={isRecovering}
              className="flex-1 gap-2"
            >
              {isRecovering ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              {isRecovering ? 'Resetting...' : 'Reset Data'}
            </Button>
          </div>

          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">Technical Details</summary>
            <pre className="mt-2 p-2 bg-muted/50 rounded text-left overflow-auto">
              Error: {error.message}
            </pre>
          </details>
        </CardContent>
      </Card>
    </div>
  );
}
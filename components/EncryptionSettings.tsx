import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { 
  Shield, 
  ShieldCheck, 
  ShieldX, 
  Key, 
  Lock, 
  Unlock, 
  AlertTriangle,
  Info,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { SecurityUtils, benchmarkEncryption, testCryptoSupport } from '../utils/cryptoUtils';
import { StorageSecurityUtils } from '../utils/indexedDBUtils';

export const EncryptionSettings: React.FC = () => {
  const {
    isEncryptionEnabled,
    hasEncryptionPassword,
    enableEncryption,
    disableEncryption,
    changeEncryptionPassword,
    clearEncryptionPassword
  } = useFinanceStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [cryptoSupported, setCryptoSupported] = useState(false);
  const [encryptionInfo, setEncryptionInfo] = useState<any>(null);
  const [benchmarkResults, setBenchmarkResults] = useState<any>(null);

  const encryptionEnabled = isEncryptionEnabled();
  const hasPassword = hasEncryptionPassword();

  useEffect(() => {
    checkCryptoSupport();
    loadEncryptionInfo();
  }, []);

  const checkCryptoSupport = async () => {
    const supported = await testCryptoSupport();
    setCryptoSupported(supported);
  };

  const loadEncryptionInfo = async () => {
    try {
      const info = await StorageSecurityUtils.getEncryptionInfo();
      setEncryptionInfo(info);
    } catch (error) {
      console.error('Failed to load encryption info:', error);
    }
  };

  const validatePassword = (password: string) => {
    const validation = SecurityUtils.validatePasswordStrength(password);
    return validation;
  };

  const runBenchmark = async () => {
    try {
      setIsLoading(true);
      const results = await benchmarkEncryption(1024 * 10); // 10KB test
      setBenchmarkResults(results);
    } catch (error) {
      setError('Failed to run encryption benchmark');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnableEncryption = async () => {
    if (!newPassword) {
      setError('Please enter a password');
      return;
    }

    const validation = validatePassword(newPassword);
    if (!validation.isStrong) {
      setError(`Weak password: ${validation.feedback.join(', ')}`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await enableEncryption(newPassword);
      setSuccess('Encryption enabled successfully! Your data is now protected.');
      setNewPassword('');
      setConfirmPassword('');
      await loadEncryptionInfo();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to enable encryption');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisableEncryption = async () => {
    if (!currentPassword) {
      setError('Please enter your current password');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await disableEncryption(currentPassword);
      setSuccess('Encryption disabled. Your data is no longer encrypted.');
      setCurrentPassword('');
      await loadEncryptionInfo();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to disable encryption');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      setError('Please enter both current and new passwords');
      return;
    }

    const validation = validatePassword(newPassword);
    if (!validation.isStrong) {
      setError(`Weak password: ${validation.feedback.join(', ')}`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await changeEncryptionPassword(currentPassword, newPassword);
      setSuccess('Encryption password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to change password');
    } finally {
      setIsLoading(false);
    }
  };

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const getPasswordStrengthColor = (score: number) => {
    if (score >= 5) return 'bg-green-500';
    if (score >= 3) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (!cryptoSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldX className="h-5 w-5 text-red-500" />
            Encryption Not Available
          </CardTitle>
          <CardDescription>
            Your browser doesn't support the Web Crypto API required for encryption.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Please use a modern browser that supports the Web Crypto API for data encryption.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Encryption Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {encryptionEnabled ? (
              <ShieldCheck className="h-5 w-5 text-green-500" />
            ) : (
              <Shield className="h-5 w-5 text-gray-500" />
            )}
            Data Encryption
          </CardTitle>
          <CardDescription>
            Protect your financial data with AES-256-GCM encryption
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Encryption Status</Label>
              <div className="flex items-center gap-2">
                <Badge variant={encryptionEnabled ? 'default' : 'secondary'} className="flex items-center gap-1">
                  {encryptionEnabled ? (
                    <>
                      <Lock className="h-3 w-3" />
                      Enabled
                    </>
                  ) : (
                    <>
                      <Unlock className="h-3 w-3" />
                      Disabled
                    </>
                  )}
                </Badge>
                {hasPassword && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Key className="h-3 w-3" />
                    Password Set
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Enable/Disable Encryption */}
      {!encryptionEnabled ? (
        <Card>
          <CardHeader>
            <CardTitle>Enable Encryption</CardTitle>
            <CardDescription>
              Secure your financial data with a password. All data will be encrypted before storage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Encryption Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  clearMessages();
                }}
                placeholder="Enter a strong password"
              />
              {newPassword && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${getPasswordStrengthColor(validatePassword(newPassword).score)}`}
                        style={{ width: `${(validatePassword(newPassword).score / 6) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {validatePassword(newPassword).score}/6
                    </span>
                  </div>
                  {validatePassword(newPassword).feedback.length > 0 && (
                    <div className="text-sm text-muted-foreground">
                      Suggestions: {validatePassword(newPassword).feedback.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearMessages();
                }}
                placeholder="Confirm your password"
              />
            </div>

            <Button 
              onClick={handleEnableEncryption} 
              disabled={isLoading || !newPassword || !confirmPassword}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enabling Encryption...
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  Enable Encryption
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Encryption Password</CardTitle>
              <CardDescription>
                Update your encryption password. This will re-encrypt all your data.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    clearMessages();
                  }}
                  placeholder="Enter current password"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-password-change">New Password</Label>
                <Input
                  id="new-password-change"
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearMessages();
                  }}
                  placeholder="Enter new password"
                />
                {newPassword && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${getPasswordStrengthColor(validatePassword(newPassword).score)}`}
                          style={{ width: `${(validatePassword(newPassword).score / 6) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {validatePassword(newPassword).score}/6
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearMessages();
                  }}
                  placeholder="Confirm new password"
                />
              </div>

              <Button 
                onClick={handleChangePassword} 
                disabled={isLoading || !currentPassword || !newPassword || !confirmPassword}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Changing Password...
                  </>
                ) : (
                  <>
                    <Key className="mr-2 h-4 w-4" />
                    Change Password
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Disable Encryption */}
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Disable Encryption</CardTitle>
              <CardDescription>
                Remove encryption from your data. This will make your data unprotected.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Warning: Disabling encryption will make your financial data unprotected. 
                  Only do this if you're sure you want to remove security.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="disable-password">Current Password</Label>
                <Input
                  id="disable-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    clearMessages();
                  }}
                  placeholder="Enter current password to disable"
                />
              </div>

              <Button 
                onClick={handleDisableEncryption} 
                disabled={isLoading || !currentPassword}
                variant="destructive"
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Disabling Encryption...
                  </>
                ) : (
                  <>
                    <Unlock className="mr-2 h-4 w-4" />
                    Disable Encryption
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Advanced Information */}
      <Card>
        <CardHeader>
          <CardTitle 
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <Info className="h-5 w-5" />
            Advanced Information
          </CardTitle>
          <CardDescription>
            Technical details about your encryption setup
          </CardDescription>
        </CardHeader>
        {showAdvanced && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Algorithm</Label>
                <p className="text-sm text-muted-foreground">AES-256-GCM</p>
              </div>
              <div>
                <Label>Key Derivation</Label>
                <p className="text-sm text-muted-foreground">PBKDF2 (100,000 iterations)</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Performance Benchmark</Label>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={runBenchmark}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Run Test'
                  )}
                </Button>
              </div>
              
              {benchmarkResults && (
                <div className="text-sm space-y-1">
                  <p>Encryption: {benchmarkResults.encryptTime.toFixed(2)}ms</p>
                  <p>Decryption: {benchmarkResults.decryptTime.toFixed(2)}ms</p>
                  <p>Throughput: {(benchmarkResults.throughput / 1024).toFixed(2)} KB/s</p>
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
};
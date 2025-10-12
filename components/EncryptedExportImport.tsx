import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { 
  Download, 
  Upload, 
  Shield, 
  Key, 
  FileText,
  Lock,
  Unlock,
  CheckCircle,
  AlertTriangle,
  Info,
  Eye,
  EyeOff
} from 'lucide-react';
import { useFinanceStore } from '../store/useFinanceStore';
import { SecureAuthUtils } from '../utils/secureAuth';

export function EncryptedExportImport() {
  const { exportDataAsEncryptedJSON, importDataFromEncryptedJSON, importDataFromJSON } = useFinanceStore();
  
  // Export state
  const [exportPassword, setExportPassword] = useState('');
  const [showExportPassword, setShowExportPassword] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  
  // Import state
  const [importPassword, setImportPassword] = useState('');
  const [showImportPassword, setShowImportPassword] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isEncryptedFile, setIsEncryptedFile] = useState<boolean | null>(null);

  // Password strength validation
  const getPasswordStrength = (password: string) => {
    if (!password) return null;
    return SecureAuthUtils.validatePasswordStrength(password);
  };

  const exportPasswordStrength = getPasswordStrength(exportPassword);

  const handleEncryptedExport = async () => {
    if (!exportPassword) {
      alert('Please enter an export password');
      return;
    }

    if (!exportPasswordStrength?.isValid) {
      alert('Please use a stronger password for encryption');
      return;
    }

    setIsExporting(true);
    setExportSuccess(false);

    try {
      await exportDataAsEncryptedJSON(exportPassword);
      setExportSuccess(true);
      setExportPassword('');
      
      // Auto-hide success message after 3 seconds
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setImportResult(null);
    setIsEncryptedFile(null);

    // Try to detect if the file is encrypted by examining its content
    try {
      const content = await file.text();
      const data = JSON.parse(content);
      const encrypted = data.exportInfo?.encrypted === true;
      setIsEncryptedFile(encrypted);
    } catch (error) {
      console.error('Error reading file:', error);
      setImportResult({
        success: false,
        message: 'Invalid file format'
      });
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      alert('Please select a file to import');
      return;
    }

    setIsImporting(true);
    setImportResult(null);

    try {
      let result;
      
      if (isEncryptedFile) {
        if (!importPassword) {
          alert('This is an encrypted file. Please enter the decryption password.');
          setIsImporting(false);
          return;
        }
        result = await importDataFromEncryptedJSON(selectedFile, importPassword);
      } else {
        result = await importDataFromJSON(selectedFile);
      }

      if (result.success) {
        setImportResult({
          success: true,
          message: `Data imported successfully from ${isEncryptedFile ? 'encrypted' : 'regular'} file`
        });
        setSelectedFile(null);
        setImportPassword('');
        
        // Reset file input
        const fileInput = document.getElementById('import-file') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      } else {
        setImportResult({
          success: false,
          message: result.error || 'Import failed'
        });
      }
    } catch (error) {
      console.error('Import failed:', error);
      setImportResult({
        success: false,
        message: 'Import failed. Please check your password and file format.'
      });
    } finally {
      setIsImporting(false);
    }
  };

  const generateSecurePassword = () => {
    const password = SecureAuthUtils.generateSecurePassword(16);
    setExportPassword(password);
  };

  return (
    <div className="space-y-6">
      {/* Export Section */}
      <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <Download className="w-4 h-4 text-white" />
            </div>
            Encrypted Export
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Export your financial data with AES-256 encryption for maximum security.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="export-password">Export Password</Label>
            <div className="relative">
              <Input
                id="export-password"
                type={showExportPassword ? "text" : "password"}
                value={exportPassword}
                onChange={(e) => setExportPassword(e.target.value)}
                placeholder="Enter a strong password for encryption"
                className="pr-20"
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowExportPassword(!showExportPassword)}
                  className="h-6 w-6 p-0"
                >
                  {showExportPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={generateSecurePassword}
                  className="h-6 w-6 p-0"
                  title="Generate secure password"
                >
                  <Key className="w-3 h-3" />
                </Button>
              </div>
            </div>
            
            {/* Password strength indicator */}
            {exportPassword && exportPasswordStrength && (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-muted h-1 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        exportPasswordStrength.score >= 6 ? 'bg-green-500' :
                        exportPasswordStrength.score >= 4 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${(exportPasswordStrength.score / 8) * 100}%` }}
                    />
                  </div>
                  <Badge variant={exportPasswordStrength.isValid ? "default" : "secondary"} className="text-xs">
                    {exportPasswordStrength.isValid ? 'Strong' : 'Weak'}
                  </Badge>
                </div>
                {!exportPasswordStrength.isValid && (
                  <p className="text-xs text-muted-foreground">
                    {exportPasswordStrength.feedback.slice(0, 2).join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleEncryptedExport}
              disabled={!exportPassword || !exportPasswordStrength?.isValid || isExporting}
              className="gap-2"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Encrypting...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Export Encrypted
                </>
              )}
            </Button>
          </div>

          {exportSuccess && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Encrypted export completed successfully! Your data has been encrypted with AES-256 encryption.
              </AlertDescription>
            </Alert>
          )}

          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
            <div className="font-medium mb-1 flex items-center gap-2">
              <Shield className="w-3 h-3" />
              Security Features:
            </div>
            <ul className="list-disc list-inside space-y-1">
              <li>AES-256-GCM encryption with authenticated encryption</li>
              <li>Argon2/PBKDF2 key derivation with salt</li>
              <li>SHA-256 data integrity verification</li>
              <li>Client-side encryption - your password never leaves your device</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Import Section */}
      <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Upload className="w-4 h-4 text-white" />
            </div>
            Import Data
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Import financial data from encrypted or regular JSON files.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="import-file">Select File</Label>
            <Input
              id="import-file"
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
            />
          </div>

          {selectedFile && isEncryptedFile !== null && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant={isEncryptedFile ? "default" : "secondary"} className="gap-1">
                  {isEncryptedFile ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {isEncryptedFile ? 'Encrypted File' : 'Regular File'}
                </Badge>
                <span className="text-sm text-muted-foreground">{selectedFile.name}</span>
              </div>

              {isEncryptedFile && (
                <div className="space-y-2">
                  <Label htmlFor="import-password">Decryption Password</Label>
                  <div className="relative">
                    <Input
                      id="import-password"
                      type={showImportPassword ? "text" : "password"}
                      value={importPassword}
                      onChange={(e) => setImportPassword(e.target.value)}
                      placeholder="Enter the password used for encryption"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowImportPassword(!showImportPassword)}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                    >
                      {showImportPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <Button
            onClick={handleImport}
            disabled={!selectedFile || (isEncryptedFile && !importPassword) || isImporting}
            className="gap-2"
          >
            {isImporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isEncryptedFile ? 'Decrypting...' : 'Importing...'}
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Import Data
              </>
            )}
          </Button>

          {importResult && (
            <Alert variant={importResult.success ? "default" : "destructive"}>
              {importResult.success ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              <AlertDescription>
                {importResult.message}
              </AlertDescription>
            </Alert>
          )}

          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
            <div className="font-medium mb-1 flex items-center gap-2">
              <Info className="w-3 h-3" />
              Import Notes:
            </div>
            <ul className="list-disc list-inside space-y-1">
              <li>Encrypted files require the original password for decryption</li>
              <li>Regular JSON files from previous exports are also supported</li>
              <li>Imported data will be merged with your current profile</li>
              <li>Large files may take a moment to process</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
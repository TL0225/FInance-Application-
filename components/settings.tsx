import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import { CSVImportComponent } from "./CSVImportComponent";
import { 
  User, 
  Shield, 
  Palette, 
  Download,
  Trash2,
  Moon,
  Sun,
  TrendingUp,
  Plus,
  Edit2,
  Settings as SettingsIcon,
  Key,
  LogOut,
  Database
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "./theme-provider";
import { CustomStockPrice, LoginSession } from "../types";
import type { User as UserType } from "../types";
import { useFinanceStore } from "../store";
import { StorageInfo } from "./StorageInfo";
import { EncryptionSettings } from "./EncryptionSettings";
import { EncryptedExportImport } from "./EncryptedExportImport";

interface SettingsProps {
  user: UserType | null;
  setUser: (user: Omit<UserType, "id" | "createdDate" | "lastLogin">) => void;
  updateUser: (updatedUser: Partial<UserType>) => void;
  clearUser: () => void;
  updatePassword: (currentPassword: string, newPassword: string) => { success: boolean; error?: string };
  logoutUser: () => void;
  customStockPrices: CustomStockPrice[];
  addCustomStockPrice: (customPrice: Omit<CustomStockPrice, "id">) => void;
  updateCustomStockPrice: (customPriceId: string, updatedPrice: Partial<CustomStockPrice>) => void;
  deleteCustomStockPrice: (customPriceId: string) => void;
  loginSessions: LoginSession[];
  addLoginSession: () => void;
  revokeLoginSession: (sessionId: string) => void;
  exportDataAsJSON: () => void;
  exportDataAsCSV: () => void;
  exportDataAsTextSummary: () => void;
  exportDataAsEncryptedJSON: (password: string) => Promise<void>;
  importDataFromJSON: (file: File) => Promise<{ success: boolean; error?: string }>;
  importDataFromEncryptedJSON: (file: File, password: string) => Promise<{ success: boolean; error?: string }>;
}

export function Settings({ 
  user, 
  updateUser, 
  clearUser,
  updatePassword: updatePasswordProp,
  logoutUser: logoutUserProp,
  customStockPrices, 
  addCustomStockPrice, 
  updateCustomStockPrice, 
  deleteCustomStockPrice,
  loginSessions,
  addLoginSession,
  revokeLoginSession,
  exportDataAsJSON,
  exportDataAsCSV,
  exportDataAsTextSummary
}: SettingsProps) {
  const { authState, updatePassword, logoutUser, deleteProfile, updateSessionConfig } = useFinanceStore();
  const { theme, setTheme } = useTheme();
  const { accounts, addStocksFromImport, addCryptoAsset } = useFinanceStore();
  
  // Local state for user editing
  const [editingUser, setEditingUser] = useState(false);
  const [userName, setUserName] = useState(user?.name || "");
  const [userUsername, setUserUsername] = useState(user?.username || "");
  
  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [passwordError, setPasswordError] = useState("");

  // Stock price form state
  const [stockForm, setStockForm] = useState({
    symbol: "",
    price: "",
    isEditing: false,
    editingId: ""
  });

  const handleSave = () => {
    if (user && userName.trim() && userUsername.trim()) {
      updateUser({ 
        name: userName.trim(), 
        username: userUsername.trim() 
      });
      setEditingUser(false);
      toast("User updated successfully!");
    } else {
      toast("Please enter both name and username.");
    }
  };

  const handlePasswordSubmit = () => {
    setPasswordError("");
    
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError("All fields are required");
      return;
    }
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    
    const result = updatePassword(passwordForm.currentPassword, passwordForm.newPassword);
    if (result.success) {
      toast("Password updated successfully!");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } else {
      setPasswordError(result.error || "Failed to update password");
    }
  };

  const handleStockPriceSubmit = () => {
    if (!stockForm.symbol.trim() || !stockForm.price.trim()) {
      toast("Please enter both symbol and price");
      return;
    }
    
    const price = parseFloat(stockForm.price);
    if (isNaN(price) || price <= 0) {
      toast("Please enter a valid price");
      return;
    }
    
    if (stockForm.isEditing && stockForm.editingId) {
      updateCustomStockPrice(stockForm.editingId, {
        symbol: stockForm.symbol.trim().toUpperCase(),
        currentPrice: price,
        lastUpdated: new Date().toISOString()
      });
      toast("Stock price updated successfully!");
    } else {
      addCustomStockPrice({
        symbol: stockForm.symbol.trim().toUpperCase(),
        exchange: "NYSE", // Default exchange
        stockType: "Individual", // Default type
        typeOfStock: "Growth", // Default category
        currentPrice: price,
        lastUpdated: new Date().toISOString()
      });
      toast("Custom stock price added successfully!");
    }
    
    setStockForm({ symbol: "", price: "", isEditing: false, editingId: "" });
  };

  const startEditingStock = (stock: CustomStockPrice) => {
    setStockForm({
      symbol: stock.symbol,
      price: (stock.currentPrice || 0).toString(),
      isEditing: true,
      editingId: stock.id
    });
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pt-20 md:pt-6 bg-gradient-to-br from-slate-50 to-purple-50 dark:from-slate-900 dark:to-purple-900 min-h-screen">
      <div className="mb-8">
        <h1 className="flex items-center gap-3 mb-2 text-[24px] font-bold">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-white" />
          </div>
          Settings
        </h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences.
        </p>
      </div>

      <Tabs defaultValue="user" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7 bg-muted/50">
          <TabsTrigger value="user" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            User
          </TabsTrigger>
          {authState.isAuthenticated && (
            <TabsTrigger value="password" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Password
            </TabsTrigger>
          )}
          <TabsTrigger value="appearance" className="flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Theme
          </TabsTrigger>
          <TabsTrigger value="stocks" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Stocks
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Security
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </TabsTrigger>
          <TabsTrigger value="storage" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Storage
          </TabsTrigger>
        </TabsList>

        <TabsContent value="user" className="space-y-6">
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-blue-200 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                User Information
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Set up your user profile for personalized experience.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {!authState.isAuthenticated ? (
                <div className="text-center py-8">
                  <Key className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">Authentication Required</h3>
                  <p className="text-muted-foreground mb-4">Please log in or create a profile to access your account information.</p>
                  
                  <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                      Authentication is managed through the main dialog. Close this settings window to access the login screen.
                    </p>
                    <div className="text-xs text-blue-600 dark:text-blue-400 space-y-1">
                      <div>• First-time users: Create a new profile</div>
                      <div>• Existing users: Sign in with your credentials</div>
                      <div>• Security: 3 failed attempts = 24-hour lockout</div>
                    </div>
                  </div>
                </div>
              ) : user ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <div>
                      <h3 className="font-medium">{user.name}</h3>
                      <p className="text-sm text-muted-foreground">@{user.username}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Created: {new Date(user.createdDate).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setUserName(user.name);
                        setUserUsername(user.username);
                        setEditingUser(true);
                      }}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {editingUser && (
                    <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <Label htmlFor="editUserName">Name *</Label>
                        <Input 
                          id="editUserName" 
                          value={userName}
                          onChange={(e) => setUserName(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="editUserUsername">Username *</Label>
                        <Input 
                          id="editUserUsername" 
                          value={userUsername}
                          onChange={(e) => setUserUsername(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSave}
                    >
                      Update Profile
                    </Button>
                    <Button 
                      variant="destructive"
                      onClick={() => {
                        if (authState.currentProfileId) {
                          const result = deleteProfile(authState.currentProfileId);
                          if (result.success) {
                            setUserName("");
                            setUserUsername("");
                            toast("Profile deleted successfully.");
                          } else {
                            toast(`Error: ${result.error}`);
                          }
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Profile
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <User className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">No User Profile Found</h3>
                  <p className="text-muted-foreground mb-4">You're authenticated but no user profile exists.</p>
                  
                  <Button 
                    variant="outline"
                    onClick={() => {
                      logoutUser();
                      toast("Logged out. Please create a new profile.");
                    }}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Log Out
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {authState.isAuthenticated && (
          <TabsContent value="password" className="space-y-6">
            <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-red-200 dark:border-red-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
                  <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  Password Security
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Update your password to keep your account secure.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="currentPassword">Current Password *</Label>
                  <Input 
                    id="currentPassword"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="newPassword">New Password *</Label>
                  <Input 
                    id="newPassword"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="confirmPassword">Confirm New Password *</Label>
                  <Input 
                    id="confirmPassword"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  />
                </div>
                
                {passwordError && (
                  <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">{passwordError}</p>
                  </div>
                )}
                
                <Button onClick={handlePasswordSubmit} className="w-full">
                  Update Password
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="appearance" className="space-y-6">
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <Palette className="w-4 h-4 text-white" />
                </div>
                Theme Settings
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Customize the appearance of your application.
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="theme">Theme</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="w-4 h-4" />
                          Light
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="w-4 h-4" />
                          Dark
                        </div>
                      </SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stocks" className="space-y-6">
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                Custom Stock Prices
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Add custom stock prices for tracking.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="stockSymbol">Stock Symbol</Label>
                  <Input 
                    id="stockSymbol"
                    placeholder="e.g., AAPL"
                    value={stockForm.symbol}
                    onChange={(e) => setStockForm(prev => ({ ...prev, symbol: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="stockPrice">Price ($)</Label>
                  <Input 
                    id="stockPrice"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={stockForm.price}
                    onChange={(e) => setStockForm(prev => ({ ...prev, price: e.target.value }))}
                  />
                </div>
              </div>
              
              <Button onClick={handleStockPriceSubmit} className="w-full">
                {stockForm.isEditing ? "Update" : "Add"} Stock Price
              </Button>
              
              {stockForm.isEditing && (
                <Button 
                  variant="outline" 
                  onClick={() => setStockForm({ symbol: "", price: "", isEditing: false, editingId: "" })}
                  className="w-full"
                >
                  Cancel
                </Button>
              )}
              
              <Separator />
              
              <div className="space-y-2">
                <h4 className="font-medium">Saved Stock Prices</h4>
                {customStockPrices.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No custom stock prices added yet.</p>
                ) : (
                  customStockPrices.map((stock) => (
                    <div key={stock.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <span className="font-medium">{stock.symbol}</span>
                        <span className="ml-2 text-muted-foreground">${stock.currentPrice?.toFixed(2) || '0.00'}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => startEditingStock(stock)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => {
                            deleteCustomStockPrice(stock.id);
                            toast("Stock price deleted successfully!");
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          {/* Lockout Configuration */}
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-blue-200 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                Session & Lockout Settings
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure how the app handles authentication when closed or refreshed.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {!authState.isAuthenticated ? (
                <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Please log in to configure security settings.
                  </p>
                </div>
              ) : (
                <>
                  {/* Session Persistence */}
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4 p-4 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium mb-1">Require Re-authentication on Close</h4>
                        <p className="text-sm text-muted-foreground">
                          When enabled, you'll need to log in again every time the app is closed or refreshed.
                        </p>
                      </div>
                      <Switch 
                        checked={authState.sessionConfig.requireReauthOnClose}
                        onCheckedChange={(checked) => {
                          updateSessionConfig({ requireReauthOnClose: checked });
                          toast(checked ? "Re-authentication required on close" : "Session will persist");
                        }}
                      />
                    </div>

                    {/* Session Duration */}
                    {authState.sessionConfig.requireReauthOnClose && (
                      <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                        <div>
                          <h4 className="font-medium mb-1">Session Duration</h4>
                          <p className="text-sm text-muted-foreground mb-3">
                            How many days until re-authentication is required? (0 = Always require login)
                          </p>
                        </div>
                        <div className="space-y-3">
                          <Label htmlFor="session-duration">Days until re-authentication</Label>
                          <Select
                            value={authState.sessionConfig.sessionDuration.toString()}
                            onValueChange={(value) => {
                              updateSessionConfig({ sessionDuration: parseInt(value) });
                              toast(`Session duration set to ${value === "0" ? "always require login" : `${value} days`}`);
                            }}
                          >
                            <SelectTrigger id="session-duration">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0">Always require login</SelectItem>
                              <SelectItem value="1">1 day</SelectItem>
                              <SelectItem value="3">3 days</SelectItem>
                              <SelectItem value="7">7 days</SelectItem>
                              <SelectItem value="14">14 days</SelectItem>
                              <SelectItem value="30">30 days</SelectItem>
                              <SelectItem value="90">90 days</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          {authState.sessionConfig.lastSessionTimestamp && (
                            <div className="text-xs text-muted-foreground p-2 bg-background rounded">
                              Last session: {new Date(authState.sessionConfig.lastSessionTimestamp).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {!authState.sessionConfig.requireReauthOnClose && (
                      <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                        <p className="text-sm text-green-700 dark:text-green-300">
                          ✓ You will remain logged in indefinitely until you manually log out.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Login Sessions */}
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                Login Sessions
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage your active login sessions.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={addLoginSession}>
                <Plus className="w-4 h-4 mr-2" />
                Add New Session
              </Button>
              
              <div className="space-y-2">
                {loginSessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active sessions.</p>
                ) : (
                  loginSessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <div className="font-medium">Session {session.id}</div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(session.timestamp).toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {session.location} • {session.ipAddress}
                        </div>
                      </div>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => {
                          revokeLoginSession(session.id);
                          toast("Session revoked successfully!");
                        }}
                      >
                        Revoke
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Data Encryption Settings */}
          <EncryptionSettings />
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
           <CSVImportComponent 
            accounts={accounts}  
            addCryptoAsset={addCryptoAsset}
          onImport={async (accountId: string, stocks: any[]) => {
      try {
      // Map ParsedStock to ImportedStock format
      const mappedStocks = stocks.map(stock => ({
        symbol: stock.symbol,
        name: stock.name || '',
        quantity: stock.shares,  // ✅ Map shares to quantity
        avgPrice: stock.avgPrice || 0,
        costBasis: stock.costBasis || 0,
        unrealizedGainPercent: stock.unrealizedGainPercent || 0,
        unrealizedGainDollar: stock.unrealizedGain || 0,  // ✅ Map unrealizedGain to unrealizedGainDollar
        value: stock.currentValue || 0  // ✅ Map currentValue to value
      }));
      
      const result = addStocksFromImport(accountId, mappedStocks);
      toast.success(`Successfully imported ${result.importedCount} stocks!`);
      return result;
    } catch (error) {
      console.error('Import failed:', error);
      toast.error('Failed to import stocks');
      throw error;
    }
  }}
/>
          {/* Enhanced Encrypted Export/Import */}
          <EncryptedExportImport />
          
          {/* Traditional Export Options */}
          <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                  <Download className="w-4 h-4 text-white" />
                </div>
                Traditional Export
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Export your financial data in standard formats (unencrypted).
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4">
                <Button onClick={exportDataAsJSON} variant="outline" className="justify-start">
                  <Download className="w-4 h-4 mr-2" />
                  Export as JSON
                </Button>
                <Button onClick={exportDataAsCSV} variant="outline" className="justify-start">
                  <Download className="w-4 h-4 mr-2" />
                  Export as CSV
                </Button>
                <Button onClick={exportDataAsTextSummary} variant="outline" className="justify-start">
                  <Download className="w-4 h-4 mr-2" />
                  Export as Text Summary
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="storage" className="space-y-6">
          <StorageInfo />
        </TabsContent>
      </Tabs>
    </div>
  );
}
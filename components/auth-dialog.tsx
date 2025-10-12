import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
import { User, Key, Lock, AlertTriangle, Clock } from "lucide-react";
import { useFinanceStore } from "../store";
import { toast } from "sonner";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const { 
    authState, 
    createProfile, 
    authenticateUser, 
    checkLockoutStatus 
  } = useFinanceStore();
  
  const [mode, setMode] = useState<"login" | "create">(
    authState.profiles.length === 0 ? "create" : "login"
  );
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const lockoutStatus = checkLockoutStatus();

  // Set mode to "create" if no profiles exist
  React.useEffect(() => {
    if (authState.profiles.length === 0) {
      setMode("create");
    } else {
      setMode("login");
    }
  }, [authState.profiles.length]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(""); // Clear error when user types
  };

  const validateForm = () => {
    if (mode === "create") {
      if (!formData.name.trim()) {
        setError("Name is required");
        toast.error("Name is required");
        return false;
      }
      if (!formData.username.trim()) {
        setError("Username is required");
        toast.error("Username is required");
        return false;
      }
      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters");
        toast.error("Password must be at least 6 characters");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        toast.error("Passwords do not match");
        return false;
      }
      // Check if username already exists
      if (authState.profiles.some(p => p.username === formData.username.trim())) {
        setError("Username already exists");
        toast.error("Username already exists");
        return false;
      }
    } else {
      if (!formData.username.trim()) {
        setError("Please enter your username");
        toast.error("Please enter your username");
        return false;
      }
      if (!formData.password) {
        setError("Please enter your password");
        toast.error("Please enter your password");
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (lockoutStatus.isLockedOut) {
      setError("Account is locked. Please wait before trying again.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      if (mode === "create") {
        const result = createProfile(
          formData.name.trim(),
          formData.username.trim(),
          formData.password
        );

        if (result.success) {
          toast.success("Profile created successfully! Please sign in with your credentials.");
          setFormData({ name: "", username: "", password: "", confirmPassword: "" });
          setMode("login");
        } else {
          setError(result.error || "Failed to create profile");
          toast.error(result.error || "Failed to create profile");
        }
      } else {
        const result = authenticateUser(formData.username.trim(), formData.password);
        
        if (result.success) {
          toast.success("Welcome back!");
          setFormData({ name: "", username: "", password: "", confirmPassword: "" });
        } else {
          const errorMessage = result.error || "Authentication failed";
          setError(errorMessage);
          toast.error(errorMessage);
          
          const newLockoutStatus = checkLockoutStatus();
          if (newLockoutStatus.isLockedOut) {
            const lockoutMsg = `Too many failed attempts. Account locked for 24 hours.`;
            setError(lockoutMsg);
            toast.error(lockoutMsg);
          } else if (newLockoutStatus.remainingAttempts < 3) {
            const attemptsMsg = `${errorMessage} ${newLockoutStatus.remainingAttempts} attempts remaining.`;
            setError(attemptsMsg);
          }
        }
      }
    } catch (err) {
      const errorMsg = "An unexpected error occurred";
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", username: "", password: "", confirmPassword: "" });
    setError("");
  };

  const switchMode = () => {
    setMode(mode === "login" ? "create" : "login");
    resetForm();
  };

  if (lockoutStatus.isLockedOut) {
    return (
      <Dialog open={open} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md" hideClose>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Lock className="w-5 h-5" />
              Account Locked
            </DialogTitle>
            <DialogDescription>
              Your account has been temporarily locked due to multiple failed login attempts.
            </DialogDescription>
          </DialogHeader>
          
          <Card className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <AlertTriangle className="w-16 h-16 mx-auto text-red-500" />
                <div>
                  <h3 className="font-medium text-red-800 dark:text-red-200">Security Lockout Active</h3>
                  <p className="text-sm text-red-600 dark:text-red-400 mt-2">
                    Access will be restored in {lockoutStatus.remainingTime}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-red-500">
                  <Clock className="w-4 h-4" />
                  Lockout expires: {new Date(lockoutStatus.lockedUntil!).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" hideClose={authState.profiles.length === 0 || !authState.isAuthenticated}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "create" ? (
              <>
                <User className="w-5 h-5 text-blue-600" />
                Create Profile
              </>
            ) : (
              <>
                <Key className="w-5 h-5 text-green-600" />
                Welcome Back
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {mode === "create" 
              ? "Create your profile to get started with the finance app"
              : "Enter your credentials to access your account"
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "create" && (
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                disabled={loading}
              />
            </div>
          )}

          <div>
            <Label htmlFor="username">Username *</Label>
            <Input
              id="username"
              placeholder={mode === "create" ? "Choose a username" : "Enter your username"}
              value={formData.username}
              onChange={(e) => handleInputChange("username", e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <Label htmlFor="password">Password *</Label>
            <Input
              id="password"
              type="password"
              placeholder={mode === "create" ? "Create a password (min 6 characters)" : "Enter your password"}
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              disabled={loading}
            />
          </div>

          {mode === "create" && (
            <div>
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                disabled={loading}
              />
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loading}
          >
            {loading ? "Processing..." : mode === "create" ? "Create Profile" : "Sign In"}
          </Button>
        </form>

        {authState.profiles.length > 0 && (
          <>
            <Separator />
            <div className="text-center">
              <Button 
                variant="ghost" 
                onClick={switchMode}
                disabled={loading}
                className="text-sm"
              >
                {mode === "create" 
                  ? "Already have an account? Sign in" 
                  : "Need to create a new profile? Create one"
                }
              </Button>
            </div>
          </>
        )}

        {!authState.isAuthenticated && lockoutStatus.remainingAttempts < 3 && (
          <div className="p-3 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-600 dark:text-yellow-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {lockoutStatus.remainingAttempts} login attempts remaining before 24-hour lockout
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Eye, EyeOff, Apple, Chrome, AlertCircle, CheckCircle, Shield, Lock, UserPlus, LogIn, Sun, Moon, Monitor } from 'lucide-react';
import { useFinanceStore } from '../store';
import { toast } from 'sonner';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ForgotPasswordDialog } from './ForgotPasswordDialog';
import { useTheme } from './theme-provider';

interface SecurityQuestion {
  id: string;
  question: string;
}

const SECURITY_QUESTIONS: SecurityQuestion[] = [
  { id: 'pet', question: "What was the name of your first pet?" },
  { id: 'school', question: "What elementary school did you attend?" },
  { id: 'city', question: "In what city were you born?" },
  { id: 'mother', question: "What is your mother's maiden name?" },
  { id: 'car', question: "What was the make of your first car?" },
  { id: 'street', question: "What street did you grow up on?" },
  { id: 'book', question: "What is your favorite book?" },
  { id: 'teacher', question: "What was your favorite teacher's name?" }
];

interface PasswordStrength {
  score: number;
  feedback: string[];
  isStrong: boolean;
}

function calculatePasswordStrength(password: string): PasswordStrength {
  let score = 0;
  const feedback: string[] = [];
  
  if (password.length >= 8) score += 25;
  else feedback.push("Use at least 8 characters");
  
  if (/[a-z]/.test(password)) score += 15;
  else feedback.push("Add lowercase letters");
  
  if (/[A-Z]/.test(password)) score += 15;
  else feedback.push("Add uppercase letters");
  
  if (/[0-9]/.test(password)) score += 15;
  else feedback.push("Add numbers");
  
  if (/[^A-Za-z0-9]/.test(password)) score += 20;
  else feedback.push("Add special characters (!@#$%^&*)");
  
  if (password.length >= 12) score += 10;
  
  return {
    score: Math.min(score, 100),
    feedback,
    isStrong: score >= 80
  };
}

function getPasswordStrengthColor(score: number): string {
  if (score < 30) return "bg-red-500";
  if (score < 60) return "bg-yellow-500";
  if (score < 80) return "bg-blue-500";
  return "bg-green-500";
}

function getPasswordStrengthText(score: number): string {
  if (score < 30) return "Weak";
  if (score < 60) return "Fair";
  if (score < 80) return "Good";
  return "Strong";
}

export function LoginScreen() {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    password: '',
    confirmPassword: '',
    securityQuestion1: '',
    securityAnswer1: '',
    securityQuestion2: '',
    securityAnswer2: '',
    rememberMe: false
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showAccountCreated, setShowAccountCreated] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength>({ score: 0, feedback: [], isStrong: false });

  const { 
    authenticateUser, 
    createProfile, 
    authState, 
    addAuditLog,
    profiles
  } = useFinanceStore();

  useEffect(() => {
    if (formData.password) {
      setPasswordStrength(calculatePasswordStrength(formData.password));
    } else {
      setPasswordStrength({ score: 0, feedback: [], isStrong: false });
    }
  }, [formData.password]);

  // Auto-switch to signup tab if no profiles exist
  useEffect(() => {
    console.log('📊 Available profiles:', profiles);
    if (profiles.length === 0) {
      setActiveTab('signup');
      console.log('🔄 No profiles found, switching to signup tab');
    }
  }, [profiles.length]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (activeTab === 'signup' && !passwordStrength.isStrong) {
      newErrors.password = 'Password does not meet strength requirements';
    }

    if (activeTab === 'signup') {
      if (!formData.fullName.trim()) {
        newErrors.fullName = 'Full name is required';
      }

      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }

      if (!formData.securityQuestion1 || !formData.securityAnswer1.trim()) {
        newErrors.security1 = 'First security question and answer are required';
      }

      if (!formData.securityQuestion2 || !formData.securityAnswer2.trim()) {
        newErrors.security2 = 'Second security question and answer are required';
      }

      if (formData.securityQuestion1 === formData.securityQuestion2) {
        newErrors.security2 = 'Please choose different security questions';
      }

      // Check if username already exists
      if (profiles.some(profile => profile.username.toLowerCase() === formData.username.toLowerCase())) {
        newErrors.username = 'Username already exists';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (activeTab === 'signin') {
        console.log('🚀 Starting sign in process for:', formData.username);
        console.log('🔐 Sign in credentials:', { 
          username: formData.username, 
          password: formData.password.slice(0, 3) + '***' 
        });
        console.log('👥 Current auth state before sign in:', {
          isAuthenticated: authState.isAuthenticated,
          currentProfileId: authState.currentProfileId,
          profileCount: profiles.length
        });
        
        const result = authenticateUser(formData.username, formData.password);
        console.log('📊 Authentication result:', result);
        
        // Force a small delay to ensure state updates
        setTimeout(() => {
          console.log('👥 Auth state after sign in attempt:', {
            isAuthenticated: authState.isAuthenticated,
            currentProfileId: authState.currentProfileId
          });
        }, 100);
        
        if (result.success) {
          console.log('✅ Sign in successful, adding audit log...');
          addAuditLog({
            action: 'login',
            details: `User ${formData.username} logged in successfully`,
            ipAddress: 'local',
            userAgent: navigator.userAgent
          });
          toast.success('Welcome back!');
          console.log('✅ Sign in process completed successfully');
          
          // Clear form on successful sign in
          setFormData(prev => ({
            ...prev,
            password: ''
          }));
        } else {
          console.log('❌ Sign in failed:', result.error);
          addAuditLog({
            action: 'login_failed',
            details: `Failed login attempt for ${formData.username}: ${result.error}`,
            ipAddress: 'local',
            userAgent: navigator.userAgent
          });
          setErrors({ general: result.error || 'Invalid credentials' });
        }
      } else {
        const result = createProfile(
          formData.fullName,
          formData.username,
          formData.password,
          {
            question1: formData.securityQuestion1,
            answer1: formData.securityAnswer1.toLowerCase().trim(),
            question2: formData.securityQuestion2,
            answer2: formData.securityAnswer2.toLowerCase().trim()
          }
        );

        if (result.success) {
          addAuditLog({
            action: 'register',
            details: `New user ${formData.username} registered successfully`,
            ipAddress: 'local',
            userAgent: navigator.userAgent
          });
          
          console.log('✅ Profile created successfully, checking auth state...');
          console.log('👥 Auth state after profile creation:', {
            isAuthenticated: authState.isAuthenticated,
            currentProfileId: authState.currentProfileId
          });
          
          // Check if user is now authenticated (auto-login after profile creation)
          setTimeout(() => {
            if (authState.isAuthenticated) {
              console.log('🎉 User automatically authenticated after profile creation');
              toast.success('Account created and signed in successfully!');
            } else {
              console.log('ℹ️ Showing account creation success dialog');
              setShowAccountCreated(true);
            }
          }, 100);
        } else {
          addAuditLog({
            action: 'register_failed',
            details: `Failed registration attempt for ${formData.username}: ${result.error}`,
            ipAddress: 'local',
            userAgent: navigator.userAgent
          });
          setErrors({ general: result.error || 'Registration failed' });
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setErrors({ general: errorMessage });
      addAuditLog({
        action: activeTab === 'signin' ? 'login_error' : 'register_error',
        details: `Error during ${activeTab}: ${errorMessage}`,
        ipAddress: 'local',
        userAgent: navigator.userAgent
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    if (errors.general) {
      setErrors(prev => ({ ...prev, general: '' }));
    }
  };

  const handleSocialLogin = (provider: string) => {
    addAuditLog({
      action: 'social_login_attempt',
      details: `Attempted ${provider} login (not implemented)`,
      ipAddress: 'local',
      userAgent: navigator.userAgent
    });
    toast.info(`${provider} login will be available in a future update`);
  };

  const handleForgotPassword = () => {
    if (!formData.username.trim()) {
      setErrors({ username: 'Please enter your username first' });
      return;
    }
    
    setShowForgotPassword(true);
  };

  const handleAccountCreatedClose = () => {
    setShowAccountCreated(false);
    // Switch to signin tab and pre-fill username
    setActiveTab('signin');
    setFormData(prev => ({
      ...prev,
      password: '', // Clear password for security
      confirmPassword: '',
      securityQuestion1: '',
      securityAnswer1: '',
      securityQuestion2: '',
      securityAnswer2: ''
    }));
    // Show success message
    toast.success('Account created successfully! Please sign in with your new credentials.');
  };

  const resetForm = () => {
    setFormData({
      username: '',
      fullName: '',
      password: '',
      confirmPassword: '',
      securityQuestion1: '',
      securityAnswer1: '',
      securityQuestion2: '',
      securityAnswer2: '',
      rememberMe: false
    });
    setErrors({});
  };

  const switchTab = (tab: 'signin' | 'signup') => {
    // Prevent switching to signin if no profiles exist
    if (tab === 'signin' && profiles.length === 0) {
      toast.error('No accounts exist yet. Please create your first account.');
      return;
    }
    setActiveTab(tab);
    resetForm();
  };

  const getThemeIcon = () => {
    switch (theme) {
      case 'light':
        return <Sun className="w-4 h-4" />;
      case 'dark':
        return <Moon className="w-4 h-4" />;
      case 'system':
        return <Monitor className="w-4 h-4" />;
      default:
        return <Sun className="w-4 h-4" />;
    }
  };

  const cycleTheme = () => {
    const themes: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center p-4 relative">
      {/* Background Image */}
      <div className="absolute inset-0 overflow-hidden">
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1640451859877-1374a1155215?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW5hbmNpYWwlMjB0ZWNobm9sb2d5JTIwbW9kZXJuJTIwZ3JhZGllbnR8ZW58MXx8fHwxNzU5NjU1MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080"
          alt="Financial Technology Background"
          className="w-full h-full object-cover opacity-20 dark:opacity-10"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50/80 via-blue-50/90 to-purple-50/80 dark:from-slate-900/90 dark:via-blue-900/95 dark:to-purple-900/90"></div>
      </div>

      {/* Theme Toggle Button */}
      <div className="absolute top-6 right-6 z-20">
        <Button
          variant="outline"
          size="sm"
          onClick={cycleTheme}
          className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-blue-200 dark:border-blue-800 hover:bg-white/90 dark:hover:bg-slate-900/90 transition-all duration-200"
          title={`Current theme: ${theme}. Click to cycle through themes.`}
        >
          {getThemeIcon()}
          <span className="ml-2 text-xs font-medium capitalize">{theme}</span>
        </Button>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            {activeTab === 'signin' ? 'Sign in to your account' : 'Create your account'}
          </h1>
          <p className="text-muted-foreground">
            {activeTab === 'signin' 
              ? 'Welcome back to your personal finance manager' 
              : 'Join thousands managing their finances securely'
            }
          </p>
        </div>

        {/* Main Form Card */}
        <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-blue-200 dark:border-blue-800 shadow-xl">
          <CardHeader className="space-y-1 pb-4">
            <Tabs value={activeTab} onValueChange={(value) => switchTab(value as 'signin' | 'signup')} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-muted/50">
                <TabsTrigger 
                  value="signin" 
                  className={`flex items-center gap-2 ${profiles.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={profiles.length === 0}
                >
                  <LogIn className="w-4 h-4" />
                  Sign In
                  {profiles.length === 0 && (
                    <div className="ml-1 w-2 h-2 bg-red-500 rounded-full" title="No accounts exist" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="signup" className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  Sign Up
                  {profiles.length === 0 && (
                    <div className="ml-1 w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Create your first account" />
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            
            {/* No Profiles Message */}
            {profiles.length === 0 && (
              <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                <UserPlus className="w-4 h-4" />
                <AlertDescription>
                  Welcome! This appears to be your first time using the app. Please create your account to get started with managing your finances securely.
                </AlertDescription>
              </Alert>
            )}
          </CardHeader>

          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* General Error */}
              {errors.general && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{errors.general}</AlertDescription>
                </Alert>
              )}

              {/* Sign Up: Full Name */}
              {activeTab === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    className={errors.fullName ? 'border-red-500' : ''}
                  />
                  {errors.fullName && (
                    <p className="text-sm text-red-500">{errors.fullName}</p>
                  )}
                </div>
              )}

              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className={errors.username ? 'border-red-500' : ''}
                />
                {errors.username && (
                  <p className="text-sm text-red-500">{errors.username}</p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className={errors.password ? 'border-red-500 pr-10' : 'pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-red-500">{errors.password}</p>
                )}

                {/* Password Strength Indicator (Sign Up) */}
                {activeTab === 'signup' && formData.password && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Password Strength:</span>
                      <span className={`font-medium ${passwordStrength.score >= 80 ? 'text-green-600' : passwordStrength.score >= 60 ? 'text-blue-600' : passwordStrength.score >= 30 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {getPasswordStrengthText(passwordStrength.score)}
                      </span>
                    </div>
                    <Progress 
                      value={passwordStrength.score} 
                      className="h-2"
                    />
                    {passwordStrength.feedback.length > 0 && (
                      <ul className="text-xs text-muted-foreground space-y-1">
                        {passwordStrength.feedback.map((item, index) => (
                          <li key={index} className="flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 text-yellow-500" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Confirm Password (Sign Up) */}
              {activeTab === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                      className={errors.confirmPassword ? 'border-red-500 pr-10' : 'pr-10'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-sm text-red-500">{errors.confirmPassword}</p>
                  )}
                </div>
              )}

              {/* Security Questions (Sign Up) */}
              {activeTab === 'signup' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Lock className="w-4 h-4" />
                    <span>Security questions help protect your account</span>
                  </div>

                  {/* Security Question 1 */}
                  <div className="space-y-2">
                    <Label>Security Question 1</Label>
                    <Select value={formData.securityQuestion1} onValueChange={(value) => handleInputChange('securityQuestion1', value)}>
                      <SelectTrigger className={errors.security1 ? 'border-red-500' : ''}>
                        <SelectValue placeholder="Choose a security question" />
                      </SelectTrigger>
                      <SelectContent>
                        {SECURITY_QUESTIONS.map((q) => (
                          <SelectItem key={q.id} value={q.id} disabled={q.id === formData.securityQuestion2}>
                            {q.question}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Your answer"
                      value={formData.securityAnswer1}
                      onChange={(e) => handleInputChange('securityAnswer1', e.target.value)}
                      className={errors.security1 ? 'border-red-500' : ''}
                    />
                    {errors.security1 && (
                      <p className="text-sm text-red-500">{errors.security1}</p>
                    )}
                  </div>

                  {/* Security Question 2 */}
                  <div className="space-y-2">
                    <Label>Security Question 2</Label>
                    <Select value={formData.securityQuestion2} onValueChange={(value) => handleInputChange('securityQuestion2', value)}>
                      <SelectTrigger className={errors.security2 ? 'border-red-500' : ''}>
                        <SelectValue placeholder="Choose a different security question" />
                      </SelectTrigger>
                      <SelectContent>
                        {SECURITY_QUESTIONS.map((q) => (
                          <SelectItem key={q.id} value={q.id} disabled={q.id === formData.securityQuestion1}>
                            {q.question}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Your answer"
                      value={formData.securityAnswer2}
                      onChange={(e) => handleInputChange('securityAnswer2', e.target.value)}
                      className={errors.security2 ? 'border-red-500' : ''}
                    />
                    {errors.security2 && (
                      <p className="text-sm text-red-500">{errors.security2}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Remember Me & Forgot Password (Sign In) */}
              {activeTab === 'signin' && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="remember"
                      checked={formData.rememberMe}
                      onCheckedChange={(checked) => handleInputChange('rememberMe', !!checked)}
                    />
                    <Label htmlFor="remember" className="text-sm cursor-pointer">Remember me</Label>
                  </div>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {activeTab === 'signin' ? 'Signing In...' : 'Creating Account...'}
                  </div>
                ) : (
                  activeTab === 'signin' ? 'Sign In' : 'Create Account'
                )}
              </Button>
            </form>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted-foreground/20" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            {/* Social Login Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialLogin('Google')}
                className="flex items-center gap-2"
              >
                <Chrome className="w-4 h-4" />
                Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialLogin('Apple')}
                className="flex items-center gap-2"
              >
                <Apple className="w-4 h-4" />
                Apple
              </Button>
            </div>

            {/* Bottom Text */}
            <div className="text-center text-sm text-muted-foreground">
              {activeTab === 'signin' ? (
                <>
                  Not a member?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('signup')}
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    Start your free account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('signin')}
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    Sign in here
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 text-xs text-muted-foreground bg-white/50 dark:bg-slate-900/50 px-3 py-2 rounded-full backdrop-blur-sm">
            <Shield className="w-3 h-3" />
            <span>Your data is encrypted and stored locally on your device</span>
          </div>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <ForgotPasswordDialog
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
        initialUsername={formData.username}
      />

      {/* Account Created Success Dialog */}
      <Dialog open={showAccountCreated} onOpenChange={setShowAccountCreated}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Account Created Successfully!
            </DialogTitle>
            <DialogDescription>
              Your account has been created and is ready to use. You can now sign in with your credentials.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-medium text-green-900 dark:text-green-100">Welcome to your Finance App!</h4>
                  <p className="text-sm text-green-700 dark:text-green-200">
                    Username: <span className="font-medium">{formData.username}</span>
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-200">
                    Security questions have been set up for account recovery.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="w-3 h-3" />
              <span>Your data is encrypted and stored securely on your device</span>
            </div>

            <Button 
              onClick={handleAccountCreatedClose}
              className="w-full"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Continue to Sign In
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { AlertCircle } from 'lucide-react';
import { useFinanceStore } from '../store';
import { toast } from 'sonner';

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

function getPasswordStrengthText(score: number): string {
  if (score < 30) return "Weak";
  if (score < 60) return "Fair";
  if (score < 80) return "Good";
  return "Strong";
}

interface ForgotPasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialUsername?: string;
}

export function ForgotPasswordDialog({ isOpen, onClose, initialUsername = '' }: ForgotPasswordDialogProps) {
  const { profiles, resetPassword } = useFinanceStore();
  
  const [step, setStep] = useState<'username' | 'questions' | 'password'>('username');
  const [formData, setFormData] = useState({
    username: initialUsername,
    answer1: '',
    answer2: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [securityQuestions, setSecurityQuestions] = useState<{question1: string; question2: string} | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (initialUsername) {
      setFormData(prev => ({ ...prev, username: initialUsername }));
    }
  }, [initialUsername]);

  const handleClose = () => {
    setStep('username');
    setFormData({
      username: initialUsername,
      answer1: '',
      answer2: '',
      newPassword: '',
      confirmNewPassword: ''
    });
    setSecurityQuestions(null);
    setErrors({});
    onClose();
  };

  const handleUsernameSubmit = () => {
    const profile = profiles.find(p => p.username === formData.username);
    if (!profile) {
      setErrors({ username: 'Username not found' });
      return;
    }

    // Need to select two random security questions for the user
    const questions = SECURITY_QUESTIONS;
    if (questions.length < 2) {
      setErrors({ username: 'Security questions configuration error' });
      return;
    }

    // Get two random questions
    const shuffled = [...questions].sort(() => 0.5 - Math.random());
    const [q1, q2] = shuffled.slice(0, 2);

    if (!q1 || !q2) {
      setErrors({ username: 'Security questions configuration error' });
      return;
    }

    setSecurityQuestions({
      question1: q1.question,
      question2: q2.question
    });
    setStep('questions');
    setErrors({});
  };

  const handlePasswordSubmit = () => {
    if (formData.newPassword !== formData.confirmNewPassword) {
      setErrors({ password: 'Passwords do not match' });
      return;
    }

    const passwordStrength = calculatePasswordStrength(formData.newPassword);
    if (!passwordStrength.isStrong) {
      setErrors({ password: 'Password does not meet strength requirements' });
      return;
    }

    const result = resetPassword(
      formData.username,
      formData.answer1,
      formData.answer2,
      formData.newPassword
    );

    if (result.success) {
      toast.success('Password reset successfully! You can now sign in with your new password.');
      handleClose();
    } else {
      setErrors({ password: result.error || 'Password reset failed' });
    }
  };

  const passwordStrength = calculatePasswordStrength(formData.newPassword);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset Password</DialogTitle>
          <DialogDescription>
            {step === 'username' && 'Enter your username to begin password reset'}
            {step === 'questions' && 'Answer your security questions'}
            {step === 'password' && 'Create a new password'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {step === 'username' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="resetUsername">Username</Label>
                <Input
                  id="resetUsername"
                  value={formData.username}
                  onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                  placeholder="Enter your username"
                  className={errors.username ? 'border-red-500' : ''}
                />
                {errors.username && (
                  <p className="text-sm text-red-500">{errors.username}</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleClose}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleUsernameSubmit} 
                  className="flex-1"
                  disabled={!formData.username.trim()}
                >
                  Continue
                </Button>
              </div>
            </>
          )}

          {step === 'questions' && securityQuestions && (
            <>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{securityQuestions.question1}</Label>
                  <Input
                    value={formData.answer1}
                    onChange={(e) => setFormData(prev => ({ ...prev, answer1: e.target.value }))}
                    placeholder="Your answer"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{securityQuestions.question2}</Label>
                  <Input
                    value={formData.answer2}
                    onChange={(e) => setFormData(prev => ({ ...prev, answer2: e.target.value }))}
                    placeholder="Your answer"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setStep('username')}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  onClick={() => setStep('password')} 
                  className="flex-1"
                  disabled={!formData.answer1.trim() || !formData.answer2.trim()}
                >
                  Continue
                </Button>
              </div>
            </>
          )}

          {step === 'password' && (
            <>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={formData.newPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Enter new password"
                  />
                  {formData.newPassword && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Password Strength:</span>
                        <span className={`font-medium ${passwordStrength.score >= 80 ? 'text-green-600' : passwordStrength.score >= 60 ? 'text-blue-600' : passwordStrength.score >= 30 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {getPasswordStrengthText(passwordStrength.score)}
                        </span>
                      </div>
                      <Progress value={passwordStrength.score} className="h-2" />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                  <Input
                    id="confirmNewPassword"
                    type="password"
                    value={formData.confirmNewPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, confirmNewPassword: e.target.value }))}
                    placeholder="Confirm new password"
                  />
                </div>
                {errors.password && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{errors.password}</AlertDescription>
                  </Alert>
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setStep('questions')}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  onClick={handlePasswordSubmit} 
                  className="flex-1"
                  disabled={!formData.newPassword || !formData.confirmNewPassword}
                >
                  Reset Password
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
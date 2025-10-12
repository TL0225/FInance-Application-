import { createContext, useContext, useEffect, ReactNode, useState } from 'react';
import { useFinanceStore } from '../store';
import { PasswordPrompt } from './PasswordPrompt';
import { LoginScreen } from './LoginScreen';
import { EncryptionErrorHandler } from './EncryptionErrorHandler';

interface AuthContextType {
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

function AuthProvider({ children }: AuthProviderProps) {
  // Use multiple approaches to access the store to ensure we get updates
  const store = useFinanceStore();
  
  // CRITICAL FIX: Use direct store access instead of broken selector
  // The selector useFinanceStore((state) => state.authState) returns undefined
  // but store.authState works correctly
  const authState = store.authState;
  
  // These are functions in the store, not direct state properties
  const isEncryptionEnabled = store.isEncryptionEnabled();
  const hasEncryptionPassword = store.hasEncryptionPassword();
  
  // Force re-render tracking with a render counter
  const [renderCount, setRenderCount] = useState(0);
  
  // Force a re-check of the store state
  console.log('🔄 AuthProvider: Direct store check (render #' + renderCount + '):', {
    storeIsAuthenticated: store.authState?.isAuthenticated,
    storeCurrentProfileId: store.authState?.currentProfileId,
    authStateIsAuthenticated: authState?.isAuthenticated,
    authStateCurrentProfileId: authState?.currentProfileId,
    isEncryptionEnabled,
    hasEncryptionPassword,
    timestamp: new Date().toISOString()
  });

  // Force re-render when auth state changes
  useEffect(() => {
    setRenderCount(prev => prev + 1);
    console.log('🔄 AuthProvider: useEffect triggered by auth state change');
  }, [authState?.isAuthenticated, authState?.currentProfileId]);

  // Add a state variable to force re-renders
  const [forceUpdate, setForceUpdate] = useState(0);

  // Emergency mechanism to force re-render every few seconds to check for state changes
  useEffect(() => {
    const forceUpdateInterval = setInterval(() => {
      console.log('🔄 AuthProvider: Force update check - current auth state:', {
        isAuthenticated: authState?.isAuthenticated,
        currentProfileId: authState?.currentProfileId,
        timestamp: new Date().toISOString()
      });
      setForceUpdate(prev => prev + 1);
    }, 2000); // Check every 2 seconds

    console.log('🔄 AuthProvider: Started force update polling');

    return () => {
      clearInterval(forceUpdateInterval);
      console.log('🔄 AuthProvider: Stopped force update polling');
    };
  }, []);
  
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [needsEncryptionPassword, setNeedsEncryptionPassword] = useState(false);
  const [encryptionError, setEncryptionError] = useState<Error | null>(null);

  // Monitor authentication state changes
  useEffect(() => {
    console.log('🔄 AuthProvider: Authentication state changed:', {
      isAuthenticated: authState?.isAuthenticated,
      currentProfileId: authState?.currentProfileId,
      authStateExists: !!authState,
      timestamp: new Date().toISOString()
    });
    
    // Additional debug: Check if we should be showing the main app
    if (authState?.isAuthenticated) {
      console.log('✅ User is authenticated - should show main app');
    } else {
      console.log('❌ User is NOT authenticated - should show login screen');
    }
  }, [authState?.isAuthenticated, authState?.currentProfileId]);

  // Track the entire authState object for deeper debugging
  useEffect(() => {
    console.log('📊 Complete authState object:', JSON.stringify(authState, null, 2));
  }, [authState]);

  // Check for encryption requirements
  useEffect(() => {
    const checkEncryptionStatus = async () => {
      try {
        console.log('🔐 Checking encryption status:', {
          isEncryptionEnabled,
          hasEncryptionPassword,
          needsPassword: isEncryptionEnabled && !hasEncryptionPassword
        });
        
        if (isEncryptionEnabled && !hasEncryptionPassword) {
          console.log('🔑 Password required for encrypted data');
          setNeedsEncryptionPassword(true);
          setShowPasswordPrompt(true);
        } else {
          console.log('✅ No encryption password needed');
          setNeedsEncryptionPassword(false);
        }
      } catch (error) {
        console.error('Error checking encryption status:', error);
        if (error instanceof Error && 
            (error.message.includes('decrypt') || 
             error.message.includes('password') || 
             error.message.includes('corrupted') ||
             error.message.includes('OperationError'))) {
          setEncryptionError(error);
        }
      }
    };
    
    checkEncryptionStatus();
  }, [isEncryptionEnabled, hasEncryptionPassword]);

  const contextValue: AuthContextType = {
    isAuthenticated: authState?.isAuthenticated || false,
  };

  // Detailed debug auth state with decision logic
  const renderDecision = {
    hasEncryptionError: !!encryptionError,
    isAuthenticated: authState?.isAuthenticated || false,
    needsEncryptionPassword,
    showPasswordPrompt,
    authStateExists: !!authState,
    
    // Decision logic
    willShowEncryptionError: !!encryptionError,
    willShowLoginScreen: !(authState?.isAuthenticated) && !needsEncryptionPassword && !encryptionError,
    willShowPasswordPrompt: needsEncryptionPassword && showPasswordPrompt && !encryptionError,
    willShowMainApp: (authState?.isAuthenticated) && !needsEncryptionPassword && !showPasswordPrompt && !encryptionError
  };

  console.log('🔍 AuthProvider render decision:', renderDecision);
  
  // Log which component will be rendered
  if (renderDecision.willShowEncryptionError) {
    console.log('🚨 AuthProvider: Will render EncryptionErrorHandler');
  } else if (renderDecision.willShowLoginScreen) {
    console.log('🔐 AuthProvider: Will render LoginScreen');
  } else if (renderDecision.willShowPasswordPrompt) {
    console.log('🔑 AuthProvider: Will render PasswordPrompt');
  } else if (renderDecision.willShowMainApp) {
    console.log('🎉 AuthProvider: Will render Main App');
  } else {
    console.log('❓ AuthProvider: Unexpected render state - check logic');
  }

  const handlePasswordSuccess = () => {
    setNeedsEncryptionPassword(false);
    setShowPasswordPrompt(false);
    setEncryptionError(null);
  };

  const handlePasswordCancel = () => {
    // User cancelled password entry - they can't access encrypted data
    setShowPasswordPrompt(false);
    // Keep needsEncryptionPassword true so they're prompted again if needed
  };

  const handleRetryEncryption = () => {
    setEncryptionError(null);
    setShowPasswordPrompt(true);
  };

  const handleRecoveryComplete = () => {
    setEncryptionError(null);
    setNeedsEncryptionPassword(false);
    setShowPasswordPrompt(false);
    // The store has been reset, so we'll show the login screen
  };

  // Show encryption error handler if there's an encryption error
  if (encryptionError) {
    console.log('🚨 RENDERING: EncryptionErrorHandler');
    return (
      <AuthContext.Provider value={contextValue}>
        <EncryptionErrorHandler
          error={encryptionError}
          onRetry={handleRetryEncryption}
          onRecovery={handleRecoveryComplete}
        />
      </AuthContext.Provider>
    );
  }

  // Show login screen if not authenticated
  if (!(authState?.isAuthenticated) && !needsEncryptionPassword) {
    console.log('🔐 RENDERING: LoginScreen (User not authenticated)');
    console.log('🔍 Auth check details:', {
      isAuthenticated: authState?.isAuthenticated,
      authStateExists: !!authState,
      needsEncryptionPassword,
      reason: 'User is not authenticated'
    });
    return (
      <AuthContext.Provider value={contextValue}>
        <LoginScreen />
      </AuthContext.Provider>
    );
  }

  // Show password prompt for encrypted data if needed
  if (needsEncryptionPassword && showPasswordPrompt) {
    console.log('🔑 RENDERING: PasswordPrompt');
    return (
      <AuthContext.Provider value={contextValue}>
        <PasswordPrompt
          isOpen={showPasswordPrompt}
          onClose={handlePasswordCancel}
          onSuccess={handlePasswordSuccess}
          title="Unlock Encrypted Data"
          description="Your financial data is encrypted. Please enter your encryption password to continue."
        />
      </AuthContext.Provider>
    );
  }

  console.log('🎉 RENDERING: Main App (User successfully authenticated)');
  console.log('✅ Final auth state verification:', {
    isAuthenticated: authState?.isAuthenticated,
    currentProfileId: authState?.currentProfileId,
    authStateExists: !!authState,
    needsEncryptionPassword,
    showPasswordPrompt,
    hasEncryptionError: !!encryptionError
  });
  
  // TEMPORARY DEBUG: Force show main app if user is authenticated
  if (authState?.isAuthenticated) {
    console.log('🚀 FORCE RENDERING MAIN APP - User is authenticated!');
  }
  
  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook for consuming auth context
const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Export both the provider and hook
export { AuthProvider, useAuth };
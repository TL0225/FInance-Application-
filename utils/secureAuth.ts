/**
 * Secure Authentication Utilities
 * Implements secure password hashing and verification using Argon2/PBKDF2
 */

import { hashPassword, verifyPassword } from './cryptoUtils';
import { UserProfile } from '../types';

/**
 * Create a new user profile with secure password hashing
 */
export async function createSecureUserProfile(
  id: string,
  name: string,
  username: string,
  password: string
): Promise<UserProfile> {
  try {
    console.log('🔐 Creating secure user profile...');
    
    // Hash the password securely
    const { hash, salt, method } = await hashPassword(password);
    
    const profile: UserProfile = {
      id,
      name,
      username,
      password: '', // Keep empty for security
      passwordHash: hash,
      passwordSalt: Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join(''),
      passwordMethod: method,
      createdDate: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };
    
    console.log(`✅ Secure user profile created using ${method} hashing`);
    return profile;
  } catch (error) {
    console.error('❌ Failed to create secure user profile:', error);
    throw new Error('Failed to create user profile');
  }
}

/**
 * Verify user password against stored secure hash
 */
export async function verifyUserPassword(
  profile: UserProfile,
  password: string
): Promise<boolean> {
  try {
    // Handle legacy profiles with plain text passwords
    if (!profile.passwordHash || !profile.passwordSalt || !profile.passwordMethod) {
      console.warn('⚠️ Legacy password format detected');
      return profile.password === password;
    }
    
    // Convert salt back to Uint8Array
    const saltArray = new Uint8Array(
      profile.passwordSalt.match(/.{2}/g)?.map(byte => parseInt(byte, 16)) || []
    );
    
    if (saltArray.length === 0) {
      console.error('❌ Invalid salt format');
      return false;
    }
    
    // Verify using secure hash
    const isValid = await verifyPassword(
      password,
      profile.passwordHash,
      saltArray,
      profile.passwordMethod as 'Argon2' | 'PBKDF2'
    );
    
    if (isValid) {
      console.log(`✅ Password verified using ${profile.passwordMethod}`);
    } else {
      console.log('❌ Password verification failed');
    }
    
    return isValid;
  } catch (error) {
    console.error('❌ Password verification error:', error);
    return false;
  }
}

/**
 * Migrate legacy password to secure hash
 */
export async function migrateLegacyPassword(
  profile: UserProfile,
  password: string
): Promise<UserProfile> {
  try {
    // Verify the legacy password first
    if (profile.password !== password) {
      throw new Error('Password verification failed');
    }
    
    console.log('🔄 Migrating legacy password to secure hash...');
    
    // Create new secure hash
    const { hash, salt, method } = await hashPassword(password);
    
    const updatedProfile: UserProfile = {
      ...profile,
      password: '', // Clear legacy password
      passwordHash: hash,
      passwordSalt: Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join(''),
      passwordMethod: method
    };
    
    console.log(`✅ Password migrated to ${method} hashing`);
    return updatedProfile;
  } catch (error) {
    console.error('❌ Legacy password migration failed:', error);
    throw new Error('Failed to migrate password');
  }
}

/**
 * Update user password with secure hashing
 */
export async function updateUserPassword(
  profile: UserProfile,
  currentPassword: string,
  newPassword: string
): Promise<UserProfile> {
  try {
    // Verify current password
    const isCurrentValid = await verifyUserPassword(profile, currentPassword);
    if (!isCurrentValid) {
      throw new Error('Current password is incorrect');
    }
    
    console.log('🔄 Updating user password...');
    
    // Create new secure hash for new password
    const { hash, salt, method } = await hashPassword(newPassword);
    
    const updatedProfile: UserProfile = {
      ...profile,
      password: '', // Keep empty for security
      passwordHash: hash,
      passwordSalt: Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join(''),
      passwordMethod: method
    };
    
    console.log(`✅ Password updated using ${method} hashing`);
    return updatedProfile;
  } catch (error) {
    console.error('❌ Password update failed:', error);
    throw error;
  }
}

/**
 * Check if a profile uses secure password hashing
 */
export function isSecureProfile(profile: UserProfile): boolean {
  return !!(profile.passwordHash && profile.passwordSalt && profile.passwordMethod);
}

/**
 * Get password security level
 */
export function getPasswordSecurityLevel(profile: UserProfile): {
  level: 'none' | 'legacy' | 'secure';
  method?: string;
  needsMigration: boolean;
} {
  if (!profile.passwordHash && profile.password) {
    return {
      level: 'legacy',
      needsMigration: true
    };
  }
  
  if (profile.passwordHash && profile.passwordMethod) {
    return {
      level: 'secure',
      method: profile.passwordMethod,
      needsMigration: false
    };
  }
  
  return {
    level: 'none',
    needsMigration: true
  };
}

/**
 * Security utilities for authentication
 */
export const SecureAuthUtils = {
  /**
   * Validate password strength before hashing
   */
  validatePasswordStrength(password: string): {
    isValid: boolean;
    score: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length checks
    if (password.length >= 12) score += 3;
    else if (password.length >= 8) score += 2;
    else if (password.length >= 6) score += 1;
    else feedback.push('Password should be at least 8 characters long');

    // Character variety
    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Include lowercase letters');
    
    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Include uppercase letters');
    
    if (/\d/.test(password)) score += 1;
    else feedback.push('Include numbers');
    
    if (/[^a-zA-Z\d]/.test(password)) score += 1;
    else feedback.push('Include special characters');

    // Pattern checks
    if (!/(.)\\1{2,}/.test(password)) score += 1;
    else feedback.push('Avoid repeating characters');

    // Common password checks
    const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'letmein'];
    if (!commonPasswords.some(common => password.toLowerCase().includes(common))) {
      score += 1;
    } else {
      feedback.push('Avoid common passwords');
    }

    return {
      isValid: score >= 6, // Require at least 6 out of 8 criteria
      score,
      feedback
    };
  },

  /**
   * Generate secure random password
   */
  generateSecurePassword(length: number = 16): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    
    return Array.from(array, byte => charset[byte % charset.length]).join('');
  },

  /**
   * Calculate password entropy
   */
  calculatePasswordEntropy(password: string): number {
    const charset = new Set(password).size;
    return password.length * Math.log2(charset);
  }
};
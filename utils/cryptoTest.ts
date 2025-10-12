/**
 * Crypto Test Utilities
 * Tests the encryption system to ensure it's working correctly
 */

import { 
  encryptData, 
  decryptData, 
  encryptJSON, 
  decryptJSON, 
  testCryptoSupport,
  SecurityUtils,
  benchmarkEncryption 
} from './cryptoUtils';

// Test data structure
interface TestData {
  name: string;
  accounts: Array<{
    id: string;
    name: string;
    balance: number;
    type: string;
  }>;
  transactions: Array<{
    id: string;
    amount: number;
    description: string;
    date: string;
  }>;
  sensitiveInfo: {
    ssn: string;
    bankAccount: string;
    creditCard: string;
  };
}

const testData: TestData = {
  name: "John Doe",
  accounts: [
    { id: "1", name: "Checking", balance: 5000.50, type: "checking" },
    { id: "2", name: "Savings", balance: 15000.75, type: "savings" },
    { id: "3", name: "Credit Card", balance: -1250.25, type: "credit_card" }
  ],
  transactions: [
    { id: "1", amount: -45.67, description: "Grocery Store", date: "2024-01-15" },
    { id: "2", amount: 3500.00, description: "Salary Deposit", date: "2024-01-15" },
    { id: "3", amount: -125.00, description: "Electric Bill", date: "2024-01-14" }
  ],
  sensitiveInfo: {
    ssn: "123-45-6789",
    bankAccount: "1234567890",
    creditCard: "4111-1111-1111-1111"
  }
};

/**
 * Runs comprehensive encryption tests
 */
export async function runEncryptionTests(): Promise<{
  success: boolean;
  results: any[];
  errors: string[];
}> {
  const results: any[] = [];
  const errors: string[] = [];
  let allPassed = true;

  console.log('🔧 Starting encryption system tests...');

  try {
    // Test 1: Crypto API Support
    console.log('Test 1: Crypto API Support');
    const cryptoSupported = await testCryptoSupport();
    results.push({
      test: 'Crypto API Support',
      passed: cryptoSupported,
      details: cryptoSupported ? 'Web Crypto API is supported' : 'Web Crypto API not supported'
    });
    
    if (!cryptoSupported) {
      allPassed = false;
      errors.push('Web Crypto API not supported');
      return { success: false, results, errors };
    }

    // Test 2: Basic String Encryption/Decryption
    console.log('Test 2: Basic String Encryption');
    const testString = "Hello, this is a test string with special characters: !@#$%^&*()";
    const testPassword = "test-password-123";
    
    const encrypted = await encryptData(testString, testPassword);
    const decrypted = await decryptData(encrypted, testPassword);
    
    const stringTestPassed = decrypted === testString;
    results.push({
      test: 'String Encryption/Decryption',
      passed: stringTestPassed,
      details: stringTestPassed ? 'Encryption/decryption successful' : `Expected: ${testString}, Got: ${decrypted}`
    });
    
    if (!stringTestPassed) {
      allPassed = false;
      errors.push('String encryption/decryption failed');
    }

    // Test 3: JSON Object Encryption/Decryption
    console.log('Test 3: JSON Object Encryption');
    const encryptedJSON = await encryptJSON(testData, testPassword);
    const decryptedJSON = await decryptJSON<TestData>(encryptedJSON, testPassword);
    
    const jsonTestPassed = JSON.stringify(decryptedJSON) === JSON.stringify(testData);
    results.push({
      test: 'JSON Encryption/Decryption',
      passed: jsonTestPassed,
      details: jsonTestPassed ? 'JSON encryption/decryption successful' : 'JSON data mismatch after encryption/decryption'
    });
    
    if (!jsonTestPassed) {
      allPassed = false;
      errors.push('JSON encryption/decryption failed');
    }

    // Test 4: Wrong Password Protection
    console.log('Test 4: Wrong Password Protection');
    let wrongPasswordProtected = false;
    try {
      await decryptData(encrypted, "wrong-password");
      wrongPasswordProtected = false;
    } catch (error) {
      wrongPasswordProtected = true;
    }
    
    results.push({
      test: 'Wrong Password Protection',
      passed: wrongPasswordProtected,
      details: wrongPasswordProtected ? 'Correctly rejected wrong password' : 'Failed to reject wrong password'
    });
    
    if (!wrongPasswordProtected) {
      allPassed = false;
      errors.push('Wrong password was not rejected');
    }

    // Test 5: Password Strength Validation
    console.log('Test 5: Password Strength Validation');
    const weakPassword = SecurityUtils.validatePasswordStrength("123");
    const strongPassword = SecurityUtils.validatePasswordStrength("StrongPassword123!@#");
    
    const passwordTestPassed = !weakPassword.isStrong && strongPassword.isStrong;
    results.push({
      test: 'Password Strength Validation',
      passed: passwordTestPassed,
      details: passwordTestPassed ? 'Password validation working correctly' : 'Password validation failed'
    });
    
    if (!passwordTestPassed) {
      allPassed = false;
      errors.push('Password strength validation failed');
    }

    // Test 6: Performance Benchmark
    console.log('Test 6: Performance Benchmark');
    const benchmark = await benchmarkEncryption(1024); // 1KB test
    const performanceAcceptable = benchmark.encryptTime < 100 && benchmark.decryptTime < 100; // Less than 100ms
    
    results.push({
      test: 'Performance Benchmark',
      passed: performanceAcceptable,
      details: `Encrypt: ${benchmark.encryptTime.toFixed(2)}ms, Decrypt: ${benchmark.decryptTime.toFixed(2)}ms, Throughput: ${(benchmark.throughput / 1024).toFixed(2)} KB/s`
    });
    
    if (!performanceAcceptable) {
      allPassed = false;
      errors.push('Performance below acceptable threshold');
    }

    // Test 7: Large Data Test
    console.log('Test 7: Large Data Test');
    const largeData = {
      ...testData,
      largeArray: Array(1000).fill(0).map((_, i) => ({
        id: i,
        value: Math.random() * 1000,
        text: `Item ${i} with some text content that makes this larger`
      }))
    };
    
    const largeEncrypted = await encryptJSON(largeData, testPassword);
    const largeDecrypted = await decryptJSON(largeEncrypted, testPassword);
    
    const largeDataTestPassed = JSON.stringify(largeDecrypted) === JSON.stringify(largeData);
    results.push({
      test: 'Large Data Encryption',
      passed: largeDataTestPassed,
      details: largeDataTestPassed ? 'Large data encryption successful' : 'Large data encryption failed'
    });
    
    if (!largeDataTestPassed) {
      allPassed = false;
      errors.push('Large data encryption/decryption failed');
    }

    console.log(`✅ All tests completed. Success: ${allPassed}`);
    
    return {
      success: allPassed,
      results,
      errors
    };

  } catch (error) {
    console.error('❌ Test suite failed:', error);
    errors.push(error instanceof Error ? error.message : 'Unknown error during testing');
    return {
      success: false,
      results,
      errors
    };
  }
}

/**
 * Quick test to verify encryption is working
 */
export async function quickEncryptionTest(): Promise<boolean> {
  try {
    const testData = { message: "Hello, World!", timestamp: Date.now() };
    const password = "test-password";
    
    const encrypted = await encryptJSON(testData, password);
    const decrypted = await decryptJSON(encrypted, password);
    
    return JSON.stringify(testData) === JSON.stringify(decrypted);
  } catch (error) {
    console.error('Quick encryption test failed:', error);
    return false;
  }
}

/**
 * Test encryption with real finance app data structure
 */
export async function testWithFinanceData(data: any, password: string): Promise<{
  success: boolean;
  encryptedSize: number;
  originalSize: number;
  compressionRatio: number;
  timings: {
    encryptTime: number;
    decryptTime: number;
  };
}> {
  const originalData = JSON.stringify(data);
  const originalSize = new Blob([originalData]).size;
  
  const encryptStart = performance.now();
  const encrypted = await encryptJSON(data, password);
  const encryptTime = performance.now() - encryptStart;
  
  const encryptedData = JSON.stringify(encrypted);
  const encryptedSize = new Blob([encryptedData]).size;
  
  const decryptStart = performance.now();
  const decrypted = await decryptJSON(encrypted, password);
  const decryptTime = performance.now() - decryptStart;
  
  const success = JSON.stringify(data) === JSON.stringify(decrypted);
  const compressionRatio = encryptedSize / originalSize;
  
  return {
    success,
    encryptedSize,
    originalSize,
    compressionRatio,
    timings: {
      encryptTime,
      decryptTime
    }
  };
}
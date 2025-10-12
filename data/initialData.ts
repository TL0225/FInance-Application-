import { Account, Transaction, LoginSession } from "../types";

// Initial data
export const initialAccounts: Account[] = [
  {
    id: "1",
    name: "Main Checking",
    type: "checking",
    balance: 8245.67,
    bank: "Personal Account",
  },
  {
    id: "2",
    name: "Savings Account",
    type: "savings",
    balance: 32500.0,
    bank: "Personal Account",
  },
];

export const initialTransactions: Transaction[] = [
  {
    id: "1",
    accountId: "1",
    type: "transaction",
    description: "Grocery Store",
    amount: -156.23,
    category: "Groceries",
    location: "Whole Foods Market",
    date: "2024-01-15",
    status: "completed",
  },
  {
    id: "2",
    accountId: "1",
    type: "transaction",
    description: "Salary Deposit",
    amount: 4250.0,
    category: "Income",
    date: "2024-01-14",
    status: "completed",
  },
];

// Simulate IP detection and user agent
export const getClientInfo = (): { ipAddress: string; userAgent: string; location: string } => {
  // Simulate different IP addresses and locations for demo
  const demoIPs = ['192.168.1.100', '10.0.0.25', '172.16.1.50'] as const;
  const demoLocations = ['New York, NY', 'San Francisco, CA', 'Chicago, IL'] as const;
  const randomIndex = Math.floor(Math.random() * demoIPs.length);
  
  return {
    ipAddress: demoIPs[randomIndex] || '127.0.0.1',
    userAgent: navigator.userAgent,
    location: demoLocations[randomIndex] || 'Unknown'
  };
};

// Initialize demo login sessions
export const getInitialLoginSessions = (): LoginSession[] => [
  {
    id: "current",
    timestamp: new Date().toISOString(),
    ipAddress: "192.168.1.100",
    userAgent: navigator.userAgent,
    location: "New York, NY",
    isActive: true
  },
  {
    id: "prev1",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    ipAddress: "10.0.0.25",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
    location: "New York, NY",
    isActive: false
  },
  {
    id: "prev2",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    ipAddress: "172.16.1.50",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    location: "San Francisco, CA",
    isActive: false
  }
];
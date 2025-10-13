export type AccountType = 
  | "checking" 
  | "savings" 
  | "credit" 
  | "investment" 
  | "other";

export const INVESTMENT_SUBTYPES = [
  'Cryptocurrency',
  'Traditional IRA',
  'Roth IRA',
  '401(k)',
  'Roth 401(k)',
  '403(b)',
  '457(b)',
  'SEP IRA',
  'SIMPLE IRA',
  'Individual Brokerage Account',
  'Joint Brokerage Account',
  'Custodial Account (UGMA/UTMA)',
  'Margin Account',
  '529 Plan',
  'Coverdell ESA',
  'Health Savings Account (HSA)',
  'Flexible Spending Account (FSA)',
  'ABLE Account',
  'Corporate Investment Account',
  'Trust Account',
  'Charitable Remainder Trust',
  'Donor-Advised Fund',
] as const;

export const SUPPORTED_BROKERAGES = [
  'M1 Finance',
  'Fidelity',
  'Charles Schwab',
  'Vanguard',
  'TD Ameritrade',
  'E*TRADE',
  'Robinhood',
  'Webull',
  'Interactive Brokers',
  'Merrill Edge',
  'Other', // For manual entry
] as const;

export type Brokerage = typeof SUPPORTED_BROKERAGES[number];

// Brokerages with CSV parser support
export const BROKERAGES_WITH_CSV_SUPPORT = [
  'M1 Finance',
  // Add more as you build parsers
] as const;

export type SupportedBrokerage = typeof BROKERAGES_WITH_CSV_SUPPORT[number];

export type InvestmentSubtype = typeof INVESTMENT_SUBTYPES[number];
// Types for our financial data
export interface Account {
  id: string;
  name: string;
  type: AccountType;
  investmentSubtype?: string;
  brokerage?: string;
  balance: number;
  bank: string;
  routingNumber?: string;
  accountNumber?: string;
  websiteUrl?: string;
  apy?: number; 
  createdDate?: string; 
}

export interface Transaction {
  id: string;
  accountId: string;
  type: "transaction" | "bill";
  description: string;
  amount: number;
  category: string;
  location?: string;
  date: string;
  receipt?: string; // base64 encoded file
  receiptName?: string;
  status: "completed" | "pending" | "scheduled";
  isRecurring?: boolean;
  recurringFrequency?: "weekly" | "monthly" | "yearly";
  dueDate?: string; // for bills
}

export interface StockAsset {
  id: string;
  accountId: string;
  symbol: string;
  shares: number;
  purchasePrice: number;
  purchaseDate: string;
  currentPrice?: number; // This would come from an API in real app
}

export interface CustomStockPrice {
  id: string;
  symbol: string;
  exchange: string;
  stockType: "Individual" | "ETF";
  typeOfStock: "Growth" | "Value" | "Dividend" | "Income";
  dividendPercentage?: number;
  currentPrice: number;
  lastUpdated: string;
}

export interface RealEstateAsset {
  id: string;
  name: string;
  type: "house" | "condo" | "apartment" | "land" | "commercial" | "other";
  currentValue: number;
  purchasePrice: number;
  purchaseDate: string;
  address?: string;
  notes?: string;
}

export interface CryptoAsset {
  id: string;
  symbol: string;
  name?: string;
  amount: number;
  purchasePrice: number;
  purchaseDate: string;
}

export interface DynamicAsset {
  id: string;
  type: string;
  name: string;
  value: number;
  purchasePrice: number;
  purchaseDate: string;
  description?: string;
  notes?: string;
}

export interface LoginSession {
  id: string;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
  location: string;
  isActive: boolean;
}

export interface SecurityQuestions {
  question1: string;
  answer1: string;
  question2: string;
  answer2: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  ipAddress: string;
  userAgent: string;
  userId?: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  passwordHash?: string; // New: secure hash storage
  passwordSalt?: string; // New: salt for password hashing
  passwordMethod?: 'plain' | 'Argon2' | 'PBKDF2'; // New: hashing method
  createdDate: string;
  lastLogin: string;
  securityQuestions?: SecurityQuestions;
}

export interface Due {
  id: string;
  personName: string;
  amount: number;
  whatFor: string;
  notes?: string;
  date: string;
  isPaid: boolean;
  attachments?: DueFile[];
  createdDate: string;
  dueDate?: string;
}

export interface DueFile {
  id: string;
  dueId: string;
  name: string;
  type: "pdf" | "png" | "jpg" | "jpeg";
  size: number;
  content: string; // base64 encoded file content
  uploadDate: string;
}

export interface Receipt {
  id: string;
  number: number; // Auto-incrementing receipt number
  name: string;
  type: "Personal" | "Business";
  category: string; // Type of Expense
  location: string;
  amount: number;
  upload?: string; // base64 encoded file content
  uploadName?: string;
  uploadType?: "pdf" | "png" | "jpg" | "jpeg";
  uploadSize?: number;
  createdDate: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  datePurchased: string;
  brand: string;
  category: string;
  description?: string; // Optional description field
  picture?: string; // base64 encoded image
  pictureName?: string;
  pictureType?: "png" | "jpg" | "jpeg";
  pictureSize?: number;
  creditCardId: string; // References Account with type 'credit_card'
  receiptId: string; // References Receipt
  createdDate: string;
}

export interface GoalFile {
  id: string;
  goalId: string;
  name: string;
  type: "pdf" | "png" | "jpg" | "jpeg";
  size: number;
  content: string; // base64 encoded file content
  uploadDate: string;
  description?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  priority: "low" | "medium" | "high" | "critical";
  calculatedPriority?: "low" | "medium" | "high" | "critical"; // auto-calculated based on date proximity
  category: "vacation" | "emergency_fund" | "car" | "house" | "education" | "retirement" | "wedding" | "debt_payoff" | "business" | "other";
  term: "short" | "medium" | "long"; // short: weeks/months, medium: 1-3 years, long: 3+ years
  description?: string;
  fundingMethod: "manual" | "automated" | "roundup" | "recurring";
  automatedDetails?: {
    accountId?: string;
    percentage?: number; // percentage of income
  };
  recurringDetails?: {
    amount: number;
    frequency: "daily" | "weekly" | "monthly";
  };
  roundupDetails?: {
    accountId?: string;
    multiplier?: number; // round up to nearest X dollars
  };
  contributions: GoalContribution[];
  milestones: GoalMilestone[];
  files: GoalFile[];
  isActive: boolean;
  createdDate: string;
  lastUpdated: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  type: "manual" | "automated" | "roundup" | "recurring";
  note?: string;
  transactionId?: string; // if linked to a transaction
  accountId?: string; // account the money was taken from
}

export interface GoalMilestone {
  id: string;
  goalId: string;
  title: string;
  targetAmount: number;
  isAchieved: boolean;
  achievedDate?: string;
  description?: string;
}

// Authentication Interfaces
export interface UserProfile {
  id: string;
  name: string;
  username: string;
  password: string;
  passwordHash?: string; // New: secure hash storage
  passwordSalt?: string; // New: salt for password hashing
  passwordMethod?: 'plain' | 'Argon2' | 'PBKDF2'; // New: hashing method
  createdDate: string;
  lastLogin: string;
}

export interface AuthAttempt {
  timestamp: string;
  success: boolean;
  profileId?: string;
}

export interface SessionConfig {
  requireReauthOnClose: boolean; // If true, user must login on app close/refresh
  sessionDuration: number; // Days until re-authentication required (0 = always require)
  lastSessionTimestamp: string | null; // When the session was last established
}

export interface AuthState {
  isAuthenticated: boolean;
  currentProfileId: string | null;
  profiles: UserProfile[];
  failedAttempts: AuthAttempt[];
  isLockedOut: boolean;
  lockoutUntil: string | null;
  sessionConfig: SessionConfig;
}

// Profile-specific data
export interface ProfileData {
  user: User;
  accounts: Account[];
  transactions: Transaction[];
  stockAssets: StockAsset[];
  customStockPrices: CustomStockPrice[];
  realEstateAssets: RealEstateAsset[];
  cryptoAssets: CryptoAsset[];
  dynamicAssets: DynamicAsset[];
  assetBoxOrder: string[];
  loginSessions: LoginSession[];
  goals: Goal[];
  goalContributions: GoalContribution[];
  goalMilestones: GoalMilestone[];
  goalFiles: GoalFile[];
  dues: Due[];
  dueFiles: DueFile[];
  receipts: Receipt[];
  inventoryItems: InventoryItem[];
  auditLogs: AuditLogEntry[];
}

// App State Interface
export interface AppState {
  isLoaded: boolean;
  authState: AuthState;
  profileData: {
    [profileId: string]: ProfileData;
  };
  auditLogs: AuditLogEntry[];
}
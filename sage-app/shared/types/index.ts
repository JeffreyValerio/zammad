// ─── Sage App — Shared Types ──────────────────────────────────────────────────

export type Currency = 'USD' | 'EUR' | 'GBP' | 'MXN' | 'COP' | 'ARS' | 'BRL'

export type TransactionType = 'income' | 'expense' | 'transfer'

export type CategorySlug =
  | 'food'
  | 'transport'
  | 'housing'
  | 'health'
  | 'entertainment'
  | 'shopping'
  | 'education'
  | 'travel'
  | 'utilities'
  | 'savings'
  | 'investment'
  | 'income'
  | 'subscriptions'
  | 'other'

export interface Category {
  id: string
  slug: CategorySlug
  label: string
  icon: string
  color: string
  budget?: number
  spent?: number
}

export interface Transaction {
  id: string
  amount: number
  currency: Currency
  type: TransactionType
  category: CategorySlug
  merchant: string
  description?: string
  date: string // ISO 8601
  source: 'manual' | 'email' | 'bank_sync' | 'import'
  confidence?: number // AI categorization confidence 0–1
  tags?: string[]
  isRecurring?: boolean
  attachmentUrl?: string
}

export interface Budget {
  id: string
  name: string
  period: 'weekly' | 'monthly' | 'yearly'
  currency: Currency
  categories: BudgetCategory[]
  totalIncome: number
  totalExpenses: number
  startDate: string
  endDate: string
  createdAt: string
}

export interface BudgetCategory {
  slug: CategorySlug
  limit: number
  spent: number
  transactions: string[] // transaction IDs
}

export interface PhantomBudget {
  id: string
  name: string
  description: string
  baseBudgetId: string
  modifications: PhantomModification[]
  projectedSavings: number
  projectedNetWorth: number
  timeframeMonths: number
  createdAt: string
}

export interface PhantomModification {
  categorySlug: CategorySlug
  currentAmount: number
  proposedAmount: number
  delta: number
}

export interface FinancialDNA {
  userId: string
  archetype: FinancialArchetype
  traits: FinancialTrait[]
  strengths: string[]
  vulnerabilities: string[]
  compatiblePartnerArchetypes: FinancialArchetype[]
  generatedAt: string
}

export type FinancialArchetype =
  | 'guardian'    // Cautious, saves first
  | 'explorer'    // Experiences over things
  | 'builder'     // Invests in assets
  | 'connector'   // Social spending, gifts
  | 'creator'     // Tools, education, growth
  | 'achiever'    // Status, premium brands

export interface FinancialTrait {
  name: string
  score: number // 0–100
  description: string
}

export interface EmailReceipt {
  id: string
  emailId: string
  subject: string
  from: string
  date: string
  parsedTransaction?: Partial<Transaction>
  confidence: number
  rawText: string
  status: 'pending' | 'approved' | 'rejected'
}

export interface BankAccount {
  id: string
  institutionName: string
  institutionLogo?: string
  accountType: 'checking' | 'savings' | 'credit' | 'investment'
  lastFour: string
  balance: number
  currency: Currency
  isLinked: boolean
  lastSynced?: string
}

export interface SpendingInsight {
  id: string
  type: 'warning' | 'tip' | 'achievement' | 'prediction'
  title: string
  body: string
  actionLabel?: string
  actionRoute?: string
  priority: 'low' | 'medium' | 'high'
  categorySlug?: CategorySlug
  createdAt: string
  dismissedAt?: string
}

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  currency: Currency
  stealthModeEnabled: boolean
  biometricsEnabled: boolean
  emailSyncEnabled: boolean
  bankSyncEnabled: boolean
  dna?: FinancialDNA
  createdAt: string
}

export interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
  timestamp: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

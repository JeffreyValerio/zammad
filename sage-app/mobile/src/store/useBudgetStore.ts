/**
 * useBudgetStore — Central Zustand store for budgets, transactions, and insights.
 * Designed for offline-first: persists to AsyncStorage, syncs when online.
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type {
  Budget,
  Transaction,
  SpendingInsight,
  PhantomBudget,
  BankAccount,
  EmailReceipt,
  CategorySlug,
} from '../../../shared/types'
import { api } from '../services/api'

interface BudgetState {
  // Data
  activeBudget:     Budget | null
  transactions:     Transaction[]
  insights:         SpendingInsight[]
  phantomBudgets:   PhantomBudget[]
  bankAccounts:     BankAccount[]
  emailReceipts:    EmailReceipt[]

  // UI state
  isLoading:        boolean
  lastSynced:       string | null
  error:            string | null

  // Actions
  fetchActiveBudget:   () => Promise<void>
  fetchTransactions:   (filters?: TransactionFilters) => Promise<void>
  addTransaction:      (tx: Omit<Transaction, 'id'>) => Promise<void>
  updateTransaction:   (id: string, patch: Partial<Transaction>) => Promise<void>
  deleteTransaction:   (id: string) => Promise<void>
  fetchInsights:       () => Promise<void>
  dismissInsight:      (id: string) => void
  createPhantomBudget: (phantom: Omit<PhantomBudget, 'id' | 'createdAt'>) => Promise<PhantomBudget>
  approveEmailReceipt: (receiptId: string) => Promise<void>
  rejectEmailReceipt:  (receiptId: string) => void

  // Computed
  spentByCategory: () => Record<CategorySlug, number>
  monthlyTrend:    () => MonthlySnapshot[]
  netWorth:        () => number
}

interface TransactionFilters {
  startDate?:   string
  endDate?:     string
  category?:    CategorySlug
  type?:        'income' | 'expense' | 'transfer'
  search?:      string
  accountId?:   string
}

interface MonthlySnapshot {
  month:    string  // 'YYYY-MM'
  income:   number
  expenses: number
  savings:  number
}

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      activeBudget:   null,
      transactions:   [],
      insights:       [],
      phantomBudgets: [],
      bankAccounts:   [],
      emailReceipts:  [],
      isLoading:      false,
      lastSynced:     null,
      error:          null,

      // ── Fetch active budget ──────────────────────────────────────────────
      fetchActiveBudget: async () => {
        set({ isLoading: true, error: null })
        try {
          const budget = await api.get<Budget>('/budgets/active')
          set({ activeBudget: budget, lastSynced: new Date().toISOString() })
        } catch (e: any) {
          set({ error: e.message })
        } finally {
          set({ isLoading: false })
        }
      },

      // ── Fetch transactions ───────────────────────────────────────────────
      fetchTransactions: async (filters) => {
        set({ isLoading: true, error: null })
        try {
          const params = new URLSearchParams()
          if (filters?.startDate) params.set('startDate', filters.startDate)
          if (filters?.endDate)   params.set('endDate',   filters.endDate)
          if (filters?.category)  params.set('category',  filters.category)
          if (filters?.type)      params.set('type',      filters.type)
          if (filters?.search)    params.set('search',    filters.search)

          const query = params.toString()
          const txs = await api.get<Transaction[]>(`/transactions${query ? '?' + query : ''}`)
          set({ transactions: txs })
        } catch (e: any) {
          set({ error: e.message })
        } finally {
          set({ isLoading: false })
        }
      },

      // ── Add transaction ──────────────────────────────────────────────────
      addTransaction: async (tx) => {
        // Optimistic update
        const tempId = `temp_${Date.now()}`
        const optimistic = { ...tx, id: tempId } as Transaction
        set((s) => ({ transactions: [optimistic, ...s.transactions] }))

        try {
          const saved = await api.post<Transaction>('/transactions', tx)
          set((s) => ({
            transactions: s.transactions.map((t) =>
              t.id === tempId ? saved : t
            ),
          }))
        } catch (e: any) {
          // Rollback
          set((s) => ({
            transactions: s.transactions.filter((t) => t.id !== tempId),
            error: e.message,
          }))
        }
      },

      // ── Update transaction ───────────────────────────────────────────────
      updateTransaction: async (id, patch) => {
        const original = get().transactions.find((t) => t.id === id)
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, ...patch } : t
          ),
        }))
        try {
          await api.patch<Transaction>(`/transactions/${id}`, patch)
        } catch (e: any) {
          if (original) {
            set((s) => ({
              transactions: s.transactions.map((t) =>
                t.id === id ? original : t
              ),
              error: e.message,
            }))
          }
        }
      },

      // ── Delete transaction ───────────────────────────────────────────────
      deleteTransaction: async (id) => {
        const original = get().transactions.find((t) => t.id === id)
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }))
        try {
          await api.delete(`/transactions/${id}`)
        } catch {
          if (original) {
            set((s) => ({ transactions: [original, ...s.transactions] }))
          }
        }
      },

      // ── Insights ─────────────────────────────────────────────────────────
      fetchInsights: async () => {
        try {
          const insights = await api.get<SpendingInsight[]>('/insights')
          set({ insights })
        } catch { /* non-critical */ }
      },

      dismissInsight: (id) => {
        set((s) => ({
          insights: s.insights.map((i) =>
            i.id === id ? { ...i, dismissedAt: new Date().toISOString() } : i
          ),
        }))
        api.patch(`/insights/${id}/dismiss`, {}).catch(() => {})
      },

      // ── Phantom Budget ────────────────────────────────────────────────────
      createPhantomBudget: async (phantom) => {
        const result = await api.post<PhantomBudget>('/phantom-budgets', phantom)
        set((s) => ({ phantomBudgets: [result, ...s.phantomBudgets] }))
        return result
      },

      // ── Email Receipts ────────────────────────────────────────────────────
      approveEmailReceipt: async (receiptId) => {
        const receipt = get().emailReceipts.find((r) => r.id === receiptId)
        if (!receipt?.parsedTransaction) return

        await get().addTransaction(receipt.parsedTransaction as Omit<Transaction, 'id'>)

        set((s) => ({
          emailReceipts: s.emailReceipts.map((r) =>
            r.id === receiptId ? { ...r, status: 'approved' } : r
          ),
        }))
        await api.patch(`/emails/${receiptId}/approve`, {})
      },

      rejectEmailReceipt: (receiptId) => {
        set((s) => ({
          emailReceipts: s.emailReceipts.map((r) =>
            r.id === receiptId ? { ...r, status: 'rejected' } : r
          ),
        }))
        api.patch(`/emails/${receiptId}/reject`, {}).catch(() => {})
      },

      // ── Computed ──────────────────────────────────────────────────────────
      spentByCategory: () => {
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
        const result: Record<string, number> = {}

        get().transactions
          .filter((t) => t.type === 'expense' && t.date >= startOfMonth)
          .forEach((t) => {
            result[t.category] = (result[t.category] ?? 0) + t.amount
          })

        return result as Record<CategorySlug, number>
      },

      monthlyTrend: () => {
        const byMonth: Record<string, { income: number; expenses: number }> = {}

        get().transactions.forEach((t) => {
          const month = t.date.slice(0, 7)
          if (!byMonth[month]) byMonth[month] = { income: 0, expenses: 0 }
          if (t.type === 'income')  byMonth[month].income   += t.amount
          if (t.type === 'expense') byMonth[month].expenses += t.amount
        })

        return Object.entries(byMonth)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, { income, expenses }]) => ({
            month,
            income,
            expenses,
            savings: income - expenses,
          }))
      },

      netWorth: () => {
        const accounts = get().bankAccounts
        return accounts.reduce((sum, a) => {
          return a.accountType === 'credit' ? sum - a.balance : sum + a.balance
        }, 0)
      },
    }),
    {
      name:    'sage-budget-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        activeBudget:   state.activeBudget,
        transactions:   state.transactions.slice(0, 500), // keep last 500 cached
        insights:       state.insights,
        phantomBudgets: state.phantomBudgets,
        bankAccounts:   state.bankAccounts,
      }),
    }
  )
)

/**
 * insightEngine — Generates AI-powered financial insights.
 *
 * Insight types:
 *   warning     — "You're on track to exceed your food budget"
 *   tip         — "You saved $180 on subscriptions vs last month"
 *   achievement — "New milestone: 3-month emergency fund reached!"
 *   prediction  — "Based on patterns, you'll spend $X on travel this month"
 *
 * Unique features:
 *   - Anomaly detection (spike vs rolling average)
 *   - Recurring charge detection + optimization suggestions
 *   - Predictive budget alerts (days before you overspend, not after)
 */
import type { Transaction, Budget, SpendingInsight, CategorySlug } from '../../../shared/types'

export function generateInsights(
  transactions: Transaction[],
  budget: Budget,
  previousTransactions: Transaction[],
): SpendingInsight[] {
  const insights: SpendingInsight[] = []
  const now = new Date()
  const dayOfMonth = now.getDate()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  // ── Spending by category (current month) ──────────────────────────────────
  const currentSpend = sumByCategory(transactions)
  const previousSpend = sumByCategory(previousTransactions)

  // ── Budget health check ───────────────────────────────────────────────────
  budget.categories.forEach((cat) => {
    const spent = currentSpend[cat.slug] ?? 0
    const pct   = cat.limit > 0 ? spent / cat.limit : 0

    // Predictive: project end-of-month spend and warn in advance
    const projectedMonthly = (spent / dayOfMonth) * daysInMonth
    const projectedPct     = cat.limit > 0 ? projectedMonthly / cat.limit : 0

    if (projectedPct >= 1.0 && pct < 1.0) {
      insights.push({
        id:         `predict_${cat.slug}_${now.getMonth()}`,
        type:       'warning',
        title:      `${categoryLabel(cat.slug)} budget on track to exceed`,
        body:       `At your current pace, you'll spend ~$${Math.round(projectedMonthly).toLocaleString()} on ${categoryLabel(cat.slug)} this month — $${Math.round(projectedMonthly - cat.limit).toLocaleString()} over your $${cat.limit.toLocaleString()} limit.`,
        actionLabel: 'View transactions',
        actionRoute: 'Transactions',
        priority:    'high',
        categorySlug: cat.slug,
        createdAt:  now.toISOString(),
      })
    }

    if (pct >= 1.0) {
      insights.push({
        id:         `over_${cat.slug}_${now.getMonth()}`,
        type:       'warning',
        title:      `Over budget on ${categoryLabel(cat.slug)}`,
        body:       `You've spent $${Math.round(spent).toLocaleString()} — $${Math.round(spent - cat.limit).toLocaleString()} over your limit. Consider a Phantom Budget to plan for next month.`,
        actionLabel: 'Try Phantom Budget',
        actionRoute: 'PhantomBudget',
        priority:    'high',
        categorySlug: cat.slug,
        createdAt:  now.toISOString(),
      })
    }
  })

  // ── Anomaly detection: category spike vs previous month ──────────────────
  Object.keys(currentSpend).forEach((slugKey) => {
    const slug    = slugKey as CategorySlug
    const current = currentSpend[slug] ?? 0
    const previous = previousSpend[slug] ?? 0

    if (previous > 0 && current > previous * 1.4 && current - previous > 100) {
      insights.push({
        id:         `spike_${slug}_${now.getMonth()}`,
        type:       'warning',
        title:      `${categoryLabel(slug)} spending jumped ${Math.round(((current - previous) / previous) * 100)}%`,
        body:       `You've spent $${Math.round(current - previous).toLocaleString()} more on ${categoryLabel(slug)} vs last month ($${Math.round(previous).toLocaleString()} → $${Math.round(current).toLocaleString()}).`,
        actionLabel: 'Review',
        actionRoute: 'Transactions',
        priority:    'medium',
        categorySlug: slug,
        createdAt:  now.toISOString(),
      })
    }
  })

  // ── Achievement: savings rate milestone ───────────────────────────────────
  const income   = budget.totalIncome
  const expenses = budget.totalExpenses
  const rate     = income > 0 ? ((income - expenses) / income) * 100 : 0

  if (rate >= 20) {
    insights.push({
      id:         `savings_rate_${now.getMonth()}`,
      type:       'achievement',
      title:      `Saving ${rate.toFixed(0)}% of income 🎉`,
      body:       `You're in the top tier — the recommended savings rate is 20%. Keep it up and your financial independence accelerates significantly.`,
      priority:   'low',
      createdAt:  now.toISOString(),
    })
  }

  // ── Recurring charge detection ────────────────────────────────────────────
  const recurring = detectRecurringCharges(transactions)
  const totalRecurring = recurring.reduce((s, r) => s + r.amount, 0)

  if (recurring.length >= 5 && totalRecurring > income * 0.15) {
    insights.push({
      id:        `recurring_heavy_${now.getMonth()}`,
      type:      'tip',
      title:     `$${Math.round(totalRecurring).toLocaleString()}/mo in recurring charges`,
      body:      `You have ${recurring.length} recurring subscriptions totaling $${Math.round(totalRecurring).toLocaleString()}/mo. That's ${Math.round((totalRecurring / income) * 100)}% of your income. Consider auditing which you actually use.`,
      actionLabel: 'View subscriptions',
      actionRoute: 'Transactions',
      priority:   'medium',
      categorySlug: 'subscriptions',
      createdAt:  now.toISOString(),
    })
  }

  // ── No-spend streak ───────────────────────────────────────────────────────
  const noSpendDays = getNoSpendStreak(transactions)
  if (noSpendDays >= 3) {
    insights.push({
      id:       `no_spend_${noSpendDays}`,
      type:     'achievement',
      title:    `${noSpendDays}-day no-spend streak! 🌿`,
      body:     `You haven't spent anything discretionary for ${noSpendDays} days. Every day counts toward your goals.`,
      priority: 'low',
      createdAt: now.toISOString(),
    })
  }

  // Sort by priority and deduplicate
  return insights
    .sort((a, b) => priorityWeight(b.priority) - priorityWeight(a.priority))
    .slice(0, 8)
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sumByCategory(txs: Transaction[]): Partial<Record<CategorySlug, number>> {
  const result: Partial<Record<CategorySlug, number>> = {}
  txs.filter((t) => t.type === 'expense').forEach((t) => {
    result[t.category] = (result[t.category] ?? 0) + t.amount
  })
  return result
}

interface RecurringCharge { merchant: string; amount: number; count: number }

function detectRecurringCharges(txs: Transaction[]): RecurringCharge[] {
  const merchantAmounts: Record<string, number[]> = {}
  txs.forEach((t) => {
    if (!merchantAmounts[t.merchant]) merchantAmounts[t.merchant] = []
    merchantAmounts[t.merchant].push(t.amount)
  })

  return Object.entries(merchantAmounts)
    .filter(([, amounts]) => amounts.length >= 2)
    .map(([merchant, amounts]) => ({
      merchant,
      amount: amounts.reduce((s, a) => s + a, 0) / amounts.length,
      count: amounts.length,
    }))
    .filter((r) => r.amount > 3)
    .sort((a, b) => b.amount - a.amount)
}

function getNoSpendStreak(txs: Transaction[]): number {
  const DISCRETIONARY: CategorySlug[] = ['food', 'entertainment', 'shopping', 'travel']
  const discretionary = txs.filter((t) => DISCRETIONARY.includes(t.category))

  if (discretionary.length === 0) return 0

  const sorted = [...discretionary].sort((a, b) => b.date.localeCompare(a.date))
  const lastDate = new Date(sorted[0].date)
  const now = new Date()
  const diff = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
  return diff
}

function priorityWeight(p: 'low' | 'medium' | 'high'): number {
  return { low: 1, medium: 2, high: 3 }[p]
}

function categoryLabel(slug: CategorySlug): string {
  const map: Record<CategorySlug, string> = {
    food: 'Food', transport: 'Transport', housing: 'Housing', health: 'Health',
    entertainment: 'Entertainment', shopping: 'Shopping', education: 'Education',
    travel: 'Travel', utilities: 'Utilities', savings: 'Savings',
    investment: 'Investing', income: 'Income', subscriptions: 'Subscriptions', other: 'Other',
  }
  return map[slug] ?? slug
}

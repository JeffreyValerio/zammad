import type { FastifyInstance } from 'fastify'
import type { Budget } from '../../../shared/types'
import { generateInsights } from '../services/insightEngine'

export async function budgetRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  // GET /budgets/active
  server.get('/active', async (req) => {
    // In production: query DB for current month's budget
    const now = new Date()
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const endDate   = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString()

    const budget: Budget = {
      id: 'budget_demo',
      name: `${now.toLocaleString('en-US', { month: 'long' })} ${now.getFullYear()}`,
      period: 'monthly',
      currency: 'USD',
      totalIncome: 5000,
      totalExpenses: 3200,
      startDate,
      endDate,
      createdAt: new Date().toISOString(),
      categories: [
        { slug: 'food',          limit: 600,  spent: 420,  transactions: [] },
        { slug: 'transport',     limit: 300,  spent: 180,  transactions: [] },
        { slug: 'housing',       limit: 1500, spent: 1500, transactions: [] },
        { slug: 'entertainment', limit: 200,  spent: 160,  transactions: [] },
        { slug: 'shopping',      limit: 400,  spent: 380,  transactions: [] },
        { slug: 'subscriptions', limit: 100,  spent: 87,   transactions: [] },
        { slug: 'health',        limit: 150,  spent: 75,   transactions: [] },
        { slug: 'utilities',     limit: 200,  spent: 198,  transactions: [] },
        { slug: 'other',         limit: 200,  spent: 200,  transactions: [] },
      ],
    }

    return { data: budget, success: true, timestamp: new Date().toISOString() }
  })

  // GET /budgets
  server.get('/', async () => {
    return { data: [], success: true, timestamp: new Date().toISOString() }
  })

  // POST /budgets
  server.post<{ Body: Omit<Budget, 'id' | 'createdAt'> }>('/', async (req) => {
    const budget: Budget = {
      id: `budget_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
    }
    return { data: budget, success: true, timestamp: new Date().toISOString() }
  })
}

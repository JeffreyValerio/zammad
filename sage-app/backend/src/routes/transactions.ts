import type { FastifyInstance } from 'fastify'
import { categorizeTransaction } from '../services/aiCategorizer'
import type { Transaction } from '../../../shared/types'

export async function transactionRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  // GET /transactions
  server.get<{
    Querystring: { startDate?: string; endDate?: string; category?: string; type?: string; search?: string; page?: string }
  }>('/', async (req) => {
    const { page = '1' } = req.query
    const pageNum = parseInt(page, 10)
    return {
      data: { items: [] as Transaction[], total: 0, page: pageNum, pageSize: 50, hasMore: false },
      success: true,
      timestamp: new Date().toISOString(),
    }
  })

  // POST /transactions
  server.post<{ Body: Omit<Transaction, 'id'> }>('/', async (req) => {
    const body = req.body
    let { category, confidence } = body

    // Auto-categorize if needed
    if ((body.source === 'email' || body.source === 'bank_sync') && (!confidence || confidence < 0.7)) {
      const result = await categorizeTransaction(body.merchant, body.amount, body.description)
      category   = result.category
      confidence = result.confidence
    }

    const transaction: Transaction = {
      id:         `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      ...body,
      category,
      confidence,
      date: body.date ?? new Date().toISOString(),
    }

    return { data: transaction, success: true, timestamp: new Date().toISOString() }
  })

  // PATCH /transactions/:id
  server.patch<{ Params: { id: string }; Body: Partial<Transaction> }>('/:id', async (req) => {
    const { id } = req.params
    return { data: { id, ...req.body }, success: true, timestamp: new Date().toISOString() }
  })

  // DELETE /transactions/:id
  server.delete<{ Params: { id: string } }>('/:id', async (req) => {
    const { id } = req.params
    return { data: { id, deleted: true }, success: true, timestamp: new Date().toISOString() }
  })

  // POST /transactions/bulk
  server.post<{ Body: { transactions: Array<Omit<Transaction, 'id'>> } }>('/bulk', async (req) => {
    const { transactions } = req.body
    const uncategorized = transactions.filter((t) => !t.confidence || t.confidence < 0.7)

    const categorized = await Promise.all(
      uncategorized.map((t) => categorizeTransaction(t.merchant, t.amount, t.description))
    )

    const results: Transaction[] = transactions.map((tx, i) => {
      const catResult = categorized[uncategorized.indexOf(tx)]
      return {
        id:         `tx_${Date.now()}_${i}`,
        ...tx,
        category:   catResult?.category ?? tx.category,
        confidence: catResult?.confidence ?? tx.confidence,
      }
    })

    return { data: results, success: true, timestamp: new Date().toISOString() }
  })
}

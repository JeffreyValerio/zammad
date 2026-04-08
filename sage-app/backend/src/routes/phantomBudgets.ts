import type { FastifyInstance } from 'fastify'
import type { PhantomBudget } from '../../../shared/types'

export async function phantomBudgetRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  server.get('/', async () => {
    return { data: [] as PhantomBudget[], success: true, timestamp: new Date().toISOString() }
  })

  server.post<{ Body: Omit<PhantomBudget, 'id' | 'createdAt'> }>('/', async (req) => {
    const phantom: PhantomBudget = {
      id: `phantom_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
    }
    return { data: phantom, success: true, timestamp: new Date().toISOString() }
  })

  server.delete<{ Params: { id: string } }>('/:id', async (req) => {
    return { data: { id: req.params.id, deleted: true }, success: true, timestamp: new Date().toISOString() }
  })
}

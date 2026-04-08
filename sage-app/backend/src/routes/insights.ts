import type { FastifyInstance } from 'fastify'

export async function insightRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  server.get('/', async () => {
    // In production: call insightEngine.generateInsights() with real data
    return { data: [], success: true, timestamp: new Date().toISOString() }
  })

  server.patch<{ Params: { id: string } }>('/:id/dismiss', async (req) => {
    return { data: { id: req.params.id, dismissedAt: new Date().toISOString() }, success: true, timestamp: new Date().toISOString() }
  })
}

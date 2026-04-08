import type { FastifyInstance } from 'fastify'
import type { BankAccount } from '../../../shared/types'

export async function bankingRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  // POST /banking/link-session — create Plaid/Belvo link token
  server.post<{ Body: { region: string } }>('/link-session', async (req) => {
    const { region } = req.body
    const provider = region === 'latam' ? 'belvo' : 'plaid'

    // In production: call Plaid createLinkToken or Belvo equivalent
    return {
      data: {
        linkToken:  `link-sandbox-${Date.now()}`,
        expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        provider,
      },
      success: true,
      timestamp: new Date().toISOString(),
    }
  })

  // POST /banking/exchange-token — exchange public_token for access_token
  server.post<{ Body: { publicToken: string; provider: string } }>('/exchange-token', async (req) => {
    const { publicToken, provider } = req.body
    // In production: call Plaid itemPublicTokenExchange or Belvo equivalent
    // Store access_token encrypted in DB, return account metadata

    const accounts: BankAccount[] = [
      {
        id:               'acc_checking',
        institutionName:  'Chase Bank',
        accountType:      'checking',
        lastFour:         '4242',
        balance:          3840.50,
        currency:         'USD',
        isLinked:         true,
        lastSynced:       new Date().toISOString(),
      },
      {
        id:               'acc_savings',
        institutionName:  'Chase Bank',
        accountType:      'savings',
        lastFour:         '7890',
        balance:          12500.00,
        currency:         'USD',
        isLinked:         true,
        lastSynced:       new Date().toISOString(),
      },
    ]

    return {
      data: { institutionId: 'inst_chase', institutionName: 'Chase Bank', accounts },
      success: true,
      timestamp: new Date().toISOString(),
    }
  })

  // GET /banking/accounts
  server.get('/accounts', async () => {
    return { data: [] as BankAccount[], success: true, timestamp: new Date().toISOString() }
  })

  // GET /banking/accounts/:id/sync
  server.get<{ Params: { id: string }; Querystring: { cursor?: string } }>('/accounts/:id/sync', async (req) => {
    const { cursor } = req.query
    // In production: call Plaid transactionsSync and return added/modified/removed
    return {
      data: { added: [], modified: [], removed: [], nextCursor: undefined },
      success: true,
      timestamp: new Date().toISOString(),
    }
  })

  // POST /banking/balances/refresh
  server.post<{ Body: { accountIds: string[] } }>('/balances/refresh', async () => {
    return { data: [], success: true, timestamp: new Date().toISOString() }
  })

  // DELETE /banking/institutions/:id
  server.delete<{ Params: { id: string } }>('/institutions/:id', async (req) => {
    // In production: call Plaid itemRemove, delete from DB
    return { data: { removed: true }, success: true, timestamp: new Date().toISOString() }
  })
}

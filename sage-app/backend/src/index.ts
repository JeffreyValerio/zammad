/**
 * Sage Backend — Fastify API Server
 *
 * Routes:
 *   /api/v1/auth          — JWT auth, refresh, biometric registration
 *   /api/v1/budgets       — CRUD budgets
 *   /api/v1/transactions  — CRUD transactions with AI categorization
 *   /api/v1/insights      — AI-generated spending insights
 *   /api/v1/emails        — Email receipt parsing
 *   /api/v1/banking       — Plaid/Belvo integration
 *   /api/v1/phantom-budgets — Phantom budget simulation
 */
import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import { config } from './config'
import { authRoutes }          from './routes/auth'
import { budgetRoutes }        from './routes/budgets'
import { transactionRoutes }   from './routes/transactions'
import { insightRoutes }       from './routes/insights'
import { emailRoutes }         from './routes/email'
import { bankingRoutes }       from './routes/banking'
import { phantomBudgetRoutes } from './routes/phantomBudgets'

const server = Fastify({
  logger: config.nodeEnv === 'development',
  trustProxy: true,
})

// ── Security ─────────────────────────────────────────────────────────────────
server.register(helmet)
server.register(cors, {
  origin: config.corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
})
server.register(rateLimit, {
  max:      100,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: 'Slow down — you\'re hitting limits.',
  }),
})

// ── Auth ──────────────────────────────────────────────────────────────────────
server.register(jwt, {
  secret: config.jwtSecret,
  sign: { expiresIn: '15m' },
})

// ── Routes ────────────────────────────────────────────────────────────────────
const API = '/api/v1'
server.register(authRoutes,          { prefix: `${API}/auth` })
server.register(budgetRoutes,        { prefix: `${API}/budgets` })
server.register(transactionRoutes,   { prefix: `${API}/transactions` })
server.register(insightRoutes,       { prefix: `${API}/insights` })
server.register(emailRoutes,         { prefix: `${API}/emails` })
server.register(bankingRoutes,       { prefix: `${API}/banking` })
server.register(phantomBudgetRoutes, { prefix: `${API}/phantom-budgets` })

// ── Health check ──────────────────────────────────────────────────────────────
server.get('/health', () => ({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() }))

// ── Start ─────────────────────────────────────────────────────────────────────
const start = async () => {
  try {
    await server.listen({ port: config.port, host: '0.0.0.0' })
    console.log(`🌿 Sage API running on port ${config.port}`)
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }
}

start()

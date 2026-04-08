import type { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { config } from '../config'

export async function authRoutes(server: FastifyInstance) {
  // POST /auth/register
  server.post<{ Body: { email: string; password: string; name: string } }>('/register', async (req, reply) => {
    const { email, password, name } = req.body
    if (!email || !password || !name) return reply.code(400).send({ error: 'Missing fields' })

    const hash = await bcrypt.hash(password, 12)
    // In production: save user to DB
    const userId = `user_${Date.now()}`

    const accessToken  = server.jwt.sign({ id: userId, email }, { expiresIn: '15m' })
    const refreshToken = server.jwt.sign({ id: userId, type: 'refresh' }, { expiresIn: '30d' })

    return { data: { user: { id: userId, email, name }, accessToken, refreshToken }, success: true, timestamp: new Date().toISOString() }
  })

  // POST /auth/login
  server.post<{ Body: { email: string; password: string } }>('/login', async (req, reply) => {
    const { email, password } = req.body
    // In production: look up user in DB and verify hash
    // For demo, mock success
    const userId = `user_demo`

    const accessToken  = server.jwt.sign({ id: userId, email }, { expiresIn: '15m' })
    const refreshToken = server.jwt.sign({ id: userId, type: 'refresh' }, { expiresIn: '30d' })

    return { data: { accessToken, refreshToken }, success: true, timestamp: new Date().toISOString() }
  })

  // POST /auth/refresh
  server.post<{ Body: { refreshToken: string } }>('/refresh', async (req, reply) => {
    try {
      const payload = server.jwt.verify(req.body.refreshToken) as { id: string; email: string }
      const accessToken = server.jwt.sign({ id: payload.id, email: payload.email }, { expiresIn: '15m' })
      return { data: { accessToken }, success: true, timestamp: new Date().toISOString() }
    } catch {
      return reply.code(401).send({ error: 'Invalid refresh token' })
    }
  })

  // DELETE /auth/logout
  server.delete('/logout', async () => {
    // In production: blacklist the token in Redis
    return { data: null, success: true, timestamp: new Date().toISOString() }
  })
}

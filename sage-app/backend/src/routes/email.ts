/**
 * Email routes — receive parsed email data from mobile and store receipts.
 * Also handles OAuth callback for Gmail/Outlook authorization.
 */
import type { FastifyInstance } from 'fastify'
import { parseEmailBody } from '../services/emailParserService'
import type { EmailReceipt } from '../../../shared/types'

export async function emailRoutes(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    if (req.url.includes('/oauth')) return // skip auth for OAuth callbacks
    try { await req.jwtVerify() }
    catch { reply.code(401).send({ error: 'Unauthorized' }) }
  })

  // POST /emails/parse — parse a single email body server-side
  server.post<{
    Body: { emailId: string; subject: string; from: string; date: string; body: string; provider: string }
  }>('/parse', async (req) => {
    const receipt = await parseEmailBody(req.body)
    return { data: receipt, success: true, timestamp: new Date().toISOString() }
  })

  // POST /emails/batch — batch parsing request
  server.post<{ Body: { emails: any[] } }>('/batch', async (req) => {
    const { emails } = req.body
    const receipts = await Promise.all(emails.map(parseEmailBody))
    return { data: receipts, success: true, timestamp: new Date().toISOString() }
  })

  // PATCH /emails/:id/approve — user approved a receipt, create transaction
  server.patch<{ Params: { id: string } }>('/:id/approve', async (req) => {
    return { data: { id: req.params.id, status: 'approved' }, success: true, timestamp: new Date().toISOString() }
  })

  // PATCH /emails/:id/reject
  server.patch<{ Params: { id: string } }>('/:id/reject', async (req) => {
    return { data: { id: req.params.id, status: 'rejected' }, success: true, timestamp: new Date().toISOString() }
  })

  // GET /emails/oauth/gmail — initiate Gmail OAuth
  server.get('/oauth/gmail', async (req, reply) => {
    const { google } = await import('../config')
    // In production: generate OAuth URL and redirect
    return reply.redirect('https://accounts.google.com/o/oauth2/auth?scope=...')
  })

  // GET /emails/oauth/gmail/callback
  server.get<{ Querystring: { code: string; state?: string } }>('/oauth/gmail/callback', async (req, reply) => {
    const { code } = req.query
    // In production: exchange code for tokens, save to DB
    return reply.redirect('sageapp://email-connected?provider=gmail')
  })
}

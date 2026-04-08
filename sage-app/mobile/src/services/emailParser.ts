/**
 * emailParser — Extracts transaction data from financial emails.
 * Supports Gmail & Outlook. Uses pattern matching + LLM fallback for
 * unrecognized templates. Runs server-side; this module calls our backend.
 */
import { api } from './api'
import type { EmailReceipt, Transaction } from '../../../shared/types'

// ── Gmail OAuth scope needed ──────────────────────────────────────────────────
export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
]

// ── Subject patterns that indicate a financial email ─────────────────────────
const FINANCIAL_PATTERNS = [
  /receipt|recibo|comprobante/i,
  /payment|pago|cobro/i,
  /transaction|transacción/i,
  /purchase|compra/i,
  /invoice|factura/i,
  /bank statement|estado de cuenta/i,
  /charge|cargo/i,
  /order confirmed|pedido confirmado/i,
  /subscription renewed|suscripción renovada/i,
  /transfer|transferencia/i,
]

export type EmailProvider = 'gmail' | 'outlook'

export interface RawEmail {
  id: string
  subject: string
  from: string
  date: string
  body: string  // plain text version
  provider: EmailProvider
}

// ── Client-side pre-filter ────────────────────────────────────────────────────
export function isFinancialEmail(subject: string, from: string): boolean {
  const combined = `${subject} ${from}`.toLowerCase()
  return FINANCIAL_PATTERNS.some((p) => p.test(combined))
}

// ── Known sender → category heuristics ───────────────────────────────────────
const MERCHANT_CATEGORIES: Record<string, string> = {
  'amazon':        'shopping',
  'uber eats':     'food',
  'rappi':         'food',
  'netflix':       'subscriptions',
  'spotify':       'subscriptions',
  'apple.com':     'subscriptions',
  'google':        'subscriptions',
  'airbnb':        'travel',
  'booking.com':   'travel',
  'shell':         'transport',
  'bp ':           'transport',
  'walmart':       'shopping',
  'costco':        'shopping',
  'farmacia':      'health',
  'pharmacy':      'health',
  'hospital':      'health',
  'clinic':        'health',
  'gym':           'health',
  'electricity':   'utilities',
  'electric':      'utilities',
  'water bill':    'utilities',
  'internet':      'utilities',
}

export function guessCategoryFromMerchant(merchant: string): string {
  const lower = merchant.toLowerCase()
  for (const [keyword, category] of Object.entries(MERCHANT_CATEGORIES)) {
    if (lower.includes(keyword)) return category
  }
  return 'other'
}

// ── Amount extraction patterns ────────────────────────────────────────────────
const AMOUNT_PATTERNS = [
  /total[:\s]+[\$€£]?\s*([\d,]+\.?\d{0,2})/i,
  /amount[:\s]+[\$€£]?\s*([\d,]+\.?\d{0,2})/i,
  /[\$€£]\s*([\d,]+\.?\d{0,2})/,
  /monto[:\s]+[\$€£]?\s*([\d,]+\.?\d{0,2})/i,
  /([\d,]+\.?\d{2})\s*(?:USD|EUR|MXN|GBP|COP|ARS|BRL)/i,
]

export function extractAmount(text: string): number | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = text.match(pattern)
    if (match?.[1]) {
      const cleaned = match[1].replace(/,/g, '')
      const amount = parseFloat(cleaned)
      if (!isNaN(amount) && amount > 0) return amount
    }
  }
  return null
}

// ── Date extraction ───────────────────────────────────────────────────────────
const DATE_PATTERNS = [
  /(\d{4}-\d{2}-\d{2})/,                          // ISO
  /(\d{1,2}\/\d{1,2}\/\d{2,4})/,                 // MM/DD/YYYY
  /(\d{1,2}-\d{1,2}-\d{2,4})/,                   // MM-DD-YYYY
  /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}/i,
]

export function extractDate(text: string): string | null {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)
    if (match?.[0]) {
      try {
        const d = new Date(match[0])
        if (!isNaN(d.getTime())) return d.toISOString()
      } catch {
        // continue
      }
    }
  }
  return null
}

// ── Main parser — calls backend for LLM fallback ──────────────────────────────
export async function parseEmail(email: RawEmail): Promise<EmailReceipt> {
  // 1. Try local heuristics first (fast, offline)
  const amount = extractAmount(email.body)
  const date = extractDate(email.body) ?? email.date
  const category = guessCategoryFromMerchant(email.from + ' ' + email.subject)
  const localConfidence = amount !== null ? 0.7 : 0.3

  if (localConfidence >= 0.65) {
    return {
      id:        `email_${email.id}`,
      emailId:   email.id,
      subject:   email.subject,
      from:      email.from,
      date:      email.date,
      confidence: localConfidence,
      rawText:   email.body,
      status:    'pending',
      parsedTransaction: {
        amount:      amount ?? undefined,
        type:        'expense',
        category:    category as any,
        merchant:    email.from,
        description: email.subject,
        date,
        source:      'email',
        confidence:  localConfidence,
      },
    }
  }

  // 2. Fallback to backend LLM extraction
  const result = await api.post<EmailReceipt>('/emails/parse', {
    emailId:  email.id,
    subject:  email.subject,
    from:     email.from,
    date:     email.date,
    body:     email.body.slice(0, 4000), // trim for token limits
    provider: email.provider,
  })

  return result
}

// ── Batch processing with confirmation queue ──────────────────────────────────
export async function processBatchEmails(
  emails: RawEmail[],
  onProgress?: (done: number, total: number) => void,
): Promise<EmailReceipt[]> {
  const financial = emails.filter((e) => isFinancialEmail(e.subject, e.from))
  const results: EmailReceipt[] = []

  for (let i = 0; i < financial.length; i++) {
    const receipt = await parseEmail(financial[i])
    results.push(receipt)
    onProgress?.(i + 1, financial.length)
  }

  return results
}

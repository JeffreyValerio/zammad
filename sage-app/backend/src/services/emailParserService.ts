import Anthropic from '@anthropic-ai/sdk'
import { config } from '../config'
import type { EmailReceipt } from '../../../shared/types'

const anthropic = new Anthropic({ apiKey: config.anthropic.apiKey })

const AMOUNT_PATTERNS = [
  /total[:\s]+[\$€£]?\s*([\d,]+\.?\d{0,2})/i,
  /amount[:\s]+[\$€£]?\s*([\d,]+\.?\d{0,2})/i,
  /[\$€£]\s*([\d,]+\.?\d{0,2})/,
]

function extractAmount(text: string): number | null {
  for (const p of AMOUNT_PATTERNS) {
    const m = text.match(p)
    if (m?.[1]) {
      const n = parseFloat(m[1].replace(/,/g, ''))
      if (!isNaN(n) && n > 0) return n
    }
  }
  return null
}

export async function parseEmailBody(email: {
  emailId: string; subject: string; from: string; date: string; body: string; provider: string
}): Promise<EmailReceipt> {
  // Quick local extraction first
  const amount = extractAmount(email.body)
  if (amount && amount > 0) {
    return {
      id:        `receipt_${email.emailId}`,
      emailId:   email.emailId,
      subject:   email.subject,
      from:      email.from,
      date:      email.date,
      confidence: 0.75,
      rawText:   email.body.slice(0, 500),
      status:    'pending',
      parsedTransaction: {
        amount,
        type:     'expense',
        merchant: email.from.replace(/<.*>/, '').trim(),
        description: email.subject,
        date:     email.date,
        source:   'email',
        currency: 'USD',
        confidence: 0.75,
      },
    }
  }

  // LLM fallback
  try {
    const msg = await anthropic.messages.create({
      model: config.anthropic.model,
      max_tokens: 300,
      messages: [{
        role: 'user',
        content: `Extract transaction data from this financial email. Return JSON only.

Subject: ${email.subject}
From: ${email.from}
Body excerpt: ${email.body.slice(0, 2000)}

JSON format: {"amount": number|null, "merchant": "string", "currency": "USD", "date": "ISO8601|null", "confidence": 0.0-1.0}`,
      }],
    })

    const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}'
    const parsed = JSON.parse(text.trim())

    return {
      id:        `receipt_${email.emailId}`,
      emailId:   email.emailId,
      subject:   email.subject,
      from:      email.from,
      date:      email.date,
      confidence: parsed.confidence ?? 0.6,
      rawText:   email.body.slice(0, 500),
      status:    'pending',
      parsedTransaction: parsed.amount ? {
        amount:   parsed.amount,
        type:     'expense',
        merchant: parsed.merchant ?? email.from,
        date:     parsed.date ?? email.date,
        source:   'email',
        currency: parsed.currency ?? 'USD',
        confidence: parsed.confidence,
      } : undefined,
    }
  } catch {
    return {
      id:        `receipt_${email.emailId}`,
      emailId:   email.emailId,
      subject:   email.subject,
      from:      email.from,
      date:      email.date,
      confidence: 0.3,
      rawText:   email.body.slice(0, 500),
      status:    'pending',
    }
  }
}

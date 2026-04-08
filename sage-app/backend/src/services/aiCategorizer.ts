/**
 * aiCategorizer — LLM-powered transaction categorization.
 *
 * Pipeline:
 *   1. Rule-based (merchant keyword matching) — fastest, no API call
 *   2. Embedding similarity (if we have embeddings cache) — fast
 *   3. Claude/GPT mini — slow fallback, only when confidence < 0.7
 *
 * Results are cached in Redis to avoid re-processing identical merchants.
 */
import Anthropic from '@anthropic-ai/sdk'
import { config } from '../config'
import type { CategorySlug } from '../../../shared/types'

const anthropic = new Anthropic({ apiKey: config.anthropic.apiKey })

// ── Rule-based keyword → category map ────────────────────────────────────────
const KEYWORD_MAP: Array<{ pattern: RegExp; category: CategorySlug; confidence: number }> = [
  // Food
  { pattern: /starbucks|mcdonald|subway|chipotle|domino|pizza|sushi|restaurant|cafe|diner|burger|taco|kfc|nando|wendys|shake shack|five guys|popeyes|chick-fil|dunkin|tim hortons|costa coffee|pret a manger/i, category: 'food', confidence: 0.95 },
  { pattern: /uber eats|doordash|grubhub|postmates|instacart|rappi|ifood|glovo|deliveroo/i, category: 'food', confidence: 0.95 },
  { pattern: /whole foods|trader joe|kroger|safeway|publix|aldi|lidl|walmart grocery|costco food/i, category: 'food', confidence: 0.85 },

  // Transport
  { pattern: /uber|lyft|bolt|cabify|didi|grab|gojek|indriver/i, category: 'transport', confidence: 0.90 },
  { pattern: /shell|bp |chevron|exxon|mobil|citgo|sunoco|gas station|gasolinera|petrol/i, category: 'transport', confidence: 0.90 },
  { pattern: /delta|united|american airlines|southwest|jetblue|spirit|frontier|ryanair|easyjet|lufthansa|air france|iberia|volaris|aeromexico/i, category: 'travel', confidence: 0.92 },
  { pattern: /mta |metro|transit|subway|bus pass|train|amtrak|eurostar/i, category: 'transport', confidence: 0.88 },
  { pattern: /parking|park|toll|peaje/i, category: 'transport', confidence: 0.82 },

  // Housing
  { pattern: /rent|mortgage|hoa fee|property tax|lease/i, category: 'housing', confidence: 0.92 },
  { pattern: /ikea|wayfair|home depot|lowe|restoration hardware|west elm/i, category: 'housing', confidence: 0.78 },

  // Health
  { pattern: /cvs|walgreens|pharmacy|farmacia|duane reade|boots|drug store/i, category: 'health', confidence: 0.90 },
  { pattern: /doctor|hospital|clinic|dental|vision|optician|medica|health/i, category: 'health', confidence: 0.85 },
  { pattern: /gym|fitness|crossfit|planet fitness|equinox|anytime fitness|ymca|spa|yoga/i, category: 'health', confidence: 0.88 },

  // Entertainment
  { pattern: /netflix|hulu|disney\+|hbo|apple tv|prime video|peacock|paramount/i, category: 'subscriptions', confidence: 0.95 },
  { pattern: /spotify|apple music|tidal|youtube premium|deezer|pandora/i, category: 'subscriptions', confidence: 0.95 },
  { pattern: /cinema|movie|theater|theatre|ticketmaster|eventbrite/i, category: 'entertainment', confidence: 0.90 },
  { pattern: /steam|playstation|xbox|nintendo|epic games|twitch/i, category: 'entertainment', confidence: 0.92 },

  // Shopping
  { pattern: /amazon|ebay|etsy|shopify|aliexpress|wish|shein|zara|h&m|uniqlo|gap|old navy|target|walmart/i, category: 'shopping', confidence: 0.85 },
  { pattern: /apple store|best buy|micro center|b&h|newegg/i, category: 'shopping', confidence: 0.85 },

  // Education
  { pattern: /coursera|udemy|skillshare|linkedin learning|masterclass|duolingo plus|khan|tutoring/i, category: 'education', confidence: 0.92 },
  { pattern: /university|college|tuition|school fee/i, category: 'education', confidence: 0.90 },
  { pattern: /amazon kindle|audible|scribd|books|bookstore/i, category: 'education', confidence: 0.72 },

  // Travel
  { pattern: /airbnb|booking\.com|hotels\.com|expedia|vrbo|kayak|hopper/i, category: 'travel', confidence: 0.95 },
  { pattern: /hotel|resort|inn|motel|hostel/i, category: 'travel', confidence: 0.88 },

  // Utilities
  { pattern: /electric|electricity|gas bill|water bill|utility|comcast|verizon|at&t|t-mobile|spectrum|xfinity|internet/i, category: 'utilities', confidence: 0.92 },

  // Subscriptions
  { pattern: /adobe|microsoft 365|office 365|dropbox|google one|icloud|1password|lastpass/i, category: 'subscriptions', confidence: 0.95 },

  // Savings / Investment
  { pattern: /robinhood|fidelity|vanguard|schwab|etrade|coinbase|binance|kraken|transfer to savings|savings deposit/i, category: 'investment', confidence: 0.90 },
  { pattern: /paycheck|salary|direct deposit|freelance|invoice payment|wire transfer in/i, category: 'income', confidence: 0.88 },
]

export interface CategorizationResult {
  category:   CategorySlug
  confidence: number
  method:     'rules' | 'llm'
}

// ── Rule-based pass ───────────────────────────────────────────────────────────
function ruleBasedCategorize(merchant: string, description?: string): CategorizationResult | null {
  const text = `${merchant} ${description ?? ''}`.toLowerCase()
  for (const rule of KEYWORD_MAP) {
    if (rule.pattern.test(text)) {
      return { category: rule.category, confidence: rule.confidence, method: 'rules' }
    }
  }
  return null
}

// ── LLM pass — Claude Haiku (fast, cheap) ────────────────────────────────────
async function llmCategorize(
  merchant: string,
  amount: number,
  description?: string,
): Promise<CategorizationResult> {
  const categories: CategorySlug[] = [
    'food', 'transport', 'housing', 'health', 'entertainment',
    'shopping', 'education', 'travel', 'utilities', 'savings',
    'investment', 'income', 'subscriptions', 'other',
  ]

  const prompt = `Categorize this financial transaction into exactly one category.

Merchant: ${merchant}
Amount: $${amount}
Description: ${description ?? 'N/A'}

Categories: ${categories.join(', ')}

Respond with JSON only: {"category": "<slug>", "confidence": <0.0–1.0>}`

  try {
    const msg = await anthropic.messages.create({
      model:      config.anthropic.model,
      max_tokens: 100,
      messages:   [{ role: 'user', content: prompt }],
    })

    const text = msg.content[0].type === 'text' ? msg.content[0].text : ''
    const parsed = JSON.parse(text.trim())
    const category: CategorySlug = categories.includes(parsed.category)
      ? parsed.category
      : 'other'

    return { category, confidence: parsed.confidence ?? 0.7, method: 'llm' }
  } catch {
    return { category: 'other', confidence: 0.5, method: 'llm' }
  }
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function categorizeTransaction(
  merchant: string,
  amount:   number,
  description?: string,
): Promise<CategorizationResult> {
  // 1. Try rules first (no API call needed)
  const ruleResult = ruleBasedCategorize(merchant, description)
  if (ruleResult && ruleResult.confidence >= 0.85) {
    return ruleResult
  }

  // 2. LLM fallback
  const llmResult = await llmCategorize(merchant, amount, description)

  // Return whichever has higher confidence
  if (ruleResult && ruleResult.confidence >= llmResult.confidence) {
    return ruleResult
  }
  return llmResult
}

// ── Batch categorization ──────────────────────────────────────────────────────
export async function categorizeBatch(
  transactions: Array<{ merchant: string; amount: number; description?: string }>
): Promise<CategorizationResult[]> {
  return Promise.all(
    transactions.map((tx) => categorizeTransaction(tx.merchant, tx.amount, tx.description))
  )
}

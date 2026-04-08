/**
 * bankingService — Open Banking integration via Plaid (US/Canada/Europe)
 * and Belvo (LATAM: México, Colombia, Brasil).
 *
 * Flow:
 *   1. User taps "Connect Bank"
 *   2. We fetch a link_token from our backend
 *   3. Open Plaid/Belvo Link SDK in-app browser
 *   4. Exchange public_token for access_token (server-side)
 *   5. Poll or webhook-receive transactions
 */
import { Linking } from 'react-native'
import { api } from './api'
import type { BankAccount, Transaction } from '../../../shared/types'

export type BankRegion = 'us' | 'latam' | 'eu'

export interface LinkSession {
  linkToken:  string
  expiration: string
  provider:   'plaid' | 'belvo'
}

export interface LinkedBank {
  institutionId:   string
  institutionName: string
  accounts:        BankAccount[]
}

// ── Step 1: Get link token from backend ──────────────────────────────────────
export async function createLinkSession(region: BankRegion): Promise<LinkSession> {
  return api.post<LinkSession>('/banking/link-session', { region })
}

// ── Step 2: Open the bank link UI ────────────────────────────────────────────
export async function openBankLink(session: LinkSession): Promise<string | null> {
  const callbackUrl = 'sageapp://banking/callback'
  const linkUrl = buildLinkUrl(session, callbackUrl)

  return new Promise((resolve) => {
    // Listen for deep link callback with public_token
    const subscription = Linking.addEventHandler('url', ({ url }) => {
      if (url.startsWith(callbackUrl)) {
        subscription.remove()
        const params = new URL(url).searchParams
        resolve(params.get('public_token'))
      }
    })

    Linking.openURL(linkUrl).catch(() => {
      subscription.remove()
      resolve(null)
    })
  })
}

function buildLinkUrl(session: LinkSession, callbackUrl: string): string {
  const base = session.provider === 'plaid'
    ? 'https://cdn.plaid.com/link/v2/stable/link.html'
    : 'https://link.belvo.com'

  return `${base}?token=${session.linkToken}&redirect_uri=${encodeURIComponent(callbackUrl)}`
}

// ── Step 3: Exchange public token (backend does the actual exchange) ──────────
export async function exchangePublicToken(
  publicToken: string,
  provider: 'plaid' | 'belvo',
): Promise<LinkedBank> {
  return api.post<LinkedBank>('/banking/exchange-token', { publicToken, provider })
}

// ── Full connect flow (convenience) ──────────────────────────────────────────
export async function connectBank(region: BankRegion): Promise<LinkedBank | null> {
  const session  = await createLinkSession(region)
  const pubToken = await openBankLink(session)
  if (!pubToken) return null
  return exchangePublicToken(pubToken, session.provider)
}

// ── Fetch linked accounts ─────────────────────────────────────────────────────
export async function getLinkedAccounts(): Promise<BankAccount[]> {
  return api.get<BankAccount[]>('/banking/accounts')
}

// ── Fetch & sync transactions ─────────────────────────────────────────────────
export interface SyncResult {
  added:    Transaction[]
  modified: Transaction[]
  removed:  string[]        // transaction IDs
  nextCursor?: string
}

export async function syncTransactions(
  accountId: string,
  cursor?: string,
): Promise<SyncResult> {
  const path = cursor
    ? `/banking/accounts/${accountId}/sync?cursor=${cursor}`
    : `/banking/accounts/${accountId}/sync`
  return api.get<SyncResult>(path)
}

// ── Disconnect a bank ─────────────────────────────────────────────────────────
export async function disconnectBank(institutionId: string): Promise<void> {
  await api.delete(`/banking/institutions/${institutionId}`)
}

// ── Account balance refresh ───────────────────────────────────────────────────
export async function refreshBalances(accountIds: string[]): Promise<BankAccount[]> {
  return api.post<BankAccount[]>('/banking/balances/refresh', { accountIds })
}

/**
 * api — Typed HTTP client for the Sage backend.
 * Auto-attaches auth token, handles refresh, exponential backoff on 5xx.
 */
import AsyncStorage from '@react-native-async-storage/async-storage'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'
const TOKEN_KEY = '@sage/auth_token'
const REFRESH_KEY = '@sage/refresh_token'

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY)
}

export async function setTokens(access: string, refresh: string) {
  await Promise.all([
    AsyncStorage.setItem(TOKEN_KEY, access),
    AsyncStorage.setItem(REFRESH_KEY, refresh),
  ])
}

export async function clearTokens() {
  await Promise.all([
    AsyncStorage.removeItem(TOKEN_KEY),
    AsyncStorage.removeItem(REFRESH_KEY),
  ])
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = await AsyncStorage.getItem(REFRESH_KEY)
  if (!refresh) return null

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    })
    if (!res.ok) return null
    const data = await res.json()
    await setTokens(data.accessToken, data.refreshToken)
    return data.accessToken
  } catch {
    return null
  }
}

// ── Core request ─────────────────────────────────────────────────────────────

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  retries = 3,
): Promise<T> {
  let token = await getToken()
  const url = `${BASE_URL}${path}`

  const makeHeaders = (tok: string | null) => ({
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
  })

  let attempt = 0
  while (attempt <= retries) {
    const res = await fetch(url, {
      method,
      headers: makeHeaders(token),
      body: body != null ? JSON.stringify(body) : undefined,
    })

    // Token expired → try refresh once
    if (res.status === 401 && attempt === 0) {
      const fresh = await refreshAccessToken()
      if (fresh) {
        token = fresh
        attempt++
        continue
      }
      throw new ApiError(401, 'Unauthorized')
    }

    // Server error → exponential backoff
    if (res.status >= 500 && attempt < retries) {
      await sleep(Math.pow(2, attempt) * 500)
      attempt++
      continue
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new ApiError(res.status, err.message ?? `HTTP ${res.status}`)
    }

    const json = await res.json()
    return json.data ?? json
  }

  throw new ApiError(503, 'Max retries exceeded')
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

// ── Public API ────────────────────────────────────────────────────────────────

export const api = {
  get:    <T>(path: string)                    => request<T>('GET',    path),
  post:   <T>(path: string, body: unknown)     => request<T>('POST',   path, body),
  put:    <T>(path: string, body: unknown)     => request<T>('PUT',    path, body),
  patch:  <T>(path: string, body: unknown)     => request<T>('PATCH',  path, body),
  delete: <T>(path: string)                    => request<T>('DELETE', path),
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

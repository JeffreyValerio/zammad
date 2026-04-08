export const config = {
  nodeEnv:    process.env.NODE_ENV ?? 'development',
  port:       parseInt(process.env.PORT ?? '3000', 10),
  jwtSecret:  process.env.JWT_SECRET ?? 'CHANGE_ME_IN_PRODUCTION_USE_32_CHAR_MIN',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'REFRESH_CHANGE_ME_TOO_32_CHAR_MIN',

  corsOrigins: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),

  database: {
    url: process.env.DATABASE_URL ?? 'postgresql://sage:sage@localhost:5432/sage_db',
  },

  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  },

  // Plaid (US/Canada)
  plaid: {
    clientId:    process.env.PLAID_CLIENT_ID ?? '',
    secret:      process.env.PLAID_SECRET ?? '',
    environment: process.env.PLAID_ENV ?? 'sandbox',
  },

  // Belvo (LATAM)
  belvo: {
    secretId:  process.env.BELVO_SECRET_ID ?? '',
    secretKey: process.env.BELVO_SECRET_KEY ?? '',
    url:       process.env.BELVO_URL ?? 'https://sandbox.belvo.com',
  },

  // OpenAI for receipt parsing fallback + DNA generation
  openai: {
    apiKey: process.env.OPENAI_API_KEY ?? '',
    model:  process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
  },

  // Alternatively use Claude (Anthropic)
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? '',
    model:  process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001',
  },

  // Gmail OAuth (for email receipt sync)
  google: {
    clientId:     process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    redirectUri:  process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:3000/api/v1/auth/google/callback',
  },

  // Microsoft (Outlook)
  microsoft: {
    clientId:     process.env.MICROSOFT_CLIENT_ID ?? '',
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET ?? '',
    tenantId:     'common',
    redirectUri:  process.env.MICROSOFT_REDIRECT_URI ?? 'http://localhost:3000/api/v1/auth/outlook/callback',
  },
} as const

export type Config = typeof config

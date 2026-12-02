import { z } from 'zod'

/**
 * All configuration comes from environment variables, validated at startup:
 * a missing or invalid value stops the server immediately with a clear
 * message instead of failing later. See .env.example for documentation.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  // Comma-separated list of frontend origins allowed to call the API.
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  // Max API requests per IP per 15 minutes.
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
})

export function loadConfig(source = process.env) {
  const parsed = schema.safeParse(source)
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
    throw new Error(`Invalid environment configuration — ${problems}`)
  }
  const env = parsed.data
  return {
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    port: env.PORT,
    corsOrigins: env.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean),
    logLevel: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    rateLimitMax: env.RATE_LIMIT_MAX,
  }
}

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
  // Max contributions / likes / reports per IP per 15 minutes (Future Lab, Hall of Legacy).
  WRITE_LIMIT_MAX: z.coerce.number().int().positive().default(30),
  // libSQL database: a local SQLite file in development, Turso in production
  // (libsql://…). The token is a SECRET: only in .env or the host's dashboard.
  DATABASE_URL: z.string().min(1).default('file:data/humanity-2046.db'),
  DATABASE_AUTH_TOKEN: z.string().optional(),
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
    writeLimitMax: env.WRITE_LIMIT_MAX,
    // Tests always use a throw-away in-memory database.
    database: { url: env.NODE_ENV === 'test' ? ':memory:' : env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN || undefined },
  }
}

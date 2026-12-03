import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { rateLimit } from 'express-rate-limit'
import { pinoHttp } from 'pino-http'
import { healthRouter } from './routes/health.js'
import { inventionsRouter } from './routes/inventions.js'
import { inventionsService } from './services/inventions.js'
import { messagesRouter } from './routes/messages.js'
import { messagesService } from './services/messages.js'
import { errorHandler, notFound } from './middleware/errors.js'
import { HttpError } from './utils/HttpError.js'

/**
 * Builds the Express application without starting it, so tests can drive it
 * with supertest. Order matters: security → logging → parsing → routes → errors.
 */
export function createApp({ config, logger, db }) {
  const app = express()

  // Behind Render's proxy: trust it so rate limiting sees the real client IP.
  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without Origin (curl, health checks) are allowed.
        if (!origin || config.corsOrigins.includes(origin)) return callback(null, true)
        return callback(new HttpError(403, 'CORS_REJECTED', 'Origin not allowed'))
      },
      methods: ['GET', 'POST'],
    }),
  )
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }))
  app.use(express.json({ limit: '10kb' }))

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: config.rateLimitMax,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      // Health checks from the host / monitoring must never be throttled.
      skip: (req) => req.path === '/health',
      handler: (_req, _res, next) => next(new HttpError(429, 'RATE_LIMITED', 'Too many requests, please slow down')),
    }),
  )

  app.use('/api/health', healthRouter({ db }))
  app.use('/api/inventions', inventionsRouter({ service: inventionsService(db), config }))
  app.use('/api/messages', messagesRouter({ service: messagesService(db), config }))

  app.use(notFound)
  app.use(errorHandler)
  return app
}

import { loadConfig } from './config/env.js'
import { createLogger } from './utils/logger.js'
import { createApp } from './app.js'
import { createDatabase, migrate } from './db/database.js'

const config = loadConfig()
const logger = createLogger(config.logLevel)
const db = createDatabase(config.database)
await migrate(db)
const app = createApp({ config, logger, db })

const server = app.listen(config.port, () => {
  // The database URL is logged without its token (the token is never logged).
  logger.info({ port: config.port, env: config.env, corsOrigins: config.corsOrigins, database: config.database.url.split('?')[0] }, 'HUMANITY 2046 API listening')
  if (config.isProduction && config.database.url.startsWith('file:')) {
    // On Render's free plan the disk is wiped at every restart: contributions would be lost.
    logger.warn('DATABASE_URL is a local file in production: set the Turso URL and token (docs/DEPLOIEMENT.md §5)')
  }
})

// Graceful shutdown: hosting platforms send SIGTERM before replacing the instance.
function shutdown(signal) {
  logger.info({ signal }, 'Shutting down')
  server.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

import { loadConfig } from './config/env.js'
import { createLogger } from './utils/logger.js'
import { createApp } from './app.js'

const config = loadConfig()
const logger = createLogger(config.logLevel)
const app = createApp({ config, logger })

const server = app.listen(config.port, () => {
  logger.info({ port: config.port, env: config.env, corsOrigins: config.corsOrigins }, 'HUMANITY 2046 API listening')
})

// Graceful shutdown: hosting platforms send SIGTERM before replacing the instance.
function shutdown(signal) {
  logger.info({ signal }, 'Shutting down')
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

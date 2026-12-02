import pino from 'pino'

/**
 * Structured JSON logs (readable in the hosting platform's log viewer).
 * Headers that may carry credentials and visitor IPs are redacted:
 * no sensitive information is written to the logs (§8.5.6).
 */
export function createLogger(level) {
  return pino({
    level,
    // No pid/hostname: the platform already tags each line with the instance.
    base: null,
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'req.remoteAddress', 'req.remotePort'],
      remove: true,
    },
  })
}

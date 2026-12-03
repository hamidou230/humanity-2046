import { Router } from 'express'

/**
 * GET /api/health — used by the hosting platform, the CI smoke test, the
 * frontend status indicator and the wake-up call made when a visitor arrives.
 * It also touches the database, so a waking server reconnects to it at once.
 * The service stays « ok » if the database is down (the museum keeps working):
 * the `database` field says it.
 */
export function healthRouter({ db }) {
  const router = Router()
  router.get('/', async (_req, res) => {
    let database = 'ok'
    try {
      await db.execute('SELECT 1')
    } catch {
      database = 'error'
    }
    res.json({
      status: 'ok',
      database,
      service: 'humanity-2046-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  })
  return router
}

import { Router } from 'express'

/**
 * GET /api/health — used by the hosting platform, the CI smoke test and the
 * frontend status indicator. Phase 5 adds a database check here.
 */
export function healthRouter() {
  const router = Router()
  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'humanity-2046-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    })
  })
  return router
}

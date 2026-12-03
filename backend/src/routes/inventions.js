import { Router } from 'express'
import { z } from 'zod'
import { byId, cleanText, parseContribution, writeLimiter } from '../utils/contributions.js'

// Length limits (§5.2). The frontend uses the same values.
export const LIMITS = { problem: 280, name: 60, description: 400, howItWorks: 500, author: 24 }

const inventionSchema = z.object({
  problem: cleanText(10, LIMITS.problem),
  name: cleanText(3, LIMITS.name),
  description: cleanText(10, LIMITS.description),
  howItWorks: cleanText(10, LIMITS.howItWorks),
  author: cleanText(0, LIMITS.author).optional(),
})

/**
 * Future Lab API (EF-11):
 *   GET  /api/inventions?sort=recent|popular   visible inventions
 *   POST /api/inventions                        propose an invention
 *   POST /api/inventions/:id/like               appreciate it
 *   POST /api/inventions/:id/report             report it (hidden after 3 reports)
 */
export function inventionsRouter({ service, config }) {
  const router = Router()
  const writeLimit = writeLimiter(config)

  router.get('/', async (req, res) => {
    const sort = req.query.sort === 'popular' ? 'popular' : 'recent'
    res.json({ inventions: await service.list({ sort }) })
  })

  router.post('/', writeLimit, async (req, res) => {
    const data = parseContribution(inventionSchema, req.body, 'invention')
    res.status(201).json({ invention: await service.create(data) })
  })

  router.post(
    '/:id/like',
    writeLimit,
    byId(async (id) => {
      const likes = await service.like(id)
      return likes === null ? null : { likes }
    }, 'Invention'),
  )
  router.post('/:id/report', writeLimit, byId((id) => service.report(id), 'Invention'))

  return router
}

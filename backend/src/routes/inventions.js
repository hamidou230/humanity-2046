import { Router } from 'express'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from '../utils/HttpError.js'
import { hasInappropriateWords } from '../services/moderation.js'

// Length limits (§5.2). The frontend uses the same values.
export const LIMITS = { problem: 280, name: 60, description: 400, howItWorks: 500, author: 24 }

const text = (min, max) =>
  z
    .string()
    .transform((value) => value.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : '')).replace(/[ \t]+/g, ' ').trim())
    .pipe(z.string().min(min).max(max))

const inventionSchema = z.object({
  problem: text(10, LIMITS.problem),
  name: text(3, LIMITS.name),
  description: text(10, LIMITS.description),
  howItWorks: text(10, LIMITS.howItWorks),
  author: text(0, LIMITS.author).optional(),
})

const idSchema = z.coerce.number().int().positive()

/**
 * Future Lab API (EF-11):
 *   GET  /api/inventions?sort=recent|popular   visible inventions
 *   POST /api/inventions                        propose an invention
 *   POST /api/inventions/:id/like               appreciate it
 *   POST /api/inventions/:id/report             report it (hidden after 3 reports)
 */
export function inventionsRouter({ service, config }) {
  const router = Router()
  // Writing is limited much more strictly than reading.
  const writeLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.writeLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new HttpError(429, 'RATE_LIMITED', 'Too many contributions, please wait a little')),
  })

  router.get('/', async (req, res) => {
    const sort = req.query.sort === 'popular' ? 'popular' : 'recent'
    res.json({ inventions: await service.list({ sort }) })
  })

  router.post('/', writeLimit, async (req, res) => {
    const parsed = inventionSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid invention', parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })))
    }
    const fields = Object.entries(parsed.data).filter(([, value]) => value && hasInappropriateWords(value))
    if (fields.length) {
      throw new HttpError(422, 'INAPPROPRIATE_CONTENT', 'Inappropriate words are not allowed', fields.map(([field]) => ({ field })))
    }
    res.status(201).json({ invention: await service.create(parsed.data) })
  })

  const byId = (action) => async (req, res) => {
    const id = idSchema.safeParse(req.params.id)
    if (!id.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid id')
    const result = await action(id.data)
    if (result === null) throw new HttpError(404, 'NOT_FOUND', 'Invention not found')
    res.json(result)
  }

  router.post('/:id/like', writeLimit, byId(async (id) => {
    const likes = await service.like(id)
    return likes === null ? null : { likes }
  }))
  router.post('/:id/report', writeLimit, byId((id) => service.report(id)))

  return router
}

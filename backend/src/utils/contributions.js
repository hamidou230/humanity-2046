import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from './HttpError.js'
import { hasInappropriateWords } from '../services/moderation.js'

/**
 * Shared rules for what visitors write (Future Lab and Hall of Legacy, §5.2):
 * cleaned text with a length limit, word filter, strict write limit, ids.
 */

/** Removes control characters (line breaks kept), collapses spaces, trims, then checks the length. */
export const cleanText = (min, max) =>
  z
    .string()
    .transform((value) => value.replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : '')).replace(/[ \t]+/g, ' ').trim())
    .pipe(z.string().min(min).max(max))

/** Writing is limited much more strictly than reading. */
export const writeLimiter = (config) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.writeLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new HttpError(429, 'RATE_LIMITED', 'Too many contributions, please wait a little')),
  })

/** Validates a body with a zod schema and the word filter; returns the cleaned data or throws 400 / 422. */
export function parseContribution(schema, body, label) {
  const parsed = schema.safeParse(body ?? {})
  if (!parsed.success) {
    throw new HttpError(400, 'VALIDATION_ERROR', `Invalid ${label}`, parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })))
  }
  const fields = Object.entries(parsed.data).filter(([, value]) => typeof value === 'string' && value && hasInappropriateWords(value))
  if (fields.length) {
    throw new HttpError(422, 'INAPPROPRIATE_CONTENT', 'Inappropriate words are not allowed', fields.map(([field]) => ({ field })))
  }
  return parsed.data
}

const idSchema = z.coerce.number().int().positive()

/** Route handler for « /:id/... » actions: 400 on a bad id, 404 when the action returns null. */
export const byId = (action, label) => async (req, res) => {
  const id = idSchema.safeParse(req.params.id)
  if (!id.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid id')
  const result = await action(id.data)
  if (result === null) throw new HttpError(404, 'NOT_FOUND', `${label} not found`)
  res.json(result)
}

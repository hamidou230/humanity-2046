import { Router } from 'express'
import { z } from 'zod'
import { byId, cleanText, parseContribution, writeLimiter } from '../utils/contributions.js'
import { MESSAGE_KINDS } from '../services/messages.js'

// Length limits (§5.2). The frontend uses the same values.
export const MESSAGE_LIMITS = { content: 280, author: 24 }

const messageSchema = z.object({
  kind: z.enum(MESSAGE_KINDS).default('message'),
  content: cleanText(3, MESSAGE_LIMITS.content),
  author: cleanText(0, MESSAGE_LIMITS.author).optional(),
})

/**
 * Hall of Legacy API (EF-12):
 *   GET  /api/messages               visible messages, newest first
 *   POST /api/messages               leave a message for 2046
 *   POST /api/messages/:id/report    report it (hidden after 3 reports)
 */
export function messagesRouter({ service, config }) {
  const router = Router()
  const writeLimit = writeLimiter(config)

  router.get('/', async (_req, res) => {
    res.json({ messages: await service.list() })
  })

  router.post('/', writeLimit, async (req, res) => {
    const data = parseContribution(messageSchema, req.body, 'message')
    res.status(201).json({ message: await service.create(data) })
  })

  router.post('/:id/report', writeLimit, byId((id) => service.report(id), 'Message'))

  return router
}

import { Lightbulb, MessageCircle, Star } from 'lucide-react'

/**
 * Hall of Legacy (EF-12): what a visitor can leave for 2046 — a message, a
 * wish or an idea. Same limits as the server (backend/src/routes/messages.js),
 * which checks them again with the filter of inappropriate words (§5.2).
 */
export const MESSAGE_KINDS = [
  { id: 'message', icon: MessageCircle, color: '#2ee6ff' },
  { id: 'wish', icon: Star, color: '#e9b949' },
  { id: 'idea', icon: Lightbulb, color: '#f9a8d4' },
]
export const MESSAGE_MIN = 3
export const MESSAGE_MAX = 280
export const AUTHOR_MAX = 24

export const kindOf = (id) => MESSAGE_KINDS.find((kind) => kind.id === id) ?? MESSAGE_KINDS[0]

export const cleanText = (value) => String(value ?? '').replace(/[ \t]+/g, ' ').trim()

/** The message as sent to the API (trimmed, empty nickname left out). */
export function toMessagePayload({ kind, content, author }) {
  const payload = { kind, content: cleanText(content) }
  if (cleanText(author)) payload.author = cleanText(author)
  return payload
}

export const isValidMessage = (content) => {
  const length = cleanText(content).length
  return length >= MESSAGE_MIN && length <= MESSAGE_MAX
}

/** Gentle floating of each note on the wall: duration and delay from its id (no randomness during render). */
export const floatStyle = (id) => ({ animationDuration: `${6 + (id % 5)}s`, animationDelay: `-${(id * 1.7) % 6}s` })

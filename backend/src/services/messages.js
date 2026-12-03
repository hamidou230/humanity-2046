/**
 * Hall of Legacy (EF-12): messages left by visitors for 2046 — a message,
 * a wish or an idea. A message reported 3 times is hidden automatically (§5.2).
 */
import { HIDE_AFTER_REPORTS } from './inventions.js'

export const MESSAGE_KINDS = ['message', 'wish', 'idea']
export const WALL_SIZE = 80

const COLUMNS = 'id, kind, content, author_alias, created_at'

const toMessage = (row) => ({
  id: Number(row.id),
  kind: row.kind,
  content: row.content,
  author: row.author_alias ?? null,
  createdAt: row.created_at,
})

export function messagesService(db) {
  return {
    async list() {
      const result = await db.execute({ sql: `SELECT ${COLUMNS} FROM messages WHERE hidden = 0 ORDER BY id DESC LIMIT ?`, args: [WALL_SIZE] })
      return result.rows.map(toMessage)
    },

    async create({ kind, content, author }) {
      const result = await db.execute({
        sql: `INSERT INTO messages (kind, content, author_alias) VALUES (?, ?, ?) RETURNING ${COLUMNS}`,
        args: [kind, content, author || null],
      })
      return toMessage(result.rows[0])
    },

    /** Returns { hidden } after the report, or null if the message does not exist. */
    async report(id) {
      const result = await db.execute({
        sql: 'UPDATE messages SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= ? THEN 1 ELSE hidden END WHERE id = ? RETURNING hidden',
        args: [HIDE_AFTER_REPORTS, id],
      })
      return result.rows[0] ? { hidden: Number(result.rows[0].hidden) === 1 } : null
    },
  }
}

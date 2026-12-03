/**
 * Future Lab (EF-11): inventions proposed by visitors.
 * An invention reported 3 times is hidden automatically (§5.2).
 */
export const HIDE_AFTER_REPORTS = 3
export const PAGE_SIZE = 60

const toInvention = (row) => ({
  id: Number(row.id),
  problem: row.problem,
  name: row.name,
  description: row.description,
  howItWorks: row.how_it_works,
  author: row.author_alias ?? null,
  likes: Number(row.likes),
  createdAt: row.created_at,
})

const COLUMNS = 'id, problem, name, description, how_it_works, author_alias, likes, created_at'

export function inventionsService(db) {
  return {
    async list({ sort = 'recent' } = {}) {
      const order = sort === 'popular' ? 'likes DESC, id DESC' : 'id DESC'
      const result = await db.execute({ sql: `SELECT ${COLUMNS} FROM inventions WHERE hidden = 0 ORDER BY ${order} LIMIT ?`, args: [PAGE_SIZE] })
      return result.rows.map(toInvention)
    },

    async create({ problem, name, description, howItWorks, author }) {
      const result = await db.execute({
        sql: `INSERT INTO inventions (problem, name, description, how_it_works, author_alias) VALUES (?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
        args: [problem, name, description, howItWorks, author || null],
      })
      return toInvention(result.rows[0])
    },

    /** Returns the new number of likes, or null if the invention does not exist (or is hidden). */
    async like(id) {
      const result = await db.execute({ sql: 'UPDATE inventions SET likes = likes + 1 WHERE id = ? AND hidden = 0 RETURNING likes', args: [id] })
      return result.rows[0] ? Number(result.rows[0].likes) : null
    },

    /** Returns { hidden } after the report, or null if the invention does not exist. */
    async report(id) {
      const result = await db.execute({
        sql: 'UPDATE inventions SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= ? THEN 1 ELSE hidden END WHERE id = ? RETURNING hidden',
        args: [HIDE_AFTER_REPORTS, id],
      })
      return result.rows[0] ? { hidden: Number(result.rows[0].hidden) === 1 } : null
    },
  }
}

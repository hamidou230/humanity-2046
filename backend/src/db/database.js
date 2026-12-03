import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'

/**
 * Database access through libSQL: the same code talks to a local SQLite file
 * (development), to an in-memory database (tests) or to Turso (production).
 * Every query uses parameters (`?`): user text is never concatenated into SQL.
 */
export function createDatabase({ url, authToken }) {
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice('file:'.length)), { recursive: true })
  return createClient({ url, authToken })
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS inventions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    problem TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    how_it_works TEXT NOT NULL,
    author_alias TEXT,
    likes INTEGER NOT NULL DEFAULT 0,
    reports INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  'CREATE INDEX IF NOT EXISTS inventions_visible ON inventions (hidden, created_at)',
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL DEFAULT 'message',
    content TEXT NOT NULL,
    author_alias TEXT,
    reports INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  'CREATE INDEX IF NOT EXISTS messages_visible ON messages (hidden, id)',
]

/** Creates the tables if they do not exist yet (safe to run at every start). */
export async function migrate(db) {
  await db.batch(SCHEMA, 'write')
}

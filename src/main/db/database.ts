import path from 'node:path'
import { app } from 'electron'
import Database from 'better-sqlite3'

let db: Database.Database | null = null

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON sessions(updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
  content     TEXT NOT NULL DEFAULT '',
  cost_usd    REAL,
  duration_ms INTEGER,
  model       TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id, created_at ASC);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`

export function initDatabase(): void {
  if (db) return

  const dbPath = path.join(app.getPath('userData'), 'figma-claude.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)

  // Migration: add figma_file_key column to sessions
  const columns = db.pragma('table_info(sessions)') as Array<{ name: string }>
  if (!columns.some(c => c.name === 'figma_file_key')) {
    db.exec('ALTER TABLE sessions ADD COLUMN figma_file_key TEXT')
  }
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

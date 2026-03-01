import crypto from 'node:crypto'
import type { Session } from '../../shared/types/session'
import { getDatabase } from './database'

interface SessionRow {
  id: string
  title: string
  created_at: string
  updated_at: string
}

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function listSessions(): Session[] {
  const db = getDatabase()
  const rows = db.prepare('SELECT * FROM sessions ORDER BY updated_at DESC').all() as SessionRow[]
  return rows.map(toSession)
}

export function createSession(title: string): Session {
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()

  db.prepare('INSERT INTO sessions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)').run(
    id,
    title,
    now,
    now,
  )

  return { id, title, createdAt: now, updatedAt: now }
}

export function deleteSession(id: string): void {
  const db = getDatabase()
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id)
}

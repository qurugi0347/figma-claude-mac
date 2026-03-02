import crypto from 'node:crypto'
import type { Session } from '../../shared/types/session'
import { getDatabase } from './database'

interface SessionRow {
  id: string
  title: string
  figma_file_key: string | null
  created_at: string
  updated_at: string
}

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    title: row.title,
    figmaFileKey: row.figma_file_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function listSessions(): Session[] {
  const db = getDatabase()
  const rows = db.prepare('SELECT * FROM sessions ORDER BY updated_at DESC').all() as SessionRow[]
  return rows.map(toSession)
}

export function getSession(id: string): Session | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as SessionRow | undefined
  return row ? toSession(row) : null
}

export function createSession(title: string, figmaFileKey?: string): Session {
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const fileKey = figmaFileKey ?? null

  db.prepare('INSERT INTO sessions (id, title, figma_file_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    title,
    fileKey,
    now,
    now,
  )

  return { id, title, figmaFileKey: fileKey, createdAt: now, updatedAt: now }
}

export function deleteSession(id: string): void {
  const db = getDatabase()
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id)
}

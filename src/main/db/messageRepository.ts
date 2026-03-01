import crypto from 'node:crypto'
import type { Message } from '../../shared/types/message'
import { getDatabase } from './database'

interface MessageRow {
  id: string
  session_id: string
  role: string
  content: string
  cost_usd: number | null
  duration_ms: number | null
  model: string | null
  created_at: string
}

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role as 'user' | 'assistant',
    content: row.content,
    costUsd: row.cost_usd,
    durationMs: row.duration_ms,
    model: row.model,
    createdAt: row.created_at,
  }
}

export function insertMessage(
  sessionId: string,
  role: 'user' | 'assistant',
  content: string,
  extra?: { costUsd?: number; durationMs?: number; model?: string },
): Message {
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = crypto.randomUUID()

  db.prepare(
    'INSERT INTO messages (id, session_id, role, content, cost_usd, duration_ms, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(id, sessionId, role, content, extra?.costUsd ?? null, extra?.durationMs ?? null, extra?.model ?? null, now)

  return {
    id,
    sessionId,
    role,
    content,
    costUsd: extra?.costUsd ?? null,
    durationMs: extra?.durationMs ?? null,
    model: extra?.model ?? null,
    createdAt: now,
  }
}

export function listMessages(sessionId: string): Message[] {
  const db = getDatabase()
  const rows = db
    .prepare('SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC')
    .all(sessionId) as MessageRow[]
  return rows.map(toMessage)
}

export function deleteMessagesBySession(sessionId: string): void {
  const db = getDatabase()
  db.prepare('DELETE FROM messages WHERE session_id = ?').run(sessionId)
}

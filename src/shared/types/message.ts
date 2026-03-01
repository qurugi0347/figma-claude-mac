export interface Message {
  id: string
  sessionId: string
  role: 'user' | 'assistant'
  content: string
  costUsd: number | null
  durationMs: number | null
  model: string | null
  createdAt: string // ISO 8601
}

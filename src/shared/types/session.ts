export interface Session {
  id: string
  title: string
  createdAt: string // ISO 8601
  updatedAt: string // ISO 8601
}

export type AppView = 'chat' | 'setup' | 'settings'

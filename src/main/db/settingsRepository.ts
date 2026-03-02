import { getDatabase } from './database'

interface SettingRow {
  key: string
  value: string
}

export function getSetting(key: string): string | null {
  const db = getDatabase()
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as SettingRow | undefined
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  const db = getDatabase()
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
}

export function isSetupCompleted(): boolean {
  return getSetting('setup_completed') === 'true'
}

export function markSetupCompleted(): void {
  setSetting('setup_completed', 'true')
}

import type { Session } from './types/session'

export const IPC_CHANNELS = {
  PING: 'ping',
  SESSION_LIST: 'session:list',
  SESSION_CREATE: 'session:create',
  SESSION_DELETE: 'session:delete',
} as const

export type IpcChannels = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS]

export interface ElectronAPI {
  ping: () => Promise<string>
  listSessions: () => Promise<Session[]>
  createSession: (title: string) => Promise<Session>
  deleteSession: (id: string) => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

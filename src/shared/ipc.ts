import type { Session } from './types/session'
import type { Message } from './types/message'
import type { ChatStreamEvent } from './types/chat'

export const IPC_CHANNELS = {
  PING: 'ping',
  SESSION_LIST: 'session:list',
  SESSION_CREATE: 'session:create',
  SESSION_DELETE: 'session:delete',
  CHAT_SEND: 'chat:send',
  CHAT_STOP: 'chat:stop',
  CHAT_MESSAGES: 'chat:messages',
  CLAUDE_CHECK: 'claude:check',
  CLAUDE_INSTALL: 'claude:install',
  CHAT_STREAM: 'chat:stream',
  CLAUDE_VERSION: 'claude:version',
  MCP_CHECK: 'mcp:check',
  MCP_CONFIGURE: 'mcp:configure',
  SETUP_CHECK: 'setup:check',
  SETUP_COMPLETE: 'setup:complete',
} as const

export type IpcChannels = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS]

export interface ElectronAPI {
  ping: () => Promise<string>
  listSessions: () => Promise<Session[]>
  createSession: (title: string) => Promise<Session>
  deleteSession: (id: string) => Promise<void>
  chatSend: (sessionId: string, message: string) => Promise<void>
  chatStop: (sessionId: string) => Promise<void>
  chatMessages: (sessionId: string) => Promise<Message[]>
  claudeCheck: () => Promise<boolean>
  claudeInstall: () => Promise<void>
  onChatStream: (callback: (event: ChatStreamEvent) => void) => () => void
  claudeVersion: () => Promise<string | null>
  mcpCheck: () => Promise<{ figma: boolean }>
  mcpConfigure: (token: string) => Promise<void>
  setupCheck: () => Promise<boolean>
  setupComplete: () => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

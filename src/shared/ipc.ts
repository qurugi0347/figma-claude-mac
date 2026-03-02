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
  MCP_AUTH_CHECK: 'mcp:authCheck' as const,
  MCP_AUTHENTICATE: 'mcp:authenticate' as const,
  SETUP_CHECK: 'setup:check',
  SETUP_COMPLETE: 'setup:complete',
  FIGMA_FETCH_FILE_INFO: 'figma:fetchFileInfo',
  SKILLS_CHECK: 'skills:check',
  SKILLS_UPDATE: 'skills:update',
} as const

export type IpcChannels = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS]

export interface SkillsStatus {
  currentVersion: string | null
  latestVersion: string | null
  updateAvailable: boolean
}

export interface ElectronAPI {
  ping: () => Promise<string>
  listSessions: () => Promise<Session[]>
  createSession: (title: string, figmaFileKey?: string) => Promise<Session>
  deleteSession: (id: string) => Promise<void>
  chatSend: (sessionId: string, message: string) => Promise<void>
  chatStop: (sessionId: string) => Promise<void>
  chatMessages: (sessionId: string) => Promise<Message[]>
  claudeCheck: () => Promise<boolean>
  claudeInstall: () => Promise<void>
  onChatStream: (callback: (event: ChatStreamEvent) => void) => () => void
  claudeVersion: () => Promise<string | null>
  mcpCheck: () => Promise<{ figma: boolean }>
  mcpConfigure: () => Promise<void>
  mcpAuthCheck: () => Promise<{ authenticated: boolean }>
  mcpAuthenticate: () => Promise<void>
  setupCheck: () => Promise<boolean>
  setupComplete: () => Promise<void>
  figmaFetchFileInfo: (fileKey: string) => Promise<{ name: string; fileKey: string }>
  skillsCheck: () => Promise<SkillsStatus>
  skillsUpdate: () => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

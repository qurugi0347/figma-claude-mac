import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ElectronAPI } from '../shared/ipc'
import type { ChatStreamEvent } from '../shared/types/chat'

const electronAPI: ElectronAPI = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.PING),
  listSessions: () => ipcRenderer.invoke(IPC_CHANNELS.SESSION_LIST),
  createSession: (title: string, figmaFileKey?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SESSION_CREATE, title, figmaFileKey),
  deleteSession: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.SESSION_DELETE, id),
  chatSend: (sessionId: string, message: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEND, sessionId, message),
  chatStop: (sessionId: string) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_STOP, sessionId),
  chatMessages: (sessionId: string) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_MESSAGES, sessionId),
  claudeCheck: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_CHECK),
  claudeInstall: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_INSTALL),
  claudeVersion: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_VERSION),
  mcpCheck: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_CHECK),
  mcpConfigure: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_CONFIGURE),
  mcpAuthCheck: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_AUTH_CHECK),
  mcpAuthenticate: () => ipcRenderer.invoke(IPC_CHANNELS.MCP_AUTHENTICATE),
  setupCheck: () => ipcRenderer.invoke(IPC_CHANNELS.SETUP_CHECK),
  setupComplete: () => ipcRenderer.invoke(IPC_CHANNELS.SETUP_COMPLETE),
  figmaFetchFileInfo: (fileKey: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FIGMA_FETCH_FILE_INFO, fileKey),
  skillsCheck: () => ipcRenderer.invoke(IPC_CHANNELS.SKILLS_CHECK),
  skillsUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.SKILLS_UPDATE),
  onChatStream: (callback: (event: ChatStreamEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: ChatStreamEvent) => callback(data)
    ipcRenderer.on(IPC_CHANNELS.CHAT_STREAM, handler)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.CHAT_STREAM, handler)
    }
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

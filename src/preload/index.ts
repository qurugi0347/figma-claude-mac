import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ElectronAPI } from '../shared/ipc'
import type { ChatStreamEvent } from '../shared/types/chat'

const electronAPI: ElectronAPI = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.PING),
  listSessions: () => ipcRenderer.invoke(IPC_CHANNELS.SESSION_LIST),
  createSession: (title: string) => ipcRenderer.invoke(IPC_CHANNELS.SESSION_CREATE, title),
  deleteSession: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.SESSION_DELETE, id),
  chatSend: (sessionId: string, message: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_SEND, sessionId, message),
  chatStop: (sessionId: string) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_STOP, sessionId),
  chatMessages: (sessionId: string) => ipcRenderer.invoke(IPC_CHANNELS.CHAT_MESSAGES, sessionId),
  claudeCheck: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_CHECK),
  claudeInstall: () => ipcRenderer.invoke(IPC_CHANNELS.CLAUDE_INSTALL),
  onChatStream: (callback: (event: ChatStreamEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: ChatStreamEvent) => callback(data)
    ipcRenderer.on(IPC_CHANNELS.CHAT_STREAM, handler)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.CHAT_STREAM, handler)
    }
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ElectronAPI } from '../shared/ipc'

const electronAPI: ElectronAPI = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.PING),
  listSessions: () => ipcRenderer.invoke(IPC_CHANNELS.SESSION_LIST),
  createSession: (title: string) => ipcRenderer.invoke(IPC_CHANNELS.SESSION_CREATE, title),
  deleteSession: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.SESSION_DELETE, id),
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

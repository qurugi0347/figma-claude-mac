import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ElectronAPI } from '../shared/ipc'

const electronAPI: ElectronAPI = {
  ping: () => ipcRenderer.invoke(IPC_CHANNELS.PING),
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

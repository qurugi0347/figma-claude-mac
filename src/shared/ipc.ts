export const IPC_CHANNELS = {
  PING: 'ping',
} as const

export type IpcChannels = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS]

export interface ElectronAPI {
  ping: () => Promise<string>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

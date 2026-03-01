import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { IPC_CHANNELS } from '../shared/ipc'
import { initDatabase } from './db/database'
import { listSessions, createSession, deleteSession } from './db/sessionRepository'

if (require('electron-squirrel-startup')) app.quit()

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 480,
    minHeight: 400,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    vibrancy: 'sidebar',
    webPreferences: {
      preload: path.join(__dirname, `../preload/index.js`),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`)
    )
  }
}

app.on('ready', () => {
  initDatabase()
  createWindow()
})

app.on('window-all-closed', () => {
  app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

ipcMain.handle(IPC_CHANNELS.PING, () => 'pong')
ipcMain.handle(IPC_CHANNELS.SESSION_LIST, () => listSessions())
ipcMain.handle(IPC_CHANNELS.SESSION_CREATE, (_event, title: string) => createSession(title))
ipcMain.handle(IPC_CHANNELS.SESSION_DELETE, (_event, id: string) => deleteSession(id))

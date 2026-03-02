import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { IPC_CHANNELS } from '../shared/ipc'
import { initDatabase } from './db/database'
import { listSessions, createSession, deleteSession, getSession } from './db/sessionRepository'
import { listMessages } from './db/messageRepository'
import { insertMessage } from './db/messageRepository'
import { checkClaude, installClaude, claudeVersion, sendChat, stopChat, stopAll } from './claude/claudeService'
import { checkFigmaMcp, configureFigmaMcp } from './mcp/mcpService'
import { checkFigmaAuth, authenticateFigma } from './mcp/figmaAuthService'
import { isSetupCompleted, markSetupCompleted } from './db/settingsRepository'
import { fetchFigmaFileInfo } from './figma/figmaService'
import { ensureConfigDir } from './config/configService'
import { checkSkillsUpdate, downloadAndInstallSkills } from './skills/skillsService'

if (require('electron-squirrel-startup')) app.quit()

let mainWindow: BrowserWindow | null = null

const createWindow = (): void => {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 480,
    minHeight: 400,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    vibrancy: 'sidebar',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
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

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.on('ready', () => {
  initDatabase()
  ensureConfigDir()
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

app.on('before-quit', () => {
  stopAll()
})

// Session handlers
ipcMain.handle(IPC_CHANNELS.PING, () => 'pong')
ipcMain.handle(IPC_CHANNELS.SESSION_LIST, () => listSessions())
ipcMain.handle(IPC_CHANNELS.SESSION_CREATE, (_event, title: string, figmaFileKey?: string) => createSession(title, figmaFileKey))
ipcMain.handle(IPC_CHANNELS.SESSION_DELETE, (_event, id: string) => deleteSession(id))

// Chat handlers
ipcMain.handle(IPC_CHANNELS.CHAT_SEND, (_event, sessionId: string, message: string) => {
  if (!mainWindow) return

  // Save user message to DB
  insertMessage(sessionId, 'user', message)

  // Check if this is a resume (session has prior messages)
  const messages = listMessages(sessionId)
  const isResume = messages.length > 1 // > 1 because we just inserted the user message

  const session = getSession(sessionId)
  sendChat(sessionId, message, isResume, mainWindow.webContents, session?.figmaFileKey)
})

ipcMain.handle(IPC_CHANNELS.CHAT_STOP, (_event, sessionId: string) => {
  stopChat(sessionId)
})

ipcMain.handle(IPC_CHANNELS.CHAT_MESSAGES, (_event, sessionId: string) => {
  return listMessages(sessionId)
})

ipcMain.handle(IPC_CHANNELS.CLAUDE_CHECK, () => {
  return checkClaude()
})

ipcMain.handle(IPC_CHANNELS.CLAUDE_INSTALL, () => {
  return installClaude()
})

// Setup handlers
ipcMain.handle(IPC_CHANNELS.CLAUDE_VERSION, () => claudeVersion())
ipcMain.handle(IPC_CHANNELS.MCP_CHECK, () => checkFigmaMcp())
ipcMain.handle(IPC_CHANNELS.MCP_CONFIGURE, () => configureFigmaMcp())
ipcMain.handle(IPC_CHANNELS.MCP_AUTH_CHECK, () => checkFigmaAuth())
ipcMain.handle(IPC_CHANNELS.MCP_AUTHENTICATE, () => authenticateFigma())
ipcMain.handle(IPC_CHANNELS.SETUP_CHECK, () => isSetupCompleted())
ipcMain.handle(IPC_CHANNELS.SETUP_COMPLETE, () => { markSetupCompleted() })

// Figma handlers
ipcMain.handle(IPC_CHANNELS.FIGMA_FETCH_FILE_INFO, (_event, fileKey: string) => fetchFigmaFileInfo(fileKey))

// Skills handlers
ipcMain.handle(IPC_CHANNELS.SKILLS_CHECK, async () => {
  return await checkSkillsUpdate()
})

ipcMain.handle(IPC_CHANNELS.SKILLS_UPDATE, async () => {
  await downloadAndInstallSkills()
})

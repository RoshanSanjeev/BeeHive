import { app, BrowserWindow, ipcMain, dialog, shell, nativeImage } from 'electron'
import { randomUUID } from 'crypto'

// Suppress the native error dialog for uncaught exceptions — log to console instead
process.on('uncaughtException', (err) => {
  console.error('[BeeHive] uncaught:', err.message)
})
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import {
  createSession, writeSession, resizeSession, killSession, listSessions,
  killSessionsForWebContents, killAllSessions, startCounselAdvisors
} from './session-manager'

function createWindow(wid?: string) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    backgroundColor: '#F2EDE3',
    titleBarStyle: 'hiddenInset',
    vibrancy: undefined,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  const wcId = win.webContents.id
  win.on('ready-to-show', () => win.show())

  win.on('close', (e) => {
    e.preventDefault()
    dialog.showMessageBox(win, {
      type: 'warning',
      buttons: ['Close', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
      message: 'Close BeeHive?',
      detail: 'All running sessions will be stopped.'
    }).then(({ response }) => {
      if (response === 0) win.destroy()
    })
  })

  win.on('closed', () => killSessionsForWebContents(wcId))

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    const url = new URL(process.env['ELECTRON_RENDERER_URL'])
    if (wid) url.searchParams.set('wid', wid)
    win.loadURL(url.toString())
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), wid ? { query: { wid } } : {})
  }

  return win
}

app.whenReady().then(() => {
  // Set dock icon in dev mode (packaged builds use build/icon.icns automatically)
  if (app.dock) {
    const iconPath = join(__dirname, '../../build/icon_1024.png')
    try {
      app.dock.setIcon(nativeImage.createFromPath(iconPath))
    } catch { /* icon file missing — skip */ }
  }
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  killAllSessions()
  app.quit()   // quit on all platforms — closing the window also stops pnpm dev
})

app.on('before-quit', () => killAllSessions())

// ── IPC HANDLERS ──────────────────────────────────────────────────────────────

ipcMain.handle('session:create', async (event, opts) => {
  try {
    return createSession(opts, event.sender.id)
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : 'Failed to spawn session')
  }
})

ipcMain.handle('session:kill', async (_event, id: string) => {
  killSession(id)
})

ipcMain.handle('sessions:list', async (event) => {
  return listSessions(event.sender.id)
})

ipcMain.handle('window:new', async () => {
  createWindow(randomUUID().slice(0, 8))
})

ipcMain.handle('session:resize', async (_event, id: string, cols: number, rows: number) => {
  resizeSession(id, cols, rows)
})

ipcMain.on('session:write', (_event, id: string, data: string) => {
  writeSession(id, data)
})

ipcMain.handle('shell:openExternal', async (_event, url: string) => {
  await shell.openExternal(url)
})

ipcMain.handle('counsel:ask', async (event, parentId: string, question: string) => {
  startCounselAdvisors(parentId, question, event.sender.id)
})

ipcMain.handle('dialog:openDir', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
  return result.canceled ? null : result.filePaths[0]
})

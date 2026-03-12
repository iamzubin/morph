import { app, BrowserWindow, shell, session } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { initDatabase, closeDatabase } from './database/connection'

// Disable GPU hardware acceleration to avoid crashes in environments
// without a GPU (containers, SSH, some Linux setups).
app.disableHardwareAcceleration()

// Additional flags for running in container/VM environments
app.commandLine.appendSwitch('disable-gpu')
app.commandLine.appendSwitch('disable-software-rasterizer')
app.commandLine.appendSwitch('disable-gpu-sandbox')

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  console.log('[Main] Creating BrowserWindow...')
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 640,
    minHeight: 480,
    show: false,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  // Set up CSP to allow eval for custom components and connect for RSS/Weather
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; " +
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://cdn.jsdelivr.net; " +
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; " +
          "font-src 'self' https://fonts.gstatic.com; " +
          "img-src 'self' data: https:; " +
          "connect-src 'self' https://api.rss2json.com https://wttr.in https://*.theverge.com http://localhost:* ws://localhost:*; " +
          "frame-src 'self' https://www.youtube.com;"
        ]
      }
    })
  })

  console.log('[Main] BrowserWindow created, ID:', mainWindow.id)

  mainWindow.on('ready-to-show', () => {
    console.log('[Main] Window ready-to-show, showing now...')
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] Renderer finished loading')
  })

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error('[Main] Renderer failed to load:', errorCode, errorDescription)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  const loadUrl = is.dev && process.env['ELECTRON_RENDERER_URL'] 
    ? process.env['ELECTRON_RENDERER_URL']
    : join(__dirname, '../renderer/index.html')
  
  console.log('[Main] Loading URL:', loadUrl)
  
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Fallback: show window after 2 seconds even if ready-to-show doesn't fire
  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) {
      console.log('[Main] Fallback: forcing window show after timeout')
      mainWindow.show()
      mainWindow.focus()
    }
  }, 2000)

  // Open DevTools in development mode
  if (is.dev) {
    // mainWindow.webContents.openDevTools()
  }
}

app.whenReady().then(async () => {
  try {
    // Initialize database
    await initDatabase()
    console.log('[Main] Database initialized successfully')

    // Register IPC handlers
    const { registerDocumentHandlers } = await import('./ipc/documents')
    const { registerCommandHandlers } = await import('./ipc/commands')
    const { registerLLMHandlers } = await import('./ipc/llm')
    const { registerSystemHandlers } = await import('./ipc/system')
    const { registerSearchHandlers } = await import('./ipc/search')
    const { registerElementHandlers } = await import('./ipc/elements')
    const { registerVersionHandlers } = await import('./ipc/versions')
    const { registerGenerationHandlers } = await import('./ipc/generation')
    const { registerMCPhandlers } = await import('./ipc/mcp')

    registerDocumentHandlers()
    registerCommandHandlers()
    registerLLMHandlers()
    registerSystemHandlers()
    registerSearchHandlers()
    registerElementHandlers()
    registerVersionHandlers()
    registerGenerationHandlers()
    registerMCPhandlers()
    console.log('[Main] IPC handlers registered')

    createWindow()
    console.log('[Main] Window created')
  } catch (error) {
    console.error('[Main] Failed to initialize:', error)
    // Create window anyway so user can see error
    createWindow()
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  closeDatabase()
})

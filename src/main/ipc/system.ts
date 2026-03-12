import { ipcMain, app, shell } from 'electron'
import { getSetting, setSetting } from '../models/settings'

export function registerSystemHandlers(): void {
  ipcMain.handle('get-app-version', async () => {
    return app.getVersion()
  })

  ipcMain.handle('open-external', async (_event, url: string) => {
    await shell.openExternal(url)
  })

  ipcMain.handle('get-setting', async (_event, key: string) => {
    return getSetting(key)
  })

  ipcMain.handle('set-setting', async (_event, key: string, value: string) => {
    setSetting(key, value)
  })

  ipcMain.handle('proxy-fetch', async (_event, url: string, options?: any) => {
    try {
      const response = await fetch(url, options)
      const contentType = response.headers.get('content-type') || ''
      
      if (contentType.includes('application/json')) {
        const data = await response.json()
        return { success: true, data, contentType }
      } else {
        const text = await response.text()
        return { success: true, data: text, contentType }
      }
    } catch (error) {
      console.error('[Main] Proxy fetch failed:', error)
      return { success: false, error: String(error) }
    }
  })
}

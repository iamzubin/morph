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
}

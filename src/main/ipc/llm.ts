import { ipcMain } from 'electron'
import {
  getLLMConfig,
  setLLMConfig,
  testConnection
} from '../llm/client'
import type { LLMConfig } from '../../shared/types'

export function registerLLMHandlers(): void {
  ipcMain.handle('get-llm-config', async () => {
    return getLLMConfig()
  })

  ipcMain.handle('set-llm-config', async (_event, config: LLMConfig) => {
    setLLMConfig(config)
  })

  ipcMain.handle('test-llm-connection', async () => {
    return testConnection()
  })
}

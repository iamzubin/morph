import { ipcMain } from 'electron'
import { searchDocuments, SearchResult } from '../models/search'

export function registerSearchHandlers(): void {
  ipcMain.handle('search-documents', async (_event, query: string) => {
    return searchDocuments(query)
  })
}

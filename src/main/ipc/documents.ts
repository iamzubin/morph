import { ipcMain } from 'electron'
import { 
  getDocument, 
  getAllDocuments, 
  getDeletedDocuments,
  createDocument, 
  updateDocument, 
  softDeleteDocument,
  restoreDocument,
  permanentlyDeleteDocument,
  emptyTrash
} from '../models/document'
import { getBlocksByDocument, saveBlocks } from '../models/block'
import { getCustomElementsByDocument } from '../models/element-type'
import type { Block, Document } from '../../shared/types'

export function registerDocumentHandlers(): void {
  ipcMain.handle('get-document', async (_event, id: string) => {
    const doc = getDocument(id)
    if (!doc) throw new Error(`Document not found: ${id}`)
    const blocks = getBlocksByDocument(id)
    const elements = getCustomElementsByDocument(id)
    return { ...doc, blocks, elements }
  })

  ipcMain.handle('get-all-documents', async () => {
    return getAllDocuments()
  })

  ipcMain.handle('get-deleted-documents', async () => {
    return getDeletedDocuments()
  })

  ipcMain.handle('create-document', async (_event, title?: string) => {
    return createDocument(title)
  })

  ipcMain.handle('update-document', async (_event, id: string, updates: Partial<Document>) => {
    updateDocument(id, updates)
  })

  ipcMain.handle('delete-document', async (_event, id: string) => {
    softDeleteDocument(id)
  })

  ipcMain.handle('restore-document', async (_event, id: string) => {
    restoreDocument(id)
  })

  ipcMain.handle('permanently-delete-document', async (_event, id: string) => {
    permanentlyDeleteDocument(id)
  })

  ipcMain.handle('empty-trash', async () => {
    emptyTrash()
  })

  ipcMain.handle('save-blocks', async (_event, docId: string, blocks: Block[]) => {
    try {
      saveBlocks(docId, blocks)
      return { success: true }
    } catch (error) {
      console.error('[IPC] Failed to save blocks:', error)
      throw error
    }
  })
}

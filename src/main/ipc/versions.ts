import { ipcMain } from 'electron'
import {
  getVersionsByDocument,
  getVersion,
  createVersion,
  deleteVersion,
  pruneOldVersions
} from '../models/document-version'
import { updateDocument } from '../models/document'

export function registerVersionHandlers(): void {
  ipcMain.handle('get-document-versions', async (_event, documentId: string) => {
    return getVersionsByDocument(documentId)
  })

  ipcMain.handle('get-version', async (_event, id: string) => {
    const version = getVersion(id)
    if (!version) throw new Error(`Version not found: ${id}`)
    return version
  })

  ipcMain.handle('create-version', async (_event, documentId: string, title: string, content: string) => {
    const version = createVersion(documentId, title, content)
    pruneOldVersions(documentId, 20)
    return version
  })

  ipcMain.handle('restore-version', async (_event, versionId: string) => {
    const version = getVersion(versionId)
    if (!version) throw new Error(`Version not found: ${versionId}`)
    
    updateDocument(version.document_id, { title: version.title })
    return { success: true, content: version.content }
  })

  ipcMain.handle('delete-version', async (_event, id: string) => {
    deleteVersion(id)
  })
}

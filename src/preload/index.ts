import { contextBridge, ipcRenderer } from 'electron'
import type { MorphAPI } from '../shared/types'

const api: MorphAPI = {
  // Document Management
  getDocument: (id) => ipcRenderer.invoke('get-document', id),
  getAllDocuments: () => ipcRenderer.invoke('get-all-documents'),
  getDeletedDocuments: () => ipcRenderer.invoke('get-deleted-documents'),
  createDocument: (title?) => ipcRenderer.invoke('create-document', title),
  updateDocument: (id, updates) => ipcRenderer.invoke('update-document', id, updates),
  deleteDocument: (id) => ipcRenderer.invoke('delete-document', id),
  restoreDocument: (id) => ipcRenderer.invoke('restore-document', id),
  permanentlyDeleteDocument: (id) => ipcRenderer.invoke('permanently-delete-document', id),
  emptyTrash: () => ipcRenderer.invoke('empty-trash'),
  saveBlocks: (docId, blocks) => ipcRenderer.invoke('save-blocks', docId, blocks),

  // Command Engine
  getSlashCommands: (query) => ipcRenderer.invoke('get-slash-commands', query),
  registerCustomCommand: (command) => ipcRenderer.invoke('register-custom-command', command),
  updateCustomCommand: (id, updates) => ipcRenderer.invoke('update-custom-command', id, updates),
  deleteCustomCommand: (id) => ipcRenderer.invoke('delete-custom-command', id),
  runCustomCommand: (trigger, context) => ipcRenderer.invoke('run-custom-command', trigger, context),

  // LLM
  getLLMConfig: () => ipcRenderer.invoke('get-llm-config'),
  setLLMConfig: (config) => ipcRenderer.invoke('set-llm-config', config),
  testLLMConnection: () => ipcRenderer.invoke('test-llm-connection'),

  // System
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  getSetting: (key) => ipcRenderer.invoke('get-setting', key),
  setSetting: (key, value) => ipcRenderer.invoke('set-setting', key, value),

  // Search
  searchDocuments: (query: string) => ipcRenderer.invoke('search-documents', query)
}

contextBridge.exposeInMainWorld('api', api)

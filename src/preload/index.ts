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
  searchDocuments: (query: string) => ipcRenderer.invoke('search-documents', query),

  // Element System
  getElementTypes: () => ipcRenderer.invoke('get-element-types'),
  getCustomElements: (documentId: string) => ipcRenderer.invoke('get-custom-elements', documentId),
  createCustomElement: (element) => ipcRenderer.invoke('create-custom-element', element),
  updateCustomElement: (id: string, updates) => ipcRenderer.invoke('update-custom-element', id, updates),
  deleteCustomElement: (id: string) => ipcRenderer.invoke('delete-custom-element', id),
  getElementVariations: (elementId: string) => ipcRenderer.invoke('get-element-variations', elementId),
  selectElementVariation: (elementId: string, variationId: string) => ipcRenderer.invoke('select-element-variation', elementId, variationId),
  getDesignSystems: () => ipcRenderer.invoke('get-design-systems'),
  setActiveDesignSystem: (id: string) => ipcRenderer.invoke('set-active-design-system', id),
  createDesignSystem: (system) => ipcRenderer.invoke('create-design-system', system),

  // Version Control
  getDocumentVersions: (documentId: string) => ipcRenderer.invoke('get-document-versions', documentId),
  createVersion: (documentId: string, title: string, content: string) => ipcRenderer.invoke('create-version', documentId, title, content),
  restoreVersion: (versionId: string) => ipcRenderer.invoke('restore-version', versionId),
  deleteVersion: (versionId: string) => ipcRenderer.invoke('delete-version', versionId),

  // Generation
  generateElement: (prompt: string, elementType: string) => ipcRenderer.invoke('generate-element', { prompt, elementType }),
  getUserPrompt: () => ipcRenderer.invoke('get-user-prompt'),
  setUserPrompt: (prompt: string) => ipcRenderer.invoke('set-user-prompt', prompt),

  // System (continued)
  proxyFetch: (url, options) => ipcRenderer.invoke('proxy-fetch', url, options),

  // MCP
  getMCPServers: () => ipcRenderer.invoke('get-mcp-servers'),
  setMCPServers: (servers: { id: string; name: string; command: string; args: string[]; env?: Record<string, string> }[]) => ipcRenderer.invoke('set-mcp-servers', servers),
  getMCPTools: () => ipcRenderer.invoke('get-mcp-tools'),
  executeMCPTool: (toolName: string, args: Record<string, unknown>) => ipcRenderer.invoke('execute-mcp-tool', toolName, args)
}

contextBridge.exposeInMainWorld('api', api)

// Shared types used by both main and renderer processes

// --- Documents ---

export interface Document {
  id: string
  title: string
  created_at: number
  updated_at: number
  blocks?: Block[]
  elements?: CustomElement[]
}

export interface DocumentVersion {
  id: string
  document_id: string
  title: string
  content: string
  created_at: number
}

export interface DocumentSummary {
  id: string
  title: string
  updated_at: number
  block_count: number
}

// --- Blocks ---

export interface Block {
  id: string
  document_id: string
  type: BlockType
  content: BlockContent
  order_index: number
  x?: number
  y?: number
  w?: number
  h?: number
  created_at: number
  updated_at: number
}

export type BlockType = 
  | 'paragraph'
  | 'heading'
  | 'code'
  | 'quote'
  | 'list_item'
  | 'builder'
  | 'custom_ui_node'
  | string

export interface BlockContent {
  text?: string
  language?: string
  level?: number
  props?: Record<string, unknown>
  data?: unknown
  content?: unknown
  children?: unknown
}

// --- Elements (AI-Generated) ---

export type ElementCategory = 'text' | 'media' | 'embed' | 'custom'
export type SandboxMode = 'none' | 'iframe' | 'vm'

export interface ElementType {
  id: string
  name: string
  category: ElementCategory
  schema: Record<string, unknown>
  renderer_code: string
  sandbox_mode: SandboxMode
  fetch_enabled: boolean
  created_at: number
  updated_at: number
}

export interface CustomElement {
  id: string
  element_type_id: string
  document_id: string
  properties: Record<string, unknown>
  position_x?: number
  position_y?: number
  width?: number
  height?: number
  created_at: number
  updated_at: number
}

export interface ElementVariation {
  id: string
  element_id: string
  code: string
  prompt: string
  properties: Record<string, unknown>
  is_selected: boolean
  created_at: number
}

export interface DesignSystem {
  id: string
  name: string
  prompt: string
  is_active: boolean
  created_at: number
  updated_at: number
}

// --- Commands ---

export interface UserCommand {
  id: string
  trigger: string
  name: string
  description?: string
  script_payload: string
  returns_ui: boolean
  created_at: number
  updated_at: number
}

export interface Command {
  trigger: string
  name: string
  description?: string
  builtin?: boolean
}

export interface CommandContext {
  text: string
  documentId: string
  blockId: string
}

export type CommandResult =
  | { type: 'text'; content: string }
  | { type: 'ui'; component: string; props: Record<string, unknown> }
  | { type: 'error'; message: string }

// --- LLM ---

export interface LLMConfig {
  provider: 'ollama' | 'kimi' | 'openai' | 'google' | 'aistudio' | 'custom'
  apiKey?: string
  baseUrl: string
  model: string
}

export interface LLMOptions {
  model?: string
  temperature?: number
  maxTokens?: number
  systemPrompt?: string
}

// --- IPC API ---

export interface MorphAPI {
  // Document Management
  getDocument: (id: string) => Promise<Document>
  getAllDocuments: () => Promise<DocumentSummary[]>
  getDeletedDocuments: () => Promise<DocumentSummary[]>
  createDocument: (title?: string) => Promise<Document>
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>
  deleteDocument: (id: string) => Promise<void>
  restoreDocument: (id: string) => Promise<void>
  permanentlyDeleteDocument: (id: string) => Promise<void>
  emptyTrash: () => Promise<void>
  saveBlocks: (docId: string, blocks: Block[]) => Promise<void>

  // Command Engine
  getSlashCommands: (query: string) => Promise<Command[]>
  registerCustomCommand: (
    command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
  ) => Promise<UserCommand>
  updateCustomCommand: (id: string, updates: Partial<UserCommand>) => Promise<void>
  deleteCustomCommand: (id: string) => Promise<void>
  runCustomCommand: (trigger: string, context: CommandContext) => Promise<CommandResult>

  // LLM
  getLLMConfig: () => Promise<LLMConfig>
  setLLMConfig: (config: LLMConfig) => Promise<void>
  testLLMConnection: () => Promise<{ ok: boolean; error?: string }>

  // System
  getAppVersion: () => Promise<string>
  openExternal: (url: string) => Promise<void>
  getSetting: (key: string) => Promise<string | null>
  setSetting: (key: string, value: string) => Promise<void>

  // Search
  searchDocuments: (query: string) => Promise<DocumentSummary[]>

  // Element System
  getElementTypes: () => Promise<ElementType[]>
  getCustomElements: (documentId: string) => Promise<CustomElement[]>
  createCustomElement: (element: Omit<CustomElement, 'id' | 'created_at' | 'updated_at'>) => Promise<CustomElement>
  updateCustomElement: (id: string, updates: Partial<CustomElement>) => Promise<void>
  deleteCustomElement: (id: string) => Promise<void>
  getElementVariations: (elementId: string) => Promise<ElementVariation[]>
  selectElementVariation: (elementId: string, variationId: string) => Promise<void>
  getDesignSystems: () => Promise<DesignSystem[]>
  setActiveDesignSystem: (id: string) => Promise<void>
  createDesignSystem: (system: Omit<DesignSystem, 'id' | 'created_at' | 'updated_at'>) => Promise<DesignSystem>

  // Version Control
  getDocumentVersions: (documentId: string) => Promise<DocumentVersion[]>
  createVersion: (documentId: string, title: string, content: string) => Promise<DocumentVersion>
  restoreVersion: (versionId: string) => Promise<{ success: boolean; content: string }>
  deleteVersion: (versionId: string) => Promise<void>

  // Generation
  generateElement: (prompt: string, elementType: string) => Promise<{ success: boolean; result?: Record<string, unknown>; error?: string }>
  getUserPrompt: () => Promise<string>
  setUserPrompt: (prompt: string) => Promise<void>

  proxyFetch: (url: string, options?: any) => Promise<{ success: boolean; data?: any; error?: string }>
  
  // MCP
  getMCPServers: () => Promise<{ id: string; name: string; command: string; args: string[]; env?: Record<string, string> }[]>
  setMCPServers: (servers: { id: string; name: string; command: string; args: string[]; env?: Record<string, string> }[]) => Promise<void>
  getMCPTools: () => Promise<{ name: string; description: string; inputSchema: Record<string, unknown> }[]>
  executeMCPTool: (toolName: string, args: Record<string, unknown>) => Promise<{ success: boolean; result?: unknown; error?: string }>
}

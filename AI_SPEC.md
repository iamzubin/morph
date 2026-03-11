# Morph AI Specification

> **⚠️ FOR AI AGENTS ONLY**  
> This document contains detailed technical specifications for AI implementation.  
> **Human-readable overview**: See [SPECIFICATION.md](./SPECIFICATION.md) for the product overview.  
> **Implementation tasks**: See [TASKS.md](./TASKS.md) for the complete task breakdown.

---

## Quick Start for AI Agents

**You MUST read this file before implementing any features.** This spec contains:
- Exact type definitions
- Required function signatures
- IPC channel specifications
- Database schema details
- Security constraints
- Performance requirements

### Prerequisites
- Node.js `vm` module for sandboxing (NOT `isolated-vm`)
- `sql.js` for SQLite (NOT `better-sqlite3`)
- OpenAI-compatible SDK for LLM
- React 19 + TipTap + Zustand + Tailwind

---

## 1. Type Definitions (src/shared/types.ts)

These types MUST be used exactly as specified:

```typescript
// Document Types
export interface Document {
  id: string;                    // UUID v4
  title: string;
  created_at: number;            // Unix timestamp (seconds)
  updated_at: number;            // Unix timestamp (seconds)
  blocks?: Block[];
}

export interface DocumentSummary {
  id: string;
  title: string;
  updated_at: number;
  block_count: number;
}

// Block Types
export interface Block {
  id: string;                    // UUID v4
  document_id: string;
  type: BlockType;
  content: BlockContent;
  order_index: number;
  created_at: number;
  updated_at: number;
}

export type BlockType =
  | 'paragraph'
  | 'heading'
  | 'code'
  | 'quote'
  | 'list_item'
  | 'builder'
  | 'custom_ui_node';

export interface BlockContent {
  text?: string;
  language?: string;
  level?: number;                // For headings (1-6)
  props?: Record<string, unknown>;
  data?: unknown;
}

// Command Types
export interface UserCommand {
  id: string;
  trigger: string;               // e.g., 'summarize'
  name: string;
  description?: string;
  script_payload: string;        // JavaScript code
  returns_ui: boolean;
  created_at: number;
  updated_at: number;
}

export interface Command {
  trigger: string;
  name: string;
  description?: string;
}

export interface CommandContext {
  text: string;
  documentId: string;
  blockId: string;
}

export type CommandResult =
  | { type: 'text'; content: string }
  | { type: 'ui'; component: string; props: Record<string, unknown> }
  | { type: 'error'; message: string };

// LLM Types
export interface LLMConfig {
  provider: 'ollama' | 'kimi' | 'openai' | 'google' | 'custom';
  apiKey?: string;
  baseUrl: string;
  model: string;
}

export interface LLMOptions {
  model?: string;
  temperature?: number;          // 0-2, default 0.7
  maxTokens?: number;
  systemPrompt?: string;
}

// IPC API Interface
export interface MorphAPI {
  // Document Management
  getDocument: (id: string) => Promise<Document>;
  getAllDocuments: () => Promise<DocumentSummary[]>;
  getDeletedDocuments: () => Promise<DocumentSummary[]>;
  createDocument: (title?: string) => Promise<Document>;
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  restoreDocument: (id: string) => Promise<void>;
  permanentlyDeleteDocument: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  saveBlocks: (docId: string, blocks: Block[]) => Promise<void>;

  // Command Engine
  getSlashCommands: (query: string) => Promise<Command[]>;
  registerCustomCommand: (
    command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
  ) => Promise<UserCommand>;
  updateCustomCommand: (id: string, updates: Partial<UserCommand>) => Promise<void>;
  deleteCustomCommand: (id: string) => Promise<void>;
  runCustomCommand: (
    trigger: string,
    context: CommandContext
  ) => Promise<CommandResult>;

  // LLM
  getLLMConfig: () => Promise<LLMConfig>;
  setLLMConfig: (config: LLMConfig) => Promise<void>;
  testLLMConnection: () => Promise<{ ok: boolean; error?: string }>;

  // System
  getAppVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  getSetting: (key: string) => Promise<string | null>;
  setSetting: (key: string, value: string) => Promise<void>;

  // Search
  searchDocuments: (query: string) => Promise<DocumentSummary[]>;
}
```

---

## 2. Database Schema (SQLite via sql.js)

### 2.1 Documents Table
```sql
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER              -- Soft delete (null = active)
);

CREATE INDEX idx_documents_updated ON documents(updated_at DESC);
```

### 2.2 Blocks Table
```sql
CREATE TABLE blocks (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  type TEXT NOT NULL,
  content TEXT NOT NULL,          -- JSON string
  order_index INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE INDEX idx_blocks_document ON blocks(document_id, order_index);
CREATE INDEX idx_blocks_type ON blocks(type);
```

### 2.3 User Commands Table
```sql
CREATE TABLE user_commands (
  id TEXT PRIMARY KEY,
  trigger TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  script_payload TEXT NOT NULL,
  returns_ui INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_commands_trigger ON user_commands(trigger);
```

### 2.4 Settings Table
```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

**Storage Notes**:
- Timestamps are Unix timestamps in seconds (NOT milliseconds)
- JSON content stored as TEXT (parse/stringify in model layer)
- Soft delete via `deleted_at` field (NULL = active, number = deleted)

---

## 3. IPC Channel Specifications

### 3.1 Document Channels

| Channel | Payload | Returns | Handler Location |
|---------|---------|---------|------------------|
| `get-document` | `id: string` | `Document & { blocks: Block[] }` | `src/main/ipc/documents.ts` |
| `get-all-documents` | - | `DocumentSummary[]` | `src/main/ipc/documents.ts` |
| `get-deleted-documents` | - | `DocumentSummary[]` | `src/main/ipc/documents.ts` |
| `create-document` | `title?: string` | `Document` | `src/main/ipc/documents.ts` |
| `update-document` | `id: string, updates: Partial<Document>` | `void` | `src/main/ipc/documents.ts` |
| `delete-document` | `id: string` | `void` (soft delete) | `src/main/ipc/documents.ts` |
| `restore-document` | `id: string` | `void` | `src/main/ipc/documents.ts` |
| `permanently-delete-document` | `id: string` | `void` | `src/main/ipc/documents.ts` |
| `empty-trash` | - | `void` | `src/main/ipc/documents.ts` |
| `save-blocks` | `docId: string, blocks: Block[]` | `void` | `src/main/ipc/documents.ts` |

### 3.2 Command Channels

| Channel | Payload | Returns | Handler Location |
|---------|---------|---------|------------------|
| `get-slash-commands` | `query: string` | `Command[]` | `src/main/ipc/commands.ts` |
| `register-custom-command` | `command: Omit<UserCommand, ...>` | `UserCommand` | `src/main/ipc/commands.ts` |
| `update-custom-command` | `id: string, updates: Partial<UserCommand>` | `void` | `src/main/ipc/commands.ts` |
| `delete-custom-command` | `id: string` | `void` | `src/main/ipc/commands.ts` |
| `run-custom-command` | `trigger: string, context: CommandContext` | `CommandResult` | `src/main/ipc/commands.ts` |

### 3.3 LLM Channels

| Channel | Payload | Returns | Handler Location |
|---------|---------|---------|------------------|
| `get-llm-config` | - | `LLMConfig` | `src/main/ipc/llm.ts` |
| `set-llm-config` | `config: LLMConfig` | `void` | `src/main/ipc/llm.ts` |
| `test-llm-connection` | - | `{ ok: boolean; error?: string }` | `src/main/ipc/llm.ts` |

### 3.4 System Channels

| Channel | Payload | Returns | Handler Location |
|---------|---------|---------|------------------|
| `get-app-version` | - | `string` | `src/main/ipc/system.ts` |
| `open-external` | `url: string` | `void` | `src/main/ipc/system.ts` |
| `get-setting` | `key: string` | `string \| null` | `src/main/ipc/system.ts` |
| `set-setting` | `key: string, value: string` | `void` | `src/main/ipc/system.ts` |
| `search-documents` | `query: string` | `DocumentSummary[]` | `src/main/ipc/search.ts` |

### 3.5 Element System Channels

| Channel | Payload | Returns | Handler Location |
|---------|---------|---------|------------------|
| `get-element-types` | - | `ElementType[]` | `src/main/ipc/elements.ts` |
| `get-custom-elements` | `documentId: string` | `CustomElement[]` | `src/main/ipc/elements.ts` |
| `create-custom-element` | `element: CustomElement` | `CustomElement` | `src/main/ipc/elements.ts` |
| `update-custom-element` | `id: string, updates` | `void` | `src/main/ipc/elements.ts` |
| `delete-custom-element` | `id: string` | `void` | `src/main/ipc/elements.ts` |
| `get-element-variations` | `elementId: string` | `ElementVariation[]` | `src/main/ipc/elements.ts` |
| `select-element-variation` | `elementId: string, variationId: string` | `void` | `src/main/ipc/elements.ts` |
| `get-design-systems` | - | `DesignSystem[]` | `src/main/ipc/elements.ts` |
| `set-active-design-system` | `id: string` | `void` | `src/main/ipc/elements.ts` |
| `create-design-system` | `system: DesignSystem` | `DesignSystem` | `src/main/ipc/elements.ts` |

---

## 4. Element System Types (src/shared/types.ts)

### 4.1 Element Types

```typescript
// Element type definitions (stored in database)
export interface ElementType {
  id: string;
  name: string;                    // e.g., "paragraph", "table", "chart"
  category: 'text' | 'media' | 'embed' | 'custom';
  schema: Record<string, unknown>; // JSON schema for element properties
  renderer_code: string;           // React code or iframe URL
  sandbox_mode: 'none' | 'iframe' | 'vm';
  fetch_enabled: boolean;
  created_at: number;
  updated_at: number;
}

// User-created element instances in documents
export interface CustomElement {
  id: string;
  element_type_id: string;
  document_id: string;
  properties: Record<string, unknown>;
  position_x?: number;
  position_y?: number;
  width?: number;
  height?: number;
  created_at: number;
  updated_at: number;
}

// AI-generated variations
export interface ElementVariation {
  id: string;
  element_id: string;
  code: string;                   // Generated React/HTML code
  prompt: string;                  // What was used to generate
  properties: Record<string, unknown>;
  is_selected: boolean;
  created_at: number;
}

// Design system prompts for AI generation
export interface DesignSystem {
  id: string;
  name: string;
  prompt: string;                  // System prompt for AI
  is_active: boolean;
  created_at: number;
  updated_at: number;
}
```

### 4.2 Element Context API (for custom elements in iframes)

```typescript
// Available to custom elements running in iframes
export interface ElementContext {
  document: {
    id: string;
    title: string;
    properties: Record<string, unknown>;
    elements: CustomElement[];
  };
  
  element: {
    id: string;
    properties: Record<string, unknown>;
    setProperty(key: string, value: unknown): void;
  };
  
  // AI for self-improvement
  improve(prompt: string): Promise<string>;
  
  // Network (if enabled)
  fetch(url: string, options?: RequestInit): Promise<FetchResponse>;
  
  // Storage (element-specific)
  storage: {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<void>;
  };
}

export interface FetchResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}
```

---

## 5. Script Sandbox Specifications

### 5.1 Sandbox Context

```typescript
interface SandboxContext {
  text: string;                    // Current block text
  documentId: string;              // Current document ID
  blockId: string;                 // Current block ID
  llm: (prompt: string, options?: LLMOptions) => Promise<string>;
  fetch: (url: string, options?: RequestInit) => Promise<FetchResponse>;
}

interface FetchResponse {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
  json: () => Promise<unknown>;
}
```

### 5.2 Sandbox Configuration

```typescript
import vm from 'node:vm';

const SCRIPT_TIMEOUT = 10000;  // 10 seconds

const sandbox = {
  // Context (frozen)
  context: Object.freeze({
    text: context.text,
    documentId: context.documentId,
    blockId: context.blockId,
    llm: llmProxyFunction,
    fetch: safeFetchProxy,
  }),
  
  // Safe globals
  console: {
    log: (...args: unknown[]) => console.log('[UserScript]', ...args),
    warn: (...args: unknown[]) => console.warn('[UserScript]', ...args),
    error: (...args: unknown[]) => console.error('[UserScript]', ...args),
  },
  JSON,
  Math,
  Date,
  
  // Blocked globals (set to undefined)
  require: undefined,
  process: undefined,
  __dirname: undefined,
  __filename: undefined,
  module: undefined,
  exports: undefined,
};

const script = new vm.Script(
  `(async () => { ${userCode} })()`,
  { timeout: SCRIPT_TIMEOUT }
);

const vmContext = vm.createContext(sandbox);
const result = await script.runInContext(vmContext, { timeout: SCRIPT_TIMEOUT });
```

### 5.3 Safe Fetch Proxy

```typescript
async function safeFetch(
  url: string,
  options?: { method?: string; body?: string; headers?: Record<string, string> }
): Promise<FetchResponse> {
  // URL validation
  const parsedUrl = new URL(url);
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error(`Protocol not allowed: ${parsedUrl.protocol}`);
  }
  
  // Method restriction
  const method = options?.method?.toUpperCase() || 'GET';
  if (method !== 'GET' && method !== 'POST') {
    throw new Error(`Method not allowed: ${method}`);
  }
  
  // 10-second timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  
  const response = await fetch(url, {
    method,
    headers: options?.headers,
    body: options?.body,
    signal: controller.signal,
  });
  
  clearTimeout(timeoutId);
  
  return {
    ok: response.ok,
    status: response.status,
    text: () => response.text(),
    json: () => response.json(),
  };
}
```

---

## 5. LLM Provider Presets

```typescript
const PROVIDER_PRESETS: Record<string, Omit<LLMConfig, 'apiKey'>> = {
  ollama: {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3',
  },
  kimi: {
    provider: 'kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    model: 'kimi-k2-0520',
  },
  openai: {
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  google: {
    provider: 'google',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash',
  },
};
```

---

## 6. Performance Requirements

| Metric | Target | Implementation Notes |
|--------|--------|---------------------|
| App launch | < 2s | Lazy load non-critical modules |
| Document load | < 100ms | Virtual scrolling for 1000+ blocks |
| Slash query | < 10ms | Indexed search, debounced input |
| Script exec | < 100ms | 10s timeout, vm context reuse |
| Block save | < 50ms | Debounced (500ms), batch writes |
| Memory base | < 200MB | No memory leaks in stores |

---

## 7. Security Requirements

### 7.1 Context Isolation
- Preload script MUST use `contextBridge`
- Renderer MUST NOT have direct Node.js access
- All IPC MUST go through `window.api`

### 7.2 Script Sandboxing
- Use Node.js `vm` module (NOT `isolated-vm`)
- 10-second execution timeout
- No access to `require`, `process`, `fs`
- Frozen context (`Object.freeze`)
- Proxy fetch with URL validation

### 7.3 Database Security
- Parameterized queries only
- No SQL string concatenation
- Persist via `db.export()` + `fs.writeFileSync()`

### 7.4 CSP Headers
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self' 'unsafe-inline';
               style-src 'self' 'unsafe-inline';
               connect-src 'self';
               img-src 'self' data:;">
```

---

## 8. Keyboard Shortcuts

All shortcuts support both Ctrl (Linux/Windows) and Cmd (Mac):

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + S` | Save document |
| `Ctrl/Cmd + N` | New document |
| `Ctrl/Cmd + K` | Open command palette |
| `Ctrl/Cmd + W` | Delete current document (move to trash) |

---

## 9. Critical Implementation Notes

### 9.1 sql.js Specifics
- Use `db.run()` for writes
- Use `db.exec()` for reads (returns array of results)
- Use `db.prepare()` for parameterized queries
- Persist: `const data = db.export(); fs.writeFileSync(path, Buffer.from(data))`
- Timestamps: Use `Math.floor(Date.now() / 1000)` for seconds

### 9.2 Electron Preload
- MUST use `contextBridge.exposeInMainWorld('api', api)`
- MUST NOT expose `ipcRenderer` directly
- All methods MUST be async (return Promises)

### 9.3 Zustand Stores
- Use Zustand for all state management
- Store files in `src/renderer/stores/`
- Name pattern: `[feature]Store.ts`
- Enable devtools in development

### 9.4 TipTap Editor
- Use `@tiptap/react` Editor component
- Extensions in `src/renderer/features/editor/extensions/`
- Custom nodes in `src/renderer/features/editor/nodes/`
- Slash command: Triggered by `/` character

### 9.5 Tailwind CSS
- Use `prose` classes for editor content
- Dark mode: `prose-invert`
- Custom colors: Use Tailwind's neutral palette

---

## 10. Common Pitfalls

### ❌ DON'T
- Use `better-sqlite3` (requires native compilation)
- Use `isolated-vm` (requires native compilation)
- Use `navigator.platform` (deprecated)
- Concatenate SQL strings (SQL injection risk)
- Expose Node.js APIs to renderer
- Use `any` types in TypeScript

### ✅ DO
- Use `sql.js` (pure WASM)
- Use Node.js `vm` module (built-in)
- Use `event.ctrlKey || event.metaKey` for shortcuts
- Use parameterized queries
- Use `contextBridge` for IPC
- Use strict TypeScript types

---

## 11. Testing Checklist

Before submitting any implementation, verify:

- [ ] TypeScript compiles without errors (`npm run typecheck`)
- [ ] No `any` types used
- [ ] All IPC handlers registered in main process
- [ ] All IPC methods exposed in preload
- [ ] Database queries use parameters
- [ ] User scripts timeout after 10 seconds
- [ ] Keyboard shortcuts work (Ctrl and Cmd)
- [ ] Build succeeds (`npm run build`)

---

*For task breakdown and implementation order, see [TASKS.md](./TASKS.md)*  
*For product overview and architecture, see [SPECIFICATION.md](./SPECIFICATION.md)*

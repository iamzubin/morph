# Morph Technical Specification

> A local-first, block-based notes application with real-time extensibility through programmable `/` commands.

## Table of Contents
1. [Product Overview](#1-product-overview)
2. [System Architecture & Stack](#2-system-architecture--stack)
3. [Data Model (SQLite Schema)](#3-data-model-sqlite-schema)
4. [Core User Flows](#4-core-user-flows)
5. [IPC API Boundaries](#5-ipc-api-boundaries)
6. [Project Structure](#6-project-structure)
7. [Security Model](#7-security-model)
8. [LLM Integration](#8-llm-integration)

---

## 1. Product Overview

Morph is a local-first, block-based notes application with a frictionless, minimalist interface. Its defining feature is a real-time extensibility engine: the `/` command menu is fully programmable from within the editor itself. Users can build bespoke "tools for thought" using inline JavaScript, and the app instantly bends to their workflow.

Morph also integrates with external LLM providers (via OpenAI-compatible APIs) to power AI-driven commands — summarization, rewriting, code generation, and any custom AI tool the user can imagine.

### Key Principles
- **Local-first**: All data stored locally in SQLite, no cloud required
- **Real-time extensibility**: Custom tools execute instantly after creation
- **Minimalist interface**: Frictionless block-based editing
- **Sandboxed security**: User scripts run in Node.js `vm` contexts
- **AI-augmented**: LLM integration available to user scripts via context API

---

## 2. System Architecture & Stack

### Application Framework: Electron
**Why**: Provides a native Node.js backend (Main Process) to natively parse and execute user-defined JavaScript tools, alongside a Chromium frontend (Renderer Process) for the rich-text editor.

### Backend (Electron Main Process): Node.js

| Component | Technology | Purpose |
|-----------|------------|---------|
| Database | `sql.js` (SQLite compiled to WASM) | Pure JavaScript SQLite — no native compilation, works on any Node.js version |
| Extensibility Runtime | Node.js `vm` module | Script sandboxing with timeout and context isolation |
| LLM Client | `openai` SDK (OpenAI-compatible) | Connects to any OpenAI-compatible API (Kimi K2.5, Ollama, etc.) |

### Frontend (Electron Renderer Process): React + TypeScript + Tailwind CSS

| Component | Technology | Purpose |
|-----------|------------|---------|
| Editor Engine | TipTap | Headless ProseMirror wrapper for rich-text editing |
| State Management | Zustand | Fast, non-blocking UI state outside the React tree |

### Technology Rationale

#### Why Electron?
- Native Node.js backend for script execution
- Chromium frontend for rich text editing
- Cross-platform desktop distribution
- Direct file system access for local-first approach

#### Why sql.js?
- Pure WASM — zero native dependencies, no `node-gyp` or Python required
- Works on any Node.js version without recompilation
- Full SQLite feature set (WAL mode, FTS, JSON functions)
- Battle-tested (used by TypeORM, Obsidian, etc.)

#### Why Node.js `vm` module (not `isolated-vm`)?
- Built into Node.js — no native compilation needed
- Sufficient for user script sandboxing with proper precautions
- Supports timeout enforcement via `vm.runInNewContext(code, sandbox, { timeout })`
- Can upgrade to `isolated-vm` later for stricter memory isolation if needed

#### Why TipTap?
- Headless wrapper around ProseMirror (robust, extensible)
- Block-based document model aligns with product vision
- Excellent TypeScript support
- Built-in extension system for custom nodes

#### Why Zustand?
- Minimal boilerplate compared to Redux
- No Context Provider wrapper needed
- Excellent performance characteristics
- DevTools support for debugging

---

## 3. Data Model (SQLite Schema)

The database maps the relational structure of documents, blocks, the user-generated tools, and LLM configuration.

### 3.1 Table: `documents`

```sql
CREATE TABLE documents (
  id TEXT PRIMARY KEY,           -- UUID v4
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,   -- Unix timestamp (seconds)
  updated_at INTEGER NOT NULL    -- Unix timestamp (seconds)
);

CREATE INDEX idx_documents_updated ON documents(updated_at DESC);
```

**Notes**:
- `title` defaults to "Untitled Document" if empty
- Timestamps stored as integers for efficient sorting and range queries

### 3.2 Table: `blocks`

```sql
CREATE TABLE blocks (
  id TEXT PRIMARY KEY,           -- UUID v4
  document_id TEXT NOT NULL,
  type TEXT NOT NULL,            -- e.g., 'paragraph', 'heading', 'code', 'custom_ui_node'
  content JSON NOT NULL,         -- Holds text payload or custom block state
  order_index INTEGER NOT NULL,  -- Determines block sequence within document
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,

  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE INDEX idx_blocks_document ON blocks(document_id, order_index);
CREATE INDEX idx_blocks_type ON blocks(type);
```

**Block Types**:
- `paragraph`: Standard text block
- `heading`: H1-H6 headings
- `code`: Code blocks with language support
- `quote`: Blockquote elements
- `list_item`: Bullet and numbered list items
- `builder`: Special block for creating custom tools
- `custom_ui_node`: User-defined UI components

**Content JSON Schema**:
```typescript
interface BlockContent {
  text?: string;                 // For text-based blocks
  language?: string;             // For code blocks
  level?: number;                // For headings (1-6)
  props?: Record<string, any>;   // Custom properties for UI nodes
  data?: any;                    // Output from custom commands
}
```

### 3.3 Table: `user_commands`

```sql
CREATE TABLE user_commands (
  id TEXT PRIMARY KEY,           -- UUID v4
  trigger TEXT NOT NULL UNIQUE,  -- e.g., 'summarize', 'fetch-weather'
  name TEXT NOT NULL,            -- Display name for the command
  description TEXT,              -- Optional description
  script_payload TEXT NOT NULL,  -- Raw JS code executed by Node.js sandbox
  returns_ui BOOLEAN NOT NULL DEFAULT 0,  -- Flag: outputs text (0) or renders React component (1)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_commands_trigger ON user_commands(trigger);
```

### 3.4 Table: `settings`

```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

Used to store LLM configuration and other app preferences:
- `llm_provider`: `ollama`, `kimi`, `openai`, `custom`
- `llm_api_key`: Encrypted API key
- `llm_base_url`: API base URL (e.g., `http://localhost:11434/v1` for Ollama)
- `llm_model`: Model name (e.g., `kimi-k2.5`, `llama3`, `gpt-4o`)

**Script Context API**:
```typescript
interface CommandContext {
  // Input context
  text: string;                  // Text content of current block
  documentId: string;            // Current document ID
  blockId: string;               // Current block ID

  // Utility functions (injected by sandbox)
  fetch: (url: string, options?: RequestInit) => Promise<any>;  // Proxied fetch
  llm: (prompt: string, options?: LLMOptions) => Promise<string>;  // LLM completion
}

interface LLMOptions {
  model?: string;                // Override default model
  temperature?: number;          // 0-2, default 0.7
  maxTokens?: number;            // Max response tokens
  systemPrompt?: string;         // System prompt override
}

// Script returns:
// - string: Replaces block text
// - { ui: string, props: object }: Renders custom UI component
// - { error: string }: Displays error message
```

---

## 4. Core User Flows

### 4.1 Defining a New Tool (The "Invisible IDE")

```
User types /build <tool-name> in editor
                ↓
    TipTap inserts BuilderNode block
                ↓
    User writes JavaScript function:
    ┌──────────────────────────────────────────────┐
    │ const summary = await context.llm(           │
    │   `Summarize: ${context.text}`               │
    │ );                                           │
    │ return summary;                              │
    └──────────────────────────────────────────────┘
                ↓
    User clicks "Save Tool" button
                ↓
    Frontend sends IPC: registerCustomCommand
                ↓
    Main Process validates & saves to SQLite
                ↓
    BuilderNode collapses, tool available globally
```

**BuilderNode State Machine**:
1. **Editing**: Full code editor visible with syntax highlighting
2. **Validating**: Test run in VM sandbox
3. **Saving**: Persist to database
4. **Collapsed**: Minimal representation showing tool name

### 4.2 Executing a Custom Tool

```
User types /my-tool and hits Enter
                ↓
    Frontend calls: window.api.runCustomCommand
                ↓
    Main Process retrieves script from SQLite
                ↓
    Create new vm.Context with injected globals
                ↓
    Execute script with timeout enforcement
                ↓
    Return serialized output to frontend
                ↓
    React updates TipTap document state
                ↓
    Render text output OR custom UI node
```

**Execution Context Injection**:
```javascript
// Main Process — using Node.js vm module
import vm from 'node:vm';

function executeUserScript(userCode: string, context: CommandContext): CommandResult {
  const sandbox = {
    context: Object.freeze({ ...context }),
    console: { log: (...args) => mainLog('[UserScript]', ...args) },
    JSON, Math, Date,
    fetch: safeFetchProxy,
    llm: llmProxy,
    renderUI: (component, props) => ({ __type: 'ui', component, props }),
  };

  const script = new vm.Script(`(async () => { ${userCode} })()`);
  const vmContext = vm.createContext(sandbox);
  const result = await script.runInContext(vmContext, { timeout: 10000 });
  return processResult(result);
}
```

### 4.3 Using AI-Powered Commands

```
User types /summarize and hits Enter
                ↓
    Sandbox executes script:
      const result = await context.llm(
        `Summarize this text concisely:\n${context.text}`,
        { temperature: 0.3 }
      );
      return result;
                ↓
    Main Process calls configured LLM API
                ↓
    LLM response streamed back
                ↓
    Result inserted into document
```

---

## 5. IPC API Boundaries

The bridge between React frontend and Node backend is defined in Electron's preload script to ensure Context Isolation.

### 5.1 Preload Script Interface (`preload.ts`)

```typescript
// preload.ts
import { contextBridge, ipcRenderer } from 'electron';

export interface MorphAPI {
  // Document Management
  getDocument: (id: string) => Promise<Document>;
  getAllDocuments: () => Promise<DocumentSummary[]>;
  createDocument: (title?: string) => Promise<Document>;
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  saveBlocks: (docId: string, blocks: Block[]) => Promise<void>;

  // Command Engine
  getSlashCommands: (query: string) => Promise<Command[]>;
  registerCustomCommand: (command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>) =>
    Promise<UserCommand>;
  updateCustomCommand: (id: string, updates: Partial<UserCommand>) => Promise<void>;
  deleteCustomCommand: (id: string) => Promise<void>;
  runCustomCommand: (trigger: string, context: CommandContext) => Promise<CommandResult>;

  // LLM
  getLLMConfig: () => Promise<LLMConfig>;
  setLLMConfig: (config: LLMConfig) => Promise<void>;
  testLLMConnection: () => Promise<{ ok: boolean; error?: string }>;

  // System
  getAppVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  getSetting: (key: string) => Promise<string | null>;
  setSetting: (key: string, value: string) => Promise<void>;
}

contextBridge.exposeInMainWorld('api', {
  // Document Management
  getDocument: (id: string) => ipcRenderer.invoke('get-document', id),
  getAllDocuments: () => ipcRenderer.invoke('get-all-documents'),
  createDocument: (title?: string) => ipcRenderer.invoke('create-document', title),
  updateDocument: (id: string, updates: any) => ipcRenderer.invoke('update-document', id, updates),
  deleteDocument: (id: string) => ipcRenderer.invoke('delete-document', id),
  saveBlocks: (docId: string, blocks: any[]) => ipcRenderer.invoke('save-blocks', docId, blocks),

  // Command Engine
  getSlashCommands: (query: string) => ipcRenderer.invoke('get-slash-commands', query),
  registerCustomCommand: (command: any) => ipcRenderer.invoke('register-custom-command', command),
  updateCustomCommand: (id: string, updates: any) => ipcRenderer.invoke('update-custom-command', id, updates),
  deleteCustomCommand: (id: string) => ipcRenderer.invoke('delete-custom-command', id),
  runCustomCommand: (trigger: string, context: any) =>
    ipcRenderer.invoke('run-custom-command', trigger, context),

  // LLM
  getLLMConfig: () => ipcRenderer.invoke('get-llm-config'),
  setLLMConfig: (config: any) => ipcRenderer.invoke('set-llm-config', config),
  testLLMConnection: () => ipcRenderer.invoke('test-llm-connection'),

  // System
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
  getSetting: (key: string) => ipcRenderer.invoke('get-setting', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('set-setting', key, value),
} as MorphAPI);
```

### 5.2 IPC Channel Definitions

| Channel | Direction | Payload | Returns |
|---------|-----------|---------|---------|
| `get-document` | Renderer → Main | `id: string` | `Document` |
| `get-all-documents` | Renderer → Main | - | `DocumentSummary[]` |
| `create-document` | Renderer → Main | `title?: string` | `Document` |
| `update-document` | Renderer → Main | `id: string, updates: Partial<Document>` | `void` |
| `delete-document` | Renderer → Main | `id: string` | `void` |
| `save-blocks` | Renderer → Main | `docId: string, blocks: Block[]` | `void` |
| `get-slash-commands` | Renderer → Main | `query: string` | `Command[]` |
| `register-custom-command` | Renderer → Main | `command: Omit<UserCommand, ...>` | `UserCommand` |
| `update-custom-command` | Renderer → Main | `id: string, updates: Partial<UserCommand>` | `void` |
| `delete-custom-command` | Renderer → Main | `id: string` | `void` |
| `run-custom-command` | Renderer → Main | `trigger: string, context: CommandContext` | `CommandResult` |
| `get-llm-config` | Renderer → Main | - | `LLMConfig` |
| `set-llm-config` | Renderer → Main | `config: LLMConfig` | `void` |
| `test-llm-connection` | Renderer → Main | - | `{ ok, error? }` |
| `get-app-version` | Renderer → Main | - | `string` |
| `open-external` | Renderer → Main | `url: string` | `void` |
| `get-setting` | Renderer → Main | `key: string` | `string \| null` |
| `set-setting` | Renderer → Main | `key: string, value: string` | `void` |

### 5.3 Type Definitions

```typescript
// types.ts

export interface Document {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  blocks?: Block[];
}

export interface DocumentSummary {
  id: string;
  title: string;
  updated_at: number;
  block_count: number;
}

export interface Block {
  id: string;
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
  level?: number;
  props?: Record<string, any>;
  data?: any;
}

export interface UserCommand {
  id: string;
  trigger: string;
  name: string;
  description?: string;
  script_payload: string;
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
  | { type: 'ui'; component: string; props: Record<string, any> }
  | { type: 'error'; message: string };

export interface LLMConfig {
  provider: 'ollama' | 'kimi' | 'openai' | 'custom';
  apiKey?: string;
  baseUrl: string;
  model: string;
}

export interface LLMOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}
```

---

## 6. Project Structure

```
morph/
├── package.json
├── tsconfig.json
├── electron.vite.config.ts
├── tailwind.config.js
├── postcss.config.js
│
├── src/
│   ├── main/                          # Electron Main Process
│   │   ├── index.ts                   # Entry point
│   │   ├── database/                  # SQLite via sql.js
│   │   │   ├── connection.ts          # WASM init + db handle
│   │   │   └── migrations/           # SQL migration files
│   │   ├── models/                    # Data access layer
│   │   │   ├── document.ts
│   │   │   ├── block.ts
│   │   │   ├── user-command.ts
│   │   │   └── settings.ts
│   │   ├── commands/                  # Command execution engine
│   │   │   ├── sandbox.ts            # Node.js vm module integration
│   │   │   └── registry.ts           # Command registration/management
│   │   ├── llm/                       # LLM integration
│   │   │   ├── client.ts             # OpenAI-compatible client
│   │   │   └── providers.ts          # Provider presets (Ollama, Kimi, etc.)
│   │   ├── ipc/                       # IPC handlers
│   │   │   ├── documents.ts
│   │   │   ├── blocks.ts
│   │   │   ├── commands.ts
│   │   │   ├── llm.ts
│   │   │   └── system.ts
│   │   └── utils/
│   │       └── uuid.ts
│   │
│   ├── preload/                       # Electron Preload Script
│   │   └── index.ts
│   │
│   ├── renderer/                      # React Frontend
│   │   ├── main.tsx                   # Entry point
│   │   ├── App.tsx
│   │   ├── index.html
│   │   │
│   │   ├── components/                # Shared components
│   │   │   ├── ui/                    # Primitive UI components
│   │   │   └── layout/                # Layout components
│   │   │
│   │   ├── features/                  # Feature-based modules
│   │   │   ├── editor/
│   │   │   │   ├── Editor.tsx
│   │   │   │   ├── useEditor.ts
│   │   │   │   ├── extensions/        # TipTap extensions
│   │   │   │   │   ├── SlashCommand.tsx
│   │   │   │   │   ├── BuilderNode.tsx
│   │   │   │   │   └── CustomUINode.tsx
│   │   │   │   └── nodes/             # Block node components
│   │   │   │
│   │   │   ├── documents/
│   │   │   │   ├── DocumentList.tsx
│   │   │   │   ├── DocumentCard.tsx
│   │   │   │   └── useDocuments.ts
│   │   │   │
│   │   │   ├── commands/
│   │   │   │   ├── CommandPalette.tsx
│   │   │   │   ├── CommandItem.tsx
│   │   │   │   └── useCommands.ts
│   │   │   │
│   │   │   └── settings/
│   │   │       └── LLMSettings.tsx    # LLM configuration UI
│   │   │
│   │   ├── stores/                    # Zustand stores
│   │   │   ├── documentStore.ts
│   │   │   ├── editorStore.ts
│   │   │   └── commandStore.ts
│   │   │
│   │   ├── hooks/                     # Shared hooks
│   │   │   └── useIPC.ts
│   │   │
│   │   ├── types/                     # TypeScript types
│   │   │   └── index.ts
│   │   │
│   │   └── styles/
│   │       └── index.css
│   │
│   └── shared/                        # Shared between main & renderer
│       └── types.ts
│
├── resources/                         # Static assets
│   └── icon.png
│
└── build/                             # Build output
    ├── out/
    └── dist/
```

---

## 7. Security Model

### 7.1 Context Isolation
- Preload script runs in isolated context
- `contextBridge` used for all Main <-> Renderer communication
- Node.js APIs not exposed to renderer

### 7.2 Script Sandboxing

**Threat Model**:
- User scripts must not access file system
- User scripts must not access network directly (goes through proxy)
- User scripts must not access environment variables
- User scripts must have execution timeouts

**Mitigations**:
1. **Node.js `vm` module**: Each script runs in a fresh `vm.Context` with no access to `require`, `process`, `fs`, etc.
2. **Timeout**: 10-second execution timeout via `vm.Script.runInContext({ timeout })`
3. **No Node.js globals**: Only explicitly injected globals available (`context`, `console`, `JSON`, `Math`, `Date`, `fetch`, `llm`, `renderUI`)
4. **Proxy fetch**: Network access through domain-whitelisted proxy in main process
5. **LLM proxy**: LLM calls routed through main process client (user script never sees API key)
6. **Frozen context**: `Object.freeze()` on injected context to prevent mutation

```typescript
// Sandbox configuration using Node.js vm module
import vm from 'node:vm';

const sandbox = {
  context: Object.freeze({ text, documentId, blockId }),
  console: { log: (...args) => mainProcessLog(args) },
  JSON, Math, Date,
  fetch: safeFetchProxy,
  llm: llmProxy,
  renderUI: (component, props) => ({ __type: 'ui', component, props }),
};

const script = new vm.Script(
  `(async () => { ${userCode} })()`,
  { timeout: 10000 }
);

const vmContext = vm.createContext(sandbox);
const result = await script.runInContext(vmContext, { timeout: 10000 });
```

**Note**: Node's `vm` module is not a security sandbox against malicious code. It prevents *accidental* access to Node APIs. For Morph's use case (users writing their own tools for their own machine), this is acceptable. If third-party command sharing is added later, upgrade to `isolated-vm` or a WebAssembly sandbox.

### 7.3 Database Security
- Parameterized queries only (no string concatenation in SQL)
- Database file stored in user's app data directory
- sql.js runs in-process (no network exposure)
- Database persisted to disk on every write via `db.export()` + `fs.writeFileSync()`

### 7.4 LLM Security
- API keys stored in settings table, never exposed to renderer or user scripts
- LLM proxy in main process handles all API calls
- User scripts call `context.llm(prompt)` — they never see credentials
- Rate limiting on LLM calls to prevent abuse in scripts

### 7.5 CSP Headers
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self' 'unsafe-inline';
               style-src 'self' 'unsafe-inline';
               connect-src 'self';
               img-src 'self' data:;">
```

---

## 8. LLM Integration

### 8.1 Architecture

```
User Script                Main Process                 LLM Provider
    │                          │                            │
    │  context.llm(prompt)     │                            │
    │─────────────────────────>│                            │
    │                          │  POST /v1/chat/completions │
    │                          │───────────────────────────>│
    │                          │                            │
    │                          │  Response (streamed)       │
    │                          │<───────────────────────────│
    │                          │                            │
    │  result string           │                            │
    │<─────────────────────────│                            │
```

### 8.2 Supported Providers

All providers use the OpenAI-compatible `/v1/chat/completions` endpoint:

| Provider | Base URL | Notes |
|----------|----------|-------|
| **Ollama** | `http://localhost:11434/v1` | Local, no API key needed |
| **Kimi (Moonshot)** | `https://api.moonshot.cn/v1` | Requires API key |
| **OpenAI** | `https://api.openai.com/v1` | Requires API key |
| **Custom** | User-defined | Any OpenAI-compatible API |

### 8.3 LLM Client Implementation

```typescript
// src/main/llm/client.ts
import OpenAI from 'openai';
import { LLMConfig, LLMOptions } from '../../shared/types';

export class LLMClient {
  private client: OpenAI;

  constructor(config: LLMConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey || 'ollama',  // Ollama doesn't need a real key
      baseURL: config.baseUrl,
    });
  }

  async complete(prompt: string, options: LLMOptions = {}): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: options.model || this.defaultModel,
      messages: [
        ...(options.systemPrompt
          ? [{ role: 'system' as const, content: options.systemPrompt }]
          : []),
        { role: 'user' as const, content: prompt },
      ],
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
    });

    return response.choices[0]?.message?.content || '';
  }
}
```

### 8.4 Example AI Commands

**Summarize**:
```javascript
// /summarize command
const summary = await context.llm(
  `Summarize the following text in 2-3 sentences:\n\n${context.text}`,
  { temperature: 0.3 }
);
return summary;
```

**Translate**:
```javascript
// /translate-es command
const translated = await context.llm(
  `Translate the following English text to Spanish:\n\n${context.text}`,
  { temperature: 0.2 }
);
return translated;
```

**Code Review**:
```javascript
// /review command
const review = await context.llm(
  `Review this code and suggest improvements:\n\`\`\`\n${context.text}\n\`\`\``,
  { systemPrompt: 'You are a senior software engineer. Be concise.' }
);
return review;
```

---

## 9. Performance Targets

| Metric | Target |
|--------|--------|
| App launch time | < 2 seconds |
| Document load | < 100ms for 1000 blocks |
| Slash command query | < 10ms |
| Script execution | < 100ms (typical, excluding LLM calls) |
| LLM response (first token) | < 2 seconds (depends on provider) |
| Block save | < 50ms |
| Memory footprint | < 200MB base |

### Optimization Strategies
1. **Virtual scrolling** for large documents
2. **Debounced saves** (500ms delay)
3. **Lazy loading** of command scripts
4. **Incremental TipTap updates**
5. **LLM response streaming** for perceived speed
6. **sql.js persistence**: Export database to disk periodically, not on every query

---

## 10. Development Workflow

### Build Commands
```bash
# Development (hot reload for both processes)
npm run dev

# Build for production
npm run build

# Package for distribution
npm run package

# Create installer
npm run make

# Run tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint
```

### Database Migrations
```typescript
// migrations.ts
const migrations = [
  {
    version: 1,
    up: `
      CREATE TABLE documents (...);
      CREATE TABLE blocks (...);
      CREATE TABLE user_commands (...);
      CREATE TABLE settings (...);
    `
  },
  {
    version: 2,
    up: `ALTER TABLE user_commands ADD COLUMN description TEXT;`
  }
];
```

---

## 11. Future Considerations

### Potential Enhancements
1. **Plugin ecosystem**: Share commands via registry
2. **Sync capabilities**: Optional end-to-end encrypted sync
3. **Mobile companion**: React Native or PWA
4. **Collaboration**: CRDT-based real-time collaboration
5. **Export formats**: Markdown, PDF, HTML export
6. **Upgrade to isolated-vm**: If third-party command sharing is added
7. **LLM streaming**: Stream responses token-by-token into the editor

### Scalability Concerns
- Document size limits (consider pagination)
- Command execution queue (prevent DoS)
- Database size (archiving old documents)
- LLM rate limiting per command

---

## Appendix A: Glossary

| Term | Definition |
|------|------------|
| **Block** | Atomic unit of content in the editor |
| **Command** | User-defined tool invoked via `/` menu |
| **Context Isolation** | Electron security feature separating preload from renderer |
| **CRDT** | Conflict-free Replicated Data Type (for collaboration) |
| **IPC** | Inter-Process Communication between main and renderer |
| **LLM** | Large Language Model (AI text generation) |
| **Local-first** | App works offline, data stored locally |
| **sql.js** | SQLite compiled to WebAssembly for pure JS environments |
| **TipTap** | Headless rich-text editor framework |
| **vm module** | Node.js built-in module for running code in V8 virtual machine contexts |
| **Zustand** | Lightweight state management library |

---

## Appendix B: Quick Reference

### Creating a New Command
```javascript
// In a BuilderNode block — simple text transform
return context.text.split('').reverse().join('');
```

### Creating an AI-Powered Command
```javascript
// In a BuilderNode block — uses LLM
const result = await context.llm(
  `Fix the grammar in: ${context.text}`,
  { temperature: 0.2 }
);
return result;
```

### Accessing the API in Components
```typescript
import { useEffect } from 'react';

function MyComponent() {
  useEffect(() => {
    window.api.getDocument('doc-id').then(doc => {
      console.log(doc);
    });
  }, []);
}
```

---

*Document Version: 2.0*
*Last Updated: 2026-03-12*
*Changes: Replaced better-sqlite3 with sql.js, isolated-vm with Node.js vm, added LLM integration*

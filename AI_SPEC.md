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
- React 19 + BlockNote (built on TipTap) + Zustand + Tailwind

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
  type: string;
  content: string;               // JSON string (BlockNote representation)
  order_index: number;
  created_at: number;
  updated_at: number;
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
  builtin?: boolean;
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
  provider: 'ollama' | 'kimi' | 'openai' | 'google' | 'aistudio' | 'custom';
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

// Element System Types
export interface ElementType {
  id: string;
  name: string;                    
  category: 'text' | 'media' | 'embed' | 'custom';
  schema: Record<string, unknown>; 
  renderer_code: string;           
  sandbox_mode: 'none' | 'iframe' | 'vm';
  fetch_enabled: boolean;
  created_at: number;
  updated_at: number;
}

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

export interface ElementVariation {
  id: string;
  element_id: string;
  code: string;                   
  prompt: string;                  
  properties: Record<string, unknown>;
  is_selected: boolean;
  created_at: number;
}

export interface DesignSystem {
  id: string;
  name: string;
  prompt: string;                  
  is_active: boolean;
  created_at: number;
  updated_at: number;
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
  content TEXT NOT NULL,          -- JSON string (BlockNote block array)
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

### 2.4 Element System Tables
```sql
CREATE TABLE element_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  schema TEXT NOT NULL,
  renderer_code TEXT NOT NULL,
  sandbox_mode TEXT NOT NULL,
  fetch_enabled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE custom_elements (
  id TEXT PRIMARY KEY,
  element_type_id TEXT NOT NULL,
  document_id TEXT NOT NULL,
  properties TEXT NOT NULL,
  position_x REAL,
  position_y REAL,
  width REAL,
  height REAL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (element_type_id) REFERENCES element_types(id),
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE TABLE element_variations (
  id TEXT PRIMARY KEY,
  element_id TEXT NOT NULL,
  code TEXT NOT NULL,
  prompt TEXT NOT NULL,
  properties TEXT NOT NULL,
  is_selected INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (element_id) REFERENCES custom_elements(id) ON DELETE CASCADE
);

CREATE TABLE design_systems (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  is_active INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

---

## 3. Script Sandbox Specifications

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
  JSON, Math, Date,
  
  // Blocked globals (set to undefined)
  require: undefined, process: undefined, __dirname: undefined,
  __filename: undefined, module: undefined, exports: undefined,
};

const script = new vm.Script(
  `(async () => { ${userCode} })()`,
  { timeout: SCRIPT_TIMEOUT }
);

const vmContext = vm.createContext(sandbox);
const result = await script.runInContext(vmContext, { timeout: SCRIPT_TIMEOUT });
```

---

## 4. Critical Implementation Notes

### 4.1 sql.js Specifics
- Use `db.run()` for writes
- Use `db.exec()` for reads (returns array of results)
- Use `db.prepare()` for parameterized queries
- Persist: `const data = db.export(); fs.writeFileSync(path, Buffer.from(data))`
- Timestamps: Use `Math.floor(Date.now() / 1000)` for seconds

### 4.2 Electron Preload
- MUST use `contextBridge.exposeInMainWorld('api', api)`
- MUST NOT expose `ipcRenderer` directly
- All methods MUST be async (return Promises)

### 4.3 Zustand Stores
- Use Zustand for all state management
- Store files in `src/renderer/stores/`
- Name pattern: `[feature]Store.ts`

### 4.4 BlockNote Editor (Migration from vanilla TipTap)
- Use `@blocknote/react` Editor component
- Extensions/Custom Blocks use `createReactBlockSpec`
- BlockNote relies on a structured JSON array of blocks, NOT raw HTML.

### 4.5 Tailwind CSS
- Dark mode: `prose-invert`
- Custom colors: Use Tailwind's neutral palette

### 4.6 Generation & Validation
- Custom components are transpiled via Babel at runtime to support JSX.
- Components must be returned from the code string (e.g., `const MyComp = ...; return MyComp;`).
- Validation logic in `src/renderer/features/elements/generator/validator.ts` performs dry-runs to ensure components are valid before insertion.
- The editor performs up to 2 auto-retries if generated code fails validation, passing the error back to the LLM.
- CSP in `src/main/index.ts` allows `unsafe-eval` and `https://unpkg.com` for Babel.

---

## 5. Common Pitfalls

### ❌ DON'T
- Use `better-sqlite3` (requires native compilation)
- Use `isolated-vm` (requires native compilation)
- Concatenate SQL strings (SQL injection risk)
- Expose Node.js APIs to renderer
- Use `any` types in TypeScript

### ✅ DO
- Use `sql.js` (pure WASM)
- Use Node.js `vm` module (built-in)
- Use parameterized queries
- Use `contextBridge` for IPC
- Use strict TypeScript types

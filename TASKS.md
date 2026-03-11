# Morph Implementation Tasks

Complete breakdown of 120+ atomic implementation tasks for the Morph notes application.

> **Note**: This spec describes Morph as a Notion-style, AI-extensible platform where every element (paragraph, heading, image, embed, custom component) is stored as a database element that can be generated, customized, and iterated upon using AI. See [AI_SPEC.md](./AI_SPEC.md) for detailed technical implementation.

## Stack Summary

- **Database**: `sql.js` (SQLite compiled to WASM — no native deps)
- **Sandbox**: Node.js `vm` module (built-in, no compilation)
- **LLM**: `openai` SDK targeting any OpenAI-compatible API (Ollama, Kimi K2.5, etc.)
- **Frontend**: React + TipTap + Zustand + Tailwind CSS
- **Build**: electron-vite

## Quick Start for Agents

Each task is designed to be completed independently in its own git worktree. See `AGENTS.md` for the complete workflow.

---

## Phase 1: Project Setup (Tasks 1-6)

### Task 1: Create Project Folder Structure [DONE]
**Dependencies**: None  
**Creates**: Directory structure

Create the following directory structure:
```
morph/
├── src/
│   ├── main/
│   │   ├── database/migrations/
│   │   ├── models/
│   │   ├── commands/
│   │   ├── llm/
│   │   ├── ipc/
│   │   └── utils/
│   ├── preload/
│   ├── renderer/
│   │   ├── components/ui/
│   │   ├── components/layout/
│   │   ├── features/editor/extensions/
│   │   ├── features/editor/nodes/
│   │   ├── features/editor/components/
│   │   ├── features/documents/
│   │   ├── features/commands/
│   │   ├── features/search/
│   │   ├── features/settings/
│   │   ├── stores/
│   │   ├── hooks/
│   │   ├── types/
│   │   ├── contexts/
│   │   └── styles/
│   └── shared/
├── lib/
├── resources/
└── build/
```

**Acceptance Criteria**:
- All directories exist
- Ready for next tasks

---

### Task 2: Initialize package.json [DONE]
**Dependencies**: Task 1  
**Creates**: `package.json`

Initialize npm project with all dependencies. No native modules — everything is pure JS/WASM.

**Dependencies**:
```json
{
  "dependencies": {
    "sql.js": "^1.11.0",
    "openai": "^4.77.0",
    "uuid": "^11.1.0"
  },
  "devDependencies": {
    "@electron-toolkit/preload": "^3.0.1",
    "@electron-toolkit/utils": "^4.0.0",
    "@tiptap/extension-placeholder": "^2.11.5",
    "@tiptap/pm": "^2.11.5",
    "@tiptap/react": "^2.11.5",
    "@tiptap/starter-kit": "^2.11.5",
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/uuid": "^10.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "electron": "^33.2.0",
    "electron-builder": "^25.1.8",
    "electron-vite": "^5.0.0",
    "postcss": "^8.4.49",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "tailwindcss": "^3.4.16",
    "typescript": "^5.7.2",
    "vite": "^6.0.0",
    "zustand": "^5.0.2"
  }
}
```

**Acceptance Criteria**:
- `npm install` completes without errors (no native compilation)
- No `node-gyp`, no Python required
- All packages resolve

---

### Task 3: Configure TypeScript [DONE]
**Dependencies**: Task 2  
**Creates**: `tsconfig.json`, `tsconfig.node.json`, `tsconfig.web.json`

Create TypeScript configurations for each process.

**Acceptance Criteria**:
- Base config with strict mode
- Node config for main + preload (targets Node.js)
- Web config for renderer (targets DOM/React JSX)
- Path aliases configured

---

### Task 4: Vite Config (electron-vite) [DONE]
**Dependencies**: Task 3  
**Creates**: `electron.vite.config.ts`

Configure electron-vite for all three processes (main, preload, renderer) in a single config file.

**Requirements**:
- Main: target Node.js, externalize electron
- Preload: target Node.js, externalize electron
- Renderer: React plugin, Tailwind CSS, HMR

**Acceptance Criteria**:
- `electron-vite build` succeeds
- `electron-vite dev` starts with HMR
- Source maps generated

---

### Task 5: HTML Template [DONE]
**Dependencies**: Task 4  
**Creates**: `src/renderer/index.html`

Create HTML entry template for the renderer process.

**Requirements**:
- Meta charset UTF-8
- Viewport meta tag
- CSP headers
- Script tag for `main.tsx`

**Acceptance Criteria**:
- Valid HTML
- CSP allows required resources
- Script loads correctly

---

### Task 6: Main Process Entry Point [DONE]
**Dependencies**: Tasks 4-5  
**Creates**: `src/main/index.ts`

Create the Electron main process entry point.

**Requirements**:
- Create BrowserWindow with `contextIsolation: true`, `nodeIntegration: false`
- Load renderer via electron-vite dev server or production build
- Handle window lifecycle (close, minimize, focus)
- Set preload script path
- Initialize database on app ready

**Acceptance Criteria**:
- `npm run dev` opens Electron window
- Window loads renderer content
- DevTools accessible in development

---

## Phase 2: Database Layer (Tasks 7-14)

### Task 7: Database Connection Module [DONE]
**Dependencies**: Task 6  
**Creates**: `src/main/database/connection.ts`

Set up sql.js (WASM-based SQLite) connection.

**Requirements**:
- Initialize sql.js with WASM binary
- Load existing database file from `app.getPath('userData')/morph.db` or create new
- Persist to disk on writes via `db.export()` + `fs.writeFileSync()`
- Enable foreign keys: `PRAGMA foreign_keys = ON`
- Debounced persistence (don't write to disk on every single query)
- Cleanup: export + close on app quit

**Acceptance Criteria**:
- Database file created on first run
- Data persists between app restarts
- Proper cleanup on app quit

---

### Task 8: Migration - Documents Table [DONE]
**Dependencies**: Task 7  
**Creates**: `src/main/database/migrations/001_create_documents.sql`

```sql
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);
```

**Acceptance Criteria**:
- Migration runs idempotently
- Table and index created

---

### Task 9: Migration - Blocks Table [DONE]
**Dependencies**: Task 8  
**Creates**: `src/main/database/migrations/002_create_blocks.sql`

```sql
CREATE TABLE IF NOT EXISTS blocks (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_blocks_document ON blocks(document_id, order_index);
CREATE INDEX IF NOT EXISTS idx_blocks_type ON blocks(type);
```

Note: sql.js stores JSON as TEXT. Parse/stringify in the model layer.

**Acceptance Criteria**:
- Foreign key constraint works
- Cascading delete functional

---

### Task 10: Migration - User Commands + Settings Tables [DONE]
**Dependencies**: Task 9  
**Creates**: `src/main/database/migrations/003_create_user_commands.sql`, `src/main/database/migrations/004_create_settings.sql`

```sql
-- user_commands
CREATE TABLE IF NOT EXISTS user_commands (
  id TEXT PRIMARY KEY,
  trigger TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  script_payload TEXT NOT NULL,
  returns_ui INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_commands_trigger ON user_commands(trigger);

-- settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

**Acceptance Criteria**:
- Unique constraint on trigger
- Settings table created for LLM config

---

### Task 11: Document Model [DONE]
**Dependencies**: Tasks 8-10  
**Creates**: `src/main/models/document.ts`

Implement Document CRUD operations using sql.js.

**Functions**:
- `getDocument(id: string): Document | null`
- `getAllDocuments(): DocumentSummary[]`
- `createDocument(title?: string): Document`
- `updateDocument(id: string, updates: Partial<Document>): void`
- `deleteDocument(id: string): void`

Note: sql.js uses `db.run()` for writes and `db.exec()` / `db.prepare()` for reads. All synchronous.

**Acceptance Criteria**:
- All CRUD operations work
- Timestamps set via `Date.now()` (milliseconds) or `Math.floor(Date.now() / 1000)` (seconds)
- Database persisted after writes

---

### Task 12: Block Model [DONE]
**Dependencies**: Task 11  
**Creates**: `src/main/models/block.ts`

Implement Block CRUD operations.

**Functions**:
- `getBlocksByDocument(documentId: string): Block[]`
- `saveBlocks(documentId: string, blocks: Block[]): void` — upsert in a transaction
- `deleteBlock(id: string): void`
- `deleteBlocksByDocument(documentId: string): void`

**Acceptance Criteria**:
- Blocks ordered by order_index
- Content JSON stringified on save, parsed on read
- Batch save uses transaction for atomicity

---

### Task 13: UserCommand Model [DONE]
**Dependencies**: Task 12  
**Creates**: `src/main/models/user-command.ts`

Implement UserCommand CRUD + search.

**Functions**:
- `getCommand(trigger: string): UserCommand | null`
- `getAllCommands(): UserCommand[]`
- `searchCommands(query: string): Command[]` — case-insensitive LIKE on trigger/name
- `createCommand(command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>): UserCommand`
- `updateCommand(id: string, updates: Partial<UserCommand>): void`
- `deleteCommand(id: string): void`

**Acceptance Criteria**:
- Search works with partial matches
- Trigger uniqueness enforced
- Returns minimal `Command` type for search results

---

### Task 14: Shared TypeScript Types [DONE]
**Dependencies**: None (can be done in parallel with Tasks 7-13)  
**Creates**: `src/shared/types.ts`

Create shared type definitions used by both main and renderer.

**Types**: `Document`, `DocumentSummary`, `Block`, `BlockContent`, `BlockType`, `UserCommand`, `Command`, `CommandContext`, `CommandResult`, `LLMConfig`, `LLMOptions`

See SPECIFICATION.md Section 5.3 for full type definitions.

**Acceptance Criteria**:
- All types exported
- Used by both main and renderer
- No circular dependencies

---

## Phase 3: Document IPC (Tasks 15-20)

### Task 15: IPC Handler - get-document [DONE]
**Dependencies**: Tasks 11, 12, 14  
**Creates**: `src/main/ipc/documents.ts` (partial)

```typescript
ipcMain.handle('get-document', async (_event, id: string) => {
  const doc = getDocument(id);
  if (!doc) throw new Error('Document not found');
  const blocks = getBlocksByDocument(id);
  return { ...doc, blocks };
});
```

**Acceptance Criteria**:
- Returns document with blocks array
- Throws on missing ID

---

### Task 16: IPC Handler - get-all-documents [DONE]
**Dependencies**: Task 15  
**Modifies**: `src/main/ipc/documents.ts`

**Acceptance Criteria**:
- Returns `DocumentSummary[]` sorted by `updated_at` DESC

---

### Task 17: IPC Handler - create-document [DONE]
**Dependencies**: Task 16  
**Modifies**: `src/main/ipc/documents.ts`

**Acceptance Criteria**:
- Creates document with optional title (defaults to "Untitled")
- Returns created document

---

### Task 18: IPC Handler - update-document [DONE]
**Dependencies**: Task 17  
**Modifies**: `src/main/ipc/documents.ts`

**Acceptance Criteria**:
- Updates only provided fields
- Updates `updated_at` timestamp

---

### Task 19: IPC Handler - delete-document [DONE]
**Dependencies**: Task 18  
**Modifies**: `src/main/ipc/documents.ts`

**Acceptance Criteria**:
- Deletes document and cascades to blocks

---

### Task 20: IPC Handler - save-blocks [DONE]
**Dependencies**: Task 19  
**Modifies**: `src/main/ipc/documents.ts`

**Acceptance Criteria**:
- Saves all blocks in transaction
- Updates document `updated_at`

---

## Phase 4: Command System (Tasks 21-28)

### Task 21: VM Sandbox Class [DONE]
**Dependencies**: Task 14  
**Creates**: `src/main/commands/sandbox.ts`

Create the `CommandSandbox` class using Node.js `vm` module.

**Requirements**:
- `execute(script: string, context: CommandContext): Promise<CommandResult>`
- Create fresh `vm.Context` per execution
- Wrap user code in async IIFE: `(async () => { ${userCode} })()`
- Timeout: 10 seconds via `vm.Script` options
- Return `CommandResult` (text, ui, or error)

**Acceptance Criteria**:
- Simple scripts execute and return results
- Timeout kills long-running scripts
- Errors caught and returned as `{ type: 'error', message }`

---

### Task 22: Inject Context into Sandbox [DONE]
**Dependencies**: Task 21  
**Modifies**: `src/main/commands/sandbox.ts`

Inject `context` object into VM sandbox.

```typescript
const sandbox = {
  context: Object.freeze({
    text: context.text,
    documentId: context.documentId,
    blockId: context.blockId,
  }),
};
```

**Acceptance Criteria**:
- `context.text` accessible in user scripts
- Context is frozen (immutable)

---

### Task 23: Inject Safe Globals [DONE]
**Dependencies**: Task 22  
**Modifies**: `src/main/commands/sandbox.ts`

Inject safe global objects into sandbox.

**Globals**: `console` (proxied), `JSON`, `Math`, `Date`, `setTimeout` (capped), `Promise`

**Acceptance Criteria**:
- All globals accessible in scripts
- `console.log` output captured in main process logs
- `require`, `process`, `fs` NOT available

---

### Task 24: Safe Fetch Proxy
**Dependencies**: Task 23  
**Modifies**: `src/main/commands/sandbox.ts`

Inject a `fetch` function that runs in the main process (not in the VM).

**Requirements**:
- Async callback from VM to main process
- URL validation
- Method restriction (GET/POST only)
- 10-second timeout per request

**Acceptance Criteria**:
- `await fetch(url)` works in user scripts
- Returns simplified `{ ok, status, text, json() }` response
- Invalid URLs rejected

---

### Task 25: LLM Proxy for Sandbox [DONE]
**Dependencies**: Task 24  
**Modifies**: `src/main/commands/sandbox.ts`

Inject an `llm` function that calls the configured LLM provider from main process.

```typescript
// Available in user scripts as:
const result = await context.llm("Summarize: " + context.text, { temperature: 0.3 });
```

**Requirements**:
- Calls `LLMClient.complete()` in main process
- User script never sees API key
- Supports `LLMOptions` (model, temperature, maxTokens, systemPrompt)

**Acceptance Criteria**:
- `await context.llm(prompt)` works in user scripts
- API key hidden from sandbox
- Errors propagated cleanly

---

### Task 26: IPC Handler - get-slash-commands [DONE]
**Dependencies**: Task 13  
**Creates**: `src/main/ipc/commands.ts` (partial)

**Acceptance Criteria**:
- Returns filtered commands matching query
- Empty query returns all commands
- Includes built-in commands (`build`, etc.)

---

### Task 27: IPC Handler - register-custom-command [DONE]
**Dependencies**: Task 26  
**Modifies**: `src/main/ipc/commands.ts`

**Acceptance Criteria**:
- Validates trigger (no spaces, alphanumeric + hyphens)
- Saves to database
- Returns created command

---

### Task 28: IPC Handler - run-custom-command [DONE]
**Dependencies**: Tasks 21-25, 27  
**Modifies**: `src/main/ipc/commands.ts`

**Acceptance Criteria**:
- Retrieves script from database
- Executes in VM sandbox
- Returns `CommandResult`
- Handles errors gracefully

---

## Phase 5: LLM Integration (Tasks 29-31)

### Task 29: LLM Client [DONE]
**Dependencies**: Task 2  
**Creates**: `src/main/llm/client.ts`

Create OpenAI-compatible LLM client using the `openai` npm package.

**Requirements**:
- Constructor takes `LLMConfig` (provider, apiKey, baseUrl, model)
- `complete(prompt: string, options?: LLMOptions): Promise<string>`
- Works with Ollama, Kimi K2.5, OpenAI, any compatible API

**Acceptance Criteria**:
- Connects to Ollama at `localhost:11434/v1`
- Connects to Kimi at `api.moonshot.cn/v1`
- Returns completion text
- Handles errors (network, auth, rate limit)

---

### Task 30: LLM Provider Presets [DONE]
**Dependencies**: Task 29  
**Creates**: `src/main/llm/providers.ts`

Define provider presets with default base URLs and models.

```typescript
export const PROVIDER_PRESETS = {
  ollama: { baseUrl: 'http://localhost:11434/v1', model: 'llama3', apiKey: 'ollama' },
  kimi: { baseUrl: 'https://api.moonshot.cn/v1', model: 'kimi-k2.5' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o' },
};
```

**Acceptance Criteria**:
- All presets defined
- Custom provider supported (user fills in all fields)

---

### Task 31: LLM IPC Handlers [DONE]
**Dependencies**: Tasks 29-30  
**Creates**: `src/main/ipc/llm.ts`

Implement LLM-related IPC handlers.

**Handlers**:
- `get-llm-config`: Read from settings table
- `set-llm-config`: Save to settings table, reinitialize client
- `test-llm-connection`: Send a test prompt, return `{ ok, error? }`

**Acceptance Criteria**:
- Config persists between restarts
- Test connection returns success/failure
- Client reinitialized when config changes

---

## Phase 6: Preload Script (Tasks 32-33)

### Task 32: Create Preload Script [DONE]
**Dependencies**: Tasks 15-20, 26-28, 31  
**Creates**: `src/preload/index.ts`

Create preload script exposing all IPC methods via `contextBridge`.

**Methods**: All methods from `MorphAPI` interface (see SPECIFICATION.md Section 5.1)

**Acceptance Criteria**:
- All methods callable from renderer as `window.api.*`
- Context isolation maintained
- TypeScript types available via `window.d.ts`

---

### Task 33: Window Type Declaration [DONE]
**Dependencies**: Task 32  
**Creates**: `src/renderer/types/window.d.ts`

Declare `window.api` types for the renderer.

**Acceptance Criteria**:
- `window.api.getDocument()` etc. have proper TypeScript types
- No `any` types in renderer API usage

---

## Phase 7: Tailwind + React Shell (Tasks 34-38)

### Task 34: Configure Tailwind CSS [DONE]
**Dependencies**: Task 4  
**Creates**: `tailwind.config.js`, `postcss.config.js`, `src/renderer/styles/index.css`

**Acceptance Criteria**:
- Tailwind classes work in components
- Content paths cover `src/renderer/**/*.{ts,tsx}`
- Base styles imported

---

### Task 35: React Entry Point [DONE]
**Dependencies**: Task 34  
**Creates**: `src/renderer/main.tsx`

**Acceptance Criteria**:
- React 19 mounts successfully
- Global styles imported
- StrictMode enabled

---

### Task 36: App Component [DONE]
**Dependencies**: Task 35  
**Creates**: `src/renderer/App.tsx`

Placeholder layout with Sidebar + Editor areas.

**Acceptance Criteria**:
- Renders without errors
- Full height layout (`h-screen flex`)

---

### Task 37: Zustand Document Store
**Dependencies**: Task 33  
**Creates**: `src/renderer/stores/documentStore.ts`

**State**: `documents`, `currentDocument`, `isLoading`  
**Actions**: `loadDocuments()`, `selectDocument(id)`, `createDocument(title?)`, `deleteDocument(id)`

**Acceptance Criteria**:
- Store initializes and calls IPC
- Actions update state correctly

---

### Task 38: Zustand Command Store
**Dependencies**: Task 33  
**Creates**: `src/renderer/stores/commandStore.ts`

**State**: `commands`, `isOpen`, `query`, `isLoading`  
**Actions**: `openPalette()`, `closePalette()`, `setQuery()`, `loadCommands()`, `executeCommand()`

**Acceptance Criteria**:
- Palette toggle works
- Query filters commands via IPC

---

## Phase 8: TipTap Editor (Tasks 39-46)

### Task 39: Install TipTap (already in package.json) [DONE]
**Dependencies**: Task 2  
**Verification**: Packages available

---

### Task 40: Editor Component
**Dependencies**: Tasks 35, 39  
**Creates**: `src/renderer/features/editor/Editor.tsx`

Basic TipTap editor with starter kit.

**Acceptance Criteria**:
- Editor renders and accepts input
- Placeholder text when empty
- Paragraphs, headings, lists, code blocks, blockquotes work

---

### Task 41: Zustand Editor Store
**Dependencies**: Task 40  
**Creates**: `src/renderer/stores/editorStore.ts`

**State**: `isDirty`, `lastSaved`  
**Actions**: `markDirty()`, `markSaved()`, `save(documentId, blocks)`

---

### Task 42: Heading Node Styling
**Dependencies**: Task 40  

Apply distinct styling per heading level (H1-H6) via Tailwind classes.

---

### Task 43: Code Block Node Styling
**Dependencies**: Task 40  

Monospace font, background color, padding for code blocks.

---

### Task 44: Blockquote Styling
**Dependencies**: Task 40  

Left border, italic text, proper nesting.

---

### Task 45: List Styling
**Dependencies**: Task 40  

Bullet and ordered lists with proper indentation and nesting.

---

### Task 46: Editor ↔ Document Integration
**Dependencies**: Tasks 37, 40, 41  
**Modifies**: `src/renderer/features/editor/Editor.tsx`

Wire editor content to document store: load blocks on document select, save on changes.

**Acceptance Criteria**:
- Selecting a document loads its content into TipTap
- Editor changes trigger debounced save (500ms)
- Save indicator shows dirty/saved state

---

## Phase 9: Slash Commands (Tasks 47-50)

### Task 47: SlashCommand TipTap Extension [DONE]
**Dependencies**: Task 46  
**Creates**: `src/renderer/features/editor/extensions/SlashCommand.ts`

TipTap suggestion extension triggered by `/`.

**Acceptance Criteria**:
- Typing `/` triggers suggestion popup
- Arrow keys navigate, Enter selects
- Escape dismisses

---

### Task 48: Slash Command Popup UI [DONE]
**Dependencies**: Task 47  
**Creates**: `src/renderer/features/editor/components/SlashCommandPalette.tsx`

Floating popup positioned at cursor.

**Acceptance Criteria**:
- Renders near cursor position
- Shows command name + description
- Highlighted selection state

---

### Task 49: Command Filtering [DONE]
**Dependencies**: Task 48  
**Modifies**: `src/renderer/features/editor/extensions/SlashCommand.ts`

Filter commands as user types after `/`.

**Acceptance Criteria**:
- Real-time filtering
- Partial match support
- Empty state when no matches

---

### Task 50: Command Execution Wiring [DONE]
**Dependencies**: Task 49  
**Modifies**: `src/renderer/features/editor/extensions/SlashCommand.ts`

Execute selected command and insert result into editor.

**Acceptance Criteria**:
- Text results inserted into document
- UI results render custom node
- Errors shown as toast

---

## Phase 10: Custom Nodes (Tasks 51-56)

### Task 51: BuilderNode TipTap Extension
**Dependencies**: Task 50  
**Creates**: `src/renderer/features/editor/extensions/BuilderNode.ts`

Custom node type `builder` with attributes: `trigger`, `script`.

---

### Task 52: BuilderNode UI Component
**Dependencies**: Task 51  
**Creates**: `src/renderer/features/editor/components/BuilderNode.tsx`

Code editor textarea with save/test buttons.

---

### Task 53: BuilderNode Save Functionality
**Dependencies**: Task 52  

Call `window.api.registerCustomCommand` on save. Validate trigger name. Collapse after save.

---

### Task 54: CustomUINode TipTap Extension
**Dependencies**: Task 53  
**Creates**: `src/renderer/features/editor/extensions/CustomUINode.ts`

Node type `custom_ui_node` with attributes: `component`, `props`.

---

### Task 55: Component Registry
**Dependencies**: Task 54  
**Creates**: `src/renderer/features/editor/components/registry.tsx`

Registry mapping component names to lazy-loaded React components.

---

### Task 56: Dynamic Component Rendering
**Dependencies**: Task 55  
**Creates**: `src/renderer/features/editor/components/CustomUIRenderer.tsx`

Render registered components dynamically with Suspense fallback.

---

## Phase 11: Layout (Tasks 57-63)

### Task 57: Sidebar Component
**Dependencies**: Task 36  
**Creates**: `src/renderer/components/layout/Sidebar.tsx`

Fixed-width sidebar with scrollable content area.

---

### Task 58: DocumentList Component
**Dependencies**: Task 57  
**Creates**: `src/renderer/features/documents/DocumentList.tsx`

List documents with title and last-updated time.

---

### Task 59: DocumentCard Component
**Dependencies**: Task 58  
**Creates**: `src/renderer/features/documents/DocumentCard.tsx`

Clickable card with selection indicator.

---

### Task 60: Document Selection
**Dependencies**: Task 59  

Click to select document, load into editor.

---

### Task 61: Main Layout Integration
**Dependencies**: Task 60  
**Modifies**: `src/renderer/App.tsx`

Wire Sidebar + Editor into split layout.

---

### Task 62: New Document Button
**Dependencies**: Task 61  
**Creates**: `src/renderer/features/documents/NewDocumentButton.tsx`

---

### Task 63: Delete Document Dialog [DONE]
**Dependencies**: Task 62  
**Creates**: `src/renderer/features/documents/DeleteDocumentDialog.tsx`

---

## Phase 12: Auto-save (Tasks 64-66)

### Task 64: Auto-save with Debounce
**Dependencies**: Task 46  
**Modifies**: `src/renderer/stores/editorStore.ts`

500ms debounced save on editor changes.

---

### Task 65: Save Indicator UI [DONE]
**Dependencies**: Task 64  
**Creates**: `src/renderer/features/editor/components/SaveIndicator.tsx`

---

### Task 66: Wire Auto-save to Editor
**Dependencies**: Task 65  
**Modifies**: `src/renderer/features/editor/Editor.tsx`

---

## Phase 13: Error Handling (Tasks 67-69)

### Task 67: Toast Notification System
**Dependencies**: Task 36  
**Creates**: `src/renderer/components/ui/Toast.tsx`

---

### Task 68: Command Error Toasts [DONE]
**Dependencies**: Task 67  
**Modifies**: `src/renderer/stores/commandStore.ts`

---

### Task 69: Loading Skeletons
**Dependencies**: Task 67  
**Creates**: `src/renderer/components/ui/Skeleton.tsx`

---

## Phase 14: Keyboard Shortcuts (Tasks 70-73)

### Task 70: Cmd+S Save Shortcut [DONE]
**Dependencies**: Task 64  
**Creates**: `src/renderer/hooks/useKeyboardShortcuts.ts`

---

### Task 71: Cmd+N New Document Shortcut [DONE]
**Dependencies**: Task 70  

---

### Task 72: Cmd+K Command Palette Shortcut [DONE]
**Dependencies**: Task 71  

---

### Task 73: Shortcut Registration in App [DONE]
**Dependencies**: Task 72  
**Modifies**: `src/renderer/App.tsx`

---

## Phase 15: Search (Tasks 74-76)

### Task 74: Full-text Search Model [DONE]
**Dependencies**: Task 11  
**Creates**: `src/main/models/search.ts`

Search documents by title and block content using SQL LIKE.

---

### Task 75: Search UI Component [DONE]
**Dependencies**: Task 74  
**Creates**: `src/renderer/features/search/SearchBar.tsx`

---

### Task 76: Search Results Display [DONE]
**Dependencies**: Task 75  
**Creates**: `src/renderer/features/search/SearchResults.tsx`

---

## Phase 16: Builder Testing (Tasks 77-78)

### Task 77: Test Run Button in BuilderNode
**Dependencies**: Task 52  

---

### Task 78: Test Output Display
**Dependencies**: Task 77  

---

## Phase 17: LLM Settings UI (Tasks 79-80)

### Task 79: LLM Settings Page
**Dependencies**: Tasks 31, 36  
**Creates**: `src/renderer/features/settings/LLMSettings.tsx`

UI for configuring LLM provider, API key, base URL, model.

**Requirements**:
- Dropdown for provider (Ollama, Kimi, OpenAI, Custom)
- Auto-fill base URL and model from provider presets
- API key input (password field)
- Custom base URL + model for "Custom" provider
- Test Connection button
- Save button

**Acceptance Criteria**:
- Config persists via IPC
- Test connection works
- Provider presets auto-fill correctly

---

### Task 80: Settings Access from Sidebar
**Dependencies**: Task 79  
**Modifies**: `src/renderer/components/layout/Sidebar.tsx`

Gear icon in sidebar to open LLM settings.

---

## Phase 18: Theme (Tasks 81-84)

### Task 81: Dark Mode Toggle
**Dependencies**: Task 36  
**Creates**: `src/renderer/components/ui/ThemeToggle.tsx`

---

### Task 82: Theme Context + CSS Variables
**Dependencies**: Task 81  
**Creates**: `src/renderer/contexts/ThemeContext.tsx`

---

### Task 83: Block Hover Animations
**Dependencies**: Task 82  

---

### Task 84: Slash Palette Styling
**Dependencies**: Task 82  

---

## Phase 19: Distribution (Tasks 85-87)

### Task 85: electron-builder Config [DONE]
**Dependencies**: Task 84  
**Creates**: `electron-builder.yml`

No native modules to rebuild — pure JS/WASM build.

---

### Task 86: Build Scripts [DONE]
**Dependencies**: Task 85  
**Modifies**: `package.json`

---

### Task 87: Platform Installers (macOS, Windows, Linux) [DONE]
**Dependencies**: Task 86  

Build .dmg, .exe, .AppImage.

---

### Task 88: Fix Theme Toggle
**Dependencies**: Task 82  
**Modifies**: `src/renderer/components/ui/ThemeToggle.tsx`, `src/renderer/contexts/ThemeContext.tsx`

**Issue**: Theme toggle button exists but doesn't actually switch between light/dark modes.

**Requirements**:
- Fix theme state management in ThemeContext
- Ensure theme toggle button updates the theme
- Persist theme preference to localStorage
- Apply theme class to document root element
- Update Tailwind classes to respect theme

**Acceptance Criteria**:
- [ ] Clicking theme toggle switches between light and dark modes
- [ ] Theme preference persists after app restart
- [ ] All UI components update when theme changes
- [ ] Default theme matches system preference or defaults to dark

---

### Task 89: Inline Document Title Editing
**Dependencies**: Task 58  
**Modifies**: `src/renderer/features/documents/DocumentCard.tsx`, `src/renderer/features/editor/Editor.tsx`, `src/renderer/App.tsx`

**Issue**: Users cannot rename documents - there's no way to edit the title of a note after creation.

**Requirements**:
- Add inline editing to document titles in DocumentCard (click to edit)
- Add editable title field in editor header (when document is open)
- Auto-save title on blur or Enter key
- Validate title (non-empty, max length)
- Update document in database via IPC
- Refresh document list after rename

**Acceptance Criteria**:
- [ ] Clicking document title in sidebar allows inline editing
- [ ] Document title in editor header is editable
- [ ] Changes save automatically on blur/Enter
- [ ] Document list updates to show new title
- [ ] Empty titles show validation error

---

## Phase 20: Element System Database Schema (Tasks 90-95)

### Task 90: Database Schema - Element Types Table
**Dependencies**: Task 10  
**Creates**: `src/main/database/connection.ts` (add migration)

Add migration for element_types table:
```sql
CREATE TABLE element_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  schema TEXT NOT NULL,
  renderer_code TEXT NOT NULL,
  sandbox_mode TEXT DEFAULT 'none',
  fetch_enabled INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**Acceptance Criteria**:
- [ ] Migration runs successfully
- [ ] Built-in element types seeded (paragraph, heading, image, embed, etc.)

---

### Task 91: Database Schema - Custom Elements Table
**Dependencies**: Task 90  
**Creates**: Migration for custom_elements table

```sql
CREATE TABLE custom_elements (
  id TEXT PRIMARY KEY,
  element_type_id TEXT NOT NULL,
  document_id TEXT NOT NULL,
  properties TEXT NOT NULL,
  position_x INTEGER,
  position_y INTEGER,
  width INTEGER,
  height INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (element_type_id) REFERENCES element_types(id),
  FOREIGN KEY (document_id) REFERENCES documents(id)
);
```

**Acceptance Criteria**:
- [ ] Elements can be created and linked to documents
- [ ] Properties stored as JSON

---

### Task 92: Database Schema - Element Variations Table
**Dependencies**: Task 91  
**Creates**: Migration for element_variations table

```sql
CREATE TABLE element_variations (
  id TEXT PRIMARY KEY,
  element_id TEXT NOT NULL,
  code TEXT NOT NULL,
  prompt TEXT NOT NULL,
  properties TEXT NOT NULL,
  is_selected INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);
```

**Acceptance Criteria**:
- [ ] Multiple variations can be stored per element
- [ ] Can mark one as selected

---

### Task 93: Database Schema - Design Systems Table
**Dependencies**: Task 92  
**Creates**: Migration for design_systems table

```sql
CREATE TABLE design_systems (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  prompt TEXT NOT NULL,
  is_active INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**Acceptance Criteria**:
- [ ] Design system prompts can be stored
- [ ] Can mark one as active

---

### Task 94: Seed Built-in Element Types
**Dependencies**: Task 93  
**Creates**: `src/main/models/element-type.ts`

Create model with seed data for built-in elements:
- paragraph
- heading (h1-h6)
- code
- quote
- image
- embed (YouTube, etc.)
- list (bullet, numbered, checkbox)
- divider
- table
- callout

**Acceptance Criteria**:
- [ ] All built-in types registered on first run
- [ ] Each has proper schema and renderer

---

### Task 95: Element Type Model
**Dependencies**: Task 94  
**Creates**: `src/main/models/element-type.ts`

Implement CRUD for element types:
- getElementType(id)
- getElementTypeByName(name)
- getAllElementTypes()
- createCustomElementType()
- updateElementType()

**Acceptance Criteria**:
- [ ] Can query all element types
- [ ] Custom types can be created

---

## Phase 21: Element Registry & Rendering (Tasks 96-105)

### Task 96: Element Registry System
**Dependencies**: Task 95  
**Creates**: `src/renderer/features/elements/registry.ts`

Create registry pattern for element rendering:
```typescript
interface ElementRenderer {
  type: string;
  category: 'text' | 'media' | 'embed' | 'custom';
  schema: JSONSchema;
  render(props: ElementProps): React.ReactNode;
  sandbox?: 'none' | 'iframe' | 'vm';
  allowFetch?: boolean;
}

const elementRegistry = new Map<string, ElementRenderer>();
```

**Acceptance Criteria**:
- [ ] Built-in elements registered
- [ ] Custom elements can be added
- [ ] Renderer looks up by type

---

### Task 97: Built-in Element Renderers
**Dependencies**: Task 96  
**Creates**: `src/renderer/features/elements/renderers/*.tsx`

Implement React components for all built-in types:
- ParagraphRenderer
- HeadingRenderer
- CodeRenderer
- ImageRenderer
- EmbedRenderer
- ListRenderer
- TableRenderer
- CalloutRenderer

**Acceptance Criteria**:
- [ ] All built-in elements render correctly
- [ ] Follow design system styles

---

### Task 98: Element Renderer Hook
**Dependencies**: Task 97  
**Creates**: `src/renderer/hooks/useElementRenderer.ts`

Create hook that resolves element type to renderer:
```typescript
function useElementRenderer(elementTypeId: string) {
  const type = useSelector(state => state.elements.types[elementTypeId]);
  const renderer = useMemo(() => 
    elementRegistry.get(type.name), 
    [type]
  );
  return renderer;
}
```

**Acceptance Criteria**:
- [ ] Returns correct renderer for element type
- [ ] Handles unknown types gracefully

---

### Task 99: Document Element Loader
**Dependencies**: Task 98  
**Modifies**: Document loading to include custom elements

Update document model and IPC to load custom_elements alongside blocks:
- Query elements when loading document
- Include element properties in response
- Maintain order via position fields

**Acceptance Criteria**:
- [ ] Custom elements load with document
- [ ] Order preserved from database

---

### Task 100: Hybrid Document Renderer
**Dependencies**: Task 99  
**Modifies**: Editor component to support both TipTap and custom elements

Update Editor to render:
- TipTap for text-based blocks
- Custom element components for custom_elements

**Acceptance Criteria**:
- [ ] Standard blocks use TipTap
- [ ] Custom elements render via registry
- [ ] Seamless integration

---

### Task 101: Design System Prompt Extraction
**Dependencies**: Task 100  
**Creates**: `src/renderer/features/elements/designSystem.ts`

Extract current design tokens for AI generation:
```typescript
function extractDesignTokens(): string {
  // Extract colors, typography, spacing from Tailwind
  // Return formatted prompt for LLM
}
```

**Acceptance Criteria**:
- [ ] Extracts color palette
- [ ] Extracts typography system
- [ ] Extracts spacing conventions

---

### Task 102: Default Design System Prompt
**Dependencies**: Task 101  
**Modifies**: Seed data for default design system

Create comprehensive default prompt that AI uses:
- Design principles
- Color usage
- Typography rules
- Component patterns
- Accessibility guidelines

**Acceptance Criteria**:
- [ ] Stored in design_systems table
- [ ] Used as default for generation

---

### Task 103: IPC Handlers - Element Management
**Dependencies**: Task 102  
**Creates**: `src/main/ipc/elements.ts`

Register IPC handlers:
- get-element-types
- get-custom-elements (by document)
- create-custom-element
- update-custom-element
- delete-custom-element

**Acceptance Criteria**:
- [ ] All CRUD operations work via IPC

---

### Task 104: IPC Handlers - Design Systems
**Dependencies**: Task 103  
**Modifies**: `src/main/ipc/elements.ts`

Add handlers:
- get-design-systems
- set-active-design-system
- create-design-system

**Acceptance Criteria**:
- [ ] Can manage design systems
- [ ] Active system used for generation

---

### Task 105: Preload - Element API
**Dependencies**: Task 104  
**Modifies**: `src/preload/index.ts`

Expose element methods:
- getElementTypes()
- getCustomElements(documentId)
- createCustomElement(element)
- updateCustomElement(id, updates)
- deleteCustomElement(id)
- getDesignSystems()
- setActiveDesignSystem(id)

**Acceptance Criteria**:
- [ ] All methods callable from renderer

---

## Phase 22: AI Generation UI (Tasks 106-112)

### Task 106: Generation Dialog Component
**Dependencies**: Task 105  
**Creates**: `src/renderer/features/elements/generator/GenerationDialog.tsx`

Create modal dialog for AI generation:
- Text input for prompt
- Element type selector
- Generate button
- Loading state

**Acceptance Criteria**:
- [ ] Dialog opens from slash command
- [ ] Prompt input works
- [ ] Type selection works

---

### Task 107: Variation Selector UI
**Dependencies**: Task 106  
**Creates**: `src/renderer/features/elements/generator/VariationSelector.tsx`

Show multiple AI-generated variations:
- Tab interface (1, 2, 3...)
- Preview of each variation
- Select to use

**Acceptance Criteria**:
- [ ] Shows 3 variations by default
- [ ] Can switch between variations
- [ ] Selection works

---

### Task 108: Code View Panel
**Dependencies**: Task 107  
**Creates**: `src/renderer/features/elements/generator/CodeViewPanel.tsx`

Show generated code:
- Syntax highlighted code display
- Editable textarea
- Sandbox settings toggle (allow fetch)

**Acceptance Criteria**:
- [ ] Code is readable
- [ ] Can toggle fetch permission
- [ ] Edit works

---

### Task 109: Generation Service
**Dependencies**: Task 108  
**Creates**: `src/renderer/services/elementGenerator.ts`

Implement generation logic:
```typescript
async function generateElement(
  prompt: string,
  type: string,
  designSystem: DesignSystem
): Promise<ElementVariation[]> {
  // Call LLM with design system
  // Parse response
  // Return variations
}
```

**Acceptance Criteria**:
- [ ] Generates valid code
- [ ] Uses design system
- [ ] Returns multiple variations

---

### Task 110: Auto-Validation
**Dependencies**: Task 109  
**Modifies**: Generation service

Validate generated code:
- Syntax check
- Security scan (no dangerous APIs)
- Render test in sandbox

Retry up to 3 times on failure with error context.

**Acceptance Criteria**:
- [ ] Invalid code caught
- [ ] Auto-retry works
- [ ] Shows helpful errors

---

### Task 111: Slash Command - /generate
**Dependencies**: Task 110  
**Modifies**: Slash command palette

Add `/generate [type]` command:
- Opens generation dialog
- Pre-selects element type
- Passes context to generation service

**Acceptance Criteria**:
- [ ] Command appears in slash palette
- [ ] Opens generation dialog

---

### Task 112: Insert Generated Element
**Dependencies**: Task 111  
**Modifies**: Generation dialog

Insert selected variation into document:
- Create custom_element record
- Render in document
- Save to database

**Acceptance Criteria**:
- [ ] Element appears in document
- [ ] Persists after reload

---

## Phase 23: Iframe Sandboxing (Tasks 113-118)

### Task 113: Iframe Renderer Component
**Dependencies**: Task 112  
**Creates**: `src/renderer/features/elements/renderers/SandboxedElement.tsx`

Create secure iframe wrapper:
```typescript
function SandboxedElement({
  code,
  allowFetch,
  documentId,
  elementId
}: Props) {
  const src = useElementRenderUrl(elementId);
  
  return (
    <iframe
      src={src}
      sandbox={allowFetch 
        ? "allow-scripts allow-same-origin allow-fetch"
        : "allow-scripts"}
      className="w-full"
    />
  );
}
```

**Acceptance Criteria**:
- [ ] Iframe renders
- [ ] Sandbox restrictions applied
- [ ] Allow fetch toggle works

---

### Task 114: Element Render Endpoint
**Dependencies**: Task 113  
**Creates**: `src/main/ipc/elements.ts` (add endpoint)

Serve element HTML for iframe:
- Inject design system CSS
- Include element code
- Setup postMessage bridge

**Acceptance Criteria**:
- [ ] Endpoint returns valid HTML
- [ ] CSS injected correctly

---

### Task 115: PostMessage Bridge
**Dependencies**: Task 114  
**Creates**: `src/renderer/features/elements/bridge.ts`

Implement bidirectional communication:
- App -> Iframe: init, update, style changes
- Iframe -> App: events, property changes

```typescript
interface ElementMessage {
  type: 'init' | 'update' | 'event' | 'error';
  payload: unknown;
}
```

**Acceptance Criteria**:
- [ ] Messages sent from app to iframe
- [ ] Messages received from iframe
- [ ] Events handled correctly

---

### Task 116: Element Context API
**Dependencies**: Task 115  
**Modifies**: Iframe bridge to expose context

Expose to custom elements:
- document (id, title, properties)
- element (id, properties, setProperty)
- llm (for self-improvement)
- fetch (if enabled)
- storage (element-specific)

**Acceptance Criteria**:
- [ ] Context available in iframe
- [ ] Elements can access document data

---

### Task 117: Fetch Proxy for Elements
**Dependencies**: Task 116  
**Modifies**: Main process to handle element fetch requests

Route fetch requests through main process:
- Validate URLs (same-origin or whitelisted)
- Apply rate limiting
- Return responses to iframe

**Acceptance Criteria**:
- [ ] Elements can fetch when enabled
- [ ] URLs validated
- [ ] Rate limited

---

### Task 118: Element Storage API
**Dependencies**: Task 117  
**Creates**: Storage for element-specific data

Allow elements to persist data:
- get(key), set(key, value)
- Stored in SQLite
- Scoped to element_id

**Acceptance Criteria**:
- [ ] Elements can store data
- [ ] Data persists across sessions

---

## Phase 24: Element Iteration & Refinement (Tasks 119-124)

### Task 119: Variation Storage
**Dependencies**: Task 118  
**Modifies**: Element saving to store variations

When generating, store all variations:
- Save each to element_variations
- Mark selected as active
- Keep history for undo

**Acceptance Criteria**:
- [ ] All variations saved
- [ ] Can switch between them

---

### Task 120: Iteration UI
**Dependencies**: Task 119  
**Creates**: `src/renderer/features/elements/components/ElementToolbar.tsx`

Add toolbar to elements:
- Regenerate button
- View variations
- Edit code
- Settings

**Acceptance Criteria**:
- [ ] Toolbar appears on hover
- [ ] All actions work

---

### Task 121: Code Editor Integration
**Dependencies**: Task 120  
**Modifies**: Code view panel

Make code editable:
- Monaco or CodeMirror editor
- Syntax highlighting
- Auto-save on change

**Acceptance Criteria**:
- [ ] Code is editable
- [ ] Changes reflect in preview

---

### Task 122: Self-Improvement API
**Dependencies**: Task 121  
**Creates**: Element can call LLM to improve itself

Add to element context:
```typescript
element.improve(prompt: string): Promise<string>
```

Uses current code + prompt to regenerate.

**Acceptance Criteria**:
- [ ] Elements can improve themselves
- [ ] Changes saved

---

### Task 123: Error Boundary & Recovery
**Dependencies**: Task 122  
**Creates**: Error handling for broken elements

Wrap elements in error boundary:
- Catch render errors
- Show error UI with "Regenerate" button
- Log error for debugging

**Acceptance Criteria**:
- [ ] Broken elements don't crash app
- [ ] User can regenerate

---

### Task 124: Design System Editor
**Dependencies**: Task 123  
**Creates**: `src/renderer/features/settings/DesignSystemEditor.tsx`

UI to create/edit design systems:
- Prompt editor
- Preview
- Set as active

**Acceptance Criteria**:
- [ ] Can create custom design system
- [ ] Used for generation

---

## Phase 25: Integration & Polish (Tasks 125-130)

### Task 125: Element Properties Panel
**Dependencies**: Task 124  
**Creates**: Side panel to edit element properties

Show when element selected:
- Property inputs based on schema
- Real-time preview update

**Acceptance Criteria**:
- [ ] Properties editable
- [ ] Changes reflect immediately

---

### Task 126: Drag & Drop Reordering
**Dependencies**: Task 125  
**Creates**: Reorder elements within document

Allow drag to reorder:
- Visual feedback
- Database update on drop

**Acceptance Criteria**:
- [ ] Elements can be reordered
- [ ] Order persists

---

### Task 127: Element Templates
**Dependencies**: Task 126  
**Creates**: Save/load element templates

Save element as template:
- Store in element_types
- Available in /generate

**Acceptance Criteria**:
- [ ] Can save as template
- [ ] Templates appear in generation

---

### Task 128: Keyboard Shortcuts for Elements
**Dependencies**: Task 127  
**Modifies**: Keyboard shortcuts

Add:
- Ctrl+Enter: Generate element
- Ctrl+Shift+U: Show code
- Arrow keys: Navigate elements

**Acceptance Criteria**:
- [ ] Shortcuts work
- [ ] Don't conflict with existing

---

### Task 129: Performance Optimization
**Dependencies**: Task 128  
**Modifies**: Element rendering

Optimize:
- Lazy load iframes
- Virtualize long lists
- Debounce property updates

**Acceptance Criteria**:
- [ ] Smooth performance
- [ ] No jank with many elements

---

### Task 130: Testing & Bug Fixes
**Dependencies**: Task 129  
**Modifies**: Various

Comprehensive testing:
- Unit tests for models
- Integration tests for IPC
- E2E tests for generation flow

**Acceptance Criteria**:
- [ ] Tests pass
- [ ] Known bugs fixed

---

## Dependency Graph Summary (Updated)

```
Phase 1:  1 → 2 → 3 → 4 → 5 → 6
Phase 2:  7 → 8 → 9 → 10 → 11 → 12 → 13
Phase 2b: 14 (parallel with 7-13)
Phase 3:  15 → 16 → 17 → 18 → 19 → 20
Phase 4:  21 → 22 → 23 → 24 → 25 → 26 → 27 → 28
Phase 5:  29 → 30 → 31
Phase 6:  32 → 33
Phase 7:  34 → 35 → 36 → 37 → 38
Phase 8:  40 → 41 → 42-45 (parallel) → 46
Phase 9:  47 → 48 → 49 → 50
Phase 10: 51 → 52 → 53 → 54 → 55 → 56
Phase 11: 57 → 58 → 59 → 60 → 61 → 62 → 63
Phase 12: 64 → 65 → 66
Phase 13: 67 → 68 → 69
Phase 14: 70 → 71 → 72 → 73
Phase 15: 74 → 75 → 76
Phase 16: 77 → 78
Phase 17: 79 → 80
Phase 18: 81 → 82 → 83 → 84
Phase 19: 85 → 86 → 87
Phase 20: 90 → 91 → 92 → 93 → 94 → 95
Phase 21: 96 → 97 → 98 → 99 → 100 → 101 → 102 → 103 → 104 → 105
Phase 22: 106 → 107 → 108 → 109 → 110 → 111 → 112
Phase 23: 113 → 114 → 115 → 116 → 117 → 118
Phase 24: 119 → 120 → 121 → 122 → 123 → 124
Phase 25: 125 → 126 → 127 → 128 → 129 → 130

Cross-phase dependencies:
- Phase 3 requires Phase 2
- Phase 4 requires Task 14
- Phase 6 requires Phases 3, 4, 5
- Phase 7 requires Phase 6
- Phase 8 requires Phase 7
- Phases 9+ require Phase 8
- Phase 20 requires Phase 19 completion
- Phase 21 requires Phase 20
- Phase 22 requires Phase 21
- Phase 23 requires Phase 22
- Phase 24 requires Phase 23
- Phase 25 requires Phase 24
```

---

```
Phase 1:  1 → 2 → 3 → 4 → 5 → 6
Phase 2:  7 → 8 → 9 → 10 → 11 → 12 → 13
Phase 2b: 14 (parallel with 7-13)
Phase 3:  15 → 16 → 17 → 18 → 19 → 20
Phase 4:  21 → 22 → 23 → 24 → 25 → 26 → 27 → 28
Phase 5:  29 → 30 → 31
Phase 6:  32 → 33
Phase 7:  34 → 35 → 36 → 37 → 38
Phase 8:  40 → 41 → 42-45 (parallel) → 46
Phase 9:  47 → 48 → 49 → 50
Phase 10: 51 → 52 → 53 → 54 → 55 → 56
Phase 11: 57 → 58 → 59 → 60 → 61 → 62 → 63
Phase 12: 64 → 65 → 66
Phase 13: 67 → 68 → 69
Phase 14: 70 → 71 → 72 → 73
Phase 15: 74 → 75 → 76
Phase 16: 77 → 78
Phase 17: 79 → 80
Phase 18: 81 → 82 → 83 → 84
Phase 19: 85 → 86 → 87

Cross-phase dependencies:
- Phase 3 requires Phase 2
- Phase 4 requires Task 14
- Phase 6 requires Phases 3, 4, 5
- Phase 7 requires Phase 6
- Phase 8 requires Phase 7
- Phases 9+ require Phase 8
```

## Parallel Execution Opportunities

These task groups can run simultaneously:
- **Tasks 14 + 7-13**: Types and database layer
- **Tasks 29-31 + 15-20**: LLM client and document IPC
- **Tasks 42-45**: TipTap node styling (all independent)
- **Tasks 57-59**: Layout components
- **Tasks 70-72**: Keyboard shortcuts
- **Task 87**: All three platform builds (macOS/Windows/Linux)

---

## Notes for Agents

- **No native modules**: Everything is pure JS/WASM. `npm install` should never require Python or node-gyp.
- **sql.js specifics**: Uses `db.run()` for writes, `db.exec()` for reads. Parameters via `[value]` arrays. Persist with `db.export()`.
- **vm module**: Not a true security sandbox. Sufficient for user-authored scripts on their own machine.
- **LLM calls are async**: User scripts can use `await context.llm(prompt)`. The VM runs in async mode.
- Each task should be testable independently
- Follow existing patterns once established
- See AGENTS.md for git worktree workflow

---

## Phase 26: BlockNote Migration (Tasks 131-135)

### Task 131: BlockNote Installation & Basic Setup
**Dependencies**: Task 100
**Files**: `src/renderer/features/editor/Editor.tsx`, `package.json`

Replace vanilla TipTap with BlockNote for native Notion-style blocks.
- Install `@blocknote/core`, `@blocknote/react`, `@blocknote/mantine`
- Replace `useEditor` with `useCreateBlockNote`
- Update document saving logic to handle BlockNote's JSON array format instead of raw HTML.

**Acceptance Criteria**:
- [ ] Editor renders using `BlockNoteView`
- [ ] Document saves and loads JSON blocks correctly
- [ ] Slash command palette triggers natively

### Task 132: Migrate Custom Elements to BlockNote
**Dependencies**: Task 131
**Files**: `src/renderer/features/elements/renderers/index.tsx`

Convert existing vanilla React renderers to BlockNote custom blocks using `createReactBlockSpec`.
- Migrate `CustomElementRenderer`, `RSSRenderer`, `WeatherRenderer`, `ClockRenderer`, `TimerRenderer`.
- Register them in the BlockNote schema.

**Acceptance Criteria**:
- [ ] Elements render inside BlockNote
- [ ] Elements can be dragged and dropped using native handles

### Task 133: Element Configuration UI
**Dependencies**: Task 132
**Files**: `src/renderer/features/elements/renderers/*`

Add setup UI for elements that require configuration before rendering.
- Add `isConfigured` boolean to block schemas.
- If `false`, show input UI (e.g., input for RSS URL, input for Timer duration).
- If `true`, show the actual element.

**Acceptance Criteria**:
- [ ] Inserting a Timer prompts for duration before starting
- [ ] Inserting RSS prompts for URL before fetching

### Task 134: BlockNote Slash Menu Integration
**Dependencies**: Task 131
**Files**: `src/renderer/features/editor/Editor.tsx`

Integrate custom commands into BlockNote's native slash menu.
- Add `/generate` (triggers inline AI generation).
- Add `/insert` (opens element gallery).
- Add user-defined slash commands from the database.

**Acceptance Criteria**:
- [ ] Typing `/` shows built-in and custom commands
- [ ] `/generate` creates an element block successfully

### Task 135: AI Iteration Context Menu
**Dependencies**: Task 134
**Files**: `src/renderer/features/editor/Editor.tsx`

Add AI iteration to BlockNote's native block side-menu.
- Extend the native drag-handle menu to include an "Edit with AI" button.
- Clicking opens a chat UI next to the block to iterate on its code/properties.

**Acceptance Criteria**:
- [ ] "Edit with AI" visible in block menu
- [ ] Opens chat interface scoped to that specific block

### Gemini CLI Auth Integration

Research: https://github.com/jenslys/opencode-gemini-auth

This plugin enables OAuth with Google accounts to use Gemini quotas directly.
Could potentially be imported as a library rather than reimplementing OAuth flow.

**Implementation options:**
1. Import as npm dependency (check licensing)
2. Reimplement OAuth2 flow using `google-auth-library`
3. Use service account with Vertex AI (more enterprise)

### Custom Elements (RSS, Weather, etc.)

Create element types that fetch data:
- RSS Feed element
- Weather widget
- News ticker
- Stock prices

**Implementation approaches:**
1. Element renderer calls fetch directly (iframe sandbox)
2. MCP tools for data fetching
3. Pre-generated content via LLM

### MCP Enhancements

Expand MCP tool registry:
- RSS parser
- Weather API
- News API
- Calculator
- Unit converter

**Reference:** https://modelcontextprotocol.io

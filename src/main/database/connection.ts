import initSqlJs, { Database } from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { is } from '@electron-toolkit/utils'

let db: Database | null = null
let persistTimeout: ReturnType<typeof setTimeout> | null = null
let dbPath: string = ''

const MIGRATIONS = [
  // 001: documents
  `CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);`,

  // 002: blocks
  `CREATE TABLE IF NOT EXISTS blocks (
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
  CREATE INDEX IF NOT EXISTS idx_blocks_type ON blocks(type);`,

  // 003: user_commands
  `CREATE TABLE IF NOT EXISTS user_commands (
    id TEXT PRIMARY KEY,
    trigger_name TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    script_payload TEXT NOT NULL,
    returns_ui INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_commands_trigger ON user_commands(trigger_name);`,

  // 004: settings
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );`,

  // 005: schema_version tracking
  `CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY
  );`,

  // 006: Add deleted_at to documents for soft delete
  `ALTER TABLE documents ADD COLUMN deleted_at INTEGER;`,

  // 007: element_types - stores available element type definitions
  `CREATE TABLE IF NOT EXISTS element_types (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    schema TEXT NOT NULL,
    renderer_code TEXT NOT NULL,
    sandbox_mode TEXT DEFAULT 'none',
    fetch_enabled INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_element_types_name ON element_types(name);
  CREATE INDEX IF NOT EXISTS idx_element_types_category ON element_types(category);`,

  // 008: custom_elements - element instances in documents
  `CREATE TABLE IF NOT EXISTS custom_elements (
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
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_custom_elements_document ON custom_elements(document_id);
  CREATE INDEX IF NOT EXISTS idx_custom_elements_type ON custom_elements(element_type_id);`,

  // 009: element_variations - AI-generated variations of elements
  `CREATE TABLE IF NOT EXISTS element_variations (
    id TEXT PRIMARY KEY,
    element_id TEXT NOT NULL,
    code TEXT NOT NULL,
    prompt TEXT NOT NULL,
    properties TEXT NOT NULL,
    is_selected INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (element_id) REFERENCES custom_elements(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_element_variations_element ON element_variations(element_id);`,

  // 010: design_systems - AI design prompts
  `CREATE TABLE IF NOT EXISTS design_systems (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    prompt TEXT NOT NULL,
    is_active INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_design_systems_active ON design_systems(is_active);`,

  // 011: document_versions - simple version history
  `CREATE TABLE IF NOT EXISTS document_versions (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_document_versions_document ON document_versions(document_id);`,

  // 012: Add spatial coordinates to blocks
  `ALTER TABLE blocks ADD COLUMN x INTEGER DEFAULT 0;
   ALTER TABLE blocks ADD COLUMN y INTEGER DEFAULT 0;
   ALTER TABLE blocks ADD COLUMN w INTEGER DEFAULT 12;
   ALTER TABLE blocks ADD COLUMN h INTEGER DEFAULT 2;`
]

export async function initDatabase(): Promise<void> {
  // Configure sql.js to find the WASM binary in production builds
  const sqlJsPath = is.dev
    ? join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm')
    : join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm')

  const SQL = await initSqlJs({
    locateFile: () => sqlJsPath
  })

  const userDataPath = app.getPath('userData')
  mkdirSync(userDataPath, { recursive: true })
  dbPath = join(userDataPath, 'morph.db')

  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;')

  // Run migrations
  runMigrations()

  // Initial persist
  persistDatabase()
}

function runMigrations(): void {
  if (!db) return

  // Get current version
  let currentVersion = 0
  try {
    const result = db.exec('SELECT MAX(version) as v FROM schema_version')
    if (result.length > 0 && result[0].values.length > 0 && result[0].values[0][0] !== null) {
      currentVersion = result[0].values[0][0] as number
    }
  } catch {
    // Table doesn't exist yet, run all migrations
  }

  for (let i = currentVersion; i < MIGRATIONS.length; i++) {
    const statements = MIGRATIONS[i].split(';').filter((s) => s.trim().length > 0)
    for (const statement of statements) {
      db.run(statement + ';')
    }
    // Only record version if schema_version table exists (after migration 4)
    if (i >= 4 || currentVersion > 0) {
      try {
        db.run('INSERT OR REPLACE INTO schema_version (version) VALUES (?)', [i + 1])
      } catch {
        // schema_version table not created yet
      }
    }
  }

  // Record final version
  try {
    db.run('INSERT OR REPLACE INTO schema_version (version) VALUES (?)', [MIGRATIONS.length])
  } catch {
    // ignore if table doesn't exist
  }

  persistDatabase()
}

export function getDatabase(): Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

export function persistDatabase(): void {
  if (!db || !dbPath) return

  // Debounce disk writes to avoid excessive I/O
  if (persistTimeout) {
    clearTimeout(persistTimeout)
  }

  persistTimeout = setTimeout(() => {
    if (!db || !dbPath) return
    const data = db.export()
    const buffer = Buffer.from(data)
    writeFileSync(dbPath, buffer)
  }, 100)
}

export function persistDatabaseSync(): void {
  if (!db || !dbPath) return
  if (persistTimeout) {
    clearTimeout(persistTimeout)
    persistTimeout = null
  }
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(dbPath, buffer)
}

export function closeDatabase(): void {
  if (persistTimeout) {
    clearTimeout(persistTimeout)
    persistTimeout = null
  }

  if (db && dbPath) {
    // Final sync persist before closing
    const data = db.export()
    const buffer = Buffer.from(data)
    writeFileSync(dbPath, buffer)
    db.close()
    db = null
  }
}

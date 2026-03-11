import { getDatabase, persistDatabase } from '../database/connection'

export function getSetting(key: string): string | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT value FROM settings WHERE key = ?')
  stmt.bind([key])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return row.value as string
  }

  stmt.free()
  return null
}

export function setSetting(key: string, value: string): void {
  const db = getDatabase()
  db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value])
  persistDatabase()
}

export function deleteSetting(key: string): void {
  const db = getDatabase()
  db.run('DELETE FROM settings WHERE key = ?', [key])
  persistDatabase()
}

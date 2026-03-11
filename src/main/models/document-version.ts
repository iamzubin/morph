import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase, persistDatabaseSync } from '../database/connection'

export interface DocumentVersion {
  id: string
  document_id: string
  title: string
  content: string
  created_at: number
}

export function getVersionsByDocument(documentId: string): DocumentVersion[] {
  const db = getDatabase()
  const results = db.exec(
    'SELECT * FROM document_versions WHERE document_id = ? ORDER BY created_at DESC LIMIT 20',
    [documentId]
  )

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      document_id: obj.document_id as string,
      title: obj.title as string,
      content: obj.content as string,
      created_at: obj.created_at as number
    }
  })
}

export function getVersion(id: string): DocumentVersion | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM document_versions WHERE id = ?')
  stmt.bind([id])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      document_id: row.document_id as string,
      title: row.title as string,
      content: row.content as string,
      created_at: row.created_at as number
    }
  }

  stmt.free()
  return null
}

export function createVersion(
  documentId: string,
  title: string,
  content: string
): DocumentVersion {
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)

  db.run(
    'INSERT INTO document_versions (id, document_id, title, content, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, documentId, title, content, now]
  )

  persistDatabaseSync()

  return {
    id,
    document_id: documentId,
    title,
    content,
    created_at: now
  }
}

export function deleteVersion(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM document_versions WHERE id = ?', [id])
  persistDatabase()
}

export function pruneOldVersions(documentId: string, keepCount: number = 20): void {
  const db = getDatabase()
  const results = db.exec(
    `SELECT id FROM document_versions WHERE document_id = ? ORDER BY created_at DESC LIMIT -1 OFFSET ?`,
    [documentId, keepCount]
  )

  if (results.length > 0 && results[0].values.length > 0) {
    const idsToDelete = results[0].values.map(row => row[0] as string)
    for (const id of idsToDelete) {
      db.run('DELETE FROM document_versions WHERE id = ?', [id])
    }
    persistDatabase()
  }
}

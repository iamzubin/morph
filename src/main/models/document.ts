import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase, persistDatabaseSync } from '../database/connection'
import type { Document, DocumentSummary } from '../../shared/types'

export function getDocument(id: string): Document | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM documents WHERE id = ? AND deleted_at IS NULL')
  stmt.bind([id])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      title: row.title as string,
      created_at: row.created_at as number,
      updated_at: row.updated_at as number
    }
  }

  stmt.free()
  return null
}

export function getAllDocuments(includeDeleted = false): DocumentSummary[] {
  const db = getDatabase()
  
  let query = `
    SELECT
      d.id, d.title, d.updated_at,
      COUNT(b.id) as block_count
    FROM documents d
    LEFT JOIN blocks b ON b.document_id = d.id
  `
  
  if (!includeDeleted) {
    query += ' WHERE d.deleted_at IS NULL'
  }
  
  query += ' GROUP BY d.id ORDER BY d.updated_at DESC'
  
  const results = db.exec(query)

  if (results.length === 0) return []

  return results[0].values.map((row) => ({
    id: row[0] as string,
    title: row[1] as string,
    updated_at: row[2] as number,
    block_count: row[3] as number
  }))
}

export function getDeletedDocuments(): DocumentSummary[] {
  const db = getDatabase()
  const results = db.exec(`
    SELECT
      d.id, d.title, d.updated_at,
      COUNT(b.id) as block_count
    FROM documents d
    LEFT JOIN blocks b ON b.document_id = d.id
    WHERE d.deleted_at IS NOT NULL
    GROUP BY d.id
    ORDER BY d.deleted_at DESC
  `)

  if (results.length === 0) return []

  return results[0].values.map((row) => ({
    id: row[0] as string,
    title: row[1] as string,
    updated_at: row[2] as number,
    block_count: row[3] as number
  }))
}

export function createDocument(title?: string): Document {
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)
  const docTitle = title || 'Untitled'

  db.run('INSERT INTO documents (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    docTitle,
    now,
    now
  ])

  persistDatabaseSync()

  return {
    id,
    title: docTitle,
    created_at: now,
    updated_at: now
  }
}

export function updateDocument(id: string, updates: Partial<Document>): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  const fields: string[] = []
  const values: (string | number)[] = []

  if (updates.title !== undefined) {
    fields.push('title = ?')
    values.push(updates.title)
  }

  fields.push('updated_at = ?')
  values.push(now)
  values.push(id)

  db.run(`UPDATE documents SET ${fields.join(', ')} WHERE id = ? AND deleted_at IS NULL`, values)
  persistDatabase()
}

export function softDeleteDocument(id: string): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  db.run('UPDATE documents SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL', [now, id])
  persistDatabase()
}

export function restoreDocument(id: string): void {
  const db = getDatabase()
  db.run('UPDATE documents SET deleted_at = NULL WHERE id = ?', [id])
  persistDatabase()
}

export function permanentlyDeleteDocument(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM documents WHERE id = ?', [id])
  persistDatabase()
}

export function emptyTrash(): void {
  const db = getDatabase()
  db.run('DELETE FROM documents WHERE deleted_at IS NOT NULL')
  persistDatabase()
}

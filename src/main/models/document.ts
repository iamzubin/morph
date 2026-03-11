import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase, persistDatabaseSync } from '../database/connection'
import type { Document, DocumentSummary } from '../../shared/types'

export function getDocument(id: string): Document | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM documents WHERE id = ?')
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

export function getAllDocuments(): DocumentSummary[] {
  const db = getDatabase()
  const results = db.exec(`
    SELECT
      d.id, d.title, d.updated_at,
      COUNT(b.id) as block_count
    FROM documents d
    LEFT JOIN blocks b ON b.document_id = d.id
    GROUP BY d.id
    ORDER BY d.updated_at DESC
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

  db.run(`UPDATE documents SET ${fields.join(', ')} WHERE id = ?`, values)
  persistDatabase()
}

export function deleteDocument(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM documents WHERE id = ?', [id])
  persistDatabase()
}

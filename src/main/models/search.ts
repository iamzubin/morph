import { getDatabase } from '../database/connection'

export interface SearchResult {
  documentId: string
  title: string
  snippet: string
  updatedAt: number
}

/**
 * Search documents by title and block content using SQL LIKE.
 * Returns matching documents with a text snippet from the first matching block.
 */
export function searchDocuments(query: string): SearchResult[] {
  const db = getDatabase()
  const trimmed = query.trim()

  if (trimmed.length === 0) return []

  const pattern = `%${trimmed}%`

  // Search titles first
  const titleResults = db.exec(
    `SELECT id, title, updated_at FROM documents
     WHERE title LIKE ?
     ORDER BY updated_at DESC
     LIMIT 20`,
    [pattern]
  )

  // Search block content
  const blockResults = db.exec(
    `SELECT DISTINCT d.id, d.title, d.updated_at, b.content
     FROM blocks b
     JOIN documents d ON d.id = b.document_id
     WHERE b.content LIKE ?
     ORDER BY d.updated_at DESC
     LIMIT 20`,
    [pattern]
  )

  const seen = new Set<string>()
  const results: SearchResult[] = []

  // Add title matches
  if (titleResults.length > 0) {
    for (const row of titleResults[0].values) {
      const docId = row[0] as string
      if (!seen.has(docId)) {
        seen.add(docId)
        results.push({
          documentId: docId,
          title: row[1] as string,
          snippet: 'Title match',
          updatedAt: row[2] as number
        })
      }
    }
  }

  // Add block content matches
  if (blockResults.length > 0) {
    for (const row of blockResults[0].values) {
      const docId = row[0] as string
      if (!seen.has(docId)) {
        seen.add(docId)
        // Try to extract a snippet from the block content JSON
        let snippet = ''
        try {
          const content = JSON.parse(row[3] as string)
          snippet = content.text || JSON.stringify(content).substring(0, 100)
        } catch {
          snippet = String(row[3]).substring(0, 100)
        }
        results.push({
          documentId: docId,
          title: row[1] as string,
          snippet,
          updatedAt: row[2] as number
        })
      }
    }
  }

  return results
}

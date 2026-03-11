import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase } from '../database/connection'
import type { Block, BlockContent } from '../../shared/types'

export function getBlocksByDocument(documentId: string): Block[] {
  const db = getDatabase()
  const results = db.exec(
    'SELECT * FROM blocks WHERE document_id = ? ORDER BY order_index ASC',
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
      type: obj.type as Block['type'],
      content: JSON.parse(obj.content as string) as BlockContent,
      order_index: obj.order_index as number,
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

export function saveBlocks(documentId: string, blocks: Block[]): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)

  // Delete existing blocks for this document, then re-insert
  // This is simpler and safer than upsert logic for ordered content
  db.run('DELETE FROM blocks WHERE document_id = ?', [documentId])

  const stmt = db.prepare(
    `INSERT INTO blocks (id, document_id, type, content, order_index, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    const id = block.id || uuidv4()
    const createdAt = block.created_at || now

    stmt.run([
      id,
      documentId,
      block.type,
      JSON.stringify(block.content),
      i,
      createdAt,
      now
    ])
  }

  stmt.free()

  // Update document updated_at
  db.run('UPDATE documents SET updated_at = ? WHERE id = ?', [now, documentId])

  persistDatabase()
}

export function deleteBlock(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM blocks WHERE id = ?', [id])
  persistDatabase()
}

export function deleteBlocksByDocument(documentId: string): void {
  const db = getDatabase()
  db.run('DELETE FROM blocks WHERE document_id = ?', [documentId])
  persistDatabase()
}

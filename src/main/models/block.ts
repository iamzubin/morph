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
      x: obj.x as number,
      y: obj.y as number,
      w: obj.w as number,
      h: obj.h as number,
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

export function saveBlocks(document_id: string, blocks: Block[]): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)

  db.run('BEGIN TRANSACTION')

  try {
    const existingIds: string[] = []
    const results = db.exec('SELECT id FROM blocks WHERE document_id = ?', [document_id])
    if (results.length > 0) {
      results[0].values.forEach(v => existingIds.push(v[0] as string))
    }

    const currentIds = new Set(blocks.map(b => b.id).filter(Boolean))
    const idsToDelete = existingIds.filter(id => !currentIds.has(id))

    if (idsToDelete.length > 0) {
      const placeholders = idsToDelete.map(() => '?').join(',')
      db.run(`DELETE FROM blocks WHERE id IN (${placeholders})`, idsToDelete)
    }

    const stmt = db.prepare(
      `INSERT OR REPLACE INTO blocks (id, document_id, type, content, order_index, x, y, w, h, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i]
      const id = block.id || uuidv4()
      const createdAt = block.created_at || now

      stmt.run([
        id,
        document_id,
        block.type,
        JSON.stringify(block.content),
        i,
        block.x || 0,
        block.y || 0,
        block.w || 12,
        block.h || 2,
        createdAt,
        now
      ])
    }

    stmt.free()
    
    db.run('UPDATE documents SET updated_at = ? WHERE id = ?', [now, document_id])

    db.run('COMMIT')
    persistDatabase()
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }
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

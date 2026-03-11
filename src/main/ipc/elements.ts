import { ipcMain } from 'electron'
import {
  getAllElementTypes,
  getElementType,
  getElementTypeByName,
  createElementType,
  updateElementType,
  seedElementTypes,
  seedDesignSystems,
  getAllDesignSystems,
  getActiveDesignSystem,
  setActiveDesignSystem,
  createDesignSystem
} from '../models/element-type'
import type { CustomElement, ElementVariation } from '../../shared/types'

export function registerElementHandlers(): void {
  // Seed on first run
  seedElementTypes()
  seedDesignSystems()

  ipcMain.handle('get-element-types', async () => {
    return getAllElementTypes()
  })

  ipcMain.handle('get-element-type', async (_event, id: string) => {
    return getElementType(id)
  })

  ipcMain.handle('get-element-type-by-name', async (_event, name: string) => {
    return getElementTypeByName(name)
  })

  ipcMain.handle('create-element-type', async (_event, element) => {
    return createElementType(element)
  })

  ipcMain.handle('update-element-type', async (_event, id: string, updates) => {
    updateElementType(id, updates)
  })

  ipcMain.handle('get-custom-elements', async (_event, documentId: string) => {
    return getCustomElements(documentId)
  })

  ipcMain.handle('create-custom-element', async (_event, element) => {
    return createCustomElement(element)
  })

  ipcMain.handle('update-custom-element', async (_event, id: string, updates) => {
    updateCustomElement(id, updates)
  })

  ipcMain.handle('delete-custom-element', async (_event, id: string) => {
    deleteCustomElement(id)
  })

  ipcMain.handle('get-element-variations', async (_event, elementId: string) => {
    return getElementVariations(elementId)
  })

  ipcMain.handle('select-element-variation', async (_event, elementId: string, variationId: string) => {
    selectElementVariation(elementId, variationId)
  })

  ipcMain.handle('get-design-systems', async () => {
    return getAllDesignSystems()
  })

  ipcMain.handle('get-active-design-system', async () => {
    return getActiveDesignSystem()
  })

  ipcMain.handle('set-active-design-system', async (_event, id: string) => {
    setActiveDesignSystem(id)
  })

  ipcMain.handle('create-design-system', async (_event, system) => {
    return createDesignSystem(system)
  })
}

// Custom Element functions
function getCustomElements(documentId: string): CustomElement[] {
  const { getDatabase } = require('../database/connection')
  const db = getDatabase()
  const results = db.exec(
    'SELECT * FROM custom_elements WHERE document_id = ? ORDER BY position_y, position_x',
    [documentId]
  )

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row: unknown[]) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col: string, i: number) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      element_type_id: obj.element_type_id as string,
      document_id: obj.document_id as string,
      properties: JSON.parse(obj.properties as string),
      position_x: obj.position_x as number | undefined,
      position_y: obj.position_y as number | undefined,
      width: obj.width as number | undefined,
      height: obj.height as number | undefined,
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

function createCustomElement(
  element: Omit<CustomElement, 'id' | 'created_at' | 'updated_at'>
): CustomElement {
  const { getDatabase, persistDatabaseSync } = require('../database/connection')
  const { v4: uuidv4 } = require('uuid')
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)

  db.run(
    `INSERT INTO custom_elements (id, element_type_id, document_id, properties, position_x, position_y, width, height, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      element.element_type_id,
      element.document_id,
      JSON.stringify(element.properties),
      element.position_x || null,
      element.position_y || null,
      element.width || null,
      element.height || null,
      now,
      now
    ]
  )

  persistDatabaseSync()

  return {
    id,
    ...element,
    created_at: now,
    updated_at: now
  }
}

function updateCustomElement(id: string, updates: Partial<CustomElement>): void {
  const { getDatabase, persistDatabase } = require('../database/connection')
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  const fields: string[] = []
  const values: (string | number | null)[] = []

  if (updates.properties !== undefined) {
    fields.push('properties = ?')
    values.push(JSON.stringify(updates.properties))
  }
  if (updates.position_x !== undefined) {
    fields.push('position_x = ?')
    values.push(updates.position_x)
  }
  if (updates.position_y !== undefined) {
    fields.push('position_y = ?')
    values.push(updates.position_y)
  }
  if (updates.width !== undefined) {
    fields.push('width = ?')
    values.push(updates.width)
  }
  if (updates.height !== undefined) {
    fields.push('height = ?')
    values.push(updates.height)
  }

  fields.push('updated_at = ?')
  values.push(now)
  values.push(id)

  db.run(`UPDATE custom_elements SET ${fields.join(', ')} WHERE id = ?`, values)
  persistDatabase()
}

function deleteCustomElement(id: string): void {
  const { getDatabase, persistDatabase } = require('../database/connection')
  const db = getDatabase()
  db.run('DELETE FROM custom_elements WHERE id = ?', [id])
  persistDatabase()
}

function getElementVariations(elementId: string): ElementVariation[] {
  const { getDatabase } = require('../database/connection')
  const db = getDatabase()
  const results = db.exec(
    'SELECT * FROM element_variations WHERE element_id = ? ORDER BY created_at DESC',
    [elementId]
  )

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row: unknown[]) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col: string, i: number) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      element_id: obj.element_id as string,
      code: obj.code as string,
      prompt: obj.prompt as string,
      properties: JSON.parse(obj.properties as string),
      is_selected: Boolean(obj.is_selected),
      created_at: obj.created_at as number
    }
  })
}

function selectElementVariation(elementId: string, variationId: string): void {
  const { getDatabase, persistDatabase } = require('../database/connection')
  const db = getDatabase()

  // Deselect all for this element
  db.run('UPDATE element_variations SET is_selected = 0 WHERE element_id = ?', [elementId])

  // Select the chosen one
  db.run('UPDATE element_variations SET is_selected = 1 WHERE id = ?', [variationId])

  persistDatabase()
}

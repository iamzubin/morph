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
  createDesignSystem,
  getCustomElementsByDocument,
  createCustomElement as createCustomElementDb,
  updateCustomElement as updateCustomElementDb,
  deleteCustomElement as deleteCustomElementDb
} from '../models/element-type'
import { getDatabase, persistDatabase } from '../database/connection'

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
    return getCustomElementsByDocument(documentId)
  })

  ipcMain.handle('create-custom-element', async (_event, element) => {
    return createCustomElementDb(element)
  })

  ipcMain.handle('update-custom-element', async (_event, id: string, updates) => {
    updateCustomElementDb(id, updates)
  })

  ipcMain.handle('delete-custom-element', async (_event, id: string) => {
    deleteCustomElementDb(id)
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

function getElementVariations(elementId: string) {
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
      properties: JSON.parse((obj.properties as string) || '{}'),
      is_selected: Boolean(obj.is_selected),
      created_at: obj.created_at as number
    }
  })
}

function selectElementVariation(elementId: string, variationId: string): void {
  const db = getDatabase()
  db.run('UPDATE element_variations SET is_selected = 0 WHERE element_id = ?', [elementId])
  db.run('UPDATE element_variations SET is_selected = 1 WHERE id = ?', [variationId])
  persistDatabase()
}

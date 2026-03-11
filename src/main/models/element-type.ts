import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase, persistDatabaseSync } from '../database/connection'
import type { ElementType, ElementCategory, SandboxMode, CustomElement } from '../../shared/types'

const BUILT_IN_ELEMENTS: Omit<ElementType, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'paragraph',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        alignment: { type: 'string', enum: ['left', 'center', 'right'] }
      }
    },
    renderer_code: 'ParagraphRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'heading',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        level: { type: 'number', minimum: 1, maximum: 6 }
      }
    },
    renderer_code: 'HeadingRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'code',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        language: { type: 'string' }
      }
    },
    renderer_code: 'CodeRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'quote',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        author: { type: 'string' }
      }
    },
    renderer_code: 'QuoteRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'image',
    category: 'media' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        alt: { type: 'string' },
        caption: { type: 'string' }
      },
      required: ['url']
    },
    renderer_code: 'ImageRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'embed',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        type: { type: 'string', enum: ['youtube', 'vimeo', 'twitter', 'link'] }
      },
      required: ['url']
    },
    renderer_code: 'EmbedRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'list',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        items: { type: 'array', items: { type: 'string' } },
        style: { type: 'string', enum: ['bullet', 'numbered', 'checkbox'] }
      }
    },
    renderer_code: 'ListRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'divider',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        style: { type: 'string', enum: ['solid', 'dashed', 'dotted'] }
      }
    },
    renderer_code: 'DividerRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'table',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        headers: { type: 'array', items: { type: 'string' } },
        rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } }
      }
    },
    renderer_code: 'TableRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'callout',
    category: 'text' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        icon: { type: 'string' },
        variant: { type: 'string', enum: ['info', 'warning', 'success', 'error'] }
      }
    },
    renderer_code: 'CalloutRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'chart',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['line', 'bar', 'pie', 'area'] },
        data: { type: 'object' },
        title: { type: 'string' }
      },
      required: ['type', 'data']
    },
    renderer_code: 'ChartRenderer',
    sandbox_mode: 'iframe' as SandboxMode,
    fetch_enabled: true
  },
  {
    name: 'custom',
    category: 'custom' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        props: { type: 'object' }
      },
      required: ['code']
    },
    renderer_code: 'CustomElementRenderer',
    sandbox_mode: 'iframe' as SandboxMode,
    fetch_enabled: true
  },
  {
    name: 'rss',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'RSS feed URL' },
        title: { type: 'string', description: 'Feed title' },
        maxItems: { type: 'number', minimum: 1, maximum: 20, default: 5 }
      },
      required: ['url']
    },
    renderer_code: 'RSSRenderer',
    sandbox_mode: 'iframe' as SandboxMode,
    fetch_enabled: true
  },
  {
    name: 'weather',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'City name or coordinates' },
        unit: { type: 'string', enum: ['celsius', 'fahrenheit'], default: 'celsius' }
      },
      required: ['location']
    },
    renderer_code: 'WeatherRenderer',
    sandbox_mode: 'iframe' as SandboxMode,
    fetch_enabled: true
  },
  {
    name: 'clock',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        timezone: { type: 'string', description: 'Timezone (e.g., America/New_York, UTC, local)' },
        format: { type: 'string', enum: ['12h', '24h', 'iso'], default: '12h' },
        showDate: { type: 'boolean', default: true }
      }
    },
    renderer_code: 'ClockRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  },
  {
    name: 'timer',
    category: 'embed' as ElementCategory,
    schema: {
      type: 'object',
      properties: {
        label: { type: 'string', description: 'Timer label' },
        duration: { type: 'number', description: 'Duration in seconds (default: 300 for 5 min)' }
      }
    },
    renderer_code: 'TimerRenderer',
    sandbox_mode: 'none' as SandboxMode,
    fetch_enabled: false
  }
]

const DEFAULT_DESIGN_SYSTEM = `You are generating UI components for a note-taking app called Morph.
Follow these design guidelines:

## Colors (CSS Variables - Dark Mode)
- Background: #171717 (neutral-900)
- Surface: #262626 (neutral-800)
- Border: #404040 (neutral-700)
- Text Primary: #fafafa (neutral-50)
- Text Secondary: #a3a3a3 (neutral-400)
- Primary: #3b82f6 (blue-500)
- Primary Hover: #2563eb (blue-600)
- Accent: #8b5cf6 (violet-500)
- Success: #22c55e (green-500)
- Warning: #f59e0b (amber-500)
- Error: #ef4444 (red-500)

## Typography
- Font Family: Inter, system-ui, sans-serif
- Heading Large: font-bold, text-2xl (24px)
- Heading Medium: font-semibold, text-xl (20px)
- Body: font-normal, text-base (16px)
- Small: font-normal, text-sm (14px)
- Code: font-mono, text-sm

## Spacing
- Use Tailwind spacing (p-2=8px, p-4=16px, m-2=8px, m-4=16px)
- Consistent 4px base unit
- Content max-width: 65ch for readability

## Component Patterns
- Border radius: rounded-lg (8px)
- Hover states: hover:bg-neutral-700
- Focus rings: focus:ring-2 focus:ring-blue-500
- Transitions: transition-colors duration-150

## Accessibility
- Use semantic HTML elements
- Include aria-labels where appropriate
- Support keyboard navigation
- Ensure color contrast meets WCAG AA

## Responsive
- Mobile-first design
- Breakpoints: sm (640px), md (768px), lg (1024px)

Generate React components that follow these patterns.`

export function seedElementTypes(): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)

  console.log('[ElementTypes] Seeding/updating built-in element types...')

  for (const element of BUILT_IN_ELEMENTS) {
    // Check if exists
    const existing = db.exec('SELECT id FROM element_types WHERE name = ?', [element.name])
    
    if (existing.length > 0 && existing[0].values.length > 0) {
      // Update existing
      db.run(
        `UPDATE element_types SET category = ?, schema = ?, renderer_code = ?, sandbox_mode = ?, fetch_enabled = ?, updated_at = ? WHERE name = ?`,
        [element.category, JSON.stringify(element.schema), element.renderer_code, element.sandbox_mode, element.fetch_enabled ? 1 : 0, now, element.name]
      )
    } else {
      // Insert new
      db.run(
        `INSERT INTO element_types (id, name, category, schema, renderer_code, sandbox_mode, fetch_enabled, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), element.name, element.category, JSON.stringify(element.schema), element.renderer_code, element.sandbox_mode, element.fetch_enabled ? 1 : 0, now, now]
      )
    }
  }

  persistDatabaseSync()
  console.log(`[ElementTypes] Seeded ${BUILT_IN_ELEMENTS.length} element types`)
}

export function seedDesignSystems(): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)

  // Check if already seeded
  const result = db.exec('SELECT COUNT(*) as count FROM design_systems')
  const count = result[0]?.values[0]?.[0] as number || 0

  if (count > 0) {
    console.log('[DesignSystems] Already seeded, skipping')
    return
  }

  console.log('[DesignSystems] Seeding default design system...')

  const id = uuidv4()
  db.run(
    'INSERT INTO design_systems (id, name, prompt, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, 'Default Dark', DEFAULT_DESIGN_SYSTEM, 1, now, now]
  )

  persistDatabaseSync()
  console.log('[DesignSystems] Seeded default design system')
}

export function getAllElementTypes(): ElementType[] {
  const db = getDatabase()
  const results = db.exec('SELECT * FROM element_types ORDER BY category, name')

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      name: obj.name as string,
      category: obj.category as ElementCategory,
      schema: JSON.parse(obj.schema as string),
      renderer_code: obj.renderer_code as string,
      sandbox_mode: obj.sandbox_mode as SandboxMode,
      fetch_enabled: Boolean(obj.fetch_enabled),
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

export function getElementTypeByName(name: string): ElementType | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM element_types WHERE name = ?')
  stmt.bind([name])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      name: row.name as string,
      category: row.category as ElementCategory,
      schema: JSON.parse(row.schema as string),
      renderer_code: row.renderer_code as string,
      sandbox_mode: row.sandbox_mode as SandboxMode,
      fetch_enabled: Boolean(row.fetch_enabled),
      created_at: row.created_at as number,
      updated_at: row.updated_at as number
    }
  }

  stmt.free()
  return null
}

export function getElementType(id: string): ElementType | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM element_types WHERE id = ?')
  stmt.bind([id])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      name: row.name as string,
      category: row.category as ElementCategory,
      schema: JSON.parse(row.schema as string),
      renderer_code: row.renderer_code as string,
      sandbox_mode: row.sandbox_mode as SandboxMode,
      fetch_enabled: Boolean(row.fetch_enabled),
      created_at: row.created_at as number,
      updated_at: row.updated_at as number
    }
  }

  stmt.free()
  return null
}

export function createElementType(
  element: Omit<ElementType, 'id' | 'created_at' | 'updated_at'>
): ElementType {
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)

  db.run(
    `INSERT INTO element_types (id, name, category, schema, renderer_code, sandbox_mode, fetch_enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      element.name,
      element.category,
      JSON.stringify(element.schema),
      element.renderer_code,
      element.sandbox_mode,
      element.fetch_enabled ? 1 : 0,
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

export function updateElementType(
  id: string,
  updates: Partial<Omit<ElementType, 'id' | 'created_at' | 'updated_at'>>
): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  const fields: string[] = []
  const values: (string | number)[] = []

  if (updates.name !== undefined) {
    fields.push('name = ?')
    values.push(updates.name)
  }
  if (updates.category !== undefined) {
    fields.push('category = ?')
    values.push(updates.category)
  }
  if (updates.schema !== undefined) {
    fields.push('schema = ?')
    values.push(JSON.stringify(updates.schema))
  }
  if (updates.renderer_code !== undefined) {
    fields.push('renderer_code = ?')
    values.push(updates.renderer_code)
  }
  if (updates.sandbox_mode !== undefined) {
    fields.push('sandbox_mode = ?')
    values.push(updates.sandbox_mode)
  }
  if (updates.fetch_enabled !== undefined) {
    fields.push('fetch_enabled = ?')
    values.push(updates.fetch_enabled ? 1 : 0)
  }

  fields.push('updated_at = ?')
  values.push(now)
  values.push(id)

  db.run(`UPDATE element_types SET ${fields.join(', ')} WHERE id = ?`, values)
  persistDatabase()
}

// Design System functions
export function getAllDesignSystems() {
  const db = getDatabase()
  const results = db.exec('SELECT * FROM design_systems ORDER BY name')

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      name: obj.name as string,
      prompt: obj.prompt as string,
      is_active: Boolean(obj.is_active),
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

export function getActiveDesignSystem() {
  const db = getDatabase()
  const results = db.exec('SELECT * FROM design_systems WHERE is_active = 1 LIMIT 1')

  if (results.length === 0 || results[0].values.length === 0) return null

  const row = results[0].values[0]
  const columns = results[0].columns
  const obj: Record<string, unknown> = {}
  columns.forEach((col, i) => {
    obj[col] = row[i]
  })

  return {
    id: obj.id as string,
    name: obj.name as string,
    prompt: obj.prompt as string,
    is_active: Boolean(obj.is_active),
    created_at: obj.created_at as number,
    updated_at: obj.updated_at as number
  }
}

export function setActiveDesignSystem(id: string): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)

  // Deactivate all
  db.run('UPDATE design_systems SET is_active = 0')

  // Activate the selected one
  db.run('UPDATE design_systems SET is_active = 1, updated_at = ? WHERE id = ?', [now, id])

  persistDatabase()
}

export function createDesignSystem(
  system: Omit<import('../../shared/types').DesignSystem, 'id' | 'created_at' | 'updated_at'>
): import('../../shared/types').DesignSystem {
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)

  db.run(
    'INSERT INTO design_systems (id, name, prompt, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, system.name, system.prompt, system.is_active ? 1 : 0, now, now]
  )

  persistDatabaseSync()

  return {
    id,
    ...system,
    created_at: now,
    updated_at: now
  }
}

// Custom Element CRUD functions

export function getCustomElementsByDocument(documentId: string): CustomElement[] {
  const db = getDatabase()
  const results = db.exec(
    'SELECT * FROM custom_elements WHERE document_id = ? ORDER BY position_y ASC, created_at ASC',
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
      element_type_id: obj.element_type_id as string,
      document_id: obj.document_id as string,
      properties: JSON.parse(obj.properties as string || '{}'),
      position_x: obj.position_x as number | undefined,
      position_y: obj.position_y as number | undefined,
      width: obj.width as number | undefined,
      height: obj.height as number | undefined,
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

export function getCustomElement(id: string): CustomElement | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM custom_elements WHERE id = ?')
  stmt.bind([id])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      element_type_id: row.element_type_id as string,
      document_id: row.document_id as string,
      properties: JSON.parse(row.properties as string || '{}'),
      position_x: row.position_x as number | undefined,
      position_y: row.position_y as number | undefined,
      width: row.width as number | undefined,
      height: row.height as number | undefined,
      created_at: row.created_at as number,
      updated_at: row.updated_at as number
    }
  }

  stmt.free()
  return null
}

export function createCustomElement(
  element: Omit<CustomElement, 'id' | 'created_at' | 'updated_at'>
): CustomElement {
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
      JSON.stringify(element.properties || {}),
      element.position_x ?? null,
      element.position_y ?? null,
      element.width ?? null,
      element.height ?? null,
      now,
      now
    ]
  )

  persistDatabaseSync()

  return {
    id,
    element_type_id: element.element_type_id,
    document_id: element.document_id,
    properties: element.properties || {},
    position_x: element.position_x,
    position_y: element.position_y,
    width: element.width,
    height: element.height,
    created_at: now,
    updated_at: now
  }
}

export function updateCustomElement(
  id: string,
  updates: Partial<Omit<CustomElement, 'id' | 'created_at' | 'updated_at'>>
): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  const fields: string[] = []
  const values: (string | number | null)[] = []

  if (updates.element_type_id !== undefined) {
    fields.push('element_type_id = ?')
    values.push(updates.element_type_id)
  }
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

export function deleteCustomElement(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM custom_elements WHERE id = ?', [id])
  persistDatabase()
}

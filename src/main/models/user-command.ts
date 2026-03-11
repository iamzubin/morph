import { v4 as uuidv4 } from 'uuid'
import { getDatabase, persistDatabase } from '../database/connection'
import type { UserCommand, Command } from '../../shared/types'

export function getCommand(trigger: string): UserCommand | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM user_commands WHERE trigger_name = ?')
  stmt.bind([trigger])

  if (stmt.step()) {
    const row = stmt.getAsObject()
    stmt.free()
    return {
      id: row.id as string,
      trigger: row.trigger_name as string,
      name: row.name as string,
      description: (row.description as string) || undefined,
      script_payload: row.script_payload as string,
      returns_ui: (row.returns_ui as number) === 1,
      created_at: row.created_at as number,
      updated_at: row.updated_at as number
    }
  }

  stmt.free()
  return null
}

export function getAllCommands(): UserCommand[] {
  const db = getDatabase()
  const results = db.exec('SELECT * FROM user_commands ORDER BY name ASC')

  if (results.length === 0) return []

  const columns = results[0].columns
  return results[0].values.map((row) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return {
      id: obj.id as string,
      trigger: obj.trigger_name as string,
      name: obj.name as string,
      description: (obj.description as string) || undefined,
      script_payload: obj.script_payload as string,
      returns_ui: (obj.returns_ui as number) === 1,
      created_at: obj.created_at as number,
      updated_at: obj.updated_at as number
    }
  })
}

const BUILT_IN_COMMANDS: Command[] = [
  { trigger: 'generate', name: 'Generate with AI', description: 'Generate AI component inline', builtin: true },
  { trigger: 'insert', name: 'Insert Element', description: 'Choose from element gallery', builtin: true }
]

export function searchCommands(query: string): Command[] {
  const db = getDatabase()
  const trimmed = query.trim()

  // Start with built-in commands
  let commands: Command[] = [...BUILT_IN_COMMANDS]

  // Add custom commands from database
  let results
  if (trimmed.length === 0) {
    results = db.exec('SELECT trigger_name, name, description FROM user_commands ORDER BY name ASC')
  } else {
    const pattern = `%${trimmed}%`
    results = db.exec(
      `SELECT trigger_name, name, description FROM user_commands
       WHERE trigger_name LIKE ? OR name LIKE ? OR description LIKE ?
       ORDER BY name ASC`,
      [pattern, pattern, pattern]
    )
  }

  if (results.length > 0) {
    const customCommands: Command[] = results[0].values.map((row) => ({
      trigger: row[0] as string,
      name: row[1] as string,
      description: (row[2] as string) || undefined
    }))
    commands = [...commands, ...customCommands]
  }

  // Filter by query if provided
  if (trimmed.length > 0) {
    const q = trimmed.toLowerCase()
    commands = commands.filter(cmd => 
      cmd.trigger.toLowerCase().includes(q) ||
      cmd.name.toLowerCase().includes(q) ||
      cmd.description?.toLowerCase().includes(q)
    )
  }

  return commands
}

export function createCommand(
  command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
): UserCommand {
  const db = getDatabase()
  const id = uuidv4()
  const now = Math.floor(Date.now() / 1000)

  db.run(
    `INSERT INTO user_commands (id, trigger_name, name, description, script_payload, returns_ui, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      command.trigger,
      command.name,
      command.description || null,
      command.script_payload,
      command.returns_ui ? 1 : 0,
      now,
      now
    ]
  )

  persistDatabase()

  return {
    id,
    trigger: command.trigger,
    name: command.name,
    description: command.description,
    script_payload: command.script_payload,
    returns_ui: command.returns_ui,
    created_at: now,
    updated_at: now
  }
}

export function updateCommand(id: string, updates: Partial<UserCommand>): void {
  const db = getDatabase()
  const now = Math.floor(Date.now() / 1000)
  const fields: string[] = []
  const values: unknown[] = []

  if (updates.trigger !== undefined) {
    fields.push('trigger_name = ?')
    values.push(updates.trigger)
  }
  if (updates.name !== undefined) {
    fields.push('name = ?')
    values.push(updates.name)
  }
  if (updates.description !== undefined) {
    fields.push('description = ?')
    values.push(updates.description)
  }
  if (updates.script_payload !== undefined) {
    fields.push('script_payload = ?')
    values.push(updates.script_payload)
  }
  if (updates.returns_ui !== undefined) {
    fields.push('returns_ui = ?')
    values.push(updates.returns_ui ? 1 : 0)
  }

  if (fields.length === 0) return

  fields.push('updated_at = ?')
  values.push(now)
  values.push(id)

  db.run(`UPDATE user_commands SET ${fields.join(', ')} WHERE id = ?`, values)
  persistDatabase()
}

export function deleteCommand(id: string): void {
  const db = getDatabase()
  db.run('DELETE FROM user_commands WHERE id = ?', [id])
  persistDatabase()
}

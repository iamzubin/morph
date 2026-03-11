import { ipcMain } from 'electron'
import {
  searchCommands,
  createCommand,
  updateCommand,
  deleteCommand,
  getCommand
} from '../models/user-command'
import { runInSandbox } from '../commands/sandbox'
import { chatCompletion } from '../llm/client'
import type { UserCommand, CommandContext, CommandResult } from '../../shared/types'

export function registerCommandHandlers(): void {
  ipcMain.handle('get-slash-commands', async (_event, query: string) => {
    return searchCommands(query)
  })

  ipcMain.handle(
    'register-custom-command',
    async (
      _event,
      command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
    ) => {
      return createCommand(command)
    }
  )

  ipcMain.handle(
    'update-custom-command',
    async (_event, id: string, updates: Partial<UserCommand>) => {
      updateCommand(id, updates)
    }
  )

  ipcMain.handle('delete-custom-command', async (_event, id: string) => {
    deleteCommand(id)
  })

  ipcMain.handle(
    'run-custom-command',
    async (_event, trigger: string, context: CommandContext) => {
      // Handle built-in commands
      if (trigger === 'generate') {
        return { type: 'ui', component: 'InlineGeneration', props: {} }
      }
      if (trigger === 'insert') {
        return { type: 'ui', component: 'ElementGallery', props: {} }
      }

      const cmd = getCommand(trigger)
      if (!cmd) {
        return { type: 'error', message: `Command not found: /${trigger}` }
      }

      return runInSandbox(cmd.script_payload, context, chatCompletion)
    }
  )
}

import { create } from 'zustand'
import type { Command, CommandContext, CommandResult, UserCommand } from '../../shared/types'
import { useToastStore } from '../components/ui/Toast'

interface CommandState {
  commands: Command[]
  isOpen: boolean
  query: string
  isLoading: boolean
}

interface CommandActions {
  openPalette: () => void
  closePalette: () => void
  setQuery: (query: string) => void
  loadCommands: (query?: string) => Promise<void>
  executeCommand: (trigger: string, context: CommandContext) => Promise<CommandResult>
  registerCommand: (
    command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
  ) => Promise<UserCommand>
  deleteCommand: (id: string) => Promise<void>
}

export const useCommandStore = create<CommandState & CommandActions>((set, get) => ({
  commands: [],
  isOpen: false,
  query: '',
  isLoading: false,

  openPalette: () => {
    set({ isOpen: true, query: '' })
    get().loadCommands()
  },

  closePalette: () => {
    set({ isOpen: false, query: '' })
  },

  setQuery: (query: string) => {
    set({ query })
    get().loadCommands(query)
  },

  loadCommands: async (query?: string) => {
    set({ isLoading: true })
    try {
      const q = query ?? get().query
      const commands = await window.api.getSlashCommands(q)
      set({ commands, isLoading: false })
    } catch (err) {
      console.error('Failed to load commands:', err)
      set({ isLoading: false })
    }
  },

  executeCommand: async (trigger: string, context: CommandContext) => {
    try {
      const result = await window.api.runCustomCommand(trigger, context)
      
      // Show error toast if command returned an error
      if (result.type === 'error') {
        useToastStore.getState().addToast({
          type: 'error',
          message: `Command /${trigger} failed: ${result.message}`,
          duration: 5000
        })
      }
      
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      
      // Show error toast for caught exceptions
      useToastStore.getState().addToast({
        type: 'error',
        message: `Command /${trigger} error: ${message}`,
        duration: 5000
      })
      
      return { type: 'error' as const, message }
    }
  },

  registerCommand: async (
    command: Omit<UserCommand, 'id' | 'created_at' | 'updated_at'>
  ) => {
    const created = await window.api.registerCustomCommand(command)
    await get().loadCommands()
    return created
  },

  deleteCommand: async (id: string) => {
    await window.api.deleteCustomCommand(id)
    await get().loadCommands()
  }
}))

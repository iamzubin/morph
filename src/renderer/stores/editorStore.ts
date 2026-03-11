import { create } from 'zustand'

interface EditorState {
  isDirty: boolean
  lastSaved: number | null
  isSaving: boolean
}

interface EditorActions {
  markDirty: () => void
  markSaved: () => void
  save: (documentId: string, html: string) => Promise<void>
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null

export const useEditorStore = create<EditorState & EditorActions>((set, get) => ({
  isDirty: false,
  lastSaved: null,
  isSaving: false,

  markDirty: () => {
    set({ isDirty: true })
  },

  markSaved: () => {
    set({ isDirty: false, lastSaved: Date.now(), isSaving: false })
  },

  save: async (documentId: string, html: string) => {
    // Debounce: cancel any pending save
    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }

    saveTimeout = setTimeout(async () => {
      set({ isSaving: true })
      try {
        // Convert HTML to a single paragraph block for storage
        // A full implementation would parse TipTap JSON, but for now
        // we store as a single block with the HTML content
        const blocks = [
          {
            id: `${documentId}-content`,
            document_id: documentId,
            type: 'paragraph' as const,
            content: { text: html },
            order_index: 0,
            created_at: Math.floor(Date.now() / 1000),
            updated_at: Math.floor(Date.now() / 1000)
          }
        ]
        await window.api.saveBlocks(documentId, blocks)
        get().markSaved()
      } catch (err) {
        console.error('Failed to save:', err)
        set({ isSaving: false })
      }
    }, 500) // 500ms debounce
  }
}))

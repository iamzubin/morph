import { create } from 'zustand'

interface EditorState {
  isDirty: boolean
  lastSaved: number | null
  isSaving: boolean
}

interface EditorActions {
  markDirty: () => void
  markSaved: () => void
  save: (documentId: string, data: any[]) => Promise<void>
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

  save: async (documentId: string, data: any[]) => {
    // Debounce: cancel any pending save
    if (saveTimeout) {
      clearTimeout(saveTimeout)
    }

    saveTimeout = setTimeout(async () => {
      set({ isSaving: true })
      try {
        const blocks = data.map((b, i) => ({
          id: b.id,
          document_id: documentId,
          type: b.type,
          content: { props: b.props, content: b.content, children: b.children },
          order_index: i,
          created_at: Math.floor(Date.now() / 1000),
          updated_at: Math.floor(Date.now() / 1000)
        }))
        await window.api.saveBlocks(documentId, blocks)
        get().markSaved()
      } catch (err) {
        console.error('Failed to save:', err)
        set({ isSaving: false })
      }
    }, 500) // 500ms debounce
  }
}))

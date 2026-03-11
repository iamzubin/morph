import { create } from 'zustand'
import type { Document, DocumentSummary, Block } from '../../shared/types'

interface DocumentState {
  documents: DocumentSummary[]
  currentDocument: Document | null
  isLoading: boolean
}

interface DocumentActions {
  loadDocuments: () => Promise<void>
  selectDocument: (id: string) => Promise<void>
  createDocument: (title?: string) => Promise<Document>
  deleteDocument: (id: string) => Promise<void>
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>
  saveBlocks: (docId: string, blocks: Block[]) => Promise<void>
  clearCurrentDocument: () => void
}

export const useDocumentStore = create<DocumentState & DocumentActions>((set, get) => ({
  documents: [],
  currentDocument: null,
  isLoading: false,

  loadDocuments: async () => {
    set({ isLoading: true })
    try {
      const documents = await window.api.getAllDocuments()
      console.log('[Store] Loaded documents:', documents.length)
      set({ documents, isLoading: false })
    } catch (err) {
      console.error('[Store] Failed to load documents:', err)
      set({ isLoading: false })
    }
  },

  selectDocument: async (id: string) => {
    set({ isLoading: true })
    try {
      const doc = await window.api.getDocument(id)
      set({ currentDocument: doc, isLoading: false })
    } catch (err) {
      console.error('Failed to load document:', err)
      set({ isLoading: false })
    }
  },

  createDocument: async (title?: string) => {
    const doc = await window.api.createDocument(title)
    console.log('[Store] Created document:', doc.id, doc.title)
    // Refresh list and select the new document
    await get().loadDocuments()
    set({ currentDocument: doc })
    return doc
  },

  deleteDocument: async (id: string) => {
    await window.api.deleteDocument(id)
    const { currentDocument } = get()
    if (currentDocument?.id === id) {
      set({ currentDocument: null })
    }
    await get().loadDocuments()
  },

  updateDocument: async (id: string, updates: Partial<Document>) => {
    await window.api.updateDocument(id, updates)
    await get().loadDocuments()
    // Refresh current document if it's the one being updated
    const { currentDocument } = get()
    if (currentDocument?.id === id) {
      const doc = await window.api.getDocument(id)
      set({ currentDocument: doc })
    }
  },

  saveBlocks: async (docId: string, blocks: Block[]) => {
    await window.api.saveBlocks(docId, blocks)
  },

  clearCurrentDocument: () => {
    set({ currentDocument: null })
  }
}))

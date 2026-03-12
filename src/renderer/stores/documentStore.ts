import { create } from 'zustand'
import type { Document, DocumentSummary, Block } from '../../shared/types'

interface DocumentState {
  documents: DocumentSummary[]
  deletedDocuments: DocumentSummary[]
  currentDocument: Document | null
  isLoading: boolean
  showTrash: boolean
}

interface DocumentActions {
  loadDocuments: () => Promise<void>
  loadDeletedDocuments: () => Promise<void>
  selectDocument: (id: string) => Promise<void>
  createDocument: (title?: string) => Promise<Document>
  deleteDocument: (id: string) => Promise<void>
  restoreDocument: (id: string) => Promise<void>
  permanentlyDeleteDocument: (id: string) => Promise<void>
  emptyTrash: () => Promise<void>
  updateDocument: (id: string, updates: Partial<Document>) => Promise<void>
  saveBlocks: (docId: string, blocks: Block[]) => Promise<void>
  updateBlockPosition: (blockId: string, x: number, y: number) => Promise<void>
  updateBlockSize: (blockId: string, w: number, h: number) => Promise<void>
  clearCurrentDocument: () => void
  setShowTrash: (show: boolean) => void
}

export const useDocumentStore = create<DocumentState & DocumentActions>((set, get) => ({
  documents: [] as DocumentSummary[],
  deletedDocuments: [] as DocumentSummary[],
  currentDocument: null as Document | null,
  isLoading: false,
  showTrash: false,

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

  loadDeletedDocuments: async () => {
    set({ isLoading: true })
    try {
      const deletedDocuments = await window.api.getDeletedDocuments()
      console.log('[Store] Loaded deleted documents:', deletedDocuments.length)
      set({ deletedDocuments, isLoading: false })
    } catch (err) {
      console.error('[Store] Failed to load deleted documents:', err)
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
    set({ currentDocument: doc, showTrash: false })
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

  restoreDocument: async (id: string) => {
    await window.api.restoreDocument(id)
    await get().loadDeletedDocuments()
    await get().loadDocuments()
  },

  permanentlyDeleteDocument: async (id: string) => {
    await window.api.permanentlyDeleteDocument(id)
    const { currentDocument } = get()
    if (currentDocument?.id === id) {
      set({ currentDocument: null })
    }
    await get().loadDeletedDocuments()
  },

  emptyTrash: async () => {
    await window.api.emptyTrash()
    const { currentDocument, deletedDocuments } = get()
    // Check if current document was in trash
    const currentWasDeleted = deletedDocuments.some(d => d.id === currentDocument?.id)
    if (currentWasDeleted) {
      set({ currentDocument: null })
    }
    await get().loadDeletedDocuments()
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

  updateBlockPosition: async (blockId: string, x: number, y: number) => {
    const { currentDocument } = get()
    if (!currentDocument || !currentDocument.blocks) return

    const updatedBlocks = currentDocument.blocks.map(b => 
      b.id === blockId ? { ...b, x, y } : b
    )

    set({ currentDocument: { ...currentDocument, blocks: updatedBlocks } })
    await window.api.saveBlocks(currentDocument.id, updatedBlocks)
  },

  updateBlockSize: async (blockId: string, w: number, h: number) => {
    const { currentDocument } = get()
    if (!currentDocument || !currentDocument.blocks) return

    const updatedBlocks = currentDocument.blocks.map(b => 
      b.id === blockId ? { ...b, w, h } : b
    )

    set({ currentDocument: { ...currentDocument, blocks: updatedBlocks } })
    await window.api.saveBlocks(currentDocument.id, updatedBlocks)
  },

  clearCurrentDocument: () => {
    set({ currentDocument: null })
  },

  setShowTrash: (show: boolean) => {
    set({ showTrash: show })
    if (show) {
      get().loadDeletedDocuments()
    }
  }
}))

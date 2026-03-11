import { create } from 'zustand'
import type { DocumentVersion } from '../../shared/types'

interface VersionState {
  versions: DocumentVersion[]
  isLoading: boolean
  isOpen: boolean
}

interface VersionActions {
  loadVersions: (documentId: string) => Promise<void>
  createVersion: (documentId: string, title: string, content: string) => Promise<void>
  restoreVersion: (versionId: string) => Promise<string>
  deleteVersion: (versionId: string) => Promise<void>
  setIsOpen: (isOpen: boolean) => void
}

export const useVersionStore = create<VersionState & VersionActions>((set, get) => ({
  versions: [],
  isLoading: false,
  isOpen: false,

  loadVersions: async (documentId: string) => {
    set({ isLoading: true })
    try {
      const versions = await window.api.getDocumentVersions(documentId)
      set({ versions, isLoading: false })
    } catch (err) {
      console.error('Failed to load versions:', err)
      set({ isLoading: false })
    }
  },

  createVersion: async (documentId: string, title: string, content: string) => {
    try {
      await window.api.createVersion(documentId, title, content)
      await get().loadVersions(documentId)
    } catch (err) {
      console.error('Failed to create version:', err)
    }
  },

  restoreVersion: async (versionId: string) => {
    const result = await window.api.restoreVersion(versionId)
    return result.content
  },

  deleteVersion: async (versionId: string) => {
    await window.api.deleteVersion(versionId)
    const { versions } = get()
    set({ versions: versions.filter(v => v.id !== versionId) })
  },

  setIsOpen: (isOpen: boolean) => {
    set({ isOpen })
  }
}))

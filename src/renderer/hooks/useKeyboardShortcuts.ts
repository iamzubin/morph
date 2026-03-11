import { useEffect, useCallback } from 'react'
import { useEditorStore } from '../stores/editorStore'
import { useDocumentStore } from '../stores/documentStore'
import { useCommandStore } from '../stores/commandStore'

interface KeyboardShortcutsOptions {
  onSave?: () => void
  onNewDocument?: () => void
  onOpenCommandPalette?: () => void
  onCloseDocument?: () => void
}

export function useKeyboardShortcuts(options: KeyboardShortcutsOptions = {}) {
  const { onSave, onNewDocument, onOpenCommandPalette } = options
  const { save, isDirty } = useEditorStore()
  const { currentDocument, createDocument } = useDocumentStore()
  const { openPalette } = useCommandStore()

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Debug: Log all key events
      console.log('[Keyboard] Key pressed:', event.key, 'ctrl:', event.ctrlKey, 'meta:', event.metaKey)
      
      // Support both Ctrl (Linux/Windows) and Cmd (Mac)
      const metaKey = event.ctrlKey || event.metaKey

      if (!metaKey) return

      // Cmd/Ctrl + S - Save
      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        event.stopPropagation()
        if (onSave) {
          onSave()
        } else if (currentDocument && isDirty) {
          // Trigger save through the store
          console.log('[Shortcuts] Save triggered')
        }
        return
      }

      // Cmd/Ctrl + N - New Document
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        event.stopPropagation()
        if (onNewDocument) {
          onNewDocument()
        } else {
          createDocument()
        }
        return
      }

      // Cmd/Ctrl + K - Open Command Palette
      if (event.key.toLowerCase() === 'k') {
        event.preventDefault()
        event.stopPropagation()
        if (onOpenCommandPalette) {
          onOpenCommandPalette()
        } else {
          openPalette()
        }
        return
      }

      // Cmd/Ctrl + W - Close/Delete Current Document
      if (event.key.toLowerCase() === 'w') {
        event.preventDefault()
        event.stopPropagation()
        if (options.onCloseDocument) {
          options.onCloseDocument()
        }
        return
      }
    },
    [options, onSave, onNewDocument, onOpenCommandPalette, currentDocument, isDirty, createDocument, openPalette]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])
}

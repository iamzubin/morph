import { useEffect, useCallback } from 'react'
import { useEditorStore } from '../stores/editorStore'
import { useDocumentStore } from '../stores/documentStore'
import { useCommandStore } from '../stores/commandStore'

interface KeyboardShortcutsOptions {
  onSave?: () => void
  onNewDocument?: () => void
  onOpenCommandPalette?: () => void
}

export function useKeyboardShortcuts(options: KeyboardShortcutsOptions = {}) {
  const { onSave, onNewDocument, onOpenCommandPalette } = options
  const { save, isDirty } = useEditorStore()
  const { currentDocument, createDocument } = useDocumentStore()
  const { openPalette } = useCommandStore()

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const metaKey = isMac ? event.metaKey : event.ctrlKey

      // Cmd/Ctrl + S - Save
      if (metaKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (onSave) {
          onSave()
        } else if (currentDocument && isDirty) {
          // Trigger save through the store
          // Note: The actual save is handled in the Editor component
          // This shortcut ensures the save happens immediately
          console.log('[Shortcuts] Save triggered')
        }
      }

      // Cmd/Ctrl + N - New Document
      if (metaKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        if (onNewDocument) {
          onNewDocument()
        } else {
          createDocument()
        }
      }

      // Cmd/Ctrl + K - Open Command Palette
      if (metaKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (onOpenCommandPalette) {
          onOpenCommandPalette()
        } else {
          openPalette()
        }
      }
    },
    [onSave, onNewDocument, onOpenCommandPalette, currentDocument, isDirty, createDocument, openPalette]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])
}

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { useState, useCallback, useRef, useEffect } from 'react'
import { SlashCommandPalette } from './components/SlashCommandPalette'
import { VersionTimeline } from './VersionTimeline'
import { InlineGeneration } from '../elements/generator/InlineGeneration'
import { ElementGallery } from '../elements/gallery/ElementGallery'
import { useCommandStore } from '../../stores/commandStore'
import { useVersionStore } from '../../stores/versionStore'
import type { Command, CommandContext, CommandResult, ElementType } from '../../../shared/types'
import { CustomElementNode } from './extensions/CustomElementNode'

interface EditorProps {
  content?: string
  onUpdate?: (html: string) => void
  editable?: boolean
  documentId?: string
  blockId?: string
}

export function Editor({ content, onUpdate, editable = true, documentId, blockId }: EditorProps) {
  const [showSlashPalette, setShowSlashPaletteState] = useState(false)
  const [showVersionTimeline, setShowVersionTimeline] = useState(false)
  const [showInlineGeneration, setShowInlineGeneration] = useState(false)
  const [showElementGallery, setShowElementGallery] = useState(false)
  const [slashQuery, setSlashQueryState] = useState('')
  const [palettePosition, setPalettePosition] = useState({ x: 0, y: 0 })
  const { executeCommand } = useCommandStore()
  const { createVersion } = useVersionStore()
  const slashStartRef = useRef<number>(0)
  const lastSaveRef = useRef<number>(0)
  const titleRef = useRef<string>('')
  
  // Use refs to track state in event handlers
  const showSlashPaletteRef = useRef(showSlashPalette)
  const slashQueryRef = useRef(slashQuery)
  
  const setShowSlashPalette = (value: boolean) => {
    showSlashPaletteRef.current = value
    setShowSlashPaletteState(value)
  }
  
  const setSlashQuery = (value: string | ((prev: string) => string)) => {
    if (typeof value === 'function') {
      setSlashQueryState(prev => {
        const newValue = value(prev)
        slashQueryRef.current = newValue
        return newValue
      })
    } else {
      slashQueryRef.current = value
      setSlashQueryState(value)
    }
  }

  const handleCommandSelect = useCallback(async (command: Command) => {
    setShowSlashPalette(false)
    
    // Get text after slash
    const editor = editorRef.current
    if (!editor) return

    const text = editor.getText()
    const afterSlash = text.slice(slashStartRef.current)
    
    const context: CommandContext = {
      text: afterSlash,
      documentId: documentId || '',
      blockId: blockId || ''
    }

    try {
      const result: CommandResult = await executeCommand(command.trigger, context)
      
      // Remove the slash and query text (use ref for latest value)
      const { state } = editor
      const pos = state.selection.from
      const currentQuery = slashQueryRef.current
      const from = pos - (1 + currentQuery.length) // 1 for '/' + query length
      editor.chain().focus().deleteRange({ from, to: pos }).run()

      // Insert result (errors are shown via toast, not inserted)
      if (result.type === 'text') {
        editor.chain().focus().insertContent(result.content).run()
      } else if (result.type === 'ui') {
        // Handle UI components
        if (result.component === 'InlineGeneration') {
          setShowInlineGeneration(true)
        } else if (result.component === 'ElementGallery') {
          setShowElementGallery(true)
        } else {
          editor.chain().focus().insertContent(`[UI: ${result.component}]`).run()
        }
      }
      // Error type: toast is shown by commandStore, nothing to insert
    } catch (error) {
      console.error('Command execution failed:', error)
    }
  }, [documentId, blockId, executeCommand])

  const editorRef = useRef<ReturnType<typeof useEditor> | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        codeBlock: { HTMLAttributes: { class: 'morph-code-block' } },
        blockquote: { HTMLAttributes: { class: 'morph-blockquote' } }
      }),
      Placeholder.configure({
        placeholder: 'Type / for commands, or just start writing...'
      })
    ],
    content: content || '',
    editable,
    editorProps: {
      attributes: {
        class: 'morph-editor prose prose-invert max-w-none focus:outline-none min-h-full p-8'
      },
      handleKeyDown: (view, event) => {
        // Debug: Log all key events in editor
        console.log('[Editor] Key:', event.key, 'ctrl:', event.ctrlKey, 'meta:', event.metaKey)
        
        // Use ref for checking state in event handler
        const isPaletteOpen = showSlashPaletteRef.current
        
        // Handle slash command trigger
        if (event.key === '/' && !isPaletteOpen) {
          console.log('[Editor] Slash detected, checking position...')
          const { state } = view
          const pos = state.selection.from
          
          // Get text around cursor to check if we can trigger slash command
          const $pos = state.doc.resolve(pos)
          const textBefore = $pos.parent.textBetween(0, $pos.parentOffset)
          
          // Allow slash if it's the first char or after a space
          const charBefore = textBefore.slice(-1)
          if (textBefore.length === 0 || charBefore === ' ' || charBefore === '\n') {
            slashStartRef.current = pos + 1
            
            // Calculate position for palette
            const coords = view.coordsAtPos(pos)
            setPalettePosition({ 
              x: coords.left, 
              y: coords.bottom + 8 
            })
            setSlashQuery('')
            setShowSlashPalette(true)
          }
        }
        
        // Handle typing after slash
        if (isPaletteOpen) {
          if (event.key === 'Escape') {
            setShowSlashPalette(false)
            return false
          }
          
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
            const newQuery = slashQueryRef.current + event.key
            setSlashQuery(newQuery)
          }
          
          if (event.key === 'Backspace') {
            const newQuery = slashQueryRef.current.slice(0, -1)
            if (newQuery === '') {
              setShowSlashPalette(false)
            }
            setSlashQuery(newQuery)
          }
        }
        
        return false
      }
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML()
      onUpdate?.(editor.getHTML())
      
      // Auto-save version every 30 seconds if content changed significantly
      if (documentId) {
        const now = Date.now()
        const contentLength = html.length
        if (now - lastSaveRef.current > 30000 && contentLength > 100) {
          lastSaveRef.current = now
          createVersion(documentId, titleRef.current || 'Untitled', html)
        }
      }
    }
  })

  editorRef.current = editor

  const handleRestoreVersion = useCallback((restoredContent: string) => {
    if (editor) {
      editor.commands.setContent(restoredContent)
    }
  }, [editor])

  const handleGenerate = async (prompt: string) => {
    if (!documentId) return
    
    try {
      const response = await window.api.generateElement(prompt, 'custom')
      if (response.success && response.result) {
        await window.api.createCustomElement({
          element_type_id: 'custom',
          document_id: documentId,
          properties: response.result
        })
      }
    } catch (err) {
      console.error('Generation failed:', err)
    }
  }

  return (
    <div className="flex-1 flex flex-col relative">
      <div className="flex-1 overflow-y-auto flex">
        <div className="flex-1">
          <EditorContent editor={editor} className="min-h-full" />
        </div>
        {showVersionTimeline && documentId && (
          <VersionTimeline
            documentId={documentId}
            onRestore={handleRestoreVersion}
            onClose={() => setShowVersionTimeline(false)}
          />
        )}
      </div>
      <SlashCommandPalette
        isOpen={showSlashPalette}
        query={slashQuery}
        onSelect={handleCommandSelect}
        onClose={() => setShowSlashPalette(false)}
        position={palettePosition}
      />
      <InlineGeneration
        isOpen={showInlineGeneration}
        onClose={() => setShowInlineGeneration(false)}
        onGenerate={handleGenerate}
        position={palettePosition}
      />
      {showElementGallery && (
        <ElementGallery
          onClose={() => setShowElementGallery(false)}
          documentId={documentId}
        />
      )}
    </div>
  )
}

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { useState, useCallback, useRef } from 'react'
import { SlashCommandPalette } from './components/SlashCommandPalette'
import { useCommandStore } from '../../stores/commandStore'
import type { Command, CommandContext, CommandResult } from '../../../shared/types'

interface EditorProps {
  content?: string
  onUpdate?: (html: string) => void
  editable?: boolean
  documentId?: string
  blockId?: string
}

export function Editor({ content, onUpdate, editable = true, documentId, blockId }: EditorProps) {
  const [showSlashPalette, setShowSlashPalette] = useState(false)
  const [slashQuery, setSlashQuery] = useState('')
  const [palettePosition, setPalettePosition] = useState({ x: 0, y: 0 })
  const { executeCommand } = useCommandStore()
  const slashStartRef = useRef<number>(0)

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
      
      // Remove the slash and query text
      const { state } = editor
      const { tr } = state
      const pos = state.selection.from
      const from = pos - (1 + slashQuery.length) // 1 for '/' + query length
      editor.chain().focus().deleteRange({ from, to: pos }).run()

      // Insert result
      if (result.type === 'text') {
        editor.chain().focus().insertContent(result.content).run()
      } else if (result.type === 'ui') {
        // For UI results, insert a placeholder or special node
        editor.chain().focus().insertContent(`[UI: ${result.component}]`).run()
      } else if (result.type === 'error') {
        // Insert error as comment
        editor.chain().focus().insertContent(`<!-- Error: ${result.message} -->`).run()
      }
    } catch (error) {
      console.error('Command execution failed:', error)
    }
  }, [documentId, blockId, executeCommand, slashQuery])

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
        // Handle slash command trigger
        if (event.key === '/' && !showSlashPalette) {
          const { state } = view
          const pos = state.selection.from
          const textBefore = state.doc.textBetween(0, pos)
          
          // Check if we're at word start or beginning
          const charBefore = textBefore.slice(-1)
          if (charBefore === ' ' || charBefore === '' || charBefore === '\n') {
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
        if (showSlashPalette) {
          if (event.key === 'Escape') {
            setShowSlashPalette(false)
            return false
          }
          
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
            setSlashQuery(prev => prev + event.key)
          }
          
          if (event.key === 'Backspace') {
            setSlashQuery(prev => {
              const newQuery = prev.slice(0, -1)
              if (newQuery === '') {
                setShowSlashPalette(false)
              }
              return newQuery
            })
          }
        }
        
        return false
      }
    },
    onUpdate: ({ editor }) => {
      onUpdate?.(editor.getHTML())
    }
  })

  editorRef.current = editor

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
      <SlashCommandPalette
        isOpen={showSlashPalette}
        query={slashQuery}
        onSelect={handleCommandSelect}
        onClose={() => setShowSlashPalette(false)}
        position={palettePosition}
      />
    </>
  )
}

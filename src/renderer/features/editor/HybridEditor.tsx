import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { useCallback, useRef, useState, useEffect } from 'react'
import { SlashCommandPalette } from './components/SlashCommandPalette'
import { useCommandStore } from '../../stores/commandStore'
import { elementRegistry, useElementRenderer } from '../elements/registry'
import type { Command, CommandContext, CommandResult, Block, CustomElement } from '../../../shared/types'

interface HybridEditorProps {
  content?: string
  onUpdate?: (html: string) => void
  editable?: boolean
  documentId?: string
  blockId?: string
  elements?: CustomElement[]
  onElementUpdate?: (id: string, properties: Record<string, unknown>) => void
  onElementDelete?: (id: string) => void
}

export function HybridEditor({
  content,
  onUpdate,
  editable = true,
  documentId,
  blockId,
  elements = [],
  onElementUpdate,
  onElementDelete
}: HybridEditorProps) {
  const [showSlashPalette, setShowSlashPaletteState] = useState(false)
  const [slashQuery, setSlashQueryState] = useState('')
  const [palettePosition, setPalettePosition] = useState({ x: 0, y: 0 })
  const { executeCommand } = useCommandStore()
  const slashStartRef = useRef<number>(0)
  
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
      
      const { state } = editor
      const pos = state.selection.from
      const currentQuery = slashQueryRef.current
      const from = pos - (1 + currentQuery.length)
      editor.chain().focus().deleteRange({ from, to: pos }).run()

      if (result.type === 'text') {
        editor.chain().focus().insertContent(result.content).run()
      } else if (result.type === 'ui') {
        editor.chain().focus().insertContent(`[UI: ${result.component}]`).run()
      }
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
        console.log('[Editor] Key:', event.key, 'ctrl:', event.ctrlKey, 'meta:', event.metaKey)
        
        const isPaletteOpen = showSlashPaletteRef.current
        
        if (event.key === '/' && !isPaletteOpen) {
          console.log('[Editor] Slash detected, checking position...')
          const { state } = view
          const pos = state.selection.from
          const textBefore = state.doc.textBetween(0, pos)
          
          const charBefore = textBefore.slice(-1)
          if (charBefore === ' ' || charBefore === '' || charBefore === '\n') {
            slashStartRef.current = pos + 1
            
            const coords = view.coordsAtPos(pos)
            setPalettePosition({ 
              x: coords.left, 
              y: coords.bottom + 8 
            })
            setSlashQuery('')
            setShowSlashPalette(true)
          }
        }
        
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
      onUpdate?.(editor.getHTML())
    }
  })

  editorRef.current = editor

  return (
    <div className="flex-1 flex">
      <div className="flex-1 overflow-y-auto">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
      
      {elements.length > 0 && (
        <div className="w-80 border-l border-neutral-700 overflow-y-auto p-4 space-y-4">
          <h3 className="text-sm font-medium text-neutral-400 mb-4">Elements</h3>
          {elements.map((element) => (
            <ElementRendererComponent
              key={element.id}
              element={element}
              onUpdate={onElementUpdate}
              onDelete={onElementDelete}
            />
          ))}
        </div>
      )}
      
      <SlashCommandPalette
        isOpen={showSlashPalette}
        query={slashQuery}
        onSelect={handleCommandSelect}
        onClose={() => setShowSlashPalette(false)}
        position={palettePosition}
      />
    </div>
  )
}

interface ElementRendererComponentProps {
  element: CustomElement
  onUpdate?: (id: string, properties: Record<string, unknown>) => void
  onDelete?: (id: string) => void
}

function ElementRendererComponent({ element, onUpdate, onDelete }: ElementRendererComponentProps) {
  const renderer = elementRegistry.get(element.element_type_id) || elementRegistry.get(element.properties?.type as string || '')
  
  if (!renderer) {
    return (
      <div className="bg-neutral-800 rounded-lg p-4">
        <p className="text-neutral-500 text-sm">Unknown element type: {element.element_type_id}</p>
      </div>
    )
  }

  const handleUpdate = (newProperties: Record<string, unknown>) => {
    onUpdate?.(element.id, newProperties)
  }

  const handleDelete = () => {
    onDelete?.(element.id)
  }

  return (
    <div className="bg-neutral-800 rounded-lg p-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs text-neutral-500 uppercase">{element.element_type_id}</span>
        <button
          onClick={handleDelete}
          className="text-neutral-500 hover:text-red-400 text-xs"
        >
          Delete
        </button>
      </div>
      <renderer.render
        id={element.id}
        type={element.element_type_id}
        properties={element.properties}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  )
}

export { Editor as TipTapEditor } from './Editor'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'

interface EditorProps {
  content?: string
  onUpdate?: (html: string) => void
  editable?: boolean
}

export function Editor({ content, onUpdate, editable = true }: EditorProps) {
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
      }
    },
    onUpdate: ({ editor }) => {
      onUpdate?.(editor.getHTML())
    }
  })

  return (
    <div className="flex-1 overflow-y-auto">
      <EditorContent editor={editor} className="min-h-full" />
    </div>
  )
}

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import React, { useEffect } from 'react'

interface LightweightEditorProps {
  content: string
  onChange: (content: string) => void
  onFocus?: () => void
  onBlur?: () => void
  autoFocus?: boolean
}

export function LightweightEditor({ content, onChange, onFocus, onBlur, autoFocus }: LightweightEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Type something...',
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    onFocus,
    onBlur,
    autofocus: autoFocus ? 'end' : false,
  })

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content)
    }
  }, [content, editor])

  return (
    <div className="h-full w-full p-2 text-neutral-100 outline-none">
      <EditorContent editor={editor} className="h-full w-full" />
    </div>
  )
}

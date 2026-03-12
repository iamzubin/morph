import { useState, useRef, useEffect } from 'react'

interface InlineGenerationProps {
  isOpen: boolean
  onClose: () => void
  onGenerate: (prompt: string) => void
  position: { x: number; y: number }
}

export function InlineGeneration({ isOpen, onClose, onGenerate, position }: InlineGenerationProps) {
  const [prompt, setPrompt] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (prompt.trim()) {
      onGenerate(prompt.trim())
      setPrompt('')
      onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <>
      {/* Invisible backdrop to catch clicks outside */}
      <div className="fixed inset-0 z-40" onClick={onClose} />
      
      <div
        className="fixed z-50 w-96 bg-[#1f1f1f] border border-neutral-700 rounded-lg shadow-2xl overflow-hidden flex items-center p-2 gap-2 transition-all duration-200 ease-out"
        style={{
          top: Math.max(10, Math.min(window.innerHeight - 60, position.y)),
          left: Math.max(10, Math.min(window.innerWidth - 400, position.x))
        }}
      >
        <div className="text-blue-400">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
        </div>
        <form onSubmit={handleSubmit} className="flex-1">
          <input
            ref={inputRef}
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What do you want to build?"
            className="w-full bg-transparent border-none outline-none text-sm text-neutral-100 placeholder-neutral-500"
          />
        </form>
        {prompt.trim() && (
          <button
            onClick={(e) => { e.preventDefault(); handleSubmit(e as any) }}
            className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded"
          >
            Generate
          </button>
        )}
      </div>
    </>
  )
}

import { useState, useEffect } from 'react'
import type { ElementType } from '../../../../shared/types'

interface GenerationDialogProps {
  onClose: () => void
  onGenerate: (prompt: string, elementType: string) => Promise<void>
  onInsert?: (properties: Record<string, unknown>, elementTypeId: string) => void
}

const ELEMENT_TYPE_ICONS: Record<string, string> = {
  paragraph: '📝',
  heading: '标题',
  code: '💻',
  quote: '💬',
  image: '🖼️',
  embed: '🔗',
  list: '📋',
  divider: '➖',
  table: '📊',
  callout: '💡',
  chart: '📈',
  custom: '⚡'
}

export function GenerationDialog({ onClose, onGenerate, onInsert }: GenerationDialogProps) {
  const [elementTypes, setElementTypes] = useState<ElementType[]>([])
  const [selectedType, setSelectedType] = useState<string>('')
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    window.api.getElementTypes().then(types => {
      setElementTypes(types)
      if (types.length > 0) {
        setSelectedType(types[0].name)
      }
    })
  }, [])

  const handleGenerate = async () => {
    if (!prompt.trim() || !selectedType) return

    setIsGenerating(true)
    setResult(null)

    try {
      await onGenerate(prompt, selectedType)
    } catch (err) {
      console.error('Generation failed:', err)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleInsert = () => {
    if (result && selectedType) {
      onInsert?.(result, selectedType)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-neutral-800 rounded-xl w-full max-w-lg mx-4 shadow-xl">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">Generate with AI</h2>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm text-neutral-300 mb-2">Element Type</label>
            <div className="grid grid-cols-4 gap-2">
              {elementTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSelectedType(type.name)}
                  className={`p-2 rounded-lg text-center transition-colors ${
                    selectedType === type.name
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
                  }`}
                >
                  <div className="text-lg mb-1">{ELEMENT_TYPE_ICONS[type.name] || '📄'}</div>
                  <div className="text-xs">{type.name}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-neutral-300 mb-2">
              What do you want to create?
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A table showing monthly sales data with 4 columns"
              className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-neutral-100 h-24 resize-none"
            />
          </div>

          {result && (
            <div className="p-3 bg-neutral-700 rounded-lg">
              <div className="text-xs text-neutral-400 mb-2">Generated Result:</div>
              <pre className="text-xs text-neutral-300 overflow-x-auto max-h-32">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || !selectedType || isGenerating}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                  </svg>
                  Generate
                </>
              )}
            </button>
            {result && (
              <button
                onClick={handleInsert}
                className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors"
              >
                Insert
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

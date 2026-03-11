import { useState, useEffect } from 'react'
import type { ElementType } from '../../../../shared/types'

interface GenerationDialogProps {
  onClose: () => void
  documentId?: string
}

const ELEMENT_TYPE_ICONS: Record<string, string> = {
  paragraph: '📝',
  heading: '📑',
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

export function GenerationDialog({ onClose, documentId }: GenerationDialogProps) {
  const [elementTypes, setElementTypes] = useState<ElementType[]>([])
  const [selectedType, setSelectedType] = useState<string>('')
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showDebug, setShowDebug] = useState(false)
  const [debugInfo, setDebugInfo] = useState<{ prompt?: string; response?: string }>({})
  const [manualJson, setManualJson] = useState('')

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
    setError(null)

    try {
      const startTime = Date.now()
      const response = await window.api.generateElement(prompt, selectedType)
      const duration = Date.now() - startTime
      
      setDebugInfo(prev => ({ ...prev, response: `Generated in ${duration}ms` }))
      
      if (response.success && response.result) {
        setResult(response.result)
      } else {
        setError(response.error || 'Generation failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsGenerating(false)
    }
  }

  const handleInsertManual = () => {
    try {
      const parsed = JSON.parse(manualJson)
      setResult(parsed)
    } catch {
      setError('Invalid JSON')
    }
  }

  const handleInsert = () => {
    if (!result || !documentId) {
      alert('Please select a document first')
      return
    }
    
    // Find element type ID
    const elementType = elementTypes.find(t => t.name === selectedType)
    if (!elementType) return

    window.api.createCustomElement({
      element_type_id: elementType.id,
      document_id: documentId,
      properties: result
    }).then(() => {
      onClose()
    }).catch(err => {
      setError(err instanceof Error ? err.message : String(err))
    })
  }

  const renderPreview = () => {
    if (!result) return null

    switch (selectedType) {
      case 'paragraph':
        return (
          <div className="text-neutral-100 text-base">
            {(result.text as string) || 'Generated paragraph'}
          </div>
        )
      case 'heading':
        const level = (result.level as number) || 1
        const sizes = ['text-3xl', 'text-2xl', 'text-xl', 'text-lg', 'text-base', 'text-sm']
        return (
          <div className={`${sizes[level - 1] || sizes[0]} font-bold text-neutral-100`}>
            {(result.text as string) || 'Generated heading'}
          </div>
        )
      case 'code':
        return (
          <pre className="bg-neutral-900 p-3 rounded text-sm font-mono text-green-400 overflow-x-auto">
            {(result.code as string) || '// Generated code'}
          </pre>
        )
      case 'quote':
        return (
          <blockquote className="border-l-4 border-blue-500 pl-4 italic text-neutral-300">
            {(result.text as string) || 'Generated quote'}
            {result.author && <cite className="text-neutral-500 text-sm"> — {String(result.author)}</cite>}
          </blockquote>
        )
      case 'list':
        const items = (result.items as string[]) || []
        return (
          <ul className="list-none space-y-1">
            {items.length > 0 ? items.map((item, i) => (
              <li key={i} className="flex items-center text-neutral-100">
                <span className="text-blue-500 mr-2">•</span>
                {item}
              </li>
            )) : <li className="text-neutral-500">Generated list</li>}
          </ul>
        )
      case 'table':
        const headers = (result.headers as string[]) || []
        const rows = (result.rows as string[][]) || []
        if (headers.length === 0 && rows.length === 0) {
          return <div className="text-neutral-500">Generated table</div>
        }
        return (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-neutral-700">
                  {headers.map((h, i) => (
                    <th key={i} className="border border-neutral-600 px-2 py-1 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border border-neutral-600 px-2 py-1">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      case 'callout':
        const variants: Record<string, string> = {
          info: 'bg-blue-900/30 border-blue-500',
          warning: 'bg-amber-900/30 border-amber-500',
          success: 'bg-green-900/30 border-green-500',
          error: 'bg-red-900/30 border-red-500'
        }
        const variant = (result.variant as string) || 'info'
        return (
          <div className={`border-l-4 rounded p-3 ${variants[variant]}`}>
            <span>{(result.text as string) || 'Generated callout'}</span>
          </div>
        )
      case 'image':
        if (result.url) {
          return <img src={result.url as string} alt={result.alt as string} className="rounded-lg max-w-full" />
        }
        return <div className="bg-neutral-800 rounded h-32 flex items-center justify-center text-neutral-500">Image placeholder</div>
      default:
        return (
          <pre className="text-xs text-neutral-400 overflow-x-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        )
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-neutral-800 rounded-xl w-full max-w-2xl max-h-[90vh] shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">Generate with AI</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <label className="block text-sm text-neutral-300 mb-2">Element Type</label>
            <div className="grid grid-cols-6 gap-2">
              {elementTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => { setSelectedType(type.name); setResult(null) }}
                  className={`p-2 rounded-lg text-center transition-colors ${
                    selectedType === type.name
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
                  }`}
                >
                  <div className="text-lg mb-1">{ELEMENT_TYPE_ICONS[type.name] || '📄'}</div>
                  <div className="text-xs truncate">{type.name}</div>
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
              placeholder="e.g., A table showing monthly sales data with product names, units sold, and revenue"
              className="w-full px-3 py-2 bg-neutral-700 border border-neutral-600 rounded-lg text-neutral-100 h-20 resize-none"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-900/30 border border-red-700 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          {result && (
            <div>
              <label className="block text-sm text-neutral-300 mb-2">Preview</label>
              <div className="p-4 bg-neutral-900 rounded-lg border border-neutral-700 min-h-[100px]">
                {renderPreview()}
              </div>
            </div>
          )}

          {result && (
            <div>
              <label className="block text-sm text-neutral-300 mb-2">Raw JSON</label>
              <pre className="p-3 bg-neutral-900 rounded-lg text-xs text-neutral-400 overflow-x-auto max-h-32">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="flex gap-2 p-4 border-t border-neutral-700">
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || !selectedType || isGenerating}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
              Insert Element
            </button>
          )}
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="px-3 py-2 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded-lg transition-colors text-sm"
          >
            {showDebug ? 'Hide' : 'Debug'}
          </button>
        </div>

        {showDebug && (
          <div className="p-4 border-t border-neutral-700 space-y-4">
            <div>
              <label className="block text-sm text-neutral-300 mb-2">
                Manual JSON Input
              </label>
              <textarea
                value={manualJson}
                onChange={(e) => setManualJson(e.target.value)}
                placeholder='{"text": "Hello World", "level": 1}'
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-600 rounded-lg text-neutral-100 font-mono text-xs h-24 resize-none"
              />
              <button
                onClick={handleInsertManual}
                className="mt-2 px-3 py-1 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded text-sm"
              >
                Parse & Preview
              </button>
            </div>
            
            {debugInfo.prompt && (
              <div>
                <label className="block text-sm text-neutral-300 mb-2">System Prompt Sent</label>
                <pre className="p-3 bg-neutral-900 rounded text-xs text-neutral-400 overflow-x-auto max-h-32">
                  {debugInfo.prompt}
                </pre>
              </div>
            )}
            
            {debugInfo.response && (
              <div>
                <label className="block text-sm text-neutral-300 mb-2">Debug Info</label>
                <div className="p-3 bg-neutral-900 rounded text-xs text-neutral-400">
                  {debugInfo.response}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

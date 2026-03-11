import { useState, useEffect } from 'react'
import type { ElementType } from '../../../../shared/types'

interface ElementGalleryProps {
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
  custom: '⚡',
  clock: '🕒',
  timer: '⏱️',
  weather: '⛅',
  rss: '📰'
}

export function ElementGallery({ onClose, documentId }: ElementGalleryProps) {
  const [elementTypes, setElementTypes] = useState<ElementType[]>([])

  useEffect(() => {
    window.api.getElementTypes().then(types => {
      // Exclude 'custom' from the standard gallery as it's for AI generation
      setElementTypes(types.filter(t => t.name !== 'custom'))
    })
  }, [])

  const handleInsert = (elementType: ElementType) => {
    if (!documentId) {
      alert('Please select a document first')
      return
    }

    // Insert with empty/default properties
    window.api.createCustomElement({
      element_type_id: elementType.id,
      document_id: documentId,
      properties: {}
    }).then(() => {
      onClose()
    }).catch(err => {
      console.error('Failed to insert element:', err)
      alert(err instanceof Error ? err.message : String(err))
    })
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-neutral-800 rounded-xl w-full max-w-2xl max-h-[80vh] shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">Element Gallery</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {elementTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => handleInsert(type)}
                className="p-4 bg-neutral-900 border border-neutral-700 hover:border-blue-500 rounded-lg flex flex-col items-center justify-center gap-2 transition-colors group"
              >
                <div className="text-3xl mb-1 group-hover:scale-110 transition-transform">
                  {ELEMENT_TYPE_ICONS[type.name] || '📄'}
                </div>
                <div className="text-sm text-neutral-300 font-medium capitalize">
                  {type.name}
                </div>
                <div className="text-xs text-neutral-500 line-clamp-1">
                  {type.category}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

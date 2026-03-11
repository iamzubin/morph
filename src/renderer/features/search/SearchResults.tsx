import type { DocumentSummary } from '../../../shared/types'

interface SearchResultsProps {
  results: DocumentSummary[]
  isLoading: boolean
  onSelect: (id: string) => void
  onClose: () => void
  isOpen: boolean
  query: string
}

export function SearchResults({
  results,
  isLoading,
  onSelect,
  onClose,
  isOpen,
  query
}: SearchResultsProps) {
  if (!isOpen) return null

  return (
    <div className="absolute top-full left-0 right-0 bg-neutral-800 border border-neutral-700 rounded-b-lg shadow-xl max-h-64 overflow-y-auto z-50">
      {isLoading ? (
        <div className="p-4 text-sm text-neutral-500">Searching...</div>
      ) : results.length === 0 ? (
        <div className="p-4 text-sm text-neutral-500">
          {query ? `No results for "${query}"` : 'Start typing to search...'}
        </div>
      ) : (
        <div>
          {results.map((doc) => (
            <button
              key={doc.id}
              onClick={() => {
                onSelect(doc.id)
                onClose()
              }}
              className="w-full px-4 py-3 text-left border-b border-neutral-700 last:border-b-0 hover:bg-neutral-750 transition-colors"
            >
              <div className="font-medium text-sm text-neutral-200 truncate">
                {doc.title || 'Untitled'}
              </div>
              <div className="text-xs text-neutral-500 mt-0.5">
                {doc.block_count} block{doc.block_count !== 1 ? 's' : ''}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

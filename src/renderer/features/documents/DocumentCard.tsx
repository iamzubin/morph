import type { DocumentSummary } from '../../../shared/types'

interface DocumentCardProps {
  document: DocumentSummary
  isSelected: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  showTrashActions?: boolean
  onRestore?: () => void
  onPermanentDelete?: () => void
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`

  return date.toLocaleDateString()
}

export function DocumentCard({ 
  document, 
  isSelected, 
  onSelect, 
  onDelete,
  showTrashActions = false,
  onRestore,
  onPermanentDelete
}: DocumentCardProps) {
  return (
    <div
      onClick={() => !showTrashActions && onSelect(document.id)}
      className={`
        px-3 py-2 cursor-pointer border-b border-neutral-800 group
        transition-colors duration-100
        ${isSelected
          ? 'bg-neutral-700 text-neutral-100'
          : showTrashActions
            ? 'bg-neutral-800/50 text-neutral-400'
            : 'text-neutral-300 hover:bg-neutral-800'
        }
      `}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium truncate flex-1">
          {document.title || 'Untitled'}
        </span>
        {showTrashActions ? (
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRestore?.()
              }}
              className="text-xs text-green-400 hover:text-green-300"
              title="Restore document"
            >
              Restore
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                if (confirm('Permanently delete this document? This cannot be undone.')) {
                  onPermanentDelete?.()
                }
              }}
              className="text-xs text-red-400 hover:text-red-300"
              title="Delete permanently"
            >
              Delete
            </button>
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(document.id)
            }}
            className="opacity-0 group-hover:opacity-100 text-neutral-500 hover:text-red-400 text-xs ml-2 transition-opacity"
            title="Delete document"
          >
            X
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 mt-0.5">
        <span className="text-xs text-neutral-500">
          {formatDate(document.updated_at)}
        </span>
        <span className="text-xs text-neutral-600">
          {document.block_count} block{document.block_count !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  )
}

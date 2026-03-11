import type { DocumentSummary } from '../../../shared/types'

interface DocumentCardProps {
  document: DocumentSummary
  isSelected: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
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

export function DocumentCard({ document, isSelected, onSelect, onDelete }: DocumentCardProps) {
  return (
    <div
      onClick={() => onSelect(document.id)}
      className={`
        px-3 py-2 cursor-pointer border-b border-neutral-800 group
        transition-colors duration-100
        ${isSelected
          ? 'bg-neutral-700 text-neutral-100'
          : 'text-neutral-300 hover:bg-neutral-800'
        }
      `}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium truncate flex-1">
          {document.title || 'Untitled'}
        </span>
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

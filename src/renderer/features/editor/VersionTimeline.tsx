import { useEffect, useState, useCallback } from 'react'
import { useVersionStore } from '../../stores/versionStore'

interface VersionTimelineProps {
  documentId: string
  currentContent?: string
  onRestore?: (content: string) => void
  onClose?: () => void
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

export function VersionTimeline({ documentId, currentContent, onRestore, onClose }: VersionTimelineProps) {
  const { versions, isLoading, loadVersions, restoreVersion, deleteVersion, createVersion, setIsOpen } = useVersionStore()
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (documentId) {
      loadVersions(documentId)
    }
  }, [documentId, loadVersions])

  const handleSaveNow = useCallback(async () => {
    if (!currentContent || currentContent.length < 10) {
      alert('Not enough content to save a version')
      return
    }
    setIsSaving(true)
    try {
      await createVersion(documentId, 'Manual snapshot', currentContent)
    } catch (err) {
      console.error('Failed to save version:', err)
    } finally {
      setIsSaving(false)
    }
  }, [documentId, currentContent, createVersion])

  const handleRestore = async (versionId: string) => {
    setRestoringId(versionId)
    try {
      const content = await restoreVersion(versionId)
      onRestore?.(content)
      setIsOpen(false)
      onClose?.()
    } catch (err) {
      console.error('Failed to restore version:', err)
    } finally {
      setRestoringId(null)
    }
  }

  const handleDelete = async (versionId: string) => {
    if (confirm('Delete this version? This cannot be undone.')) {
      await deleteVersion(versionId)
    }
  }

  return (
    <div className="absolute right-0 top-0 bottom-0 w-80 bg-neutral-800 border-l border-neutral-700 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-neutral-700">
        <h2 className="text-sm font-medium text-neutral-200">Version History</h2>
        <button
          onClick={() => {
            setIsOpen(false)
            onClose?.()
          }}
          className="text-neutral-400 hover:text-neutral-200"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <button
          onClick={handleSaveNow}
          disabled={isSaving}
          className="w-full mb-3 px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-600 text-white text-sm rounded transition-colors"
        >
          {isSaving ? 'Saving...' : 'Save Version Now'}
        </button>
        
        {isLoading ? (
          <div className="p-4 text-sm text-neutral-500">Loading versions...</div>
        ) : versions.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">
            No versions yet. Versions are saved automatically as you edit.
          </div>
        ) : (
          <div className="space-y-1">
            {versions.map((version, index) => (
              <div
                key={version.id}
                className="group p-3 rounded-lg bg-neutral-900 hover:bg-neutral-750 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="text-xs text-neutral-400">
                      {formatDate(version.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleRestore(version.id)}
                      disabled={restoringId === version.id}
                      className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50"
                    >
                      {restoringId === version.id ? 'Restoring...' : 'Restore'}
                    </button>
                    <button
                      onClick={() => handleDelete(version.id)}
                      className="text-xs text-neutral-500 hover:text-red-400"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-1 text-sm text-neutral-300 truncate">
                  {version.title || 'Untitled'}
                </div>
                <div className="mt-1 text-xs text-neutral-500">
                  {version.content.length} characters
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-neutral-700">
        <button
          onClick={() => {
            setIsOpen(false)
            onClose?.()
          }}
          className="w-full px-3 py-2 text-sm rounded bg-neutral-700 text-neutral-300 hover:bg-neutral-600 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  )
}

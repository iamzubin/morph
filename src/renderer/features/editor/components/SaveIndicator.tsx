import { useEditorStore } from '../../../stores/editorStore'

export function SaveIndicator() {
  const { isDirty, isSaving, lastSaved } = useEditorStore()

  const getStatusText = () => {
    if (isSaving) return 'Saving...'
    if (isDirty) return 'Unsaved changes'
    if (lastSaved) {
      const seconds = Math.floor((Date.now() - lastSaved) / 1000)
      if (seconds < 60) return 'Saved just now'
      if (seconds < 3600) return `Saved ${Math.floor(seconds / 60)}m ago`
      return `Saved ${Math.floor(seconds / 3600)}h ago`
    }
    return 'All changes saved'
  }

  const getStatusColor = () => {
    if (isSaving) return 'text-yellow-400'
    if (isDirty) return 'text-orange-400'
    return 'text-neutral-500'
  }

  return (
    <div className={`flex items-center gap-2 text-xs ${getStatusColor()}`}>
      {isSaving && (
        <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {!isSaving && isDirty && (
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
        </svg>
      )}
      {!isSaving && !isDirty && lastSaved && (
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      )}
      <span>{getStatusText()}</span>
    </div>
  )
}

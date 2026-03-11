import { useState } from 'react'

interface DeleteDocumentDialogProps {
  isOpen: boolean
  documentTitle: string
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteDocumentDialog({
  isOpen,
  documentTitle,
  onConfirm,
  onCancel
}: DeleteDocumentDialogProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-neutral-800 border border-neutral-700 rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-4 border-b border-neutral-700">
          <h2 className="text-lg font-semibold text-neutral-100">Delete Document</h2>
        </div>
        
        <div className="p-4">
          <p className="text-neutral-300 mb-2">
            Are you sure you want to delete{' '}
            <span className="font-medium text-neutral-100">
              "{documentTitle || 'Untitled'}"
            </span>
            ?
          </p>
          <p className="text-sm text-neutral-500">
            This action cannot be undone. All content in this document will be permanently deleted.
          </p>
        </div>
        
        <div className="p-4 border-t border-neutral-700 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-neutral-300 hover:text-neutral-100 hover:bg-neutral-700 rounded transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

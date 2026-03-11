import { useEffect, useState } from 'react'
import { useDocumentStore } from '../../stores/documentStore'
import { DocumentCard } from './DocumentCard'
import { DeleteDocumentDialog } from './DeleteDocumentDialog'
import type { DocumentSummary } from '../../../shared/types'

export function DocumentList() {
  const {
    documents,
    currentDocument,
    isLoading,
    loadDocuments,
    selectDocument,
    deleteDocument,
    createDocument
  } = useDocumentStore()

  const [documentToDelete, setDocumentToDelete] = useState<DocumentSummary | null>(null)

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  const handleDeleteClick = (id: string) => {
    const doc = documents.find(d => d.id === id)
    if (doc) {
      setDocumentToDelete(doc)
    }
  }

  const handleConfirmDelete = async () => {
    if (documentToDelete) {
      await deleteDocument(documentToDelete.id)
      setDocumentToDelete(null)
    }
  }

  const handleCancelDelete = () => {
    setDocumentToDelete(null)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-2">
        <button
          onClick={() => createDocument()}
          className="w-full px-3 py-1.5 text-sm rounded bg-neutral-700 text-neutral-200 hover:bg-neutral-600 transition-colors"
        >
          + New Document
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading && documents.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">Loading...</div>
        ) : documents.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">No documents yet</div>
        ) : (
          documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              isSelected={currentDocument?.id === doc.id}
              onSelect={selectDocument}
              onDelete={handleDeleteClick}
            />
          ))
        )}
      </div>

      <DeleteDocumentDialog
        isOpen={documentToDelete !== null}
        documentTitle={documentToDelete?.title || ''}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  )
}

import { useEffect } from 'react'
import { useDocumentStore } from '../../stores/documentStore'
import { DocumentCard } from './DocumentCard'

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

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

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
              onDelete={deleteDocument}
            />
          ))
        )}
      </div>
    </div>
  )
}

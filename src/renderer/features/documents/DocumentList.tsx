import { useEffect, useState, useCallback } from 'react'
import { useDocumentStore } from '../../stores/documentStore'
import { DocumentCard } from './DocumentCard'
import { DeleteDocumentDialog } from './DeleteDocumentDialog'
import { SearchBar } from '../search/SearchBar'
import { SearchResults } from '../search/SearchResults'
import type { DocumentSummary } from '../../../shared/types'

export function DocumentList() {
  const {
    documents,
    currentDocument,
    isLoading: isLoadingDocs,
    loadDocuments,
    selectDocument,
    deleteDocument,
    createDocument
  } = useDocumentStore()

  const [documentToDelete, setDocumentToDelete] = useState<DocumentSummary | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<DocumentSummary[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (searchQuery.trim()) {
        setIsSearching(true)
        try {
          const results = await window.api.searchDocuments(searchQuery)
          setSearchResults(results)
        } catch (err) {
          console.error('Search failed:', err)
        }
        setIsSearching(false)
      } else {
        setSearchResults([])
      }
    }, 150) // 150ms debounce

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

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

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    setShowSearchResults(true)
  }, [])

  const handleSearchSelect = useCallback((id: string) => {
    selectDocument(id)
    setSearchQuery('')
    setShowSearchResults(false)
  }, [selectDocument])

  const handleSearchClose = useCallback(() => {
    setShowSearchResults(false)
    setSearchQuery('')
  }, [])

  const displayDocuments = searchQuery.trim() ? searchResults : documents
  const isLoading = isLoadingDocs || isSearching

  return (
    <div className="flex flex-col h-full">
      <div className="relative">
        <SearchBar onSearch={handleSearchChange} />
        <SearchResults
          results={searchResults}
          isLoading={isSearching}
          onSelect={handleSearchSelect}
          onClose={handleSearchClose}
          isOpen={showSearchResults && searchQuery.trim().length > 0}
          query={searchQuery}
        />
      </div>

      <div className="p-2">
        <button
          onClick={() => createDocument()}
          className="w-full px-3 py-1.5 text-sm rounded bg-neutral-700 text-neutral-200 hover:bg-neutral-600 transition-colors"
        >
          + New Document
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading && displayDocuments.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">Loading...</div>
        ) : displayDocuments.length === 0 ? (
          <div className="p-4 text-sm text-neutral-500">
            {searchQuery ? `No results for "${searchQuery}"` : 'No documents yet'}
          </div>
        ) : (
          displayDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              isSelected={currentDocument?.id === doc.id}
              onSelect={(id) => {
                selectDocument(id)
                setSearchQuery('')
                setShowSearchResults(false)
              }}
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

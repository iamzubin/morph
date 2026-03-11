import React, { useState, useEffect, useCallback } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { DocumentList } from './features/documents/DocumentList'
import { Editor } from './features/editor/Editor'
import { VersionTimeline } from './features/editor/VersionTimeline'
import { CommandManager } from './features/commands/CommandManager'
import { LLMSettings } from './features/settings/LLMSettings'
import { ToastContainer } from './components/ui/Toast'
import { ThemeToggle } from './components/ui/ThemeToggle'
import { ThemeProvider } from './contexts/ThemeContext'
import { SaveIndicator } from './features/editor/components/SaveIndicator'
import { useDocumentStore } from './stores/documentStore'
import { useEditorStore } from './stores/editorStore'
import { useCommandStore } from './stores/commandStore'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import type { LLMConfig } from '../shared/types'

function AppContent() {
  const { currentDocument, createDocument } = useDocumentStore()
  const { save } = useEditorStore()
  const { openPalette } = useCommandStore()
  const [showSettings, setShowSettings] = useState(false)
  const [showTimeline, setShowTimeline] = useState(false)
  const [showCommands, setShowCommands] = useState(false)
  const [llmConfig, setLlmConfigState] = useState<LLMConfig>({
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3',
    apiKey: ''
  })
  const [isLoadingConfig, setIsLoadingConfig] = useState(true)

  useEffect(() => {
    window.api.getLLMConfig()
      .then(config => {
        if (config) {
          setLlmConfigState(config)
        }
      })
      .catch(err => console.error('Failed to load LLM config:', err))
      .finally(() => setIsLoadingConfig(false))
  }, [])

  const handleCloseDocument = useCallback(() => {
    if (currentDocument) {
      if (confirm(`Delete "${currentDocument.title}"? It will be moved to trash.`)) {
        useDocumentStore.getState().deleteDocument(currentDocument.id)
      }
    }
  }, [currentDocument])

  // Register keyboard shortcuts
  useKeyboardShortcuts({
    onSave: () => {
      // Save is handled automatically by the editor store
      console.log('[Keyboard] Save shortcut pressed')
    },
    onNewDocument: () => {
      createDocument()
    },
    onOpenCommandPalette: () => {
      openPalette()
    },
    onCloseDocument: handleCloseDocument
  })

  const handleEditorUpdate = useCallback(
    (html: string) => {
      if (currentDocument) {
        save(currentDocument.id, html)
      }
    },
    [currentDocument, save]
  )

  const handleSaveLLMConfig = async (config: LLMConfig) => {
    await window.api.setLLMConfig(config)
    setLlmConfigState(config)
  }

  const handleTestLLM = async () => {
    return window.api.testLLMConnection()
  }

  return (
    <div className="h-screen flex bg-neutral-900 text-neutral-100">
      <Sidebar
        footer={
          <div className="p-2 space-y-2">
            <button
              onClick={() => setShowCommands(true)}
              className="w-full px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm font-medium rounded flex items-center gap-2 transition-colors"
              title="Manage Commands"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
              Commands
            </button>
            <button
              onClick={() => useDocumentStore.getState().setShowTrash(true)}
              className="w-full px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm font-medium rounded flex items-center gap-2 transition-colors"
              title="View Trash"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
              Trash
            </button>
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowSettings(true)}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded flex items-center gap-2 transition-colors"
                title="LLM Settings"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                Settings
              </button>
              <ThemeToggle />
            </div>
          </div>
        }
      >
        <DocumentList />
      </Sidebar>

      <main className="flex-1 flex flex-col overflow-hidden">
        {showSettings ? (
          <LLMSettings
            config={llmConfig}
            onSave={handleSaveLLMConfig}
            onTest={handleTestLLM}
            onClose={() => setShowSettings(false)}
          />
        ) : currentDocument ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-700 bg-neutral-800">
              <h1 className="text-sm font-medium text-neutral-200 truncate">
                {currentDocument.title}
              </h1>
              <div className="flex items-center gap-2">
                <SaveIndicator />
                <button
                  onClick={() => setShowTimeline(true)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-700 rounded transition-colors"
                  title="Version History"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </button>
              </div>
            </div>
            <Editor
              content={currentDocument.blocks?.[0]?.content?.text || ''}
              onUpdate={handleEditorUpdate}
              key={currentDocument.id}
              documentId={currentDocument.id}
              blockId={currentDocument.blocks?.[0]?.id}
            />
            {showTimeline && (
              <VersionTimeline
                documentId={currentDocument.id}
                onClose={() => setShowTimeline(false)}
              />
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-neutral-500">Select or create a document to start editing</p>
          </div>
        )}
      </main>

      {showCommands && (
        <CommandManager onClose={() => setShowCommands(false)} />
      )}

      <ToastContainer />
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
}

export default App

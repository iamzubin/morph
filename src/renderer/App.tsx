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
import type { LLMConfig, CustomElement } from '../shared/types'

function AppContent() {
  const { currentDocument, createDocument } = useDocumentStore()
  const { save } = useEditorStore()
  const { openPalette } = useCommandStore()
  const [showSettings, setShowSettings] = useState(false)
  const [showTimeline, setShowTimeline] = useState(false)
  const [showCommands, setShowCommands] = useState(false)
  const [showElements, setShowElements] = useState(false)
  const [elements, setElements] = useState<CustomElement[]>([])
  const [editorContent, setEditorContent] = useState('')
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

  useEffect(() => {
    if (currentDocument?.id && showElements) {
      window.api.getCustomElements(currentDocument.id)
        .then(setElements)
        .catch(err => console.error('Failed to load elements:', err))
    }
  }, [currentDocument?.id, showElements])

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
    (data: any[]) => {
      setEditorContent(JSON.stringify(data))
      if (currentDocument) {
        save(currentDocument.id, data)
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
              onClick={() => setShowElements(true)}
              className="w-full px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm font-medium rounded flex items-center gap-2 transition-colors"
              title="View Elements"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              Elements
            </button>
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
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between px-6 py-2 border-b border-neutral-800/50 bg-[#171717] z-10">
                <h1 className="text-xs font-bold text-neutral-500 uppercase tracking-widest truncate">
                  {currentDocument.title}
                </h1>
                <div className="flex items-center gap-3">
                  <SaveIndicator />
                  <button
                    onClick={() => setShowTimeline(true)}
                    className="p-1 text-neutral-500 hover:text-neutral-200 transition-colors"
                    title="Version History"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </button>
                </div>
              </div>
              <Editor
                initialBlocks={currentDocument.blocks?.map(b => {
                let bnBlock: any = null;
                
                if (typeof b.content === 'string') {
                   try {
                     bnBlock = JSON.parse(b.content);
                   } catch (e) {
                     bnBlock = {
                       type: 'paragraph',
                       content: [{ type: 'text', text: b.content, styles: {} }]
                     };
                   }
                } else if (b.content && typeof b.content === 'object') {
                   bnBlock = b.content;
                }

                const blockType = bnBlock?.type || b.type || 'paragraph';
                const finalType = ['paragraph', 'heading', 'bulletListItem', 'numberedListItem', 'checkListItem', 'image', 'audio', 'video', 'file', 'table', 'codeBlock', 'quote', 'divider', 'timer', 'clock', 'weather', 'rss', 'custom_element'].includes(blockType) 
                  ? blockType 
                  : 'paragraph';

                return {
                  id: b.id,
                  type: finalType,
                  props: bnBlock?.props || {},
                  content: bnBlock?.content || (finalType === 'paragraph' ? [{ type: 'text', text: '', styles: {} }] : undefined),
                  children: bnBlock?.children || []
                };
              })}
              onUpdate={handleEditorUpdate}
              key={currentDocument.id}
              documentId={currentDocument.id}
              blockId={currentDocument.blocks?.[0]?.id}
            />
            {showTimeline && (
              <VersionTimeline
                documentId={currentDocument.id}
                currentContent={editorContent}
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

      {showElements && (
        <div className="absolute left-64 top-0 bottom-0 w-80 bg-neutral-800 border-r border-neutral-700 flex flex-col z-40">
          <div className="flex items-center justify-between p-4 border-b border-neutral-700">
            <h2 className="text-lg font-medium text-neutral-100">Elements</h2>
            <button
              onClick={() => setShowElements(false)}
              className="text-neutral-400 hover:text-neutral-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {!currentDocument ? (
              <p className="text-neutral-500 text-sm">Open a document to see elements</p>
            ) : elements.length === 0 ? (
              <div className="text-center">
                <p className="text-neutral-500 text-sm mb-4">No elements yet</p>
                <p className="text-neutral-600 text-xs">Use <code className="bg-neutral-700 px-1 rounded">/generate</code> in the editor to create elements</p>
              </div>
            ) : (
              <div className="space-y-3">
                {elements.map((el) => (
                  <div key={el.id} className="p-3 bg-neutral-900 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-blue-400 uppercase">{el.element_type_id}</span>
                      <button
                        onClick={() => {
                          window.api.deleteCustomElement(el.id).then(() => {
                            setElements(elements.filter(e => e.id !== el.id))
                          })
                        }}
                        className="text-xs text-neutral-500 hover:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                    <pre className="text-xs text-neutral-400 overflow-x-auto max-h-32">
                      {JSON.stringify(el.properties, null, 2).slice(0, 500)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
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

import { useState, useCallback, useRef, useEffect, useMemo, ReactNode } from 'react'
import { BlockNoteView } from "@blocknote/mantine"
import { useCreateBlockNote, SuggestionMenuController, SideMenuController, SideMenu, DragHandleMenu, RemoveBlockItem, BlockColorsItem, useBlockNoteEditor, useComponentsContext, useExtensionState } from "@blocknote/react"
import { getDefaultReactSlashMenuItems } from "@blocknote/react"
import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core"
import { SideMenuExtension } from "@blocknote/core/extensions"
import "@blocknote/mantine/style.css"

import { TimerBlock, ClockBlock, WeatherBlock, RSSBlock, CustomElementBlock } from '../elements/renderers/blockSpecs'

import { VersionTimeline } from './VersionTimeline'
import { InlineGeneration } from '../elements/generator/InlineGeneration'
import { ElementGallery } from '../elements/gallery/ElementGallery'
import { useCommandStore } from '../../stores/commandStore'
import { useVersionStore } from '../../stores/versionStore'
import type { Command, CommandContext, CommandResult } from '../../../shared/types'

const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    timer: TimerBlock() as any,
    clock: ClockBlock() as any,
    weather: WeatherBlock() as any,
    rss: RSSBlock() as any,
    custom_element: CustomElementBlock() as any
  }
});

function CustomDragHandleMenu({ onEdit }: { onEdit: (block: any) => void }) {
  return (
    <DragHandleMenu>
      <RemoveBlockItem>Delete</RemoveBlockItem>
      <BlockColorsItem>Colors</BlockColorsItem>
      <EditWithAIItem onEdit={onEdit}>
        Edit with AI
      </EditWithAIItem>
    </DragHandleMenu>
  );
}
function EditWithAIItem(props: { children: ReactNode, onEdit: (block: any) => void }) {
  const editor = useBlockNoteEditor();
  const Components = useComponentsContext()!;
  
  const block = useExtensionState(SideMenuExtension, {
    selector: (state) => state?.block,
  });

  if (!block) {
    return null;
  }

  return (
    <Components.Generic.Menu.Item
      onClick={() => {
        props.onEdit(block);
      }}
      icon={<span>✨</span>}
    >
      {props.children}
    </Components.Generic.Menu.Item>
  );
}

import { validateComponentCode } from '../elements/generator/validator'

interface EditorProps {
  initialBlocks?: any[]
  onUpdate?: (data: any[]) => void
  editable?: boolean
  documentId?: string
  blockId?: string
}

export function Editor({ initialBlocks, onUpdate, editable = true, documentId, blockId }: EditorProps) {
  const [showVersionTimeline, setShowVersionTimeline] = useState(false)
  const [showInlineGeneration, setShowInlineGeneration] = useState(false)
  const [showElementGallery, setShowElementGallery] = useState(false)
  const [palettePosition, setPalettePosition] = useState({ x: 0, y: 0 })
  const [editingBlock, setEditingBlock] = useState<any>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)
  const [debugData, setDebugData] = useState<{ request: any, response: any } | null>(null)
  const mousePosRef = useRef({ x: 0, y: 0 })
  const { createVersion } = useVersionStore()
  const lastSaveRef = useRef<number>(0)
  const titleRef = useRef<string>('Untitled')

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  const handleDragHandleAI = useCallback((block: any) => {
    setEditingBlock(block)
    
    const el = document.querySelector(`[data-id="${block.id}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      setPalettePosition({ 
        x: Math.max(10, rect.left + (rect.width / 2) - 200), 
        y: Math.max(10, rect.top - 60)
      })
    } else {
      setPalettePosition({ 
        x: Math.max(10, mousePosRef.current.x - 200), 
        y: Math.max(10, mousePosRef.current.y - 60) 
      })
    }
    
    setShowInlineGeneration(true)
  }, [setEditingBlock, setPalettePosition, setShowInlineGeneration])

  const handleSlashGenerate = useCallback(() => {
    setEditingBlock(null)
    
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      setPalettePosition({ 
        x: Math.max(10, rect.left), 
        y: Math.max(10, rect.top - 60)
      });
    } else {
      setPalettePosition({ 
        x: Math.max(10, mousePosRef.current.x - 200), 
        y: Math.max(10, mousePosRef.current.y - 60) 
      });
    }
    
    setShowInlineGeneration(true)
  }, [setEditingBlock, setPalettePosition, setShowInlineGeneration])

  const editor = useCreateBlockNote({
    schema,
    initialContent: initialBlocks && initialBlocks.length > 0 && initialBlocks.every(b => b.type && b.id) ? initialBlocks : undefined,
  });

  const updateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Whenever editor document updates, pass to onUpdate
  useEffect(() => {
    if (!editor) return
    
    const updateHandler = () => {
      const data = editor.document
      
      if (updateTimerRef.current) {
        clearTimeout(updateTimerRef.current);
      }

      updateTimerRef.current = setTimeout(() => {
        onUpdate?.(data)
        
        if (documentId) {
          const now = Date.now()
          const str = JSON.stringify(data)
          if (now - lastSaveRef.current > 30000 && str.length > 100) {
            lastSaveRef.current = now
            createVersion(documentId, titleRef.current || 'Untitled', str)
          }
        }
      }, 500);
    }
    
    // Subscribe to editor updates
    editor.onEditorContentChange(updateHandler)

    return () => {
      if (updateTimerRef.current) {
        clearTimeout(updateTimerRef.current);
      }
    }
  }, [editor, onUpdate, documentId, createVersion])

  const handleRestoreVersion = useCallback((restoredContent: string) => {
    if (editor) {
      try {
        const parsed = JSON.parse(restoredContent)
        editor.replaceBlocks(editor.document, parsed)
      } catch (e) {
        console.error("Failed to restore version", e)
      }
    }
  }, [editor])

  const handleGenerate = async (prompt: string) => {
    if (!documentId || !editor) return
    const request = { prompt, type: 'custom' };
    setIsGenerating(true)
    setGenerationError(null)
    
    let targetBlock = editingBlock;
    if (!targetBlock) {
       const pos = editor.getTextCursorPosition().block;
       const inserted = editor.insertBlocks([{ 
         type: "custom_element", 
         props: { 
           code: "",
           propsData: "{}",
           isConfigured: "false"
         } as any 
       }], pos, "after");
       targetBlock = inserted[0];
    } else {
       editor.updateBlock(targetBlock, {
         props: { ...targetBlock.props, code: "" } as any
       });
    }

    let finalResponse = null;
    let autoRetryCount = 0;
    const MAX_AUTO_RETRY = 2;
    let currentPrompt = prompt;

    while (autoRetryCount <= MAX_AUTO_RETRY) {
      try {
        const response = await window.api.generateElement(currentPrompt, 'custom')
        finalResponse = response;
        
        if (response.success && response.result && response.result.code) {
          const validation = validateComponentCode(response.result.code as string);
          
          if (validation.success) {
            setDebugData({ request, response });
            editor.updateBlock(targetBlock, {
              type: "custom_element",
              props: {
                code: response.result.code || "",
                propsData: JSON.stringify(response.result.props || {}),
                isConfigured: "true"
              } as any
            });
            break; 
          } else {
            console.warn(`[Generation] Validation failed (Attempt ${autoRetryCount + 1}):`, validation.error);
            if (autoRetryCount < MAX_AUTO_RETRY) {
               currentPrompt = `The previous code had a compilation error: ${validation.error}. Please fix it and try again. User request: ${prompt}`;
               autoRetryCount++;
               continue;
            } else {
               const errorMsg = `Validation failed: ${validation.error}`;
               setGenerationError(errorMsg);
               setDebugData({ request, response: { ...response, error: errorMsg } });
            }
          }
        } else {
          setGenerationError(response.error || 'Failed to generate code');
          setDebugData({ request, response });
          break;
        }
      } catch (err) {
        setGenerationError(String(err));
        console.error('Generation failed:', err)
        break;
      }
    }

    setEditingBlock(null)
    setIsGenerating(false)
  }
  
  const getCustomSlashMenuItems = (editor: typeof schema.BlockNoteEditor) => {
    return [
      ...getDefaultReactSlashMenuItems(editor),
      {
        title: "Insert Element",
        onItemClick: () => setShowElementGallery(true),
        aliases: ["insert"],
        group: "Elements",
        icon: <span>🧩</span>,
        subtext: "Insert a new element"
      },
      {
        title: "Generate AI Element",
        onItemClick: () => handleSlashGenerate(),
        aliases: ["generate"],
        group: "Elements",
        icon: <span>✨</span>,
        subtext: "Generate an element using AI"
      },
      {
        title: "Timer",
        onItemClick: () => {
          editor.insertBlocks([{ type: "timer", props: { isConfigured: "false", duration: "300", label: "Timer" } as any }], editor.getTextCursorPosition().block, "after")
        },
        aliases: ["timer"],
        group: "Elements",
        icon: <span>⏱️</span>,
        subtext: "Insert a timer"
      },
      {
        title: "Clock",
        onItemClick: () => {
          editor.insertBlocks([{ type: "clock", props: { isConfigured: "false", timezone: "local", format: "12h", showDate: "true" } as any }], editor.getTextCursorPosition().block, "after")
        },
        aliases: ["clock"],
        group: "Elements",
        icon: <span>🕒</span>,
        subtext: "Insert a clock"
      },
      {
        title: "Weather",
        onItemClick: () => {
          editor.insertBlocks([{ type: "weather", props: { isConfigured: "false", location: "", unit: "celsius" } as any }], editor.getTextCursorPosition().block, "after")
        },
        aliases: ["weather"],
        group: "Elements",
        icon: <span>🌤️</span>,
        subtext: "Insert weather"
      },
      {
        title: "RSS Feed",
        onItemClick: () => {
          editor.insertBlocks([{ type: "rss", props: { isConfigured: "false", url: "", title: "RSS Feed", maxItems: "5" } as any }], editor.getTextCursorPosition().block, "after")
        },
        aliases: ["rss"],
        group: "Elements",
        icon: <span>📰</span>,
        subtext: "Insert RSS feed"
      }
    ]
  }

  if (!editor) return null

  return (
    <div className="flex-1 flex flex-col relative h-full w-full overflow-hidden bg-[#171717]" onClick={() => editor?.focus()}>
      {isGenerating && (
        <div className="absolute top-4 right-4 z-[60] flex items-center gap-2 px-3 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
          <span className="text-xs font-medium text-blue-400 font-inter">AI is thinking...</span>
        </div>
      )}
      {generationError && (
        <div className="absolute top-14 right-4 z-[60] flex flex-col gap-2 p-3 bg-red-900/60 border border-red-500/50 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300 max-w-sm shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between">
            <span className="text-xs font-medium text-red-100 leading-tight font-inter">AI failed to generate valid code: {generationError}</span>
            <button onClick={() => setGenerationError(null)} className="text-red-400 hover:text-red-200">
               <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div className="flex gap-2 mt-1">
             <button 
               onClick={() => {
                 setGenerationError(null);
                 setShowInlineGeneration(true);
               }}
               className="text-[10px] bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded font-bold transition-colors"
             >
               Try Again
             </button>
             <button 
               onClick={() => {
                 setIsGenerating(false);
               }}
               className="text-[10px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-3 py-1 rounded font-bold transition-colors"
             >
               See Details
             </button>
          </div>
        </div>
      )}
      <div className="flex-1 w-full h-full bn-editor-container" onClick={(e) => e.stopPropagation()}>
        <BlockNoteView 
          editor={editor} 
          theme="dark"
          slashMenu={false}
          sideMenu={false}
          className="h-full w-full"
        >
          <SuggestionMenuController
            triggerCharacter={"/"}
            getItems={async (query) => {
              const items = getCustomSlashMenuItems(editor)
              return items.filter(i => 
                i.title.toLowerCase().includes(query.toLowerCase()) || 
                (i.aliases || []).some(a => a.toLowerCase().includes(query.toLowerCase()))
              )
            }}
          />
          <SideMenuController
            sideMenu={(props) => (
              <SideMenu {...props} dragHandleMenu={(p) => <CustomDragHandleMenu {...p} onEdit={handleDragHandleAI} />} />
            )}
          />
        </BlockNoteView>
        
        {showVersionTimeline && documentId && (
          <div className="absolute inset-y-0 right-0 z-[70] shadow-2xl">
            <VersionTimeline
              documentId={documentId}
              onRestore={handleRestoreVersion}
              onClose={() => setShowVersionTimeline(false)}
            />
          </div>
        )}
      </div>
      
      <InlineGeneration
        isOpen={showInlineGeneration}
        onClose={() => setShowInlineGeneration(false)}
        onGenerate={handleGenerate}
        position={palettePosition}
      />
      {showElementGallery && (
        <ElementGallery
          onClose={() => setShowElementGallery(false)}
          documentId={documentId}
        />
      )}

      {debugData && (
        <div className="fixed bottom-4 right-4 z-[100] w-96 max-h-[80vh] bg-neutral-900 border border-neutral-700 rounded-lg shadow-2xl flex flex-col">
          <div className="flex items-center justify-between p-3 border-b border-neutral-700">
            <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">AI Debug Info</h3>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(debugData.response, null, 2));
                  alert('Response copied to clipboard');
                }}
                className="text-[10px] bg-green-600 hover:bg-green-500 text-white px-2 py-1 rounded transition-colors"
              >
                Copy Response
              </button>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(debugData, null, 2));
                  alert('Full debug JSON copied to clipboard');
                }}
                className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded transition-colors"
              >
                Copy All
              </button>
              <button 
                onClick={() => setDebugData(null)}
                className="text-neutral-500 hover:text-neutral-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 font-mono text-[10px] space-y-4">
            <div>
              <div className="text-blue-400 mb-1 font-bold">REQUEST</div>
              <pre className="bg-black/30 p-2 rounded border border-white/5 whitespace-pre-wrap">{JSON.stringify(debugData.request, null, 2)}</pre>
            </div>
            <div>
              <div className="text-green-400 mb-1 font-bold">RESPONSE</div>
              <pre className="bg-black/30 p-2 rounded border border-white/5 whitespace-pre-wrap">{JSON.stringify(debugData.response, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

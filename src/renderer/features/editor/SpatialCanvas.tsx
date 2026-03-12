import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Block, Document } from '../../../shared/types'
import { useDocumentStore } from '../../stores/documentStore'
import { GridBlockWrapper } from './GridBlockWrapper'
import { InlineGeneration } from '../elements/generator/InlineGeneration'
import { LightweightEditor } from './LightweightEditor'
import { RSSRenderer, WeatherRenderer, ClockRenderer, TimerRenderer, CustomElementRenderer } from '../elements/renderers/index'
import { SaveIndicator } from './components/SaveIndicator'
import { VersionTimeline } from './VersionTimeline'

import { v4 as uuidv4 } from 'uuid'

const GRID_SIZE = 20;

interface SpatialCanvasProps {
  document: Document
  onUpdate: (data: any[]) => void
}

export function SpatialCanvas({ document: doc, onUpdate }: SpatialCanvasProps): React.ReactElement {
  const { updateBlockPosition, updateBlockSize } = useDocumentStore()
  const [showInlineGeneration, setShowInlineGeneration] = useState(false)
  const [palettePosition, setPalettePosition] = useState({ x: 0, y: 0 })
  const [showTimeline, setShowTimeline] = useState(false)
  const [editingBlock, setEditingBlock] = useState<Block | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target !== canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left) / GRID_SIZE);
    const y = Math.round((e.clientY - rect.top) / GRID_SIZE);

    setPalettePosition({ x: e.clientX, y: e.clientY });

    const newBlock: Block = {
      id: uuidv4(),
      document_id: doc.id,
      type: 'paragraph',
      content: { text: '' },
      order_index: (doc.blocks?.length || 0),
      x,
      y,
      w: 30,
      h: 4,
      created_at: Math.floor(Date.now() / 1000),
      updated_at: Math.floor(Date.now() / 1000)
    };

    const updatedBlocks = [...(doc.blocks || []), newBlock];
    onUpdate(updatedBlocks);
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (e.target !== canvasRef.current) return;
    setPalettePosition({ x: e.clientX, y: e.clientY });
    setShowInlineGeneration(true);
  }

  const handleBlockChange = (blockId: string, content: any) => {
    if (!doc.blocks) return;
    const updatedBlocks = doc.blocks.map(b => 
      b.id === blockId ? { ...b, content } : b
    );
    onUpdate(updatedBlocks);
  }

  const handleDragStop = async (blockId: string, x: number, y: number) => {
    const gridX = Math.round(x / GRID_SIZE);
    const gridY = Math.round(y / GRID_SIZE);
    await updateBlockPosition(blockId, gridX, gridY);
  }

  const handleResizeStop = async (blockId: string, w: number, h: number) => {
    const gridW = Math.round(w / GRID_SIZE);
    const gridH = Math.round(h / GRID_SIZE);
    await updateBlockSize(blockId, gridW, gridH);
  }

  const handleGenerate = async (prompt: string) => {
    if (!doc.id) return
    setIsGenerating(true)
    setGenerationError(null)
    
    const rect = canvasRef.current?.getBoundingClientRect();
    const x = Math.round(((palettePosition.x || 0) - (rect?.left || 0)) / GRID_SIZE);
    const y = Math.round(((palettePosition.y || 0) - (rect?.top || 0)) / GRID_SIZE);

    try {
      const response = await window.api.generateElement(prompt, 'custom')
      if (response.success && response.result) {
        const newBlock: Block = {
          id: uuidv4(),
          document_id: doc.id,
          type: 'custom_element',
          content: { 
            code: response.result.code || "",
            propsData: JSON.stringify(response.result.props || {}),
            isConfigured: "true"
          } as any,
          order_index: (doc.blocks?.length || 0),
          x,
          y,
          w: 40,
          h: 15,
          created_at: Math.floor(Date.now() / 1000),
          updated_at: Math.floor(Date.now() / 1000)
        };
        onUpdate([...(doc.blocks || []), newBlock]);
      } else {
        setGenerationError(response.error || 'Failed to generate')
      }
    } catch (err) {
      setGenerationError(String(err))
      console.error('Generation failed:', err)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleBlockDelete = (blockId: string) => {
    if (!doc.blocks) return;
    const updatedBlocks = doc.blocks.filter(b => b.id !== blockId);
    onUpdate(updatedBlocks);
  }

  const handleBlockAI = (block: Block) => {
    setEditingBlock(block);
    // Position palette near the block
    const el = document.querySelector(`[data-id="${block.id}"]`);
    if (el) {
       const rect = el.getBoundingClientRect();
       setPalettePosition({ x: rect.left, y: rect.top - 60 });
    }
    setShowInlineGeneration(true);
  }

  const renderBlockContent = (block: Block) => {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        return (
          <LightweightEditor 
            content={typeof block.content === 'string' ? block.content : (block.content as any).text || ''}
            onChange={(html) => handleBlockChange(block.id, { text: html })}
            autoFocus={true}
          />
        )
      case 'rss':
        return <RSSRenderer id={block.id} type={block.type} properties={block.content.props as any || {}} />
      case 'weather':
        return <WeatherRenderer id={block.id} type={block.type} properties={block.content.props as any || {}} />
      case 'clock':
        return <ClockRenderer id={block.id} type={block.type} properties={block.content.props as any || {}} />
      case 'timer':
        return <TimerRenderer id={block.id} type={block.type} properties={block.content.props as any || {}} />
      case 'custom_element':
        return <CustomElementRenderer id={block.id} type={block.type} properties={block.content.props as any || {}} />
      default:
        return (
          <div className="p-2 text-xs text-neutral-500 bg-neutral-800/50 rounded border border-neutral-700 h-full w-full overflow-hidden">
            {block.type}: {JSON.stringify(block.content)}
          </div>
        )
    }
  }

  return (
    <div className="flex-1 flex flex-col relative h-full w-full overflow-hidden bg-[#171717]">
      {isGenerating && (
        <div className="absolute top-4 right-20 z-[60] flex items-center gap-2 px-3 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
          <span className="text-xs font-medium text-blue-400 font-inter">AI is thinking...</span>
        </div>
      )}

      {generationError && (
        <div className="absolute top-14 right-6 z-[60] flex flex-col gap-2 p-3 bg-red-900/60 border border-red-500/50 rounded-lg animate-in fade-in slide-in-from-top-2 duration-300 max-w-sm shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-4">
            <span className="text-xs font-medium text-red-100 leading-tight font-inter">AI failed: {generationError}</span>
            <button onClick={() => setGenerationError(null)} className="text-red-400 hover:text-red-200 flex-shrink-0">
               <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-6 z-20 flex flex-col gap-1 pointer-events-none">
         <h1 className="text-xs font-bold text-neutral-500 uppercase tracking-widest truncate max-w-[200px]">
            {doc.title}
         </h1>
      </div>

      <div className="absolute top-4 right-6 z-20 flex items-center gap-4 opacity-50 hover:opacity-100 transition-opacity">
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

      <div 
        ref={canvasRef}
        className="flex-1 relative overflow-auto bg-[#171717] cursor-crosshair select-none h-full w-full"
        style={{
          backgroundImage: `radial-gradient(#262626 1px, transparent 0)`,
          backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`
        }}
        onClick={handleCanvasClick}
        onDoubleClick={handleDoubleClick}
      >
        {doc.blocks?.map((block) => (
          <GridBlockWrapper
            key={block.id}
            block={block}
            gridSize={GRID_SIZE}
            onDragStop={(x: number, y: number) => handleDragStop(block.id, x, y)}
            onResizeStop={(w: number, h: number) => handleResizeStop(block.id, w, h)}
            onDelete={() => handleBlockDelete(block.id)}
            onAI={() => handleBlockAI(block)}
          >
            <div data-id={block.id} className="h-full w-full">
              {renderBlockContent(block)}
            </div>
          </GridBlockWrapper>
        ))}

        <InlineGeneration
          isOpen={showInlineGeneration}
          onClose={() => setShowInlineGeneration(false)}
          onGenerate={handleGenerate}
          position={palettePosition}
        />
      </div>
      
      {showTimeline && (
        <div className="absolute inset-y-0 right-0 z-[70] shadow-2xl">
          <VersionTimeline
            documentId={doc.id}
            currentContent={JSON.stringify(doc.blocks)}
            onClose={() => setShowTimeline(false)}
          />
        </div>
      )}
    </div>
  )
}

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Block } from '../../../shared/types'

interface GridBlockWrapperProps {
  block: Block
  gridSize: number
  onDragStop: (x: number, y: number) => void
  onResizeStop: (w: number, h: number) => void
  onDelete?: () => void
  onAI?: () => void
  children: React.ReactNode
}

export function GridBlockWrapper({ 
  block, 
  gridSize, 
  onDragStop, 
  onResizeStop, 
  onDelete,
  onAI,
  children 
}: GridBlockWrapperProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [pos, setPos] = useState({ x: (block.x ?? 0) * gridSize, y: (block.y ?? 0) * gridSize });
  const [size, setSize] = useState({ w: (block.w ?? 12) * gridSize, h: (block.h ?? 2) * gridSize });
  
  const startRef = useRef({ mouseX: 0, mouseY: 0, startX: 0, startY: 0, startW: 0, startH: 0 });

  useEffect(() => {
    setPos({ x: (block.x ?? 0) * gridSize, y: (block.y ?? 0) * gridSize });
  }, [block.x, block.y, gridSize]);

  useEffect(() => {
    setSize({ w: (block.w ?? 12) * gridSize, h: (block.h ?? 2) * gridSize });
  }, [block.w, block.h, gridSize]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.resize-handle')) return;
    
    setIsDragging(true);
    startRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      startW: size.w,
      startH: size.h
    };
    
    const handleMouseMove = (me: MouseEvent) => {
      const dx = me.clientX - startRef.current.mouseX;
      const dy = me.clientY - startRef.current.mouseY;
      setPos({
        x: startRef.current.startX + dx,
        y: startRef.current.startY + dy
      });
    };

    const handleMouseUp = (ue: MouseEvent) => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      const dx = ue.clientX - startRef.current.mouseX;
      const dy = ue.clientY - startRef.current.mouseY;
      onDragStop(startRef.current.startX + dx, startRef.current.startY + dy);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsResizing(true);
    startRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      startW: size.w,
      startH: size.h
    };

    const handleMouseMove = (me: MouseEvent) => {
      const dw = me.clientX - startRef.current.mouseX;
      const dh = me.clientY - startRef.current.mouseY;
      setSize({
        w: Math.max(gridSize, startRef.current.startW + dw),
        h: Math.max(gridSize, startRef.current.startH + dh)
      });
    };

    const handleMouseUp = (ue: MouseEvent) => {
      setIsResizing(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      const dw = ue.clientX - startRef.current.mouseX;
      const dh = ue.clientY - startRef.current.mouseY;
      onResizeStop(Math.max(gridSize, startRef.current.startW + dw), Math.max(gridSize, startRef.current.startH + dh));
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div 
      className={`absolute group border border-transparent hover:border-blue-500/50 transition-colors rounded-md ${isDragging ? 'z-50 cursor-grabbing' : 'z-10 cursor-grab'}`}
      style={{
        top: pos.y,
        left: pos.x,
        width: size.w,
        maxWidth: block.type === 'paragraph' ? 1200 : 'none',
        height: 'auto',
        minHeight: size.h
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="absolute -top-6 right-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
        {onAI && (
          <button 
            onClick={(e) => { e.stopPropagation(); onAI(); }}
            className="p-1 bg-neutral-800 hover:bg-blue-600 text-neutral-400 hover:text-white rounded border border-neutral-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
          </button>
        )}
        {onDelete && (
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1 bg-neutral-800 hover:bg-red-600 text-neutral-400 hover:text-white rounded border border-neutral-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        )}
      </div>

      <div className="h-full w-full">
        {children}
      </div>
      
      <div 
        className="resize-handle absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
        onMouseDown={handleResizeMouseDown}
      >
        <div className="w-1.5 h-1.5 bg-blue-500/50 rounded-full" />
      </div>
    </div>
  )
}

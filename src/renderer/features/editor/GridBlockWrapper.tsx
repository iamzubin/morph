import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Block } from '../../../shared/types'

interface GridBlockWrapperProps {
  block: Block
  gridSize: number
  onDragStop: (x: number, y: number) => void
  onResizeStop: (w: number, h: number) => void
  children: React.ReactNode
}

export function GridBlockWrapper({ 
  block, 
  gridSize, 
  onDragStop, 
  onResizeStop, 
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
        height: 'auto',
        minHeight: size.h
      }}
      onMouseDown={handleMouseDown}
    >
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

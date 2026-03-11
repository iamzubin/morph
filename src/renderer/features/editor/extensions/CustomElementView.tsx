import { NodeViewWrapper, NodeViewProps } from '@tiptap/react'
import { elementRegistry } from '../../elements/registry'
import { useState, useCallback } from 'react'

export function CustomElementView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode } = props
  const type = node.attrs.type as string
  const properties = node.attrs.properties || {}
  const [showMenu, setShowMenu] = useState(false)

  const renderer = elementRegistry.get(type)

  const handleUpdate = useCallback((newProps: Record<string, unknown>) => {
    updateAttributes({
      properties: { ...properties, ...newProps }
    })
  }, [properties, updateAttributes])

  return (
    <NodeViewWrapper className="morph-custom-element relative my-4 group">
      {/* Node Controls (Hover) */}
      <div 
        className="absolute -top-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10"
        contentEditable={false}
      >
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="p-1.5 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded shadow-lg"
          title="Element Options"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" />
          </svg>
        </button>
        <button
          onClick={deleteNode}
          className="p-1.5 bg-red-900/80 hover:bg-red-800 text-red-300 rounded shadow-lg"
          title="Delete Element"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Context Menu */}
      {showMenu && (
        <div 
          className="absolute top-6 right-0 bg-neutral-800 border border-neutral-700 rounded shadow-xl p-2 z-20 flex flex-col gap-1 min-w-[150px]"
          contentEditable={false}
        >
          <div className="text-xs text-neutral-500 uppercase px-2 py-1 mb-1 border-b border-neutral-700">
            {type} Element
          </div>
          <button
            onClick={() => {
              // TODO: Implement iterate/chat
              alert('Iteration UI coming soon')
              setShowMenu(false)
            }}
            className="text-left px-2 py-1.5 text-sm text-neutral-300 hover:bg-neutral-700 rounded transition-colors flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
            </svg>
            Edit with AI
          </button>
        </div>
      )}

      {/* Element Render */}
      <div 
        className={`border-2 border-transparent group-hover:border-neutral-700/50 rounded-lg overflow-hidden transition-colors ${!renderer ? 'bg-red-900/20 border-red-900/50' : ''}`}
        contentEditable={false}
      >
        {renderer ? (
          <renderer.render
            id={node.attrs.id || ''}
            type={type}
            properties={properties}
            onUpdate={handleUpdate}
            onDelete={deleteNode}
          />
        ) : (
          <div className="p-4 text-red-400 text-sm">
            Unknown element type: {type}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}

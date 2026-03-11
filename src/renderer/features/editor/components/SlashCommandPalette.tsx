import { useState, useEffect, useCallback, useRef } from 'react'
import { useCommandStore } from '../../../stores/commandStore'
import type { Command } from '../../../../shared/types'

interface SlashCommandPaletteProps {
  isOpen: boolean
  query: string
  onSelect: (command: Command) => void
  onClose: () => void
  position: { x: number; y: number }
}

export function SlashCommandPalette({
  isOpen,
  query,
  onSelect,
  onClose,
  position
}: SlashCommandPaletteProps) {
  const { commands, isLoading, loadCommands } = useCommandStore()
  const [selectedIndex, setSelectedIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) {
      loadCommands(query)
      setSelectedIndex(0)
    }
  }, [isOpen, query, loadCommands])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex((prev) => (prev + 1) % commands.length)
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex((prev) => (prev - 1 + commands.length) % commands.length)
          break
        case 'Enter':
          e.preventDefault()
          if (commands[selectedIndex]) {
            onSelect(commands[selectedIndex])
          }
          break
        case 'Escape':
          e.preventDefault()
          onClose()
          break
      }
    },
    [isOpen, commands, selectedIndex, onSelect, onClose]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  if (!isOpen) return null

  return (
    <div
      ref={containerRef}
      className="fixed z-50 w-64 bg-neutral-800 border border-neutral-700 rounded-lg shadow-xl overflow-hidden"
      style={{ left: position.x, top: position.y }}
    >
      {isLoading ? (
        <div className="p-3 text-sm text-neutral-500">Loading...</div>
      ) : commands.length === 0 ? (
        <div className="p-3 text-sm text-neutral-500">No commands found</div>
      ) : (
        <div className="max-h-64 overflow-y-auto">
          {commands.map((command, index) => (
            <button
              key={command.trigger}
              className={`w-full px-3 py-2 text-left transition-colors ${
                index === selectedIndex
                  ? 'bg-neutral-700 text-neutral-100'
                  : 'text-neutral-300 hover:bg-neutral-750'
              }`}
              onClick={() => onSelect(command)}
            >
              <div className="font-medium text-sm">
                /{command.trigger}
              </div>
              <div className="text-xs text-neutral-500">
                {command.name}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

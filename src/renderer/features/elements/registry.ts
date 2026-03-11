import { useMemo } from 'react'
import type { ElementType, ElementCategory, SandboxMode } from '../../../shared/types'

export interface ElementRenderer {
  type: string
  category: ElementCategory
  schema: Record<string, unknown>
  render: (props: ElementProps) => React.ReactNode
  sandbox: SandboxMode
  allowFetch: boolean
}

export interface ElementProps {
  id: string
  type: string
  properties: Record<string, unknown>
  onUpdate?: (properties: Record<string, unknown>) => void
  onDelete?: () => void
  onSelect?: () => void
  isSelected?: boolean
  width?: number
  height?: number
}

class ElementRegistry {
  private renderers = new Map<string, ElementRenderer>()

  register(renderer: ElementRenderer): void {
    this.renderers.set(renderer.type, renderer)
  }

  get(type: string): ElementRenderer | undefined {
    return this.renderers.get(type)
  }

  has(type: string): boolean {
    return this.renderers.has(type)
  }

  getAll(): Map<string, ElementRenderer> {
    return this.renderers
  }

  getByCategory(category: ElementCategory): ElementRenderer[] {
    const result: ElementRenderer[] = []
    this.renderers.forEach((renderer) => {
      if (renderer.category === category) {
        result.push(renderer)
      }
    })
    return result
  }

  unregister(type: string): void {
    this.renderers.delete(type)
  }

  clear(): void {
    this.renderers.clear()
  }
}

export const elementRegistry = new ElementRegistry()

// Built-in renderers will be imported and registered
// This creates the hook for using the registry
export function useElementRenderer(elementTypeId: string, elementTypeName: string) {
  return useMemo(() => {
    return elementRegistry.get(elementTypeName)
  }, [elementTypeId, elementTypeName])
}

// Helper to get all registered element types
export function useRegisteredElements() {
  return useMemo(() => {
    const elements: { type: string; category: ElementCategory }[] = []
    elementRegistry.getAll().forEach((renderer, type) => {
      elements.push({ type, category: renderer.category })
    })
    return elements
  }, [])
}

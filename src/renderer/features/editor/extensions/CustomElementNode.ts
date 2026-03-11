import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { CustomElementView } from './CustomElementView'
import { v4 as uuidv4 } from 'uuid'

export interface CustomElementOptions {
  HTMLAttributes: Record<string, any>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    customElement: {
      insertCustomElement: (options: { type: string; properties?: Record<string, any> }) => ReturnType
    }
  }
}

export const CustomElementNode = Node.create<CustomElementOptions>({
  name: 'customElement',
  group: 'block',
  atom: true, // It's an atomic node (can't have text content directly inside it in TipTap's model)
  draggable: true,

  addOptions() {
    return {
      HTMLAttributes: {
        class: 'custom-element-node'
      }
    }
  },

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: element => element.getAttribute('data-id'),
        renderHTML: attributes => {
          if (!attributes.id) {
            return {}
          }
          return { 'data-id': attributes.id }
        }
      },
      type: {
        default: 'custom',
        parseHTML: element => element.getAttribute('data-type'),
        renderHTML: attributes => {
          if (!attributes.type) {
            return {}
          }
          return { 'data-type': attributes.type }
        }
      },
      properties: {
        default: {},
        parseHTML: element => {
          const props = element.getAttribute('data-properties')
          if (props) {
            try {
              return JSON.parse(props)
            } catch (e) {
              return {}
            }
          }
          return {}
        },
        renderHTML: attributes => {
          if (!attributes.properties) {
            return {}
          }
          return { 'data-properties': JSON.stringify(attributes.properties) }
        }
      }
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type]',
        getAttrs: element => {
          // Verify it's actually one of our custom elements
          if (typeof element === 'string') return false
          const type = element.getAttribute('data-type')
          if (!type) return false
          return null
        }
      }
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(CustomElementView)
  },

  addCommands() {
    return {
      insertCustomElement: options => ({ commands }) => {
        return commands.insertContent({
          type: this.name,
          attrs: {
            id: uuidv4(),
            type: options.type,
            properties: options.properties || {}
          }
        })
      }
    }
  }
})

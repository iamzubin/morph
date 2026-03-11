import React from 'react'
import { elementRegistry } from '../registry'
import type { ElementProps } from '../registry'

export function ParagraphRenderer(props: ElementProps) {
  const { properties } = props
  const text = (properties?.text as string) || ''
  const alignment = (properties?.alignment as string) || 'left'

  return (
    <p 
      className="text-base text-neutral-100 mb-2"
      style={{ textAlign: alignment as 'left' | 'center' | 'right' }}
    >
      {text || <span className="text-neutral-500">Empty paragraph</span>}
    </p>
  )
}

export function HeadingRenderer(props: ElementProps) {
  const { properties } = props
  const text = (properties?.text as string) || ''
  const level = (properties?.level as number) || 1

  const sizeClasses: Record<number, string> = {
    1: 'text-3xl font-bold',
    2: 'text-2xl font-bold',
    3: 'text-xl font-semibold',
    4: 'text-lg font-semibold',
    5: 'text-base font-medium',
    6: 'text-sm font-medium'
  }

  return (
    <div className={`${sizeClasses[level] || sizeClasses[1]} text-neutral-100 mb-3`}>
      {text || <span className="text-neutral-500">Heading {level}</span>}
    </div>
  )
}

export function CodeRenderer(props: ElementProps) {
  const { properties } = props
  const code = (properties?.code as string) || ''
  const language = (properties?.language as string) || ''

  return (
    <pre className="bg-neutral-800 rounded-lg p-4 mb-3 overflow-x-auto">
      {language && (
        <span className="text-xs text-neutral-500 mb-2 block">{language}</span>
      )}
      <code className="text-sm font-mono text-green-400">
        {code || <span className="text-neutral-500">// Code here</span>}
      </code>
    </pre>
  )
}

export function QuoteRenderer(props: ElementProps) {
  const { properties } = props
  const text = (properties?.text as string) || ''
  const author = properties?.author as string | undefined

  return (
    <blockquote className="border-l-4 border-blue-500 pl-4 my-3 italic text-neutral-300">
      <p className="mb-2">{text || <span className="text-neutral-500">Quote here...</span>}</p>
      {author && <cite className="text-sm text-neutral-500">— {author}</cite>}
    </blockquote>
  )
}

export function ImageRenderer(props: ElementProps) {
  const { properties } = props
  const url = (properties?.url as string) || ''
  const alt = (properties?.alt as string) || ''
  const caption = properties?.caption as string | undefined

  if (!url) {
    return (
      <div className="bg-neutral-800 rounded-lg h-48 flex items-center justify-center mb-3">
        <span className="text-neutral-500">Add image URL</span>
      </div>
    )
  }

  return (
    <figure className="my-3">
      <img 
        src={url} 
        alt={alt} 
        className="rounded-lg max-w-full"
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
          e.currentTarget.style.display = 'none'
        }}
      />
      {caption && (
        <figcaption className="text-sm text-neutral-500 mt-2 text-center">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

export function EmbedRenderer(props: ElementProps) {
  const { properties } = props
  const url = (properties?.url as string) || ''
  const type = (properties?.type as string) || 'link'

  if (!url) {
    return (
      <div className="bg-neutral-800 rounded-lg h-32 flex items-center justify-center mb-3">
        <span className="text-neutral-500">Add embed URL</span>
      </div>
    )
  }

  // YouTube embed
  if (type === 'youtube' || url.includes('youtube.com') || url.includes('youtu.be')) {
    const videoId = url.includes('youtu.be') 
      ? url.split('/').pop() 
      : url.split('v=')[1]?.split('&')[0]
    
    if (videoId) {
      return (
        <div className="aspect-video mb-3">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            className="w-full h-full rounded-lg"
            allowFullScreen
            title="YouTube embed"
          />
        </div>
      )
    }
  }

  // Generic link
  return (
    <a 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer"
      className="text-blue-400 hover:underline block p-3 bg-neutral-800 rounded-lg mb-3"
    >
      {url}
    </a>
  )
}

export function ListRenderer(props: ElementProps) {
  const { properties } = props
  const items = (properties?.items as string[]) || []
  const style = (properties?.style as string) || 'bullet'

  return (
    <ul className="list-none my-3 space-y-1">
      {items.length === 0 ? (
        <li className="text-neutral-500">Add items...</li>
      ) : (
        items.map((item, i) => (
          <li key={i} className="flex items-start text-neutral-100">
            {style === 'numbered' ? (
              <span className="mr-2 text-neutral-500">{i + 1}.</span>
            ) : style === 'checkbox' ? (
              <input type="checkbox" className="mr-2" disabled />
            ) : (
              <span className="mr-2 text-blue-500">•</span>
            )}
            <span>{item}</span>
          </li>
        ))
      )}
    </ul>
  )
}

export function DividerRenderer(props: ElementProps) {
  const { properties } = props
  const style = (properties?.style as string) || 'solid'

  const styleClasses: Record<string, string> = {
    solid: 'border-neutral-600',
    dashed: 'border-neutral-600 border-dashed',
    dotted: 'border-neutral-600 border-dotted'
  }

  return <hr className={`my-4 border-t ${styleClasses[style] || styleClasses.solid}`} />
}

export function TableRenderer(props: ElementProps) {
  const { properties } = props
  const headers = (properties?.headers as string[]) || []
  const rows = (properties?.rows as string[][]) || []

  if (headers.length === 0 && rows.length === 0) {
    return (
      <div className="bg-neutral-800 rounded-lg p-4 mb-3">
        <span className="text-neutral-500">Configure table...</span>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto my-3">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-neutral-800">
            {headers.map((header, i) => (
              <th key={i} className="border border-neutral-700 px-3 py-2 text-left font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border border-neutral-700 px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CalloutRenderer(props: ElementProps) {
  const { properties } = props
  const text = (properties?.text as string) || ''
  const icon = (properties?.icon as string) || '💡'
  const variant = (properties?.variant as string) || 'info'

  const variantClasses: Record<string, string> = {
    info: 'bg-blue-900/30 border-blue-500',
    warning: 'bg-amber-900/30 border-amber-500',
    success: 'bg-green-900/30 border-green-500',
    error: 'bg-red-900/30 border-red-500'
  }

  return (
    <div className={`border-l-4 rounded-lg p-4 my-3 ${variantClasses[variant] || variantClasses.info}`}>
      <span className="mr-2">{icon}</span>
      <span className="text-neutral-100">
        {text || <span className="text-neutral-500">Callout text...</span>}
      </span>
    </div>
  )
}

export function ChartRenderer(props: ElementProps) {
  const { properties } = props
  const type = (properties?.type as string) || 'bar'
  const title = (properties?.title as string) || ''

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      {title && <h4 className="text-sm font-medium mb-2">{title}</h4>}
      <div className="h-48 flex items-center justify-center text-neutral-500">
        Chart: {type}
      </div>
    </div>
  )
}

export function CustomElementRenderer(props: ElementProps) {
  const { properties } = props
  const code = (properties?.code as string) || ''
  const propsData = properties?.props as Record<string, unknown> | undefined

  if (!code) {
    return (
      <div className="bg-neutral-800 rounded-lg p-4 my-3">
        <span className="text-neutral-500">Custom element - configure code</span>
      </div>
    )
  }

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      <div className="text-xs text-neutral-500 mb-2">Custom Component</div>
      <pre className="text-xs font-mono text-yellow-400 overflow-x-auto">
        {code.slice(0, 200)}{code.length > 200 ? '...' : ''}
      </pre>
      {propsData && (
        <div className="mt-2 text-xs">
          Props: {JSON.stringify(propsData)}
        </div>
      )}
    </div>
  )
}

// Register all built-in renderers
elementRegistry.register({
  type: 'paragraph',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      text: { type: 'string' },
      alignment: { type: 'string', enum: ['left', 'center', 'right'] }
    }
  },
  render: (props: ElementProps) => <ParagraphRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'heading',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      text: { type: 'string' },
      level: { type: 'number', minimum: 1, maximum: 6 }
    }
  },
  render: (props: ElementProps) => <HeadingRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'code',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      code: { type: 'string' },
      language: { type: 'string' }
    }
  },
  render: (props: ElementProps) => <CodeRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'quote',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      text: { type: 'string' },
      author: { type: 'string' }
    }
  },
  render: (props: ElementProps) => <QuoteRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'image',
  category: 'media',
  schema: {
    type: 'object',
    properties: {
      url: { type: 'string' },
      alt: { type: 'string' },
      caption: { type: 'string' }
    }
  },
  render: (props: ElementProps) => <ImageRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'embed',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      url: { type: 'string' },
      type: { type: 'string', enum: ['youtube', 'vimeo', 'twitter', 'link'] }
    }
  },
  render: (props: ElementProps) => <EmbedRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'list',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      items: { type: 'array', items: { type: 'string' } },
      style: { type: 'string', enum: ['bullet', 'numbered', 'checkbox'] }
    }
  },
  render: (props: ElementProps) => <ListRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'divider',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      style: { type: 'string', enum: ['solid', 'dashed', 'dotted'] }
    }
  },
  render: (props: ElementProps) => <DividerRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'table',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      headers: { type: 'array', items: { type: 'string' } },
      rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } }
    }
  },
  render: (props: ElementProps) => <TableRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'callout',
  category: 'text',
  schema: {
    type: 'object',
    properties: {
      text: { type: 'string' },
      icon: { type: 'string' },
      variant: { type: 'string', enum: ['info', 'warning', 'success', 'error'] }
    }
  },
  render: (props: ElementProps) => <CalloutRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'chart',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['line', 'bar', 'pie', 'area'] },
      data: { type: 'object' },
      title: { type: 'string' }
    }
  },
  render: (props: ElementProps) => <ChartRenderer {...props} />,
  sandbox: 'iframe',
  allowFetch: true
})

elementRegistry.register({
  type: 'custom',
  category: 'custom',
  schema: {
    type: 'object',
    properties: {
      code: { type: 'string' },
      props: { type: 'object' }
    }
  },
  render: (props: ElementProps) => <CustomElementRenderer {...props} />,
  sandbox: 'iframe',
  allowFetch: true
})

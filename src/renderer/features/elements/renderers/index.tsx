import React, { useState, useEffect, useMemo } from 'react'
import { elementRegistry } from '../registry'
import type { ElementProps } from '../registry'

import { validateComponentCode } from '../generator/validator'

function LiveComponent({ code, props }: { code: string, props: any }) {
  const [internalError, setInternalError] = useState<string | null>(null);
  const [babelLoaded, setBabelLoaded] = useState(!!(window as any).Babel);

  useEffect(() => {
    if (!babelLoaded) {
      const interval = setInterval(() => {
        if ((window as any).Babel) {
          setBabelLoaded(true);
          clearInterval(interval);
        }
      }, 500);
      return () => clearInterval(interval);
    }
  }, [babelLoaded]);

  const Component = useMemo(() => {
    if (!code) return null;
    
    setInternalError(null);
    const validation = validateComponentCode(code);
    
    if (!validation.success) {
      if (code.includes('<') && !babelLoaded) {
         return null;
      }
      setInternalError(validation.error || 'Validation failed');
      return null;
    }

    try {
      const factory = new Function('React', 'useState', 'useEffect', 'useMemo', 'useCallback', 'useRef', 'exports', validation.processedCode!);
      const exports = {};
      const result = factory(React, React.useState, React.useEffect, React.useMemo, React.useCallback, React.useRef, exports);
      
      const finalComponent = result || (exports as any).default;
      
      if (typeof finalComponent !== 'function' && !React.isValidElement(finalComponent)) {
        throw new Error('Code did not return a valid React component or element');
      }
      
      return typeof finalComponent === 'function' ? finalComponent : () => finalComponent;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[LiveComponent] Runtime Error:', msg);
      setInternalError(msg);
      return null;
    }
  }, [code, babelLoaded]);

  if (internalError) {
    return (
      <div className="p-4 bg-red-900/20 border border-red-900/50 rounded text-red-400 text-xs">
        <div className="font-bold mb-1">Component Error</div>
        <div className="font-mono">{internalError}</div>
      </div>
    );
  }

  if (!Component) {
    if (code.includes('<') && !babelLoaded) {
      return (
        <div className="p-4 bg-neutral-800 rounded text-neutral-400 text-xs animate-pulse">
          Loading transpiler...
        </div>
      );
    }
    return (
      <div className="p-4 bg-neutral-800 rounded text-neutral-400 text-xs animate-pulse">
        Compiling component...
      </div>
    );
  }

  try {
    return <Component {...props} />;
  } catch (err) {
    return (
      <div className="p-4 bg-red-900/20 border border-red-900/50 rounded text-red-400 text-xs">
        Runtime error: {err instanceof Error ? err.message : String(err)}
      </div>
    );
  }
}

export function CustomElementRenderer(props: ElementProps) {
  const { properties } = props
  const code = (properties?.code as string) || ''
  const propsData = properties?.props as Record<string, unknown> | undefined

  if (!code) {
    return (
      <div className="bg-neutral-800 rounded-lg p-6 my-3 border border-neutral-700/50">
        <div className="flex items-center gap-4 animate-pulse">
           <div className="w-12 h-12 bg-neutral-700 rounded-lg" />
           <div className="flex-1 space-y-2">
              <div className="h-3 bg-neutral-700 rounded w-1/3" />
              <div className="h-2 bg-neutral-700 rounded w-1/2" />
           </div>
        </div>
      </div>
    )
  }

  return (
    <div className="morph-live-component my-3">
      <LiveComponent code={code} props={propsData || {}} />
    </div>
  )
}

export function RSSRenderer(props: ElementProps) {
  const { properties } = props
  const url = (properties?.url as string) || ''
  const title = (properties?.title as string) || 'RSS Feed'
  const maxItems = (properties?.maxItems as number) || 5

  const [items, setItems] = useState<{ title: string; link: string; pubDate?: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!url) return

    const fetchRSS = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await window.api.proxyFetch(
          `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}&count=${maxItems}`
        )
        if (response.success && response.data) {
          const data = response.data
          if (data.status === 'ok' && data.items) {
            setItems(data.items.map((item: any) => ({
              title: item.title,
              link: item.link,
              pubDate: item.pubDate
            })))
          } else {
             const fallback = await window.api.proxyFetch(url)
             if (fallback.success && typeof fallback.data === 'string') {
                const text = fallback.data
                const itemsMatch = text.match(/<item[^>]*>([\s\S]*?)<\/item>/g)
                if (itemsMatch) {
                  const parsed = itemsMatch.slice(0, maxItems).map((itemXml: string) => {
                    const titleMatch = itemXml.match(/<title[^>]*><!\[CDATA\[(.*?)\]\]><\/title>|<title[^>]*>(.*?)<\/title>/)
                    const linkMatch = itemXml.match(/<link[^>]*>(.*?)<\/link>/)
                    return {
                      title: titleMatch ? (titleMatch[1] || titleMatch[2] || 'Untitled') : 'Untitled',
                      link: linkMatch ? linkMatch[1].trim() : ''
                    }
                  })
                  setItems(parsed)
                } else {
                  setError('Could not parse feed')
                }
             }
          }
        } else {
          setError(response.error || 'Failed to fetch')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch')
      } finally {
        setLoading(false)
      }
    }

    fetchRSS()
  }, [url, maxItems])

  if (!url) {
    return (
      <div className="bg-neutral-800 rounded-lg p-4 my-3">
        <span className="text-neutral-50">Configure RSS feed URL</span>
      </div>
    )
  }

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      <h4 className="text-sm font-medium text-neutral-200 mb-3">{title}</h4>
      {loading && <div className="text-neutral-500 text-sm">Loading feed...</div>}
      {error && <div className="text-red-400 text-sm">{error}</div>}
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i}>
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline text-sm block truncate"
              >
                {item.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function WeatherRenderer(props: ElementProps) {
  const { properties } = props
  const location = (properties?.location as string) || ''
  const unit = (properties?.unit as string) || 'celsius'

  const [weather, setWeather] = useState<{ temp: number; condition: string; icon: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!location) return

    const fetchWeather = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await window.api.proxyFetch(
          `https://wttr.in/${encodeURIComponent(location)}?format=j1`
        )
        if (response.success && response.data) {
          const data = response.data
          if (data.current_condition?.[0]) {
            const c = data.current_condition[0]
            setWeather({
              temp: unit === 'fahrenheit' 
                ? Math.round((parseInt(c.temp_C) * 9/5) + 32)
                : parseInt(c.temp_C),
              condition: c.weatherDesc?.[0]?.value || 'Unknown',
              icon: c.weatherIconUrl?.[0]?.value || ''
            })
          } else {
            setError('Location not found')
          }
        } else {
          setError(response.error || 'Failed to fetch')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch')
      } finally {
        setLoading(false)
      }
    }

    fetchWeather()
  }, [location, unit])

  if (!location) {
    return (
      <div className="bg-neutral-800 rounded-lg p-4 my-3">
        <span className="text-neutral-50">Configure weather location</span>
      </div>
    )
  }

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      <h4 className="text-sm font-medium text-neutral-200 mb-2">{location}</h4>
      {loading && <div className="text-neutral-500 text-sm">Loading weather...</div>}
      {error && <div className="text-red-400 text-sm">{error}</div>}
      {weather && (
        <div className="flex items-center gap-3">
          {weather.icon && (
            <img src={weather.icon} alt={weather.condition} className="w-10 h-10" />
          )}
          <div>
            <div className="text-2xl font-bold text-neutral-100">
              {weather.temp}°{unit === 'fahrenheit' ? 'F' : 'C'}
            </div>
            <div className="text-sm text-neutral-400">{weather.condition}</div>
          </div>
        </div>
      )}
    </div>
  )
}

export function ClockRenderer(props: ElementProps) {
  const { properties } = props
  const timezone = (properties?.timezone as string) || 'local'
  const format = (properties?.format as string) || '12h'
  const showDate = properties?.showDate !== false

  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const getTimeString = () => {
    let date = timezone === 'local' ? time : new Date(time.toLocaleString('en-US', { timeZone: timezone }))
    
    if (format === '24h') {
      return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    } else if (format === 'iso') {
      return date.toISOString().split('T')[1].slice(0, 8)
    } else {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
    }
  }

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      <div className="text-center">
        <div className="text-4xl font-bold text-neutral-100 font-mono">
          {getTimeString()}
        </div>
        {showDate && (
          <div className="text-sm text-neutral-400 mt-1">
            {timezone === 'local' 
              ? time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
              : new Date(time.toLocaleString('en-US', { timeZone: timezone })).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            }
          </div>
        )}
        {timezone !== 'local' && (
          <div className="text-xs text-neutral-500 mt-1">{timezone}</div>
        )}
      </div>
    </div>
  )
}

export function TimerRenderer(props: ElementProps) {
  const { properties } = props
  const label = (properties?.label as string) || 'Timer'
  const duration = (properties?.duration as number) || 300

  const [seconds, setSeconds] = useState(duration)
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    if (isRunning && seconds > 0) {
      interval = setInterval(() => setSeconds(s => s - 1), 1000)
    }
    return () => { if (interval) clearInterval(interval) }
  }, [isRunning, seconds])

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = s % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleReset = () => {
    setSeconds(duration)
    setIsRunning(false)
  }

  const progress = ((duration - seconds) / duration) * 100

  return (
    <div className="bg-neutral-800 rounded-lg p-4 my-3">
      <div className="text-sm text-neutral-400 mb-2">{label}</div>
      <div className="text-4xl font-bold text-neutral-100 font-mono mb-3">
        {formatTime(seconds)}
      </div>
      <div className="h-2 bg-neutral-700 rounded-full overflow-hidden mb-3">
        <div 
          className={`h-full transition-all ${seconds === 0 ? 'bg-red-500' : 'bg-blue-500'}`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`px-3 py-1 rounded text-sm ${isRunning ? 'bg-amber-600 hover:bg-amber-500' : 'bg-green-600 hover:bg-green-500'} text-white`}
        >
          {isRunning ? 'Pause' : seconds === 0 ? 'Restart' : 'Start'}
        </button>
        <button
          onClick={handleReset}
          className="px-3 py-1 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded text-sm"
        >
          Reset
        </button>
      </div>
    </div>
  )
}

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
        <span className="text-neutral-50">Add image URL</span>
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
        <span className="text-neutral-50">Add embed URL</span>
      </div>
    )
  }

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
        <span className="text-neutral-50">Configure table...</span>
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
    <div className="bg-neutral-800 rounded-lg p-4 my-3 text-neutral-100">
      {title && <h4 className="text-sm font-medium mb-2">{title}</h4>}
      <div className="h-48 flex items-center justify-center text-neutral-500">
        Chart: {type}
      </div>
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

elementRegistry.register({
  type: 'rss',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'RSS feed URL' },
      title: { type: 'string' },
      maxItems: { type: 'number', minimum: 1, maximum: 20 }
    }
  },
  render: (props: ElementProps) => <RSSRenderer {...props} />,
  sandbox: 'iframe',
  allowFetch: true
})

elementRegistry.register({
  type: 'weather',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      location: { type: 'string' },
      unit: { type: 'string', enum: ['celsius', 'fahrenheit'] }
    }
  },
  render: (props: ElementProps) => <WeatherRenderer {...props} />,
  sandbox: 'iframe',
  allowFetch: true
})

elementRegistry.register({
  type: 'clock',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      timezone: { type: 'string', description: 'Timezone or local' },
      format: { type: 'string', enum: ['12h', '24h', 'iso'] },
      showDate: { type: 'boolean' }
    }
  },
  render: (props: ElementProps) => <ClockRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

elementRegistry.register({
  type: 'timer',
  category: 'embed',
  schema: {
    type: 'object',
    properties: {
      label: { type: 'string' },
      duration: { type: 'number' }
    }
  },
  render: (props: ElementProps) => <TimerRenderer {...props} />,
  sandbox: 'none',
  allowFetch: false
})

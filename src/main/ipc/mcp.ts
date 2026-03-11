import { ipcMain } from 'electron'
import { getSetting, setSetting } from '../models/settings'

interface MCPTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
}

interface MCPServer {
  id: string
  name: string
  command: string
  args: string[]
  env?: Record<string, string>
}

const DEFAULT_TOOLS: MCPTool[] = [
  {
    name: 'fetch',
    description: 'Fetch content from a URL',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to fetch' },
        method: { type: 'string', enum: ['GET', 'POST'] }
      },
      required: ['url']
    }
  },
  {
    name: 'search',
    description: 'Search the web',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        num_results: { type: 'number', description: 'Number of results', default: 5 }
      },
      required: ['query']
    }
  }
]

export function registerMCPhandlers(): void {
  ipcMain.handle('get-mcp-servers', async () => {
    const raw = getSetting('mcp_servers')
    if (raw) {
      try {
        return JSON.parse(raw) as MCPServer[]
      } catch {
        return []
      }
    }
    return []
  })

  ipcMain.handle('set-mcp-servers', async (_event, servers: MCPServer[]) => {
    setSetting('mcp_servers', JSON.stringify(servers))
  })

  ipcMain.handle('get-mcp-tools', async () => {
    const raw = getSetting('mcp_servers')
    let servers: MCPServer[] = []
    if (raw) {
      try {
        servers = JSON.parse(raw) as MCPServer[]
      } catch {
        servers = []
      }
    }
    // Return built-in tools + any configured server tools
    return [...DEFAULT_TOOLS]
  })

  ipcMain.handle('execute-mcp-tool', async (_event, toolName: string, args: Record<string, unknown>) => {
    // Execute built-in tools
    switch (toolName) {
      case 'fetch': {
        const url = args.url as string
        const method = (args.method as string) || 'GET'
        try {
          const response = await fetch(url, { method })
          const text = await response.text()
          return { success: true, result: text.slice(0, 10000) }
        } catch (err) {
          return { success: false, error: err instanceof Error ? err.message : String(err) }
        }
      }
      case 'search': {
        const query = args.query as string
        // Simple web search using DuckDuckGo HTML
        try {
          const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`)
          const text = await response.text()
          // Extract basic results
          const results: string[] = []
          const matches = text.match(/<a class="result__a"[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)
          if (matches) {
            for (const match of matches.slice(0, 5)) {
              const titleMatch = match.match(/>([^<]+)</)
              if (titleMatch) {
                results.push(titleMatch[1])
              }
            }
          }
          return { success: true, result: results.join('\n') }
        } catch (err) {
          return { success: false, error: err instanceof Error ? err.message : String(err) }
        }
      }
      default:
        return { success: false, error: `Unknown tool: ${toolName}` }
    }
  })
}

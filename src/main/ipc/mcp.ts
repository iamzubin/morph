import { ipcMain } from 'electron'
import { getSetting, setSetting } from '../models/settings'
import { spawn, ChildProcess } from 'child_process'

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

const activeServers = new Map<string, { process: ChildProcess, tools: MCPTool[] }>()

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
  }
]

async function callServer(serverId: string, method: string, params: any): Promise<any> {
  const server = activeServers.get(serverId)
  if (!server) throw new Error(`Server ${serverId} not active`)
  
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(36).substring(7)
    const request = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'
    
    let responseData = ''
    const onData = (data: Buffer) => {
      responseData += data.toString()
      if (responseData.includes('\n')) {
        try {
          const response = JSON.parse(responseData.trim())
          if (response.id === id) {
            server.process.stdout?.off('data', onData)
            resolve(response.result)
          }
        } catch (e) {
        }
      }
    }
    
    server.process.stdout?.on('data', onData)
    server.process.stdin?.write(request)
    
    setTimeout(() => {
      server.process.stdout?.off('data', onData)
      reject(new Error('Timeout calling MCP server'))
    }, 10000)
  })
}

export function registerMCPhandlers(): void {
  ipcMain.handle('get-mcp-servers', async () => {
    const raw = getSetting('mcp_servers')
    return raw ? JSON.parse(raw) : []
  })

  ipcMain.handle('set-mcp-servers', async (_event, servers: MCPServer[]) => {
    setSetting('mcp_servers', JSON.stringify(servers))
    
    const serverIds = new Set(servers.map(s => s.id))
    for (const [id, active] of activeServers.entries()) {
       if (!serverIds.has(id)) {
          active.process.kill()
          activeServers.delete(id)
       }
    }
  })

  ipcMain.handle('get-mcp-tools', async () => {
    const raw = getSetting('mcp_servers')
    let servers: MCPServer[] = []
    if (raw) {
      try {
        servers = JSON.parse(raw)
      } catch (e) { servers = [] }
    }

    const allTools = [...DEFAULT_TOOLS]
    
    for (const server of servers) {
       try {
          if (!activeServers.has(server.id)) {
             const child = spawn(server.command, server.args, {
                env: { ...process.env, ...server.env },
                shell: true
             })
             
             const result = await callServer(server.id, 'list-tools', {})
             activeServers.set(server.id, { process: child, tools: result.tools || [] })
          }
          const active = activeServers.get(server.id)
          if (active) allTools.push(...active.tools.map(t => ({ ...t, name: `${server.name}:${t.name}` })))
       } catch (err) {
          console.error(`Failed to connect to MCP server ${server.name}:`, err)
       }
    }
    
    return allTools
  })

  ipcMain.handle('execute-mcp-tool', async (_event, fullName: string, args: Record<string, unknown>) => {
    if (fullName === 'fetch') {
       const response = await fetch(args.url as string)
       return { success: true, result: await response.text() }
    }

    const [serverName, toolName] = fullName.split(':')
    const raw = getSetting('mcp_servers')
    if (!raw) return { success: false, error: 'No MCP servers configured' }
    
    const servers = JSON.parse(raw) as MCPServer[]
    const config = servers.find(s => s.name === serverName)
    if (!config) return { success: false, error: `Server ${serverName} not found` }

    try {
      const result = await callServer(config.id, 'call-tool', { name: toolName, arguments: args })
      return { success: true, result }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })
}

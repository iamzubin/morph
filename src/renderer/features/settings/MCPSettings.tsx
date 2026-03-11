import { useState, useEffect } from 'react'

interface MCPServer {
  id: string
  name: string
  command: string
  args: string[]
}

interface MCPSettingsProps {
  onClose: () => void
}

export function MCPSettings({ onClose }: MCPSettingsProps) {
  const [servers, setServers] = useState<MCPServer[]>([])
  const [showForm, setShowForm] = useState(false)
  const [newServer, setNewServer] = useState({ name: '', command: '', args: '' })

  useEffect(() => {
    window.api.getMCPServers().then(setServers).catch(console.error)
  }, [])

  const handleAdd = async () => {
    const server: MCPServer = {
      id: Date.now().toString(),
      name: newServer.name,
      command: newServer.command,
      args: newServer.args.split(' ').filter(Boolean)
    }
    const updated = [...servers, server]
    await window.api.setMCPServers(updated)
    setServers(updated)
    setShowForm(false)
    setNewServer({ name: '', command: '', args: '' })
  }

  const handleDelete = async (id: string) => {
    const updated = servers.filter(s => s.id !== id)
    await window.api.setMCPServers(updated)
    setServers(updated)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-neutral-800 rounded-xl w-full max-w-lg mx-4 shadow-xl">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">MCP Settings</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="p-3 bg-neutral-900 rounded-lg">
            <h3 className="text-sm font-medium text-neutral-300 mb-2">Built-in Tools</h3>
            <ul className="text-xs text-neutral-500 space-y-1">
              <li><code className="text-blue-400">fetch</code> - HTTP requests</li>
              <li><code className="text-blue-400">search</code> - Web search</li>
            </ul>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-neutral-300">Custom MCP Servers</h3>
              <button
                onClick={() => setShowForm(!showForm)}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                {showForm ? 'Cancel' : '+ Add Server'}
              </button>
            </div>

            {showForm && (
              <div className="space-y-2 p-3 bg-neutral-900 rounded-lg">
                <input
                  type="text"
                  placeholder="Name"
                  value={newServer.name}
                  onChange={e => setNewServer({ ...newServer, name: e.target.value })}
                  className="w-full px-2 py-1 bg-neutral-700 border border-neutral-600 rounded text-sm text-neutral-100"
                />
                <input
                  type="text"
                  placeholder="Command (e.g., npx)"
                  value={newServer.command}
                  onChange={e => setNewServer({ ...newServer, command: e.target.value })}
                  className="w-full px-2 py-1 bg-neutral-700 border border-neutral-600 rounded text-sm text-neutral-100"
                />
                <input
                  type="text"
                  placeholder="Args (space separated)"
                  value={newServer.args}
                  onChange={e => setNewServer({ ...newServer, args: e.target.value })}
                  className="w-full px-2 py-1 bg-neutral-700 border border-neutral-600 rounded text-sm text-neutral-100"
                />
                <button
                  onClick={handleAdd}
                  className="w-full px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded"
                >
                  Add Server
                </button>
              </div>
            )}

            {servers.length === 0 && !showForm ? (
              <p className="text-xs text-neutral-500">No custom servers configured</p>
            ) : (
              <div className="space-y-2">
                {servers.map(server => (
                  <div key={server.id} className="flex items-center justify-between p-2 bg-neutral-900 rounded">
                    <div>
                      <div className="text-sm text-neutral-200">{server.name}</div>
                      <div className="text-xs text-neutral-500">{server.command} {server.args.join(' ')}</div>
                    </div>
                    <button
                      onClick={() => handleDelete(server.id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-neutral-700">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

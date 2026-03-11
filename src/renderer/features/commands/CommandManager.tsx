import { useState, useEffect } from 'react'
import { useCommandStore } from '../../stores/commandStore'

interface CommandManagerProps {
  onClose: () => void
}

export function CommandManager({ onClose }: CommandManagerProps) {
  const { commands, loadCommands, registerCommand, deleteCommand } = useCommandStore()
  const [showForm, setShowForm] = useState(false)
  const [newCommand, setNewCommand] = useState({
    trigger: '',
    name: '',
    description: '',
    script_payload: 'return context.text;',
    returns_ui: false
  })

  useEffect(() => {
    loadCommands()
  }, [loadCommands])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await registerCommand({
      trigger: newCommand.trigger,
      name: newCommand.name,
      description: newCommand.description,
      script_payload: newCommand.script_payload,
      returns_ui: newCommand.returns_ui
    })
    setShowForm(false)
    setNewCommand({
      trigger: '',
      name: '',
      description: '',
      script_payload: 'return context.text;',
      returns_ui: false
    })
  }

  const handleDelete = async (trigger: string) => {
    if (confirm('Delete this command?')) {
      await deleteCommand(trigger)
    }
  }

  const builtinCommands = commands.filter(c => c.builtin)
  const customCommands = commands.filter(c => !c.builtin)

  return (
    <div className="fixed inset-0 bg-neutral-900/95 z-50 flex">
      <div className="flex-1 flex flex-col max-w-2xl mx-auto">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">Commands</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-200">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!showForm ? (
            <div className="space-y-4">
              <button
                onClick={() => setShowForm(true)}
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-medium"
              >
                + New Command
              </button>

              <div className="mt-6">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Built-in</h3>
                <div className="space-y-2">
                  {builtinCommands.map((cmd) => (
                    <div key={cmd.trigger} className="p-4 bg-neutral-800/50 rounded-lg border border-neutral-700/50 opacity-75">
                      <div className="flex items-center gap-3">
                        <span className="text-blue-400 font-mono">/{cmd.trigger}</span>
                        <span className="text-neutral-200">{cmd.name}</span>
                      </div>
                      {cmd.description && <p className="text-sm text-neutral-500 mt-1">{cmd.description}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Custom</h3>
                {customCommands.length === 0 ? (
                  <p className="text-neutral-500 text-sm py-4">No custom commands yet</p>
                ) : (
                  <div className="space-y-2">
                    {customCommands.map((cmd) => (
                      <div key={cmd.trigger} className="p-4 bg-neutral-800 rounded-lg hover:border-neutral-600 border border-transparent transition-colors group">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-blue-400 font-mono">/{cmd.trigger}</span>
                            <span className="text-neutral-200">{cmd.name}</span>
                          </div>
                          <button
                            onClick={() => handleDelete(cmd.trigger)}
                            className="text-xs text-neutral-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            Delete
                          </button>
                        </div>
                        {cmd.description && <p className="text-sm text-neutral-500 mt-1">{cmd.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-8 p-4 bg-neutral-800 rounded-lg">
                <h4 className="text-sm font-medium text-neutral-300 mb-3">Quick Examples</h4>
                <div className="space-y-3">
                  <div className="p-2 bg-neutral-900 rounded">
                    <code className="text-blue-400 text-sm">summarize</code>
                    <pre className="mt-2 text-xs text-neutral-500 whitespace-pre-wrap font-mono">{`return await context.llm(
  \`Summarize: \${context.text}\`,
  { temperature: 0.3 }
);`}</pre>
                  </div>
                  <div className="p-2 bg-neutral-900 rounded">
                    <code className="text-blue-400 text-sm">translate</code>
                    <pre className="mt-2 text-xs text-neutral-500 whitespace-pre-wrap font-mono">{`return await context.llm(
  \`Translate to Spanish: \${context.text}\`
);`}</pre>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-neutral-300 mb-1">Trigger (without /)</label>
                <input
                  type="text"
                  value={newCommand.trigger}
                  onChange={(e) => setNewCommand({ ...newCommand, trigger: e.target.value.toLowerCase().replace(/\s/g, '-') })}
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded text-neutral-100"
                  placeholder="my-command"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-neutral-300 mb-1">Name</label>
                <input
                  type="text"
                  value={newCommand.name}
                  onChange={(e) => setNewCommand({ ...newCommand, name: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded text-neutral-100"
                  placeholder="My Command"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-neutral-300 mb-1">Description</label>
                <input
                  type="text"
                  value={newCommand.description}
                  onChange={(e) => setNewCommand({ ...newCommand, description: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded text-neutral-100"
                  placeholder="What this command does"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral-300 mb-1">Script</label>
                <textarea
                  value={newCommand.script_payload}
                  onChange={(e) => setNewCommand({ ...newCommand, script_payload: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-800 border border-neutral-700 rounded text-neutral-100 font-mono text-sm h-40"
                  placeholder="return context.text;"
                  required
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors"
                >
                  Create Command
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 rounded transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

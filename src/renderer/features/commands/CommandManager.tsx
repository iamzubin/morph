import { useState, useEffect } from 'react'
import { useCommandStore } from '../../stores/commandStore'
import type { UserCommand } from '../../../shared/types'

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

  const handleDelete = async (id: string) => {
    if (confirm('Delete this command?')) {
      await deleteCommand(id)
    }
  }

  return (
    <div className="absolute inset-0 bg-neutral-900 z-50 flex">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-neutral-700">
          <h2 className="text-lg font-medium text-neutral-100">Commands</h2>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!showForm ? (
            <div className="space-y-3">
              <button
                onClick={() => setShowForm(true)}
                className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
              >
                + New Command
              </button>

              <div className="mt-4">
                <h3 className="text-sm font-medium text-neutral-400 mb-2">Available Commands</h3>
                {commands.length === 0 ? (
                  <p className="text-sm text-neutral-500">No commands yet</p>
                ) : (
                  <div className="space-y-2">
                    {commands.map((cmd) => (
                      <div
                        key={cmd.trigger}
                        className="p-3 bg-neutral-800 rounded-lg"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <code className="text-sm text-blue-400">/{cmd.trigger}</code>
                            <span className="ml-2 text-sm text-neutral-300">{cmd.name}</span>
                          </div>
                          <button
                            onClick={() => handleDelete(cmd.trigger)}
                            className="text-xs text-neutral-500 hover:text-red-400"
                          >
                            Delete
                          </button>
                        </div>
                        {cmd.description && (
                          <p className="text-xs text-neutral-500 mt-1">{cmd.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 p-4 bg-neutral-800 rounded-lg">
                <h4 className="text-sm font-medium text-neutral-300 mb-2">Quick Examples</h4>
                <div className="space-y-3 text-xs">
                  <div>
                    <code className="text-blue-400">summarize</code>
                    <pre className="mt-1 text-neutral-500 whitespace-pre-wrap">{`return await context.llm(
  \`Summarize: \${context.text}\`,
  { temperature: 0.3 }
);`}</pre>
                  </div>
                  <div>
                    <code className="text-blue-400">translate</code>
                    <pre className="mt-1 text-neutral-500 whitespace-pre-wrap">{`return await context.llm(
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

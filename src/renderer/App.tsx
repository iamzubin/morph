import { useState, useEffect } from 'react'

function App(): JSX.Element {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setReady(true)
  }, [])

  if (!ready) {
    return (
      <div className="h-screen flex items-center justify-center bg-white dark:bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    )
  }

  return (
    <div className="h-screen flex bg-white dark:bg-gray-950">
      {/* Sidebar */}
      <aside className="w-64 border-r border-gray-200 dark:border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Morph</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <p className="text-sm text-gray-400 p-2">No documents yet</p>
        </div>
      </aside>

      {/* Editor */}
      <main className="flex-1 flex flex-col">
        <div className="flex-1 max-w-3xl mx-auto w-full p-8">
          <p className="text-gray-400">Select or create a document to start editing</p>
        </div>
      </main>
    </div>
  )
}

export default App

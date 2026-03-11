import { useState } from 'react'
import type { LLMConfig } from '../../../shared/types'
import { MCPSettings } from './MCPSettings'

const PROVIDER_PRESETS: Record<string, { baseUrl: string; model: string }> = {
  ollama: { baseUrl: 'http://localhost:11434/v1', model: 'llama3' },
  kimi: { baseUrl: 'https://api.moonshot.cn/v1', model: 'kimi-k2-0520' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  google: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash' },
  aistudio: { baseUrl: 'https://aistudio.googleapis.com/v1beta', model: 'gemini-2.0-flash-001' }
}

interface LLMSettingsProps {
  config: LLMConfig
  onSave: (config: LLMConfig) => Promise<void>
  onTest: () => Promise<{ ok: boolean; error?: string }>
  onClose: () => void
}

export function LLMSettings({ config, onSave, onTest, onClose }: LLMSettingsProps) {
  const [provider, setProvider] = useState<LLMConfig['provider']>(config.provider)
  const [apiKey, setApiKey] = useState(config.apiKey || '')
  const [baseUrl, setBaseUrl] = useState(config.baseUrl)
  const [model, setModel] = useState(config.model)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showMCP, setShowMCP] = useState(false)

  const handleProviderChange = (newProvider: LLMConfig['provider']) => {
    setProvider(newProvider)
    const preset = PROVIDER_PRESETS[newProvider]
    if (preset) {
      setBaseUrl(preset.baseUrl)
      setModel(preset.model)
    }
    setTestResult(null)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await onSave({ provider, apiKey, baseUrl, model })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTest = async () => {
    setIsTesting(true)
    setTestResult(null)
    try {
      // Save first so the test uses the current config
      await onSave({ provider, apiKey, baseUrl, model })
      const result = await onTest()
      setTestResult(result)
    } catch (err) {
      setTestResult({ ok: false, error: String(err) })
    } finally {
      setIsTesting(false)
    }
  }

  return (
    <div className="p-6 max-w-lg">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-neutral-100">LLM Settings</h2>
        <button
          onClick={onClose}
          className="text-neutral-400 hover:text-neutral-100"
        >
          X
        </button>
      </div>

      <div className="space-y-4">
        {/* Provider */}
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">
            Provider
          </label>
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value as LLMConfig['provider'])}
            className="w-full bg-neutral-800 border border-neutral-600 rounded px-3 py-2 text-neutral-100 text-sm"
          >
            <option value="ollama">Ollama (Local)</option>
            <option value="kimi">Kimi</option>
            <option value="openai">OpenAI</option>
            <option value="google">Google AI Studio</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        {/* API Key */}
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">
            API Key {provider === 'ollama' && '(not required)'}
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={provider === 'ollama' ? 'Optional' : 'Enter API key'}
            className="w-full bg-neutral-800 border border-neutral-600 rounded px-3 py-2 text-neutral-100 text-sm"
          />
        </div>

        {/* Base URL */}
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">
            Base URL
          </label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full bg-neutral-800 border border-neutral-600 rounded px-3 py-2 text-neutral-100 text-sm"
          />
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1">
            Model
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full bg-neutral-800 border border-neutral-600 rounded px-3 py-2 text-neutral-100 text-sm"
          />
        </div>

        {/* Test Result */}
        {testResult && (
          <div
            className={`p-3 rounded text-sm ${
              testResult.ok
                ? 'bg-green-900/30 text-green-400 border border-green-800'
                : 'bg-red-900/30 text-red-400 border border-red-800'
            }`}
          >
            {testResult.ok ? 'Connection successful!' : `Error: ${testResult.error}`}
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleTest}
            disabled={isTesting}
            className="px-4 py-2 text-sm rounded bg-neutral-700 text-neutral-200 hover:bg-neutral-600 disabled:opacity-50 transition-colors"
          >
            {isTesting ? 'Testing...' : 'Test Connection'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 transition-colors"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => setShowMCP(true)}
            className="px-4 py-2 text-sm rounded bg-neutral-700 text-neutral-200 hover:bg-neutral-600 transition-colors"
          >
            MCP
          </button>
        </div>
      </div>

      {showMCP && <MCPSettings onClose={() => setShowMCP(false)} />}
    </div>
  )
}

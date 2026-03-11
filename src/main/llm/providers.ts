import type { LLMConfig } from '../../shared/types'

/**
 * Default provider configurations.
 * All providers use an OpenAI-compatible /v1/chat/completions endpoint.
 * 
 * Note: Google AI Studio (aistudio.google.com) uses a different endpoint than
 * Google Cloud Vertex AI. AI Studio is simpler - just needs an API key from:
 * https://aistudio.google.com/app/apikey
 */
export const DEFAULT_PROVIDERS: Record<string, Omit<LLMConfig, 'apiKey'>> = {
  ollama: {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3'
  },
  kimi: {
    provider: 'kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    model: 'kimi-k2-0520'
  },
  openai: {
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini'
  },
  google: {
    provider: 'google',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.0-flash'
  },
  aistudio: {
    provider: 'aistudio',
    baseUrl: 'https://aistudio.googleapis.com/v1beta',
    model: 'gemini-2.0-flash-001'
  }
}

/**
 * Build a default LLMConfig for a given provider name.
 */
export function getDefaultConfig(provider: LLMConfig['provider']): LLMConfig {
  const defaults = DEFAULT_PROVIDERS[provider]
  if (defaults) {
    return { ...defaults, apiKey: '' }
  }
  // custom provider — user must fill in everything
  return {
    provider: 'custom',
    baseUrl: '',
    model: '',
    apiKey: ''
  }
}

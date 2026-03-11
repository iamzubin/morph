import OpenAI from 'openai'
import type { LLMConfig, LLMOptions } from '../../shared/types'
import { getSetting, setSetting } from '../models/settings'
import { getDefaultConfig } from './providers'

/**
 * Read the persisted LLM configuration from the settings table.
 * Falls back to the Ollama defaults if nothing is stored yet.
 */
export function getLLMConfig(): LLMConfig {
  const raw = getSetting('llm_config')
  if (raw) {
    try {
      return JSON.parse(raw) as LLMConfig
    } catch {
      // corrupt value — fall through to default
    }
  }
  return getDefaultConfig('ollama')
}

/**
 * Persist the LLM configuration to the settings table.
 */
export function setLLMConfig(config: LLMConfig): void {
  setSetting('llm_config', JSON.stringify(config))
}

/**
 * Build an OpenAI-compatible client from the current config.
 */
function buildClient(config: LLMConfig): OpenAI {
  return new OpenAI({
    apiKey: config.apiKey || 'ollama', // Ollama doesn't need a real key
    baseURL: config.baseUrl.replace(/\/+$/, '') // trim trailing slash
  })
}

/**
 * Send a chat completion request.
 * This is the function injected into the sandbox as `context.llm(prompt)`.
 */
export async function chatCompletion(
  prompt: string,
  options?: LLMOptions
): Promise<string> {
  const config = getLLMConfig()
  const client = buildClient(config)

  const response = await client.chat.completions.create({
    model: options?.model || config.model,
    messages: [
      ...(options?.systemPrompt
        ? [{ role: 'system' as const, content: options.systemPrompt }]
        : []),
      { role: 'user' as const, content: prompt }
    ],
    temperature: options?.temperature ?? 0.7,
    max_tokens: options?.maxTokens
  })

  return response.choices[0]?.message?.content || ''
}

/**
 * Test the current LLM connection by sending a trivial completion.
 */
export async function testConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    const config = getLLMConfig()
    const client = buildClient(config)

    await client.chat.completions.create({
      model: config.model,
      messages: [{ role: 'user', content: 'Say "ok".' }],
      max_tokens: 5
    })

    return { ok: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, error: message }
  }
}

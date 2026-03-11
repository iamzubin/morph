import * as vm from 'vm'
import type { CommandContext, CommandResult, LLMOptions } from '../../shared/types'

// Safe fetch proxy implementation
interface FetchResponse {
  ok: boolean
  status: number
  text: () => Promise<string>
  json: () => Promise<unknown>
}

async function safeFetch(url: string, options?: { method?: string; body?: string; headers?: Record<string, string> }): Promise<FetchResponse> {
  // URL validation - only allow http/https
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new Error(`Invalid URL: ${url}`)
  }
  
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error(`URL protocol not allowed: ${parsedUrl.protocol}`)
  }
  
  // Method restriction - only GET/POST
  const method = options?.method?.toUpperCase() || 'GET'
  if (method !== 'GET' && method !== 'POST') {
    throw new Error(`HTTP method not allowed: ${method}`)
  }
  
  // 10-second timeout
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 10000)
  
  try {
    const response = await fetch(url, {
      method,
      headers: options?.headers,
      body: options?.body,
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    return {
      ok: response.ok,
      status: response.status,
      text: () => response.text(),
      json: () => response.json()
    }
  } catch (error) {
    clearTimeout(timeoutId)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout (10s)')
    }
    throw error
  }
}

interface SandboxAPI {
  text: string
  documentId: string
  blockId: string
  llm: (prompt: string, options?: LLMOptions) => Promise<string>
  fetch: (url: string, options?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<FetchResponse>
  result: (content: string) => void
  uiResult: (component: string, props: Record<string, unknown>) => void
}

/**
 * Execute a user command script in a sandboxed vm context.
 *
 * The script receives a `context` object with:
 *   - text, documentId, blockId  (from the calling block)
 *   - llm(prompt, options?)      (calls the configured LLM provider)
 *   - result(content)            (return plain-text output)
 *   - uiResult(component, props) (return a custom UI node)
 */
export async function runInSandbox(
  scriptPayload: string,
  commandContext: CommandContext,
  llmFn: (prompt: string, options?: LLMOptions) => Promise<string>
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    let settled = false

    const finish = (result: CommandResult): void => {
      if (settled) return
      settled = true
      resolve(result)
    }

    const api: SandboxAPI = {
      text: commandContext.text,
      documentId: commandContext.documentId,
      blockId: commandContext.blockId,

      llm: async (prompt: string, options?: LLMOptions): Promise<string> => {
        return llmFn(prompt, options)
      },

      fetch: async (url: string, options?: { method?: string; body?: string; headers?: Record<string, string> }): Promise<FetchResponse> => {
        return safeFetch(url, options)
      },

      result: (content: string): void => {
        finish({ type: 'text', content })
      },

      uiResult: (component: string, props: Record<string, unknown>): void => {
        finish({ type: 'ui', component, props })
      }
    }

    // Build the sandbox context — expose only the `context` object and
    // a limited set of safe globals.
    const sandbox: Record<string, unknown> = {
      context: api,
      console: {
        log: (...args: unknown[]) => console.log('[sandbox]', ...args),
        warn: (...args: unknown[]) => console.warn('[sandbox]', ...args),
        error: (...args: unknown[]) => console.error('[sandbox]', ...args)
      },
      setTimeout: undefined,
      setInterval: undefined,
      fetch: safeFetch,
      require: undefined,
      process: undefined,
      __dirname: undefined,
      __filename: undefined
    }

    vm.createContext(sandbox)

    // Wrap the user script in an async IIFE so `await` works at the top level.
    const wrappedScript = `(async () => { ${scriptPayload} })()`

    const SCRIPT_TIMEOUT = 30_000 // 30 seconds max execution time

    try {
      const script = new vm.Script(wrappedScript, {
        filename: 'user-command.js'
      })

      const maybePromise = script.runInContext(sandbox, { timeout: SCRIPT_TIMEOUT })

      // If the script returned a promise (it will, because of the async IIFE),
      // wait for it to settle.
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then(() => {
            // If the script didn't explicitly call result() or uiResult(),
            // return empty text.
            if (!settled) {
              finish({ type: 'text', content: '' })
            }
          })
          .catch((err: Error) => {
            if (!settled) {
              settled = true
              resolve({ type: 'error', message: err.message || String(err) })
            }
          })
      } else {
        // Synchronous script that didn't call result()
        if (!settled) {
          finish({ type: 'text', content: '' })
        }
      }
    } catch (err: unknown) {
      if (!settled) {
        settled = true
        const message = err instanceof Error ? err.message : String(err)
        resolve({ type: 'error', message })
      }
    }
  })
}

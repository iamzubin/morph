import * as vm from 'vm'
import type { CommandContext, CommandResult, LLMOptions } from '../../shared/types'

interface SandboxAPI {
  text: string
  documentId: string
  blockId: string
  llm: (prompt: string, options?: LLMOptions) => Promise<string>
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

      result: (content: string): void => {
        finish({ type: 'text', content })
      },

      uiResult: (component: string, props: Record<string, unknown>): void => {
        finish({ type: 'ui', component, props })
      }
    }

    // Build the sandbox context — expose only the `context` object and
    // a limited set of safe globals.
    const sandbox = {
      context: api,
      console: {
        log: (...args: unknown[]) => console.log('[sandbox]', ...args),
        warn: (...args: unknown[]) => console.warn('[sandbox]', ...args),
        error: (...args: unknown[]) => console.error('[sandbox]', ...args)
      },
      setTimeout: undefined,
      setInterval: undefined,
      fetch: undefined,
      require: undefined,
      process: undefined,
      __dirname: undefined,
      __filename: undefined
    }

    vm.createContext(sandbox)

    // Wrap the user script in an async IIFE so `await` works at the top level.
    const wrappedScript = `(async () => { ${scriptPayload} })()`

    const timeout = 30_000 // 30 seconds max execution time

    try {
      const script = new vm.Script(wrappedScript, {
        filename: 'user-command.js',
        timeout
      })

      const maybePromise = script.runInContext(sandbox, { timeout })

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

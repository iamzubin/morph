// lib/isolated-vm-sandbox.ts
import ivm from 'isolated-vm';
import { CommandContext, CommandResult } from '../types';

export interface SandboxConfig {
  memoryLimitMB: number;
  timeoutMs: number;
  allowFetch: boolean;
  allowedDomains?: string[];
}

const DEFAULT_CONFIG: SandboxConfig = {
  memoryLimitMB: 128,
  timeoutMs: 5000,
  allowFetch: true,
  allowedDomains: ['api.openai.com', 'api.github.com'], // Whitelist
};

export class CommandSandbox {
  private config: SandboxConfig;
  private isolate: ivm.Isolate | null = null;

  constructor(config: Partial<SandboxConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Execute user-defined JavaScript in an isolated V8 context
   */
  async execute(
    scriptPayload: string,
    context: CommandContext
  ): Promise<CommandResult> {
    // Create new isolate for each execution (security best practice)
    this.isolate = new ivm.Isolate({
      memoryLimit: this.config.memoryLimitMB,
    });

    try {
      // Create a fresh context
      const vmContext = await this.isolate.createContext();
      
      // Set up the sandbox environment
      await this.setupSandbox(vmContext, context);
      
      // Wrap user code in an async IIFE to allow async/await
      const wrappedCode = `
        (async function() {
          ${scriptPayload}
        })()
      `;
      
      // Compile the script
      const script = await this.isolate.compileScript(wrappedCode, {
        produceCachedData: false,
      });
      
      // Execute with timeout
      const result = await script.run(vmContext, {
        timeout: this.config.timeoutMs,
        release: true, // Auto-release after execution
      });
      
      // Handle the result
      return this.processResult(result);
      
    } catch (error) {
      return {
        type: 'error',
        message: error instanceof Error ? error.message : 'Execution failed',
      };
    } finally {
      // Always dispose the isolate to free memory
      this.isolate.dispose();
      this.isolate = null;
    }
  }

  /**
   * Set up the sandbox environment with safe globals
   */
  private async setupSandbox(
    vmContext: ivm.Context,
    context: CommandContext
  ): Promise<void> {
    const jail = vmContext.global;
    
    // 1. Inject the context object (read-only copy)
    await jail.set(
      'context',
      new ivm.Reference({
        text: context.text,
        documentId: context.documentId,
        blockId: context.blockId,
      }),
      { copy: true }
    );

    // 2. Safe console implementation
    const consoleLog = new ivm.Reference((...args: any[]) => {
      console.log('[User Script]', ...args);
    });
    await jail.set('console', new ivm.Reference({
      log: consoleLog,
      error: consoleLog,
      warn: consoleLog,
    }));

    // 3. Utility functions
    await jail.set('sleep', new ivm.Reference(
      (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
    ));

    await jail.set('JSON', new ivm.Reference(JSON));
    await jail.set('Math', new ivm.Reference(Math));
    await jail.set('Date', new ivm.Reference(Date));
    
    // 4. Proxy fetch (if enabled)
    if (this.config.allowFetch) {
      await jail.set('fetch', new ivm.Reference(
        this.createSafeFetch()
      ));
    }

    // 5. Helper for returning UI components
    await jail.set('renderUI', new ivm.Reference(
      (component: string, props: Record<string, any>) => ({
        __type: 'ui',
        component,
        props,
      })
    ));
  }

  /**
   * Create a safe fetch proxy with domain restrictions
   */
  private createSafeFetch(): (url: string, options?: any) => Promise<any> {
    return async (url: string, options: any = {}) => {
      try {
        const parsedUrl = new URL(url);
        
        // Check domain whitelist
        if (this.config.allowedDomains) {
          const isAllowed = this.config.allowedDomains.some(
            domain => parsedUrl.hostname === domain || 
                      parsedUrl.hostname.endsWith(`.${domain}`)
          );
          
          if (!isAllowed) {
            throw new Error(`Domain not allowed: ${parsedUrl.hostname}`);
          }
        }

        // Enforce restrictions
        const safeOptions = {
          method: ['GET', 'POST'].includes(options.method) ? options.method : 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
          },
          body: options.body,
          timeout: 10000, // 10 second fetch timeout
        };

        // Make the request
        const response = await fetch(url, safeOptions);
        
        // Return simplified response object
        return {
          ok: response.ok,
          status: response.status,
          statusText: response.statusText,
          text: await response.text(),
          json: async () => JSON.parse(await response.text()),
        };
      } catch (error) {
        throw new Error(`Fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };
  }

  /**
   * Process the execution result into a CommandResult
   */
  private processResult(result: any): CommandResult {
    if (result === undefined || result === null) {
      return { type: 'text', content: '' };
    }

    // Check for UI rendering directive
    if (result && result.__type === 'ui') {
      return {
        type: 'ui',
        component: result.component,
        props: result.props || {},
      };
    }

    // Handle different return types
    if (typeof result === 'string') {
      return { type: 'text', content: result };
    }

    if (typeof result === 'object') {
      return { type: 'text', content: JSON.stringify(result, null, 2) };
    }

    return { type: 'text', content: String(result) };
  }

  /**
   * Terminate execution (for cancellation)
   */
  terminate(): void {
    if (this.isolate) {
      this.isolate.dispose();
      this.isolate = null;
    }
  }
}

// Singleton instance for reuse
export const commandSandbox = new CommandSandbox();

// Example usage in IPC handler:
/*
ipcMain.handle('run-custom-command', async (event, trigger: string, context: CommandContext) => {
  const db = getDatabase();
  const command = db.prepare('SELECT * FROM user_commands WHERE trigger = ?').get(trigger);
  
  if (!command) {
    return { type: 'error', message: `Command not found: ${trigger}` };
  }

  return await commandSandbox.execute(command.script_payload, context);
});
*/

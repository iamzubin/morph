import { ipcMain } from 'electron'
import { chatCompletion, getLLMConfig } from '../llm/client'
import { getActiveDesignSystem } from '../models/element-type'
import { getSetting, setSetting } from '../models/settings'

interface GenerationRequest {
  prompt: string
  elementType: string
  designSystem?: string
}

export function registerGenerationHandlers(): void {
  ipcMain.handle('generate-element', async (_event, request: GenerationRequest) => {
    const { prompt, elementType } = request
    
    const designSystem = getActiveDesignSystem()
    const designPrompt = designSystem?.prompt || ''
    
    const userPrompt = getSetting('user_system_prompt') || ''
    
    const rawServers = getSetting('mcp_servers')
    let mcpInfo = ''
    if (rawServers) {
      try {
        const servers = JSON.parse(rawServers)
        if (servers.length > 0) {
           mcpInfo = `\n\n## Available MCP Capabilities
You can leverage these capabilities in your generated code.
MCP Servers configured: ${servers.map((s: any) => s.name).join(', ')}.
You have access to:
- window.api.proxyFetch(url): Get data from external sources (JSON or text).
- window.api.executeMCPTool(toolName, args): Call specific MCP tools.
Example: const data = await window.api.executeMCPTool('weather:get_forecast', { location: 'London' });`
        }
      } catch (e) {}
    }

    const APP_SYSTEM_PROMPT = `You are Morph, an AI assistant for a note-taking app.
    
OUTPUT FORMAT: You MUST respond with ONLY valid JSON. No markdown, no explanation, no code blocks.

ELEMENT SCHEMAS:

- paragraph: {"text": "string", "alignment": "left|center|right"}
- heading: {"text": "string", "level": 1-6}
- code: {"code": "actual code string", "language": "javascript|python|typescript|html|css|sql|bash"}
- quote: {"text": "string", "author": "string (optional)"}
- image: {"url": "https://...", "alt": "description", "caption": "optional"}
- embed: {"url": "https://...", "type": "youtube|vimeo|link"}
- list: {"items": ["item1", "item2"], "style": "bullet|numbered|checkbox"}
- divider: {"style": "solid|dashed|dotted"}
- table: {"headers": ["col1", "col2"], "rows": [["r1c1", "r1c2"], ["r2c1", "r2c2"]]}
- callout: {"text": "string", "icon": "💡", "variant": "info|warning|success|error"}
- chart: {"type": "bar|line|pie", "data": {"labels": [], "datasets": []}, "title": "string"}
- custom: {"code": "React component as string (MUST use React.createElement, NO JSX)", "props": {}}

RULES:
- For code: full working code, no placeholders
- For tables: 3-5 rows minimum
- For lists: 5-7 items
- For custom: full React component code using React.createElement (DO NOT use JSX)
- Always use double quotes in JSON
- No trailing commas${mcpInfo}`

    const systemPrompt = [
      APP_SYSTEM_PROMPT,
      designPrompt && `\n\n## Design Guidelines\n${designPrompt}`,
      userPrompt && `\n\n## User Preferences\n${userPrompt}`
    ].filter(Boolean).join('\n\n')

    const schemaPrompt = getElementSchemaPrompt(elementType)
    
    const fullPrompt = `${schemaPrompt}

User request: ${prompt}

Generate the content as JSON following the schema above.`

    let lastError = ''
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const retryPrefix = attempt > 1 ? `Previous attempt failed with error: ${lastError}. PLEASE ENSURE VALID JSON OUTPUT.\n\n` : ''
        
        const result = await chatCompletion(retryPrefix + fullPrompt, {
          systemPrompt,
          temperature: attempt === 1 ? 0.7 : 0.4,
          maxTokens: 4000
        })

        let jsonStr = result.trim()
        
        if (jsonStr.includes('```')) {
          const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
          if (match) jsonStr = match[1]
        }
        
        const start = jsonStr.indexOf('{')
        const end = jsonStr.lastIndexOf('}')
        
        if (start !== -1 && end !== -1) {
          jsonStr = jsonStr.substring(start, end + 1)
          
          try {
            const parsed = JSON.parse(jsonStr)
            return { success: true, result: parsed }
          } catch (e) {
            try {
              const escaped = jsonStr.replace(/[\u0000-\u001F\u007F-\u009F]/g, (c) => {
                switch (c) {
                  case '\n': return '\\n';
                  case '\r': return '\\r';
                  case '\t': return '\\t';
                  default: return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
                }
              });
              const parsed = JSON.parse(escaped)
              return { success: true, result: parsed }
            } catch (e2) {
              lastError = String(e2)
            }
          }
        } else {
          lastError = 'No JSON object found in response'
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err)
      }
      
      if (attempt < 3) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }

    return { success: false, error: `Failed after 3 attempts. Last error: ${lastError}` }
  })

  ipcMain.handle('get-user-prompt', async () => {
    return getSetting('user_system_prompt') || ''
  })

  ipcMain.handle('set-user-prompt', async (_event, prompt: string) => {
    setSetting('user_system_prompt', prompt)
  })
}

function getElementSchemaPrompt(elementType: string): string {
  const schemas: Record<string, string> = {
    paragraph: `Generate a paragraph of text.
Schema: { "text": "string", "alignment": "left|center|right" }`,

    heading: `Generate a heading.
Schema: { "text": "string", "level": 1-6 }`,

    code: `Generate code snippet.
Schema: { "code": "string (the actual code)", "language": "string (programming language)" }`,

    quote: `Generate a quote.
Schema: { "text": "string", "author": "string (optional)" }`,

    image: `Generate image placeholder.
Schema: { "url": "string (image URL)", "alt": "string", "caption": "string (optional)" }`,

    embed: `Generate an embed.
Schema: { "url": "string (embed URL)", "type": "youtube|vimeo|twitter|link" }`,

    list: `Generate a list.
Schema: { "items": ["string"], "style": "bullet|numbered|checkbox" }`,

    divider: `Generate a divider.
Schema: { "style": "solid|dashed|dotted" }`,

    table: `Generate a table.
Schema: { "headers": ["string"], "rows": [["string"]] }`,

    callout: `Generate a callout.
Schema: { "text": "string", "icon": "emoji", "variant": "info|warning|success|error" }`,

    chart: `Generate chart data.
Schema: { "type": "line|bar|pie|area", "data": { "labels": [], "datasets": [] }, "title": "string" }`,

    custom: `Generate a full React component for a custom element.
RULES for 'code':
1. DO NOT use JSX. Use React.createElement only.
2. The code should define a component and then return it.
3. Example:
const MyComponent = (props) => {
  return React.createElement('div', { className: 'p-4 bg-neutral-800' }, 'Hello ' + props.name);
};
return MyComponent;
4. You have access to: React, useState, useEffect, useMemo, useCallback, useRef.
5. Use Morph's design system colors (var(--primary), var(--surface), etc.) and Inter font.
Schema: { "code": "string", "props": {} }`
  }

  return schemas[elementType] || `Generate content for ${elementType} element.`
}

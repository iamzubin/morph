import { ipcMain } from 'electron'
import { chatCompletion, getLLMConfig } from '../llm/client'
import { getActiveDesignSystem } from '../models/element-type'
import { getSetting, setSetting } from '../models/settings'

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
- custom: {"code": "React component as string", "props": {}}

RULES:
- For code: full working code, no placeholders
- For tables: 3-5 rows minimum
- For lists: 5-7 items
- For custom: full React component code
- Always use double quotes in JSON
- No trailing commas`

interface GenerationRequest {
  prompt: string
  elementType: string
  designSystem?: string
}

export function registerGenerationHandlers(): void {
  ipcMain.handle('generate-element', async (_event, request: GenerationRequest) => {
    const { prompt, elementType } = request
    
    // Get design system prompt
    const designSystem = getActiveDesignSystem()
    const designPrompt = designSystem?.prompt || ''
    
    // Get user-specific prompt from settings
    const userPrompt = getSetting('user_system_prompt') || ''
    
    // Build the full system prompt
    const systemPrompt = [
      APP_SYSTEM_PROMPT,
      designPrompt && `\n\n## Design Guidelines\n${designPrompt}`,
      userPrompt && `\n\n## User Preferences\n${userPrompt}`
    ].filter(Boolean).join('\n\n')

    // Get element type schema info for the prompt
    const schemaPrompt = getElementSchemaPrompt(elementType)
    
    const fullPrompt = `${schemaPrompt}

User request: ${prompt}

Generate the content as JSON following the schema above.`

    try {
      console.log('[Generation] Prompt:', prompt)
      console.log('[Generation] Element Type:', elementType)
      console.log('[Generation] System Prompt:', systemPrompt)
      
      const result = await chatCompletion(fullPrompt, {
        systemPrompt,
        temperature: 0.7,
        maxTokens: 4000
      })

      console.log('[Generation] Raw LLM Response:', result)
      
      // Try to parse the JSON response
      const jsonMatch = result.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        console.log('[Generation] Parsed Result:', parsed)
        return { success: true, result: parsed }
      }
      
      // If no JSON found, return the raw result
      return { success: true, result: { text: result } }
    } catch (err) {
      console.error('Generation failed:', err)
      return { success: false, error: err instanceof Error ? err.message : String(err) }
    }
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

    custom: `Generate custom element.
Schema: { "code": "string (React component code)", "props": {} }`
  }

  return schemas[elementType] || `Generate content for ${elementType} element.`
}

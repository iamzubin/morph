# Morph API Learnings & Documentation

This file contains learnings about APIs needed for Morph development.

## LLM Providers

### Google AI Studio (aistudio.google.com)

**API Key:** Get from https://aistudio.google.com/app/apikey

**Endpoint:** `https://aistudio.googleapis.com/v1beta/models/{model}:generateContent`

**OpenAI-compatible endpoint:** `https://aistudio.googleapis.com/v1beta/openai/chat/completions`

**Models:**
- gemini-2.0-flash-001
- gemini-2.0-flash
- gemini-1.5-flash
- gemini-1.5-pro

**Notes:**
- Simpler than Google Cloud Vertex AI
- Just needs API key (no OAuth)
- Has free tier quotas
- Check https://ai.google.dev/pricing for rates

### Google Cloud Vertex AI

**More complex:**
- Requires OAuth2 or service account
- Project-based quotas
- More enterprise features
- See Gemini CLI auth plugin for implementation

### Gemini CLI Auth (Future)

- Uses OAuth2 flow
- Works with Google accounts directly
- Uses same quotas as Gemini CLI
- Plugin: https://github.com/jenslys/opencode-gemini-auth
- Can potentially import this as a library

## MCP (Model Context Protocol)

### What is MCP?

MCP is a protocol for AI models to interact with external tools/services.
Similar to OpenAI's function calling, but standardized.

### Built-in Tools Implemented

1. **fetch** - HTTP requests
   ```javascript
   context.fetch(url, options)
   ```

2. **search** - Web search (simple DuckDuckGo)

### Custom Elements Need

For RSS, Weather, etc., we need:
1. MCP tools for each service
2. OR direct API calls via the fetch tool
3. OR custom elements that use fetch in their renderer

## Custom Elements System

### How Elements Work

1. **Element Types** (stored in DB)
   - Define schemas for each element type
   - Stored in `element_types` table

2. **Custom Elements** (instances)
   - Created in documents
   - Store properties as JSON
   - Rendered via React components

3. **Renderers** 
   - React components in `src/renderer/features/elements/renderers/`
   - Registered in `registry.ts`

### Built-in Element Types

From database seed:
- paragraph, heading, code, quote
- image, embed, list, divider
- table, callout, chart, custom

### Creating Custom Elements

1. Add to `element-types.ts` seed data (for new types)
2. Create renderer in `renderers/index.tsx`
3. Register renderer in `registry.ts`

### For RSS/Weather Elements

Option A: Create new element types with API-based renderers
Option B: Use custom element type with code property
Option C: Use iframe with external component

## Iframe Communication (Future)

For complex elements, use postMessage:

```javascript
// Parent
iframe.contentWindow.postMessage({ type: 'data' }, '*')

// Iframe
window.addEventListener('message', (event) => {
  // Handle data
})
```

## Key Files

- `src/main/ipc/generation.ts` - LLM generation with prompts
- `src/main/ipc/mcp.ts` - MCP tool execution
- `src/main/llm/providers.ts` - Provider configs
- `src/main/models/element-type.ts` - Element CRUD
- `src/renderer/features/elements/renderers/` - Element renderers

## Todo/Next Steps

- [ ] Test Google AI Studio provider
- [ ] Create RSS feed element
- [ ] Create weather element
- [ ] Implement MCP tool registry
- [ ] Add more MCP tools (news, stocks, etc.)
- [ ] Consider Gemini CLI auth import

# Morph - Product Specification

> A local-first, block-based notes application with real-time extensibility through programmable `/` commands and AI-generated elements.

**⚠️ Implementation Guide**: If you're an AI agent implementing features, please read [AI_SPEC.md](./AI_SPEC.md) first for detailed technical specifications.

---

## What is Morph?

Morph is a desktop notes app that puts the power of customization in your hands. Unlike other note-taking apps where you're stuck with fixed features, Morph lets you create your own tools and elements directly within the editor.

### Key Features

📝 **Block-Based Editor**  
Write in a modern, clean editor that organizes content into blocks (paragraphs, headings, code, etc.)

⚡ **Programmable Commands**  
Type `/` to access commands, or create your own custom tools with JavaScript. Want a command that summarizes text? Translate to Spanish? Generate code? Build it yourself in seconds.

🤖 **AI-Powered**  
Connect to any LLM provider (OpenAI, Kimi, Ollama, Google AI Studio) and use AI directly in your custom commands.

🧩 **AI-Generated Elements**  
Like Notion, every element (paragraph, table, chart, embed) is a database element. Use AI to generate them: type `/generate` inline and describe what you want. Iterate through variations, view and edit the code, or let AI improve it automatically.

🔒 **Local-First**  
All your data stays on your computer in a SQLite database. No cloud required, no subscription needed.

💻 **Cross-Platform**  
Works on macOS, Windows, and Linux.

---

## How It Works

### Creating a Custom Tool

1. Open the Command Manager from the sidebar
2. Write JavaScript code for your tool:
   ```javascript
   const summary = await context.llm(
     `Summarize: ${context.text}`
   );
   return summary;
   ```
3. Click Save — your tool is instantly available everywhere

### Using Your Tool

1. Select any text in your document
2. Type `/my-tool` and press Enter
3. Your tool runs and inserts the result

### AI-Generated Elements

Like Notion, every element in Morph is a database element that can be AI-generated:

1. Type `/generate` inline in the editor
2. Describe what you want in the prompt
3. Custom elements can fetch live data (weather, stocks, APIs), access document properties, or call AI to improve themselves.

---

## Architecture Overview

Morph is built with:

- **Electron** — Desktop app framework
- **React + BlockNote (TipTap)** — Modern block-based rich-text editor
- **SQLite (via sql.js)** — Local database, no setup required
- **Node.js VM** — Sandboxed script execution

### Security

Your custom scripts run in a secure sandbox with:
- ✅ Access to AI (`context.llm()`)
- ✅ Safe network requests (`context.fetch()`)
- ❌ No file system access
- ❌ No system commands
- ⏱️ 10-second execution timeout

---

## Supported LLM Providers

| Provider | Base URL | Models |
|----------|----------|--------|
| **Ollama** | `http://localhost:11434/v1` | llama3, mistral, etc. (local) |
| **Kimi** | `https://api.moonshot.cn/v1` | kimi-k2-0520 |
| **OpenAI** | `https://api.openai.com/v1` | gpt-4o, gpt-4o-mini |
| **Google AI Studio** | `https://generativelanguage.googleapis.com/v1beta/openai` | gemini-2.0-flash |
| **Custom** | User-defined | Any OpenAI-compatible model |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + N` | New document |
| `Ctrl/Cmd + S` | Save document |
| `Ctrl/Cmd + W` | Delete current document (moves to trash) |
| `Ctrl/Cmd + K` | Open command palette |
| `/` | Show slash commands in editor |

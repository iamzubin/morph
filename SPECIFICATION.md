# Morph - Product Specification

> A local-first, block-based notes application with real-time extensibility through programmable `/` commands.

**⚠️ Implementation Guide**: If you're an AI agent implementing features, please read [AI_SPEC.md](./AI_SPEC.md) first for detailed technical specifications.

---

## What is Morph?

Morph is a desktop notes app that puts the power of customization in your hands. Unlike other note-taking apps where you're stuck with fixed features, Morph lets you create your own tools directly within the editor.

### Key Features

📝 **Block-Based Editor**  
Write in a modern, clean editor that organizes content into blocks (paragraphs, headings, code, etc.)

⚡ **Programmable Commands**  
Type `/` to access commands, or create your own custom tools with JavaScript. Want a command that summarizes text? Translate to Spanish? Generate code? Build it yourself in seconds.

🤖 **AI-Powered**  
Connect to any LLM provider (OpenAI, Kimi, Ollama, Google AI Studio) and use AI directly in your custom commands.

🧩 **AI-Generated Elements**  
Like Notion, every element (paragraph, table, chart, embed) is a database element. Use AI to generate them: type `/generate table` and describe what you want. Iterate through variations, view and edit the code, or let AI improve it automatically.

🔒 **Local-First**  
All your data stays on your computer in a SQLite database. No cloud required, no subscription needed.

💻 **Cross-Platform**  
Works on macOS, Windows, and Linux.

---

## How It Works

### Creating a Custom Tool

1. Type `/build my-tool` in the editor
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

1. Type `/generate [type]` — e.g., `/generate table`, `/generate chart`
2. Describe what you want in the prompt
3. See 3 variations generated in real-time
4. Pick the one you like, or edit the code directly
5. Elements can fetch data from the internet (with permission)
6. If something breaks, AI auto-repairs up to 3 times

**Custom elements can:**
- Fetch live data (weather, stocks, APIs)
- Access document properties
- Call AI to improve themselves
- Store data persistently

---

## Architecture Overview

Morph is built with:

- **Electron** — Desktop app framework
- **React + TipTap** — Modern rich-text editor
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

## Getting Started

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/morph.git
cd morph

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

### Configuration

1. Open Settings (gear icon in sidebar)
2. Choose your LLM provider:
   - **Ollama** (local, free)
   - **Kimi** (Chinese LLM)
   - **OpenAI** (GPT models)
   - **Google AI Studio** (Gemini models)
   - **Custom** (any OpenAI-compatible API)
3. Enter your API key
4. Test the connection
5. Save

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + N` | New document |
| `Ctrl/Cmd + S` | Save document |
| `Ctrl/Cmd + W` | Delete current document (moves to trash) |
| `Ctrl/Cmd + K` | Open command palette |
| `/` | Show slash commands in editor |

---

## Data Storage

All data is stored locally in:

- **macOS**: `~/Library/Application Support/Morph/`
- **Windows**: `%APPDATA%/Morph/`
- **Linux**: `~/.config/Morph/`

The database file (`morph.db`) contains all your documents, blocks, custom commands, and settings.

### Backup

Simply copy the `morph.db` file to create a backup. You can also export individual documents in the future (feature coming soon).

---

## Example Custom Commands

### Summarize
```javascript
return await context.llm(
  `Summarize this in 2 sentences:\n${context.text}`,
  { temperature: 0.3 }
);
```

### Translate to Spanish
```javascript
return await context.llm(
  `Translate to Spanish:\n${context.text}`,
  { temperature: 0.2 }
);
```

### Word Count
```javascript
const words = context.text.split(/\s+/).length;
return `Word count: ${words}`;
```

### Fetch Weather
```javascript
const response = await context.fetch(
  'https://api.weatherapi.com/v1/current.json?key=YOUR_KEY&q=London'
);
const data = await response.json();
return `Current temp: ${data.current.temp_c}°C`;
```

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

## Development

### Project Structure

```
morph/
├── src/
│   ├── main/          # Electron main process (Node.js)
│   ├── preload/       # Electron preload script
│   ├── renderer/      # React frontend
│   └── shared/        # Shared types
├── resources/         # Static assets
└── build/            # Build output
```

### Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, TipTap
- **State**: Zustand
- **Backend**: Node.js, Electron
- **Database**: SQLite via sql.js (WASM)
- **Scripting**: Node.js VM module

### Commands

```bash
npm run dev      # Development with hot reload
npm run build    # Production build
npm run package  # Package for distribution
npm run make     # Create installers
npm test         # Run tests
npm run typecheck  # TypeScript check
npm run lint     # Linting
```

---

## For Developers

### Adding New Features

1. Check [TASKS.md](./TASKS.md) for the complete task list
2. Read [AI_SPEC.md](./AI_SPEC.md) for technical implementation details
3. Follow the existing code patterns
4. Ensure TypeScript strict mode compliance
5. Test keyboard shortcuts (Ctrl and Cmd)

### Contributing

1. Create a feature branch
2. Implement the feature
3. Run tests: `npm run typecheck && npm run lint`
4. Submit a pull request

---

## Roadmap

### Current (v0.1)
- ✅ Block-based editor
- ✅ Custom JavaScript commands
- ✅ LLM integration
- ✅ Local SQLite storage
- ✅ Trash/restore
- ✅ Search

### Future
- 🔄 Plugin marketplace
- 🔄 Encrypted sync
- 🔄 Mobile companion
- 🔄 Real-time collaboration
- 🔄 Export formats (Markdown, PDF)
- 🔄 Plugin sharing

---

## License

MIT License - See LICENSE file

---

**Questions?** Open an issue on GitHub or check the documentation.

**AI Implementation Guide**: See [AI_SPEC.md](./AI_SPEC.md)  
**Task Breakdown**: See [TASKS.md](./TASKS.md)  
**Agent Workflow**: See [AGENTS.md](./AGENTS.md)

---

*Morph - Your thoughts, your tools, your way.*

# Morph: Migration to BlockNote

This document contains instructions for the next agent to migrate Morph's editor from vanilla TipTap to BlockNote (`@blocknote/react`), a Notion-style block-based rich text editor built on top of TipTap.

## Why BlockNote?
We are building a Notion-style editor where custom React elements (like RSS feeds, timers, LLM-generated UI) are native blocks. Building drag-and-drop handles, block-level nesting, and block-specific context menus from scratch in vanilla TipTap is extremely complex. BlockNote provides all of this out of the box, with a first-class API for custom React blocks.

## Objectives
1. Replace the vanilla TipTap editor with BlockNote.
2. Migrate document storage from raw HTML to BlockNote's structured JSON format.
3. Re-implement custom elements (RSS, Timer, Weather, Custom LLM code) as native BlockNote custom blocks.
4. Add configuration UI states for elements (e.g., an input field to set the RSS URL when the block is first inserted).
5. Integrate our custom slash commands (`/generate`, `/insert`) into BlockNote's native slash menu.

## Step-by-Step Implementation Guide

### 1. Installation
Install the necessary packages:
```bash
npm install @blocknote/core @blocknote/react @blocknote/mantine
```

### 2. Editor Replacement (`src/renderer/features/editor/Editor.tsx`)
- Replace `useEditor` from `@tiptap/react` with `useCreateBlockNote` from `@blocknote/react`.
- Render `<BlockNoteView editor={editor} theme="dark" />` (use the Mantine theme CSS).
- Remove our custom `SlashCommandPalette.tsx` — we will use BlockNote's native `/` menu instead.

### 3. Data Storage Migration
- Currently, `documentStore` saves raw HTML strings. BlockNote uses an array of block objects.
- Update `handleEditorUpdate` to save `editor.document` (JSON) instead of HTML.
- **Important:** Ensure you update the database type / saving mechanism in `src/main/models/document.ts` or `block.ts` to handle JSON arrays properly.

### 4. Custom Blocks API
BlockNote uses `createReactBlockSpec` to define custom blocks. 

**Example Custom Block (Timer):**
```typescript
import { createReactBlockSpec } from "@blocknote/react";

export const TimerBlock = createReactBlockSpec(
  {
    type: "timer",
    propSchema: {
      duration: { default: 300 },
      isConfigured: { default: false } // Custom state to show config UI
    },
    content: "none",
  },
  {
    render: (props) => {
      // If not configured, show input UI to set duration
      if (!props.block.props.isConfigured) {
        return <TimerConfigUI editor={props.editor} block={props.block} />;
      }
      // If configured, show the actual timer
      return <TimerRenderer duration={props.block.props.duration} />;
    },
  }
);
```
- Recreate our existing elements (`CustomElementRenderer`, `RSSRenderer`, `WeatherRenderer`, `ClockRenderer`, `TimerRenderer`) using this pattern. They are currently located in `src/renderer/features/elements/renderers/index.tsx`.

### 5. Slash Menu Integration
- In BlockNote, you extend the default slash menu items using `getDefaultReactSlashMenuItems(editor)`.
- Create a custom menu item for `/insert` (opens the Element Gallery modal).
- Create a custom menu item for `/generate` (opens the inline generation prompt).
- Create items for user-defined commands (fetched from the database).

### 6. AI Iteration UI (Context Menu)
- BlockNote has a native "drag handle menu" that opens on the left of a block.
- Add an "Edit with AI" button to this native block menu.
- Clicking it should open a chat UI next to the block, allowing the user to prompt the LLM to update the block's `props.code` or configuration.

## Current State & Issues to Fix
- The current `/insert` command breaks because focus is lost between TipTap and the React modal. BlockNote's command system handles focus better.
- Elements currently insert but have no way to be configured inline. The `isConfigured` prop pattern shown above solves this.
- Do not lose the `VersionTimeline` feature (auto-saving every 30s). Ensure it works with BlockNote's JSON output.

## Reference Links
- BlockNote Custom Blocks: https://www.blocknotejs.org/docs/custom-schemas/custom-blocks
- BlockNote Slash Menu: https://www.blocknotejs.org/docs/react/components/suggestion-menus
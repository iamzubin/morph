# Morph Agent Workflow Guide

This document describes how agents should work on Morph tasks using git worktrees for parallel development.

## Overview

Morph is implemented across **87 atomic tasks** defined in `TASKS.md`. Each task should be completed in its own git worktree to enable parallel development and clean separation of concerns.

## Workflow

### 1. Task Assignment

When you're assigned a task:
1. Read the task number in `TASKS.md`
2. Note its dependencies (must be completed first)
3. Check if any dependent tasks are in progress

### 2. Worktree Creation

Each task gets its own worktree:

```bash
# From the main repository root
cd /path/to/morph

# Create a worktree for your task
git worktree add -b task-<number>-<short-name> ../morph-task-<number>

# Example for Task 1:
git worktree add -b task-1-folder-structure ../morph-task-1

# Navigate to the worktree
cd ../morph-task-1

# Install dependencies
npm install
```

### 3. Implementation

Work on your task in isolation:

```bash
# Your worktree is a full copy of the repo
# Make your changes according to TASKS.md
# Test thoroughly
```

**Rules:**
- Only modify files relevant to your task
- Follow the acceptance criteria in TASKS.md
- Don't worry about merge conflicts yet
- Write tests if the task requires them

### 4. Commit Your Work

When ready:

```bash
# Stage your changes
git add -A

# Commit with descriptive message
git commit -m "Task <number>: <description>

- Implemented X
- Added Y
- Fixed Z

Acceptance criteria:
- [x] Criterion 1
- [x] Criterion 2"
```

### 5. Merge Strategy

After committing, merge back to main:

```bash
# Go back to main repository
cd /path/to/morph

# Fetch your branch
git fetch . task-<number>-<short-name>:task-<number>-<short-name>

# Checkout main
git checkout main

# Merge your task branch
git merge task-<number>-<short-name>

# If conflicts, resolve them
# Conflicts are expected in:
# - package.json (dependencies)
# - src/main/index.ts (IPC handler registration)
# - src/renderer/App.tsx (component imports)

# After resolving
git add -A
git commit -m "Merge task-<number>: <description>"

# Push to remote
git push origin main
```

### 6. Cleanup

After successful merge:

```bash
# Remove the worktree
git worktree remove ../morph-task-<number>

# Delete the branch
git branch -d task-<number>-<short-name>
```

## Conflict Resolution Guide

Common conflicts and how to resolve them:

### package.json

**Conflict:** Both tasks added dependencies.

**Resolution:**
```bash
# Keep both sets of dependencies
# Manually merge the dependencies and devDependencies sections
# Ensure no duplicate entries
# Run npm install to update package-lock.json
```

### src/main/index.ts

**Conflict:** Both tasks registered IPC handlers.

**Resolution:**
```typescript
// Keep all handler imports
import { registerDocumentHandlers } from './ipc/documents';
import { registerBlockHandlers } from './ipc/blocks';
import { registerCommandHandlers } from './ipc/commands';

// In app.whenReady()
registerDocumentHandlers();
registerBlockHandlers();
registerCommandHandlers();
```

### src/renderer/App.tsx

**Conflict:** Both tasks added components.

**Resolution:**
```tsx
// Keep all imports
import { Sidebar } from './components/layout/Sidebar';
import { Editor } from './features/editor/Editor';
import { SearchBar } from './features/search/SearchBar';

// Combine in JSX
function App() {
  return (
    <div className="h-screen flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <SearchBar />
        <Editor />
      </div>
    </div>
  );
}
```

### src/shared/types.ts

**Conflict:** Both tasks added types.

**Resolution:**
```typescript
// Keep all type definitions
// Ensure no duplicate exports
// Group related types together
```

## Testing Your Changes

Always test before committing:

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Unit tests
npm test

# Run the app
npm run dev
```

## Communication Between Agents

When tasks have dependencies:

1. **Check dependencies first:** Look at TASKS.md to see what your task depends on
2. **Wait for completion:** Don't start until dependencies are merged to main
3. **Update your worktree:** Before starting, pull latest main into your worktree:
   ```bash
   git checkout main
   git pull origin main
   git checkout task-<number>-<short-name>
   git rebase main
   ```

## Parallel Development Tips

### Tasks That Can Run in Parallel

- Tasks in different phases with no shared dependencies
- UI tasks (Phase 6+) can often run parallel once stores are done
- Distribution tasks (85-87) can run in parallel after Task 84

### Tasks That Must Be Sequential

- All Phase 1 tasks (1-6) - foundation
- Database migrations (8-10) - order matters
- IPC handlers (15-28) - may share files
- TipTap extensions (41-56) - build on each other

## Common Patterns

### Adding an IPC Handler

```typescript
// 1. Create handler in src/main/ipc/<feature>.ts
ipcMain.handle('channel-name', async (event, ...args) => {
  // Implementation
});

// 2. Export registration function
export function registerFeatureHandlers() {
  // Handlers auto-register on import
}

// 3. Add to src/main/index.ts
import { registerFeatureHandlers } from './ipc/<feature>';
app.whenReady().then(() => {
  registerFeatureHandlers();
});

// 4. Add to preload
contextBridge.exposeInMainWorld('api', {
  featureMethod: (args) => ipcRenderer.invoke('channel-name', args),
});

// 5. Update window.d.ts
declare global {
  interface Window {
    api: {
      featureMethod: (args) => Promise<Result>;
    };
  }
}
```

### Adding a Zustand Store

```typescript
// src/renderer/stores/<name>Store.ts
import { create } from 'zustand';

interface <Name>State {
  // State
}

interface <Name>Actions {
  // Actions
}

export const use<Name>Store = create<<Name>State & <Name>Actions>((set, get) => ({
  // Initial state
  // Actions implementation
}));
```

### Adding a TipTap Extension

```typescript
// src/renderer/features/editor/extensions/<Name>.ts
import { Extension } from '@tiptap/core';

export const <Name>Extension = Extension.create({
  name: '<name>',
  
  addOptions() {
    return {
      // Default options
    };
  },
  
  addCommands() {
    return {
      // Commands
    };
  },
  
  addKeyboardShortcuts() {
    return {
      // Shortcuts
    };
  },
});
```

## Troubleshooting

### Worktree Issues

**Problem:** Worktree won't create - branch already exists

**Solution:**
```bash
# Delete existing branch
git branch -D task-<number>-<short-name>

# Or use force
git worktree add -f -b task-<number>-<short-name> ../morph-task-<number>
```

**Problem:** Worktree has uncommitted changes from another task

**Solution:**
```bash
# Clean the worktree
cd ../morph-task-<number>
git status
# If files are present but shouldn't be:
git clean -fd
git checkout -- .
```

### Merge Issues

**Problem:** Merge conflict in generated files (dist/, build/)

**Solution:**
```bash
# Remove generated files from tracking
git rm -r --cached dist/
git rm -r --cached build/

# Add to .gitignore if not already
echo "dist/" >> .gitignore
echo "build/" >> .gitignore

# Commit
git add .gitignore
git commit -m "Ignore build directories"
```

**Problem:** npm install fails in worktree

**Solution:**
```bash
# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Best Practices

1. **Keep commits atomic** - One logical change per commit
2. **Write clear commit messages** - Reference task number
3. **Test before merging** - Run all checks
4. **Resolve conflicts carefully** - Don't lose others' work
5. **Clean up worktrees** - Remove after merging
6. **Communicate blockers** - If stuck on a dependency

## Quick Reference

```bash
# Create worktree
git worktree add -b task-<n>-<name> ../morph-task-<n>

# Navigate
cd ../morph-task-<n>

# Install deps
npm install

# Work, test, commit
git add -A
git commit -m "Task <n>: description"

# Merge back
cd /path/to/morph
git checkout main
git merge task-<n>-<name>

# Cleanup
git worktree remove ../morph-task-<n>
git branch -d task-<n>-<name>
```

## Questions?

If you're unsure about:
- **Task scope:** Read TASKS.md carefully
- **Dependencies:** Check the dependency graph in TASKS.md
- **Merge conflicts:** Ask for help, don't guess
- **Testing:** Run all test commands before committing

Remember: It's better to ask than to break the build!

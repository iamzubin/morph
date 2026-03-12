# Grid Editor Pivot: Freeform Spatial Canvas

## TL;DR

> **Quick Summary**: Transform the linear document editor into a freeform spatial canvas. Users can click anywhere to start typing or place widgets. Everything aligns to a global AxB grid system.
> 
> **Deliverables**:
> - Unified Spatial Data Model (Blocks with x, y, w, h).
> - `SpatialCanvas`: High-performance React grid container.
> - `GridBlockWrapper`: Interaction layer for dragging and resizing.
> - Click-to-instantiate text behavior.
> 
> **Technical Approach**:
> - Move from "Document as a List" to "Document as a Set of Placed Objects".
> - Snap-to-grid movement (20px increments).
> - Auto-expanding vertical height for text blocks; fixed AxB for widgets.

---

## Context

### Research Findings
- The current `blocks` table is linear. `saveBlocks` uses a "delete-all-then-re-insert" pattern which is incompatible with stable spatial placement.
- `custom_elements` is currently separate from `blocks`. We will unify them for a consistent spatial experience.
- BlockNote is too heavy for 50+ individual text snippets. We will use **lightweight TipTap instances** for spatial text blocks.

### Design Decisions
- **Grid Unit**: 20px.
- **Background**: #171717 with subtle #262626 grid lines.
- **Max Width**: Text blocks capped at 1200px (approx. 240 chars).
- **Auto-Save**: Preserve coordinates on every move/resize.

---

## Work Objectives

### Core Objective
Enable users to map their thoughts spatially across an infinite-feeling (but bounded) grid.

### Definition of Done
- [ ] Document loads as a canvas of elements at correct x,y positions.
- [ ] Clicking any empty space creates a new text block.
- [ ] Blocks can be dragged to move and resized to AxB dimensions.
- [ ] RSS, Timer, and AI components occupy discrete grid cells.
- [ ] Text wraps correctly at the defined max-width.

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation):
├── Task 1: Spatial DB Migration (Add x,y,w,h to blocks)
├── Task 2: Type Unification (Merge Element/Block logic)
└── Task 3: Store Refactor (Switch to individual block updates)

Wave 2 (Canvas Layer):
├── Task 4: SpatialCanvas Component (Absolute container + Grid BG)
├── Task 5: Click-to-Create Logic (Coordinate calculation + Focus)
└── Task 6: Lightweight Text Element (Optimized TipTap for cells)

Wave 3 (Interaction):
├── Task 7: GridBlockWrapper (Draggable + Resizable UI)
├── Task 8: Movement & Resizing Math (Snapping + Bounds)
└── Task 9: Multi-Monitor Sizing (1200px max-width constraint)

Wave 4 (Integration):
├── Task 10: Component Migration (RSS, Timer, AI in Grid)
└── Task 11: UI Polish (Animations, Hover states, Clean transitions)
```

---

## TODOs

- [ ] 1. Spatial DB Migration
  - Migration 012: `ALTER TABLE blocks ADD COLUMN x INTEGER DEFAULT 0;` etc.
  - Add `x, y, w, h` to `blocks` table.
  - QA: Verify schema via sqlite3.

- [ ] 2. Type Unification & Store Refactor
  - Update `src/shared/types.ts` to include spatial fields in `Block`.
  - Update `src/renderer/stores/documentStore.ts` to support `updateBlockPosition(id, x, y)` and `updateBlockSize(id, w, h)`.
  - Refactor `saveBlocks` in main process to use `INSERT OR REPLACE` (Upsert) to maintain stable IDs.

- [ ] 3. SpatialCanvas Implementation
  - Create `src/renderer/features/editor/SpatialCanvas.tsx`.
  - Implement `#171717` background with CSS grid pattern.
  - Render list of blocks using absolute positioning: `top: y * GRID_SIZE, left: x * GRID_SIZE`.

- [ ] 4. Click-to-Create Behavior
  - Add `onClick` to canvas background.
  - Calculate `x, y` based on mouse coordinates / `GRID_SIZE`.
  - Dispatch `createBlock` with type `paragraph`.

- [ ] 5. GridBlockWrapper (Drag & Resize)
  - Create draggable handle (header or whole block).
  - Implement resizing handle (bottom-right).
  - Sync state to `documentStore` on `onDragStop` and `onResizeStop`.

- [ ] 6. Lightweight Text Block
  - Create a stripped-down TipTap renderer for the grid.
  - No slash menu by default (or only on focus).
  - Ensure `height: auto` so it grows with content.

- [ ] 7. Widget Migration
  - Adapt RSS, Weather, and Timer blocks to work inside the `GridBlockWrapper`.
  - Remove full-width assumptions from renderers.

---

## Final Verification Wave

- [ ] F1. **Spatial Layout Audit**
  - Verify blocks persist position after app restart.
  - Verify text wrapping at 1200px.

- [ ] F2. **Performance Stress Test**
  - Verify smooth dragging with 20+ widgets on screen.
  - Verify zero console errors during rapid interaction.

---

## Commit Strategy
- `feat(db): spatial coordinate columns and upsert logic`
- `feat(ui): spatial grid canvas and click-to-type`
- `feat(ui): draggable and resizable grid blocks`
- `refactor: unified grid-based element rendering`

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
Wave 1 (Foundation): [x]
├── Task 1: Spatial DB Migration (Add x,y,w,h to blocks) [x]
├── Task 2: Type Unification (Merge Element/Block logic) [x]
└── Task 3: Store Refactor (Switch to individual block updates) [x]

Wave 2 (Canvas Layer): [x]
├── Task 4: SpatialCanvas Component (Absolute container + Grid BG) [x]
├── Task 5: Click-to-Create Logic (Coordinate calculation + Focus) [x]
└── Task 6: Lightweight Text Element (Optimized TipTap for cells) [x]

Wave 3 (Interaction): [x]
├── Task 7: GridBlockWrapper (Draggable + Resizable UI) [x]
├── Task 8: Movement & Resizing Math (Snapping + Bounds) [x]
└── Task 9: Multi-Monitor Sizing (1200px max-width constraint) [x]

Wave 4 (Integration): [x]
├── Task 10: Component Migration (RSS, Timer, AI in Grid) [x]
└── Task 11: UI Polish (Animations, Hover states, Clean transitions) [x]
```

---

## TODOs

- [x] 1. Spatial DB Migration
- [x] 2. Type Unification & Store Refactor
- [x] 3. SpatialCanvas Implementation
- [x] 4. Click-to-Create Behavior
- [x] 5. GridBlockWrapper (Drag & Resize)
- [x] 6. Lightweight Text Block
- [x] 7. Widget Migration
- [x] 8. UI Polish & Final Verification

---

## Final Verification Wave

- [x] F1. **Spatial Layout Audit**
- [x] F2. **Performance Stress Test**

---

## Commit Strategy
- `feat(db): spatial coordinate columns and upsert logic`
- `feat(ui): spatial grid canvas and click-to-type`
- `feat(ui): draggable and resizable grid blocks`
- `refactor: unified grid-based element rendering`

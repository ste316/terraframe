# TerraFrame

## Current State
- OverlaysPanel shows categories, clicking a category opens a flyout sub-panel to the right using `position: absolute; left: calc(100% + 8px)`. This flyout gets clipped off-screen on iPad Pro, requiring horizontal scrolling.
- Globe supports only a single active layer (`activeLayer: LayerId`).
- GlobeScene accepts one `activeLayer` and applies a single texture to the globe mesh.

## Requested Changes (Diff)

### Add
- Multi-select overlay support: up to 3 overlays active simultaneously
- Per-layer opacity slider (0–100%) for each active overlay
- "Active Layers" section at the top of the overlay panel showing currently selected layers with opacity sliders
- Globe renders stacked semi-transparent texture meshes — one per active layer — blended additively

### Modify
- Fix flyout panel positioning: use fixed/portal positioning so it always appears fully within the viewport, never clipped
- OverlaysPanel: switch from single-select (radio) to multi-select (checkbox), capped at 3 layers
- Selecting "None" clears all active layers
- App.tsx state: replace `activeLayer: LayerId` with `activeLayers: Array<{id: LayerId, opacity: number}>`
- GlobeScene props: replace `activeLayer: LayerId` with `activeLayers: Array<{id: LayerId, opacity: number}>`
- ColorLegend: update to show legend for first active layer (or nothing if blank)

### Remove
- Single-layer restriction (radio button behavior)

## Implementation Plan
1. Update types: add `ActiveLayer` type `{id: LayerId, opacity: number}` to `types/globe.ts`
2. Update App.tsx: replace `activeLayer` state with `activeLayers` array state; update all handlers
3. Update OverlaysPanel: multi-select checkboxes, opacity sliders, "Active Layers" section, fixed flyout positioning
4. Update GlobeScene: accept `activeLayers` array, render one transparent overlay mesh per active layer blended on globe
5. Update ColorLegend: use first active layer for legend display

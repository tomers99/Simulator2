# Heat Diffusion Simulator — Project Plan

_Last updated: 2026-03-13_

---

## Overview

A browser-based interactive heat diffusion simulator running on a finite 2D lattice (Z² graph). Users can paint "heat" (warm/cold brushes) onto the grid and watch it diffuse in real time.

---

## Architecture

```
Simulator2/
├── index.html        # Layout, CSS, loads scripts
├── js/
│   ├── simulator.js  # Grid state + tick logic
│   ├── renderer.js   # Canvas rendering (ImageData)
│   └── app.js        # Event handlers, game loop, UI wiring
├── project_plan.md   # This file
└── Tomer's_instructions.md
```

---

## Simulation Model

- **Grid**: k×k array of non-negative real numbers called *clors*
- **Topology**: Standard Z² lattice with boundary (no wraparound). Corner cells have 2 neighbors, edge cells have 3, interior cells have 4.
- **Tick rule**: `new_clor(x) = mean of neighbors' clors at previous tick` (simple discrete Laplacian diffusion / averaging)
- **Data structure**: Two `Float64Array`s of size k² (double-buffer approach — ping-pong between them each tick)
- **Time**: Accumulator-based scheduling — accumulate real elapsed time, fire ticks when enough time has passed to match the desired q ticks/sec

### Key properties
- Clor values are bounded by `[0, initial_max]` (averaging never exceeds max or goes below min)
- Values converge to a uniform distribution (total energy is NOT conserved — it dissipates toward the mean)
- Wait: actually averaging dissipates energy toward the mean. The mean itself is preserved (it's a doubly stochastic matrix). So total sum is NOT conserved but mean is. Actually no: let me reconsider. avg of neighbors ≠ avg of all. The mean over all cells changes. Anyway, empirically the values will spread and equalize.

---

## Color Scale

Mapping `t ∈ [0,1]` (normalized clor) to RGB via linear interpolation between stops:

| t    | Color      | RGB           |
|------|------------|---------------|
| 0.00 | Dark blue  | (10, 10, 150) |
| 0.25 | Cyan-blue  | (20, 140, 220)|
| 0.50 | Cyan-green | (0, 220, 180) |
| 0.75 | Yellow     | (240, 220, 0) |
| 1.00 | Red        | (220, 30, 0)  |

Normalization: auto-scale by current grid max (so colors always use full range), or user-set fixed reference.

---

## UI Layout

```
+-----------------------------------+----------+
|                                   |          |
|         Canvas (lattice)          |  Control |
|         scrollable if large       |  Panel   |
|                                   | (280px)  |
+-----------------------------------+----------+
```

### Control Panel sections
1. **Grid** — k (grid size slider + input), m (pixel size slider + input)
2. **Simulation** — q (ticks/sec), Pause/Resume, Reset
3. **Brush** — Warm/Cold toggle, Energy (clor/sec/cell), Radius (grid cells)
4. **Color Scale** — Auto-scale toggle, Max clor reference
5. **Stats** — live max clor, avg clor, FPS

---

## Brush Mechanics

- Mouse-down + drag on canvas applies the selected brush
- Each animation frame: `delta = energy * dt` is added/subtracted from each cell within the circular brush area
- Circle test: `(i - cy)² + (j - cx)² ≤ radius²` where cx,cy are fractional grid coords
- Warm brush: adds delta (clamped to 0 at minimum)
- Cold brush: subtracts delta (clamped to 0)
- Brush preview circle always shown when mouse is over canvas (dashed colored ring)
- Brush works even when simulation is paused

---

## Grid Resize (k changes)

- A new k×k Float64Array is allocated
- The top-left `min(old_k, new_k)² ` subgrid is copied over
- New cells (when k increases) are initialized to 0 (cold)
- Old outer ring cells (when k decreases) are discarded
- Buffer is reallocated

---

## Pixel Size Change (m changes)

- Pure visual change — no state modification
- Canvas dimensions update to k*m × k*m on next render call

---

## Rendering

- Pre-allocated `ImageData` (reused each frame, resized only when canvas dims change)
- Inner loop: for each cell (i,j), compute `t = clor / maxRef`, look up color, write m×m pixel block to ImageData
- Grid lines: when m ≥ 3, leave 1px dark gap between cells (fill only (m-1)×(m-1) interior pixels; background is dark)
- After `putImageData`, draw brush circle overlay with canvas arc API

---

## Performance Targets

- k=100, m=8 → 800×800 canvas, 10k cells → should run at 60fps easily
- k=150, m=6 → 900×900 canvas, 22.5k cells → should be fine
- k=200, m=4 → 800×800 canvas, 40k cells → may be slower, warn user

---

## Blocks (Lava / Iceberg)

Persistent circular sources/sinks stored in `simulator.blocks[]`:
- `{ id, type:'lava'|'iceberg', cx, cy, radius, rate }`
- Applied each tick **after** the averaging step
- Lava: `grid[cell] += rate` each tick
- Iceberg: `grid[cell] = max(0, grid[cell] - rate)` each tick
- Placement: click in Lava/Iceberg mode (one block per mousedown); right-click to remove
- Blocks survive Reset (only clor values are cleared)

## Keyboard System

Key → control mapping (see `KEY_CTRL` in app.js):
- G=k, P=m, T=q, E=energy, S=radius, B=brate
- First press focuses control (highlights it); second press within 400ms resets to default
- Arrow keys: if control focused → adjust by step × multiplier; else move brush
- Shift ×5, Ctrl ×20 step multipliers
- W/C/L/I = mode; Space = pause; Del = reset; Esc = unfocus

## On Avg-Clor Drift (mathematically expected, not a bug)

The averaging rule `new(x) = mean(neighbors of x)` does NOT conserve the total sum for a grid with absorbing boundaries. Reason: the transition matrix P where `P[x,y] = 1/degree(x)` is row-stochastic but NOT doubly-stochastic. For it to conserve the sum we'd need `Σ_{x ∈ N(y)} 1/degree(x) = 1` for every cell y — this holds for interior cells (all neighbors have degree 4: 4 × ¼ = 1) but fails near boundaries where neighbors have degree 2 or 3. This is a genuine mathematical property of the system, not floating-point error.

## Open Questions / Future Work

- Grid line toggle checkbox
- "Add noise" button
- Preset patterns (Gaussian blob, etc.)
- Export PNG snapshot
- Energy conservation display
- Colormap selector

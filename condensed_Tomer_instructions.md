# Condensed Tomer Instructions

_My (Claude's) condensed summaries of Tomer's raw instructions. See "Tomer's_instructions.md" for the original raw text._

---

## Instruction #1 — Initial Project Specification

**Date:** 2026-03-13
**Project state:** New project, nothing built yet.

**Summary:**
Build a browser-based interactive heat diffusion simulator with the following specification:

**Grid / World**
- Finite square lattice of size k×k (isomorphic to a finite portion of Z²)
- Displayed on the left side of the screen as small squares of m×m pixels each

**UI Layout**
- Left: graphical lattice display
- Right: menu bar with controls (sliders, buttons, options)

**Simulation Dynamics**
- Runs at q ticks per second
- Each lattice node x has a non-negative real value called its *clor*, denoted `clor(x)`
- Tick rule: `clor(x)` at tick n+1 = average of `clor` of neighbors at tick n

**Color Mapping**
- Low clor → "cold" colors (blue, green)
- High clor → "warm" colors (yellow, orange, red)

**Brush Tools**
- Warm brush: increases clor in a circular area at a continuous rate (clor/sec)
- Cold brush: decreases clor toward 0 at a continuous rate
- Brush energy and size are continuous positive reals; click-and-hold is continuous

**Controls Required**
- Brush energy slider, brush size slider, Reset button, Pause/Resume button

**Live Parameter Changes**
- Changing m or k mid-simulation takes effect immediately and preserves continuity
- k change: add/remove boundary ring of cells (new cells = 0)

**Documentation Files**
- `project_plan.md`: Claude's architecture doc, read at start of each session
- `Tomer's_instructions.md`: raw text of Tomer's messages
- `condensed_Tomer_instructions.md` (this file): Claude's condensed summaries

---

## Instruction #2 — Post-first-build Feedback

**Date:** 2026-03-13
**Project state:** Initial implementation complete (index.html + js/simulator.js + js/renderer.js + js/app.js).

**Summary:**
- Confirm simulation math is purely the averaging rule Tomer specified, not any other heat-equation math
- Restructure documentation: split "Tomer's instructions" into raw (Tomer's_instructions.md) and condensed (this file)
- Questions asked: (a) why does the grid appear rectangular? (b) what does "pixels" mean when browser zoom changes the display size?

---

## Instruction #3 — Keyboard, tick counter, avg-drift question, blocks

**Date:** 2026-03-13
**Project state:** Working simulator with grid, brushes, stats.

**Changes requested:**
- Keyboard shortcuts for every slider/button (key focuses it; double-press resets to default)
- Arrow key control: adjusts focused slider, or moves brush when nothing focused
- Shift×5, Ctrl×20 step multipliers for arrow keys
- Simulation tick counter (resets on Reset) displayed in stats
- Explanation of avg-clor drift (is it a bug or math?)
- New "Lava" and "Iceberg" blocks: persistent circular sources/sinks placed by clicking in lava/iceberg mode; right-click to remove; each produces constant clor/tick

**Key assignments:** G=grid, P=pixels, T=speed, E=energy, S=radius, B=block-rate, W=warm, C=cold, L=lava, I=iceberg, Space=pause, Del=reset, Esc=unfocus

---

## Instruction #4 — Block circle toggle, delete brush, arrow speed, nav, auto-scale default

**Date:** 2026-03-13
**Project state:** v2 with keyboard controls, blocks, tick counter.

- Block circles (lava/iceberg overlays) hidden by default; toggled with "Show lava/iceberg circles" checkbox
- New "Delete" brush mode (key `D`): instantly zeros clor in brush radius each frame while held
- Arrow key step speed for sliders ×2.5 (on top of existing Shift/Ctrl multipliers)
- ↑↓ always navigate menu bar (focus next/prev control); ←→ adjust focused value or move brush horizontally
- Auto-scale default changed to OFF; max-clor-ref slider starts enabled at 100

---

## Instruction #5 — Corrections to v3

**Date:** 2026-03-13
**Project state:** v3 with blocks, keyboard nav.

Corrections:
- ♨/❄ symbols always visible; only the circle border/fill is toggled by "Show block circles"
- Delete brush removes lava/iceberg blocks (calls `removeBlocksInRadius`), does NOT erase clor values
- ↑↓ navigates ALL sidebar items one-by-one (sliders AND buttons/checkboxes), with auto-scroll; no skipping
- Arrow base speed reverted to ×1 (Shift ×5, Ctrl ×20 multipliers still work when they work)
- Fixed `Del` key (now always resets regardless of focusedCtrl)
- Fixed `V` key (was missing from KEY_CTRL map, now maps to 'maxclor')

---

_[Further condensed instructions will be appended here as the project evolves.]_

/**
 * Simulator — manages the k×k grid of clor values and advances the simulation.
 */
class Simulator {
  constructor(k) {
    this.k         = k;
    this.grid      = new Float64Array(k * k);
    this.buffer    = new Float64Array(k * k);
    this.tickCount = 0;
    this.blocks    = [];   // Array of { id, type, cx, cy, radius, rate }
    this._nextId   = 1;
  }

  // ── Core tick ──────────────────────────────────────────────────────────────

  /** Advance one tick: new_clor(x) = mean of neighbors, then apply blocks. */
  tick() {
    const k    = this.k;
    const grid = this.grid;
    const buf  = this.buffer;

    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        let sum = 0, count = 0;
        if (i > 0)   { sum += grid[(i - 1) * k + j]; count++; }
        if (i < k-1) { sum += grid[(i + 1) * k + j]; count++; }
        if (j > 0)   { sum += grid[i * k + (j - 1)]; count++; }
        if (j < k-1) { sum += grid[i * k + (j + 1)]; count++; }
        buf[i * k + j] = count > 0 ? sum / count : 0;
      }
    }

    // Swap buffers (ping-pong)
    const tmp   = this.grid;
    this.grid   = this.buffer;
    this.buffer = tmp;

    // Apply block effects (after averaging so blocks act as steady sources/sinks)
    for (const block of this.blocks) {
      const r2   = block.radius * block.radius;
      const iMin = Math.max(0,   Math.floor(block.cy - block.radius));
      const iMax = Math.min(k-1, Math.ceil (block.cy + block.radius));
      const jMin = Math.max(0,   Math.floor(block.cx - block.radius));
      const jMax = Math.min(k-1, Math.ceil (block.cx + block.radius));
      for (let i = iMin; i <= iMax; i++) {
        for (let j = jMin; j <= jMax; j++) {
          const dx = j - block.cx, dy = i - block.cy;
          if (dx * dx + dy * dy <= r2) {
            const idx = i * k + j;
            if (block.type === 'lava') {
              this.grid[idx] += block.rate;
            } else {
              this.grid[idx] = Math.max(0, this.grid[idx] - block.rate);
            }
          }
        }
      }
    }

    this.tickCount++;
  }

  // ── Brush ──────────────────────────────────────────────────────────────────

  /**
   * Apply a brush at grid position (cx, cy) with given radius (in grid cells).
   * energy > 0 → warm (add), energy < 0 → cold (subtract, clamped at 0).
   * dt is the elapsed time in seconds this frame.
   */
  applyBrush(cx, cy, radius, energy, dt) {
    const k     = this.k;
    const delta = energy * dt;
    const r2    = radius * radius;
    const iMin  = Math.max(0,   Math.floor(cy - radius));
    const iMax  = Math.min(k-1, Math.ceil (cy + radius));
    const jMin  = Math.max(0,   Math.floor(cx - radius));
    const jMax  = Math.min(k-1, Math.ceil (cx + radius));

    for (let i = iMin; i <= iMax; i++) {
      for (let j = jMin; j <= jMax; j++) {
        const dx = j - cx, dy = i - cy;
        if (dx * dx + dy * dy <= r2) {
          this.grid[i * k + j] = Math.max(0, this.grid[i * k + j] + delta);
        }
      }
    }
  }

  // ── Blocks ─────────────────────────────────────────────────────────────────

  /** Place a new lava or iceberg block. Returns the new block object. */
  addBlock(type, cx, cy, radius, rate) {
    const block = { id: this._nextId++, type, cx, cy, radius, rate };
    this.blocks.push(block);
    return block;
  }

  /**
   * Remove the topmost block whose circle contains grid point (cx, cy).
   * Used by right-click.
   */
  removeBlockAt(cx, cy) {
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const b  = this.blocks[i];
      const dx = cx - b.cx, dy = cy - b.cy;
      if (dx * dx + dy * dy <= b.radius * b.radius) {
        this.blocks.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  /**
   * Remove all blocks whose circles overlap the brush circle at (cx, cy, radius).
   * Used by the delete brush.
   */
  removeBlocksInRadius(cx, cy, radius) {
    this.blocks = this.blocks.filter(b => {
      const dx = cx - b.cx, dy = cy - b.cy;
      const threshold = radius + b.radius;
      return (dx * dx + dy * dy) > threshold * threshold;
    });
  }

  /** Instantly set all cells within a circle to 0 (delete brush). */
  clearBrush(cx, cy, radius) {
    const k  = this.k;
    const r2 = radius * radius;
    const iMin = Math.max(0,   Math.floor(cy - radius));
    const iMax = Math.min(k-1, Math.ceil (cy + radius));
    const jMin = Math.max(0,   Math.floor(cx - radius));
    const jMax = Math.min(k-1, Math.ceil (cx + radius));
    for (let i = iMin; i <= iMax; i++) {
      for (let j = jMin; j <= jMax; j++) {
        const dx = j - cx, dy = i - cy;
        if (dx * dx + dy * dy <= r2) this.grid[i * k + j] = 0;
      }
    }
  }

  // ── Resize ─────────────────────────────────────────────────────────────────

  /**
   * Resize the grid to newK×newK.
   * The top-left min(k, newK)² region is preserved; new cells start at 0.
   */
  resize(newK) {
    const newGrid = new Float64Array(newK * newK);
    const minK    = Math.min(this.k, newK);
    for (let i = 0; i < minK; i++) {
      for (let j = 0; j < minK; j++) {
        newGrid[i * newK + j] = this.grid[i * this.k + j];
      }
    }
    this.k      = newK;
    this.grid   = newGrid;
    this.buffer = new Float64Array(newK * newK);
  }

  // ── Stats ──────────────────────────────────────────────────────────────────

  getMax() {
    let max = 0;
    for (const v of this.grid) if (v > max) max = v;
    return max;
  }

  getAvg() {
    let sum = 0;
    for (const v of this.grid) sum += v;
    return sum / this.grid.length;
  }

  // ── Reset ──────────────────────────────────────────────────────────────────

  /** Reset all clors to zero and the tick counter. Blocks are preserved. */
  reset() {
    this.grid.fill(0);
    this.buffer.fill(0);
    this.tickCount = 0;
  }
}

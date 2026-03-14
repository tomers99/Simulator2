/**
 * Renderer — draws the simulator state onto an HTML5 Canvas using ImageData.
 */
class Renderer {
  constructor(canvas) {
    this.canvas    = canvas;
    this.ctx       = canvas.getContext('2d');
    this.m         = 8;      // pixels per grid cell
    this.gridLines = true;   // leave 1px dark gap between cells when m >= 3
    this._imgData  = null;   // cached ImageData, reallocated on size change
  }

  // ── Color scale ────────────────────────────────────────────────────────────

  /**
   * Map t ∈ [0,1] to an RGB triple via a 5-stop cold→warm colormap.
   * Stops: dark-blue → cyan-blue → cyan-green → yellow → red
   */
  static colorFromT(t) {
    const STOPS = [
      [0.00, [10,  10,  150]],
      [0.25, [20,  140, 220]],
      [0.50, [0,   220, 180]],
      [0.75, [240, 220, 0  ]],
      [1.00, [220, 30,  0  ]],
    ];

    if (t <= 0) return STOPS[0][1];
    if (t >= 1) return STOPS[STOPS.length - 1][1];

    for (let i = 0; i < STOPS.length - 1; i++) {
      const [t0, c0] = STOPS[i];
      const [t1, c1] = STOPS[i + 1];
      if (t <= t1) {
        const s = (t - t0) / (t1 - t0);
        return [
          Math.round(c0[0] + s * (c1[0] - c0[0])),
          Math.round(c0[1] + s * (c1[1] - c0[1])),
          Math.round(c0[2] + s * (c1[2] - c0[2])),
        ];
      }
    }
    return STOPS[STOPS.length - 1][1];
  }

  // ── Main render ────────────────────────────────────────────────────────────

  /**
   * Render the full grid.
   * @param {Simulator} sim
   * @param {number} maxClorRef  — reference value mapping to t=1
   */
  render(sim, maxClorRef) {
    const k  = sim.k;
    const m  = this.m;
    const cW = k * m;
    const cH = k * m;

    if (this.canvas.width !== cW || this.canvas.height !== cH) {
      this.canvas.width  = cW;
      this.canvas.height = cH;
      this._imgData      = null;
    }

    if (!this._imgData || this._imgData.width !== cW || this._imgData.height !== cH) {
      this._imgData = this.ctx.createImageData(cW, cH);
      const d = this._imgData.data;
      for (let p = 0; p < d.length; p += 4) {
        d[p] = 15; d[p+1] = 15; d[p+2] = 15; d[p+3] = 255;
      }
    }

    const data = this._imgData.data;
    const grid = sim.grid;
    const ref  = maxClorRef > 0 ? maxClorRef : 1;
    const fill = (this.gridLines && m >= 3) ? m - 1 : m;

    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        const clor = grid[i * k + j];
        const t    = Math.min(1, Math.max(0, clor / ref));
        const [r, g, b] = Renderer.colorFromT(t);

        for (let pi = 0; pi < fill; pi++) {
          const rowBase = ((i * m + pi) * cW + j * m) * 4;
          for (let pj = 0; pj < fill; pj++) {
            const idx     = rowBase + pj * 4;
            data[idx]     = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
          }
        }
      }
    }

    this.ctx.putImageData(this._imgData, 0, 0);
  }

  // ── Block overlay ──────────────────────────────────────────────────────────

  /**
   * Draw lava / iceberg blocks as semi-transparent filled circles with borders.
   * Called after putImageData so it composites on top.
   */
  drawBlocks(sim, showCircles) {
    if (sim.blocks.length === 0) return;
    const m   = this.m;
    const ctx = this.ctx;

    for (const block of sim.blocks) {
      const px = (block.cx + 0.5) * m;
      const py = (block.cy + 0.5) * m;
      const pr = Math.max(block.radius * m, 3);

      ctx.save();

      // Circle (optional — toggled by showCircles)
      if (showCircles) {
        if (block.type === 'lava') {
          ctx.fillStyle   = 'rgba(220, 60, 0, 0.22)';
          ctx.strokeStyle = 'rgba(255, 160, 40, 0.92)';
        } else {
          ctx.fillStyle   = 'rgba(100, 190, 255, 0.22)';
          ctx.strokeStyle = 'rgba(190, 235, 255, 0.92)';
        }
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Symbol always visible
      const fontSize = Math.max(9, Math.min(pr * 1.1, 26));
      ctx.font         = `bold ${fontSize}px sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle    = block.type === 'lava'
        ? 'rgba(255, 220, 100, 0.95)'
        : 'rgba(210, 245, 255, 0.95)';
      ctx.fillText(block.type === 'lava' ? '♨' : '❄', px, py);

      ctx.restore();
    }
  }

  // ── Brush / placement overlay ──────────────────────────────────────────────

  /**
   * Draw the brush preview circle.
   * brushType: 'warm' | 'cold' | 'lava' | 'iceberg'
   */
  drawBrushPreview(cx, cy, radius, brushType) {
    const m   = this.m;
    const ctx = this.ctx;
    const px  = (cx + 0.5) * m;
    const py  = (cy + 0.5) * m;
    const pr  = Math.max(radius * m, 2);

    ctx.save();

    if (brushType === 'lava') {
      // Solid-ish circle for placement preview
      ctx.fillStyle   = 'rgba(220, 60, 0, 0.15)';
      ctx.strokeStyle = 'rgba(255, 160, 40, 0.9)';
      ctx.lineWidth   = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (brushType === 'iceberg') {
      ctx.fillStyle   = 'rgba(100, 190, 255, 0.15)';
      ctx.strokeStyle = 'rgba(190, 235, 255, 0.9)';
      ctx.lineWidth   = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (brushType === 'delete') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth   = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
      // Cross in centre
      const cs = Math.min(pr * 0.5, 10);
      ctx.setLineDash([]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - cs, py - cs); ctx.lineTo(px + cs, py + cs);
      ctx.moveTo(px + cs, py - cs); ctx.lineTo(px - cs, py + cs);
      ctx.stroke();
    } else {
      // Warm / cold brush: dashed ring
      ctx.strokeStyle = brushType === 'warm'
        ? 'rgba(255, 120, 0, 0.85)'
        : 'rgba(60, 140, 255, 0.85)';
      ctx.lineWidth   = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

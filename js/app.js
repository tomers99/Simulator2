/**
 * app.js — wires together the Simulator and Renderer, handles UI and the game loop.
 */

// ── Core objects ─────────────────────────────────────────────────────────────
const canvas    = document.getElementById('sim-canvas');
const simulator = new Simulator(50);
const renderer  = new Renderer(canvas);

// ── App state ────────────────────────────────────────────────────────────────
let paused           = false;
// brushType: 'warm' | 'cold' | 'delete' | 'lava' | 'iceberg'
let brushType        = 'warm';
let brushEnergy      = 10;
let brushRadius      = 3;
let blockRate        = 1;
let q                = 30;
let autoScale        = false;
let maxClorRef       = 100;
let showBlockCircles = false;

// ── Mouse state ──────────────────────────────────────────────────────────────
let mouseDown            = false;
let mouseOver            = false;
let mouseGridX           = 25;
let mouseGridY           = 25;
let blockPlacedThisClick = false;

// ── Navigation focus state ───────────────────────────────────────────────────
// Either a ctrl name (slider) or an element id (button/checkbox) is focused,
// never both at once.
let focusedCtrl = null;   // e.g. 'energy'
let focusedElem = null;   // e.g. 'pause-btn'
const lastKeyTime = {};

// ── Timing ───────────────────────────────────────────────────────────────────
let lastTime        = null;
let tickAccumulator = 0;
let fpsFrames       = 0;
let lastFpsTime     = 0;

// ── UI references ─────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const kSlider          = $('k-slider');
const kInput           = $('k-input');
const kVal             = $('k-val');
const mSlider          = $('m-slider');
const mInput           = $('m-input');
const mVal             = $('m-val');
const qSlider          = $('q-slider');
const qInput           = $('q-input');
const qVal             = $('q-val');
const pauseBtn         = $('pause-btn');
const resetBtn         = $('reset-btn');
const btnWarm          = $('btn-warm');
const btnCold          = $('btn-cold');
const btnDelete        = $('btn-delete');
const btnLava          = $('btn-lava');
const btnIceberg       = $('btn-iceberg');
const energySlider     = $('energy-slider');
const energyInput      = $('energy-input');
const energyVal        = $('energy-val');
const radiusSlider     = $('radius-slider');
const radiusInput      = $('radius-input');
const radiusVal        = $('radius-val');
const brateSlider      = $('brate-slider');
const brateInput       = $('brate-input');
const brateVal         = $('brate-val');
const autoScaleChk     = $('auto-scale');
const maxclorSlider    = $('maxclor-slider');
const maxclorInput     = $('maxclor-input');
const maxclorLabel     = $('maxclor-val');
const gridLinesChk     = $('grid-lines');
const showBlockCircChk = $('show-block-circles');
const statMax          = $('stat-max');
const statAvg          = $('stat-avg');
const statFps          = $('stat-fps');
const statTicks        = $('stat-ticks');
const focusHint        = $('focus-hint');

// ── Defaults & control map ────────────────────────────────────────────────────
const DEFAULTS = { k: 50, m: 8, q: 30, energy: 10, radius: 3, brate: 1, maxclor: 100 };
const CTRL_MAP = {};

// Human-readable labels for the focus hint
const NAV_LABELS = {
  k: 'Grid size', m: 'Cell pixels', q: 'Speed',
  energy: 'Energy', radius: 'Radius', brate: 'Block rate', maxclor: 'Max clor ref',
  'pause-btn': 'Pause / Resume', 'reset-btn': 'Reset',
  'btn-warm': 'Warm brush', 'btn-cold': 'Cold brush', 'btn-delete': 'Delete brush',
  'btn-lava': 'Lava', 'btn-iceberg': 'Iceberg',
  'grid-lines': 'Grid lines', 'show-block-circles': 'Show block circles',
  'auto-scale': 'Auto-scale',
};

// Navigation order: top → bottom through the whole sidebar.
// type:'ctrl' = slider rows; type:'elem' = buttons / checkboxes.
const NAV_ITEMS = [
  { type: 'ctrl', name: 'k' },
  { type: 'ctrl', name: 'm' },
  { type: 'elem', id: 'grid-lines' },
  { type: 'ctrl', name: 'q' },
  { type: 'elem', id: 'pause-btn' },
  { type: 'elem', id: 'reset-btn' },
  { type: 'elem', id: 'btn-warm' },
  { type: 'elem', id: 'btn-cold' },
  { type: 'elem', id: 'btn-delete' },
  { type: 'elem', id: 'btn-lava' },
  { type: 'elem', id: 'btn-iceberg' },
  { type: 'elem', id: 'show-block-circles' },
  { type: 'ctrl', name: 'energy' },
  { type: 'ctrl', name: 'radius' },
  { type: 'ctrl', name: 'brate' },        // hidden unless lava/iceberg mode
  { type: 'elem', id: 'auto-scale' },
  { type: 'ctrl', name: 'maxclor' },      // skipped when auto-scale on
];

// ── Slider ↔ number-input sync ────────────────────────────────────────────────
function bindControl(name, slider, input, label, setter, fmt) {
  const update = rawVal => {
    const v = parseFloat(rawVal);
    if (isNaN(v)) return;
    setter(v);
    if (label) label.textContent = fmt ? fmt(v) : String(v);
    if (parseFloat(slider.value) !== v) slider.value = v;
    if (parseFloat(input.value)  !== v) input.value  = v;
  };
  slider.addEventListener('input',  () => update(slider.value));
  input.addEventListener ('change', () => update(input.value));
  CTRL_MAP[name] = { slider, input, label, setter, fmt };
}

bindControl('k', kSlider, kInput, kVal,
  v => {
    const k = Math.max(1, Math.round(v));
    simulator.resize(k);
    $('stat-cells').textContent = (k * k).toLocaleString();
  },
  v => Math.round(v)
);
bindControl('m', mSlider, mInput, mVal,
  v => { renderer.m = Math.max(1, Math.round(v)); renderer._imgData = null; },
  v => Math.round(v)
);
bindControl('q',      qSlider,      qInput,      qVal,      v => { q = v; });
bindControl('energy', energySlider, energyInput, energyVal, v => { brushEnergy = v; },
  v => v % 1 === 0 ? String(v) : v.toFixed(1));
bindControl('radius', radiusSlider, radiusInput, radiusVal, v => { brushRadius = v; },
  v => v % 1 === 0 ? String(v) : v.toFixed(1));
bindControl('brate',  brateSlider,  brateInput,  brateVal,  v => { blockRate = v; },
  v => v % 1 === 0 ? String(v) : v.toFixed(2));
bindControl('maxclor', maxclorSlider, maxclorInput, maxclorLabel,
  v => { maxClorRef = v; },
  v => v.toFixed(1));

// ── Programmatic control setter ───────────────────────────────────────────────
function setCtrlValue(name, value) {
  const c = CTRL_MAP[name];
  if (!c) return;
  const v = Math.min(parseFloat(c.slider.max), Math.max(parseFloat(c.slider.min), value));
  c.slider.value = v;
  c.slider.dispatchEvent(new Event('input'));
}

// ── Navigation focus management ───────────────────────────────────────────────
function clearNavFocus() {
  if (focusedCtrl) {
    $('ctrl-' + focusedCtrl)?.classList.remove('ctrl-focused');
    focusedCtrl = null;
  }
  if (focusedElem) {
    $(focusedElem)?.classList.remove('elem-focused');
    focusedElem = null;
  }
}

function setFocusedCtrl(name) {
  clearNavFocus();
  if (!name) {
    focusHint.textContent = '↑↓ navigate  ·  ←→ move brush  ·  [key] = jump to control';
    return;
  }
  focusedCtrl = name;
  const el = $('ctrl-' + name);
  if (el) {
    el.classList.add('ctrl-focused');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  focusHint.textContent =
    `▶ ${NAV_LABELS[name] ?? name}  ·  ←→ adjust  ·  double [key] = reset  ·  ↑↓ navigate`;
}

function setFocusedElem(id) {
  clearNavFocus();
  if (!id) return;
  focusedElem = id;
  const el = $(id);
  if (el) {
    el.classList.add('elem-focused');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  focusHint.textContent =
    `▶ ${NAV_LABELS[id] ?? id}  ·  Space / Enter = activate  ·  ↑↓ navigate`;
}

// ── Menu navigation (↑↓) ─────────────────────────────────────────────────────
function isNavItemVisible(item) {
  if (item.type === 'ctrl') {
    const el = $('ctrl-' + item.name);
    if (!el || el.offsetParent === null) return false;
    if (item.name === 'maxclor' && autoScale) return false;
    return true;
  } else {
    const el = $(item.id);
    return !!(el && el.offsetParent !== null);
  }
}

function navigateMenu(dir) {
  const available = NAV_ITEMS.filter(isNavItemVisible);
  if (available.length === 0) return;

  // Find current index
  let currentIdx = -1;
  if (focusedCtrl) {
    currentIdx = available.findIndex(it => it.type === 'ctrl' && it.name === focusedCtrl);
  } else if (focusedElem) {
    currentIdx = available.findIndex(it => it.type === 'elem' && it.id === focusedElem);
  }

  let nextIdx;
  if (currentIdx === -1) {
    nextIdx = dir > 0 ? 0 : available.length - 1;
  } else {
    nextIdx = (currentIdx + dir + available.length) % available.length;
  }

  const next = available[nextIdx];
  if (next.type === 'ctrl') setFocusedCtrl(next.name);
  else                      setFocusedElem(next.id);
}

// ── Mode buttons ──────────────────────────────────────────────────────────────
const MODE_BTNS = {
  warm: btnWarm, cold: btnCold, delete: btnDelete,
  lava: btnLava, iceberg: btnIceberg,
};

function setMode(mode) {
  brushType = mode;
  for (const [m, btn] of Object.entries(MODE_BTNS)) {
    btn.classList.toggle('active', m === mode);
  }
  $('brate-section').style.display = (mode === 'lava' || mode === 'iceberg') ? '' : 'none';
}

// ── Buttons ───────────────────────────────────────────────────────────────────
pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  pauseBtn.classList.toggle('paused', paused);
  if (!paused) tickAccumulator = 0;
});

resetBtn.addEventListener('click', () => {
  simulator.reset();
  tickAccumulator = 0;
});

btnWarm.addEventListener('click',    () => setMode('warm'));
btnCold.addEventListener('click',    () => setMode('cold'));
btnDelete.addEventListener('click',  () => setMode('delete'));
btnLava.addEventListener('click',    () => setMode('lava'));
btnIceberg.addEventListener('click', () => setMode('iceberg'));

autoScaleChk.addEventListener('change', () => {
  autoScale = autoScaleChk.checked;
  maxclorSlider.disabled = autoScale;
  maxclorInput.disabled  = autoScale;
  if (!autoScale) maxclorLabel.textContent = parseFloat(maxclorSlider.value).toFixed(1);
  if (autoScale && focusedCtrl === 'maxclor') clearNavFocus();
});

gridLinesChk.addEventListener('change', () => {
  renderer.gridLines = gridLinesChk.checked;
  renderer._imgData  = null;
});

showBlockCircChk.addEventListener('change', () => {
  showBlockCircles = showBlockCircChk.checked;
});

// ── Canvas mouse events ───────────────────────────────────────────────────────
function gridPosFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / renderer.m,
    y: (e.clientY - rect.top)  / renderer.m,
  };
}

canvas.addEventListener('mousedown', e => {
  if (e.button === 2) return;
  mouseDown            = true;
  blockPlacedThisClick = false;
  e.preventDefault();
});
canvas.addEventListener('mousemove', e => {
  const p = gridPosFromEvent(e);
  mouseGridX = p.x;
  mouseGridY = p.y;
});
canvas.addEventListener('mouseenter', () => { mouseOver = true; });
canvas.addEventListener('mouseleave', () => { mouseOver = false; mouseDown = false; });
canvas.addEventListener('mouseup',    () => { mouseDown = false; });
canvas.addEventListener('contextmenu', e => {
  e.preventDefault();
  const p = gridPosFromEvent(e);
  simulator.removeBlockAt(p.x, p.y);
});

// ── Keyboard ──────────────────────────────────────────────────────────────────
// Keys that jump focus to a specific slider control
const KEY_CTRL  = { g: 'k', p: 'm', t: 'q', e: 'energy', s: 'radius', b: 'brate', v: 'maxclor' };
const DOUBLE_MS = 400;

document.addEventListener('keydown', e => {
  // Never intercept while typing in a number input
  if (e.target.tagName === 'INPUT' && e.target.type === 'number') return;

  const key = e.key.toLowerCase();
  const now = Date.now();

  // ── ↑↓: always navigate the sidebar ──────────────────────────────────────
  if (key === 'arrowup' || key === 'arrowdown') {
    navigateMenu(key === 'arrowdown' ? 1 : -1);
    e.preventDefault();
    return;
  }

  // ── ←→: adjust focused slider, or move brush ──────────────────────────────
  if (key === 'arrowleft' || key === 'arrowright') {
    e.preventDefault();
    if (focusedCtrl) {
      const c    = CTRL_MAP[focusedCtrl];
      const mult = e.shiftKey ? 5 : (e.ctrlKey ? 20 : 1);
      const step = (parseFloat(c.slider.step) || 1) * mult;
      const inc  = key === 'arrowright' ? step : -step;
      setCtrlValue(focusedCtrl, parseFloat(c.slider.value) + inc);
    } else if (!focusedElem) {
      // Move brush horizontally
      const mult = e.shiftKey ? 5 : 1;
      mouseGridX += key === 'arrowright' ? mult : -mult;
      mouseGridX  = Math.max(0, Math.min(simulator.k - 1, mouseGridX));
      mouseOver   = true;
    }
    return;
  }

  // ── Space / Enter: activate focused element, or pause ─────────────────────
  if (key === ' ' || key === 'enter') {
    if (focusedElem) {
      $(focusedElem)?.click();
      e.preventDefault();
    } else if (key === ' ') {
      pauseBtn.click();
      e.preventDefault();
    }
    return;
  }

  // ── Escape: clear focus ────────────────────────────────────────────────────
  if (key === 'escape') { clearNavFocus(); setFocusedCtrl(null); e.preventDefault(); return; }

  // ── Slider focus / double-press reset ──────────────────────────────────────
  if (KEY_CTRL[key]) {
    const ctrlName = KEY_CTRL[key];
    const isDouble = focusedCtrl === ctrlName && (now - (lastKeyTime[key] || 0)) < DOUBLE_MS;
    if (isDouble) {
      setCtrlValue(ctrlName, DEFAULTS[ctrlName]);
      setFocusedCtrl(null);
    } else {
      setFocusedCtrl(ctrlName);
    }
    lastKeyTime[key] = now;
    e.preventDefault();
    return;
  }

  // ── Mode shortcuts ─────────────────────────────────────────────────────────
  if (key === 'w') { setMode('warm');    return; }
  if (key === 'c') { setMode('cold');    return; }
  if (key === 'd') { setMode('delete');  return; }
  if (key === 'l') { setMode('lava');    return; }
  if (key === 'i') { setMode('iceberg'); return; }

  // ── Delete key: always reset simulation ────────────────────────────────────
  if (key === 'delete') {
    resetBtn.click();
    e.preventDefault();
    return;
  }
  if (key === 'backspace') {
    if (!focusedCtrl && !focusedElem) { resetBtn.click(); e.preventDefault(); }
    return;
  }
});

// ── Game loop ─────────────────────────────────────────────────────────────────
function gameLoop(timestamp) {
  if (lastTime === null) {
    lastTime    = timestamp;
    lastFpsTime = timestamp;
    requestAnimationFrame(gameLoop);
    return;
  }

  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  // ── Apply brush / place / delete blocks ───────────────────────────────────
  if (mouseDown) {
    if (brushType === 'warm' || brushType === 'cold') {
      const energy = brushType === 'warm' ? brushEnergy : -brushEnergy;
      simulator.applyBrush(mouseGridX, mouseGridY, brushRadius, energy, dt);
    } else if (brushType === 'delete') {
      simulator.removeBlocksInRadius(mouseGridX, mouseGridY, brushRadius);
    } else if (!blockPlacedThisClick) {
      simulator.addBlock(brushType, mouseGridX, mouseGridY, brushRadius, blockRate);
      blockPlacedThisClick = true;
    }
  }

  // ── Advance simulation ────────────────────────────────────────────────────
  if (!paused) {
    tickAccumulator += dt;
    const tickInterval     = 1 / q;
    const maxTicksPerFrame = Math.ceil(q / 10) + 2;
    let ticked = 0;
    while (tickAccumulator >= tickInterval && ticked < maxTicksPerFrame) {
      simulator.tick();
      tickAccumulator -= tickInterval;
      ticked++;
    }
    if (tickAccumulator > tickInterval * 2) tickAccumulator = 0;
  }

  // ── Stats ─────────────────────────────────────────────────────────────────
  const curMax = simulator.getMax();
  const curAvg = simulator.getAvg();

  if (autoScale) maxClorRef = Math.max(0.001, curMax);

  fpsFrames++;
  if (timestamp - lastFpsTime >= 250) {
    const fps = fpsFrames / ((timestamp - lastFpsTime) / 1000);
    statFps.textContent   = fps.toFixed(1);
    statMax.textContent   = curMax.toFixed(4);
    statAvg.textContent   = curAvg.toFixed(4);
    statTicks.textContent = simulator.tickCount.toLocaleString();
    if (autoScale) maxclorLabel.textContent = maxClorRef.toFixed(3);
    fpsFrames   = 0;
    lastFpsTime = timestamp;
  }

  // ── Render ────────────────────────────────────────────────────────────────
  renderer.render(simulator, maxClorRef);
  renderer.drawBlocks(simulator, showBlockCircles);
  if (mouseOver) {
    renderer.drawBrushPreview(mouseGridX, mouseGridY, brushRadius, brushType);
  }

  requestAnimationFrame(gameLoop);
}

// Init
setFocusedCtrl(null);
setMode('warm');
requestAnimationFrame(gameLoop);

// ══════════════════════════════════════════════════════════════
//  Excalidraw scene-file helpers — pure, no I/O, no server.
//  Conforms to the design system in design-system.md:
//    - black strokes, one accent per diagram, neutrals only
//    - roughness 1, roundness { type: 3 }, strokeWidth 2 default
//    - typography: fontFamily 1 (Virgil) default
//
//  Import:
//    import * as ex from './render-helpers.mjs';
//
//  Produces:
//    Element objects you push into an array, then wrap with
//    buildSceneFile(elements) to get the .excalidraw v2 file.
// ══════════════════════════════════════════════════════════════

// ─── Font family codes (integer wire format) ─────────────────
export const FF_VIRGIL    = 1;   // hand-drawn — default for everything
export const FF_HELVETICA = 2;   // clean sans — text-heavy diagrams only
export const FF_CASCADIA  = 3;   // monospace — code, filenames, function names
export const FF_EXCALIFONT= 5;   // alternative body font
export const FF_NUNITO    = 6;
export const FF_LILITA    = 7;
export const FF_COMIC     = 8;

// ─── Neutrals (same across every palette) ────────────────────
export const neutrals = {
  ink:    '#1e1e1e',   // all strokes + text
  bg:     '#ffffff',   // canvas background
  fill:   '#f8fafc',   // neutral light fill (slate-50)
  muted:  '#64748b',   // small-annotation text only (slate-500)
  none:   'transparent',
};

// ─── The six palettes — exactly one accent + its light tint ──
// Pick one per diagram (drawfile.palette or design-system.md picker).
export const PALETTES = {
  modernTeal: {
    name: 'Modern Teal',
    mood: 'calm, tech, professional',
    accent:    '#14b8a6',
    lightTint: '#ccfbf1',
  },
  techSky: {
    name: 'Tech Sky',
    mood: 'innovation, digital, clean',
    accent:    '#0ea5e9',
    lightTint: '#e0f2fe',
  },
  creativeViolet: {
    name: 'Creative Violet',
    mood: 'AI, creative, futuristic',
    accent:    '#a855f7',
    lightTint: '#f3e8ff',
  },
  growthEmerald: {
    name: 'Growth Emerald',
    mood: 'success, nature, positive',
    accent:    '#10b981',
    lightTint: '#d1fae5',
  },
  energeticAmber: {
    name: 'Energetic Amber',
    mood: 'action, energy, marketing',
    accent:    '#f59e0b',
    lightTint: '#fefce8',
  },
  elegantRose: {
    name: 'Elegant Rose',
    mood: 'bold, modern, human-centered',
    accent:    '#ec4899',
    lightTint: '#fce7f3',
  },
};

// Pick a palette by keyword (used when drawfile doesn't specify).
// Matches design-system.md §2 picker rules.
export function pickPalette(keywords) {
  const text = String(keywords).toLowerCase();
  if (/\b(ai|ml|llm|agent|creative|design|content)\b/.test(text)) return PALETTES.creativeViolet;
  if (/\b(growth|success|business|metric|finance|win|positive)\b/.test(text)) return PALETTES.growthEmerald;
  if (/\b(marketing|launch|campaign|energy|hot|urgent)\b/.test(text)) return PALETTES.energeticAmber;
  if (/\b(user|customer|journey|brand|personal|emotion|human)\b/.test(text)) return PALETTES.elegantRose;
  if (/\b(frontend|ui|web|mobile|cloud|network|innovation)\b/.test(text)) return PALETTES.techSky;
  return PALETTES.modernTeal; // default
}

// ─── ID generation ────────────────────────────────────────────
let gid = 0;
export function uid(prefix) {
  return `${prefix}_${String(++gid).padStart(3, '0')}`;
}
export function resetIds() { gid = 0; }

// ─── Text measurement (approx — for layout planning only) ────
export function measureText(text, fontSize, fontFamily = FF_VIRGIL) {
  const mult =
    fontFamily === FF_CASCADIA  ? 0.60 :
    fontFamily === FF_HELVETICA ? 0.52 :
    fontFamily === FF_VIRGIL    ? 0.58 :
                                  0.55;
  const lines = String(text).split('\n');
  const longest = lines.reduce((m, l) => Math.max(m, l.length), 0);
  return Math.ceil(longest * fontSize * mult);
}

// ─── Grid snapping (use to enforce design-system rule) ───────
export function snap(v, grid = 40) {
  return Math.round(v / grid) * grid;
}

// ═══════════════════════════════════════════════════════════════
//  PRIMITIVES
//
//  All primitives default to design-system values:
//    strokeColor: black, strokeWidth: 2, roughness: 1,
//    roundness: { type: 3 }, fillStyle: 'solid', opacity: 100
//
//  Override sparingly — defaults are the rule, not the starting point.
// ═══════════════════════════════════════════════════════════════

// Internal: assert that shape coordinates are grid-snapped.
// Throws a descriptive error if not — better to fail loud during generation
// than to ship a misaligned diagram. x, y must be multiples of 20; w, h
// must be multiples of 20. (The design system prefers 40/60, but the
// assertion is relaxed to 20 to allow flexibility while still catching
// obvious unsnapped values like 137 or 213.)
function _assertGrid(fnName, id, x, y, w, h) {
  const bad = [];
  if (x !== undefined && x % 20 !== 0) bad.push(`x=${x}`);
  if (y !== undefined && y % 20 !== 0) bad.push(`y=${y}`);
  if (w !== undefined && w % 20 !== 0) bad.push(`width=${w}`);
  if (h !== undefined && h % 20 !== 0) bad.push(`height=${h}`);
  if (bad.length > 0) {
    throw new Error(
      `${fnName}('${id}'): non-grid-snapped values [${bad.join(', ')}]. ` +
      `All shape x/y/width/height must be multiples of 20. ` +
      `Prefer multiples of 40 (or 60 on larger canvases). ` +
      `Use snap(v, 40) helper to fix.`
    );
  }
}

// rect — workhorse container
//   fill: pass neutrals.fill (default), palette.lightTint, palette.accent (solid focal),
//         or neutrals.none (stroke-only)
export function rect(p, x, y, w, h, fill = neutrals.fill, opts = {}) {
  const id = opts.id || uid(p);
  _assertGrid('rect', id, x, y, w, h);
  const el = {
    id,
    type: 'rectangle',
    x, y, width: w, height: h, angle: 0,
    strokeColor: neutrals.ink,           // ALWAYS black
    backgroundColor: fill,
    fillStyle: opts.fillStyle ?? 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: opts.ss ?? 'solid',
    roughness: opts.roughness ?? 1,
    opacity: opts.opacity ?? 100,
    roundness: opts.rounded === false ? null : { type: 3 },
    groupIds: [],
    locked: opts.locked ?? false,
  };
  if (opts.label) el.label = { text: opts.label };
  return el;
}

// ellipse — friendly entities, start/end nodes
export function ellipse(p, x, y, w, h, fill = neutrals.fill, opts = {}) {
  const id = opts.id || uid(p);
  _assertGrid('ellipse', id, x, y, w, h);
  const el = {
    id,
    type: 'ellipse',
    x, y, width: w, height: h, angle: 0,
    strokeColor: neutrals.ink,
    backgroundColor: fill,
    fillStyle: opts.fillStyle ?? 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: 'solid',
    roughness: opts.roughness ?? 1,
    opacity: opts.opacity ?? 100,
    groupIds: [],
    locked: false,
  };
  if (opts.label) el.label = { text: opts.label };
  return el;
}

// diamond — decision nodes only (keeps its geometry, no roundness)
export function diamond(p, x, y, w, h, fill = neutrals.fill, opts = {}) {
  const id = opts.id || uid(p);
  _assertGrid('diamond', id, x, y, w, h);
  const el = {
    id,
    type: 'diamond',
    x, y, width: w, height: h, angle: 0,
    strokeColor: neutrals.ink,
    backgroundColor: fill,
    fillStyle: opts.fillStyle ?? 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: 'solid',
    roughness: opts.roughness ?? 1,
    opacity: opts.opacity ?? 100,
    groupIds: [],
    locked: false,
  };
  if (opts.label) el.label = { text: opts.label };
  return el;
}

// text — physically positions the bounding box so left-flushed rendering
//        puts the text where you wanted (compensates for any intermediate
//        schema dropping textAlign).
//
//   opts: { align, fontSize, fontFamily, color, pad, roughness, id }
//   color defaults to BLACK — design system requires it.
export function text(p, x, y, w, h, str, opts = {}) {
  const align       = opts.align      ?? 'center';
  const fontSize    = opts.fontSize   ?? 18;
  const fontFamily  = opts.fontFamily ?? FF_VIRGIL;
  const color       = opts.color      ?? neutrals.ink;  // BLACK by default
  const pad         = opts.pad        ?? 16;
  const roughness   = opts.roughness  ?? 1;

  const textW = measureText(str, fontSize, fontFamily);
  let outX, outW;

  if (align === 'center') {
    outW = Math.min(textW + 4, w);
    outX = x + (w - outW) / 2;
  } else if (align === 'right') {
    outW = Math.min(textW + 4, w - pad);
    outX = x + w - pad - outW;
  } else {
    outW = Math.min(textW + 4, w - pad);
    outX = x + pad;
  }

  return {
    id: opts.id || uid(p),
    type: 'text',
    x: outX, y, width: outW, height: h, angle: 0,
    strokeColor: color,                          // BLACK unless explicitly muted
    backgroundColor: neutrals.none,              // ALWAYS transparent
    fillStyle: 'solid',
    strokeWidth: 1, strokeStyle: 'solid',
    roughness, opacity: 100,
    text: str,
    fontSize,
    fontFamily,                                  // integer
    textAlign: align,
    verticalAlign: opts.verticalAlign ?? 'top',
    lineHeight: 1.25,
    autoResize: true,
    containerId: null,
    groupIds: [],
    locked: false,
  };
}

// line — dividers, baselines, axes
export function line(p, x1, y1, x2, y2, opts = {}) {
  const ex = Math.min(x1, x2), ey = Math.min(y1, y2);
  return {
    id: opts.id || uid(p),
    type: 'line',
    x: ex, y: ey,
    width: Math.max(Math.abs(x2 - x1), 1),
    height: Math.max(Math.abs(y2 - y1), 1),
    angle: 0,
    strokeColor: opts.color ?? neutrals.ink,
    backgroundColor: neutrals.none,
    fillStyle: 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: opts.ss ?? 'solid',
    roughness: opts.roughness ?? 1,
    opacity: 100,
    points: [[x1 - ex, y1 - ey], [x2 - ex, y2 - ey]],
    groupIds: [],
    locked: false,
  };
}

// arrow — straight 2-point. Default color is BLACK (structural).
// Pass color: palette.accent to mark as a focal directional flow.
export function arrow(p, x1, y1, x2, y2, opts = {}) {
  const ex = Math.min(x1, x2), ey = Math.min(y1, y2);
  const el = {
    id: opts.id || uid(p),
    type: 'arrow',
    x: ex, y: ey,
    width: Math.max(Math.abs(x2 - x1), 1),
    height: Math.max(Math.abs(y2 - y1), 1),
    angle: 0,
    strokeColor: opts.color ?? neutrals.ink,
    backgroundColor: neutrals.none,
    fillStyle: 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: opts.ss ?? 'solid',
    roughness: opts.roughness ?? 1,
    opacity: 100,
    points: opts.points ?? [[x1 - ex, y1 - ey], [x2 - ex, y2 - ey]],
    startArrowhead: opts.startArrowhead ?? null,
    endArrowhead: opts.endArrowhead ?? 'triangle',  // design-system pick
    groupIds: [],
    locked: false,
  };
  if (opts.label) el.label = { text: opts.label };
  if (opts.roundness) el.roundness = opts.roundness;
  return el;
}

// boundArrow — renderer routes endpoints to shape edges. Best for any
// arrow whose start AND end are existing shapes.
export function boundArrow(p, startId, endId, opts = {}) {
  const el = {
    id: opts.id || uid(p),
    type: 'arrow',
    x: 0, y: 0,
    width: 100, height: 0,
    angle: 0,
    strokeColor: opts.color ?? neutrals.ink,
    backgroundColor: neutrals.none,
    fillStyle: 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: opts.ss ?? 'solid',
    roughness: opts.roughness ?? 1,
    opacity: 100,
    points: [[0, 0], [100, 0]],
    start: { id: startId },
    end: { id: endId },
    startArrowhead: opts.startArrowhead ?? null,
    endArrowhead: opts.endArrowhead ?? 'triangle',
    groupIds: [],
    locked: false,
  };
  if (opts.label) el.label = { text: opts.label };
  return el;
}

// curveArrow — waypoint + roundness 2. lift +arcDown / -arcUp.
export function curveArrow(p, x1, y1, x2, y2, opts = {}) {
  const lift = opts.lift ?? -40;
  const ex = Math.min(x1, x2);
  const ey = Math.min(y1, y2) - Math.max(0, -lift);
  const midX = (x1 + x2) / 2 - ex;
  const midY = (y1 + y2) / 2 - ey + lift;
  return {
    id: opts.id || uid(p),
    type: 'arrow',
    x: ex, y: ey,
    width: Math.max(Math.abs(x2 - x1), 1),
    height: Math.max(Math.abs(y2 - y1) + Math.abs(lift), 1),
    angle: 0,
    strokeColor: opts.color ?? neutrals.ink,
    backgroundColor: neutrals.none,
    fillStyle: 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: 'solid',
    roughness: opts.roughness ?? 1,
    opacity: 100,
    points: [[x1 - ex, y1 - ey], [midX, midY], [x2 - ex, y2 - ey]],
    roundness: { type: 2 },
    startArrowhead: opts.startArrowhead ?? null,
    endArrowhead: opts.endArrowhead ?? 'triangle',
    groupIds: [],
    locked: false,
  };
}

// elbowArrow — right-angle routing; yLane is absolute y of the middle segment.
export function elbowArrow(p, x1, y1, yLane, x2, y2, opts = {}) {
  const ex = Math.min(x1, x2);
  const ey = Math.min(y1, y2, yLane);
  return {
    id: opts.id || uid(p),
    type: 'arrow',
    x: ex, y: ey,
    width: Math.max(Math.abs(x2 - x1), 1),
    height: Math.max(Math.max(y1, y2, yLane) - Math.min(y1, y2, yLane), 1),
    angle: 0,
    strokeColor: opts.color ?? neutrals.ink,
    backgroundColor: neutrals.none,
    fillStyle: 'solid',
    strokeWidth: opts.sw ?? 2,
    strokeStyle: 'solid',
    roughness: opts.roughness ?? 1,
    opacity: 100,
    points: [
      [x1 - ex, y1 - ey],
      [x1 - ex, yLane - ey],
      [x2 - ex, yLane - ey],
      [x2 - ex, y2 - ey],
    ],
    elbowed: true,
    startArrowhead: opts.startArrowhead ?? null,
    endArrowhead: opts.endArrowhead ?? 'triangle',
    groupIds: [],
    locked: false,
  };
}

// ═══════════════════════════════════════════════════════════════
//  PATTERN HELPERS (P1..P11 from patterns.md)
//
//  Each returns one or more elements; spread the result into your
//  elements array. All conform to the two-color rule — accent
//  comes from the palette argument, never invented.
// ═══════════════════════════════════════════════════════════════

// P1 — Lane (outer container with title)
//   focal: true  → palette.lightTint fill, strokeWidth 3
//   focal: false → neutrals.fill, strokeWidth 2 (default)
export function lane(p, x, y, w, h, palette, title, opts = {}) {
  const focal = opts.focal ?? false;
  return [
    rect(p, x, y, w, h, focal ? palette.lightTint : neutrals.fill, {
      sw: focal ? 3 : 2,
    }),
    text(p, x, y + 20, w, 32, title, {
      align: 'left', pad: 24,
      fontSize: 22, fontFamily: FF_VIRGIL,
      color: neutrals.ink,
    }),
  ];
}

// P2 — Sub-card (card inside a lane)
export function subCard(p, x, y, w, h, opts = {}) {
  return rect(p, x, y, w, h, opts.fill ?? neutrals.bg, {
    sw: 2, id: opts.id,
  });
}

// P3 — Function list entry (method + muted description)
export function functionEntry(p, x, y, w, method, desc) {
  return [
    text(p, x, y, w, 24, method, {
      align: 'left', pad: 0,
      fontSize: 16, fontFamily: FF_CASCADIA, color: neutrals.ink,
    }),
    text(p, x + 20, y + 24, w - 20, 20, desc, {
      align: 'left', pad: 0,
      fontSize: 13, fontFamily: FF_VIRGIL, color: neutrals.muted,
    }),
  ];
}

// P4 — Action button (solid accent fill, BLACK text)
export function actionButton(p, x, y, w, h, palette, label) {
  return [
    rect(p, x, y, w, h, palette.accent, { sw: 2 }),
    text(p, x, y + (h - 20) / 2, w, 24, label, {
      align: 'center',
      fontSize: 16, fontFamily: FF_VIRGIL, color: neutrals.ink,
    }),
  ];
}

// P5 — Pill (small bordered, light tint fill)
export function pill(p, x, y, w, h, palette, label) {
  return [
    rect(p, x, y, w, h, palette.lightTint, { sw: 2 }),
    text(p, x, y + (h - 16) / 2, w, 20, label, {
      align: 'center',
      fontSize: 14, fontFamily: FF_VIRGIL, color: neutrals.ink,
    }),
  ];
}

// P7 — Inter-component msg arrows (two parallel arrows + label)
//   color: pass palette.accent for emphasis, neutrals.ink for structural
export function msgArrows(p, x1, x2, yCenter, color, label) {
  const xMid = (x1 + x2) / 2;
  const labelW = measureText(label, 13, FF_VIRGIL) + 12;
  return [
    arrow(p, x1, yCenter - 12, x2, yCenter - 12, { color, sw: 2 }),
    arrow(p, x2, yCenter + 12, x1, yCenter + 12, { color, sw: 2 }),
    text(p, xMid - labelW / 2, yCenter - 36, labelW, 20, label, {
      align: 'center', fontSize: 13, fontFamily: FF_VIRGIL, color: neutrals.ink,
    }),
  ];
}

// P8 — Fan-out arrow (1 source → 1 target; all fan-out arrows use SAME color)
export function fanOutArrow(p, fromX, fromY, toX, toY, color, opts = {}) {
  return curveArrow(p, fromX, fromY, toX, toY, { ...opts, color });
}

// P9 — Uniform file card (neutral fill, used for footer band)
export function fileCard(p, x, y, w, h, title, subtitle) {
  return [
    rect(p, x, y, w, h, neutrals.fill, { sw: 2 }),
    text(p, x, y + 16, w, 24, title, {
      align: 'center',
      fontSize: 15, fontFamily: FF_CASCADIA, color: neutrals.ink,
    }),
    text(p, x, y + 44, w, 32, subtitle, {
      align: 'center',
      fontSize: 12, fontFamily: FF_VIRGIL, color: neutrals.muted,
    }),
  ];
}

// P10 — Numbered flow step
//   focal: true → solid accent fill (the "current" or "highlighted" step)
//   focal: false (default) → palette.lightTint (peer step)
export function flowStep(p, x, y, w, h, palette, number, label, opts = {}) {
  const focal = opts.focal ?? false;
  return [
    rect(p, x, y, w, h, focal ? palette.accent : palette.lightTint, {
      sw: focal ? 3 : 2,
    }),
    text(p, x, y + 12, w, 22, `${number}. ${label}`, {
      align: 'center',
      fontSize: 14, fontFamily: FF_VIRGIL, color: neutrals.ink,
    }),
  ];
}

// P11 — Section header (black Virgil, hand-drawn)
//   fontSize: 32-40 for main title, 24-28 for section breaks
export function sectionHeader(p, x, y, w, str, fontSize = 28) {
  return text(p, x, y, w, fontSize + 8, str, {
    align: 'center',
    fontSize, fontFamily: FF_VIRGIL,
    color: neutrals.ink,
    roughness: 1,
  });
}

// ═══════════════════════════════════════════════════════════════
//  Scene file wrapper — .excalidraw v2 format
// ═══════════════════════════════════════════════════════════════

export function buildSceneFile(elements, opts = {}) {
  return {
    type: 'excalidraw',
    version: 2,
    source: opts.source ?? 'aeon/excalidraw-diagram',
    elements,
    appState: {
      viewBackgroundColor: opts.backgroundColor ?? neutrals.bg,
      gridSize: opts.gridSize ?? null,
    },
    files: opts.files ?? {},
  };
}

// Node convenience: write the scene to disk pretty-printed.
// In Claude Code, prefer using the Write tool directly so edits
// show in tool history.
export async function writeSceneFile(scene, path) {
  const { writeFileSync } = await import('fs');
  writeFileSync(path, JSON.stringify(scene, null, 2));
  return path;
}

// ═══════════════════════════════════════════════════════════════
//  Design-system validation — machine-enforces every rule in
//  design-system.md plus structured constraints from drawfile.
//
//  Signature:
//    validateDesignSystem(elements, palette, opts?)
//    opts: { constraints?: {...}, canvas?: { w, h } }
//
//  Returns:
//    { ok: bool,
//      violations: [{ element_id, rule, expected, actual, fix_hint }],
//      summary: { element_count, hex_count, hexes, max_fontsize, focal_count } }
//
//  This is what the skill's Step 4 actually calls. If ok=false the
//  skill must fix the listed elements and re-validate before shipping.
// ═══════════════════════════════════════════════════════════════

function _v(element_id, rule, expected, actual, fix_hint) {
  return { element_id, rule, expected, actual, fix_hint };
}

export function validateDesignSystem(elements, palette, opts = {}) {
  const violations = [];
  const constraints = opts.constraints ?? {};
  const canvas = opts.canvas ?? null;

  const validHexes = new Set([
    neutrals.ink, neutrals.bg, neutrals.fill, neutrals.muted, neutrals.none,
    palette.accent, palette.lightTint,
  ]);
  const isShape = (t) => t === 'rectangle' || t === 'ellipse' || t === 'diamond';
  const distinctFontSizes = new Set();
  const distinctHexes = new Set();

  // ── Per-element checks ────────────────────────────────────
  for (const el of elements) {
    // Track hexes for summary
    if (el.strokeColor) distinctHexes.add(el.strokeColor);
    if (el.backgroundColor) distinctHexes.add(el.backgroundColor);
    if (el.type === 'text' && el.fontSize) distinctFontSizes.add(el.fontSize);

    // Strokes: black on shapes/lines; arrow allowed accent for emphasis
    if (isShape(el.type) || el.type === 'line') {
      if (el.strokeColor !== neutrals.ink) {
        violations.push(_v(el.id, 'shape_stroke_color', neutrals.ink, el.strokeColor,
          `set strokeColor to "${neutrals.ink}"`));
      }
    }
    if (el.type === 'arrow') {
      if (el.strokeColor !== neutrals.ink && el.strokeColor !== palette.accent) {
        violations.push(_v(el.id, 'arrow_stroke_color', `${neutrals.ink} or ${palette.accent}`, el.strokeColor,
          `arrow stroke must be ink or palette.accent`));
      }
    }
    // Text color (ink default, muted for small annotations only)
    if (el.type === 'text') {
      if (el.strokeColor !== neutrals.ink && el.strokeColor !== neutrals.muted) {
        violations.push(_v(el.id, 'text_color', `${neutrals.ink} or ${neutrals.muted}`, el.strokeColor,
          `set text strokeColor to "${neutrals.ink}" (or "${neutrals.muted}" for small annotations)`));
      }
      if (el.backgroundColor !== neutrals.none) {
        violations.push(_v(el.id, 'text_background', neutrals.none, el.backgroundColor,
          `set backgroundColor to "transparent"`));
      }
    }
    // Fill in valid set (shapes only)
    if (isShape(el.type) && el.backgroundColor && !validHexes.has(el.backgroundColor)) {
      violations.push(_v(el.id, 'fill_color', `one of: ${[...validHexes].join(', ')}`, el.backgroundColor,
        `use palette.accent, palette.lightTint, or a neutral (fill/bg/transparent)`));
    }
    // Roughness 1 on shapes + arrows
    if ((isShape(el.type) || el.type === 'arrow') && el.roughness !== undefined && el.roughness !== 1) {
      violations.push(_v(el.id, 'roughness', 1, el.roughness, `set roughness to 1`));
    }
    // Rounded corners on rect/ellipse (diamonds keep their geometry)
    if ((el.type === 'rectangle' || el.type === 'ellipse') && el.roundness === null) {
      violations.push(_v(el.id, 'roundness_required', '{ type: 3 }', null,
        `set roundness to { type: 3 }`));
    }
    // StrokeWidth 2 or 3 on shapes + arrows
    if ((isShape(el.type) || el.type === 'arrow') && el.strokeWidth !== undefined) {
      if (el.strokeWidth !== 2 && el.strokeWidth !== 3) {
        violations.push(_v(el.id, 'stroke_width', '2 or 3', el.strokeWidth,
          `set strokeWidth to 2 (default) or 3 (focal elements only)`));
      }
    }
    // Grid snapping on shapes (multiples of 20; prefer 40/60)
    if (isShape(el.type)) {
      if (el.x !== undefined && el.x % 20 !== 0) {
        violations.push(_v(el.id, 'grid_snap_x', 'multiple of 20', el.x,
          `move x to nearest multiple of 40 (e.g. ${Math.round(el.x / 40) * 40})`));
      }
      if (el.y !== undefined && el.y % 20 !== 0) {
        violations.push(_v(el.id, 'grid_snap_y', 'multiple of 20', el.y,
          `move y to nearest multiple of 40 (e.g. ${Math.round(el.y / 40) * 40})`));
      }
      if (el.width !== undefined && el.width % 20 !== 0) {
        violations.push(_v(el.id, 'grid_snap_w', 'multiple of 20', el.width,
          `set width to nearest multiple of 20`));
      }
      if (el.height !== undefined && el.height % 20 !== 0) {
        violations.push(_v(el.id, 'grid_snap_h', 'multiple of 20', el.height,
          `set height to nearest multiple of 20`));
      }
    }
    // Text truncation — bounding box must hold the text at its fontSize
    if (el.type === 'text' && el.text && el.fontSize && el.width !== undefined) {
      const longest = String(el.text).split('\n').reduce((m, l) => Math.max(m, l.length), 0);
      const needed = Math.ceil(longest * el.fontSize * 0.55);
      if (el.width < needed - 4) {
        violations.push(_v(el.id, 'text_truncation', `width ≥ ${needed}`, el.width,
          `widen text bounding box from ${el.width} to ${needed} or shorten the text`));
      }
    }
  }

  // ── Whole-scene checks ────────────────────────────────────

  // Element count
  if (constraints.max_elements !== undefined && elements.length > constraints.max_elements) {
    violations.push(_v('<scene>', 'max_elements', `≤ ${constraints.max_elements}`, elements.length,
      `composition is too large; drop a section or increase max_elements in drawfile`));
  }

  // Distinct font sizes
  const maxFs = constraints.max_distinct_fontsizes ?? 5;
  if (distinctFontSizes.size > maxFs) {
    violations.push(_v('<scene>', 'max_distinct_fontsizes', `≤ ${maxFs}`, distinctFontSizes.size,
      `consolidate fontSizes — current set: [${[...distinctFontSizes].sort((a,b)=>a-b).join(', ')}]`));
  }

  // Hex count (≤ 7 in valid set)
  const extraHexes = [...distinctHexes].filter(h => !validHexes.has(h));
  if (extraHexes.length > 0) {
    violations.push(_v('<scene>', 'extra_hexes', `none beyond the 7 valid set`, extraHexes.join(', '),
      `remove these hex codes; design system permits only black, white, fill, muted, transparent, palette.accent, palette.lightTint`));
  }

  // Title char limit (find largest text element; check its length)
  if (constraints.max_title_chars !== undefined) {
    const texts = elements.filter(e => e.type === 'text' && e.fontSize);
    if (texts.length > 0) {
      const title = texts.reduce((biggest, e) => e.fontSize > biggest.fontSize ? e : biggest);
      if (title.text && title.text.length > constraints.max_title_chars) {
        violations.push(_v(title.id, 'max_title_chars', `≤ ${constraints.max_title_chars}`, title.text.length,
          `shorten title from ${title.text.length} chars to ≤ ${constraints.max_title_chars}`));
      }
    }
  }

  // Whitespace margin (against canvas if provided).
  // Bound arrows (start.id + end.id) have placeholder x=0,y=0 — their real
  // position comes from the linked shapes at render time. Exclude them from
  // the bounding-box computation; the linked shapes already cover the geometry.
  const minMargin = constraints.min_whitespace_margin ?? 80;
  if (canvas) {
    const shapes = elements.filter(e =>
      (isShape(e.type) || e.type === 'arrow' || e.type === 'line') &&
      !(e.type === 'arrow' && e.start && e.end)
    );
    if (shapes.length > 0) {
      const xs = shapes.flatMap(e => [e.x, e.x + (e.width ?? 0)]);
      const ys = shapes.flatMap(e => [e.y, e.y + (e.height ?? 0)]);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      if (minX < minMargin) {
        violations.push(_v('<scene>', 'whitespace_margin_left', `≥ ${minMargin}px`, minX,
          `shift content right; left margin ${minX} < ${minMargin}`));
      }
      if (canvas.w - maxX < minMargin) {
        violations.push(_v('<scene>', 'whitespace_margin_right', `≥ ${minMargin}px`, canvas.w - maxX,
          `shift content left; right margin ${canvas.w - maxX} < ${minMargin}`));
      }
      if (minY < minMargin) {
        violations.push(_v('<scene>', 'whitespace_margin_top', `≥ ${minMargin}px`, minY,
          `shift content down; top margin ${minY} < ${minMargin}`));
      }
      if (canvas.h - maxY < minMargin) {
        violations.push(_v('<scene>', 'whitespace_margin_bottom', `≥ ${minMargin}px`, canvas.h - maxY,
          `shift content up or shrink; bottom margin ${canvas.h - maxY} < ${minMargin}`));
      }
    }
  }

  // Focal point — exactly one shape with solid accent fill
  const focalShapes = elements.filter(e =>
    isShape(e.type) && e.backgroundColor === palette.accent
  );
  if (focalShapes.length === 0) {
    violations.push(_v('<scene>', 'focal_point_missing', 'exactly 1 shape with palette.accent fill', 0,
      `mark the most important shape as focal (set its fill to palette.accent)`));
  } else if (focalShapes.length > 2) {
    // 2 is OK (e.g. lane + action button); 3+ is "everything is focal = nothing is focal"
    violations.push(_v('<scene>', 'too_many_focal', '≤ 2 shapes with palette.accent fill', focalShapes.length,
      `demote secondary shapes to light tint or neutral; only the 1-2 most important may use solid accent`));
  }

  // required_focal — focal shape's label must contain the named string
  if (constraints.required_focal && focalShapes.length > 0) {
    const wantStr = constraints.required_focal.toLowerCase();
    const labels = focalShapes.flatMap(s => {
      // Bound label
      const out = [];
      if (s.label && s.label.text) out.push(s.label.text.toLowerCase());
      // Bound text element via containerId
      const bound = elements.filter(e =>
        e.type === 'text' && e.containerId === s.id
      );
      bound.forEach(b => out.push(String(b.text ?? '').toLowerCase()));
      return out;
    });
    const matched = labels.some(l => l.includes(wantStr));
    if (!matched) {
      violations.push(_v('<scene>', 'required_focal', `focal shape with label containing "${constraints.required_focal}"`, labels.join(' | ') || '<no focal labels>',
        `make the shape labeled with "${constraints.required_focal}" the focal element (solid accent fill)`));
    }
  }

  return {
    ok: violations.length === 0,
    violations,
    summary: {
      element_count: elements.length,
      hex_count: distinctHexes.size,
      hexes: [...distinctHexes],
      distinct_fontsizes: [...distinctFontSizes].sort((a, b) => a - b),
      focal_count: focalShapes.length,
    },
  };
}

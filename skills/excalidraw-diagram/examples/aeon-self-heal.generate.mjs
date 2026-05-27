#!/usr/bin/env node
//  aeon-self-heal.generate.mjs — canonical reference generate script.
//
//  This is the script the agent should produce for the aeon-self-heal
//  drawfile. It uses ONLY the pattern helpers from render-helpers.mjs
//  (no raw element JSON), grid-snapped inputs, and emits a scene file
//  that passes scripts/validate.mjs with zero violations.
//
//  Usage (from repo root):
//    node skills/excalidraw-diagram/examples/aeon-self-heal.generate.mjs > examples/aeon-self-heal.excalidraw
//
//  Used as a known-good exemplar for the skill (the model can read this
//  before authoring its own generate script). Also runs in any CI: if a
//  helper regression breaks this output, validation fails immediately.

import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HELPERS = resolve(__dirname, '..', 'references', 'render-helpers.mjs');
const ex = await import(HELPERS);

ex.resetIds();

const PAL = ex.PALETTES.growthEmerald;
const CW = 1400;
const CH = 675;

// ── Layout plan (sketched before coding — every number is multiple of 40) ──
//
//  y=80     SECTION HEADER "AEON SELF-HEALING LOOP"             (P11, text only)
//  y=200    [ heartbeat ] [ skill-health ] [ skill-evals ] [ skill-repair ] [ self-improve ]
//           (P10 numbered flow strip — 5 steps, width 200, gap 40, total 1160)
//           skill-repair (step 4) is FOCAL — solid accent fill, sw=3
//  y=440    Fail-signal back-arrow from skill-evals (step 3) to skill-repair (step 4)
//
//  Margins: left 80, right 80 (5 × 200 + 4 × 40 = 1160; (1400-1160)/2 = 120 left = ≥80 ✓)
//  Top:    title at y=80, content begins y=200, ends at flow strip y=200+80=280
//          (room for back-arrow + label below at y=380–440)
//
// Element budget:
//   1 (title) + 5×2 (flow steps) + 4 (between-step arrows) + 1 (back-arrow)
//   + 1 (back-arrow label) = 17 → under max_elements=20 ✓

const els = [];

// ── Title ──
els.push(ex.sectionHeader('title', 0, 80, CW, 'AEON SELF-HEALING LOOP', 32));

// ── P10 — Numbered flow strip ──
const steps = [
  { num: 1, label: 'heartbeat' },
  { num: 2, label: 'skill-health' },
  { num: 3, label: 'skill-evals' },
  { num: 4, label: 'skill-repair', focal: true },
  { num: 5, label: 'self-improve' },
];

const stepW = 200;
const stepH = 80;
const gap = 40;
const totalW = steps.length * stepW + (steps.length - 1) * gap;
// Center horizontally; (1400-1160)/2 = 120, already grid-aligned (multiple of 40)
const startX = (CW - totalW) / 2;
const stepY = 240;

const stepIds = [];
steps.forEach((s, i) => {
  const sx = startX + i * (stepW + gap);
  const id = `step_${s.num}`;
  stepIds.push(id);
  // P10 helper returns [rect, text]; we want the rect to have a stable id for arrows
  const [stepRect, stepText] = ex.flowStep(
    `step${s.num}`, sx, stepY, stepW, stepH, PAL, s.num, s.label, { focal: !!s.focal }
  );
  // Override the auto-generated id on the rect so we can reference it from arrows
  stepRect.id = id;
  // Bind the step text to the rect so validators can associate label content
  stepText.containerId = id;
  els.push(stepRect, stepText);
});

// ── Between-step arrows (black, 2px) ──
for (let i = 0; i < stepIds.length - 1; i++) {
  els.push(ex.boundArrow(`fwd${i + 1}`, stepIds[i], stepIds[i + 1], { sw: 2 }));
}

// ── Fail-signal back-arrow: skill-evals (idx 2) → skill-repair (idx 3) ──
// Curve dipping below the flow strip so it doesn't overlap the line of steps.
const evalsCx = startX + 2 * (stepW + gap) + stepW / 2;   // x of step 3 center
const repairCx = startX + 3 * (stepW + gap) + stepW / 2;  // x of step 4 center
els.push(ex.curveArrow(
  'fail_signal',
  evalsCx, stepY + stepH,
  repairCx, stepY + stepH,
  { lift: 80, color: PAL.accent, sw: 3, label: 'fail signal' }
));

// ── Build the scene file ──
const scene = ex.buildSceneFile(els, {
  backgroundColor: '#ffffff',
  source: 'aeon/excalidraw-diagram examples/aeon-self-heal',
});

// Emit pretty JSON on stdout
console.log(JSON.stringify(scene, null, 2));

#!/usr/bin/env node
//  validate.mjs — standalone validator for excalidraw-diagram output.
//
//  Usage:
//    node skills/excalidraw-diagram/scripts/validate.mjs <scene.excalidraw> [drawfile.drawfile]
//
//  Behavior:
//    1. Load the scene file (.excalidraw)
//    2. Optionally load the drawfile (.drawfile) to pull palette, canvas, constraints
//    3. Run validateDesignSystem() from references/render-helpers.mjs
//    4. Print structured JSON result to stdout
//    5. Exit 0 on pass, 1 on fail
//
//  The skill's Step 4 invokes this as the machine quality gate. The model
//  must read the JSON result and patch the listed violations until the
//  validator exits 0 — or abort with EXCALIDRAW_VALIDATION_FAILED.

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const HELPERS_PATH = resolve(__dirname, '..', 'references', 'render-helpers.mjs');

// ── CLI args ────────────────────────────────────────────────
const args = process.argv.slice(2);
if (args.length < 1 || args.includes('--help') || args.includes('-h')) {
  console.error('Usage: validate.mjs <scene.excalidraw> [drawfile.drawfile]');
  console.error('');
  console.error('Exit codes:');
  console.error('  0 — ok (no violations)');
  console.error('  1 — violations found (see stdout JSON)');
  console.error('  2 — usage error or file not found');
  process.exit(2);
}
const scenePath = resolve(args[0]);
const drawfilePath = args[1] ? resolve(args[1]) : null;

if (!existsSync(scenePath)) {
  console.error(`scene file not found: ${scenePath}`);
  process.exit(2);
}

// ── Load scene ──────────────────────────────────────────────
let scene;
try {
  scene = JSON.parse(readFileSync(scenePath, 'utf8'));
} catch (e) {
  console.error(JSON.stringify({
    ok: false,
    violations: [{
      element_id: '<scene>',
      rule: 'invalid_json',
      expected: 'parseable .excalidraw v2',
      actual: e.message,
      fix_hint: 'check JSON syntax of scene file',
    }],
  }, null, 2));
  process.exit(1);
}
if (scene.type !== 'excalidraw' || scene.version !== 2) {
  console.error(JSON.stringify({
    ok: false,
    violations: [{
      element_id: '<scene>',
      rule: 'invalid_format',
      expected: 'type=excalidraw, version=2',
      actual: `type=${scene.type}, version=${scene.version}`,
      fix_hint: 'wrap elements with buildSceneFile() from render-helpers.mjs',
    }],
  }, null, 2));
  process.exit(1);
}

// ── Parse drawfile (best-effort YAML frontmatter + body) ────
// We extract: palette, canvas, constraints. Body sections are ignored
// here; they're for the model's planning, not the validator's checks.
function parseDrawfile(path) {
  if (!path) return {};
  if (!existsSync(path)) {
    console.error(`drawfile not found (continuing without): ${path}`);
    return {};
  }
  const raw = readFileSync(path, 'utf8');
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return {};
  const frontmatter = m[1];

  // Tiny YAML-ish parser: handles top-level scalars, `<key>: <val>`,
  // and `<key>:\n  <subkey>: <val>` nesting (constraints, sources).
  // Not a full YAML implementation — drawfile-spec.md keeps the format
  // simple enough that this is sufficient.
  const result = {};
  const lines = frontmatter.split('\n');
  let currentKey = null;
  let currentVal = null;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line) continue;

    // Top-level "key: value" OR "key:" (nested object follows)
    const topMatch = line.match(/^([a-z_][a-z0-9_]*): ?(.*)$/i);
    if (topMatch) {
      const [, key, val] = topMatch;
      if (val === '' || val === undefined) {
        // Nested object/list
        currentKey = key;
        currentVal = {};
        result[key] = currentVal;
      } else {
        // Scalar — strip quotes, parse numbers/bools
        let v = val.trim();
        if (/^["'].*["']$/.test(v)) v = v.slice(1, -1);
        else if (/^-?\d+$/.test(v)) v = parseInt(v, 10);
        else if (/^-?\d+\.\d+$/.test(v)) v = parseFloat(v);
        else if (v === 'true') v = true;
        else if (v === 'false') v = false;
        result[key] = v;
        currentKey = null;
      }
      continue;
    }

    // Nested "  key: value" under an open object
    if (currentKey && /^  ([a-z_][a-z0-9_]*): ?(.*)$/i.test(line)) {
      const [, k, val] = line.match(/^  ([a-z_][a-z0-9_]*): ?(.*)$/i);
      let v = (val ?? '').trim();
      if (/^\[.*\]$/.test(v)) {
        // Inline list, e.g. forbidden_patterns: [P8, P9]
        v = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
      } else {
        if (/^["'].*["']$/.test(v)) v = v.slice(1, -1);
        else if (/^-?\d+$/.test(v)) v = parseInt(v, 10);
        else if (/^-?\d+\.\d+$/.test(v)) v = parseFloat(v);
        else if (v === 'true') v = true;
        else if (v === 'false') v = false;
      }
      currentVal[k] = v;
      continue;
    }

    // Nested list item "  - thing"
    if (currentKey && /^  - (.*)$/.test(line)) {
      const v = line.match(/^  - (.*)$/)[1].trim();
      if (!Array.isArray(currentVal) && Object.keys(currentVal).length === 0) {
        // Convert empty object to array
        result[currentKey] = [];
        currentVal = result[currentKey];
      }
      if (Array.isArray(currentVal)) currentVal.push(v);
      continue;
    }
  }
  return result;
}

const drawfile = parseDrawfile(drawfilePath);

// ── Resolve palette from drawfile ───────────────────────────
const helpers = await import(HELPERS_PATH);
let palette;
if (drawfile.palette && helpers.PALETTES[drawfile.palette]) {
  palette = helpers.PALETTES[drawfile.palette];
} else {
  // Infer from scene: find the non-neutral, non-black hex
  const distinctHexes = new Set();
  scene.elements.forEach(e => {
    if (e.strokeColor) distinctHexes.add(e.strokeColor);
    if (e.backgroundColor) distinctHexes.add(e.backgroundColor);
  });
  const N = helpers.neutrals;
  const nonNeutral = [...distinctHexes].filter(h =>
    h !== N.ink && h !== N.bg && h !== N.fill && h !== N.muted && h !== N.none
  );
  // Find a matching palette by accent
  palette = Object.values(helpers.PALETTES).find(p =>
    nonNeutral.includes(p.accent) || nonNeutral.includes(p.lightTint)
  );
  if (!palette) {
    palette = helpers.PALETTES.modernTeal; // last-resort default
  }
}

// ── Resolve canvas from drawfile (or scene appState dims if present) ──
let canvas = null;
if (drawfile.canvas && /^\d+x\d+$/.test(drawfile.canvas)) {
  const [w, h] = drawfile.canvas.split('x').map(Number);
  canvas = { w, h };
}
// If no canvas in drawfile, infer from element bounds + a small buffer
if (!canvas) {
  const xs = scene.elements.flatMap(e => [e.x ?? 0, (e.x ?? 0) + (e.width ?? 0)]);
  const ys = scene.elements.flatMap(e => [e.y ?? 0, (e.y ?? 0) + (e.height ?? 0)]);
  canvas = {
    w: Math.max(...xs, 0) + 80,
    h: Math.max(...ys, 0) + 80,
  };
}

// ── Run validator ───────────────────────────────────────────
const result = helpers.validateDesignSystem(scene.elements, palette, {
  constraints: drawfile.constraints ?? {},
  canvas,
});

// Augment summary with context
result.summary = {
  ...result.summary,
  palette: palette.name,
  accent: palette.accent,
  canvas,
  scene_path: scenePath,
  drawfile_path: drawfilePath,
};

console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);

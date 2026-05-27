# Changelog

All notable changes to the `excalidraw-diagram` Aeon skill.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

(nothing yet)

## [0.1.0] — 2026-05-28

Initial release. The skill is drawfile-driven, machine-validated, and ships with a canonical exemplar.

### Skill

- **Drawfile input format** — operators write `drawfiles/<slug>.drawfile` with YAML frontmatter (`slug`, `diagram_type`, `palette`, `canvas`, `audience`, `font`, `style_ref`, `constraints`, `sources`) and a markdown body (Subject, What to show, Context, Emphasis, Notes). One input mode, no fallbacks — if the drawfile doesn't exist the skill aborts with a scaffold hint.
- **Six-palette hardcoded design system** — Modern Teal (default), Tech Sky, Creative Violet, Growth Emerald, Energetic Amber, Elegant Rose. Strict two-color rule: black `#1e1e1e` + ONE accent + neutrals.
- **60-30-10 distribution rule** enforced by validator.
- **Universal element defaults** — `roughness: 1`, `roundness: { type: 3 }`, `strokeWidth: 2` (3 on focal). Grid-snapped coordinates (multiples of 20; prefer 40 / 60).
- **Typography spec** — title 32-40, headers 24-28, body 18-20, notes 14-16; `fontFamily: 1` (Virgil) default.
- **31 diagram types** (A1..J2) cataloged with element-cost ranges.
- **11 composable visual patterns** (P1..P11) with declared element costs and a budget worked example.

### Machine validator

- `scripts/validate.mjs` — standalone CLI, exits 0 on pass / 1 on violation, prints structured JSON for the agent to read and patch element-by-element.
- `validateDesignSystem()` returns `{ ok, violations: [{ element_id, rule, expected, actual, fix_hint }], summary }`.
- Composition checks: `max_elements`, `max_title_chars`, `max_distinct_fontsizes`, `min_whitespace_margin`, `required_focal` substring matching, `focal_count` (must be 1-2), text truncation per element.
- Per-element checks: stroke color, fill color, text background, roughness, roundness, strokeWidth, grid snap.

### Helper-driven generation

- `references/render-helpers.mjs` exports 6 `PALETTES`, primitives (`rect`, `ellipse`, `diamond`, `text`, `line`, `arrow`, `boundArrow`, `curveArrow`, `elbowArrow`), pattern factories (`lane`, `subCard`, `functionEntry`, `actionButton`, `pill`, `msgArrows`, `fanOutArrow`, `fileCard`, `flowStep`, `sectionHeader`), the scene wrapper `buildSceneFile()`, and the validator itself.
- `rect`, `ellipse`, `diamond` throw on non-grid-snapped inputs (descriptive error with snap hint).
- Skill Step 3 mandates writing `scripts/generate-<slug>.mjs` — authoring raw JSON is not supported.

### Tooling

- `scaffold-drawfile` — CLI that drops `drawfiles/<slug>.drawfile` with the new structured-constraints schema pre-filled.
- Inline invocation contract — other Aeon skills can write `.outputs/excalidraw-brief.md` and inline-invoke this skill, then read `.outputs/excalidraw-result.json`.

### Canonical exemplar

- `examples/aeon-self-heal.drawfile` + `examples/aeon-self-heal.generate.mjs` + `examples/aeon-self-heal.excalidraw` — a known-good triple. The `.excalidraw` is produced by running the script and passes `scripts/validate.mjs` with zero violations (16 elements, 4 hexes, 1 focal). CI runs this exemplar end-to-end on every push to catch regressions.

### Frontend rendering

- `FRONTEND-RENDERING-SPEC.md` — handoff doc for any frontend rendering the skill's `.excalidraw` output. Covers React component path (`@excalidraw/excalidraw`), server-side SVG (`exportToSvg`), server-side PNG (`exportToBlob` / `exportToCanvas`), iframe embed, and the gotchas (`textAlign` survival, font-family integer, REST-style arrow bindings, `convertToExcalidrawElements` requirement).

### Migrated from

- Previously hosted at `github.com/aeonbook/excalidraw`. This repo is the canonical home going forward.

[Unreleased]: https://github.com/aeonbook/aeon-excalidraw-diagram/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/aeonbook/aeon-excalidraw-diagram/releases/tag/v0.1.0

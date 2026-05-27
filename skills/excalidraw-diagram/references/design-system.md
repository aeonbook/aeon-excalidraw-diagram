# Excalidraw Design System — World-Class Beautiful Diagrams

**THIS IS HARDCODED.** Every diagram the skill produces follows these rules. There are no exceptions, no "if the spec says otherwise." The quality gate in `SKILL.md` rejects any output that violates this file.

---

## 1. Core philosophy (never break)

- **Diagrams are visual arguments, not displays.** The structure must make the meaning obvious at a glance — hierarchy, flow, and grouping all carry semantic weight.
- **Embrace Excalidraw's hand-drawn charm — but polished and professional.** `roughness: 1` is the default. No CAD-clean (`0`), no overly sketchy (`2`).
- **Strict two-color system.** Black (`#1e1e1e`) for ALL structure, text, and strokes. Exactly ONE accent color (chosen from the 6 palettes below) for emphasis. White / neutral light gray for backgrounds and secondary fills. **Nothing else.** Not a single extra hex code.
- **Less is more.** Ample whitespace. Perfect alignment. Minimal elements.
- **Black-and-white test.** The diagram must still read clearly if you stripped all color. Hierarchy comes from size and position first, color second.

---

## 2. The six palettes (pick exactly one per diagram)

Every diagram uses **black + ONE accent + neutrals**. Pick the accent based on the subject's mood:

| Palette | Mood | Accent | Light tint |
|---|---|---|---|
| **Modern Teal** *(default)* | calm, tech, professional | `#14b8a6` | `#ccfbf1` |
| **Tech Sky** | innovation, digital, clean | `#0ea5e9` | `#e0f2fe` |
| **Creative Violet** | AI, creative, futuristic | `#a855f7` | `#f3e8ff` |
| **Growth Emerald** | success, nature, positive | `#10b981` | `#d1fae5` |
| **Energetic Amber** | action, energy, marketing | `#f59e0b` | `#fefce8` |
| **Elegant Rose** | bold, modern, human-centered | `#ec4899` | `#fce7f3` |

### The neutrals (same across every palette)

| Use | Color |
|---|---|
| All strokes | `#1e1e1e` (black) |
| All text | `#1e1e1e` (black) |
| Canvas background | `#ffffff` (white, implicit) |
| Neutral light fill | `#f8fafc` (slate-50) |
| Muted secondary text | `#64748b` (slate-500) — use sparingly for small annotations |
| Transparent | `transparent` — for stroke-only shapes |

### Picking a palette

If the drawfile sets `palette: <name>`, use that. Otherwise pick based on subject:

| Subject keywords | Palette |
|---|---|
| infrastructure, backend, API, architecture, system, service, platform | Modern Teal |
| frontend, UI, web, mobile, cloud, network | Tech Sky |
| AI, ML, agent, LLM, creative, design, content | Creative Violet |
| growth, success, business, metrics, finance, win | Growth Emerald |
| marketing, launch, campaign, energy, hot, urgent | Energetic Amber |
| user, customer, journey, brand, personal, emotion | Elegant Rose |

When in doubt: **Modern Teal**.

---

## 3. The 60-30-10 color usage rule

Every diagram MUST follow this distribution by surface area:

- **60% — whitespace + neutral fills.** Empty canvas, `#f8fafc` washes, transparent containers.
- **30% — primary accent.** Light tint fills on main containers, solid accent on key-emphasis elements, accent-colored arrows.
- **10% — black.** All strokes and text together.

If a diagram has 5 lanes all filled with solid accent color, it's wrong. The accent should anchor the eye to the **most important** 1–2 visual groups; everything else uses neutral fills or transparent.

---

## 4. Element styling — applied to EVERY element

### Universal defaults

```jsonc
{
  "strokeColor": "#1e1e1e",
  "strokeWidth": 2,              // 3 only for top-level title containers
  "strokeStyle": "solid",
  "roughness": 1,                // hand-drawn but polished
  "opacity": 100,
  "fillStyle": "solid",          // "hachure" allowed only on secondary elements for texture
  "roundness": { "type": 3 }     // soft modern rounded corners — used on EVERY shape except where sharp is semantic (e.g. diamonds keep their geometry)
}
```

### Rectangles (containers, processes — the workhorse)

- Stroke: black
- Fill: light tint of accent (`palette.lightTint`) for primary containers; `#f8fafc` for secondary; `transparent` for stroke-only emphasis
- Rounded corners always (`roundness: { type: 3 }`)

### Ellipses (entities, start/end nodes)

- Same as rectangles, plus: use for soft / friendly nodes
- Often paired with arrows as start or end of a flow

### Diamonds (decisions)

- Use ONLY for true decision nodes in flowcharts (semantically necessary)
- Never for visual variety

### Arrows

- Stroke: primary accent (preferred) OR black (when the arrow is structural rather than directional emphasis)
- `strokeWidth: 2` (most arrows) or `3` (the one or two "main" arrows in the diagram)
- `endArrowhead: "triangle"` or `"arrow"` (pick one and stick to it across the diagram — never mix in one scene)
- Always **bound** when both endpoints are shapes — `start: { id }`, `end: { id }`. This lets the renderer route from edge to edge.

### Text (this is what makes diagrams beautiful)

| Tier | Use | fontSize | fontFamily | textAlign |
|---|---|---:|---:|---|
| Title | Top-of-canvas main heading | 32–40 | 1 (Virgil) | center |
| Section header | Mid-canvas group titles | 24–28 | 1 (Virgil) | center or left |
| Body label | Inside containers, on cards | 18–20 | 1 (Virgil) **default** or 2 (Helvetica) for text-heavy | center inside shapes, left in lists |
| Small notes | Annotations, captions | 14–16 | 1 (Virgil) | left or center |

- **All text strokeColor is `#1e1e1e`**, no exceptions. (Even text on accent-filled buttons stays black — accent fills are designed for sufficient black-text contrast.)
- **All text `backgroundColor: "transparent"`**, no exceptions.
- `verticalAlign: "middle"` when text is inside a shape; `"top"` for standalone titles/captions.
- Bound labels (`label.text` on a shape) are auto-centered — prefer these for shape labels.

---

## 5. Layout & composition rules

### Invisible grid

- **For shapes** (rectangle, ellipse, diamond, line): all `x` and `y` values must be **multiples of 40** (preferred) or **60** (for larger canvases). No `x: 137`. No `y: 213`. Snap to the grid.
- **For shapes**: all `width` and `height` multiples of 20.
- **For text elements**: the `x` value is computed by the `text()` helper from the centering math (text width is measured, then centered inside its parent region) — it is NOT grid-snapped, and that's correct. The visual grid you care about is the structural one, defined by the shapes. Text floats inside that grid as needed.

### Starting position

- Title at approximately `(100, 80)` for a 1200-wide canvas, or `(120, 100)` for 1400-wide.
- Body content begins at `y = 180+` to leave breathing room below the title.

### Spacing

| Between | Minimum |
|---|---|
| Related elements (in same group) | 40px |
| Major sections | 80px+ |
| Lane / container inner padding | 40px |
| Text from container border | 20px |

### Whitespace

- The diagram should occupy **roughly the middle 60–80%** of the canvas. Margins of 80–120px on all sides.
- If your output feels "full" you have too much. Delete elements.

### Hierarchy

The eye should land on the most important element first. Achieve this via, in order:

1. **Size** — biggest element = most important
2. **Position** — top-center or rule-of-thirds focal point
3. **Color** — solid accent fill vs. light tint vs. transparent
4. **Surrounding whitespace** — generous margin around the focal point amplifies it

### Grouping

- Use proximity (closer = more related) FIRST
- Use light container rectangles (light tint fill, black stroke) when proximity isn't enough
- Avoid nesting more than 2 levels deep

### Balance

- **Symmetrical layouts** for formal, system-architecture, comparison diagrams
- **Asymmetrical with off-center focal point (rule of thirds)** for dynamic, narrative, marketing diagrams

---

## 6. Hierarchy rules

| Tier | Property | Example |
|---|---|---|
| **Title** | Largest text (32–40px), centered top, black | "PAYMENT ARCHITECTURE" |
| **Primary elements** | Biggest shapes, solid accent fill or light tint with thick (3px) stroke | The main service container |
| **Secondary elements** | Smaller shapes, `#f8fafc` neutral fill, normal (2px) stroke | Supporting cards |
| **Tertiary / annotations** | Smallest text (14–16px), often `#64748b` muted | Footnotes, timestamps |

The diagram should be readable in three tiers of attention: a 2-second glance grasps the title + primary element; a 10-second look reads the secondary structure; a careful read picks up annotations.

---

## 7. Diagram-type-specific tips

(Apply WITHIN the design system, not on top of it. Every type still follows the 2-color rule + 60-30-10 + grid.)

- **Flowcharts.** Clear directional arrows in accent color. Boxes all same width for steady rhythm.
- **Mindmaps.** Central idea = largest shape, solid accent fill. Branches radiating outward — all arrows in accent. Leaf nodes in light tint or neutral.
- **Architecture / system diagrams.** Layered containers. Service boxes in light tint accent; the focal service in solid accent. Connections in black (structural) or accent (emphasis).
- **UI mockups / wireframes.** Light neutral fills (`#f8fafc`), black strokes, minimal text. No accent unless calling out one specific UI element.
- **Infographics.** One focal visual (solid accent) + supporting text. Aggressive whitespace.
- **Numbered flows.** All steps in light tint, identical size; the CURRENT or HIGHLIGHTED step in solid accent. Numbers in black.

---

## 8. Drawing order (matters)

Excalidraw renders elements in array order — later = on top. Emit in this sequence:

1. **Background zones** — large rectangles with `transparent` or `#f8fafc` fill
2. **Primary containers** — solid accent or light tint
3. **Sub-containers** — neutral fills
4. **Arrows** — drawn over containers (renderer respects this)
5. **Text** — drawn last, on top of everything

If you reverse this, arrows and text get hidden behind shape fills.

---

## 9. Self-check before finalizing

Walk through this list mentally. **Every answer must be "yes."**

- [ ] Exactly one accent color used? (Count distinct non-black, non-white, non-`#f8fafc`, non-`#64748b` hexes in the elements array — must be ≤ 2 (the accent and its light tint).)
- [ ] All strokes `#1e1e1e`?
- [ ] All text `strokeColor: "#1e1e1e"` and `backgroundColor: "transparent"`?
- [ ] All shapes `roundness: { type: 3 }` (or null for diamonds)?
- [ ] All shapes `roughness: 1`?
- [ ] All `x`, `y` multiples of 40 or 60? All `width`, `height` multiples of 20?
- [ ] Title fontSize 32–40, body labels 18–20, small notes 14–16?
- [ ] Whitespace margin ≥ 80px on each side of the canvas?
- [ ] Spacing between related elements ≥ 40px?
- [ ] One element is unambiguously the focal point (biggest + most colorful + best positioned)?
- [ ] Black-and-white test: if the accent disappeared, would hierarchy still be clear from size + position?
- [ ] 60-30-10: roughly 60% whitespace + neutrals, 30% accent surface area, 10% black?

If any answer is no, fix before emitting the file.

---

## 10. Anti-patterns — never do these

- Using more than one accent color
- Coloring arrows differently per destination (the multi-hue fan-out from old design systems)
- Mixing `roundness: null` shapes with `roundness: { type: 3 }` shapes in the same diagram
- Using `roughness: 0` or `roughness: 2` without an explicit drawfile override
- Text on solid-accent shape with a non-black `strokeColor`
- `fillStyle: "hachure"` on primary elements (only OK on small secondary ones for texture)
- `strokeWidth: 1` (too thin to read) or `> 3` (too aggressive)
- Sub-pixel coordinates (e.g. `x: 100.5`)
- More than 5 distinct fontSizes in one diagram
- Crowding — if the diagram feels "full," delete elements

---

## Reference: palette codes for `render-helpers.mjs`

The helpers export a `PALETTES` object keyed by palette name. Always reference it; never hardcode hexes in your generated elements.

```js
import { PALETTES, neutrals } from './render-helpers.mjs';
const P = PALETTES.modernTeal;   // or techSky, creativeViolet, growthEmerald, energeticAmber, elegantRose
// P.accent       → "#14b8a6"
// P.lightTint    → "#ccfbf1"
// neutrals.ink   → "#1e1e1e"
// neutrals.bg    → "#ffffff"
// neutrals.fill  → "#f8fafc"
// neutrals.muted → "#64748b"
```

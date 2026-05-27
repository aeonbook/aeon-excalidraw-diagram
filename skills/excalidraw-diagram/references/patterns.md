# Composable Visual Patterns

These 11 patterns are the building blocks. Every diagram in `catalog.md` is some combination of them. All patterns conform to the **two-color rule** from `design-system.md`: black strokes/text, one accent color (per-diagram), neutrals for everything else.

If you find yourself coloring two patterns with two different hues — stop. That's an anti-pattern.

## Element-count budgeting (read before generating)

Each pattern below declares its element cost in an **Elements:** line near its heading. Before generating any JSON, total the costs of your composition and check the result against your drawfile's `max_elements` constraint. If your composition exceeds the budget, drop a section or raise the constraint — do not start emitting elements and hope to trim later.

Quick reference table (full details in each pattern's section):

| Pattern | Element cost |
|---|---|
| P1 lane | 2 per lane (rect + title text) |
| P2 sub-card | 1 per sub-card (rect with bound label) |
| P3 function entry | 2 per entry (method + description) |
| P4 action button | 2 per button (rect + label text) |
| P5 pill | 2 per pill (rect + label text) |
| P6 imports footer | 1 (text) |
| P7 inter-component arrows | 3 per bidirectional pair (2 arrows + label) |
| P8 fan-out | N (one arrow per spoke) |
| P9 uniform card | 3 per card (rect + title + subtitle) |
| P10 numbered flow | 2N + (N-1) for N steps |
| P11 section header | 1 (text) |

Example budget math for an A1 lane architecture:

```
3 lanes (P1):              3 × 2 =  6
9 sub-cards (P2, bound):   9 × 1 =  9
3 function entries (P3):   3 × 2 =  6
1 action button (P4):              2
1 P11 section header:              1
4-card file row (P9):      4 × 3 = 12
2 P11 section headers:             2
5-step flow strip (P10):   5×2 + 4 = 14
                          ──────────
                            TOTAL: 52
```

A `max_elements: 40` constraint with this composition would fail at planning. Drop the function entries (-6) and the action button (-2) → 44, still over. Drop the file row (-12) → 32, passes. Make the choice deliberately, in Step 2, before generation.

---

## P1 — Lane (outer container with title)

**Elements: 2 per lane** (1 rect container + 1 standalone title text). Plus the cost of any nested patterns inside.

A bordered rectangle grouping related elements. **Only the focal lane uses the accent**; secondary lanes use neutral fill or transparent.

```
┌─────────────────────────┐  stroke: #1e1e1e (always)
│  LANE NAME              │  fill: palette.lightTint (focal) | #f8fafc (secondary) | transparent
│  ───────────────────    │  title: black, fontFamily 1 (Virgil), 20-24px, top-left padded 20px
│                         │
│  ┌─────────────────┐    │  inner padding ≥40px
│  │  inner content  │    │
│  └─────────────────┘    │
└─────────────────────────┘
```

**Recipe:**
- Outer rect: `strokeColor: '#1e1e1e'`, `strokeWidth: 2` (3 for the focal lane), `roundness: { type: 3 }`, `roughness: 1`
- Fill rule: ONE lane is the focal point → `palette.lightTint`. Others → `#f8fafc` or `transparent`
- Title text: black, fontFamily 1, fontSize 20-24, `align: 'left'`, `pad: 20`, positioned at `y + 16`

**Helper:** `lane(p, x, y, w, h, focal, title)` — `focal: true` uses light tint, `false` uses neutral

---

## P2 — Sub-card (card inside a lane)

**Elements: 1 per sub-card** (1 rect — use a bound `label.text` for the title to avoid adding a standalone text element). With explicit title + subtitle text instead of a bound label: 3 per sub-card.

A smaller bordered rectangle nested inside a lane. Sub-cards are almost always neutral-filled, so the lane's color reads clearly behind them.

```
┌─────────────────────────┐  outer lane (light tint or neutral)
│                         │
│ ┌─────────────────────┐ │  inner sub-card:
│ │ filename.js         │ │    stroke: black, fill: #ffffff (preferred) or transparent
│ │ Subtitle / role     │ │    strokeWidth: 2, roundness: { type: 3 }
│ │                     │ │
│ │ method() ── desc    │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

**Recipe:**
- Stroke: black; fill: `#ffffff` or `transparent`
- Title (filename, header): fontFamily 1 (Virgil) 18-20px OR fontFamily 3 (Cascadia) when displaying code/filenames specifically
- Subtitle: fontFamily 1, 12-14px, color `#64748b` (muted neutral)

**Helper:** `subCard(p, x, y, w, h, { id?, fill? })`

---

## P3 — Function list (method + description)

**Elements: 2 per entry** (method line + description line, both text). N entries = 2N elements.

Used inside a sub-card to show operations with one-line descriptions. All text black.

```
fetchUserProfile()                  ← Cascadia (fontFamily 3) 14-16px, BLACK
  id, email, role, created_at       ← Virgil (fontFamily 1) 12-14px, muted #64748b, indented 20px

validateSession()
  decode JWT, check expiry, refresh
```

**Recipe:**
- Method line: fontFamily 3 (Cascadia), fontSize 14-16, color `#1e1e1e`
- Description line: fontFamily 1 (Virgil), fontSize 12-14, color `#64748b`, indented 20px
- Vertical step between entries: 40-48px

**Helper:** `functionEntry(p, x, y, w, method, desc)` — returns 2 text elements at the right offsets.

---

## P4 — Action button (solid accent fill)

**Elements: 2 per button** (1 rect + 1 standalone text label).

Used to mark a CTA, focal action, or primary affordance. Solid accent fill anchors the eye.

```
┌──────────────────────────┐
│  Save Changes            │   stroke: black, fill: palette.accent (SOLID), text: BLACK
└──────────────────────────┘
```

**Recipe:**
- Rectangle: `strokeColor: '#1e1e1e'`, `strokeWidth: 2`, `backgroundColor: palette.accent`, `fillStyle: 'solid'`, `roundness: { type: 3 }`, `roughness: 1`
- Label: **standalone text** (NOT bound label — bound labels can't override text color cleanly), `color: '#1e1e1e'` (black on accent — the accents are tuned to read black-text legibly), centered via the `text()` helper

**Use sparingly.** Action buttons should be the 1-2 most attention-grabbing elements in a diagram.

**Helper:** `actionButton(p, x, y, w, h, palette, label)`

---

## P5 — Pill button grid

**Elements: 2 per pill** (1 rect + 1 standalone text label). N pills = 2N elements.

Small bordered pills, arranged in a grid. Used for tab-style navigation or category chips. All pills use the SAME light tint fill — no color-encoded categorization.

```
┌─────────────┐  ┌─────────────┐
│  Overview   │  │  Settings   │
└─────────────┘  └─────────────┘
┌─────────────┐  ┌─────────────┐
│  Users      │  │  Billing    │
└─────────────┘  └─────────────┘
```

**Recipe:**
- Each pill: ~140×36, `roundness: { type: 3 }`, `strokeWidth: 2`, black stroke, light tint fill (`palette.lightTint`)
- Grid spacing: 16-20px horizontal gap, 12-16px vertical gap (multiples of 4)
- Label: black, fontFamily 1, 13-14px, centered

**Helper:** `pill(p, x, y, w, h, palette, label)`

---

## P6 — Imports / metadata footer

**Elements: 1 per footer** (single text line).

A single line of monospace text at the bottom of a sub-card. Used for dependency lists, file paths, or metadata.

```
   imports: config.js, validators.js
```

**Recipe:**
- Standalone text, fontFamily 3 (Cascadia), fontSize 12-13, color `#64748b` (muted) or `#1e1e1e` (black, if emphasis)
- Positioned at the bottom of the sub-card, same x-indent as card body

No dedicated helper — emit directly via `text()`.

---

## P7 — Inter-component communication arrows

**Elements: 3 per bidirectional pair** (2 arrows + 1 standalone label between them). For a single-direction connection: 2 (1 arrow + 1 label) or 1 (just the arrow, no label).

Two-way (or one-way) connection between containers. Arrows in **accent color** when emphasizing the data flow, **black** when structural.

```
   ─────────►   "API call"
              
   ◄─────────   "response"
```

**Recipe:**
- Two parallel arrows (one each direction) stacked vertically with ~12px gap
- Arrow stroke: `palette.accent` (when this connection is part of the story) OR black (when it's just structure)
- `strokeWidth: 2` (or 3 for the focal arrow in the diagram)
- Label between them or above, fontFamily 1, 12-14px, black, centered

Bidirectional alternative: single arrow with both `startArrowhead: 'arrow'` and `endArrowhead: 'arrow'`.

**Helper:** `msgArrows(p, x1, x2, yCenter, accent, label)`

---

## P8 — Fan-out (1 source → N destinations)

**Elements: N per fan-out** (1 arrow per spoke). Does NOT include the source or destination shapes — those are P1/P2/P9 cost.

A hub-and-spoke or one-to-many connection. **All arrows in the same accent color** — no per-destination color coding. The pattern reads as one logical operation.

```
      ┌──── source ────┐
      └───┬─────┬──────┘
          │     │     │
          │     │     │   ← all arrows: palette.accent (or all black)
          │     │     │     same strokeWidth, same color, same arrowhead style
       ┌──────┐ ┌─────┐ ┌──────┐
       │  A   │ │  B  │ │  C   │   ← all destinations: same fill (neutral or light tint)
       └──────┘ └─────┘ └──────┘
```

**Recipe:**
- Source: solid accent or light tint, larger than destinations
- Destinations: same shape, size, fill (neutral or light tint) — uniformity says "these are peers"
- Arrows: ALL same color (accent), ALL same strokeWidth, ALL same arrowhead, optionally curved with `roundness: { type: 2 }` to splay nicely

**Helper:** `fanOutArrow(p, fromX, fromY, toX, toY, accent, lift)` — `lift` varies per arrow to splay them, but color is identical.

---

## P9 — Uniform card row (footer band)

**Elements: 3 per card** (1 rect + 1 title text + 1 subtitle text). N cards = 3N elements. If you skip the subtitle, 2 per card.

A row of identical-shape cards at the bottom of a diagram. Used for "supporting files," "config," "specs," or any peer group of N items.

```
┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐
│config.js│  │schema.js│  │.env     │  │README   │
│API keys │  │types    │  │secrets  │  │docs     │
└─────────┘  └─────────┘  └─────────┘  └─────────┘
```

**Recipe:**
- All cards identical width + height (typically 240×80 or 200×100)
- Black stroke, neutral fill (`#f8fafc`) — **never** accent. This row is supporting context, not focal.
- Title: fontFamily 3 (Cascadia) 14px, black, centered
- Subtitle: fontFamily 1 (Virgil) 12px, `#64748b`, centered
- Distribute evenly: `startX = (canvasW - (n * cardW + (n-1) * gap)) / 2`

**Helper:** `fileCard(p, x, y, w, h, title, subtitle)`

---

## P10 — Numbered flow strip

**Elements: 2 per step + (N-1) connector arrows** for N steps. A 5-step strip = 10 + 4 = 14 elements (without a section header).

Linear sequence of steps. **All steps in the same light tint** (uniform = peer steps); the CURRENT or FOCAL step (if any) in solid accent. Numbers in black.

```
┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐
│ 1.     │ →  │ 2.     │ →  │ 3.     │ →  │ 4.     │ →  │ 5.     │
│ ingest │    │ parse  │    │ enrich │    │ store  │    │ notify │
└────────┘    └────────┘    └────────┘    └────────┘    └────────┘
   (all light tint)              (solid accent if focal)
```

**Recipe:**
- 5-7 identical small rects (~200×80), `roundness: { type: 3 }`, `strokeWidth: 2`, black stroke
- Default fill: `palette.lightTint` for all steps (peer treatment)
- Optional: one focal step in solid accent (`palette.accent`) — the "current" or "important" step
- Number prefix bold ("1.", "2."), color black
- Arrows between steps: black, `strokeWidth: 2`, simple straight 2-point

**Helper:** `flowStep(p, x, y, w, h, palette, number, label, { focal?: false })`

---

## P11 — Section header

**Elements: 1 per header** (single text element).

A large, black, hand-drawn title used to break up sections within a larger diagram.

```
       PAYMENT ARCHITECTURE
       (Virgil, 28-32px, BLACK, roughness: 1)
```

**Recipe:**
- fontFamily 1 (Virgil)
- fontSize 24-32 for section headers, 32-40 for the main title
- strokeColor: `#1e1e1e` (always black — color in headers is an anti-pattern in this system)
- `roughness: 1` (text honors roughness and gets the hand-drawn warp)
- Centered or left-aligned depending on layout balance

**Helper:** `sectionHeader(p, x, y, w, str, fontSize)`

---

## Composing patterns into a full diagram

The `catalog.md` lists which patterns each diagram type uses. Example for A1 (lane architecture) in the new system:

```
PAYMENT ARCHITECTURE                       ← P11 main title, black, 36px
                                            
[ LANE 1: API ]  [ LANE 2: Service ]      ← 3× P1
                 [ LANE 3: Billing ]      
   (1 lane is FOCAL — light tint fill)
   (others are SECONDARY — neutral fill or transparent)
                                            
  └ [sub-card]   └ [sub-card]   └ [sub-card]   ← P2 inside each lane
  └ function list                              ← P3 inside sub-cards (when content fits)
  └ Save Changes (action btn)                  ← P4 (only on the focal lane)
                                            
  ↔ API call ↔                                ← P7 between lanes — accent OR black
                                            
SUPPORTING FILES                              ← P11 section header, black
[file] [file] [file] [file]                  ← P9 file row (uniform neutral)
                                            
DATA FLOW                                     ← P11 section header
[1.] → [2.] → [3.] → [4.] → [5.]            ← P10 numbered strip (all light tint)
```

Build order:
1. Background zones (`transparent` or `#f8fafc`)
2. P11 section headers (anchors for everything below)
3. P1 lanes
4. P2 sub-cards inside lanes
5. P3 function lists / body text
6. P4 action buttons / P5 pills (only on focal areas)
7. P7 inter-lane arrows
8. P8 fan-out arrows (when applicable)
9. P9 file row, P10 numbered flow at footer
10. Final pass: walk the self-check from `design-system.md` §9

---

## Anti-patterns for this system

- **Coloring each lane / step / destination differently.** Two-color rule prohibits.
- **Mixing `roundness: null` and `roundness: { type: 3 }`** in one diagram. Pick rounded for everything (default).
- **Using `roughness: 0` (CAD) or `roughness: 2` (very sketchy)** outside of explicit drawfile overrides. Default is `1`.
- **Going below 12px on body text.** Hand-drawn fonts blur at small sizes.
- **More than 1 focal element.** If three things are all in solid accent, none of them is the focal point anymore.
- **Sub-card fills darker than lane fills.** Sub-cards visually sit ON the lane — keep their fill same-or-lighter.
- **Solid accent on supporting elements (P9 file row, P10 peer steps).** Solid accent = focal use only.
- **Standalone text with `backgroundColor` other than `transparent`.** Creates ugly chips that flatten the layout.

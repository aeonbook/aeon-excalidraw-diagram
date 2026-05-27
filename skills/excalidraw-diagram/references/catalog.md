# Diagram Type Catalog

What you can build, indexed by slug. Each entry lists: **when** to use it, the **composition** (which patterns from `patterns.md` to combine), and a sensible **default canvas**.

**Color choice is NOT in this file.** Every diagram type follows the design system (`design-system.md`) — black + one accent + neutrals. The accent palette is picked from the drawfile's `palette:` field, or by the keyword picker in `design-system.md` §2 if none is set.

When `${var}` starts with a slug like `A1:` or `B3:`, use that recipe. When `${var}` is free-form, use the picker table at the bottom.

---

## A. System / Architecture

### A1 — Lane-based architecture
**When:** A system with 2-4 major subsystems that communicate.
**Composition:** P1 lanes × N → P2 sub-cards inside → P3 function lists → P7 inter-lane arrows → P9 file row → P10 numbered flow at bottom.
**Default canvas:** 1400×1000.
**Element cost:** ~35-55 elements.
**Example use cases:** Chrome extensions, micro-frontends, plugin architectures, modular monoliths.

### A2 — Tiered architecture (layered stack)
**When:** A system viewed in horizontal layers (presentation → business → data).
**Composition:** Full-width rectangles stacked vertically with down-arrows between layers. Each layer a different hue.
**Default canvas:** 1200×800.
**Element cost:** ~12-25 elements.

### A3 — Hub-and-spoke
**When:** A core service called by many clients.
**Composition:** Big center card (P2 sub-card style), N satellite cards around it, P8 fan-out arrows colored per-satellite.
**Default canvas:** 1200×900.
**Element cost:** ~15-30 elements.

### A4 — C4-style nested zoom
**When:** Standard architecture doc (Context / Container / Component).
**Composition:** Three-tier nested rectangles. Each tier uses successively saturated hues of the same color family. Legend in corner.
**Default canvas:** 1400×1000.
**Element cost:** ~15-25 elements.

### A5 — Pipeline / DAG
**When:** Data flow through stages with branching.
**Composition:** Left-to-right chain of P9-style uniform cards with branching curve arrows (P8) at forks. Annotate each edge with the data shape it carries.
**Default canvas:** 1400×675.
**Element cost:** ~18-30 elements.

---

## B. Process / Flow

### B1 — Numbered flow strip
**When:** Linear 3-7 step process or user journey.
**Composition:** P11 section header + P10 numbered strip below.
**Default canvas:** 1200×400.
**Element cost:** ~12-20 elements.

### B2 — Swimlane flowchart
**When:** Process crossing multiple actors/roles.
**Composition:** Horizontal swimlanes (long thin rectangles labeled on the left), step cards in the relevant lane, arrows across lanes.
**Default canvas:** 1400×800.
**Element cost:** ~25-40 elements.

### B3 — Decision tree
**When:** Branching logic, conditionals.
**Composition:** Diamond shapes for decisions, rectangles for outcomes. Edge labels "Yes"/"No". Top-to-bottom flow.
**Default canvas:** 1000×1200 (portrait).
**Element cost:** ~15-30 elements.

### B4 — State machine
**When:** Object lifecycle with transitions.
**Composition:** Ellipses for states, arrows for transitions with event labels. Double-bordered ellipse for initial/final states.
**Default canvas:** 1200×800.
**Element cost:** ~12-25 elements.

### B5 — Sequence diagram
**When:** Time-ordered message exchange between participants.
**Composition:** Participant rectangles across the top, vertical lifelines (`line` type) going down, horizontal arrows for messages. Dashed arrows for replies.
**Default canvas:** 1200×900.
**Element cost:** ~20-40 elements.

---

## C. Data

### C1 — ER diagram
**When:** Database schema, entity relationships.
**Composition:** Each entity a tall thin rectangle with a header band + attribute rows. Connections labeled "1..N", "0..1".
**Default canvas:** 1400×900.
**Element cost:** ~15-30 elements.

### C2 — Schema / record layout
**When:** API payload, message structure.
**Composition:** Vertical rectangle with rows for each field. Each row: name (mono) + type (gray) + description.
**Default canvas:** 800×1200 (portrait).
**Element cost:** ~25-45 elements.

### C3 — UML class diagram
**When:** OO inheritance / composition.
**Composition:** P2 sub-card with three horizontal compartments: class name, attributes, methods. Inheritance arrows have `endArrowhead: "triangle"`.
**Default canvas:** 1200×1000.
**Element cost:** ~20-40 elements.

---

## D. Comparison / Categorisation

### D1 — Side-by-side comparison
**When:** Comparing 2-4 options.
**Composition:** Identical-shape cards in a row (P9 file row, bigger). Color encoding to highlight winners.
**Default canvas:** 1400×675.
**Element cost:** ~8-20 elements.

### D2 — Quadrant chart (2×2 matrix)
**When:** Categorizing items along 2 axes.
**Composition:** Four equal-size rectangles in a 2×2 grid with a thicker cross-line through the middle. Axis labels at corners. Items as small ellipses inside quadrants.
**Default canvas:** 1000×1000.
**Element cost:** ~10-25 elements.

### D3 — Tier list / stack ranking
**When:** Ordered ranking with categories (S/A/B/C tiers).
**Composition:** Horizontal rows ("S tier", "A tier"…), items as rounded cards inside each row.
**Default canvas:** 1200×800.
**Element cost:** ~15-30 elements.

---

## E. Hierarchies

### E1 — Org chart / tree
**When:** Reporting structure, taxonomy.
**Composition:** Root card at top, child cards below connected by elbow arrows. Children at the same y-level use P9 uniform cards.
**Default canvas:** 1400×900.
**Element cost:** ~10-25 elements.

### E2 — Mindmap
**When:** Brainstorm / topic exploration.
**Composition:** Central ellipse (topic), branches radiating out as curve arrows to leaf cards. Each branch a different color. Virgil font throughout.
**Default canvas:** 1400×1000.
**Element cost:** ~15-30 elements.

---

## F. Quantitative

### F1 — Bar comparison
**When:** Comparing numeric values visually.
**Composition:** Solid-fill rectangles whose heights encode value, on a baseline. Big number label inside each bar. Category label below.
**Default canvas:** 1200×675.
**Element cost:** ~10-20 elements.

### F2 — Funnel
**When:** Conversion at each stage shrinks the population.
**Composition:** Stacked rectangles with decreasing width. Annotate each stage with count + drop-off %.
**Default canvas:** 900×1200 (portrait).
**Element cost:** ~8-15 elements.

### F3 — Proportion (stacked bar)
**When:** Showing proportions — Excalidraw has no arcs.
**Composition:** Stack of horizontal bars normalized to same width, each segment colored differently.
**Default canvas:** 1200×400.
**Element cost:** ~6-15 elements.

---

## G. Storytelling / Editorial

### G1 — Iceberg (visible vs hidden)
**When:** "What people see" vs "what they're missing".
**Composition:** Triangle above a waterline (long line), inverted larger triangle below. Labels above and below.
**Default canvas:** 1200×800.
**Element cost:** ~8-15 elements.

### G2 — Before / after split
**When:** Showing transformation.
**Composition:** Canvas vertically split by a centered line. Left: monotone gray current-state. Right: full-color target-state. Same elements mirrored.
**Default canvas:** 1400×675.
**Element cost:** ~15-30 elements.

### G3 — Signal vs noise (lighthouse)
**When:** Brand image, conclusion slide.
**Composition:** Scattered low-contrast "noise" words on dark canvas, beam (two converging lines + filled rectangle), crisp colored chips along the beam.
**Default canvas:** 1400×900.
**Element cost:** ~8-15 elements.

---

## H. UI / Mockup

### H1 — Wireframe
**When:** UI layout without committing to design.
**Composition:** Rectangle for the window frame, sub-rectangles for sections, lines for dividers. Stroke-only rectangles (transparent fill). Text annotations in gray.
**Default canvas:** 1200×900.
**Element cost:** ~12-25 elements.

### H2 — Terminal / dashboard mockup
**When:** Showing a CLI or dashboard.
**Composition:** Dark outer rect (`#0d1520`), 36px top "chrome" bar with three colored dots (red/orange/green). Inner 2×2 grid of sub-cards. Mono font throughout (fontFamily 3).
**Default canvas:** 1200×675.
**Element cost:** ~15-25 elements.

### H3 — Browser mockup
**When:** A webapp in context.
**Composition:** Outer frame + top bar with traffic-light dots + URL bar (white rounded rect with gray text). Content area below.
**Default canvas:** 1200×800.
**Element cost:** ~10-20 elements.

---

## I. Network / Topology

### I1 — Network diagram
**When:** Servers, routers, connections.
**Composition:** Mix of rectangles (services) and ellipses (clouds, external networks). Lines for physical connections, arrows for directional traffic.
**Default canvas:** 1400×900.
**Element cost:** ~15-35 elements.

### I2 — Deployment topology
**When:** Multi-region / multi-cluster.
**Composition:** Outer rounded rectangles for regions, inner rectangles for clusters, smaller rectangles for pods. Use the C4 nested-zoom recipe.
**Default canvas:** 1400×1000.
**Element cost:** ~15-30 elements.

---

## J. Editorial-Technical

### J1 — Whitepaper hero
**When:** Single image to anchor a paper section.
**Composition:** One bold metaphor (iceberg, lighthouse, scales). Heavy use of P11 sketched header. Minimal copy.
**Default canvas:** 1200×675.
**Element cost:** ~5-15 elements.

### J2 — Marketing one-pager
**When:** Single-image explainer of a product.
**Composition:** Title strap top, 3-4 lanes/pillars, footer tagline. Apply A1 recipe but lighter on technical detail.
**Default canvas:** 1400×1000.
**Element cost:** ~15-30 elements.

---

## Picker — what diagram for what request?

| If `${var}` says... | Default to slug |
|---|---|
| "show how X works" (vague) | **A1** |
| "how does a user X" / "user journey" | **B1** |
| "compare X vs Y" | **D1** (if 2-4 things) / **D2** (if along axes) |
| "data flow" / "pipeline" / "ETL" | **A5** |
| "system architecture" | **A1** (if subsystems) / **A2** (if layers) |
| "decision logic" / "if/else flow" | **B3** |
| "state machine" / "lifecycle" | **B4** |
| "API spec" / "data schema" | **C2** |
| "database schema" | **C1** |
| "class diagram" / "inheritance" | **C3** |
| "rank these" / "tier list" | **D3** |
| "org chart" / "team structure" | **E1** |
| "brainstorm" / "topics around X" | **E2** |
| "numbers/metrics comparison" | **F1** |
| "conversion funnel" | **F2** |
| "what users see vs don't" | **G1** |
| "before vs after" | **G2** |
| "UI wireframe" / "mockup" | **H1** / **H3** |
| "dashboard" / "terminal" | **H2** |
| "network topology" / "servers" | **I1** |
| "deployment" / "k8s cluster" | **I2** |
| "blog header" / "paper hero" | **J1** |
| "product one-pager" | **J2** |

**Ambiguity rule:** If two slugs both fit, prefer the one earlier in the alphabet (A > B > C…). A1 is the safest default for "show me how X works" with no further specificity.

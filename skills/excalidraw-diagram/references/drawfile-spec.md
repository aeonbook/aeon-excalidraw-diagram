# Drawfile Spec

A **drawfile** is a structured input the operator (or another agent) writes once to give the `excalidraw-diagram` skill rich context for a diagram. It replaces the "stuff everything into a one-line `var`" pattern with a proper machine + human readable contract.

When `var` matches a drawfile slug, the skill loads the file and uses every field. Without a drawfile, the skill falls back to inferring everything from the var string and `memory/`.

---

## Location & naming

Drawfiles live at the **root of the Aeon fork** that runs the skill, in a `drawfiles/` directory:

```
<aeon-fork-root>/
├── aeon.yml
├── skills/
├── memory/
└── drawfiles/
    ├── payment-arch.drawfile
    ├── auth-flow.drawfile
    └── self-healing-loop.drawfile
```

Filename = `<slug>.drawfile`. The slug is what the operator passes as `var` to dispatch the skill.

```bash
# Dispatch using a drawfile
gh workflow run aeon.yml \
  -f skill=excalidraw-diagram \
  -f var=payment-arch
# → loads drawfiles/payment-arch.drawfile
```

If `drawfiles/<var>.drawfile` does NOT exist, the skill treats `var` as a free-form spec (Mode A).

---

## File format

A drawfile is **YAML frontmatter + markdown body**. The frontmatter is the machine-readable config; the body is the human-readable context the AI absorbs.

```markdown
---
slug: payment-arch
diagram_type: A1                  # optional; picker runs if absent (see catalog.md)
palette: modernTeal               # optional; picker runs if absent (see design-system.md)
canvas: 1400x1000                 # optional; default depends on diagram_type
audience: engineering review      # optional; shapes label tone + commentary
font: virgil                      # optional; "virgil" (default) or "helvetica"
style_ref: articles/auth-arch-2026-05-20.md   # optional; match this prior diagram's look
constraints:
  max_elements: 28                # hard fail if exceeded
  max_title_chars: 38             # hard fail (longest text element's content length)
  max_distinct_fontsizes: 5       # hard fail
  min_whitespace_margin: 80       # px on every side of canvas
  required_focal: "Payment"       # focal shape's label must contain this string
  forbidden_patterns: [P8]        # named patterns to exclude (informational; not yet enforced by validator)
sources:
  - memory/topics/payment-arch.md
  - design/12-billing.md
---

# Subject

The payment service architecture for v4 launch — three core services plus the API gateway upstream.

# What to show

- 3 lanes: **Payment Service**, **Billing Service**, **Fraud Detection**
- Payment is the entry point from API Gateway
- Billing handles invoicing + retries (queue-backed)
- Fraud receives async events from Payment via a Kafka-style stream
- Each service exposes 2-4 named operations (function list in P3 style)

# Context

Payment Service is the system of record for all transactions. It validates the
incoming request, debits the user balance, and emits two events: one to Billing
(synchronous invoice creation) and one to Fraud (async scoring). Billing's queue
absorbs retries — important to show that the connection from Payment → Billing
is queue-backed not direct RPC.

Fraud scores the transaction and writes back a verdict to a shared decision
store. If high-risk, it can issue a clawback request to Payment.

# Emphasis

The single most important visual element: the Payment Service block. Make it
the focal point. Everything else supports it.
```

---

## Frontmatter schema

| Key | Type | Required? | Behavior if absent |
|---|---|---|---|
| `slug` | string | **yes** | Must match the filename (without `.drawfile`) |
| `diagram_type` | string (catalog slug A1..K8) | no | Skill picks via `catalog.md` picker table from body content |
| `palette` | string (one of: `modernTeal`, `techSky`, `creativeViolet`, `growthEmerald`, `energeticAmber`, `elegantRose`) | no | Skill picks via `design-system.md` keyword rules (defaults to `modernTeal`) |
| `canvas` | string `<W>x<H>` | no | Default per diagram type (see `catalog.md`) |
| `audience` | string | no | Defaults to neutral engineering tone |
| `font` | `virgil` \| `helvetica` | no | `virgil` |
| `style_ref` | string (path to prior article/diagram) | no | No style reference |
| `constraints` | object (see below) | no | Default budgets per design system |
| `sources` | list of file paths (relative to fork root) | no | No source files; skill uses only the drawfile body + MEMORY.md |

Unknown keys are tolerated but warned in the log.

### Constraints schema (structured — not free-form bullets)

| Key | Type | Default | What it does |
|---|---|---|---|
| `max_elements` | integer | (none) | Hard fail if total element count exceeds. Validator counts every element including bound labels. Cross-reference against pattern element costs in `patterns.md` when picking a budget. |
| `max_title_chars` | integer | (none) | Hard fail if the largest-fontSize text element's content exceeds this length. |
| `max_distinct_fontsizes` | integer | `5` | Hard fail if the scene uses more than this many distinct fontSize values. |
| `min_whitespace_margin` | integer | `80` | Hard fail if any shape lands closer than this many pixels from any canvas edge. Requires `canvas:` to be set. |
| `required_focal` | string | (none) | The focal shape (solid accent fill) must have a label containing this substring (case-insensitive). |
| `forbidden_patterns` | list of pattern slugs | (none) | Informational at this time — documented for the model to honor in planning. Validator does not currently enforce (patterns aren't tagged in element JSON). |

Constraints are **a contract**, not a wish list. Step 1 parses them; Step 4 (the machine validator) rejects on any violation; the skill aborts with `EXCALIDRAW_VALIDATION_FAILED` rather than shipping a non-compliant diagram.

### Picking element budgets

`max_elements` should be informed by the pattern composition you plan. Look up each pattern's element cost in `patterns.md` and total them. The skill's Step 2 does this math before generation — if your composition's cost exceeds `max_elements` you'll get an early-warning error and must either raise the budget or drop sections. Don't write `max_elements: 28` when your composition requires 44.

Rough budget guidance:

| Diagram size | `max_elements` |
|---|---|
| Slide-style hero (1-2 visual focal points) | 12-18 |
| Single-screen architecture (3-4 lanes, light annotations) | 25-35 |
| Detailed architecture (lanes + sub-cards + flow strip + file row) | 40-55 |
| Dense pitch-deck diagram (max content) | 55-75 |

If you need more than ~75 elements, the diagram is probably trying to say too much. Split into multiple drawfiles.

---

## Body sections

The body is markdown. The skill looks for these `#`-level headings (case-insensitive). Order doesn't matter; missing sections are fine.

| Heading | What it carries |
|---|---|
| `# Subject` | One-sentence summary of what the diagram is about. The agent uses this as the article title. |
| `# What to show` | The structural content. Lanes, services, steps, decisions, comparisons. Bullet lists are fine — the agent parses semantics, not literal layout. |
| `# Context` | Background paragraphs the agent needs to understand the system before drawing it. This is where you put domain knowledge that isn't visible in the structure. |
| `# Emphasis` | What's the focal point? What should the eye land on first? This drives the 60-30-10 accent placement. |
| `# Notes` (optional) | Anything else — known unknowns, things to omit, future-state vs current-state markers. |

Free prose. The agent ingests it the way it would ingest any context.

---

## Picker behavior (how `var` resolves to a drawfile)

In step 1 of `SKILL.md`, the skill resolves `var` like this:

```
1. If var is empty → EXCALIDRAW_NO_VAR, exit
2. If drawfiles/<var>.drawfile exists → Mode B: load drawfile
3. Else if var starts with a catalog slug like "A1: ..." → Mode A: catalog slug + subject
4. Else → Mode A: free-form spec; skill picks diagram type via picker table
```

Operators should prefer **Mode B** for any diagram more complex than a one-liner. Drawfiles are:

- **Reproducible** — re-running with the same drawfile gives a closely matched diagram
- **Diffable** — edit the drawfile in PR review, see what changes
- **Composable** — other skills can build drawfiles and inline-invoke this skill (see §"Inline invocation contract" in `SKILL.md`)

---

## Example: minimal drawfile

```markdown
---
slug: aeon-self-heal
diagram_type: A5
palette: growthEmerald
constraints:
  max_elements: 20
  max_title_chars: 32
  required_focal: "skill-repair"
---

# Subject
How Aeon self-heals when a skill starts failing.

# What to show
- Pipeline: heartbeat → skill-health → skill-evals → skill-repair → self-improve
- A "fail signal" loop back from skill-evals to skill-repair
- All boxes uniform size; heartbeat marked as the entry point

# Emphasis
The fail-signal loop — that's the "self-healing" part.
```

That's enough. The agent fills in defaults from `design-system.md`, picks coordinate layout, generates the elements array.

---

## Example: rich drawfile (for high-stakes diagrams)

```markdown
---
slug: westworld-host-stack
diagram_type: A4
palette: creativeViolet
canvas: 1400x1000
audience: investor pitch deck
font: helvetica
style_ref: articles/aeon-arch-2026-05-15.md
constraints:
  max_elements: 18              # busy deck slide
  max_title_chars: 30
  max_distinct_fontsizes: 4
  min_whitespace_margin: 100    # generous for pitch context
  required_focal: "Host"
sources:
  - design/03-hosts.md
  - design/04-glassbox.md
  - memory/topics/westworld-arch.md
---

# Subject
The Westworld host stack — soul, memory, skills, and the Aeon engine that runs them.

# What to show
- C4-style nested zoom: outer "Westworld" → middle "Host" → inner three components
- Inner: soul/ (identity), memory/ (state), skills/ (actions)
- Aeon engine as a separate block to the right, with arrows into all three inner components

# Context
The host stack is what makes a Westworld agent feel like a person rather than a
script. Soul defines voice and identity; memory persists state across runs; skills
are the discrete actions the host can take. Aeon is the runtime that loads soul,
reads memory, dispatches skills on schedule, and writes back to memory.

# Emphasis
The Host container, dead center, in solid accent. Everything else supports it.

# Notes
- Don't show Aeon's internal subcomponents (CLAUDE.md, aeon.yml, etc.) — too much for this audience
- Make it feel premium, not technical. This is a pitch slide.
```

The agent uses every field. Audience "investor pitch deck" + style_ref tells it to lean clean and dramatic, not dense. Constraints cap the element count. Sources point at where to read for the substantive understanding.

---

## Best practices when writing a drawfile

1. **Write the `# What to show` section as bullets, not prose.** The agent reads structural intent from list shapes.
2. **Use `# Emphasis` always.** Even one line. It anchors the 60-30-10 accent placement.
3. **Set `palette` explicitly** when the diagram has a fixed brand or context — don't leave it to the picker if you care.
4. **List `sources`** when the substance lives outside the drawfile. The agent reads them before drawing.
5. **Don't pre-spec coordinates.** If you find yourself writing "Payment at x=200, y=300" — stop. That's the agent's job. The drawfile expresses intent; the agent handles layout.
6. **Iterate.** First run probably won't be perfect. Open the rendered `.excalidraw`, refine the drawfile, re-dispatch. The drawfile is the source of truth for the diagram — keep it as the artifact, not the rendered output.

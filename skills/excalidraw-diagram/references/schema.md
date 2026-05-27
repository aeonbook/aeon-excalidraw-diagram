# Element JSON Schema

Every diagram is an array of element objects. Each object has a `type` and a set of fields determined by that type. Below is the **complete** field reference for the types we use.

## Universal fields (every element)

```jsonc
{
  "id": "unique_string",            // required, unique within the scene
  "type": "rectangle" | "ellipse" | "diamond" | "text" | "arrow" | "line" | "freedraw",
  "x": 100, "y": 200,               // top-left anchor in canvas px
  "width": 240, "height": 80,
  "angle": 0,                        // rotation in radians, usually 0
  "strokeColor": "#1971c2",
  "backgroundColor": "#a5d8ff",     // use "transparent" for stroke-only
  "fillStyle": "solid",             // "solid" | "hachure" | "cross-hatch" | "zigzag"
  "strokeWidth": 2,                 // 1 (thin) | 2 (standard) | 4 (thick)
  "strokeStyle": "solid",           // "solid" | "dashed" | "dotted"
  "roughness": 0,                   // 0 = sharp/CAD; 1 = subtle sketch; 2 = full hand-drawn
  "opacity": 100,                   // 0-100
  "roundness": { "type": 3 } | null, // 3 = rounded corners; null = sharp
  "groupIds": [],
  "locked": false
}
```

## Text element (`type: "text"`)

```jsonc
{
  /* universal fields, with backgroundColor: "transparent" */
  "text": "MY TITLE",
  "fontSize": 24,
  "fontFamily": 5,                   // INTEGER — see table below
  "textAlign": "center",             // "left" | "center" | "right"
  "verticalAlign": "top",            // "top" | "middle" | "bottom"
  "lineHeight": 1.25,
  "autoResize": true,
  "containerId": null                // if non-null, this text is bound to a parent shape
}
```

### Font family — integers only

| Code | Family | Use for |
|---:|---|---|
| 1 | Virgil | Hand-drawn section headers (P11 sketched header) |
| 2 | Helvetica | Sans body |
| 3 | Cascadia | Monospace — code, filenames, function names |
| 5 | Excalifont | **Default** body text |
| 6 | Nunito | Friendly headers |
| 7 | Lilita One | Display |
| 8 | Comic Shanns | Casual |

**Never pass `fontFamily` as a string.** Renderers silently fall back to default font (Virgil).

### Two ways to put text inside a shape

**(A) Bound label — preferred.** Add `label: { text: "..." }` to the shape itself. The renderer (via `convertToExcalidrawElements`) creates a child text element with `containerId` pointing back at the shape. Bound text is **auto-centered** (textAlign: center, verticalAlign: middle) and follows the shape when it moves.

```jsonc
{
  "id": "card_001",
  "type": "rectangle",
  "x": 100, "y": 100, "width": 240, "height": 80,
  "strokeColor": "#1971c2", "backgroundColor": "#a5d8ff",
  "label": { "text": "Auth Service" }
}
```

**(B) Standalone text — for titles, footnotes, overlays.** Use this for text that doesn't belong to a specific shape. You manage position + alignment manually. Use the `text()` helper in `render-helpers.mjs` — it physically positions the bounding box to compensate for left-flush rendering when `textAlign` happens to be stripped by an intermediate schema.

## Arrow element (`type: "arrow"`)

```jsonc
{
  /* universal fields */
  "points": [[0, 0], [100, 0]],     // relative to (x, y); first MUST be [0, 0]
  "startArrowhead": null,            // null | "arrow" | "dot" | "triangle"
  "endArrowhead": "arrow",
  "elbowed": false,                  // true = right-angle routing
  "roundness": { "type": 2 } | null, // type 2 = smooth curve through waypoints

  // Bound arrows — let the renderer route from edge to edge
  "start": { "id": "card_001" },
  "end":   { "id": "card_002" },

  // Optional label at midpoint
  "label": { "text": "calls" }
}
```

### Three arrow flavors

**Straight (2 points).** Simple A→B.
```jsonc
{ "points": [[0,0], [200,0]] }
```

**Curved (3+ points + roundness 2).** Arc around obstacles.
```jsonc
{ "points": [[0,0], [100,-40], [200,0]], "roundness": { "type": 2 } }
```

**Elbowed (4 points + elbowed:true).** Right-angle for cross-lane connections.
```jsonc
{ "points": [[0,0], [0,-50], [200,-50], [200,0]], "elbowed": true }
```

**Bound (start.id + end.id).** Always preferred when both endpoints are shapes. The renderer computes the geometry from the target shape's bounds.
```jsonc
{ "x": 0, "y": 0, "width": 100, "height": 0,
  "points": [[0,0], [100,0]],
  "start": { "id": "card_001" },
  "end":   { "id": "card_002" } }
```

### Wire format for bindings

The skill produces files for general consumers (excalidraw.com, React `<Excalidraw />`). Use the **REST-style** binding only:

```jsonc
"start": { "id": "card_001" },   // ✅ Correct
"end":   { "id": "card_002" }
```

NOT:
```jsonc
"startElementId": "card_001",     // ❌ MCP-only convention, don't use
"endElementId":   "card_002"
```

## Line element (`type: "line"`)

Same as arrow but no arrowheads (set both to `null`). Used for dividers, baselines, axes.

```jsonc
{
  "type": "line", "x": 0, "y": 0, "width": 200, "height": 0,
  "points": [[0,0], [200,0]],
  "strokeColor": "#495057", "strokeWidth": 1
}
```

## Shape elements

`rectangle`, `ellipse`, `diamond` — all use the same fields. Just change `type`.

```jsonc
{ "type": "rectangle", /* universal + optional label */ }
{ "type": "ellipse",   /* universal + optional label */ }
{ "type": "diamond",   /* universal + optional label — used for B3 decision tree */ }
```

## Top-level scene file (`.excalidraw` v2)

The skill writes this exact shape:

```jsonc
{
  "type": "excalidraw",
  "version": 2,
  "source": "aeon/excalidraw-diagram",
  "elements": [ /* the array above */ ],
  "appState": {
    "viewBackgroundColor": "#ffffff",   // or palette page color
    "gridSize": null
  },
  "files": {}                            // image attachments — usually empty
}
```

This is what excalidraw.com imports natively and what `@excalidraw/excalidraw` accepts as `initialData`.

## Field interaction gotchas

1. **Standalone text without explicit positioning** → renders flush-left if any intermediate layer strips `textAlign`. **Fix:** always use the `text()` helper, which positions the bounding box for you.

2. **`roundness: null` on a shape** → some converters complain. Either omit the key entirely (defaults to sharp) or set `{ "type": 3 }` for rounded.

3. **`opacity` on a background zone** → set to 10-25 if the zone is a colored wash behind content. At 100 it flattens everything.

4. **`backgroundColor: "white"` on text** → looks fine on a white page, but draws a small white rectangle behind the text on dark backgrounds. Use `"transparent"` unless you specifically want the chip effect.

5. **`groupIds`** → leave as `[]` unless you want a user-selectable group on the canvas. Doesn't affect rendering.

6. **`locked`** → set `true` on background zones if the file might be opened in edit mode and you don't want them accidentally moved.

7. **`autoResize: true`** on text → renderer adjusts width to fit text. If you want a fixed-width text block that wraps, set `false` and provide an explicit `width`.

## ID conventions

The renderer requires unique string ids per element. Use a stable prefix per logical group:

- Titles / headers: `title_001`, `subtitle_001`
- Lanes: `lane_red_001`, `lane_blue_001` (or `lane_1_001`)
- Cards: `card_<lane>_<n>` (e.g. `card_red_001`)
- Arrows: `edge_001`, `edge_002`
- Labels (auto-generated by `label.text`) — don't manually emit; the renderer creates them.

Keep ids ASCII, no spaces, no special characters. Match `/^[a-zA-Z0-9_-]+$/`.

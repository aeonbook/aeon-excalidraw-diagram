# Rendering an `.excalidraw` File — Frontend Spec

The `excalidraw-diagram` skill writes **portable `.excalidraw` v2 JSON files**. This document tells a frontend developer exactly how to render one — no live MCP server, no WebSocket, no canvas backend. Drop the file in, get pixels out.

There are three independent rendering paths. Pick the one that matches your runtime:

| Path | Where it runs | What you get | Best for |
|---|---|---|---|
| **A. React component** (`@excalidraw/excalidraw`) | Browser | Interactive (or read-only) canvas | Any React app embedding diagrams |
| **B. Server-side SVG** (`exportToSvg`) | Node or browser | Static SVG string | API endpoints, PDF gen, static-site builds |
| **C. Server-side PNG** (`exportToBlob`) | Node (with skia-canvas) or browser | Binary PNG | Thumbnails, OG images, downloads |

All three accept **the same input shape**, so pick at the render layer — the skill output is path-agnostic.

---

## 1. The file format

A `.excalidraw` file is JSON with this exact top-level shape (Excalidraw v2 — the format excalidraw.com imports natively):

```jsonc
{
  "type": "excalidraw",       // string literal
  "version": 2,                // integer literal
  "source": "https://excalidraw.com",  // any URL, used as a provenance hint
  "elements": [ /* ... */ ],   // the array we care about
  "appState": {
    "viewBackgroundColor": "#ffffff",
    "gridSize": null
  },
  "files": {}                  // image attachments — usually empty for our diagrams
}
```

The skill produces `elements` arrays that are already **Excalidraw-valid** — no normalization needed. Element objects look like this:

```jsonc
// rectangle with bound label
{
  "id": "card_001",
  "type": "rectangle",
  "x": 100, "y": 200, "width": 280, "height": 80,
  "angle": 0,
  "strokeColor": "#1971c2",
  "backgroundColor": "#a5d8ff",
  "fillStyle": "solid",
  "strokeWidth": 2,
  "strokeStyle": "solid",
  "roughness": 1,
  "opacity": 100,
  "roundness": { "type": 3 },     // null = sharp corners
  "groupIds": [],
  "locked": false,
  "label": { "text": "Service A" }  // ← becomes a bound text child
}

// standalone text
{
  "id": "title_001",
  "type": "text",
  "x": 400, "y": 60, "width": 400, "height": 30,
  "text": "MY DIAGRAM",
  "fontSize": 24,
  "fontFamily": 5,                 // integer — see font table below
  "textAlign": "center",            // ← KEEP these two on text elements
  "verticalAlign": "top",           //   they are real Excalidraw fields
  "strokeColor": "#1e1e1e",
  "backgroundColor": "transparent"
}

// arrow bound to two shapes — server-side path resolution
{
  "id": "edge_001",
  "type": "arrow",
  "x": 0, "y": 0, "width": 100, "height": 0,
  "points": [[0, 0], [100, 0]],
  "start": { "id": "card_001" },   // REST-style binding (NOT startElementId)
  "end":   { "id": "card_002" },
  "startArrowhead": null,
  "endArrowhead": "arrow",
  "strokeColor": "#495057",
  "strokeWidth": 2,
  "label": { "text": "calls" }
}
```

### Font family integer mapping

`fontFamily` is **always an integer** in the wire format. The skill uses these:

| Code | Family | Use for |
|---:|---|---|
| 1 | Virgil | Hand-drawn section headers |
| 2 | Helvetica | Sans body |
| 3 | Cascadia | Monospace (code, filenames) |
| 5 | Excalifont | Default body |
| 6 | Nunito | Friendly headers |
| 7 | Lilita One | Display |
| 8 | Comic Shanns | Casual |

If your renderer accidentally receives `"5"` (string), coerce to number before passing to Excalidraw — `<Excalidraw />` only honors the integer.

---

## 2. Path A — React component (interactive)

### Install

```bash
npm install @excalidraw/excalidraw
```

Peer deps: React 17 or 18.

### Minimal component

```tsx
// ExcalidrawViewer.tsx
import { Excalidraw, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import { useEffect, useState } from "react";

type ExcalidrawFile = {
  type: "excalidraw";
  version: 2;
  elements: any[];
  appState?: Record<string, any>;
  files?: Record<string, any>;
};

interface Props {
  file: ExcalidrawFile | string;   // pass the parsed JSON or a URL/path
  readOnly?: boolean;              // default true for "view" mode
  height?: number | string;
}

export function ExcalidrawViewer({ file, readOnly = true, height = 600 }: Props) {
  const [scene, setScene] = useState<ExcalidrawFile | null>(null);

  useEffect(() => {
    if (typeof file === "string") {
      fetch(file).then(r => r.json()).then(setScene);
    } else {
      setScene(file);
    }
  }, [file]);

  if (!scene) return <div>Loading diagram…</div>;

  // convertToExcalidrawElements fills defaults (seed, versionNonce, groupIds, ...)
  // and resolves bound arrows + label.text → child text elements.
  // Skip this step and bindings will render unbound.
  const elements = convertToExcalidrawElements(scene.elements);

  return (
    <div style={{ height }}>
      <Excalidraw
        initialData={{
          elements,
          appState: {
            viewBackgroundColor: scene.appState?.viewBackgroundColor ?? "#ffffff",
            gridSize: scene.appState?.gridSize ?? null,
            // Force read-only mode if requested
            viewModeEnabled: readOnly,
            zenModeEnabled: readOnly,
          },
          files: scene.files ?? {},
        }}
        viewModeEnabled={readOnly}
        UIOptions={{
          canvasActions: readOnly
            ? { changeViewBackgroundColor: false, clearCanvas: false, export: false, loadScene: false, saveToActiveFile: false, theme: false, saveAsImage: false }
            : undefined,
        }}
      />
    </div>
  );
}
```

### Usage

```tsx
// Render from a static file in your /public folder
<ExcalidrawViewer file="/diagrams/architecture-2026-05-25.excalidraw" />

// Or from a parsed object you already have
<ExcalidrawViewer file={loadedJson} readOnly={false} />
```

### Vite / Next.js / framework notes

- **Vite**: works out of the box. Don't forget to `import "@excalidraw/excalidraw/index.css"`.
- **Next.js (App Router)**: `@excalidraw/excalidraw` is a client component — add `"use client"` at the top, and either dynamically import (`next/dynamic` with `{ ssr: false }`) or wrap usage in a `<Suspense>` boundary.

  ```tsx
  // app/diagram/page.tsx
  "use client";
  import dynamic from "next/dynamic";
  const ExcalidrawViewer = dynamic(() => import("@/components/ExcalidrawViewer").then(m => m.ExcalidrawViewer), { ssr: false });
  ```

- **Read-only by default**: a "diagram viewer" rarely wants the full toolbar. Set `viewModeEnabled` and strip `canvasActions` as shown above.

### Auto-fit on load

`<Excalidraw />` exposes an API via `excalidrawAPI` ref. Use `scrollToContent` after first render to zoom-to-fit:

```tsx
import { useRef, useEffect } from "react";

const apiRef = useRef<any>(null);

<Excalidraw
  excalidrawAPI={(api) => { apiRef.current = api; }}
  // ...
/>

useEffect(() => {
  if (apiRef.current && scene) {
    setTimeout(() => apiRef.current.scrollToContent(undefined, { fitToContent: true, animate: false }), 100);
  }
}, [scene]);
```

---

## 3. Path B — Server-side SVG (`exportToSvg`)

For static-site generation, PDF embedding, or any case where you want SVG strings without a DOM.

```bash
npm install @excalidraw/excalidraw
```

### Node script

```js
// render-svg.mjs
import { readFileSync, writeFileSync } from "fs";
import { exportToSvg, convertToExcalidrawElements } from "@excalidraw/excalidraw";

const scene = JSON.parse(readFileSync(process.argv[2], "utf8"));

const svgEl = await exportToSvg({
  elements: convertToExcalidrawElements(scene.elements),
  appState: {
    exportBackground: true,
    viewBackgroundColor: scene.appState?.viewBackgroundColor ?? "#ffffff",
    exportPadding: 24,
    exportWithDarkMode: false,
  },
  files: scene.files ?? null,
  exportPadding: 24,
});

// In Node, exportToSvg returns an SVGSVGElement-like object. To serialize:
const svgString = svgEl.outerHTML ?? new XMLSerializer().serializeToString(svgEl);
writeFileSync(process.argv[2].replace(/\.excalidraw$/, ".svg"), svgString);
console.log("wrote", process.argv[2].replace(/\.excalidraw$/, ".svg"));
```

```bash
node render-svg.mjs ./diagrams/architecture-2026-05-25.excalidraw
# writes architecture-2026-05-25.svg next to the source
```

### DOM polyfill for headless Node

`exportToSvg` historically required a DOM. If your Node version (or the Excalidraw build) errors with `document is not defined`, install one of:

```bash
npm install jsdom         # heavier, fully-featured
# or
npm install linkedom      # leaner, faster startup
```

And shim before importing Excalidraw:

```js
// at the very top of render-svg.mjs
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.XMLSerializer = dom.window.XMLSerializer;

// then:
const { exportToSvg, convertToExcalidrawElements } = await import("@excalidraw/excalidraw");
```

### When you want a `<img src="data:...">` instead of an inline SVG

```js
const svgString = svgEl.outerHTML;
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgString).toString("base64")}`;
// drop dataUri into an <img src={...}>
```

---

## 4. Path C — Server-side PNG (`exportToBlob`)

For thumbnails, OG images, and anything that needs raster output. In a browser this is trivial; in Node it needs a canvas implementation.

### Browser

```js
import { exportToBlob, convertToExcalidrawElements } from "@excalidraw/excalidraw";

const blob = await exportToBlob({
  elements: convertToExcalidrawElements(scene.elements),
  appState: { viewBackgroundColor: "#ffffff", exportBackground: true, exportPadding: 24 },
  files: scene.files ?? null,
  mimeType: "image/png",
  quality: 0.92,
  getDimensions: (w, h) => ({ width: w * 2, height: h * 2, scale: 2 }), // 2x for retina
});

// download / upload
const url = URL.createObjectURL(blob);
```

### Node (with `skia-canvas`)

```bash
npm install @excalidraw/excalidraw skia-canvas
```

```js
// render-png.mjs
import { readFileSync, writeFileSync } from "fs";
import { Canvas } from "skia-canvas";

// Polyfill canvas before importing Excalidraw
globalThis.HTMLCanvasElement = Canvas;
globalThis.document = { createElement: (tag) => tag === "canvas" ? new Canvas(1, 1) : null };

const { exportToCanvas, convertToExcalidrawElements } = await import("@excalidraw/excalidraw");

const scene = JSON.parse(readFileSync(process.argv[2], "utf8"));
const canvas = await exportToCanvas({
  elements: convertToExcalidrawElements(scene.elements),
  appState: { viewBackgroundColor: "#ffffff", exportBackground: true, exportPadding: 24 },
  files: scene.files ?? null,
  getDimensions: (w, h) => ({ width: w * 2, height: h * 2, scale: 2 }),
});

const png = await canvas.toBuffer("png");
writeFileSync(process.argv[2].replace(/\.excalidraw$/, ".png"), png);
```

If `skia-canvas` is too heavy, the alternative is to run a headless Chromium (Playwright/Puppeteer) that loads the React app from Path A and captures a screenshot.

---

## 5. Iframe embed (no build step)

For non-React stacks (Vue, Svelte, plain HTML, Markdown blogs) — host the React viewer at one URL and embed via iframe.

```html
<iframe
  src="/diagram-viewer?src=/diagrams/architecture-2026-05-25.excalidraw"
  style="width:100%; height:600px; border:0;"
  loading="lazy"
></iframe>
```

The viewer route reads `?src=` and feeds it to `<ExcalidrawViewer file={src} readOnly />`.

---

## 6. Things the renderer must NOT do

These are silent-failure traps. The skill writes **valid** files — your renderer just has to pass them through cleanly.

1. **Don't strip `textAlign` / `verticalAlign` / `containerId` on text elements.** They're real Excalidraw fields and the skill relies on them for correct text positioning. If your storage layer normalizes JSON, whitelist these explicitly.

2. **Don't skip `convertToExcalidrawElements`.** Passing raw elements directly to `<Excalidraw initialData={...} />` works most of the time but bound arrows (`start: {id}, end: {id}`) won't resolve to absolute coordinates. Always run them through `convertToExcalidrawElements` first.

3. **Don't pass `fontFamily` as a string.** The viewer silently falls back to the default font (Virgil) and you'll wonder why your monospace code blocks look hand-drawn. Coerce to integer:
   ```js
   if (typeof el.fontFamily === "string") el.fontFamily = parseInt(el.fontFamily, 10) || 5;
   ```

4. **Don't `regenerateIds` when re-importing.** Bound arrows reference shape ids by string — regenerating ids breaks the binding. The default of `convertToExcalidrawElements(elements, { regenerateIds: false })` is what you want.

5. **Don't treat the `appState` as optional.** `viewBackgroundColor` controls the page color. Without it, default white may bleed into a dark-theme container.

---

## 7. Loading scene files — recommended pattern

The skill writes files to `diagrams/<slug>-${date}.excalidraw`. Pattern for a frontend that lists + displays them:

```ts
// lib/diagrams.ts
export type DiagramMeta = {
  slug: string;
  title: string;
  date: string;
  path: string;        // public URL or /api/diagrams/<slug>.excalidraw
};

export async function listDiagrams(): Promise<DiagramMeta[]> {
  // Either a static index.json the skill also writes,
  // or a directory listing from your API/build system.
  return fetch("/api/diagrams").then(r => r.json());
}

export async function loadDiagram(path: string) {
  return fetch(path).then(r => r.json());
}
```

```tsx
// pages/diagrams/[slug].tsx
import { ExcalidrawViewer } from "@/components/ExcalidrawViewer";
import { useEffect, useState } from "react";

export default function DiagramPage({ slug }) {
  const [scene, setScene] = useState(null);
  useEffect(() => { loadDiagram(`/diagrams/${slug}.excalidraw`).then(setScene); }, [slug]);
  if (!scene) return null;
  return <ExcalidrawViewer file={scene} readOnly height="80vh" />;
}
```

---

## 8. Acceptance checklist

Hand this list to the dev so they can self-verify:

- [ ] `<Excalidraw />` renders an imported `.excalidraw` file with no console errors
- [ ] Bound arrows show with their endpoints attached to the source/target shapes (not floating)
- [ ] Bound labels (`label.text`) appear centered inside their parent shape
- [ ] Standalone text (titles, captions) appears at the position the skill specified — **not flush left**
- [ ] Monospace text (function names) renders in a monospace font, not Virgil
- [ ] Read-only mode hides the toolbar but allows zoom + pan
- [ ] Initial render auto-fits the diagram to the viewport (`scrollToContent`)
- [ ] (If using Path B/C) Exported SVG/PNG visually matches the in-app render

If any check fails, the first place to look is `convertToExcalidrawElements` — 9/10 rendering issues are caused by skipping it.

---

## 9. Reference

- Excalidraw npm package: https://www.npmjs.com/package/@excalidraw/excalidraw
- Excalidraw API docs: https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/excalidraw-api
- The skill that produces these files: `skills/excalidraw-diagram/SKILL.md`
- Internal gotchas (text-align flaw, font-family normalization, etc.): `03-frontend-rendering.md`, `05-text-alignment-flaw.md`

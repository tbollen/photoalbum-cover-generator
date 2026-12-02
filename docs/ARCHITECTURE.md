# Architecture

This document describes how the Photo Album Designer is built. Update it
when the architecture changes.

## Overview

The application is a static React single-page app built with Vite. There is
no backend: all state lives in React, all files are read with the browser's
FileReader API, and all exports are produced client-side with Canvas and
Blob downloads.

```
Browser
  ├── React UI (src/components, src/app)
  ├── Project state (single object, src/features/project/projectSchema.ts)
  ├── Colour utilities (src/features/colors)
  ├── SVG import/sanitisation/mapping (src/features/artwork)
  ├── SVG-based cover preview (src/components/CoverPreview)
  ├── Project JSON save/load (src/components/ProjectControls)
  └── PNG export (src/features/export) → Blob download
```

## State management

State is a single `project` object held in `App.tsx` with `useState`. There
is no external state library. Panels receive slices of the project plus a
change callback and patch only their own section, so editing one panel never
discards another panel's data.

Derived behaviour lives in `App.tsx` handlers:

- **Palette changes** — when the primary colour or harmony mode changes,
  generated secondary/tertiary colours are recomputed. Colours marked
  `manual` are preserved unless the harmony mode itself changed.
- **Regeneration** — picks a lightness variant (0–3) within the current
  harmony for one slot only; the primary colour is never touched.
- **Layout presets** — patch artwork placement and title styling only.

UI-only state (guide visibility, zoom, status messages, unsaved-changes
flag) is kept separately from the project so it is never saved into project
files.

## Project data schema

Project files are JSON with `schemaVersion: 1` (see
`src/features/project/projectSchema.ts`). Shape:

```json
{
  "schemaVersion": 1,
  "project":   { "name", "createdAt", "updatedAt" },
  "document":  { "coverMode", "widthMm", "heightMm", "spineWidthMm",
                 "unit", "dpi", "bleedMm", "safeMarginMm", "paddingMm" },
  "palette":   { "primary", "secondary", "tertiary", "harmony",
                 "secondarySource", "tertiarySource" },
  "artwork":   { "svgSource", "fileName", "colorMappings",
                 "x", "y", "scale", "anchor" },
  "typography":{ "title", "subtitle", "fontFamily", "fontSize",
                 "fontWeight", "alignment", "color" },
  "layout":    { "preset", "overrides" }
}
```

Units and normalisation rules:

- All physical dimensions are **millimetres** (`widthMm`, `heightMm`,
  `bleedMm`, `safeMarginMm`, `paddingMm`). The `unit` field is display-only.
- `fontSize` is millimetres; the preview and export scale it by the
  mm-to-preview/pixel ratio so text scales with the physical size.
- `artwork.x`/`y` are fractions (0–1) of the trim area marking the artwork
  box centre; `scale` is a multiplier on the box size. `anchor` (nine
  values, default `middle-center`) names which point of the box stays fixed
  when the artwork is larger than the box.
- `layout.overrides` holds per-element deviations from the selected preset
  (artwork x/y/scale/anchor, title/subtitle x/y/size/weight);
  `resolveLayout` merges them over the preset values.
- `colorMappings` maps an original SVG colour to a palette slot name
  (`primary`/`secondary`/`tertiary`); the slot is resolved to the current
  hex at render time so palette changes propagate to mapped artwork.
- `secondarySource`/`tertiarySource` are `generated` or `manual`.
- Timestamps are ISO 8601 strings.

Validation on import (`validateProject`) checks the schema version, name,
dimensions, palette hex values, and harmony mode. Newer schema versions are
rejected with an upgrade message; older versions are rejected (migration
hooks belong in `validateProject` when the schema evolves).

## Colour calculation logic

`src/features/colors/colorUtils.ts`:

- Hex parsing accepts `#rgb` and `#rrggbb`, any case, with or without `#`.
- RGB↔HSL conversion is the basis for all harmony maths.
- WCAG relative luminance and contrast ratio power the readability warnings;
  `suggestReadableTextColor` picks near-black or near-white, whichever
  contrasts more.

`src/features/colors/harmony.ts`:

- Eight harmony modes defined by hue offsets from the primary hue
  (documented in the module header and in the user guide).
- Saturation is clamped to 15–90 and lightness to 12–88 so generated colours
  stay usable even for very light/dark primaries.
- Generation is deterministic; the `variant` parameter (used by
  _Regenerate_) shifts lightness symmetrically without changing hue
  relationships.
- Hue rotation wraps at 0°/360° (`rotateHue`).

## SVG import and sanitisation

`src/features/artwork/svgUtils.ts`:

- `sanitizeSvg` parses with `DOMParser` (as `image/svg+xml`), removes
  `script`/`foreignObject`/`iframe`/`embed`/`object` elements, any element
  whose name contains "script", all `on*` event-handler attributes, and
  `href`/`xlink:href`/`src` attributes using `javascript:`, `data:` (non-
  image), `vbscript:`, `file:`, or external `http(s)` URLs.
- Sanitised markup is rendered through an `<img src="data:image/svg+xml;...">`.
  Browsers treat images as non-executable documents, so scripts cannot run
  even if something were missed — this is the primary defence; attribute
  stripping is defence in depth.
- `extractSvgColors` collects `fill`/`stroke` attribute values and CSS
  declarations, sorted by frequency.
- `applyColorMappings` replaces colours case-insensitively in attributes and
  CSS declarations, escaping regex metacharacters in the search colour.

Known limitations: complex filters, embedded raster images, masks, and web
fonts inside SVGs may not render; external references are stripped by
design.

## Preview rendering

`src/components/CoverPreview/CoverPreview.tsx` renders one `<svg>` with a
viewBox derived from the physical aspect ratio (trim height fixed at 640
user units). Layers: background rect, artwork `<image>` (data URL), title
and subtitle `<text>`, then guide overlays (trim/bleed/safe) drawn last so
they sit on top. Guides are preview-only by construction — the export
pipeline never draws them.

## Export pipeline

`src/features/export/pngExport.ts`:

1. Compute pixel dimensions: `pixels = (mm / 25.4) × DPI`, rounded to
   integers, adding `2 × bleedMm` when bleed is included.
2. Refuse exports above 100 megapixels (`isLargeExport`) with a clear
   message instead of freezing the tab.
3. Draw on an offscreen canvas: background, artwork image, then text.
4. Encode with `canvas.toBlob('image/png')` and hand the Blob to a download
   link (`src/utils/download.ts`).

The export draws the same composition as the preview but never the guides
or any editor UI. PDF export is planned for Phase 3.

## Module relationships

UI components are deliberately thin: they render state and call handlers.
Business rules (harmony generation, validation, dimension maths, export
geometry) live in `src/features/*` and are unit-tested without a DOM.
`src/features/artwork/svgUtils.ts` is the only module that needs
`DOMParser`; its sanitisation tests are skipped in Node and exercised in the
browser.

## Constraints and design decisions

- **No backend, no telemetry** — privacy is a product requirement.
- **Millimetres are canonical** — conversion happens once at input.
- **Non-destructive editing** — panels patch their own slice; presets never
  delete artwork or metadata; regeneration never changes the primary.
- **Untrusted input** — SVGs are sanitised; project JSON is validated.
- **System fonts only** — avoids remote font dependencies and keeps exports
  self-contained.
- **GitHub Pages subpath** — Vite `base` is `/photoalbum-cover-generator/`
  in production so assets resolve under the repository path.

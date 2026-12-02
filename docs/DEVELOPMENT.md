# Development guide

## Prerequisites

- [Node.js](https://nodejs.org) 20 or newer (Node 24 was used for
  development)
- npm (bundled with Node)

## Installation

```bash
npm install
```

## Running the development server

```bash
npm run dev
```

Open the printed URL (usually `http://localhost:5173`). The dev server uses
base path `/`, while production builds use `/photoalbum-cover-generator/`.

## Project structure

```
src/
├── app/App.jsx                  # Shell + central project state + handlers
├── main.jsx                     # Entry point
├── styles/app.css               # Global styles
├── components/                  # Presentation components (one per folder)
│   ├── AlbumSettings/
│   ├── ColorPicker/
│   ├── ColorPalette/
│   ├── SvgUploader/
│   ├── TypographySettings/
│   ├── LayoutSettings/
│   ├── CoverPreview/
│   ├── ExportPanel/
│   └── ProjectControls/
└── features/                    # Business logic (no UI)
    ├── colors/                  # colorUtils.js, harmony.js + tests
    ├── artwork/                 # svgUtils.js + tests
    ├── project/                 # dimensions.js, projectSchema.js + tests
    ├── layout/                  # presets.js
    └── export/                  # pngExport.js
```

Components render state and call handlers; business rules live in
`features/` and are unit-tested without a DOM.

## Linting and tests

Tests use [Vitest](https://vitest.dev):

```bash
npm test          # run once
npm run test:watch  # watch mode
```

No linter is configured yet; adding ESLint is a sensible early improvement.

## Production build

```bash
npm run build     # outputs to dist/
npm run preview   # serve dist/ locally to verify
```

The production build sets Vite `base` to `/photoalbum-cover-generator/` (see
`vite.config.js`). Verify a build locally with `npm run preview` — asset
paths will include the repository prefix.

## How to add a component

1. Create `src/components/MyComponent/MyComponent.jsx`.
2. Keep it presentational: accept state slices and change callbacks as
   props; put logic in `src/features/` if it is reusable or testable.
3. Import and render it from `src/app/App.jsx`, wiring props to the
   relevant project slice.
4. Add styles to `src/styles/app.css` (or a co-located CSS file).

## How to add a colour harmony mode

1. Open `src/features/colors/harmony.js`.
2. Add the mode id to `HARMONY_MODES`.
3. Add its hue offsets (degrees from the primary hue) to `HUE_OFFSETS` and
   saturation/lightness adjustments to `SL_ADJUSTMENTS`.
4. Add a label in `src/components/ColorPalette/ColorPalette.jsx`
   (`HARMONY_LABELS`).
5. Add a test in `src/features/colors/colorUtils.test.js` asserting the hue
   relationships, including wraparound behaviour if offsets cross 0°/360°.

## How to test export changes

1. `npm run dev`, load artwork, set dimensions and DPI.
2. Export and check the downloaded PNG's pixel dimensions against
   `(mm / 25.4) × DPI` (plus bleed on both axes if enabled).
3. Verify guides are absent from the export and the composition matches the
   preview.
4. Run `npm test` — export dimension maths is covered in
   `src/features/project/dimensions.test.js`.

## Troubleshooting

- **Build error: "Could not resolve ..."** — check the import path; feature
  modules live under `src/features/`, components under `src/components/`.
- **Tests fail with hue drift** — hex output is 8-bit quantised; allow a few
  degrees of tolerance in hue assertions.
- **Blank page in production preview** — the base path is
  `/photoalbum-cover-generator/`; open `npm run preview` at that subpath or
  check `vite.config.js`.
- **SVG sanitisation tests skipped** — they need `DOMParser` (a browser
  DOM); they run in-browser, not in Node.

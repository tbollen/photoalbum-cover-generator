# Photo Album Designer

A browser-based application for designing printable photo album covers.
Everything runs locally in your browser — no account, no server, and your
designs never leave your device.

**Status: Phase 1 (working foundation).** See [Known limitations](#known-limitations)
for what is not implemented yet.

## Features

- **Album settings** — album name, preset sizes (A4, A5, A6, squares, prints,
  and more — defined in `src/features/layout/albumSizes.ts`), custom
  width/height in millimetres, centimetres, or inches, padding, export DPI,
  bleed, and safe margin.
- **Colour palette** — an interactive primary colour picker (hue, saturation,
  lightness sliders, hex input, and a native swatch) plus eight harmony modes
  that generate secondary and tertiary colours: monochromatic, analogous,
  complementary, split-complementary, triadic, tetradic, square, and shades.
- **Manual overrides** — edit any generated colour by hand; the app shows
  whether a colour is _generated_ or _manual_. Regenerating a colour never
  changes the primary colour.
- **Contrast warnings** — when text or palette colours sit on the background
  with poor contrast, the app warns and suggests a readable alternative.
- **SVG artwork** — upload an `.svg` file, see a preview, and map its colours
  to the palette (primary/secondary/tertiary). Uploaded SVGs are sanitised:
  scripts, event handlers, and external references are removed. An
  **anchor point** (nine positions, default middle centre) controls which
  point of the artwork stays fixed when it is scaled or moved.
- **Typography** — title and subtitle with font family, size, weight,
  alignment, and colour, using dependable system fonts. Long titles wrap
  automatically inside the cover padding.
- **Layout presets** — Minimal, Editorial, Centered, Bold typography, and
  Graphic-led starting points, with per-element overrides (position, size,
  weight, anchor) and a one-click **revert to preset**. All layout options
  live in the Layout accordion.
- **Collapsible settings** — the six setting groups (Album, Artwork, Layout,
  Typography, Colour palette, Export) are accordions, collapsed by default.
- **Live preview** — an SVG preview that mirrors the physical trim area, with
  optional trim, bleed, and safe-area guides, and zoom that only affects
  display size.
- **Project files** — save the whole design (including artwork) as a portable
  `.album.json` file and reopen it later. Imports are validated.
- **PNG export** — high-resolution export at a chosen DPI, with optional
  bleed. Pixel dimensions are shown before exporting.

## Screenshots

> Placeholder — screenshots will be added in a future release.

## Technology

- [React](https://react.dev) for the interface
- [TypeScript](https://www.typescriptlang.org) throughout (`.ts`/`.tsx`)
- [Vite](https://vite.dev) for development and production builds
- [Vitest](https://vitest.dev) for unit tests
- Plain CSS; SVG for the preview; Canvas for PNG export

There is no backend, database, or third-party service.

## Local installation

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Then open the printed URL (usually `http://localhost:5173`) in your browser.

## Production build

```bash
npm run build     # outputs static files to dist/
npm run preview   # serves the built files locally to check them
```

## Tests

```bash
npm test
```

## GitHub Pages deployment

The app is deployed to GitHub Pages as a static site. The production build
uses the base path `/photoalbum-cover-generator/` (set in `vite.config.ts`)
because GitHub Pages serves project sites under
`https://USERNAME.github.io/REPOSITORY/`.

One-time setup:

1. Push this repository to `https://github.com/tbollen/photoalbum-cover-generator`.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.

Deploying:

- Push to the `main` branch. The workflow in
  `.github/workflows/deploy.yml` builds the site and deploys it
  automatically.
- The deployed URL will be:
  `https://tbollen.github.io/photoalbum-cover-generator/`

If the page loads but shows a blank screen or missing assets, the Vite `base`
path does not match the repository name. Check `vite.config.ts` and rebuild.

No secrets or backend are required for deployment.

## How to use the application

All settings live in collapsible accordions on the left; click a header to
expand it. Each header shows a short summary of the current value.

1. **Start a new album** — the app opens with a default A4 project. Change
   the album name under _Album_.
2. **Set physical dimensions** — pick a preset size (A4, A5, square, print
   sizes, …) or enter custom width and height in mm, cm, or in. Values are
   stored internally in millimetres. Set the padding that keeps text inside
   an inner margin, plus bleed and safe margin.
3. **Choose a primary colour** — use the sliders, hex field, or swatch in
   the _Colour palette_ section.
4. **Choose a harmony mode** — secondary and tertiary colours update
   automatically.
5. **Adjust or regenerate** — type a hex value to override a colour (the
   badge changes to _manual_), or press _Regenerate_ for a new variation.
   Regenerating never changes the primary colour.
6. **Import an SVG** — choose a file in the _Artwork_ section. Map detected
   colours to palette slots if you like; mappings follow palette changes.
   Choose an **anchor point** (default middle centre) to control which point
   of the artwork stays fixed when you scale or move it.
7. **Add text** — set the title, subtitle, font, size, weight, alignment,
   and colour under _Typography_. Long titles wrap automatically inside the
   padding.
8. **Fine-tune the layout** — pick a preset under _Layout_, then override
   artwork/title/subtitle position, size, weight, and anchor. Changed values
   are marked with a dot; press _Revert to preset_ to undo all overrides.
9. **Use the preview** — the live preview mirrors the trim area. Toggle
   trim/bleed/safe guides under _Layout_ and zoom with the slider.
10. **Save** — press _Save_ in the header to download a `.album.json`
    project file. Press _Open_ to restore it later.
11. **Export** — choose a DPI and whether to include bleed, then press
    _Export PNG_.

## How project files work

A project file is JSON with a `schemaVersion` field, all settings, and the
sanitised SVG artwork embedded as text. Files are validated on import;
invalid or newer-schema files are rejected with an explanation. See
`docs/ARCHITECTURE.md` for the schema.

## Privacy

All processing happens in your browser. Uploaded artwork, project data, and
exports are never transmitted anywhere. There is no analytics or telemetry.

## Known limitations

- **Front cover only.** Wraparound covers (back + spine + front) are planned
  for a later phase; the data model already reserves a `coverMode` field.
- **PNG export only.** PDF export is planned for Phase 3.
- **SVG support is intentionally conservative.** Scripts, event handlers,
  external references, and `foreignObject` are removed. Complex filters,
  embedded raster images, and web fonts inside SVGs may not render.
- **System fonts only.** Custom font uploads are not supported yet.
- **Text placement is preset-driven.** Free positioning of individual text
  elements is planned.
- **Preview colours are approximate.** Monitor appearance varies; always
  check an exported file before printing.
- **No autosave.** If you close the tab without saving, changes are lost.

## Troubleshooting

- **Blank page after deployment** — the Vite `base` path does not match the
  repository name; see `vite.config.ts`.
- **SVG will not import** — the file must be valid XML with an `<svg>` root
  and under 5 MB. Scripts and external references are stripped.
- **Export button disabled** — add a title or artwork first, and check that
  DPI is between 72 and 1200.
- **Export fails with a size error** — lower the DPI; very large raster
  exports exceed browser canvas limits.
- **Project will not open** — the file must be valid JSON with a recognised
  `schemaVersion`.

## Documentation

- [User guide](docs/USER_GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Development](docs/DEVELOPMENT.md)
- [AI agent instructions](AGENTS.md)

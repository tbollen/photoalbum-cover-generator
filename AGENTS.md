# Instructions for AI Coding Agents

## Project purpose

This repository contains a static, browser-based photo album cover designer
(`photoalbum-cover-generator`). It is deployed through GitHub Pages. All
design processing and project data must remain client-side.

## First steps

- Read `README.md` and relevant files in `docs/`.
- Inspect the existing implementation before changing it.
- Check `package.json` and `package-lock.json` before installing dependencies
  (npm is the package manager).
- Identify the current implementation stage (see "Current stage" below).
- Never assume repository-specific deployment values. The repository is
  `tbollen/photoalbum-cover-generator`; the Vite base path is
  `/photoalbum-cover-generator/` in production.

## Current stage

Phase 1 (working foundation) is implemented: album settings, colour palette
with harmony generation and manual overrides, SVG upload with sanitisation
and colour mapping, typography, layout presets, live SVG preview, project
save/load, and PNG export. Wraparound covers, PDF export, and advanced
typography are **not** implemented.

## Architecture rules

- React + Vite static application. No backend, database, authentication
  service, or external upload service.
- The codebase is TypeScript (`.ts`/`.tsx`); imports of local modules use
  `.js` extensions that resolve to the compiled `.ts` sources. Do not add
  new `.js`/`.jsx` files.
- Keep colour calculations, SVG processing, project persistence, and export
  logic separate from UI components:
  - `src/features/colors/` — colour parsing, contrast, harmony generation
  - `src/features/artwork/` — SVG sanitisation, colour extraction/mapping
  - `src/features/project/` — dimensions, units, project schema
  - `src/features/layout/` — album sizes, layout presets
  - `src/features/export/` — PNG export pipeline
  - `src/components/` — presentation components (settings groups are
    collapsible `Accordion` sections, collapsed by default)
- Use millimetres as the canonical physical measurement unit; convert from
  the user's unit only at input time.
- Keep project data versioned and portable (`schemaVersion`).
- Use the SVG preview as the primary scalable composition format.

## Privacy and security

- Process user files locally in the browser.
- Treat uploaded SVGs and project JSON as untrusted input.
- Never execute uploaded SVG scripts or event handlers; sanitise before use
  (see `src/features/artwork/svgUtils.ts`) and render via data URLs.
- Do not add telemetry, analytics, or external data transmission.
- Do not add secrets to the frontend or repository.

## Implementation rules

- Make small, coherent changes.
- Keep the application runnable.
- Avoid unnecessary dependencies and abstractions.
- Do not add non-functional controls.
- Do not silently discard user data or manual overrides. In particular:
  regenerating a palette colour must not change the primary colour, and
  manual colour overrides must persist until the user regenerates that
  colour or changes the harmony mode.
- Preserve existing functionality unless a change is intentional.
- Use accessible labels, keyboard support, and visible focus states.

## Verification

- Run `npm test` (Vitest) after changes.
- Run `npm run build` after meaningful changes.
- Test affected workflows manually in the browser where possible.
- Add tests for colour harmony, unit conversion, project validation, SVG
  sanitisation, and export calculations.
- State clearly what was and was not tested.

## Documentation

- Update relevant documentation whenever behaviour or architecture changes:
  `README.md` (user-facing overview/setup), `docs/USER_GUIDE.md` (usage),
  `docs/ARCHITECTURE.md` (technical design), `docs/DEVELOPMENT.md`
  (development workflow).
- Never describe planned functionality as implemented.
- Keep `README.md` understandable to non-developers.

## Deployment

- The target is GitHub Pages using GitHub Actions
  (`.github/workflows/deploy.yml`).
- Vite's `base` path must match the repository name
  (`/photoalbum-cover-generator/`).
- Do not require a backend or deployment secret for standard Pages
  deployment.

## Completion report

At the end of a task, report changes, files, verification, limitations, and
the next sensible step.

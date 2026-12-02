# User guide

This guide explains how to design a photo album cover with the Photo Album
Designer. Everything happens in your browser; nothing is uploaded anywhere.

All settings live in collapsible sections (accordions) on the left. Click a
section header to expand or collapse it; each header shows a short summary
of the current value.

## Start a new album

The app opens with a default A4 portrait project. Give your album a name in
the **Album name** field — the name is used for saved project files and
export filenames.

## Set physical dimensions

Under **Album**, pick a **preset size** (A4, A5, A6, squares, common print
sizes, and more) or enter a custom **Width** and **Height** and choose a
unit: millimetres (mm), centimetres (cm), or inches (in). The app stores
all dimensions internally in millimetres, so switching units later does not
lose precision.

Also set:

- **Padding** — an inner margin that keeps title and subtitle text inside;
  long text wraps automatically at the padding edge.
- **Export DPI** — dots per inch for the PNG export. 300 is the common print
  default.
- **Bleed** — extra area outside the trim edge so printing machines can cut
  without white slivers. 3 mm is typical; check your print provider.
- **Safe margin** — a guide showing where important content should stay
  inside so nothing important is cut off.

_Terminology:_ the **trim** is the final size of the printed cover. **Bleed**
extends beyond the trim and is cut away. The **safe margin** is inside the
trim.

## Choose a primary colour

In the **Colour palette** section, use the **Hue**, **Saturation**, and
**Lightness** sliders, type a hex value (like `#285B50`), or click the
swatch to open your system colour picker. The primary colour is the cover
background and the anchor for the other palette colours.

## Choose a harmony mode

Pick a mode from the **Harmony mode** dropdown. The app generates a
**secondary** and **tertiary** colour from the primary:

| Mode                | Hue relationship                |
| ------------------- | ------------------------------- |
| Monochromatic       | Same hue, different lightness   |
| Analogous           | ±30°                            |
| Complementary       | 180°                            |
| Split-complementary | 150° and 210°                   |
| Triadic             | 120° and 240°                   |
| Tetradic            | 60° and 180°                    |
| Square              | 90° and 180°                    |
| Shades and tints    | Same hue, wider lightness range |

## Adjust or regenerate palette colours

- Type a hex value (or use the swatch) next to a colour to **override** it.
  The badge changes from _generated_ to _manual_.
- Press **Regenerate** to produce a new variation of that colour within the
  current harmony. Regenerating never changes the primary colour and never
  touches the other colour's manual override.
- Changing the harmony mode regenerates both colours, replacing any manual
  overrides — this is intentional, because the harmony contract changed.

If text or a palette colour has poor contrast against the background, a
warning appears with a suggested readable colour. The app never changes your
colours silently.

## Import an SVG

In the **Artwork** section, choose an `.svg` file from your device. The file
is read locally, sanitised (scripts, event handlers, and external references
are removed), and shown in a preview.

Detected colours are listed with a dropdown to map each one to **Primary**,
**Secondary**, **Tertiary**, or **Custom**. Mapped colours follow the
palette: if you later change the primary colour, mapped artwork updates too.
Palette-slot mappings show an **Opacity** slider (100%–0% in 5% steps) that
renders the palette colour semi-transparently — the colour still tracks the
palette, only its opacity changes. Choose **Custom** to pick any colour with
the hex field and colour picker — custom colours stay fixed when the palette
changes. Use **Reset to original colours** to clear all mappings.

Use the **Scale** field to resize the artwork and the **Anchor point**
dropdown to choose which point of the artwork stays fixed when it is scaled
or moved — nine positions from top left to bottom right, defaulting to
**middle centre**.

## Add and style text

Under **Typography**, set the **Title** and optional **Subtitle**, then
choose a font family, weight, size (in millimetres), alignment, and text
colour. Each text's colour has an **Opacity** slider (0–100%) that works
with both palette colours and custom colours — the colour keeps following
its source while becoming transparent. A contrast warning appears if the
text is hard to read against the background. Long titles wrap automatically
inside the cover padding instead of running off the cover.

To use a Google font, click **Add Google font…** in the Typography panel.
The popup lets you search a family by name (with popular suggestions), or
paste a Google Fonts embed code. Added fonts appear in the font dropdowns
and can be removed again from the "Fonts in this project" list.

## Use the live preview

The preview mirrors the physical trim area and updates as you edit. Under
**Layout** you can toggle the **trim outline**, **bleed area**, and **safe
margin** guides — these are visual aids only and never appear in exports.
The **Zoom** slider changes display size only, not the design. **Fit**
scales the cover to the preview area, and **Actual size** sets the zoom to
exactly 100%.

Layout presets (Minimal, Editorial, Centered, Bold typography, Graphic-led)
set starting positions and text styling. Applying a preset keeps your
artwork and album details. Under **Layout** you can also override the
artwork, title, and subtitle placement (position, size, weight, and anchor)
individually — changed values are marked with a dot, and **Revert to
preset** restores the preset in one click.

## Save and reopen a project

The header has three project buttons:

- **Save project** stores the project in this browser (localStorage). The
  project is restored automatically the next time you open the app, so your
  work survives a page reload or browser restart.
- **Download project** saves a `.album.json` file containing all settings
  and your artwork — use this for backups or to move a project between
  devices.
- **Import project** restores a project from a `.album.json` file. The
  imported project replaces the browser-stored copy.

The dot next to the app title indicates unsaved changes.

## Export a PNG

In the **Export** section, choose a DPI and whether to include bleed. The
output pixel size is shown before exporting:

$$\text{pixels} = \frac{\text{millimetres}}{25.4} \times \text{DPI}$$

Press **Export PNG** to download the file. Guides are never included in the
export.

## Understand bleed and safe margins

If your print provider asks for 3 mm bleed, set **Bleed** to 3 and enable
**Include bleed** when exporting. The exported image is then 6 mm wider and
6 mm taller than the trim size (3 mm on each side). Keep titles and important
artwork inside the safe margin so nothing is cut off.

## Check before printing

Preview colours are approximate — monitors differ and are not colour-managed
for print. Export a file and inspect it (or print a test page) before
ordering a print run.

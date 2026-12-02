/**
 * Export pipeline: renders the cover composition to a high-resolution PNG.
 *
 * The export draws the same composition as the preview (background, artwork,
 * wrapped title/subtitle inside the padding area) at pixel dimensions
 * derived from physical size and DPI. Print guides are never included.
 */

import { exportPixelDimensions, isLargeExport } from "../project/dimensions.js";
import { svgToDataUrl, getSvgNaturalSize, applyColorMappings, resolveColorMappings } from "../artwork/svgUtils.js";
import { wrapText } from "../typography/textWrap.js";
import { ensureFontsLoaded } from "../fonts/googleFonts.js";
import { resolveLayout, resolveTextStyles, type AnchorPoint, type Project } from "../project/projectSchema.js";

/** Fraction of the artwork box the SVG is scaled into (matches preview). */
const ARTWORK_BOX_FRACTION = 0.8;

/** Map an anchor point to SVG preserveAspectRatio values. */
export function anchorToPreserveAspectRatio(anchor: AnchorPoint): string {
  // Anchors are written as "<vertical>-<horizontal>", e.g. "top-left".
  const [vertical] = anchor.split("-");
  const x = anchor.endsWith("left") ? "xMin" : anchor.endsWith("right") ? "xMax" : "xMid";
  const y = vertical === "top" ? "YMin" : vertical === "bottom" ? "YMax" : "YMid";
  return `${x}${y} meet`;
}

/**
 * Compute the artwork draw rectangle in a coordinate space where the trim
 * area is trimW × trimH and the origin is the trim's top-left corner.
 */
export function computeArtworkRect(
  artwork: { x: number; y: number; scale: number; anchor: AnchorPoint },
  _natural: { width: number; height: number },
  trimW: number,
  trimH: number,
): { x: number; y: number; width: number; height: number } {
  const boxW = trimW * ARTWORK_BOX_FRACTION * artwork.scale;
  const boxH = trimH * ARTWORK_BOX_FRACTION * artwork.scale;
  const centreX = artwork.x * trimW;
  const centreY = artwork.y * trimH;
  // Anchors are written as "<vertical>-<horizontal>", e.g. "top-left".
  // The anchor names the point of the box that stays fixed at (x, y):
  // "top-left" pins the box's top-left corner, "middle-center" its centre.
  const [vertical, horizontal] = artwork.anchor.split("-") as [
    string,
    string,
  ];
  const x =
    horizontal === "left"
      ? centreX
      : horizontal === "right"
        ? centreX - boxW
        : centreX - boxW / 2;
  const y =
    vertical === "top"
      ? centreY
      : vertical === "bottom"
        ? centreY - boxH
        : centreY - boxH / 2;
  return { x, y, width: boxW, height: boxH };
}

export interface ExportOptions {
  dpi?: number;
  includeBleed?: boolean;
}

/**
 * Render the cover to a PNG Blob.
 */
export async function exportCoverPng(
  project: Project,
  { dpi, includeBleed = false }: ExportOptions = {},
): Promise<{ blob: Blob; widthPx: number; heightPx: number }> {
  const doc = project.document;
  const effectiveDpi = dpi ?? doc.dpi;
  const bleed = includeBleed ? doc.bleedMm : 0;
  const dims = exportPixelDimensions({
    widthMm: doc.widthMm,
    heightMm: doc.heightMm,
    bleedMm: bleed,
    dpi: effectiveDpi,
  });
  if (!dims) {
    throw new Error("Invalid export dimensions. Check width, height, and DPI.");
  }
  if (isLargeExport(dims)) {
    throw new Error(
      `This export would be ${dims.widthPx}×${dims.heightPx} pixels, which is too large for the browser to render reliably. Lower the DPI or the cover size.`,
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = dims.widthPx;
  canvas.height = dims.heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error(
      "The browser could not create a drawing surface for this export size.",
    );
  }

  // Background fills the whole export area (trim + bleed).
  ctx.fillStyle = project.palette.primary;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Convert millimetre-based geometry to pixel coordinates.
  const pxPerMm = dims.widthPx / (doc.widthMm + bleed * 2);
  const trimW = doc.widthMm * pxPerMm;
  const trimH = doc.heightMm * pxPerMm;
  const offsetX = bleed * pxPerMm;
  const offsetY = bleed * pxPerMm;

  await drawArtwork(ctx, project, { trimW, trimH, offsetX, offsetY });
  // Make sure web fonts (Google Fonts) are loaded before measuring and
  // drawing text; falls back silently when unavailable.
  const styles = resolveTextStyles(project.typography, project.palette);
  await ensureFontsLoaded([styles.title.fontFamily, styles.subtitle.fontFamily]);
  drawText(ctx, project, { trimW, trimH, offsetX, offsetY, pxPerMm });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) =>
        b
          ? resolve(b)
          : reject(new Error("The browser failed to encode the PNG.")),
      "image/png",
    );
  });
  return { blob, widthPx: dims.widthPx, heightPx: dims.heightPx };
}

/** Draw the artwork layer, if an SVG is loaded. */
async function drawArtwork(
  ctx: CanvasRenderingContext2D,
  project: Project,
  { trimW, trimH, offsetX, offsetY }: { trimW: number; trimH: number; offsetX: number; offsetY: number },
): Promise<void> {
  const artwork = project.artwork;
  if (!artwork.svgSource) return;

  const natural = getSvgNaturalSize(artwork.svgSource);
  const placement = resolveLayout(project).artwork;
  const rect = computeArtworkRect(placement, natural, trimW, trimH);
  // Resolve slot names / custom hex values to actual colours; the export
  // must match the preview, which resolves mappings against the palette.
  const mappedSvg = applyColorMappings(
    artwork.svgSource,
    resolveColorMappings(artwork.colorMappings, project.palette),
  );
  const img = new Image();
  img.decoding = "sync";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () =>
      reject(new Error("The artwork could not be rendered for export."));
    img.src = svgToDataUrl(mappedSvg);
  });
  ctx.drawImage(img, offsetX + rect.x, offsetY + rect.y, rect.width, rect.height);
}

/**
 * Draw wrapped title and subtitle text inside the padding area.
 *
 * Geometry (shared with the preview):
 *   - Horizontal: alignment pins text to the padded left/right edge; with
 *     centre alignment the layout x position is used.
 *   - Vertical: each text block is centred on its layout y position.
 */
function drawText(
  ctx: CanvasRenderingContext2D,
  project: Project,
  { trimW, trimH, offsetX, offsetY, pxPerMm }: { trimW: number; trimH: number; offsetX: number; offsetY: number; pxPerMm: number },
): void {
  const typo = project.typography;
  const layout = resolveLayout(project);
  const styles = resolveTextStyles(typo, project.palette);
  const titleStyle = styles.title;
  const subtitleStyle = styles.subtitle;
  const padding = project.document.paddingMm * pxPerMm;
  const titleSizePx = layout.title.size * pxPerMm;
  const subtitleSizePx = layout.subtitle.size * pxPerMm;
  const lineHeight = 1.15;
  const maxTextWidth = Math.max(trimW - padding * 2, 10);

  ctx.textBaseline = "middle";
  ctx.fillStyle = titleStyle.color;

  const anchorX =
    titleStyle.alignment === "left"
      ? offsetX + padding
      : titleStyle.alignment === "right"
        ? offsetX + trimW - padding
        : offsetX + layout.title.x * trimW;
  ctx.textAlign = titleStyle.alignment === "left" ? "left" : titleStyle.alignment === "right" ? "right" : "center";

  // Title block: vertically centred on the layout title position.
  const titleLines = wrapText(typo.title, maxTextWidth / titleSizePx, titleStyle.fontFamily, titleStyle.decorations.weight);
  const titleLineHeight = titleSizePx * lineHeight;
  const titleBlockTop = offsetY + layout.title.y * trimH - (titleLines.length * titleLineHeight) / 2;

  ctx.font = [
    titleStyle.decorations.italic ? "italic" : "",
    `${titleStyle.decorations.weight} ${titleSizePx}px`,
    titleStyle.fontFamily,
  ].filter(Boolean).join(" ");
  if (titleStyle.decorations.letterSpacing) {
    ctx.letterSpacing = `${titleStyle.decorations.letterSpacing * titleSizePx}px`;
  }
  let y = titleBlockTop + titleLineHeight / 2;
  for (const line of titleLines) {
    const drawLine = titleStyle.decorations.uppercase ? line.toUpperCase() : line;
    ctx.fillText(drawLine, anchorX, y);
    if (titleStyle.decorations.underline) {
      const metrics = ctx.measureText(drawLine);
      const underlineY = y + titleSizePx * 0.12;
      ctx.fillRect(
        titleStyle.alignment === "left" ? anchorX : anchorX - metrics.width,
        underlineY,
        metrics.width,
        Math.max(1, titleSizePx * 0.05),
      );
    }
    y += titleLineHeight;
  }
  ctx.letterSpacing = "0px";

  // Subtitle block: vertically centred on the layout subtitle position.
  if (typo.subtitle) {
    const subtitleWeight = Math.max(100, subtitleStyle.decorations.weight);
    const subtitleLines = wrapText(
      typo.subtitle,
      maxTextWidth / subtitleSizePx,
      subtitleStyle.fontFamily,
      subtitleWeight,
    );
    const subtitleLineHeight = subtitleSizePx * lineHeight;
    const subtitleBlockTop = offsetY + layout.subtitle.y * trimH - (subtitleLines.length * subtitleLineHeight) / 2;

    const subtitleAnchorX =
      subtitleStyle.alignment === "left"
        ? offsetX + padding
        : subtitleStyle.alignment === "right"
          ? offsetX + trimW - padding
          : offsetX + layout.subtitle.x * trimW;

    ctx.fillStyle = subtitleStyle.color;
    ctx.textAlign = subtitleStyle.alignment === "left" ? "left" : subtitleStyle.alignment === "right" ? "right" : "center";
    ctx.font = [
      subtitleStyle.decorations.italic ? "italic" : "",
      `${subtitleWeight} ${subtitleSizePx}px`,
      subtitleStyle.fontFamily,
    ].filter(Boolean).join(" ");
    if (subtitleStyle.decorations.letterSpacing) {
      ctx.letterSpacing = `${subtitleStyle.decorations.letterSpacing * subtitleSizePx}px`;
    }
    y = subtitleBlockTop + subtitleLineHeight / 2;
    for (const line of subtitleLines) {
      const drawLine = subtitleStyle.decorations.uppercase ? line.toUpperCase() : line;
      ctx.fillText(drawLine, subtitleAnchorX, y);
      if (subtitleStyle.decorations.underline) {
        const metrics = ctx.measureText(drawLine);
        const underlineY = y + subtitleSizePx * 0.12;
        ctx.fillRect(
          subtitleStyle.alignment === "left" ? subtitleAnchorX : subtitleAnchorX - metrics.width,
          underlineY,
          metrics.width,
          Math.max(1, subtitleSizePx * 0.05),
        );
      }
      y += subtitleLineHeight;
    }
    ctx.letterSpacing = "0px";
  }
}

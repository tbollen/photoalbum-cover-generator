/**
 * Export pipeline: renders the cover composition to a high-resolution PNG.
 *
 * The export draws the same composition as the preview (background, artwork,
 * title, subtitle) at pixel dimensions derived from physical size and DPI.
 * Print guides are never included in the export.
 */

import { exportPixelDimensions, isLargeExport } from "../project/dimensions.js";
import { svgToDataUrl } from "../artwork/svgUtils.js";

/**
 * Render the cover to a PNG Blob.
 *
 * @param {Object} project - full project state (see projectSchema.js)
 * @param {Object} options
 * @param {number} [options.dpi] - override project DPI for this export
 * @param {boolean} [options.includeBleed=false] - add bleed margins around the trim area
 * @returns {Promise<{blob: Blob, widthPx: number, heightPx: number}>}
 */
export async function exportCoverPng(
  project,
  { dpi, includeBleed = false } = {},
) {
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
  drawText(ctx, project, { trimW, trimH, offsetX, offsetY, pxPerMm });

  const blob = await new Promise((resolve, reject) => {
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
async function drawArtwork(ctx, project, { trimW, trimH, offsetX, offsetY }) {
  const artwork = project.artwork;
  if (!artwork.svgSource) return;

  const img = new Image();
  img.decoding = "sync";
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () =>
      reject(new Error("The artwork could not be rendered for export."));
    img.src = svgToDataUrl(artwork.svgSource);
  });

  // Natural size from the SVG's intrinsic dimensions, falling back to the
  // viewBox or a square default so aspect ratio is preserved.
  const natural = getSvgNaturalSize(artwork.svgSource);
  const scale = artwork.scale ?? 1;
  const drawW = natural.width * scale;
  const drawH = natural.height * scale;
  const x = offsetX + artwork.x * trimW - drawW / 2;
  const y = offsetY + artwork.y * trimH - drawH / 2;
  ctx.drawImage(img, x, y, drawW, drawH);
}

/** Draw title and subtitle text. */
function drawText(ctx, project, { trimW, trimH, offsetX, offsetY, pxPerMm }) {
  const typo = project.typography;
  // Font sizes are stored in millimetres of cap-height intent; convert so the
  // exported text matches the preview proportionally.
  const fontSizePx = typo.fontSize * pxPerMm;
  const alignMap = { left: "left", center: "center", right: "right" };
  ctx.textAlign = alignMap[typo.alignment] ?? "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = typo.color;
  ctx.font = `${typo.fontWeight} ${fontSizePx}px ${typo.fontFamily}`;

  const anchorX =
    offsetX + typo.alignment === "left" ? offsetX : offsetX + trimW / 2;
  const titleX =
    typo.alignment === "left" ? offsetX + trimW * 0.05 : offsetX + trimW / 2;
  const titleY = offsetY + trimH * 0.5;
  if (typo.title) {
    ctx.fillText(typo.title, titleX, titleY);
  }
  if (typo.subtitle) {
    ctx.font = `${Math.max(400, typo.fontWeight - 200)} ${fontSizePx * 0.5}px ${typo.fontFamily}`;
    ctx.fillText(typo.subtitle, titleX, titleY + fontSizePx * 0.9);
  }
}

/** Read intrinsic dimensions from an SVG string (width/height or viewBox). */
function getSvgNaturalSize(svgString) {
  try {
    const doc = new DOMParser().parseFromString(svgString, "image/svg+xml");
    const root = doc.documentElement;
    const wAttr = parseFloat(root.getAttribute("width"));
    const hAttr = parseFloat(root.getAttribute("height"));
    if (
      Number.isFinite(wAttr) &&
      Number.isFinite(hAttr) &&
      wAttr > 0 &&
      hAttr > 0
    ) {
      return { width: wAttr, height: hAttr };
    }
    const viewBox = (root.getAttribute("viewBox") ?? "")
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (viewBox.length === 4 && viewBox.every((n) => Number.isFinite(n))) {
      return { width: viewBox[2], height: viewBox[3] };
    }
  } catch {
    // fall through to default
  }
  return { width: 100, height: 100 };
}

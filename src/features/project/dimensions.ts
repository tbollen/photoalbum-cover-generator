/**
 * Physical dimension handling.
 *
 * Millimetres are the canonical internal unit. User-entered values in the
 * selected display unit are converted to millimetres once, at input time.
 * Values stored in project state are always millimetres.
 */

export const UNITS = ["mm", "cm", "in"] as const;

export type Unit = (typeof UNITS)[number];

/** Conversion factors from a unit to millimetres. */
const TO_MM: Record<Unit, number> = { mm: 1, cm: 10, in: 25.4 };

/** Convert a value from the given unit to millimetres. */
export function toMillimetres(value: number, unit: Unit): number {
  const factor = TO_MM[unit];
  if (!factor) throw new Error(`Unknown unit: ${unit}`);
  return value * factor;
}

/** Convert a millimetre value to the given unit for display. */
export function fromMillimetres(mm: number, unit: Unit): number {
  const factor = TO_MM[unit];
  if (!factor) throw new Error(`Unknown unit: ${unit}`);
  return mm / factor;
}

/**
 * Validate a physical dimension in millimetres.
 * Returns an error message string, or null when valid.
 *
 * Rules: must be a finite number, greater than zero, and no larger than
 * 2000 mm (a generous ceiling well above any realistic album cover; also
 * keeps DPI-based raster exports within browser canvas limits).
 */
export function validateDimensionMm(mm: unknown, label = "Dimension"): string | null {
  if (typeof mm !== "number" || !Number.isFinite(mm)) {
    return `${label} must be a number.`;
  }
  if (mm <= 0) {
    return `${label} must be greater than zero.`;
  }
  if (mm > 2000) {
    return `${label} must be 2000 mm or less.`;
  }
  return null;
}

/**
 * Validate a DPI value for raster export.
 * Returns an error message string, or null when valid.
 */
export function validateDpi(dpi: unknown): string | null {
  if (typeof dpi !== "number" || !Number.isFinite(dpi) || dpi < 72 || dpi > 1200) {
    return "DPI must be between 72 and 1200.";
  }
  return null;
}

/**
 * Convert millimetres to pixels at a given DPI.
 *   pixels = (mm / 25.4) * DPI
 * The result is rounded to an integer at the final rasterisation step.
 */
export function mmToPixels(mm: number, dpi: number): number {
  return Math.round((mm / 25.4) * dpi);
}

export interface PixelDimensions {
  widthPx: number;
  heightPx: number;
}

/**
 * Estimate the pixel dimensions of an export, including optional bleed.
 * Returns { widthPx, heightPx } or null when inputs are invalid.
 */
export function exportPixelDimensions({
  widthMm,
  heightMm,
  bleedMm = 0,
  dpi,
}: {
  widthMm: number;
  heightMm: number;
  bleedMm?: number;
  dpi: number;
}): PixelDimensions | null {
  if (validateDpi(dpi)) return null;
  const w = widthMm + bleedMm * 2;
  const h = heightMm + bleedMm * 2;
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0)
    return null;
  return { widthPx: mmToPixels(w, dpi), heightPx: mmToPixels(h, dpi) };
}

/**
 * Warn threshold for raster exports. Exports above roughly 100 megapixels
 * risk browser canvas failures; the UI should confirm before attempting.
 */
export const LARGE_EXPORT_PIXEL_LIMIT = 100_000_000;

/** True when an export's total pixel count is at or above the safe threshold. */
export function isLargeExport({ widthPx, heightPx }: PixelDimensions): boolean {
  return widthPx * heightPx >= LARGE_EXPORT_PIXEL_LIMIT;
}

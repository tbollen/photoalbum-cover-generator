/**
 * Text measurement and wrapping for cover text.
 *
 * The browser's canvas measureText API is used to estimate rendered text
 * width so long titles can be wrapped onto multiple lines instead of
 * overflowing the cover. Measurement happens in a hidden off-screen canvas
 * shared across calls.
 */

let measureCanvas: HTMLCanvasElement | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measureCanvas) {
    measureCanvas = document.createElement("canvas");
  }
  return measureCanvas.getContext("2d");
}

/**
 * Measure the width of a text string in the same units the font size is
 * given in (i.e. a font size of 32 yields widths in "32px" units).
 * Returns 0 when no DOM is available (tests).
 */
export function measureTextWidth(text: string, fontFamily: string, fontWeight: number): number {
  const ctx = getMeasureContext();
  if (!ctx) return 0;
  ctx.font = `${fontWeight} 100px ${fontFamily}`;
  return ctx.measureText(text).width / 100;
}

/**
 * Wrap text into lines that fit within maxWidth (in font-size units).
 *
 * Words longer than a full line are kept on their own line (not broken).
 * Returns an empty array for empty input. When no DOM is available the
 * text is returned as a single line so callers still render something.
 */
export function wrapText(
  text: string,
  maxWidth: number,
  fontFamily: string,
  fontWeight: number,
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const paragraphs = trimmed.split(/\n+/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      const width = measureTextWidth(candidate, fontFamily, fontWeight);
      if (width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [trimmed];
}

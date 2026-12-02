/**
 * Colour parsing, conversion, and formatting utilities.
 *
 * All harmony maths operates on HSL because hue rotation is the basis of
 * colour harmony. Hex is the canonical string format used in project files
 * and the UI.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** Parse a hex colour string to {r,g,b} (0-255). Returns null when invalid. */
export function parseHex(hex: unknown): Rgb | null {
  if (typeof hex !== "string") return null;
  let value = hex.trim();
  if (value.startsWith("#")) value = value.slice(1);
  // Accept 3-digit shorthand (#abc) and expand it.
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    value = value
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return { r, g, b };
}

/** Clamp a number into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Convert {r,g,b} 0-255 to {h,s,l} with h in [0,360), s/l in [0,100]. */
export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / d + 2) * 60;
        break;
      default:
        h = ((rn - gn) / d + 4) * 60;
    }
  }
  return { h: ((h % 360) + 360) % 360, s: s * 100, l: l * 100 };
}

function hueToRgbComponent(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

/** Convert {h,s,l} (h in [0,360), s/l in [0,100]) to {r,g,b} 0-255. */
export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hueToRgbComponent(p, q, hn + 1 / 3) * 255),
    g: Math.round(hueToRgbComponent(p, q, hn) * 255),
    b: Math.round(hueToRgbComponent(p, q, hn - 1 / 3) * 255),
  };
}

/** Format {r,g,b} as lowercase #rrggbb. */
export function rgbToHex({ r, g, b }: Rgb): string {
  const to2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

/** Parse any supported colour string to hex, or null when invalid. */
export function toHex(color: unknown): string | null {
  const rgb = parseHex(color);
  return rgb ? rgbToHex(rgb) : null;
}

/** Normalise a hex string to #rrggbb lowercase, or null when invalid. */
export function normalizeHex(hex: unknown): string | null {
  return toHex(hex);
}

/** Convert hex to an {h,s,l} object. Returns null for invalid input. */
export function hexToHsl(hex: string): Hsl | null {
  const rgb = parseHex(hex);
  return rgb ? rgbToHsl(rgb) : null;
}

/** Convert an {h,s,l} object to a hex string. */
export function hslToHex(hsl: Hsl): string {
  return rgbToHex(hslToRgb(hsl));
}

/** WCAG relative luminance of a hex colour. */
export function relativeLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
  );
}

/**
 * WCAG contrast ratio between two hex colours.
 * Returns null when either colour is invalid.
 */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const parsedA = parseHex(a);
  const parsedB = parseHex(b);
  if (!parsedA || !parsedB) return null;
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Suggest #1a1a1a or #ffffff, whichever reads better on the background. */
export function suggestReadableTextColor(background: string): string {
  const dark = "#1a1a1a";
  const light = "#ffffff";
  const darkRatio = contrastRatio(dark, background) ?? 0;
  const lightRatio = contrastRatio(light, background) ?? 0;
  return lightRatio >= darkRatio ? light : dark;
}

/** Cached result of the alpha() feature detection. */
let alphaFnSupported: boolean | null = null;

/**
 * Whether the browser supports the CSS alpha() relative-colour function
 * (Chrome 152+, Firefox 155+, Safari 27+). Checked once and cached.
 */
function supportsAlphaFunction(): boolean {
  if (alphaFnSupported === null) {
    alphaFnSupported =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("color", "alpha(from #000000 / 50%)");
  }
  return alphaFnSupported;
}

/**
 * Build a CSS colour value that keeps `hex` but replaces its alpha.
 *
 * Prefers the CSS alpha() relative-colour function, e.g.
 * "alpha(from #B64D48 / 50%)". On browsers without alpha() support the
 * equivalent relative-colour syntax "rgb(from #B64D48 r g b / 0.5)" is
 * emitted instead — same result, wider support. Both forms work in SVG
 * fill/stroke attributes and as canvas fillStyle.
 *
 * @param hex - origin colour as #rrggbb
 * @param alpha - opacity between 0 and 1
 * @returns CSS colour value usable in fill/stroke/fillStyle
 */
export function withAlpha(hex: string, alpha: number): string {
  const clamped = Math.min(1, Math.max(0, alpha));
  if (supportsAlphaFunction()) {
    return `alpha(from ${hex} / ${Math.round(clamped * 100)}%)`;
  }
  return `rgb(from ${hex} r g b / ${clamped})`;
}

/** True when text/background contrast meets the 3:1 large-text threshold. */
export function isTextReadable(text: string, background: string): boolean {
  const ratio = contrastRatio(text, background);
  return ratio !== null && ratio >= 3;
}

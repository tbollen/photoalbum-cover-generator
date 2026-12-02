/**
 * Colour parsing, conversion, and formatting utilities.
 *
 * All harmony maths operates on HSL because hue rotation is the basis of
 * colour harmony. Hex is the canonical string format used in project files
 * and the UI.
 */

/** Parse a hex colour string to {r,g,b} (0-255). Returns null when invalid. */
export function parseHex(hex) {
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
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Convert {r,g,b} 0-255 to {h,s,l} with h in [0,360), s/l in [0,100]. */
export function rgbToHsl({ r, g, b }) {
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

function hueToRgbComponent(p, q, t) {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

/** Convert {h,s,l} (h in [0,360), s/l in [0,100]) to {r,g,b} 0-255. */
export function hslToRgb({ h, s, l }) {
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
export function rgbToHex({ r, g, b }) {
  const to2 = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

/** Parse any supported colour string to hex, or null when invalid. */
export function toHex(color) {
  const rgb = parseHex(color);
  return rgb ? rgbToHex(rgb) : null;
}

/** Normalise a hex string to #rrggbb lowercase, or null when invalid. */
export function normalizeHex(hex) {
  return toHex(hex);
}

/** Convert hex to an {h,s,l} object. Returns null for invalid input. */
export function hexToHsl(hex) {
  const rgb = parseHex(hex);
  return rgb ? rgbToHsl(rgb) : null;
}

/** Convert an {h,s,l} object to a hex string. */
export function hslToHex(hsl) {
  return rgbToHex(hslToRgb(hsl));
}

/** WCAG relative luminance of a hex colour. */
export function relativeLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const channel = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
  );
}

/**
 * WCAG contrast ratio between two hex colours (1 to 21).
 * Returns null when either colour is invalid.
 */
export function contrastRatio(hexA, hexB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return null;
  const la = relativeLuminance(rgbToHex(a));
  const lb = relativeLuminance(rgbToHex(b));
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Suggest a readable text colour for a given background.
 * Returns the better of near-black or near-white by WCAG contrast.
 */
export function suggestReadableTextColor(backgroundHex) {
  const dark = "#1a1a1a";
  const light = "#ffffff";
  const darkRatio = contrastRatio(backgroundHex, dark) ?? 0;
  const lightRatio = contrastRatio(backgroundHex, light) ?? 0;
  return lightRatio >= darkRatio ? light : dark;
}

/**
 * True when text of the given colour on the given background meets the
 * WCAG AA threshold for large text (3:1). Cover titles are typically large.
 */
export function isTextReadable(textHex, backgroundHex) {
  const ratio = contrastRatio(textHex, backgroundHex);
  return ratio !== null && ratio >= 3;
}

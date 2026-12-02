/**
 * SVG import, sanitisation, and colour handling.
 *
 * Uploaded SVGs are untrusted input. Sanitisation removes:
 *   - <script> elements and any element named like a script
 *   - event-handler attributes (on*)
 *   - javascript: and other unsafe URL schemes in href/xlink:href
 *   - <foreignObject> elements
 *   - external resource references (http/https/file URLs in href)
 *
 * The sanitised markup is rendered via an <img> with a data: URL, which the
 * browser treats as a non-executable document — scripts inside never run.
 * This is the primary defence; attribute stripping is defence in depth.
 */

/** Elements removed entirely during sanitisation. */
const REMOVED_TAGS = [
  "script",
  "foreignObject",
  "iframe",
  "embed",
  "object",
  "listener",
];

/** URL schemes that must never appear in href-style attributes. */
const UNSAFE_URL = /^\s*(javascript|data(?!:image\/)|vbscript|file):/i;

/** href-style attributes checked for unsafe URL schemes. */
const URL_ATTRS = ["href", "xlink:href", "src", "action", "formaction"];

/**
 * Sanitise an SVG string. Returns the sanitised markup, or throws an Error
 * with a user-facing message when the input is not usable SVG.
 */
export function sanitizeSvg(svgString: unknown): string {
  if (typeof svgString !== "string" || svgString.trim() === "") {
    throw new Error("The file is empty.");
  }
  if (svgString.length > 5_000_000) {
    throw new Error("The SVG file is too large (limit 5 MB).");
  }

  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(svgString, "image/svg+xml");
  } catch {
    throw new Error("The file could not be parsed as SVG.");
  }
  if (doc.querySelector("parsererror")) {
    throw new Error("The file is not valid SVG (XML parse error).");
  }
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg") {
    throw new Error("The file does not contain an <svg> element.");
  }

  // Remove dangerous elements entirely, including their children.
  for (const tag of REMOVED_TAGS) {
    for (const el of [...root.getElementsByTagName(tag)]) {
      el.remove();
    }
  }
  // Also remove any element whose local name contains "script" (e.g. namespaced).
  for (const el of [...root.getElementsByTagName("*")]) {
    if (el.nodeName.toLowerCase().includes("script")) el.remove();
  }

  // Strip event handlers and unsafe URLs from every remaining element.
  for (const el of [...root.getElementsByTagName("*"), root]) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRS.includes(name)) {
        const value = attr.value.trim();
        if (UNSAFE_URL.test(value) || /^https?:\/\//i.test(value)) {
          el.removeAttribute(attr.name);
        }
      }
    }
  }

  return new XMLSerializer().serializeToString(root);
}

/** Extract fill/stroke colour values used in an SVG string. */
export function extractSvgColors(svgString: string): string[] {
  const colors = new Map<string, number>();
  const add = (value: string) => {
    const v = value.trim().toLowerCase();
    if (
      /^#[0-9a-f]{3,8}$/.test(v) ||
      /^rgba?\(/.test(v) ||
      /^hsla?\(/.test(v)
    ) {
      colors.set(v, (colors.get(v) ?? 0) + 1);
    }
  };
  // Attribute-based colours: fill="..." and stroke="...".
  const attrPattern = /(fill|stroke)\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = attrPattern.exec(svgString)) !== null) {
    if (match[2].trim().toLowerCase() !== "none") add(match[2]);
  }
  // CSS-based colours inside <style> blocks.
  const cssPattern = /(fill|stroke)\s*:\s*([^;}\s]+)/gi;
  while ((match = cssPattern.exec(svgString)) !== null) {
    if (match[2].trim().toLowerCase() !== "none") add(match[2]);
  }
  return [...colors.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([color]) => color);
}

/**
 * Resolve stored colour mappings to actual hex values.
 *
 * A mapping value is either a palette slot name ("primary", "secondary",
 * "tertiary") or a custom hex colour ("#rrggbb"). Slot names are resolved
 * against the current palette so palette edits propagate to mapped artwork;
 * unknown slots or empty palette entries are dropped.
 *
 * @param mappings - original colour -> slot name or custom hex
 * @param palette - current palette providing the slot hex values
 * @returns original colour -> replacement hex, ready for applyColorMappings
 */
export function resolveColorMappings(
  mappings: Record<string, string> | undefined,
  palette: { primary: string; secondary: string; tertiary: string },
): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const [original, value] of Object.entries(mappings ?? {})) {
    if (!value) continue;
    if (value.startsWith("#")) {
      resolved[original] = value;
    } else if (value === "primary" || value === "secondary" || value === "tertiary") {
      const hex = palette[value];
      if (hex) resolved[original] = hex;
    }
  }
  return resolved;
}

/**
 * Apply colour mappings to an SVG string.
 *
 * @param svgString - sanitised SVG markup
 * @param mappings - original colour -> replacement hex
 * @returns SVG markup with colours replaced
 */
export function applyColorMappings(
  svgString: string,
  mappings: Record<string, string>,
): string {
  let result = svgString;
  for (const [original, replacement] of Object.entries(mappings)) {
    if (!replacement) continue;
    // Escape regex-special characters in the original colour string.
    const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(
      new RegExp(`(fill|stroke)(\\s*=\\s*["'])${escaped}(["'])`, "gi"),
      `$1$2${replacement}$3`,
    );
    result = result.replace(
      new RegExp(`(fill|stroke)(\\s*:\\s*)${escaped}(?=[;}\\s])`, "gi"),
      `$1$2${replacement}`,
    );
  }
  return result;
}

/** Encode SVG markup as a data URL suitable for an <img src>. */
export function svgToDataUrl(svgString: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

/** Read intrinsic dimensions from an SVG string (width/height or viewBox). */
export function getSvgNaturalSize(svgString: string): { width: number; height: number } {
  try {
    const doc = new DOMParser().parseFromString(svgString, "image/svg+xml");
    const root = doc.documentElement;
    const wAttr = parseFloat(root.getAttribute("width") ?? "");
    const hAttr = parseFloat(root.getAttribute("height") ?? "");
    if (Number.isFinite(wAttr) && Number.isFinite(hAttr) && wAttr > 0 && hAttr > 0) {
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

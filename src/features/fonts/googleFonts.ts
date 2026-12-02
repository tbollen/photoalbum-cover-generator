/**
 * Google Fonts integration: validate and add font families, parse embed
 * codes, inject <link> tags so the browser loads the fonts, and wait for
 * them to be ready before measuring/wrapping text or exporting.
 *
 * The css2 endpoint (fonts.googleapis.com/css2) is the only Google Fonts
 * endpoint that sends CORS headers, so it doubles as a keyless validator:
 * a request for an unknown family returns HTTP 400, and the returned CSS
 * reveals which weights and styles the family actually has. There is no
 * keyless way to fetch the full catalogue from a browser (the metadata
 * endpoint blocks cross-origin requests), so family names are typed or
 * pasted rather than searched from a list.
 */

export interface GoogleFont {
  /** Font family name as used in CSS, e.g. "Playfair Display". */
  family: string;
  /** Weights the family actually serves (from the css2 response). */
  weights: number[];
  italic: boolean;
}

const CSS2_URL = "https://fonts.googleapis.com/css2";

/** Well-known families offered as one-click suggestions. */
export const POPULAR_FAMILIES = [
  "Playfair Display",
  "Lora",
  "Merriweather",
  "Cormorant Garamond",
  "Libre Baskerville",
  "Cinzel",
  "Montserrat",
  "Raleway",
  "Lato",
  "Open Sans",
  "Poppins",
  "Nunito",
  "Work Sans",
  "Inter",
  "Dancing Script",
  "Great Vibes",
  "Caveat",
  "Bebas Neue",
  "Oswald",
  "Quicksand",
] as const;

/** Module-level cache: family name -> discovered metadata. */
const probeCache = new Map<string, GoogleFont | null>();
const probePromises = new Map<string, Promise<GoogleFont | null>>();

/**
 * Probe the css2 endpoint for a family: returns its served weights and
 * whether an italic style exists, or null when the family does not exist
 * (HTTP 400) or the request fails (offline). Results are cached.
 */
export async function probeGoogleFont(family: string): Promise<GoogleFont | null> {
  const name = family.trim();
  if (!name) return null;
  const cached = probeCache.get(name);
  if (cached !== undefined) return cached;
  const pending = probePromises.get(name);
  if (pending) return pending;

  const promise = (async () => {
    try {
      // Ask for every standard weight in both styles; css2 serves what the
      // family actually has and rejects (400) only when the family itself
      // is unknown. Range syntax (100..900) is rejected for static fonts,
      // but the explicit list is accepted for both static and variable.
      const axes = "0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900";
      const url = `${CSS2_URL}?family=${encodeURIComponent(name).replace(/%20/g, "+")}:ital,wght@${axes}&display=swap`;
      const response = await fetch(url);
      if (!response.ok) return null;
      const css = await response.text();
      const font = parseCss2Response(css, name);
      probeCache.set(name, font);
      return font;
    } catch {
      // Offline or blocked: not an error, just unknown.
      return null;
    } finally {
      probePromises.delete(name);
    }
  })();
  probePromises.set(name, promise);
  return promise;
}

/** Extract weights/italic from a css2 response body. */
function parseCss2Response(css: string, family: string): GoogleFont {
  const weights = new Set<number>();
  let italic = false;
  // Match @font-face blocks and pull out style/weight declarations.
  const blocks = css.match(/@font-face\s*{[^}]*}/g) ?? [];
  for (const block of blocks) {
    const style = block.match(/font-style:\s*([a-z]+)/)?.[1];
    const weight = block.match(/font-weight:\s*([\d ]+)/)?.[1];
    if (style === "italic") italic = true;
    if (weight) {
      // "400" or a variable range "400 900".
      const nums = weight.trim().split(/\s+/).map(Number);
      if (nums.length === 2) {
        for (let w = Math.ceil(nums[0] / 100) * 100; w <= nums[1]; w += 100) {
          weights.add(w);
        }
      } else if (nums.length === 1 && nums[0] > 0) {
        weights.add(nums[0]);
      }
    }
  }
  return {
    family,
    weights: weights.size ? [...weights].sort((a, b) => a - b) : [400, 700],
    italic,
  };
}

/**
 * Look up a family by (partial) name against the popular list, then probe
 * the css2 endpoint for the best match. Returns null when nothing matches.
 */
export async function searchGoogleFonts(query: string): Promise<GoogleFont | null> {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const match = POPULAR_FAMILIES.find((f) => f.toLowerCase().includes(q));
  const candidate = match ?? query.trim();
  return probeGoogleFont(candidate);
}

/**
 * Parse a Google Fonts <link> embed snippet and extract the css2 URL.
 * Accepts the full <link ...> tag, a bare URL, or an @import line.
 */
export function parseEmbedCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Full link tag: extract href.
  const hrefMatch = trimmed.match(/href\s*=\s*["']([^"']+)["']/i);
  if (hrefMatch) return hrefMatch[1];

  // @import url("...");
  const importMatch = trimmed.match(/@import\s+url\(\s*["']?([^"')]+)["']?\s*\)/i);
  if (importMatch) return importMatch[1];

  // Bare URL.
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  return null;
}

/** Extract the font families named in a css2 URL (decoded, in order). */
export function familiesFromCss2Url(url: string): string[] {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("fonts.googleapis.com")) return [];
    const families = parsed.searchParams.getAll("family");
    return families
      .map((f) => decodeURIComponent(f).split(":")[0].trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

/** Build a css2 URL for a family with the given weights (and italic). */
export function buildCss2Url(family: string, weights: number[], italic: boolean): string {
  const params = new URLSearchParams();
  const axisList = weights.map((w) => (italic ? `1,${w}` : `0,${w}`)).join(";");
  params.set("family", `${family}:ital,wght@${axisList}`);
  params.set("display", "swap");
  return `${CSS2_URL}?${params.toString()}`;
}

/** Ensure a <link rel="stylesheet"> exists for the given CSS URL. */
export function ensureStylesheet(url: string): void {
  if (typeof document === "undefined") return;
  const existing = document.querySelector<HTMLLinkElement>(
    `link[rel="stylesheet"][href="${CSS.escape(url)}"]`,
  );
  if (existing) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = url;
  document.head.appendChild(link);
}

/**
 * Load a Google font family (injecting its stylesheet if needed) and wait
 * until the requested weights are available via the Font Loading API.
 * Resolves even if loading fails so the UI never hangs; callers can treat
 * the font as unavailable in that case.
 */
export async function loadGoogleFont(
  family: string,
  weights: number[],
  italic = false,
): Promise<void> {
  if (typeof document === "undefined") return;
  ensureStylesheet(buildCss2Url(family, weights, italic));
  try {
    await document.fonts.load(`700 32px "${family}"`);
    await document.fonts.ready;
  } catch {
    // Font unavailable (offline, blocked): fall back silently.
  }
}

/**
 * Wait until every font family used by the project is loaded. Called before
 * text measurement/wrapping and before PNG export so canvas rendering uses
 * the real fonts.
 */
export async function ensureFontsLoaded(families: string[]): Promise<void> {
  if (typeof document === "undefined") return;
  await Promise.all(
    families.map(async (family) => {
      try {
        await document.fonts.load(`400 32px "${family}"`);
        await document.fonts.load(`700 32px "${family}"`);
      } catch {
        // Ignore: the fallback font will be used.
      }
    }),
  );
  try {
    await document.fonts.ready;
  } catch {
    // Ignore.
  }
}

/** True when the family string looks like a Google Fonts family (quoted or not). */
export function isGoogleFontFamily(fontFamily: string, known: Set<string>): boolean {
  const name = fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
  return known.has(name);
}

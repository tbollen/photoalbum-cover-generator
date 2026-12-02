/**
 * Project schema, defaults, validation, and (future) migration.
 *
 * The project file is portable JSON with a schemaVersion field. Importing
 * validates the structure and never trusts unknown fields blindly — extra
 * fields are preserved but not interpreted.
 */

import { normalizeHex, withAlpha } from "../colors/colorUtils.js";
import { isValidHarmonyMode } from "../colors/harmony.js";
import { UNITS, type Unit } from "./dimensions.js";
import { getLayoutPreset, LAYOUT_PRESETS } from "../layout/presets.js";

export const SCHEMA_VERSION = 1;

/**
 * Default artwork: a simple circle so new projects have something to place
 * and style immediately. Users can replace it with their own SVG at any
 * time (file upload or pasted markup).
 */
export const DEFAULT_ARTWORK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
  '<circle cx="50" cy="50" r="45" fill="#B64D48"/></svg>';

/** Artwork anchor point: where the artwork is pinned relative to its box. */
export type AnchorPoint =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export const ANCHOR_POINTS: AnchorPoint[] = [
  "top-left",
  "top-center",
  "top-right",
  "middle-left",
  "middle-center",
  "middle-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];

export type PaletteSlot = "primary" | "secondary" | "tertiary";
export type ColourSource = "generated" | "manual";
export type TextAlignment = "left" | "center" | "right";
/** Where a text colour comes from: a palette slot or a custom hex. */
export type TextColourSource = PaletteSlot | "custom";

export interface ProjectMeta {
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentSettings {
  coverMode: "front" | "wrap"; // wrap is Phase 2+
  widthMm: number;
  heightMm: number;
  spineWidthMm: number;
  unit: string;
  dpi: number;
  bleedMm: number;
  safeMarginMm: number;
  /** Inner padding (mm) that text must stay within. */
  paddingMm: number;
}

export interface Palette {
  primary: string;
  secondary: string;
  tertiary: string;
  harmony: string;
  secondarySource: ColourSource;
  tertiarySource: ColourSource;
}

export interface Artwork {
  svgSource: string;
  fileName: string;
  colorMappings: Record<string, string>;
  /** Horizontal centre of the artwork box, as a fraction of the trim width. */
  x: number;
  /** Vertical centre of the artwork box, as a fraction of the trim height. */
  y: number;
  /** Scale factor applied to the artwork's natural size. */
  scale: number;
  /** Where the artwork is pinned inside its box. Default: middle-center. */
  anchor: AnchorPoint;
}

/** Per-text decoration options shared by title and subtitle. */
export interface TextDecorations {
  /** CSS font-weight (100–900). */
  weight: number;
  italic: boolean;
  underline: boolean;
  /** Extra letter spacing in em units (can be negative). */
  letterSpacing: number;
  uppercase: boolean;
}

export interface Typography {
  title: string;
  subtitle: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  alignment: TextAlignment;
  color: string;
  /** Per-text overrides; undefined falls back to the title's value. */
  subtitleFontFamily?: string;
  subtitleAlignment?: TextAlignment;
  subtitleColor?: string;
  /** Per-text decorations; undefined falls back to the title's value. */
  subtitleDecorations?: Partial<TextDecorations>;
  /** Title decorations; weight defaults to fontWeight for compatibility. */
  titleDecorations?: Partial<TextDecorations>;
  /** Where the title colour comes from: a palette slot or a custom hex. */
  titleColourSource?: TextColourSource;
  /**
   * Title colour opacity (0–1); undefined or 1 means fully opaque. Applied
   * with the CSS alpha() relative-colour function at render time so the
   * colour keeps tracking its source (palette slot or custom hex).
   */
  titleColourAlpha?: number;
  /** Where the subtitle colour comes from; undefined inherits the title's. */
  subtitleColourSource?: TextColourSource;
  /**
   * Subtitle colour opacity (0–1); undefined inherits the title's value.
   * Applied like titleColourAlpha.
   */
  subtitleColourAlpha?: number;
  /**
   * Google Fonts used by this project: family name -> css2 URL to load.
   * Font family strings in fontFamily/subtitleFontFamily may reference
   * these; the app injects the stylesheets and waits for them before
   * rendering text or exporting.
   */
  googleFonts?: Record<string, string>;
}

export interface Layout {
  preset: string;
  /** Manual overrides of the preset's placement values. */
  overrides: {
    artwork: { x?: number; y?: number; scale?: number; anchor?: AnchorPoint };
    title: { x?: number; y?: number; size?: number; weight?: number };
    subtitle: { x?: number; y?: number; size?: number; weight?: number };
  };
}

export interface Project {
  schemaVersion: number;
  project: ProjectMeta;
  document: DocumentSettings;
  palette: Palette;
  artwork: Artwork;
  typography: Typography;
  layout: Layout;
}

/** Create a fresh default project state. */
export function createDefaultProject(): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    project: {
      name: "Untitled album",
      createdAt: now,
      updatedAt: now,
    },
    document: {
      coverMode: "front",
      widthMm: 210,
      heightMm: 297,
      spineWidthMm: 0,
      unit: "mm",
      dpi: 300,
      bleedMm: 3,
      safeMarginMm: 5,
      paddingMm: 10,
    },
    palette: {
      primary: "#285B50",
      secondary: "#B64D48",
      tertiary: "#D0A84D",
      harmony: "triadic",
      secondarySource: "generated",
      tertiarySource: "generated",
    },
    artwork: {
      svgSource: DEFAULT_ARTWORK_SVG,
      fileName: "default-circle.svg",
      colorMappings: {},
      x: 0.5,
      y: 0.5,
      scale: 1,
      anchor: "middle-center",
    },
    typography: {
      title: "Summer in Italy",
      subtitle: "",
      fontFamily: "Georgia, serif",
      fontSize: 32,
      fontWeight: 600,
      alignment: "center",
      color: "#FFFFFF",
      titleColourSource: "custom",
      googleFonts: {},
    },
    layout: {
      preset: "centered",
      overrides: { artwork: {}, title: {}, subtitle: {} },
    },
  };
}

/**
 * Fill in defaults for fields missing from an older/partial project file so
 * old saves keep working after new fields are introduced.
 */
export function applySchemaDefaults(data: Project): Project {
  const defaults = createDefaultProject();
  return {
    ...defaults,
    ...data,
    document: { ...defaults.document, ...data.document },
    palette: { ...defaults.palette, ...data.palette },
    artwork: { ...defaults.artwork, ...data.artwork },
    typography: { ...defaults.typography, ...data.typography },
    layout: {
      ...defaults.layout,
      ...data.layout,
      overrides: { ...defaults.layout.overrides, ...data.layout?.overrides },
    },
  };
}

/**
 * Validate an imported project object.
 * Returns { valid: true, project } or { valid: false, error }.
 */
export function validateProject(data: unknown): { valid: boolean; project?: Project; error?: string } {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      valid: false,
      error: "The file does not contain a project object.",
    };
  }
  const record = data as Record<string, unknown>;
  const version = record.schemaVersion;
  if (typeof version !== "number") {
    return {
      valid: false,
      error: "The file is missing a schemaVersion field.",
    };
  }
  if (version > SCHEMA_VERSION) {
    return {
      valid: false,
      error: `This project was created with a newer version (schema ${version}). Please update the application.`,
    };
  }
  if (version < SCHEMA_VERSION) {
    // Migration hooks go here when the schema changes.
    return {
      valid: false,
      error: `Schema version ${version} is no longer supported.`,
    };
  }
  const meta = record.project as Record<string, unknown> | undefined;
  if (typeof meta?.name !== "string") {
    return { valid: false, error: "The project has no valid name." };
  }
  const doc = (record.document ?? {}) as Record<string, unknown>;
  for (const key of ["widthMm", "heightMm"]) {
    const value = doc[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      return {
        valid: false,
        error: `Document field "${key}" must be a positive number.`,
      };
    }
  }
  if (doc.unit && !UNITS.includes(doc.unit as Unit)) {
    return { valid: false, error: `Unknown unit "${String(doc.unit)}".` };
  }
  const palette = (record.palette ?? {}) as Record<string, unknown>;
  for (const key of ["primary", "secondary", "tertiary"]) {
    if (palette[key] && !normalizeHex(palette[key] as string)) {
      return {
        valid: false,
        error: `Palette colour "${key}" is not a valid hex colour.`,
      };
    }
  }
  if (palette.harmony && !isValidHarmonyMode(palette.harmony as string)) {
    return {
      valid: false,
      error: `Unknown harmony mode "${String(palette.harmony)}".`,
    };
  }
  const layout = (record.layout ?? {}) as Record<string, unknown>;
  if (layout.preset && !getLayoutPreset(layout.preset as string)) {
    return {
      valid: false,
      error: `Unknown layout preset "${String(layout.preset)}".`,
    };
  }
  const artwork = (record.artwork ?? {}) as Record<string, unknown>;
  if (
    artwork.anchor !== undefined &&
    !ANCHOR_POINTS.includes(artwork.anchor as AnchorPoint)
  ) {
    return {
      valid: false,
      error: `Unknown artwork anchor "${String(artwork.anchor)}".`,
    };
  }
  return { valid: true, project: applySchemaDefaults(data as Project) };
}

/** Produce a serialisable copy of project state for saving. */
export function serializeProject(project: Project): Project {
  const copy = structuredClone(project);
  copy.project.updatedAt = new Date().toISOString();
  return copy;
}

/**
 * Effective per-text styles: the subtitle falls back to the title's font,
 * alignment, colour, and decorations when no per-text override is set.
 * Size comes from the layout (preset + overrides) and is resolved separately.
 */
export const DEFAULT_TEXT_DECORATIONS: TextDecorations = {
  weight: 400,
  italic: false,
  underline: false,
  letterSpacing: 0,
  uppercase: false,
};

export function resolveTextStyles(typography: Typography, palette?: Palette) {
  const titleDecorations: TextDecorations = {
    ...DEFAULT_TEXT_DECORATIONS,
    // fontWeight is the legacy/simple field; titleDecorations.weight (if set)
    // takes precedence.
    weight: typography.fontWeight,
    ...typography.titleDecorations,
  };
  const subtitleDecorations: TextDecorations = {
    ...titleDecorations,
    ...typography.subtitleDecorations,
  };

  const titleColorSource = typography.titleColourSource ?? "custom";
  const subtitleColorSource = typography.subtitleColourSource ?? titleColorSource;
  const titleAlpha = typography.titleColourAlpha;
  // The subtitle inherits the title's opacity unless it sets its own.
  const subtitleAlpha =
    typography.subtitleColourAlpha !== undefined
      ? typography.subtitleColourAlpha
      : titleAlpha;

  const fromSource = (source: TextColourSource, fallback: string): string => {
    if (palette && source !== "custom") return palette[source] || fallback;
    return fallback;
  };

  /** Apply the per-text opacity to a resolved hex colour. */
  const applyAlpha = (hex: string, alpha: number | undefined): string =>
    alpha !== undefined && alpha < 1 ? withAlpha(hex, alpha) : hex;

  return {
    title: {
      fontFamily: typography.fontFamily,
      alignment: typography.alignment,
      color: applyAlpha(fromSource(titleColorSource, typography.color), titleAlpha),
      colourSource: titleColorSource,
      decorations: titleDecorations,
    },
    subtitle: {
      fontFamily: typography.subtitleFontFamily ?? typography.fontFamily,
      alignment: typography.subtitleAlignment ?? typography.alignment,
      color: applyAlpha(
        fromSource(subtitleColorSource, typography.subtitleColor ?? typography.color),
        subtitleAlpha,
      ),
      colourSource: subtitleColorSource,
      decorations: subtitleDecorations,
    },
  };
}

/** Resolve the effective layout values: preset values with overrides applied. */
export function resolveLayout(project: Project) {
  const preset = getLayoutPreset(project.layout.preset) ?? LAYOUT_PRESETS[0];
  const o = project.layout.overrides;
  return {
    preset,
    artwork: {
      x: o.artwork.x ?? preset.artwork.x,
      y: o.artwork.y ?? preset.artwork.y,
      scale: o.artwork.scale ?? preset.artwork.scale,
      anchor: o.artwork.anchor ?? project.artwork.anchor,
    },
    title: {
      x: o.title.x ?? preset.title.x,
      y: o.title.y ?? preset.title.y,
      size: o.title.size ?? preset.title.size,
      weight: o.title.weight ?? preset.title.weight,
      spacing: preset.title.spacing,
    },
    subtitle: {
      x: o.subtitle.x ?? preset.subtitle.x,
      y: o.subtitle.y ?? preset.subtitle.y,
      size: o.subtitle.size ?? preset.subtitle.size,
      weight: o.subtitle.weight ?? preset.subtitle.weight,
      spacing: preset.subtitle.spacing,
    },
  };
}

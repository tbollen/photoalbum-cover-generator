/**
 * Project schema, defaults, validation, and (future) migration.
 *
 * The project file is portable JSON with a schemaVersion field. Importing
 * validates the structure and never trusts unknown fields blindly — extra
 * fields are preserved but not interpreted.
 */

import { normalizeHex } from "../colors/colorUtils.js";
import { isValidHarmonyMode } from "../colors/harmony.js";
import { UNITS } from "./dimensions.js";

export const SCHEMA_VERSION = 1;

/** Create a fresh default project state. */
export function createDefaultProject() {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    project: {
      name: "Untitled album",
      createdAt: now,
      updatedAt: now,
    },
    document: {
      coverMode: "front", // 'front' | 'wrap' (wrap is Phase 2+)
      widthMm: 210,
      heightMm: 297,
      spineWidthMm: 0,
      unit: "mm",
      dpi: 300,
      bleedMm: 3,
      safeMarginMm: 5,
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
      svgSource: "",
      fileName: "",
      colorMappings: {},
      x: 0.5,
      y: 0.5,
      scale: 1,
    },
    typography: {
      title: "Summer in Italy",
      subtitle: "",
      fontFamily: "Georgia, serif",
      fontSize: 32,
      fontWeight: 600,
      alignment: "center",
      color: "#FFFFFF",
    },
    layout: {
      preset: "centered",
    },
  };
}

/**
 * Validate an imported project object.
 * Returns { valid: true, project } or { valid: false, error }.
 */
export function validateProject(data) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      valid: false,
      error: "The file does not contain a project object.",
    };
  }
  const version = data.schemaVersion;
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
  if (typeof data.project?.name !== "string") {
    return { valid: false, error: "The project has no valid name." };
  }
  const doc = data.document ?? {};
  for (const key of ["widthMm", "heightMm"]) {
    const value = doc[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      return {
        valid: false,
        error: `Document field "${key}" must be a positive number.`,
      };
    }
  }
  if (doc.unit && !UNITS.includes(doc.unit)) {
    return { valid: false, error: `Unknown unit "${doc.unit}".` };
  }
  const palette = data.palette ?? {};
  for (const key of ["primary", "secondary", "tertiary"]) {
    if (palette[key] && !normalizeHex(palette[key])) {
      return {
        valid: false,
        error: `Palette colour "${key}" is not a valid hex colour.`,
      };
    }
  }
  if (palette.harmony && !isValidHarmonyMode(palette.harmony)) {
    return {
      valid: false,
      error: `Unknown harmony mode "${palette.harmony}".`,
    };
  }
  return { valid: true, project: data };
}

/** Produce a serialisable copy of project state for saving. */
export function serializeProject(project) {
  const copy = structuredClone(project);
  copy.project.updatedAt = new Date().toISOString();
  return copy;
}

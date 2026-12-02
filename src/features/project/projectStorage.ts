/**
 * Browser-storage persistence for the current project.
 *
 * "Save project" (floppy icon) stores the serialised project in
 * localStorage; on startup the app restores it so a refresh or accidental
 * close never loses work. The stored payload is validated with the same
 * schema check used for imported files, so a corrupted or outdated entry
 * falls back to the default project instead of crashing the app.
 */

import {
  applySchemaDefaults,
  serializeProject,
  validateProject,
  type Project,
} from "./projectSchema.js";

const STORAGE_KEY = "photoalbum-cover-generator.project";

/** Store the project in localStorage. Returns false if storage is unavailable. */
export function saveProjectToStorage(project: Project): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeProject(project)));
    return true;
  } catch {
    // Private browsing, quota exceeded, or storage disabled.
    return false;
  }
}

/**
 * Load the stored project, or null when absent/invalid/unreadable.
 * The payload passes through the same validation as an imported file.
 */
export function loadProjectFromStorage(): Project | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const result = validateProject(JSON.parse(raw));
    return result.valid && result.project ? applySchemaDefaults(result.project) : null;
  } catch {
    return null;
  }
}

/** Remove the stored project (used when the user imports a file explicitly). */
export function clearProjectStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do if storage is unavailable.
  }
}

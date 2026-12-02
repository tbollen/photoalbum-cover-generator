import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultProject, type Project } from "./projectSchema.js";
import {
  clearProjectStorage,
  loadProjectFromStorage,
  saveProjectToStorage,
} from "./projectStorage.js";

// Minimal localStorage stand-in (vitest runs in a node environment).
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

const stored: MemoryStorage = new MemoryStorage();

beforeEach(() => {
  vi.stubGlobal("localStorage", stored);
  stored.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const customProject = (): Project => {
  const project = createDefaultProject();
  project.project.name = "Summer in Italy";
  project.typography.title = "Ciao";
  return project;
};

describe("saveProjectToStorage", () => {
  it("stores the serialised project and reports success", () => {
    expect(saveProjectToStorage(customProject())).toBe(true);
    expect(stored.getItem("photoalbum-cover-generator.project")).toContain("Summer in Italy");
  });

  it("returns false when localStorage throws", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("quota");
      },
    });
    expect(saveProjectToStorage(customProject())).toBe(false);
  });
});

describe("loadProjectFromStorage", () => {
  it("round-trips a saved project", () => {
    const project = customProject();
    saveProjectToStorage(project);
    const loaded = loadProjectFromStorage();
    expect(loaded?.project.name).toBe("Summer in Italy");
    expect(loaded?.typography.title).toBe("Ciao");
  });

  it("returns null when nothing is stored", () => {
    expect(loadProjectFromStorage()).toBeNull();
  });

  it("returns null for corrupted JSON", () => {
    stored.setItem("photoalbum-cover-generator.project", "{not json");
    expect(loadProjectFromStorage()).toBeNull();
  });

  it("returns null for JSON that fails schema validation", () => {
    stored.setItem(
      "photoalbum-cover-generator.project",
      JSON.stringify({ schemaVersion: 1, nonsense: true }),
    );
    expect(loadProjectFromStorage()).toBeNull();
  });

  it("returns null when localStorage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(loadProjectFromStorage()).toBeNull();
  });
});

describe("clearProjectStorage", () => {
  it("removes the stored project", () => {
    saveProjectToStorage(customProject());
    clearProjectStorage();
    expect(loadProjectFromStorage()).toBeNull();
  });

  it("does not throw when localStorage throws", () => {
    vi.stubGlobal("localStorage", {
      removeItem: () => {
        throw new Error("blocked");
      },
    });
    expect(() => clearProjectStorage()).not.toThrow();
  });
});

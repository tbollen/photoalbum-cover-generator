import { describe, it, expect } from "vitest";
import {
  createDefaultProject,
  validateProject,
  serializeProject,
  SCHEMA_VERSION,
} from "./projectSchema.js";

describe("createDefaultProject", () => {
  it("creates a valid project with current schema version", () => {
    const project = createDefaultProject();
    expect(project.schemaVersion).toBe(SCHEMA_VERSION);
    expect(validateProject(project).valid).toBe(true);
  });

  it("includes ISO timestamps", () => {
    const project = createDefaultProject();
    expect(project.project.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(project.project.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("validateProject", () => {
  const validProject = () => createDefaultProject();

  it("accepts a valid project", () => {
    expect(validateProject(validProject()).valid).toBe(true);
  });

  it("accepts missing optional fields", () => {
    const minimal = {
      schemaVersion: SCHEMA_VERSION,
      project: { name: "Test" },
      document: { widthMm: 210, heightMm: 297 },
    };
    expect(validateProject(minimal).valid).toBe(true);
  });

  it("rejects non-object input", () => {
    expect(validateProject(null).valid).toBe(false);
    expect(validateProject([1, 2]).valid).toBe(false);
    expect(validateProject("hello").valid).toBe(false);
  });

  it("rejects missing schemaVersion", () => {
    const data = validProject();
    delete data.schemaVersion;
    expect(validateProject(data).error).toMatch(/schemaVersion/);
  });

  it("rejects unsupported newer schema versions", () => {
    const data = validProject();
    data.schemaVersion = SCHEMA_VERSION + 1;
    expect(validateProject(data).error).toMatch(/newer version/);
  });

  it("rejects older schema versions", () => {
    const data = validProject();
    data.schemaVersion = SCHEMA_VERSION - 1;
    expect(validateProject(data).valid).toBe(false);
  });

  it("rejects invalid dimensions", () => {
    const data = validProject();
    data.document.widthMm = -10;
    expect(validateProject(data).error).toMatch(/widthMm/);
  });

  it("rejects invalid palette colours", () => {
    const data = validProject();
    data.palette.primary = "not-a-colour";
    expect(validateProject(data).error).toMatch(/primary/);
  });

  it("rejects unknown harmony modes", () => {
    const data = validProject();
    data.palette.harmony = "sparkly";
    expect(validateProject(data).error).toMatch(/harmony/);
  });

  it("rejects missing project name", () => {
    const data = validProject();
    delete data.project.name;
    expect(validateProject(data).error).toMatch(/name/);
  });

  it("rejects invalid JSON gracefully at the caller level", () => {
    // JSON.parse throws; ProjectControls catches it. Here we verify that
    // validateProject itself never throws on odd shapes.
    expect(() => validateProject(undefined)).not.toThrow();
    expect(() => validateProject(42)).not.toThrow();
  });
});

describe("serializeProject", () => {
  it("updates the updatedAt timestamp", async () => {
    const project = createDefaultProject();
    project.project.updatedAt = "2000-01-01T00:00:00.000Z";
    const serialized = serializeProject(project);
    expect(serialized.project.updatedAt).not.toBe("2000-01-01T00:00:00.000Z");
  });

  it("does not mutate the original", () => {
    const project = createDefaultProject();
    const before = project.project.updatedAt;
    serializeProject(project);
    expect(project.project.updatedAt).toBe(before);
  });

  it("preserves artwork source", () => {
    const project = createDefaultProject();
    project.artwork.svgSource = "<svg/>";
    const serialized = serializeProject(project);
    expect(serialized.artwork.svgSource).toBe("<svg/>");
  });
});

import { describe, it, expect } from "vitest";
import {
  createDefaultProject,
  validateProject,
  serializeProject,
  applySchemaDefaults,
  resolveLayout,
  resolveTextStyles,
  SCHEMA_VERSION,
  type Project,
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

  it("defaults the artwork anchor to middle-center", () => {
    const project = createDefaultProject();
    expect(project.artwork.anchor).toBe("middle-center");
  });

  it("defaults the document padding", () => {
    const project = createDefaultProject();
    expect(project.document.paddingMm).toBeGreaterThan(0);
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
    const data = validProject() as unknown as Record<string, unknown>;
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
    delete (data.project as unknown as Record<string, unknown>).name;
    expect(validateProject(data).error).toMatch(/name/);
  });

  it("rejects invalid JSON gracefully at the caller level", () => {
    // JSON.parse throws; ProjectControls catches it. Here we verify that
    // validateProject itself never throws on odd shapes.
    expect(() => validateProject(undefined)).not.toThrow();
    expect(() => validateProject(42)).not.toThrow();
  });
});

describe("applySchemaDefaults", () => {
  it("fills in missing sections from defaults", () => {
    const minimal = {
      schemaVersion: SCHEMA_VERSION,
      project: { name: "Test", createdAt: "2024-01-01T00:00:00.000Z", updatedAt: "2024-01-01T00:00:00.000Z" },
      document: { widthMm: 210, heightMm: 297 },
    } as unknown as Project;
    const filled = applySchemaDefaults(minimal);
    expect(filled.document.paddingMm).toBeGreaterThan(0);
    expect(filled.document.dpi).toBeGreaterThan(0);
    expect(filled.artwork.anchor).toBe("middle-center");
    expect(filled.palette.primary).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(filled.typography.title).toBeTruthy();
  });

  it("keeps explicitly provided values", () => {
    const project = createDefaultProject();
    project.document.paddingMm = 25;
    project.artwork.anchor = "top-left";
    const filled = applySchemaDefaults(project);
    expect(filled.document.paddingMm).toBe(25);
    expect(filled.artwork.anchor).toBe("top-left");
  });
});

describe("resolveLayout", () => {
  it("returns preset values when there are no overrides", () => {
    const project = createDefaultProject();
    const layout = resolveLayout(project);
    expect(layout.artwork.x).toBe(layout.preset.artwork.x);
    expect(layout.artwork.y).toBe(layout.preset.artwork.y);
    expect(layout.artwork.scale).toBe(layout.preset.artwork.scale);
    expect(layout.title.size).toBe(layout.preset.title.size);
    expect(layout.subtitle.size).toBe(layout.preset.subtitle.size);
  });

  it("merges individual overrides over the preset", () => {
    const project = createDefaultProject();
    project.layout.overrides.title.size = 99;
    project.layout.overrides.artwork.scale = 1.5;
    const layout = resolveLayout(project);
    expect(layout.title.size).toBe(99);
    expect(layout.artwork.scale).toBe(1.5);
    // Untouched values still come from the preset.
    expect(layout.title.x).toBe(layout.preset.title.x);
    expect(layout.artwork.x).toBe(layout.preset.artwork.x);
  });

  it("uses the artwork anchor override when present", () => {
    const project = createDefaultProject();
    project.layout.overrides.artwork.anchor = "top-right";
    expect(resolveLayout(project).artwork.anchor).toBe("top-right");
  });

  it("falls back to the project artwork anchor without an override", () => {
    const project = createDefaultProject();
    project.artwork.anchor = "bottom-left";
    expect(resolveLayout(project).artwork.anchor).toBe("bottom-left");
  });

  it("falls back to the first preset for unknown preset ids", () => {
    const project = createDefaultProject();
    project.layout.preset = "does-not-exist";
    const layout = resolveLayout(project);
    expect(layout.preset.id).toBeTruthy();
  });
});

describe("serializeProject", () => {
  it("updates the updatedAt timestamp", () => {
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

describe("resolveTextStyles colour alpha", () => {
  const palette = {
    primary: "#285B50",
    secondary: "#B64D48",
    tertiary: "#D0A84D",
    harmony: "triadic",
    secondarySource: "generated" as const,
    tertiarySource: "generated" as const,
  };

  it("keeps plain hex when no alpha is set", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "secondary" },
      palette,
    );
    expect(styles.title.color).toBe("#B64D48");
  });

  it("applies alpha to a palette-slot colour", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "secondary", titleColourAlpha: 0.5 },
      palette,
    );
    // alpha() when supported, rgb(from …) fallback otherwise.
    expect(styles.title.color).toEqual(
      expect.stringMatching(/^(alpha\(from #B64D48 \/ 50%\)|rgb\(from #B64D48 r g b \/ 0\.5\))$/),
    );
  });

  it("applies alpha to a custom colour", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "custom", titleColourAlpha: 0.25 },
      palette,
    );
    expect(styles.title.color).toEqual(
      expect.stringMatching(/^(alpha\(from #FFFFFF \/ 25%\)|rgb\(from #FFFFFF r g b \/ 0\.25\))$/),
    );
  });

  it("subtitle inherits the title alpha when it has none of its own", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "S", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "secondary", titleColourAlpha: 0.5 },
      palette,
    );
    expect(styles.subtitle.color).toEqual(
      expect.stringMatching(/^(alpha\(from #B64D48 \/ 50%\)|rgb\(from #B64D48 r g b \/ 0\.5\))$/),
    );
  });

  it("subtitle alpha overrides the title alpha", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "S", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "secondary", titleColourAlpha: 0.5, subtitleColourSource: "tertiary", subtitleColourAlpha: 0.75 },
      palette,
    );
    expect(styles.subtitle.color).toEqual(
      expect.stringMatching(/^(alpha\(from #D0A84D \/ 75%\)|rgb\(from #D0A84D r g b \/ 0\.75\))$/),
    );
  });

  it("alpha of 1 keeps the plain hex", () => {
    const styles = resolveTextStyles(
      { title: "T", subtitle: "", fontFamily: "serif", fontSize: 32, fontWeight: 600, alignment: "center", color: "#FFFFFF", titleColourSource: "secondary", titleColourAlpha: 1 },
      palette,
    );
    expect(styles.title.color).toBe("#B64D48");
  });
});

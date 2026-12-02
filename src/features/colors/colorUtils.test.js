import { describe, it, expect } from "vitest";
import {
  parseHex,
  rgbToHsl,
  hslToRgb,
  rgbToHex,
  normalizeHex,
  contrastRatio,
  suggestReadableTextColor,
  isTextReadable,
} from "./colorUtils.js";
import {
  generateHarmonyColors,
  rotateHue,
  isValidHarmonyMode,
  HARMONY_MODES,
} from "./harmony.js";

describe("parseHex", () => {
  it("parses 6-digit hex with and without #", () => {
    expect(parseHex("#285B50")).toEqual({ r: 40, g: 91, b: 80 });
    expect(parseHex("285B50")).toEqual({ r: 40, g: 91, b: 80 });
  });

  it("parses 3-digit shorthand", () => {
    expect(parseHex("#abc")).toEqual({ r: 170, g: 187, b: 204 });
  });

  it("accepts lowercase and uppercase", () => {
    expect(parseHex("#ffffff")).toEqual(parseHex("#FFFFFF"));
  });

  it("returns null for invalid input", () => {
    expect(parseHex("")).toBeNull();
    expect(parseHex("#12345")).toBeNull();
    expect(parseHex("#GGHHII")).toBeNull();
    expect(parseHex("red")).toBeNull();
    expect(parseHex(null)).toBeNull();
    expect(parseHex(123)).toBeNull();
  });
});

describe("rgbToHsl / hslToRgb round trip", () => {
  it("round-trips common colours", () => {
    for (const hex of [
      "#285B50",
      "#B64D48",
      "#D0A84D",
      "#000000",
      "#FFFFFF",
      "#FF0000",
    ]) {
      const rgb = parseHex(hex);
      const hsl = rgbToHsl(rgb);
      const back = hslToRgb(hsl);
      expect(rgbToHex(back)).toBe(hex.toLowerCase());
    }
  });

  it("handles pure black, white, and grey", () => {
    expect(rgbToHsl({ r: 0, g: 0, b: 0 })).toEqual({ h: 0, s: 0, l: 0 });
    expect(rgbToHsl({ r: 255, g: 255, b: 255 })).toEqual({
      h: 0,
      s: 0,
      l: 100,
    });
    expect(rgbToHsl({ r: 128, g: 128, b: 128 }).s).toBe(0);
  });
});

describe("normalizeHex", () => {
  it("normalises case and shorthand", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("FF00AA")).toBe("#ff00aa");
  });

  it("returns null for invalid values", () => {
    expect(normalizeHex("nope")).toBeNull();
    expect(normalizeHex("")).toBeNull();
  });
});

describe("contrastRatio", () => {
  it("black vs white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  });

  it("identical colours are 1:1", () => {
    expect(contrastRatio("#285B50", "#285B50")).toBeCloseTo(1, 5);
  });

  it("returns null for invalid colours", () => {
    expect(contrastRatio("zzz", "#ffffff")).toBeNull();
  });
});

describe("suggestReadableTextColor / isTextReadable", () => {
  it("suggests white on a dark background", () => {
    expect(suggestReadableTextColor("#1a1a2e")).toBe("#ffffff");
  });

  it("suggests dark on a light background", () => {
    expect(suggestReadableTextColor("#f5f0e6")).toBe("#1a1a1a");
  });

  it("flags unreadable combinations", () => {
    expect(isTextReadable("#285B50", "#285B50")).toBe(false);
    expect(isTextReadable("#ffffff", "#1a1a2e")).toBe(true);
  });
});

describe("rotateHue", () => {
  it("wraps around 0 and 360", () => {
    expect(rotateHue(350, 30)).toBe(20);
    expect(rotateHue(10, -30)).toBe(340);
    expect(rotateHue(0, 360)).toBe(0);
    expect(rotateHue(180, 180)).toBe(0);
    expect(rotateHue(0, -90)).toBe(270);
  });
});

describe("generateHarmonyColors", () => {
  const primary = "#285B50";

  it("supports all documented modes", () => {
    for (const mode of HARMONY_MODES) {
      const result = generateHarmonyColors(primary, mode);
      expect(result.secondary).toMatch(/^#[0-9a-f]{6}$/);
      expect(result.tertiary).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("never changes the primary colour", () => {
    for (const mode of HARMONY_MODES) {
      const result = generateHarmonyColors(primary, mode);
      expect(result.primary).toBeUndefined();
      expect(Object.values(result)).not.toContain(primary);
    }
  });

  it("triadic places hues at 120 and 240 degrees", () => {
    const result = generateHarmonyColors(primary, "triadic");
    const primaryHue = rgbToHsl(parseHex(primary)).h;
    const secHue = rgbToHsl(parseHex(result.secondary)).h;
    const terHue = rgbToHsl(parseHex(result.tertiary)).h;
    expect((secHue - primaryHue + 360) % 360).toBeCloseTo(120, 0);
    expect((terHue - primaryHue + 360) % 360).toBeCloseTo(240, 0);
  });

  it("complementary places hue at 180 degrees", () => {
    const result = generateHarmonyColors(primary, "complementary");
    const primaryHue = rgbToHsl(parseHex(primary)).h;
    const secHue = rgbToHsl(parseHex(result.secondary)).h;
    expect((secHue - primaryHue + 360) % 360).toBeCloseTo(180, 0);
  });

  it("monochromatic keeps the same hue", () => {
    const result = generateHarmonyColors(primary, "monochromatic");
    const primaryHue = rgbToHsl(parseHex(primary)).h;
    const secHue = rgbToHsl(parseHex(result.secondary)).h;
    // Hex output is 8-bit quantised, so allow a few degrees of drift.
    const delta = Math.min(
      (secHue - primaryHue + 360) % 360,
      (primaryHue - secHue + 360) % 360,
    );
    expect(delta).toBeLessThanOrEqual(3);
  });

  it("is deterministic for the same inputs", () => {
    const a = generateHarmonyColors(primary, "analogous");
    const b = generateHarmonyColors(primary, "analogous");
    expect(a).toEqual(b);
  });

  it("variants keep the same hue relationships", () => {
    const base = generateHarmonyColors(primary, "triadic", 0);
    const variant = generateHarmonyColors(primary, "triadic", 2);
    const hueOf = (hex) => rgbToHsl(parseHex(hex)).h;
    // Allow small drift from 8-bit hex quantisation.
    expect(
      Math.abs(hueOf(base.secondary) - hueOf(variant.secondary)),
    ).toBeLessThanOrEqual(3);
    expect(
      Math.abs(hueOf(base.tertiary) - hueOf(variant.tertiary)),
    ).toBeLessThanOrEqual(3);
  });

  it("handles hue wraparound near 0/360", () => {
    // Red (hue 0) with analogous -30 should wrap to 330.
    const result = generateHarmonyColors("#ff0000", "analogous");
    const secHue = rgbToHsl(parseHex(result.secondary)).h;
    expect(secHue).toBeCloseTo(330, 0);
  });

  it("works with very light and very dark primaries", () => {
    const light = generateHarmonyColors("#f0f0f0", "triadic");
    const dark = generateHarmonyColors("#101010", "triadic");
    for (const hex of [
      light.secondary,
      light.tertiary,
      dark.secondary,
      dark.tertiary,
    ]) {
      const hsl = rgbToHsl(parseHex(hex));
      // Allow ±1 lightness drift from 8-bit hex quantisation.
      expect(hsl.l).toBeGreaterThanOrEqual(11);
      expect(hsl.l).toBeLessThanOrEqual(89);
    }
  });

  it("throws for invalid primary colour", () => {
    expect(() => generateHarmonyColors("not-a-color", "triadic")).toThrow();
  });

  it("isValidHarmonyMode rejects unknown modes", () => {
    expect(isValidHarmonyMode("triadic")).toBe(true);
    expect(isValidHarmonyMode("sparkly")).toBe(false);
  });
});

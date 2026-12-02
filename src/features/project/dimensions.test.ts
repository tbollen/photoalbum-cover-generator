import { describe, it, expect } from "vitest";
import {
  toMillimetres,
  fromMillimetres,
  validateDimensionMm,
  validateDpi,
  mmToPixels,
  exportPixelDimensions,
  isLargeExport,
} from "./dimensions.js";

describe("unit conversion", () => {
  it("converts mm, cm, and inches to millimetres", () => {
    expect(toMillimetres(100, "mm")).toBe(100);
    expect(toMillimetres(21, "cm")).toBe(210);
    expect(toMillimetres(1, "in")).toBeCloseTo(25.4, 10);
  });

  it("converts back from millimetres", () => {
    expect(fromMillimetres(210, "cm")).toBe(21);
    expect(fromMillimetres(25.4, "in")).toBeCloseTo(1, 10);
  });

  it("round-trips values", () => {
    expect(fromMillimetres(toMillimetres(14.8, "cm"), "cm")).toBeCloseTo(
      14.8,
      10,
    );
  });

  it("handles decimal dimensions", () => {
    expect(toMillimetres(10.5, "mm")).toBeCloseTo(10.5, 10);
  });

  it("throws for unknown units", () => {
    expect(() => toMillimetres(1, "pt" as never)).toThrow();
    expect(() => fromMillimetres(1, "pt" as never)).toThrow();
  });
});

describe("validateDimensionMm", () => {
  it("accepts valid positive dimensions", () => {
    expect(validateDimensionMm(210)).toBeNull();
    expect(validateDimensionMm(0.5)).toBeNull();
    expect(validateDimensionMm(2000)).toBeNull();
  });

  it("rejects zero and negative values", () => {
    expect(validateDimensionMm(0)).toMatch(/greater than zero/);
    expect(validateDimensionMm(-5)).toMatch(/greater than zero/);
  });

  it("rejects non-finite and non-number values", () => {
    expect(validateDimensionMm(NaN)).toMatch(/must be a number/);
    expect(validateDimensionMm(Infinity)).toMatch(/must be a number/);
    expect(validateDimensionMm("210")).toMatch(/must be a number/);
  });

  it("rejects implausibly large dimensions", () => {
    expect(validateDimensionMm(5000)).toMatch(/2000 mm or less/);
  });
});

describe("validateDpi", () => {
  it("accepts 72-1200", () => {
    expect(validateDpi(72)).toBeNull();
    expect(validateDpi(300)).toBeNull();
    expect(validateDpi(1200)).toBeNull();
  });

  it("rejects out-of-range values", () => {
    expect(validateDpi(10)).toMatch(/between 72 and 1200/);
    expect(validateDpi(5000)).toMatch(/between 72 and 1200/);
    expect(validateDpi(NaN)).toMatch(/between 72 and 1200/);
  });
});

describe("mmToPixels", () => {
  it("converts with pixels = (mm / 25.4) * DPI", () => {
    expect(mmToPixels(25.4, 300)).toBe(300);
    expect(mmToPixels(210, 300)).toBe(2480); // A4 width at 300 DPI
    expect(mmToPixels(297, 300)).toBe(3508); // A4 height at 300 DPI
  });

  it("rounds to integer pixels", () => {
    expect(Number.isInteger(mmToPixels(100, 300))).toBe(true);
    expect(Number.isInteger(mmToPixels(33.3, 300))).toBe(true);
  });
});

describe("exportPixelDimensions", () => {
  it("excludes bleed by default", () => {
    const dims = exportPixelDimensions({
      widthMm: 210,
      heightMm: 297,
      dpi: 300,
    });
    expect(dims).toEqual({ widthPx: 2480, heightPx: 3508 });
  });

  it("adds bleed on all sides when requested", () => {
    const dims = exportPixelDimensions({
      widthMm: 210,
      heightMm: 297,
      bleedMm: 3,
      dpi: 300,
    });
    // (210 + 2×3) mm at 300 DPI = 216/25.4×300 = 2551.18 → 2551 px
    expect(dims?.widthPx).toBe(2551);
    // (297 + 2×3) mm at 300 DPI = 303/25.4×300 = 3578.74 → 3579 px
    expect(dims?.heightPx).toBe(3579);
  });

  it("returns null for invalid DPI", () => {
    expect(
      exportPixelDimensions({ widthMm: 210, heightMm: 297, dpi: 0 }),
    ).toBeNull();
  });

  it("returns null for invalid dimensions", () => {
    expect(
      exportPixelDimensions({ widthMm: -1, heightMm: 297, dpi: 300 }),
    ).toBeNull();
  });
});

describe("isLargeExport", () => {
  it("flags exports above the safe pixel limit", () => {
    expect(isLargeExport({ widthPx: 10000, heightPx: 10000 })).toBe(true);
    expect(isLargeExport({ widthPx: 2480, heightPx: 3508 })).toBe(false);
  });
});

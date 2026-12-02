import { describe, it, expect } from "vitest";
import {
  anchorToPreserveAspectRatio,
  computeArtworkRect,
} from "./pngExport.js";
import { ANCHOR_POINTS, type AnchorPoint } from "../project/projectSchema.js";

describe("anchorToPreserveAspectRatio", () => {
  it("maps all nine anchor points", () => {
    const expected: Record<AnchorPoint, string> = {
      "top-left": "xMinYMin meet",
      "top-center": "xMidYMin meet",
      "top-right": "xMaxYMin meet",
      "middle-left": "xMinYMid meet",
      "middle-center": "xMidYMid meet",
      "middle-right": "xMaxYMid meet",
      "bottom-left": "xMinYMax meet",
      "bottom-center": "xMidYMax meet",
      "bottom-right": "xMaxYMax meet",
    };
    for (const anchor of ANCHOR_POINTS) {
      expect(anchorToPreserveAspectRatio(anchor)).toBe(expected[anchor]);
    }
  });
});

describe("computeArtworkRect", () => {
  const natural = { width: 100, height: 100 };
  const trimW = 200;
  const trimH = 400;

  it("centres the box for middle-center", () => {
    const rect = computeArtworkRect(
      { x: 0.5, y: 0.5, scale: 1, anchor: "middle-center" },
      natural,
      trimW,
      trimH,
    );
    // Box is 80% of the trim area.
    expect(rect.width).toBeCloseTo(trimW * 0.8, 6);
    expect(rect.height).toBeCloseTo(trimH * 0.8, 6);
    expect(rect.x).toBeCloseTo(trimW * 0.1, 6);
    expect(rect.y).toBeCloseTo(trimH * 0.1, 6);
  });

  it("scales the box with the scale factor", () => {
    const rect = computeArtworkRect(
      { x: 0.5, y: 0.5, scale: 2, anchor: "middle-center" },
      natural,
      trimW,
      trimH,
    );
    expect(rect.width).toBeCloseTo(trimW * 1.6, 6);
    expect(rect.height).toBeCloseTo(trimH * 1.6, 6);
  });

  it("positions the box right of centre for middle-right", () => {
    const rect = computeArtworkRect(
      { x: 0.5, y: 0.5, scale: 1, anchor: "middle-right" },
      natural,
      trimW,
      trimH,
    );
    // Right edge of the box sits at the centre point.
    expect(rect.x + rect.width).toBeCloseTo(trimW * 0.5, 6);
  });

  it("positions the box below centre for bottom-center", () => {
    const rect = computeArtworkRect(
      { x: 0.5, y: 0.5, scale: 1, anchor: "bottom-center" },
      natural,
      trimW,
      trimH,
    );
    // Bottom edge of the box sits at the centre point.
    expect(rect.y + rect.height).toBeCloseTo(trimH * 0.5, 6);
  });

  it("positions the box above centre for top-center", () => {
    const rect = computeArtworkRect(
      { x: 0.5, y: 0.5, scale: 1, anchor: "top-center" },
      natural,
      trimW,
      trimH,
    );
    // Top edge of the box sits at the centre point.
    expect(rect.y).toBeCloseTo(trimH * 0.5, 6);
  });

  it("keeps the box size identical across all anchors", () => {
    const sizes = ANCHOR_POINTS.map((anchor) => {
      const rect = computeArtworkRect(
        { x: 0.5, y: 0.5, scale: 1, anchor },
        natural,
        trimW,
        trimH,
      );
      return { w: rect.width, h: rect.height };
    });
    for (const { w, h } of sizes) {
      expect(w).toBeCloseTo(trimW * 0.8, 6);
      expect(h).toBeCloseTo(trimH * 0.8, 6);
    }
  });
});

import { describe, it, expect } from "vitest";
import {
  ALBUM_SIZES,
  getAlbumSize,
  matchAlbumSize,
} from "./albumSizes.js";

describe("ALBUM_SIZES", () => {
  it("contains unique ids", () => {
    const ids = ALBUM_SIZES.map((size) => size.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has positive dimensions for every preset", () => {
    for (const size of ALBUM_SIZES) {
      expect(size.widthMm).toBeGreaterThan(0);
      expect(size.heightMm).toBeGreaterThan(0);
      expect(size.label).toBeTruthy();
    }
  });

  it("includes common presets", () => {
    expect(getAlbumSize("a4-portrait")).toMatchObject({
      widthMm: 210,
      heightMm: 297,
    });
    expect(getAlbumSize("a5-portrait")).toMatchObject({
      widthMm: 148,
      heightMm: 210,
    });
  });

  it("returns undefined for unknown ids", () => {
    expect(getAlbumSize("nope")).toBeUndefined();
  });
});

describe("matchAlbumSize", () => {
  it("matches exact preset dimensions", () => {
    expect(matchAlbumSize(210, 297)).toBe("a4-portrait");
    expect(matchAlbumSize(148, 210)).toBe("a5-portrait");
    expect(matchAlbumSize(200, 200)).toBe("square-20");
  });

  it("matches within the 1 mm tolerance", () => {
    expect(matchAlbumSize(210.5, 297.4)).toBe("a4-portrait");
    expect(matchAlbumSize(209, 296)).toBe("a4-portrait");
  });

  it("returns null for custom sizes", () => {
    expect(matchAlbumSize(180, 250)).toBeNull();
    expect(matchAlbumSize(210, 250)).toBeNull();
  });

  it("returns null outside the tolerance", () => {
    expect(matchAlbumSize(212, 297)).toBeNull();
    expect(matchAlbumSize(210, 299)).toBeNull();
  });
});

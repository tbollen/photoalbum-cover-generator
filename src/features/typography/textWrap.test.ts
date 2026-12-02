import { describe, it, expect } from "vitest";
import { wrapText, measureTextWidth } from "./textWrap.js";

describe("wrapText", () => {
  it("returns an empty array for empty input", () => {
    expect(wrapText("", 10, "serif", 400)).toEqual([]);
    expect(wrapText("   ", 10, "serif", 400)).toEqual([]);
  });

  it("returns a single line for short text", () => {
    const lines = wrapText("Hello", 100, "serif", 400);
    expect(lines).toEqual(["Hello"]);
  });

  it("splits on explicit newlines", () => {
    const lines = wrapText("Line one\nLine two", 500, "serif", 400);
    expect(lines).toEqual(["Line one", "Line two"]);
  });

  it("keeps overly long single words intact", () => {
    const word = "Supercalifragilisticexpialidocious";
    const lines = wrapText(word, 1, "serif", 400);
    expect(lines).toEqual([word]);
  });

  it("wraps long text into multiple lines (with DOM)", () => {
    if (typeof document === "undefined") {
      // Without a DOM, measureTextWidth returns 0 so everything fits on one
      // line — verify the no-DOM fallback instead.
      const lines = wrapText("the quick brown fox", 5, "serif", 400);
      expect(lines).toEqual(["the quick brown fox"]);
      return;
    }
    const text = "the quick brown fox jumps over the lazy dog";
    const lines = wrapText(text, 5, "serif", 400);
    expect(lines.length).toBeGreaterThan(1);
    // Every word must appear somewhere in the wrapped output.
    for (const word of text.split(" ")) {
      expect(lines.join(" ")).toContain(word);
    }
  });

  it("never produces lines wider than the limit (with DOM)", () => {
    if (typeof document === "undefined") return;
    const text = "the quick brown fox jumps over the lazy dog again";
    const lines = wrapText(text, 8, "serif", 400);
    for (const line of lines) {
      expect(measureTextWidth(line, "serif", 400)).toBeLessThanOrEqual(8.01);
    }
  });
});

describe("measureTextWidth", () => {
  it("returns 0 without a DOM", () => {
    if (typeof document !== "undefined") return;
    expect(measureTextWidth("Hello", "serif", 400)).toBe(0);
  });

  it("returns a positive width with a DOM", () => {
    if (typeof document === "undefined") return;
    expect(measureTextWidth("Hello", "serif", 400)).toBeGreaterThan(0);
  });
});

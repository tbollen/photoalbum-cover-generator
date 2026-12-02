/**
 * Tests for SVG sanitisation and colour handling.
 *
 * Note: sanitizeSvg uses DOMParser, which requires a DOM. These tests run
 * in Node, so sanitisation tests are skipped when DOMParser is unavailable
 * (they are exercised in the browser during manual verification).
 */

import { describe, it, expect } from "vitest";
import {
  sanitizeSvg,
  extractSvgColors,
  applyColorMappings,
  parseSlotMapping,
  resolveColorMappings,
  svgToDataUrl,
} from "./svgUtils.js";
import { withAlpha } from "../colors/colorUtils.js";

const hasDom = typeof DOMParser !== "undefined";

const BENIGN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect x="0" y="0" width="100" height="50" fill="#285B50"/>
  <circle cx="50" cy="75" r="20" fill="#B64D48" stroke="#D0A84D" stroke-width="2"/>
</svg>`;

const CSS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <style>.a { fill: #123456; } .b { stroke: #654321; }</style>
  <rect class="a" width="50" height="50"/>
  <rect class="b" x="50" width="50" height="50" fill="none"/>
</svg>`;

describe("extractSvgColors", () => {
  it("finds fill and stroke attribute colours", () => {
    const colors = extractSvgColors(BENIGN_SVG);
    expect(colors).toContain("#285b50");
    expect(colors).toContain("#b64d48");
    expect(colors).toContain("#d0a84d");
  });

  it("finds CSS-based colours", () => {
    const colors = extractSvgColors(CSS_SVG);
    expect(colors).toContain("#123456");
    expect(colors).toContain("#654321");
  });

  it('ignores "none"', () => {
    const colors = extractSvgColors(
      '<svg><rect fill="none" stroke="none"/></svg>',
    );
    expect(colors).toHaveLength(0);
  });

  it("returns empty for SVG without colours", () => {
    expect(extractSvgColors("<svg><rect/></svg>")).toHaveLength(0);
  });

  it("sorts by frequency", () => {
    const svg = `<svg><rect fill="#aa0000"/><rect fill="#aa0000"/><rect fill="#00aa00"/></svg>`;
    const colors = extractSvgColors(svg);
    expect(colors[0]).toBe("#aa0000");
  });
});

describe("parseSlotMapping", () => {
  it("parses plain slot names", () => {
    expect(parseSlotMapping("primary")).toEqual({ slot: "primary", alpha: null });
    expect(parseSlotMapping("tertiary")).toEqual({ slot: "tertiary", alpha: null });
  });

  it("parses percentage and number alpha modifiers", () => {
    expect(parseSlotMapping("secondary/50%")).toEqual({ slot: "secondary", alpha: 0.5 });
    expect(parseSlotMapping("secondary/0.25")).toEqual({ slot: "secondary", alpha: 0.25 });
  });

  it("clamps alpha into 0..1", () => {
    expect(parseSlotMapping("primary/150%")?.alpha).toBe(1);
    expect(parseSlotMapping("primary/-10%")).toBeNull();
  });

  it("returns null for custom hex and junk", () => {
    expect(parseSlotMapping("#ffcc00")).toBeNull();
    expect(parseSlotMapping("bogus")).toBeNull();
    expect(parseSlotMapping("")).toBeNull();
  });
});

describe("resolveColorMappings", () => {
  const palette = { primary: "#112233", secondary: "#445566", tertiary: "#778899" };

  it("resolves slot names to palette hex values", () => {
    const resolved = resolveColorMappings({ "#aa0000": "secondary" }, palette);
    expect(resolved).toEqual({ "#aa0000": "#445566" });
  });

  it("resolves slot mappings with alpha via a CSS relative-colour function", () => {
    const resolved = resolveColorMappings({ "#aa0000": "secondary/50%" }, palette);
    // alpha() when supported, rgb(from …) fallback otherwise.
    expect(resolved).toEqual({
      "#aa0000": expect.stringMatching(
        /^(alpha\(from #445566 \/ 50%\)|rgb\(from #445566 r g b \/ 0\.5\))$/,
      ),
    });
  });

  it("keeps plain hex for full-opacity slot mappings", () => {
    const resolved = resolveColorMappings({ "#aa0000": "secondary/100%" }, palette);
    expect(resolved).toEqual({ "#aa0000": "#445566" });
  });

  it("withAlpha prefers alpha() and falls back to rgb(from …) syntax", () => {
    // alpha() branch (feature-detected; in jsdom CSS.supports may be absent,
    // in which case the rgb(from …) fallback is used).
    const value = withAlpha("#445566", 0.5);
    expect(value).toMatch(/^(alpha\(from #445566 \/ 50%\)|rgb\(from #445566 r g b \/ 0\.5\))$/);
  });

  it("passes custom hex values through unchanged", () => {
    const resolved = resolveColorMappings({ "#aa0000": "#ffcc00" }, palette);
    expect(resolved).toEqual({ "#aa0000": "#ffcc00" });
  });

  it("drops empty values and unknown slots", () => {
    const resolved = resolveColorMappings(
      { "#aa0000": "", "#00aa00": "bogus" },
      palette,
    );
    expect(resolved).toEqual({});
  });

  it("handles undefined mappings", () => {
    expect(resolveColorMappings(undefined, palette)).toEqual({});
  });
});

describe("applyColorMappings", () => {
  it("replaces fill attribute values", () => {
    const result = applyColorMappings(BENIGN_SVG, { "#285b50": "#ffffff" });
    expect(result).toContain('fill="#ffffff"');
    expect(result).not.toContain("#285b50");
  });

  it("replaces stroke attribute values", () => {
    const result = applyColorMappings(BENIGN_SVG, { "#d0a84d": "#000000" });
    expect(result).toContain('stroke="#000000"');
  });

  it("replaces CSS declaration values", () => {
    const result = applyColorMappings(CSS_SVG, { "#123456": "#abcdef" });
    expect(result).toContain("fill: #abcdef");
  });

  it("leaves unmapped colours untouched", () => {
    const result = applyColorMappings(BENIGN_SVG, { "#285b50": "#ffffff" });
    // Mapping is case-insensitive, so the uppercase source colour is also
    // replaced; the unmapped colours must remain exactly as written.
    expect(result).not.toContain("#285B50");
    expect(result).toContain("#B64D48");
    expect(result).toContain("#D0A84D");
  });

  it("handles regex-special characters safely", () => {
    const result = applyColorMappings('<svg><rect fill="a.b"/></svg>', {
      "a.b": "#111111",
    });
    expect(result).toContain("#111111");
  });
});

describe("svgToDataUrl", () => {
  it("produces a data URL", () => {
    const url = svgToDataUrl("<svg/>");
    expect(url).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
  });

  it("encodes special characters", () => {
    const url = svgToDataUrl('<svg a="#"/>');
    expect(url).not.toContain('#"');
  });
});

describe("sanitizeSvg", () => {
  it.skipIf(!hasDom)("removes script elements", () => {
    const malicious = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10"/></svg>`;
    const clean = sanitizeSvg(malicious);
    expect(clean).not.toContain("<script");
    expect(clean).toContain("<rect");
  });

  it.skipIf(!hasDom)("removes event-handler attributes", () => {
    const malicious = `<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" onload="alert(1)" onclick="steal()"/></svg>`;
    const clean = sanitizeSvg(malicious);
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("onclick");
  });

  it.skipIf(!hasDom)("removes javascript: URLs", () => {
    const malicious = `<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><rect width="10" height="10"/></a></svg>`;
    const clean = sanitizeSvg(malicious);
    expect(clean).not.toContain("javascript:");
  });

  it.skipIf(!hasDom)("removes foreignObject elements", () => {
    const malicious = `<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body>x</body></foreignObject><rect width="10" height="10"/></svg>`;
    const clean = sanitizeSvg(malicious);
    expect(clean).not.toContain("foreignObject");
  });

  it.skipIf(!hasDom)("keeps benign SVG intact", () => {
    const clean = sanitizeSvg(BENIGN_SVG);
    expect(clean).toContain("#285B50");
    expect(clean).toContain("<rect");
  });

  it.skipIf(!hasDom)("rejects empty input", () => {
    expect(() => sanitizeSvg("")).toThrow(/empty/);
  });

  it.skipIf(!hasDom)("rejects invalid XML", () => {
    expect(() => sanitizeSvg("<svg><rect></svg>")).toThrow(/not valid SVG/);
  });

  it.skipIf(!hasDom)("rejects non-SVG XML", () => {
    expect(() => sanitizeSvg("<html><body>hi</body></html>")).toThrow(
      /<svg> element/,
    );
  });
});

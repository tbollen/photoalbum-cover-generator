/**
 * Colour harmony generation.
 *
 * Harmony modes are documented hue-angle rules applied to the primary
 * colour's hue. Saturation and lightness are derived deterministically so
 * results are predictable and testable — never random.
 *
 * Hue relationships (starting conventions from the product brief):
 *
 *   Monochromatic         same hue; vary lightness
 *   Analogous             ±30°
 *   Complementary         180°
 *   Split-complementary   150° and 210°
 *   Triadic               120° and 240°
 *   Tetradic              60°, 180°, 240° (two complementary pairs)
 *   Square                90°, 180°, 270°
 *   Shades                same hue; controlled lightness variation
 */

import { clamp, hexToHsl, hslToHex } from "./colorUtils.js";

export const HARMONY_MODES = [
  "monochromatic",
  "analogous",
  "complementary",
  "split-complementary",
  "triadic",
  "tetradic",
  "square",
  "shades",
] as const;

export type HarmonyMode = (typeof HARMONY_MODES)[number];

/** Hue offsets (degrees) from the primary hue for secondary and tertiary. */
const HUE_OFFSETS: Record<HarmonyMode, [number, number]> = {
  monochromatic: [0, 0],
  analogous: [-30, 30],
  complementary: [180, 180],
  "split-complementary": [150, 210],
  triadic: [120, 240],
  tetradic: [60, 180],
  square: [90, 180],
  shades: [0, 0],
};

/**
 * Saturation/lightness adjustments applied per mode. Values are percentage
 * points added to (or subtracted from) the primary colour's s/l, clamped to
 * a usable range so generated colours stay visible against the background.
 */
const SL_ADJUSTMENTS: Record<HarmonyMode, { s: [number, number]; l: [number, number] }> = {
  monochromatic: { s: [0, 0], l: [-18, 18] },
  analogous: { s: [0, 0], l: [-10, 10] },
  complementary: { s: [0, 0], l: [0, -12] },
  "split-complementary": { s: [0, 0], l: [0, -8] },
  triadic: { s: [0, 0], l: [0, -10] },
  tetradic: { s: [0, 0], l: [-8, -16] },
  square: { s: [0, 0], l: [-8, -16] },
  shades: { s: [0, 0], l: [-25, 25] },
};

/**
 * Rotate a hue with wraparound at 0°/360°.
 * e.g. rotateHue(350, 30) === 20 and rotateHue(10, -30) === 340.
 */
export function rotateHue(hue: number, degrees: number): number {
  return (((hue + degrees) % 360) + 360) % 360;
}

/**
 * Generate secondary and tertiary colours for a harmony mode.
 *
 * @param primaryHex - anchor colour, e.g. "#285B50"
 * @param mode - one of HARMONY_MODES
 * @param variant - selects an alternative within the same mode
 *   (used by "regenerate"); varies lightness, never the hue relationship.
 * @returns hex colours for the secondary and tertiary slots
 */
export function generateHarmonyColors(
  primaryHex: string,
  mode: string,
  variant = 0,
): { secondary: string; tertiary: string } {
  const primary = hexToHsl(primaryHex);
  if (!primary) {
    throw new Error(`Invalid primary colour: ${primaryHex}`);
  }
  const offsets = HUE_OFFSETS[mode as HarmonyMode] ?? HUE_OFFSETS.complementary;
  const adjust = SL_ADJUSTMENTS[mode as HarmonyMode] ?? SL_ADJUSTMENTS.complementary;

  const makeColor = (hueOffset: number, slOffset: { s: number; l: number }, variantShift: number): string => {
    const h = rotateHue(primary.h, hueOffset);
    const s = clamp(primary.s + slOffset.s, 15, 90);
    const l = clamp(primary.l + slOffset.l + variantShift, 12, 88);
    return hslToHex({ h, s, l });
  };

  // Variants shift lightness symmetrically so each regeneration produces a
  // useful alternative without contradicting the selected harmony.
  const variantShift = variant * 8;
  const secondary = makeColor(
    offsets[0],
    { s: adjust.s[0], l: adjust.l[0] },
    variantShift,
  );
  const tertiary = makeColor(
    offsets[1],
    { s: adjust.s[1], l: adjust.l[1] },
    -variantShift,
  );
  return { secondary, tertiary };
}

/** Validate a harmony mode name. */
export function isValidHarmonyMode(mode: string): boolean {
  return (HARMONY_MODES as readonly string[]).includes(mode);
}

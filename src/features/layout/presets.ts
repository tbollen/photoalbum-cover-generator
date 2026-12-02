/**
 * Layout presets for the cover composition.
 *
 * Presets set starting positions and styling for artwork and text. They
 * never delete uploaded artwork or album metadata — they only adjust
 * placement values, which the user can change afterwards. Every value a
 * preset sets is also editable individually in the Layout panel; the
 * "Revert to preset" button restores the preset values.
 */

export interface Placement {
  x: number;
  y: number;
  scale: number;
}

export interface TextPlacement {
  x: number;
  y: number;
  size: number;
  weight: number;
  spacing: number;
}

export interface LayoutPreset {
  id: string;
  label: string;
  description: string;
  artwork: Placement;
  title: TextPlacement;
  subtitle: TextPlacement;
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: "minimal",
    label: "Minimal",
    description: "Small title at the bottom, artwork centred.",
    artwork: { x: 0.5, y: 0.42, scale: 0.7 },
    title: { x: 0.5, y: 0.88, size: 28, weight: 500, spacing: 2 },
    subtitle: { x: 0.5, y: 0.94, size: 14, weight: 400, spacing: 1 },
  },
  {
    id: "editorial",
    label: "Editorial",
    description: "Title at the top, artwork below.",
    artwork: { x: 0.5, y: 0.58, scale: 0.75 },
    title: { x: 0.5, y: 0.12, size: 34, weight: 600, spacing: 1 },
    subtitle: { x: 0.5, y: 0.2, size: 15, weight: 400, spacing: 1 },
  },
  {
    id: "centered",
    label: "Centered",
    description: "Everything centred; artwork behind the title.",
    artwork: { x: 0.5, y: 0.5, scale: 0.9 },
    title: { x: 0.5, y: 0.5, size: 36, weight: 700, spacing: 0 },
    subtitle: { x: 0.5, y: 0.58, size: 16, weight: 400, spacing: 1 },
  },
  {
    id: "bold-typography",
    label: "Bold typography",
    description: "Large title dominating the cover.",
    artwork: { x: 0.5, y: 0.68, scale: 0.55 },
    title: { x: 0.5, y: 0.3, size: 48, weight: 800, spacing: -0.5 },
    subtitle: { x: 0.5, y: 0.4, size: 18, weight: 500, spacing: 2 },
  },
  {
    id: "graphic-led",
    label: "Graphic-led",
    description: "Artwork large and central; title small at the bottom.",
    artwork: { x: 0.5, y: 0.45, scale: 1.1 },
    title: { x: 0.5, y: 0.9, size: 24, weight: 600, spacing: 3 },
    subtitle: { x: 0.5, y: 0.95, size: 13, weight: 400, spacing: 2 },
  },
];

/** Get a preset by id. Returns undefined for unknown ids. */
export function getLayoutPreset(id: string): LayoutPreset | undefined {
  return LAYOUT_PRESETS.find((preset) => preset.id === id);
}

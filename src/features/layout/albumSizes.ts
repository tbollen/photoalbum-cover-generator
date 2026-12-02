/**
 * Preset album dimensions.
 *
 * To add or change a preset, edit the ALBUM_SIZES array below — the UI
 * dropdown is generated from it automatically. widthMm/heightMm are the
 * canonical values; width/height are display strings for the dropdown.
 */

export interface AlbumSize {
  /** Stable identifier stored in project files. */
  id: string;
  /** Dropdown label, e.g. "A4 (210 × 297 mm)". */
  label: string;
  widthMm: number;
  heightMm: number;
}

export const ALBUM_SIZES: AlbumSize[] = [
  { id: "a4-portrait", label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  { id: "a4-landscape", label: "A4 landscape (297 × 210 mm)", widthMm: 297, heightMm: 210 },
  { id: "a5-portrait", label: "A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  { id: "a5-landscape", label: "A5 landscape (210 × 148 mm)", widthMm: 210, heightMm: 148 },
  { id: "a6-portrait", label: "A6 (105 × 148 mm)", widthMm: 105, heightMm: 148 },
  { id: "square-20", label: "Square 20 × 20 cm", widthMm: 200, heightMm: 200 },
  { id: "square-30", label: "Square 30 × 30 cm", widthMm: 300, heightMm: 300 },
  { id: "letter", label: "US Letter (216 × 279 mm)", widthMm: 215.9, heightMm: 279.4 },
  { id: "10x15", label: "10 × 15 cm print", widthMm: 100, heightMm: 150 },
  { id: "13x18", label: "13 × 18 cm print", widthMm: 130, heightMm: 180 },
];

/** Find a preset size by id. Returns undefined for unknown ids. */
export function getAlbumSize(id: string): AlbumSize | undefined {
  return ALBUM_SIZES.find((size) => size.id === id);
}

/**
 * Match a document's dimensions against the preset list (1 mm tolerance
 * for float rounding). Returns the preset id, or null for custom sizes.
 */
export function matchAlbumSize(widthMm: number, heightMm: number): string | null {
  const match = ALBUM_SIZES.find(
    (size) =>
      Math.abs(size.widthMm - widthMm) <= 1 && Math.abs(size.heightMm - heightMm) <= 1,
  );
  return match ? match.id : null;
}

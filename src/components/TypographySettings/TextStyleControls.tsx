/**
 * Reusable per-text style controls: font family, alignment, decorations
 * (weight, italic, underline, letter spacing, uppercase), and colour
 * (palette slot or custom). Used by the Typography panel for both the
 * title and the subtitle so the two blocks stay consistent.
 */

import type {
  Palette,
  TextAlignment,
  TextColourSource,
  TextDecorations,
} from "../../features/project/projectSchema.js";
import ColourPicker from "./ColourPicker.js";

export const FONT_FAMILIES = [
  { value: "Georgia, serif", label: "Georgia (serif)" },
  { value: '"Times New Roman", Times, serif', label: "Times New Roman (serif)" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial (sans-serif)" },
  { value: '"Trebuchet MS", sans-serif', label: "Trebuchet MS (sans-serif)" },
  { value: '"Courier New", monospace', label: "Courier New (monospace)" },
];

/** CSS font-family value for a Google font family name. */
export function googleFontFamilyValue(family: string): string {
  return `"${family}", sans-serif`;
}

/** Extract the Google family name from a css value, or null. */
export function googleFamilyFromValue(
  value: string,
  known: Record<string, string>,
): string | null {
  const name = value.split(",")[0].trim().replace(/^["']|["']$/g, "");
  return name in known ? name : null;
}

const ALIGNMENTS: { value: TextAlignment; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const WEIGHTS: { value: number; label: string }[] = [
  { value: 300, label: "Light (300)" },
  { value: 400, label: "Regular (400)" },
  { value: 500, label: "Medium (500)" },
  { value: 600, label: "Semibold (600)" },
  { value: 700, label: "Bold (700)" },
  { value: 800, label: "Extra bold (800)" },
];

interface TextStyleControlsProps {
  /** Unique prefix for element ids (e.g. "title", "subtitle"). */
  idPrefix: string;
  fontFamily: string;
  alignment: TextAlignment;
  decorations: TextDecorations;
  colourSource: TextColourSource;
  color: string;
  /** Colour opacity (0–1); undefined means fully opaque. */
  colourAlpha?: number;
  palette: Palette;
  /** Google fonts added to the project: family name -> css2 URL. */
  googleFonts?: Record<string, string>;
  /** Show a "same as title" option for the subtitle's inherited values. */
  inheritFromTitle?: boolean;
  onFontFamilyChange: (value: string) => void;
  onAlignmentChange: (value: TextAlignment) => void;
  onDecorationsChange: (patch: Partial<TextDecorations>) => void;
  onColourSourceChange: (source: TextColourSource) => void;
  onCustomColorChange: (hex: string) => void;
  /** Called when the user changes the colour opacity slider. */
  onColourAlphaChange?: (alpha: number | undefined) => void;
}

export default function TextStyleControls({
  idPrefix,
  fontFamily,
  alignment,
  decorations,
  colourSource,
  color,
  colourAlpha,
  palette,
  googleFonts,
  inheritFromTitle = false,
  onFontFamilyChange,
  onAlignmentChange,
  onDecorationsChange,
  onColourSourceChange,
  onCustomColorChange,
  onColourAlphaChange,
}: TextStyleControlsProps) {
  return (
    <>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${idPrefix}-font-family`}>Font</label>
          <select
            id={`${idPrefix}-font-family`}
            value={fontFamily}
            onChange={(e) => onFontFamilyChange(e.target.value)}
          >
            {inheritFromTitle && <option value="">Same as title</option>}
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
            {googleFonts && Object.keys(googleFonts).length > 0 && (
              <optgroup label="Google Fonts">
                {Object.keys(googleFonts).map((family) => (
                  <option key={family} value={googleFontFamilyValue(family)}>
                    {family} (Google)
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-alignment`}>Alignment</label>
          <select
            id={`${idPrefix}-alignment`}
            value={alignment}
            onChange={(e) => onAlignmentChange(e.target.value as TextAlignment)}
          >
            {ALIGNMENTS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor={`${idPrefix}-weight`}>Weight</label>
          <select
            id={`${idPrefix}-weight`}
            value={decorations.weight}
            onChange={(e) => onDecorationsChange({ weight: Number(e.target.value) })}
          >
            {WEIGHTS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-letter-spacing`}>Letter spacing (em)</label>
          <input
            id={`${idPrefix}-letter-spacing`}
            type="number"
            min="-0.1"
            max="0.5"
            step="0.01"
            value={decorations.letterSpacing}
            onChange={(e) => onDecorationsChange({ letterSpacing: Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="field-row" style={{ gap: 16 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input
            type="checkbox"
            checked={decorations.italic}
            onChange={(e) => onDecorationsChange({ italic: e.target.checked })}
          />
          Italic
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input
            type="checkbox"
            checked={decorations.underline}
            onChange={(e) => onDecorationsChange({ underline: e.target.checked })}
          />
          Underline
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input
            type="checkbox"
            checked={decorations.uppercase}
            onChange={(e) => onDecorationsChange({ uppercase: e.target.checked })}
          />
          Uppercase
        </label>
      </div>

      <ColourPicker
        idPrefix={idPrefix}
        label="Colour"
        source={colourSource}
        color={color}
        alpha={colourAlpha}
        palette={palette}
        onSourceChange={onColourSourceChange}
        onCustomColorChange={onCustomColorChange}
        onAlphaChange={onColourAlphaChange}
      />
    </>
  );
}


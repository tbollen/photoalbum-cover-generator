/**
 * Reusable per-text style controls: font family, alignment, and colour.
 * Used by the Typography panel for both the title and the subtitle so the
 * two blocks stay visually and behaviourally consistent.
 */

import type { TextAlignment } from "../../features/project/projectSchema.js";

export const FONT_FAMILIES = [
  { value: "Georgia, serif", label: "Georgia (serif)" },
  { value: '"Times New Roman", Times, serif', label: "Times New Roman (serif)" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial (sans-serif)" },
  { value: '"Trebuchet MS", sans-serif', label: "Trebuchet MS (sans-serif)" },
  { value: '"Courier New", monospace', label: "Courier New (monospace)" },
];

const ALIGNMENTS: { value: TextAlignment; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

interface TextStyleControlsProps {
  /** Unique prefix for element ids (e.g. "title", "subtitle"). */
  idPrefix: string;
  fontFamily: string;
  alignment: TextAlignment;
  color: string;
  /** Show a "same as title" option for the subtitle's inherited values. */
  inheritFromTitle?: boolean;
  onFontFamilyChange: (value: string) => void;
  onAlignmentChange: (value: TextAlignment) => void;
  onColorChange: (value: string) => void;
}

export default function TextStyleControls({
  idPrefix,
  fontFamily,
  alignment,
  color,
  inheritFromTitle = false,
  onFontFamilyChange,
  onAlignmentChange,
  onColorChange,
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

      <div className="field">
        <label htmlFor={`${idPrefix}-color`}>Colour</label>
        <input
          id={`${idPrefix}-color`}
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#000000"}
          onChange={(e) => onColorChange(e.target.value)}
        />
      </div>
    </>
  );
}

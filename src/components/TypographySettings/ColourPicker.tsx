/**
 * Reusable colour picker: choose one of the palette slots (primary,
 * secondary, tertiary) or a custom colour via a hex text field and a
 * colour picker. Used by the per-text style controls.
 */

import type { Palette, PaletteSlot, TextColourSource } from "../../features/project/projectSchema.js";

const SLOT_LABELS: Record<PaletteSlot, string> = {
  primary: "Primary",
  secondary: "Secondary",
  tertiary: "Tertiary",
};

interface ColourPickerProps {
  idPrefix: string;
  label: string;
  /** Currently selected source (palette slot or custom). */
  source: TextColourSource;
  /** Resolved hex colour for the current source (for the swatch/picker). */
  color: string;
  palette: Palette;
  onSourceChange: (source: TextColourSource) => void;
  /** Called when the user edits the custom colour. */
  onCustomColorChange: (hex: string) => void;
}

export default function ColourPicker({
  idPrefix,
  label,
  source,
  color,
  palette,
  onSourceChange,
  onCustomColorChange,
}: ColourPickerProps) {
  const isCustom = source === "custom";

  return (
    <div className="field">
      <label htmlFor={`${idPrefix}-colour-source`}>{label}</label>
      <div className="field-row" style={{ alignItems: "center" }}>
        <select
          id={`${idPrefix}-colour-source`}
          value={source}
          onChange={(e) => onSourceChange(e.target.value as TextColourSource)}
          style={{ flex: 1 }}
        >
          {(Object.keys(SLOT_LABELS) as PaletteSlot[]).map((slot) => (
            <option key={slot} value={slot}>
              {SLOT_LABELS[slot]}
            </option>
          ))}
          <option value="custom">Custom</option>
        </select>
        <span
          aria-hidden="true"
          style={{
            width: 22,
            height: 22,
            borderRadius: 4,
            background: color,
            border: "1px solid var(--border, #999)",
            flexShrink: 0,
          }}
        />
      </div>

      {isCustom ? (
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6 }}>
          <input
            id={`${idPrefix}-colour-custom`}
            type="text"
            value={color}
            onChange={(e) => onCustomColorChange(e.target.value)}
            style={{ flex: 1, minWidth: 90 }}
            aria-label={`${label} custom hex`}
          />
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#000000"}
            onChange={(e) => onCustomColorChange(e.target.value)}
            aria-label={`${label} colour picker`}
          />
        </div>
      ) : (
        <p className="hint">
          Using the {SLOT_LABELS[source as PaletteSlot].toLowerCase()} palette colour
          ({palette[source as PaletteSlot]}). Change it in the Colour palette panel.
        </p>
      )}
    </div>
  );
}

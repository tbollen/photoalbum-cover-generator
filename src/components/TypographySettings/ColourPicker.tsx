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
  /** Colour opacity (0–1); undefined means fully opaque. */
  alpha?: number;
  onSourceChange: (source: TextColourSource) => void;
  /** Called when the user edits the custom colour. */
  onCustomColorChange: (hex: string) => void;
  /** Called when the user changes the opacity slider. */
  onAlphaChange?: (alpha: number | undefined) => void;
}

export default function ColourPicker({
  idPrefix,
  label,
  source,
  color,
  palette,
  alpha,
  onSourceChange,
  onCustomColorChange,
  onAlphaChange,
}: ColourPickerProps) {
  const isCustom = source === "custom";
  const alphaPercent = alpha === undefined ? 100 : Math.round(alpha * 100);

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

      {onAlphaChange && (
        <div className="field-row" style={{ alignItems: "center", marginTop: 6 }}>
          <label
            htmlFor={`${idPrefix}-colour-alpha`}
            style={{ fontSize: 12, flexShrink: 0 }}
          >
            Opacity
          </label>
          <input
            id={`${idPrefix}-colour-alpha`}
            type="range"
            min="0"
            max="100"
            step="5"
            value={alphaPercent}
            onChange={(e) => {
              const value = Number(e.target.value) / 100;
              // 100% stores an explicit 1 (not undefined) so an inheriting
              // subtitle keeps its own "fully opaque" choice instead of
              // silently falling back to the title's opacity.
              onAlphaChange(value >= 1 ? 1 : value);
            }}
            aria-label={`${label} opacity`}
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: 12, minWidth: 38, textAlign: "right" }}>
            {alphaPercent}%
          </span>
        </div>
      )}
    </div>
  );
}

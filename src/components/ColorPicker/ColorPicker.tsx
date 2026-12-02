/**
 * HSL colour picker for the primary palette colour. Sliders update the hex
 * value live; the hex field accepts direct entry.
 */

import { useEffect, useState } from "react";
import { hexToHsl, hslToHex } from "../../features/colors/colorUtils.js";

interface ColorPickerProps {
  color: string;
  onChange: (hex: string) => void;
  label: string;
}

export default function ColorPicker({ color, onChange, label }: ColorPickerProps) {
  const hsl = hexToHsl(color) ?? { h: 0, s: 0, l: 50 };
  const [hexDraft, setHexDraft] = useState(color);

  // Keep the hex draft in sync when the colour changes elsewhere.
  useEffect(() => setHexDraft(color), [color]);

  const updateFromHsl = (next: { h: number; s: number; l: number }) => {
    onChange(hslToHex(next));
  };

  const commitHex = () => {
    const normalized = hexDraft.trim().startsWith("#")
      ? hexDraft.trim()
      : `#${hexDraft.trim()}`;
    if (hexToHsl(normalized)) {
      onChange(normalized);
    } else {
      setHexDraft(color);
    }
  };

  return (
    <div>
      <div className="field">
        <label htmlFor="picker-hex">{label} hex value</label>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input
            id="picker-hex"
            type="text"
            value={hexDraft}
            onChange={(e) => setHexDraft(e.target.value)}
            onBlur={commitHex}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitHex();
            }}
            style={{ flex: 1, minWidth: 90 }}
          />
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 4,
              background: color,
              border: "1px solid var(--border)",
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="picker-hue">Hue ({Math.round(hsl.h)}°)</label>
        <input
          id="picker-hue"
          type="range"
          min="0"
          max="360"
          step="1"
          value={Math.round(hsl.h)}
          onChange={(e) => updateFromHsl({ ...hsl, h: Number(e.target.value) })}
        />
      </div>
      <div className="field">
        <label htmlFor="picker-sat">Saturation ({Math.round(hsl.s)}%)</label>
        <input
          id="picker-sat"
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(hsl.s)}
          onChange={(e) => updateFromHsl({ ...hsl, s: Number(e.target.value) })}
        />
      </div>
      <div className="field">
        <label htmlFor="picker-light">Lightness ({Math.round(hsl.l)}%)</label>
        <input
          id="picker-light"
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(hsl.l)}
          onChange={(e) => updateFromHsl({ ...hsl, l: Number(e.target.value) })}
        />
      </div>
    </div>
  );
}

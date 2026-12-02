/**
 * Interactive colour picker: hue/saturation square, lightness slider, and
 * hex input. Keyboard accessible via native inputs and range controls.
 */

import { useState } from 'react';
import { hexToHsl, hslToHex, normalizeHex } from '../../features/colors/colorUtils.js';

export default function ColorPicker({ color, onChange, label = 'Colour' }) {
  const [hexDraft, setHexDraft] = useState(null);
  const hsl = hexToHsl(color) ?? { h: 0, s: 0, l: 50 };

  const commit = (nextHsl) => {
    onChange(hslToHex(nextHsl));
  };

  const handleHexChange = (value) => {
    setHexDraft(value);
    const normalized = normalizeHex(value);
    if (normalized) onChange(normalized);
  };

  const handleHexBlur = () => {
    // Revert the visible draft to the canonical value on blur.
    setHexDraft(null);
  };

  return (
    <div className="color-picker">
      <div className="field">
        <label htmlFor={`picker-hue-${label}`}>Hue</label>
        <input
          id={`picker-hue-${label}`}
          type="range"
          min="0"
          max="360"
          step="1"
          value={Math.round(hsl.h)}
          onChange={(e) => commit({ ...hsl, h: Number(e.target.value) })}
          aria-valuetext={`${Math.round(hsl.h)} degrees`}
        />
      </div>
      <div className="field">
        <label htmlFor={`picker-sat-${label}`}>Saturation</label>
        <input
          id={`picker-sat-${label}`}
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(hsl.s)}
          onChange={(e) => commit({ ...hsl, s: Number(e.target.value) })}
          aria-valuetext={`${Math.round(hsl.s)} percent`}
        />
      </div>
      <div className="field">
        <label htmlFor={`picker-light-${label}`}>Lightness</label>
        <input
          id={`picker-light-${label}`}
          type="range"
          min="0"
          max="100"
          step="1"
          value={Math.round(hsl.l)}
          onChange={(e) => commit({ ...hsl, l: Number(e.target.value) })}
          aria-valuetext={`${Math.round(hsl.l)} percent`}
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`picker-hex-${label}`}>Hex</label>
          <input
            id={`picker-hex-${label}`}
            type="text"
            value={hexDraft ?? color}
            onChange={(e) => handleHexChange(e.target.value)}
            onBlur={handleHexBlur}
            spellCheck="false"
            placeholder="#285B50"
          />
        </div>
        <div className="field" style={{ maxWidth: 90 }}>
          <label htmlFor={`picker-native-${label}`}>Swatch</label>
          <input
            id={`picker-native-${label}`}
            type="color"
            value={color}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

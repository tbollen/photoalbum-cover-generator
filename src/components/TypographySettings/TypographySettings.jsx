/**
 * Typography settings: title, subtitle, font family, size, weight,
 * alignment, and text colour.
 */

import { suggestReadableTextColor, contrastRatio } from '../../features/colors/colorUtils.js';

const FONT_FAMILIES = [
  { value: 'Georgia, serif', label: 'Georgia (serif)' },
  { value: '"Times New Roman", Times, serif', label: 'Times New Roman (serif)' },
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial (sans-serif)' },
  { value: '"Trebuchet MS", sans-serif', label: 'Trebuchet MS (sans-serif)' },
  { value: '"Courier New", monospace', label: 'Courier New (monospace)' },
];

const FONT_WEIGHTS = [300, 400, 500, 600, 700, 800];

export default function TypographySettings({ typography, background, onTypographyChange }) {
  const update = (patch) => onTypographyChange({ ...typography, ...patch });
  const ratio = contrastRatio(typography.color, background);
  const suggestion = suggestReadableTextColor(background);

  return (
    <section className="settings-section" aria-labelledby="typography-heading">
      <h2 id="typography-heading">Typography</h2>

      <div className="field">
        <label htmlFor="title-input">Title</label>
        <input
          id="title-input"
          type="text"
          value={typography.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor="subtitle-input">Subtitle (optional)</label>
        <input
          id="subtitle-input"
          type="text"
          value={typography.subtitle}
          onChange={(e) => update({ subtitle: e.target.value })}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="font-family">Font</label>
          <select
            id="font-family"
            value={typography.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ maxWidth: 100 }}>
          <label htmlFor="font-weight">Weight</label>
          <select
            id="font-weight"
            value={typography.fontWeight}
            onChange={(e) => update({ fontWeight: Number(e.target.value) })}
          >
            {FONT_WEIGHTS.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="font-size">Font size (mm)</label>
          <input
            id="font-size"
            type="number"
            min="4"
            max="120"
            step="1"
            value={typography.fontSize}
            onChange={(e) => update({ fontSize: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="text-align">Alignment</label>
          <select
            id="text-align"
            value={typography.alignment}
            onChange={(e) => update({ alignment: e.target.value })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
        <div className="field" style={{ maxWidth: 90 }}>
          <label htmlFor="text-color">Text colour</label>
          <input
            id="text-color"
            type="color"
            value={typography.color}
            onChange={(e) => update({ color: e.target.value })}
          />
        </div>
      </div>

      {ratio !== null && ratio < 3 && (
        <p className="error-text" role="status">
          Low contrast ({ratio.toFixed(1)}:1) against the background. Suggested
          readable colour: <code>{suggestion}</code>
        </p>
      )}
    </section>
  );
}

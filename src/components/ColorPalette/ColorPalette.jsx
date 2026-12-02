/**
 * Palette panel: primary colour picker, harmony selector, secondary and
 * tertiary colours with source badges, manual editing, and regeneration.
 */

import ColorPicker from '../ColorPicker/ColorPicker.jsx';
import { HARMONY_MODES } from '../../features/colors/harmony.js';
import { contrastRatio, suggestReadableTextColor } from '../../features/colors/colorUtils.js';

const HARMONY_LABELS = {
  monochromatic: 'Monochromatic',
  analogous: 'Analogous',
  complementary: 'Complementary',
  'split-complementary': 'Split-complementary',
  triadic: 'Triadic',
  tetradic: 'Tetradic',
  square: 'Square',
  shades: 'Shades and tints',
};

function SourceBadge({ source }) {
  const generated = source === 'generated';
  return (
    <span className={`source-badge${generated ? '' : ' overridden'}`}>
      {generated ? 'generated' : 'manual'}
    </span>
  );
}

function ContrastWarning({ text, background }) {
  const ratio = contrastRatio(text, background);
  if (ratio === null || ratio >= 3) return null;
  const suggestion = suggestReadableTextColor(background);
  return (
    <p className="error-text" role="status">
      Low contrast ({ratio.toFixed(1)}:1) — text may be hard to read. Suggested:{' '}
      <code>{suggestion}</code>
    </p>
  );
}

export default function ColorPalette({ palette, onPaletteChange }) {
  const setPrimary = (primary) => {
    onPaletteChange({ ...palette, primary });
  };

  const setHarmony = (harmony) => {
    // Changing harmony regenerates both colours; manual overrides are
    // intentionally replaced because the harmony contract has changed.
    onPaletteChange({
      ...palette,
      harmony,
      secondarySource: 'generated',
      tertiarySource: 'generated',
    });
  };

  const regenerate = (slot) => {
    // Regeneration varies lightness within the harmony; the primary colour
    // and the other slot's manual override are untouched.
    onPaletteChange({ ...palette, [`${slot}Source`]: 'generated' });
  };

  const setManual = (slot, hex) => {
    onPaletteChange({ ...palette, [slot]: hex, [`${slot}Source`]: 'manual' });
  };

  return (
    <section className="settings-section" aria-labelledby="palette-heading">
      <h2 id="palette-heading">Colour palette</h2>

      <ColorPicker
        color={palette.primary}
        onChange={setPrimary}
        label="primary"
      />

      <div className="field">
        <label htmlFor="harmony-select">Harmony mode</label>
        <select
          id="harmony-select"
          value={palette.harmony}
          onChange={(e) => setHarmony(e.target.value)}
        >
          {HARMONY_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {HARMONY_LABELS[mode] ?? mode}
            </option>
          ))}
        </select>
      </div>

      {['secondary', 'tertiary'].map((slot) => (
        <div className="field" key={slot}>
          <label htmlFor={`${slot}-hex`}>
            {slot[0].toUpperCase() + slot.slice(1)} colour{' '}
            <SourceBadge source={palette[`${slot}Source`]} />
          </label>
          <div className="field-row">
            <input
              id={`${slot}-hex`}
              type="text"
              value={palette[slot]}
              onChange={(e) => setManual(slot, e.target.value)}
              spellCheck="false"
            />
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(palette[slot]) ? palette[slot] : '#000000'}
              onChange={(e) => setManual(slot, e.target.value)}
              aria-label={`${slot} colour swatch`}
            />
            <button
              type="button"
              className="small"
              onClick={() => regenerate(slot)}
              title={`Regenerate ${slot} from the ${palette.harmony} harmony`}
            >
              Regenerate
            </button>
          </div>
        </div>
      ))}

      <ContrastWarning text={palette.secondary} background={palette.primary} />
      <ContrastWarning text={palette.tertiary} background={palette.primary} />
    </section>
  );
}

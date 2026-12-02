/**
 * Layout panel: presets and print-guide visibility toggles.
 * Applying a preset only changes placement/styling values; it never deletes
 * artwork or album metadata.
 */

import { LAYOUT_PRESETS } from '../../features/layout/presets.js';

export default function LayoutSettings({ layout, onApplyPreset, onToggleGuides, guides }) {
  return (
    <section className="settings-section" aria-labelledby="layout-heading">
      <h2 id="layout-heading">Layout</h2>

      <div className="field">
        <label htmlFor="layout-preset">Preset</label>
        <select
          id="layout-preset"
          value={layout.preset}
          onChange={(e) => onApplyPreset(e.target.value)}
        >
          {LAYOUT_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>{preset.label}</option>
          ))}
        </select>
        <p className="hint">
          Presets adjust placement and text styling only. Artwork and album
          details are kept.
        </p>
      </div>

      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 550, padding: 0 }}>Print guides</legend>
        <label style={{ display: 'block', marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showTrim}
            onChange={(e) => onToggleGuides('showTrim', e.target.checked)}
          />{' '}
          Trim outline
        </label>
        <label style={{ display: 'block', marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showBleed}
            onChange={(e) => onToggleGuides('showBleed', e.target.checked)}
          />{' '}
          Bleed area
        </label>
        <label style={{ display: 'block', marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showSafe}
            onChange={(e) => onToggleGuides('showSafe', e.target.checked)}
          />{' '}
          Safe margin
        </label>
      </fieldset>
    </section>
  );
}

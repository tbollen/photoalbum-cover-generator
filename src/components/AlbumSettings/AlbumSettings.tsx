/**
 * Album settings panel: project name, preset sizes dropdown, physical
 * dimensions with unit selection, padding, DPI, bleed, and safe margin.
 * Validation errors appear beside the relevant field.
 */

import { UNITS, validateDimensionMm, validateDpi } from '../../features/project/dimensions.js';
import { ALBUM_SIZES, matchAlbumSize } from '../../features/layout/albumSizes.js';
import type { DocumentSettings } from '../../features/project/projectSchema.js';

interface AlbumSettingsProps {
  document: DocumentSettings & { name: string };
  onDocumentChange: (patch: Partial<DocumentSettings> & { name?: string }) => void;
}

export default function AlbumSettings({ document: doc, onDocumentChange }: AlbumSettingsProps) {
  const update = (patch: Partial<DocumentSettings> & { name?: string }) =>
    onDocumentChange({ ...doc, ...patch });
  const widthError = validateDimensionMm(doc.widthMm, "Width");
  const heightError = validateDimensionMm(doc.heightMm, "Height");
  const bleedError = doc.bleedMm < 0 ? "Bleed cannot be negative." : null;
  const safeError = doc.safeMarginMm < 0 ? "Safe margin cannot be negative." : null;
  const paddingError = doc.paddingMm < 0 ? "Padding cannot be negative." : null;
  const dpiError = validateDpi(doc.dpi);

  const matchedSize = matchAlbumSize(doc.widthMm, doc.heightMm);

  const applySize = (id: string) => {
    const size = ALBUM_SIZES.find((s) => s.id === id);
    if (size) update({ widthMm: size.widthMm, heightMm: size.heightMm });
  };

  return (
    <div>
      <div className="field">
        <label htmlFor="album-name">Album name</label>
        <input
          id="album-name"
          type="text"
          value={doc.name ?? ""}
          onChange={(e) => update({ name: e.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor="album-size">Preset size</label>
        <select
          id="album-size"
          value={matchedSize ?? ""}
          onChange={(e) => applySize(e.target.value)}
        >
          <option value="">Custom…</option>
          {ALBUM_SIZES.map((size) => (
            <option key={size.id} value={size.id}>
              {size.label}
            </option>
          ))}
        </select>
        <p className="hint">
          Preset sizes live in <code>src/features/layout/albumSizes.ts</code> and are
          easy to extend.
        </p>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="cover-width">Width</label>
          <input
            id="cover-width"
            type="number"
            min="1"
            step="0.1"
            value={doc.widthMm}
            onChange={(e) => update({ widthMm: Number(e.target.value) })}
            aria-invalid={Boolean(widthError)}
            aria-describedby={widthError ? "width-error" : undefined}
          />
          {widthError && (
            <p className="error-text" id="width-error">
              {widthError}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="cover-height">Height</label>
          <input
            id="cover-height"
            type="number"
            min="1"
            step="0.1"
            value={doc.heightMm}
            onChange={(e) => update({ heightMm: Number(e.target.value) })}
            aria-invalid={Boolean(heightError)}
            aria-describedby={heightError ? "height-error" : undefined}
          />
          {heightError && (
            <p className="error-text" id="height-error">
              {heightError}
            </p>
          )}
        </div>
        <div className="field" style={{ maxWidth: 90 }}>
          <label htmlFor="unit-select">Unit</label>
          <select
            id="unit-select"
            value={doc.unit}
            onChange={(e) => update({ unit: e.target.value })}
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="hint">
        Values are stored internally in millimetres. The unit only affects display
        and entry.
      </p>

      <div className="field-row">
        <div className="field">
          <label htmlFor="padding-input">Padding (mm)</label>
          <input
            id="padding-input"
            type="number"
            min="0"
            step="1"
            value={doc.paddingMm}
            onChange={(e) => update({ paddingMm: Number(e.target.value) })}
            aria-invalid={Boolean(paddingError)}
          />
          {paddingError && <p className="error-text">{paddingError}</p>}
        </div>
        <div className="field">
          <label htmlFor="dpi-input">Export DPI</label>
          <input
            id="dpi-input"
            type="number"
            min="72"
            max="1200"
            step="1"
            value={doc.dpi}
            onChange={(e) => update({ dpi: Number(e.target.value) })}
            aria-invalid={Boolean(dpiError)}
          />
          {dpiError && <p className="error-text">{dpiError}</p>}
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="bleed-input">Bleed (mm)</label>
          <input
            id="bleed-input"
            type="number"
            min="0"
            step="0.5"
            value={doc.bleedMm}
            onChange={(e) => update({ bleedMm: Number(e.target.value) })}
            aria-invalid={Boolean(bleedError)}
          />
          {bleedError && <p className="error-text">{bleedError}</p>}
        </div>
        <div className="field">
          <label htmlFor="safe-input">Safe margin (mm)</label>
          <input
            id="safe-input"
            type="number"
            min="0"
            step="0.5"
            value={doc.safeMarginMm}
            onChange={(e) => update({ safeMarginMm: Number(e.target.value) })}
            aria-invalid={Boolean(safeError)}
          />
          {safeError && <p className="error-text">{safeError}</p>}
        </div>
      </div>
      <p className="hint">
        Padding keeps text inside an inner margin; the safe margin is the print
        guideline.
      </p>
    </div>
  );
}

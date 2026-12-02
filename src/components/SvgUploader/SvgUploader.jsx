/**
 * SVG artwork panel: file upload, preview, colour mapping, and placement.
 * Uploaded files are read locally with FileReader and never leave the device.
 */

import { useRef, useState } from 'react';
import {
  sanitizeSvg,
  extractSvgColors,
  applyColorMappings,
  svgToDataUrl,
} from '../../features/artwork/svgUtils.js';

const MAPPING_TARGETS = [
  { value: '', label: 'Keep original' },
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'tertiary', label: 'Tertiary' },
];

export default function SvgUploader({ artwork, palette, onArtworkChange }) {
  const fileInputRef = useRef(null);
  const [error, setError] = useState('');
  const [detectedColors, setDetectedColors] = useState([]);

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.name.toLowerCase().endsWith('.svg') && file.type !== 'image/svg+xml') {
      setError('Please choose an .svg file.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const sanitized = sanitizeSvg(String(reader.result));
        onArtworkChange({
          ...artwork,
          svgSource: sanitized,
          fileName: file.name,
          colorMappings: {},
        });
        setDetectedColors(extractSvgColors(sanitized));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'The file could not be imported.');
        onArtworkChange({ ...artwork, svgSource: '', fileName: '' });
        setDetectedColors([]);
      }
    };
    reader.onerror = () => setError('The file could not be read.');
    reader.readAsText(file);
    // Allow re-selecting the same file later.
    event.target.value = '';
  };

  // Mappings store the palette slot name ('primary' | 'secondary' |
  // 'tertiary'); the slot is resolved to the current hex at render time so
  // palette changes automatically update mapped artwork.
  const setMapping = (originalColor, target) => {
    const mappings = { ...artwork.colorMappings };
    if (target) {
      mappings[originalColor] = target;
    } else {
      delete mappings[originalColor];
    }
    onArtworkChange({ ...artwork, colorMappings: mappings });
  };

  const resetMappings = () => {
    onArtworkChange({ ...artwork, colorMappings: {} });
  };

  const resolvedMappings = Object.fromEntries(
    Object.entries(artwork.colorMappings ?? {})
      .filter(([, slot]) => palette[slot])
      .map(([original, slot]) => [original, palette[slot]]),
  );
  const mappedSvg = artwork.svgSource
    ? applyColorMappings(artwork.svgSource, resolvedMappings)
    : '';

  return (
    <section className="settings-section" aria-labelledby="artwork-heading">
      <h2 id="artwork-heading">Artwork (SVG)</h2>

      <div className="field">
        <label htmlFor="svg-file">Upload SVG file</label>
        <input
          ref={fileInputRef}
          id="svg-file"
          type="file"
          accept=".svg,image/svg+xml"
          onChange={handleFile}
        />
        {error && <p className="error-text" role="alert">{error}</p>}
        {artwork.fileName && !error && (
          <p className="hint">Loaded: {artwork.fileName}</p>
        )}
      </div>

      {artwork.svgSource && (
        <>
          <div className="field">
            <label htmlFor="artwork-scale">Artwork scale</label>
            <input
              id="artwork-scale"
              type="range"
              min="0.1"
              max="2"
              step="0.05"
              value={artwork.scale ?? 1}
              onChange={(e) => onArtworkChange({ ...artwork, scale: Number(e.target.value) })}
            />
          </div>

          {detectedColors.length > 0 && (
            <div className="field">
              <span className="field-label">Colour mapping</span>
              {detectedColors.map((color) => (
                <div className="field-row" key={color} style={{ alignItems: 'center' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      background: color,
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  />
                  <code style={{ fontSize: 11, flex: 1 }}>{color}</code>
                  <select
                    value={artwork.colorMappings?.[color] ?? ''}
                    onChange={(e) => setMapping(color, e.target.value)}
                    aria-label={`Map ${color} to`}
                    style={{ maxWidth: 130 }}
                  >
                    {MAPPING_TARGETS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
              ))}
              <button type="button" className="small" onClick={resetMappings}>
                Reset to original colours
              </button>
            </div>
          )}

          <div className="field">
            <label htmlFor="artwork-preview">Preview</label>
            <div
              id="artwork-preview"
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: 8,
                background: '#fff',
                textAlign: 'center',
              }}
            >
              <img
                src={svgToDataUrl(mappedSvg)}
                alt={`Artwork preview: ${artwork.fileName || 'imported SVG'}`}
                style={{ maxWidth: '100%', maxHeight: 120 }}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

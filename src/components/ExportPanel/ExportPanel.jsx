/**
 * Export panel: PNG export with DPI selection and bleed option.
 * Shows calculated pixel dimensions before export and warns about
 * impractically large raster sizes.
 */

import { useState } from 'react';
import { exportPixelDimensions, isLargeExport } from '../../features/project/dimensions.js';
import { exportCoverPng } from '../../features/export/pngExport.js';
import { downloadBlob } from '../../utils/download.js';

export default function ExportPanel({ project }) {
  const [dpi, setDpi] = useState(project.document.dpi);
  const [includeBleed, setIncludeBleed] = useState(false);
  const [status, setStatus] = useState(null); // { kind: 'info'|'error'|'success', text }

  const doc = project.document;
  const dims = exportPixelDimensions({
    widthMm: doc.widthMm,
    heightMm: doc.heightMm,
    bleedMm: includeBleed ? doc.bleedMm : 0,
    dpi,
  });
  const large = dims ? isLargeExport(dims) : false;
  const canExport = dims !== null && !large && Boolean(project.artwork.svgSource || project.typography.title);

  const handleExport = async () => {
    setStatus({ kind: 'info', text: 'Rendering export…' });
    try {
      const { blob, widthPx, heightPx } = await exportCoverPng(project, { dpi, includeBleed });
      const baseName = (project.project.name || 'album-cover').replace(/[^\w-]+/g, '-');
      downloadBlob(`${baseName}-${widthPx}x${heightPx}.png`, blob);
      setStatus({ kind: 'success', text: `Exported ${widthPx}×${heightPx} px PNG.` });
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  return (
    <section className="settings-section" aria-labelledby="export-heading">
      <h2 id="export-heading">Export</h2>

      <div className="field-row">
        <div className="field">
          <label htmlFor="export-dpi">DPI</label>
          <input
            id="export-dpi"
            type="number"
            min="72"
            max="1200"
            value={dpi}
            onChange={(e) => setDpi(Number(e.target.value))}
          />
        </div>
        <div className="field" style={{ alignSelf: 'end' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={includeBleed}
              onChange={(e) => setIncludeBleed(e.target.checked)}
            />
            Include bleed
          </label>
        </div>
      </div>

      {dims && (
        <p className="hint">
          Output size: {dims.widthPx} × {dims.heightPx} px
          {large && ' — too large to render reliably; lower the DPI.'}
        </p>
      )}

      <button
        type="button"
        className="primary"
        onClick={handleExport}
        disabled={!canExport}
      >
        Export PNG
      </button>

      {status && (
        <p className={`export-status ${status.kind}`} role="status" style={{ marginTop: 8 }}>
          {status.text}
        </p>
      )}
    </section>
  );
}

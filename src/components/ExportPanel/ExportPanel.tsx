/**
 * Export panel: PNG export with DPI and bleed options. Shows the resulting
 * pixel dimensions and warns before very large exports.
 */

import { useState } from "react";
import { exportCoverPng } from "../../features/export/pngExport.js";
import { exportPixelDimensions, isLargeExport } from "../../features/project/dimensions.js";
import { downloadBlob } from "../../utils/download.js";
import type { Project } from "../../features/project/projectSchema.js";

interface ExportPanelProps {
  project: Project;
}

export default function ExportPanel({ project }: ExportPanelProps) {
  const [dpi, setDpi] = useState(project.document.dpi);
  const [includeBleed, setIncludeBleed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const dims = exportPixelDimensions({
    widthMm: project.document.widthMm,
    heightMm: project.document.heightMm,
    bleedMm: includeBleed ? project.document.bleedMm : 0,
    dpi,
  });
  const large = dims ? isLargeExport(dims) : false;
  const hasContent = Boolean(project.artwork.svgSource || project.typography.title);
  const canExport = Boolean(dims) && !large && hasContent && !busy;

  const baseName = (project.project.name || "cover").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "") || "cover";

  const handleExport = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const { blob, widthPx, heightPx } = await exportCoverPng(project, { dpi, includeBleed });
      downloadBlob(`${baseName}-${widthPx}x${heightPx}.png`, blob);
      setStatus({ kind: "success", text: `Exported ${widthPx}×${heightPx} px.` });
    } catch (err) {
      setStatus({
        kind: "error",
        text: err instanceof Error ? err.message : "Export failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="export-dpi">DPI</label>
          <input
            id="export-dpi"
            type="number"
            min="72"
            max="1200"
            step="1"
            value={dpi}
            onChange={(e) => setDpi(Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label style={{ display: "block", marginTop: 24 }}>
            <input
              type="checkbox"
              checked={includeBleed}
              onChange={(e) => setIncludeBleed(e.target.checked)}
            />{" "}
            Include bleed
          </label>
        </div>
      </div>

      {dims && (
        <p className="hint">
          Output size: {dims.widthPx} × {dims.heightPx} px
          {includeBleed ? " (including bleed)" : ""}.
        </p>
      )}
      {large && (
        <p className="error-text" role="status">
          This export is very large and may fail or take a long time. Lower the
          DPI or the cover size.
        </p>
      )}
      {!hasContent && (
        <p className="hint">Add artwork or a title before exporting.</p>
      )}

      <button type="button" onClick={handleExport} disabled={!canExport}>
        {busy ? "Exporting…" : "Export PNG"}
      </button>

      {status && (
        <p className={`export-status ${status.kind}`} role="status">
          {status.text}
        </p>
      )}
    </div>
  );
}

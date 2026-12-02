/**
 * Application shell and central project state.
 *
 * State is a single project object (see features/project/projectSchema.js).
 * All updates are non-destructive: settings panels patch only their own
 * section, and layout presets only change placement values.
 */

import { useCallback, useMemo, useState } from 'react';
import AlbumSettings from '../components/AlbumSettings/AlbumSettings.jsx';
import ColorPalette from '../components/ColorPalette/ColorPalette.jsx';
import SvgUploader from '../components/SvgUploader/SvgUploader.jsx';
import TypographySettings from '../components/TypographySettings/TypographySettings.jsx';
import LayoutSettings from '../components/LayoutSettings/LayoutSettings.jsx';
import CoverPreview from '../components/CoverPreview/CoverPreview.jsx';
import ExportPanel from '../components/ExportPanel/ExportPanel.jsx';
import ProjectControls from '../components/ProjectControls/ProjectControls.jsx';
import { createDefaultProject } from '../features/project/projectSchema.js';
import { generateHarmonyColors } from '../features/colors/harmony.js';
import { getLayoutPreset } from '../features/layout/presets.js';
import '../styles/app.css';

export default function App() {
  const [project, setProject] = useState(createDefaultProject);
  const [guides, setGuides] = useState({ showTrim: true, showBleed: false, showSafe: true });
  const [zoom, setZoom] = useState(0.8);
  const [status, setStatus] = useState(null);
  const [dirty, setDirty] = useState(false);

  const updateProject = useCallback((updater) => {
    setProject((prev) => updater(prev));
    setDirty(true);
  }, []);

  /**
   * Palette changes: when the primary colour or harmony mode changes,
   * generated secondary/tertiary colours are recomputed from the harmony.
   * Manual overrides (source === 'manual') are preserved.
   */
  const handlePaletteChange = useCallback(
    (nextPalette) => {
      updateProject((prev) => {
        const palette = { ...prev.palette, ...nextPalette };
        const primaryChanged = nextPalette.primary !== undefined && nextPalette.primary !== prev.palette.primary;
        const harmonyChanged = nextPalette.harmony !== undefined && nextPalette.harmony !== prev.palette.harmony;

        if (primaryChanged || harmonyChanged) {
          const generated = generateHarmonyColors(palette.primary, palette.harmony);
          if (palette.secondarySource !== 'manual' || harmonyChanged) {
            palette.secondary = generated.secondary;
            if (!harmonyChanged) palette.secondarySource = 'generated';
          }
          if (palette.tertiarySource !== 'manual' || harmonyChanged) {
            palette.tertiary = generated.tertiary;
            if (!harmonyChanged) palette.tertiarySource = 'generated';
          }
        }
        return { ...prev, palette };
      });
    },
    [updateProject],
  );

  /** Regenerate one palette slot from the current harmony (variant varies lightness). */
  const handleRegenerate = useCallback(
    (slot) => {
      updateProject((prev) => {
        const palette = { ...prev.palette };
        const variant = Math.floor(Math.random() * 4); // lightness variant 0-3
        const generated = generateHarmonyColors(palette.primary, palette.harmony, variant);
        palette[slot] = slot === 'secondary' ? generated.secondary : generated.tertiary;
        palette[`${slot}Source`] = 'generated';
        return { ...prev, palette };
      });
    },
    [updateProject],
  );

  const handleApplyPreset = useCallback(
    (presetId) => {
      updateProject((prev) => {
        const preset = getLayoutPreset(presetId);
        if (!preset) return prev;
        return {
          ...prev,
          layout: { preset: presetId },
          artwork: { ...prev.artwork, x: preset.artwork.x, y: preset.artwork.y, scale: preset.artwork.scale },
          typography: {
            ...prev.typography,
            fontSize: preset.title.size,
            fontWeight: preset.title.weight,
          },
        };
      });
    },
    [updateProject],
  );

  const handleProjectLoad = useCallback((loaded) => {
    setProject(loaded);
    setDirty(false);
    setStatus(null);
  }, []);

  const documentWithDefaults = useMemo(
    () => ({ name: project.project.name, ...project.document }),
    [project],
  );

  const handleDocumentChange = useCallback(
    (patch) => {
      updateProject((prev) => {
        const { name, ...docPatch } = patch;
        return {
          ...prev,
          project: name !== undefined ? { ...prev.project, name } : prev.project,
          document: { ...prev.document, ...docPatch },
        };
      });
    },
    [updateProject],
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          {dirty && <span className="unsaved-dot" title="Unsaved changes" aria-label="Unsaved changes" />}
          Photo Album Designer
        </h1>
        <div className="header-actions">
          <ProjectControls project={project} onProjectLoad={handleProjectLoad} onStatus={setStatus} />
          <span className="visually-hidden" aria-live="polite">{status?.text}</span>
        </div>
      </header>

      <div className="app-layout">
        <aside className="settings-panel" aria-label="Design settings">
          <AlbumSettings document={documentWithDefaults} onDocumentChange={handleDocumentChange} />
          <ColorPalette
            palette={project.palette}
            onPaletteChange={handlePaletteChange}
          />
          <SvgUploader
            artwork={project.artwork}
            palette={project.palette}
            onArtworkChange={(artwork) => updateProject((prev) => ({ ...prev, artwork }))}
          />
          <TypographySettings
            typography={project.typography}
            background={project.palette.primary}
            onTypographyChange={(typography) => updateProject((prev) => ({ ...prev, typography }))}
          />
          <LayoutSettings
            layout={project.layout}
            guides={guides}
            onApplyPreset={handleApplyPreset}
            onToggleGuides={(key, value) => setGuides((g) => ({ ...g, [key]: value }))}
          />
          <ExportPanel project={project} />
        </aside>

        <main className="preview-area" aria-label="Live preview">
          <div className="preview-toolbar">
            <label htmlFor="zoom-slider">Zoom</label>
            <input
              id="zoom-slider"
              type="range"
              min="0.3"
              max="1.5"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" className="small" onClick={() => setZoom(0.8)}>
              Fit
            </button>
          </div>
          <div className="preview-canvas-wrap">
            <CoverPreview project={project} guides={guides} zoom={zoom} />
          </div>
          <p className="hint" style={{ margin: 0 }}>
            Preview colours are approximate; check exported files before
            printing. Monitor appearance varies.
          </p>
          {status && (
            <p className={`export-status ${status.kind}`} role="status">
              {status.text}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

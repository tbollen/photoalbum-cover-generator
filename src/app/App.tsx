/**
 * Application shell and central project state.
 *
 * State is a single project object (see features/project/projectSchema.ts).
 * All updates are non-destructive: settings panels patch only their own
 * section, and layout presets only change placement values.
 *
 * Settings live in collapsible accordion sections (collapsed by default).
 * Layout values edited after applying a preset are stored as overrides;
 * "Revert to preset" clears them.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Accordion from '../components/Accordion/Accordion.js';
import AlbumSettings from '../components/AlbumSettings/AlbumSettings.js';
import ColorPalette from '../components/ColorPalette/ColorPalette.js';
import SvgUploader from '../components/SvgUploader/SvgUploader.js';
import TypographySettings from '../components/TypographySettings/TypographySettings.js';
import LayoutSettings from '../components/LayoutSettings/LayoutSettings.js';
import CoverPreview from '../components/CoverPreview/CoverPreview.js';
import ExportPanel from '../components/ExportPanel/ExportPanel.js';
import MaterialIcon from '../components/MaterialIcon/MaterialIcon.js';
import ProjectControls from '../components/ProjectControls/ProjectControls.js';
import {
  applySchemaDefaults,
  createDefaultProject,
  validateProject,
  type DocumentSettings,
  type Palette,
  type Project,
  type Typography,
} from '../features/project/projectSchema.js';
import { generateHarmonyColors } from '../features/colors/harmony.js';
import { ensureStylesheet, ensureFontsLoaded } from '../features/fonts/googleFonts.js';
import { loadProjectFromStorage } from '../features/project/projectStorage.js';
import '../styles/app.css';

type Status = { kind: 'info' | 'error' | 'success'; text: string } | null;

export default function App() {
  // Restore the last saved project from browser storage; fall back to the
  // default project when nothing (valid) is stored.
  const [project, setProject] = useState<Project>(() => loadProjectFromStorage() ?? createDefaultProject());
  const [guides, setGuides] = useState({ showTrim: true, showBleed: false, showSafe: true });
  const [zoom, setZoom] = useState(0.8);

  // Measure the preview container so "fit" is a real pixel size. The SVG is
  // then sized in px (zoom * fit) so zooming in overflows and scrolls instead
  // of being clamped back to fit by CSS max-width/max-height.
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const [fitSize, setFitSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      // Subtract the wrap's own padding so the cover fits inside it.
      const availW = Math.max(rect.width - 48, 50);
      const availH = Math.max(rect.height - 48, 50);
      setFitSize({ width: availW, height: availH });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [status, setStatus] = useState<Status>(null);
  const [dirty, setDirty] = useState(false);

  const updateProject = useCallback((updater: (prev: Project) => Project) => {
    setProject((prev) => updater(prev));
    setDirty(true);
  }, []);

  /**
   * Palette changes: when the primary colour or harmony mode changes,
   * generated secondary/tertiary colours are recomputed from the harmony.
   * Manual overrides (source === 'manual') are preserved.
   */
  const handlePaletteChange = useCallback(
    (nextPalette: Partial<Palette>) => {
      updateProject((prev) => {
        const palette = { ...prev.palette, ...nextPalette };
        const primaryChanged =
          nextPalette.primary !== undefined && nextPalette.primary !== prev.palette.primary;
        const harmonyChanged =
          nextPalette.harmony !== undefined && nextPalette.harmony !== prev.palette.harmony;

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
    (slot: 'secondary' | 'tertiary') => {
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

  const handleDocumentChange = useCallback(
    (patch: Partial<DocumentSettings> & { name?: string }) => {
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

  const handleTypographyChange = useCallback(
    (patch: Partial<Typography>) => {
      updateProject((prev) => ({ ...prev, typography: { ...prev.typography, ...patch } }));
    },
    [updateProject],
  );

  const handleArtworkChange = useCallback(
    (patch: Partial<Project['artwork']>) => {
      updateProject((prev) => {
        // Placement values (x/y/scale/anchor) are layout concerns: the
        // preview and export read them from layout.overrides over the
        // preset, so patches are mirrored there. Without this, the
        // position/scale inputs in the Artwork panel would have no effect.
        const { x, y, scale, anchor, ...artworkPatch } = patch;
        const placementOverride: Project['layout']['overrides']['artwork'] = {
          ...prev.layout.overrides.artwork,
        };
        if (x !== undefined) placementOverride.x = x;
        if (y !== undefined) placementOverride.y = y;
        if (scale !== undefined) placementOverride.scale = scale;
        if (anchor !== undefined) placementOverride.anchor = anchor;
        return {
          ...prev,
          artwork: { ...prev.artwork, ...artworkPatch, x: x ?? prev.artwork.x, y: y ?? prev.artwork.y, scale: scale ?? prev.artwork.scale, anchor: anchor ?? prev.artwork.anchor },
          layout: {
            ...prev.layout,
            overrides: { ...prev.layout.overrides, artwork: placementOverride },
          },
        };
      });
    },
    [updateProject],
  );

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      updateProject((prev) => ({
        ...prev,
        layout: {
          ...prev.layout,
          preset: presetId,
          overrides: { artwork: {}, title: {}, subtitle: {} },
        },
      }));
    },
    [updateProject],
  );

  const handleLayoutOverride = useCallback(
    (group: "artwork" | "title" | "subtitle", key: string, value: number | string) => {
      updateProject((prev) => ({
        ...prev,
        layout: {
          ...prev.layout,
          overrides: {
            ...prev.layout.overrides,
            [group]: {
              ...prev.layout.overrides[group],
              [key]: value,
            },
          },
        },
      }));
    },
    [updateProject],
  );

  const handleRevertToPreset = useCallback(() => {
    updateProject((prev) => ({
      ...prev,
      layout: {
        ...prev.layout,
        overrides: { artwork: {}, title: {}, subtitle: {} },
      },
    }));
  }, [updateProject]);

  const handleToggleGuides = useCallback(
    (key: "showTrim" | "showBleed" | "showSafe", value: boolean) => {
      setGuides((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleProjectLoad = useCallback((loaded: Project) => {
    setProject(loaded);
    setDirty(false);
    setStatus(null);
  }, []);

  const handleOpenFile = useCallback(
    (parsed: unknown) => {
      const result = validateProject(parsed);
      if (!result.valid) {
        setStatus({ kind: 'error', text: `Cannot open project: ${result.error}` });
        return;
      }
      if (result.project) {
        handleProjectLoad(applySchemaDefaults(result.project));
        setStatus({ kind: 'success', text: `Opened "${result.project.project.name}".` });
      }
    },
    [handleProjectLoad],
  );

  const documentWithDefaults = useMemo(
    () => ({ name: project.project.name, ...project.document }),
    [project.project.name, project.document],
  );

  // Load any Google Fonts used by the project: inject their stylesheets and
  // re-render once loading completes so text measurement and the preview use
  // the real fonts (fontsVersion invalidates the preview's memoised wrap).
  const [fontsVersion, setFontsVersion] = useState(0);
  const googleFontFamilies = useMemo(
    () => Object.keys(project.typography.googleFonts ?? {}),
    [project.typography.googleFonts],
  );
  useEffect(() => {
    if (googleFontFamilies.length === 0) return;
    for (const family of googleFontFamilies) {
      const url = project.typography.googleFonts?.[family];
      if (url) ensureStylesheet(url);
    }
    let cancelled = false;
    ensureFontsLoaded(googleFontFamilies).then(() => {
      if (!cancelled) setFontsVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [googleFontFamilies, project.typography.googleFonts]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          {dirty && (
            <span className="unsaved-dot" title="Unsaved changes" aria-label="Unsaved changes" />
          )}
          Photo Album Designer
        </h1>
        <div className="header-actions">
          <ProjectControls project={project} onProjectLoad={handleOpenFile} onStatus={setStatus} />
          <span className="visually-hidden" aria-live="polite">
            {status?.text}
          </span>
        </div>
      </header>

      <div className="app-layout">
        <aside className="settings-panel" aria-label="Design settings">
          <Accordion id="album" title="Album" summary={project.project.name}>
            <AlbumSettings document={documentWithDefaults} onDocumentChange={handleDocumentChange} />
          </Accordion>

          <Accordion id="artwork" title="Artwork" summary={project.artwork.fileName || 'No artwork'}>
            <SvgUploader
              artwork={project.artwork}
              palette={project.palette}
              onArtworkChange={handleArtworkChange}
            />
          </Accordion>

          <Accordion id="layout" title="Layout" summary={project.layout.preset}>
            <LayoutSettings
              layout={project.layout}
              guides={guides}
              onApplyPreset={handleApplyPreset}
              onOverrideChange={handleLayoutOverride}
              onRevertToPreset={handleRevertToPreset}
              onToggleGuides={handleToggleGuides}
            />
          </Accordion>

          <Accordion id="typography" title="Typography" summary={project.typography.title}>
            <TypographySettings
              typography={project.typography}
              palette={project.palette}
              background={project.palette.primary}
              onTypographyChange={handleTypographyChange}
            />
          </Accordion>

          <Accordion id="palette" title="Colour palette" summary={project.palette.primary}>
            <ColorPalette
              palette={project.palette}
              onPaletteChange={handlePaletteChange}
              onRegenerate={handleRegenerate}
            />
          </Accordion>

          <Accordion id="export" title="Export">
            <ExportPanel project={project} />
          </Accordion>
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
            <button
              type="button"
              className="small"
              title="Set zoom to 100%"
              onClick={() => setZoom(1)}
            >
              <MaterialIcon name="numeric-1-box-outline" />
              Actual size
            </button>
          </div>
          <div className="preview-canvas-wrap" ref={canvasWrapRef}>
            <CoverPreview
              project={project}
              guides={guides}
              zoom={zoom}
              fitSize={fitSize}
              fontsVersion={fontsVersion}
            />
          </div>
          <p className="hint" style={{ margin: 0 }}>
            Preview colours are approximate; check exported files before printing.
            Monitor appearance varies.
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

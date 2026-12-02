/**
 * SVG artwork panel: file upload, preview, colour mapping, and placement
 * controls (position, scale, anchor point). Uploaded files are read locally
 * and never leave the device.
 */

import { useRef, useState } from "react";
import {
  sanitizeSvg,
  extractSvgColors,
  applyColorMappings,
  parseSlotMapping,
  resolveColorMappings,
  svgToDataUrl,
} from "../../features/artwork/svgUtils.js";
import {
  ANCHOR_POINTS,
  type AnchorPoint,
  type Artwork,
  type Palette,
} from "../../features/project/projectSchema.js";

const ANCHOR_LABELS: Record<AnchorPoint, string> = {
  "top-left": "Top left",
  "top-center": "Top centre",
  "top-right": "Top right",
  "middle-left": "Middle left",
  "middle-center": "Middle centre",
  "middle-right": "Middle right",
  "bottom-left": "Bottom left",
  "bottom-center": "Bottom centre",
  "bottom-right": "Bottom right",
};

const MAPPING_TARGETS = [
  { value: "", label: "Keep original" },
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "tertiary", label: "Tertiary" },
  { value: "custom", label: "Custom" },
];

interface SvgUploaderProps {
  artwork: Artwork;
  palette: Palette;
  onArtworkChange: (patch: Partial<Artwork>) => void;
}

export default function SvgUploader({ artwork, palette, onArtworkChange }: SvgUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [detectedColors, setDetectedColors] = useState<string[]>([]);
  const [pastedSvg, setPastedSvg] = useState("");

  const applySvgSource = (source: string, name: string) => {
    try {
      const sanitized = sanitizeSvg(source);
      onArtworkChange({ svgSource: sanitized, fileName: name, colorMappings: {} });
      setDetectedColors(extractSvgColors(sanitized));
      setError(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The SVG could not be imported.");
      return false;
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".svg")) {
      setError("Please choose an .svg file.");
      return;
    }
    const text = await file.text();
    applySvgSource(text, file.name);
  };

  const handlePasteApply = () => {
    if (!pastedSvg.trim()) {
      setError("Paste some SVG markup first.");
      return;
    }
    if (applySvgSource(pastedSvg, "pasted-svg.svg")) {
      setPastedSvg("");
    }
  };

  // Mappings store either a palette slot name (optionally with an alpha
  // modifier, e.g. "secondary/50%") or a custom hex ('#rrggbb'); slot names
  // are resolved to the current hex at render time so palette changes
  // automatically update mapped artwork.
  const setCustomMappingColor = (originalColor: string, hex: string) => {
    onArtworkChange({
      colorMappings: { ...artwork.colorMappings, [originalColor]: hex },
    });
  };

  /** Store a slot mapping with an alpha modifier, e.g. "secondary/50%". */
  const setSlotMapping = (originalColor: string, slot: string, alpha: number | null) => {
    const value = alpha === null ? slot : `${slot}/${Math.round(alpha * 100)}%`;
    onArtworkChange({
      colorMappings: { ...artwork.colorMappings, [originalColor]: value },
    });
  };

  const resetMappings = () => onArtworkChange({ colorMappings: {} });

  const resolvedMappings = resolveColorMappings(artwork.colorMappings, palette);
  const mappedSvg = artwork.svgSource
    ? applyColorMappings(artwork.svgSource, resolvedMappings)
    : "";

  return (
    <div>
      <div className="field">
        <label htmlFor="svg-file">Artwork file (SVG)</label>
        <input
          id="svg-file"
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            // Allow re-selecting the same file later.
            e.target.value = "";
          }}
        />
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        {artwork.fileName && !error && <p className="hint">Loaded: {artwork.fileName}</p>}
      </div>

      <div className="field">
        <label htmlFor="svg-paste">Or paste SVG code</label>
        <textarea
          id="svg-paste"
          rows={4}
          placeholder='<svg viewBox="0 0 100 100">…</svg>'
          value={pastedSvg}
          onChange={(e) => setPastedSvg(e.target.value)}
          spellCheck={false}
        />
        <button type="button" className="small" onClick={handlePasteApply}>
          Apply pasted SVG
        </button>
      </div>

      {artwork.svgSource && (
        <div className="field">
          <button
            type="button"
            className="small"
            onClick={() => {
              onArtworkChange({ svgSource: "", fileName: "" });
              setDetectedColors([]);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          >
            Remove artwork
          </button>
        </div>
      )}

      <div className="field-row">
        <div className="field">
          <label htmlFor="artwork-x-input">Position X (0–1)</label>
          <input
            id="artwork-x-input"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={artwork.x}
            onChange={(e) => onArtworkChange({ x: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="artwork-y-input">Position Y (0–1)</label>
          <input
            id="artwork-y-input"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={artwork.y}
            onChange={(e) => onArtworkChange({ y: Number(e.target.value) })}
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="artwork-scale-input">Scale</label>
          <input
            id="artwork-scale-input"
            type="number"
            min="0.05"
            max="3"
            step="0.05"
            value={artwork.scale}
            onChange={(e) => onArtworkChange({ scale: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="artwork-anchor-input">Anchor point</label>
          <select
            id="artwork-anchor-input"
            value={artwork.anchor}
            onChange={(e) => onArtworkChange({ anchor: e.target.value as AnchorPoint })}
          >
            {ANCHOR_POINTS.map((anchor) => (
              <option key={anchor} value={anchor}>
                {ANCHOR_LABELS[anchor]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="hint">
        The anchor point pins the artwork inside its box when it is larger than
        the box. Default is middle centre.
      </p>

      {artwork.svgSource && detectedColors.length > 0 && (
        <div className="field">
          <span className="field-label">Colour mapping</span>
          {detectedColors.map((color) => {
            const mapping = artwork.colorMappings?.[color] ?? "";
            const isCustom = mapping === "custom" || mapping.startsWith("#");
            const slotMapping = isCustom ? null : parseSlotMapping(mapping);
            const slotAlpha = slotMapping?.alpha ?? null;
            return (
              <div className="field" key={color}>
                <div className="field-row" style={{ alignItems: "center" }}>
                  <span
                    style={{
                      display: "inline-block",
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      background: color,
                      border: "1px solid var(--border)",
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  />
                  <code style={{ fontSize: 11, flex: 1 }}>{color}</code>
                  <select
                    value={isCustom ? "custom" : slotMapping?.slot ?? mapping}
                    onChange={(e) => {
                      if (e.target.value === "custom") {
                        // Seed the custom colour with the original so the
                        // picker starts from a sensible value.
                        setCustomMappingColor(color, /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#000000");
                      } else {
                        setSlotMapping(color, e.target.value, null);
                      }
                    }}
                    aria-label={`Map ${color} to`}
                    style={{ maxWidth: 130 }}
                  >
                    {MAPPING_TARGETS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                {slotMapping && (
                  <div className="field-row" style={{ alignItems: "center", marginTop: 4 }}>
                    <label
                      htmlFor={`alpha-${color}`}
                      style={{ fontSize: 12, flexShrink: 0 }}
                    >
                      Opacity
                    </label>
                    <input
                      id={`alpha-${color}`}
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={slotAlpha === null ? 100 : Math.round(slotAlpha * 100)}
                      onChange={(e) =>
                        setSlotMapping(color, slotMapping.slot, Number(e.target.value) / 100)
                      }
                      aria-label={`Opacity for ${color}`}
                      style={{ flex: 1 }}
                    />
                    <span style={{ fontSize: 12, minWidth: 38, textAlign: "right" }}>
                      {slotAlpha === null ? 100 : Math.round(slotAlpha * 100)}%
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          {detectedColors.some((color) => {
            const mapping = artwork.colorMappings?.[color] ?? "";
            return mapping === "custom" || mapping.startsWith("#");
          }) && (
            <div className="field" style={{ marginTop: 6 }}>
              <span className="field-label">Custom colours</span>
              {detectedColors
                .filter((color) => {
                  const mapping = artwork.colorMappings?.[color] ?? "";
                  return mapping === "custom" || mapping.startsWith("#");
                })
                .map((color) => {
                  const hex = artwork.colorMappings?.[color] ?? "#000000";
                  return (
                    <div className="field-row" key={color} style={{ alignItems: "center" }}>
                      <code style={{ fontSize: 11, flex: 1 }}>{color} →</code>
                      <input
                        type="text"
                        value={hex}
                        onChange={(e) => setCustomMappingColor(color, e.target.value)}
                        aria-label={`Custom hex for ${color}`}
                        style={{ flex: 1, minWidth: 90 }}
                      />
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#000000"}
                        onChange={(e) => setCustomMappingColor(color, e.target.value)}
                        aria-label={`Custom colour picker for ${color}`}
                      />
                    </div>
                  );
                })}
            </div>
          )}
          <button type="button" className="small" onClick={resetMappings}>
            Reset to original colours
          </button>
        </div>
      )}

      {artwork.svgSource && (
        <div className="field">
          <label htmlFor="artwork-preview">Preview</label>
          <div
            id="artwork-preview"
            style={{
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              padding: 8,
              background: "#fff",
              textAlign: "center",
            }}
          >
            <img
              src={svgToDataUrl(mappedSvg)}
              alt={`Artwork preview: ${artwork.fileName || "imported SVG"}`}
              style={{ maxWidth: "100%", maxHeight: 120 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

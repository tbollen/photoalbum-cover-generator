/**
 * Colour palette panel: primary colour with harmony mode, generated
 * secondary/tertiary slots (each can be regenerated or overridden manually),
 * and contrast warnings against the primary colour.
 */

import { HARMONY_MODES } from "../../features/colors/harmony.js";
import { contrastRatio } from "../../features/colors/colorUtils.js";
import type { Palette, PaletteSlot } from "../../features/project/projectSchema.js";

const HARMONY_LABELS: Record<string, string> = {
  monochromatic: "Monochromatic",
  analogous: "Analogous",
  complementary: "Complementary",
  "split-complementary": "Split complementary",
  triadic: "Triadic",
  tetradic: "Tetradic",
  square: "Square",
  shades: "Shades",
};

interface ColorPaletteProps {
  palette: Palette;
  onPaletteChange: (patch: Partial<Palette>) => void;
  onRegenerate: (slot: "secondary" | "tertiary") => void;
}

function SourceBadge({ source }: { source: "generated" | "manual" }) {
  return (
    <span className={`source-badge${source === "manual" ? " overridden" : ""}`}>
      {source === "manual" ? "manual" : "generated"}
    </span>
  );
}

function ContrastWarning({ color, background }: { color: string; background: string }) {
  const ratio = contrastRatio(color, background);
  if (ratio === null || ratio >= 3) return null;
  return (
    <p className="error-text" role="status">
      Low contrast ({ratio.toFixed(1)}:1) against the primary colour.
    </p>
  );
}

export default function ColorPalette({ palette, onPaletteChange, onRegenerate }: ColorPaletteProps) {
  const update = (patch: Partial<Palette>) => onPaletteChange({ ...palette, ...patch });

  const slotRow = (slot: Exclude<PaletteSlot, "primary">) => {
    const source = slot === "secondary" ? palette.secondarySource : palette.tertiarySource;
    const value = palette[slot];
    return (
      <div className="field-row" key={slot} style={{ alignItems: "center" }}>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor={`${slot}-color`}>
            {slot.charAt(0).toUpperCase() + slot.slice(1)} <SourceBadge source={source} />
          </label>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              id={`${slot}-color`}
              type="text"
              value={value}
              onChange={(e) =>
                update({ [slot]: e.target.value, [`${slot}Source`]: "manual" } as Partial<Palette>)
              }
              style={{ flex: 1, minWidth: 90 }}
            />
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
              onChange={(e) =>
                update({ [slot]: e.target.value, [`${slot}Source`]: "manual" } as Partial<Palette>)
              }
              aria-label={`${slot} colour picker`}
            />
            <button
              type="button"
              className="small"
              onClick={() => onRegenerate(slot)}
              title="Regenerate this colour from the harmony"
            >
              Regenerate
            </button>
          </div>
          <ContrastWarning color={value} background={palette.primary} />
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="field">
        <label htmlFor="primary-color">Primary (also the cover background)</label>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input
            id="primary-color"
            type="text"
            value={palette.primary}
            onChange={(e) => update({ primary: e.target.value })}
            style={{ flex: 1, minWidth: 90 }}
          />
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(palette.primary) ? palette.primary : "#000000"}
            onChange={(e) => update({ primary: e.target.value })}
            aria-label="Primary colour picker"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="harmony-mode">Harmony mode</label>
        <select
          id="harmony-mode"
          value={palette.harmony}
          onChange={(e) => update({ harmony: e.target.value })}
        >
          {HARMONY_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {HARMONY_LABELS[mode] ?? mode}
            </option>
          ))}
        </select>
        <p className="hint">
          Changing the primary colour or harmony regenerates colours that are
          still marked "generated". Manual colours are kept.
        </p>
      </div>

      {slotRow("secondary")}
      {slotRow("tertiary")}
    </div>
  );
}

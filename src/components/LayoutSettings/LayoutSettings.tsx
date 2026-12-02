/**
 * Layout panel: preset selector, all layout options (artwork placement and
 * anchor, title/subtitle placement and styling), a revert-to-preset button,
 * and print-guide visibility toggles.
 *
 * Every value a preset sets is editable here; edits are stored as overrides
 * in project state. "Revert to preset" clears the overrides.
 */

import { LAYOUT_PRESETS } from "../../features/layout/presets.js";
import { ANCHOR_POINTS, type AnchorPoint, type Layout } from "../../features/project/projectSchema.js";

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

interface LayoutSettingsProps {
  layout: Layout;
  guides: { showTrim: boolean; showBleed: boolean; showSafe: boolean };
  onApplyPreset: (presetId: string) => void;
  onOverrideChange: (
    group: "artwork" | "title" | "subtitle",
    key: string,
    value: number | string,
  ) => void;
  onRevertToPreset: () => void;
  onToggleGuides: (key: "showTrim" | "showBleed" | "showSafe", value: boolean) => void;
}

export default function LayoutSettings({
  layout,
  guides,
  onApplyPreset,
  onOverrideChange,
  onRevertToPreset,
  onToggleGuides,
}: LayoutSettingsProps) {
  const preset = LAYOUT_PRESETS.find((p) => p.id === layout.preset);
  const overrides = layout.overrides;
  const hasOverrides =
    Object.keys(overrides.artwork).length > 0 ||
    Object.keys(overrides.title).length > 0 ||
    Object.keys(overrides.subtitle).length > 0;

  const num = (value: number | undefined, fallback: number) =>
    value ?? fallback;

  return (
    <div>
      <div className="field">
        <label htmlFor="layout-preset">Preset</label>
        <select
          id="layout-preset"
          value={layout.preset}
          onChange={(e) => onApplyPreset(e.target.value)}
        >
          {LAYOUT_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        {preset && <p className="hint">{preset.description}</p>}
      </div>

      <button
        type="button"
        className="small"
        onClick={onRevertToPreset}
        disabled={!hasOverrides}
        title="Restore all placement and styling values from the preset"
      >
        Revert to preset
      </button>
      {hasOverrides && (
        <p className="hint">Values marked • have been changed from the preset.</p>
      )}

      <h3 className="sub-heading">Artwork placement</h3>
      <div className="field-row">
        <div className="field">
          <label htmlFor="artwork-x">
            Centre X{overrides.artwork.x !== undefined && " •"}
          </label>
          <input
            id="artwork-x"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.artwork.x, preset?.artwork.x ?? 0.5)}
            onChange={(e) => onOverrideChange("artwork", "x", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="artwork-y">
            Centre Y{overrides.artwork.y !== undefined && " •"}
          </label>
          <input
            id="artwork-y"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.artwork.y, preset?.artwork.y ?? 0.5)}
            onChange={(e) => onOverrideChange("artwork", "y", Number(e.target.value))}
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="artwork-scale">
            Scale{overrides.artwork.scale !== undefined && " •"}
          </label>
          <input
            id="artwork-scale"
            type="number"
            min="0.05"
            max="3"
            step="0.05"
            value={num(overrides.artwork.scale, preset?.artwork.scale ?? 1)}
            onChange={(e) => onOverrideChange("artwork", "scale", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="artwork-anchor">
            Anchor point{overrides.artwork.anchor !== undefined && " •"}
          </label>
          <select
            id="artwork-anchor"
            value={overrides.artwork.anchor ?? "middle-center"}
            onChange={(e) => onOverrideChange("artwork", "anchor", e.target.value)}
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

      <h3 className="sub-heading">Title placement</h3>
      <div className="field-row">
        <div className="field">
          <label htmlFor="title-x">
            X{overrides.title.x !== undefined && " •"}
          </label>
          <input
            id="title-x"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.title.x, preset?.title.x ?? 0.5)}
            onChange={(e) => onOverrideChange("title", "x", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="title-y">
            Y{overrides.title.y !== undefined && " •"}
          </label>
          <input
            id="title-y"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.title.y, preset?.title.y ?? 0.5)}
            onChange={(e) => onOverrideChange("title", "y", Number(e.target.value))}
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="title-size">
            Size (mm){overrides.title.size !== undefined && " •"}
          </label>
          <input
            id="title-size"
            type="number"
            min="4"
            max="120"
            step="1"
            value={num(overrides.title.size, preset?.title.size ?? 32)}
            onChange={(e) => onOverrideChange("title", "size", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="title-weight">
            Weight{overrides.title.weight !== undefined && " •"}
          </label>
          <select
            id="title-weight"
            value={num(overrides.title.weight, preset?.title.weight ?? 600)}
            onChange={(e) => onOverrideChange("title", "weight", Number(e.target.value))}
          >
            {[300, 400, 500, 600, 700, 800].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h3 className="sub-heading">Subtitle placement</h3>
      <div className="field-row">
        <div className="field">
          <label htmlFor="subtitle-x">
            X{overrides.subtitle.x !== undefined && " •"}
          </label>
          <input
            id="subtitle-x"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.subtitle.x, preset?.subtitle.x ?? 0.5)}
            onChange={(e) => onOverrideChange("subtitle", "x", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="subtitle-y">
            Y{overrides.subtitle.y !== undefined && " •"}
          </label>
          <input
            id="subtitle-y"
            type="number"
            min="0"
            max="1"
            step="0.01"
            value={num(overrides.subtitle.y, preset?.subtitle.y ?? 0.58)}
            onChange={(e) => onOverrideChange("subtitle", "y", Number(e.target.value))}
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="subtitle-size">
            Size (mm){overrides.subtitle.size !== undefined && " •"}
          </label>
          <input
            id="subtitle-size"
            type="number"
            min="4"
            max="120"
            step="1"
            value={num(overrides.subtitle.size, preset?.subtitle.size ?? 16)}
            onChange={(e) => onOverrideChange("subtitle", "size", Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="subtitle-weight">
            Weight{overrides.subtitle.weight !== undefined && " •"}
          </label>
          <select
            id="subtitle-weight"
            value={num(overrides.subtitle.weight, preset?.subtitle.weight ?? 400)}
            onChange={(e) => onOverrideChange("subtitle", "weight", Number(e.target.value))}
          >
            {[300, 400, 500, 600, 700, 800].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 550, padding: 0 }}>Print guides</legend>
        <label style={{ display: "block", marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showTrim}
            onChange={(e) => onToggleGuides("showTrim", e.target.checked)}
          />{" "}
          Trim outline
        </label>
        <label style={{ display: "block", marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showBleed}
            onChange={(e) => onToggleGuides("showBleed", e.target.checked)}
          />{" "}
          Bleed area
        </label>
        <label style={{ display: "block", marginTop: 6 }}>
          <input
            type="checkbox"
            checked={guides.showSafe}
            onChange={(e) => onToggleGuides("showSafe", e.target.checked)}
          />{" "}
          Safe margin
        </label>
      </fieldset>
    </div>
  );
}

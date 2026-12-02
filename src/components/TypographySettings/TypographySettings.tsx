/**
 * Typography settings: title, subtitle, font family, weight, alignment,
 * and text colour. Font size is controlled from the Layout panel (per-text
 * placement), so this panel covers content and styling only.
 */

import { suggestReadableTextColor, contrastRatio } from "../../features/colors/colorUtils.js";
import type { Typography } from "../../features/project/projectSchema.js";

const FONT_FAMILIES = [
  { value: "Georgia, serif", label: "Georgia (serif)" },
  { value: '"Times New Roman", Times, serif', label: "Times New Roman (serif)" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial (sans-serif)" },
  { value: '"Trebuchet MS", sans-serif', label: "Trebuchet MS (sans-serif)" },
  { value: '"Courier New", monospace', label: "Courier New (monospace)" },
];

interface TypographySettingsProps {
  typography: Typography;
  background: string;
  onTypographyChange: (patch: Partial<Typography>) => void;
}

export default function TypographySettings({
  typography,
  background,
  onTypographyChange,
}: TypographySettingsProps) {
  const update = (patch: Partial<Typography>) => onTypographyChange({ ...typography, ...patch });
  const ratio = contrastRatio(typography.color, background);
  const suggestion = suggestReadableTextColor(background);

  return (
    <div>
      <div className="field">
        <label htmlFor="title-input">Title</label>
        <input
          id="title-input"
          type="text"
          value={typography.title}
          onChange={(e) => update({ title: e.target.value })}
        />
        <p className="hint">Long titles wrap automatically inside the padding.</p>
      </div>

      <div className="field">
        <label htmlFor="subtitle-input">Subtitle (optional)</label>
        <input
          id="subtitle-input"
          type="text"
          value={typography.subtitle}
          onChange={(e) => update({ subtitle: e.target.value })}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="font-family">Font</label>
          <select
            id="font-family"
            value={typography.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="text-align">Alignment</label>
          <select
            id="text-align"
            value={typography.alignment}
            onChange={(e) => update({ alignment: e.target.value as Typography["alignment"] })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="text-color">Text colour</label>
        <input
          id="text-color"
          type="color"
          value={typography.color}
          onChange={(e) => update({ color: e.target.value })}
        />
      </div>

      {ratio !== null && ratio < 3 && (
        <p className="error-text" role="status">
          Low contrast ({ratio.toFixed(1)}:1) against the background. Suggested
          readable colour: <code>{suggestion}</code>
        </p>
      )}
    </div>
  );
}

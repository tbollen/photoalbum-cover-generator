/**
 * Typography settings: title and subtitle text plus per-text styling
 * (font family, alignment, colour). Both blocks use the shared
 * TextStyleControls component; the subtitle can inherit the title's font
 * and colour. Font size and weight are controlled from the Layout panel
 * (per-text placement), so this panel covers content and styling only.
 */

import { suggestReadableTextColor, contrastRatio } from "../../features/colors/colorUtils.js";
import type { Typography } from "../../features/project/projectSchema.js";
import TextStyleControls from "./TextStyleControls.js";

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

  const subtitleFontFamily = typography.subtitleFontFamily ?? typography.fontFamily;
  const subtitleAlignment = typography.subtitleAlignment ?? typography.alignment;
  const subtitleColor = typography.subtitleColor ?? typography.color;
  const subtitleRatio = contrastRatio(subtitleColor, background);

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

      <h3 className="sub-heading">Title style</h3>
      <TextStyleControls
        idPrefix="title"
        fontFamily={typography.fontFamily}
        alignment={typography.alignment}
        color={typography.color}
        onFontFamilyChange={(fontFamily) => update({ fontFamily })}
        onAlignmentChange={(alignment) => update({ alignment })}
        onColorChange={(color) => update({ color })}
      />

      <div className="field">
        <label htmlFor="subtitle-input">Subtitle (optional)</label>
        <input
          id="subtitle-input"
          type="text"
          value={typography.subtitle}
          onChange={(e) => update({ subtitle: e.target.value })}
        />
      </div>

      <h3 className="sub-heading">Subtitle style</h3>
      <TextStyleControls
        idPrefix="subtitle"
        fontFamily={subtitleFontFamily}
        alignment={subtitleAlignment}
        color={subtitleColor}
        inheritFromTitle
        onFontFamilyChange={(value) =>
          update({ subtitleFontFamily: value === "" ? undefined : value })
        }
        onAlignmentChange={(alignment) => update({ subtitleAlignment: alignment })}
        onColorChange={(color) => update({ subtitleColor: color })}
      />
      <p className="hint">
        Size and weight for both texts are set in the Layout panel. The
        subtitle uses the title's font and colour unless changed here.
      </p>

      {(ratio !== null && ratio < 3) || (subtitleRatio !== null && subtitleRatio < 3) ? (
        <p className="error-text" role="status">
          Low contrast ({Math.min(ratio ?? 99, subtitleRatio ?? 99).toFixed(1)}:1) against
          the background. Suggested readable colour: <code>{suggestion}</code>
        </p>
      ) : null}
    </div>
  );
}


/**
 * Typography settings: title and subtitle text plus per-text styling
 * (font family, alignment, decorations, colour). Both blocks use the shared
 * TextStyleControls component; the subtitle can inherit the title's font,
 * decorations, and colour. Colours can come from a palette slot or be
 * custom. Font size is controlled from the Layout panel (per-text
 * placement), so this panel covers content and styling only.
 */

import { suggestReadableTextColor, contrastRatio } from "../../features/colors/colorUtils.js";
import { resolveTextStyles, type Palette, type Typography } from "../../features/project/projectSchema.js";
import TextStyleControls from "./TextStyleControls.js";
import GoogleFontPicker from "./GoogleFontPicker.js";

interface TypographySettingsProps {
  typography: Typography;
  palette: Palette;
  background: string;
  onTypographyChange: (patch: Partial<Typography>) => void;
}

export default function TypographySettings({
  typography,
  palette,
  background,
  onTypographyChange,
}: TypographySettingsProps) {
  const update = (patch: Partial<Typography>) => onTypographyChange({ ...typography, ...patch });
  const styles = resolveTextStyles(typography, palette);
  const titleStyle = styles.title;
  const subtitleStyle = styles.subtitle;
  const suggestion = suggestReadableTextColor(background);

  const titleAlpha = typography.titleColourAlpha;
  const subtitleAlpha =
    typography.subtitleColourAlpha !== undefined
      ? typography.subtitleColourAlpha
      : titleAlpha;

  const titleRatio = contrastRatio(titleStyle.color, background);
  const subtitleRatio = contrastRatio(subtitleStyle.color, background);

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
        fontFamily={titleStyle.fontFamily}
        alignment={titleStyle.alignment}
        decorations={titleStyle.decorations}
        colourSource={titleStyle.colourSource}
        color={titleStyle.color}
        colourAlpha={titleAlpha}
        palette={palette}
        googleFonts={typography.googleFonts}
        onFontFamilyChange={(fontFamily) => update({ fontFamily })}
        onAlignmentChange={(alignment) => update({ alignment })}
        onDecorationsChange={(patch) =>
          update({
            titleDecorations: { ...typography.titleDecorations, ...patch },
            // Keep the legacy fontWeight field in sync so old exports and
            // schema consumers still see the right weight.
            ...(patch.weight !== undefined ? { fontWeight: patch.weight } : {}),
          })
        }
        onColourSourceChange={(source) =>
          update({
            titleColourSource: source,
            // Seed the custom colour from the palette slot being replaced so
            // switching back to Custom keeps the last shown colour.
            ...(source === "custom" ? { color: titleStyle.color } : {}),
          })
        }
        onCustomColorChange={(color) => update({ color, titleColourSource: "custom" })}
        onColourAlphaChange={(alpha) => update({ titleColourAlpha: alpha })}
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
        fontFamily={subtitleStyle.fontFamily}
        alignment={subtitleStyle.alignment}
        decorations={subtitleStyle.decorations}
        colourSource={subtitleStyle.colourSource}
        color={subtitleStyle.color}
        colourAlpha={subtitleAlpha}
        palette={palette}
        googleFonts={typography.googleFonts}
        inheritFromTitle
        onFontFamilyChange={(value) =>
          update({ subtitleFontFamily: value === "" ? undefined : value })
        }
        onAlignmentChange={(alignment) => update({ subtitleAlignment: alignment })}
        onDecorationsChange={(patch) =>
          update({ subtitleDecorations: { ...typography.subtitleDecorations, ...patch } })
        }
        onColourSourceChange={(source) =>
          update({
            subtitleColourSource: source,
            ...(source === "custom" ? { subtitleColor: subtitleStyle.color } : {}),
          })
        }
        onCustomColorChange={(color) => update({ subtitleColor: color, subtitleColourSource: "custom" })}
        onColourAlphaChange={(alpha) => update({ subtitleColourAlpha: alpha })}
      />
      <p className="hint">
        Size for both texts is set in the Layout panel. The subtitle uses the
        title's font, decorations, and colour unless changed here.
      </p>

      <GoogleFontPicker typography={typography} onTypographyChange={onTypographyChange} />

      {(titleRatio !== null && titleRatio < 3) || (subtitleRatio !== null && subtitleRatio < 3) ? (
        <p className="error-text" role="status">
          Low contrast ({Math.min(titleRatio ?? 99, subtitleRatio ?? 99).toFixed(1)}:1) against
          the background. Suggested readable colour: <code>{suggestion}</code>
        </p>
      ) : null}
    </div>
  );
}



/**
 * Live cover preview rendered as SVG. Shares geometry with the PNG export:
 * artwork placement uses computeArtworkRect + anchor semantics, and text is
 * wrapped with the same wrapText routine constrained by the padding.
 */

import { useMemo } from "react";
import {
  anchorToPreserveAspectRatio,
  computeArtworkRect,
} from "../../features/export/pngExport.js";
import {
  getSvgNaturalSize,
  svgToDataUrl,
  applyColorMappings,
} from "../../features/artwork/svgUtils.js";
import { wrapText } from "../../features/typography/textWrap.js";
import { resolveLayout, resolveTextStyles, type Project } from "../../features/project/projectSchema.js";
interface CoverPreviewProps {
  project: Project;
  guides: { showTrim: boolean; showBleed: boolean; showSafe: boolean };
  zoom: number;
  /** Available pixel size of the preview container (fit = 100%). */
  fitSize: { width: number; height: number } | null;
  /** Bumped when web fonts finish loading so text re-wraps with real metrics. */
  fontsVersion?: number;
}

const PREVIEW_HEIGHT = 640;

export default function CoverPreview({ project, guides, zoom, fitSize, fontsVersion = 0 }: CoverPreviewProps) {
  const { document: doc, palette, typography, artwork } = project;

  const layout = useMemo(() => resolveLayout(project), [project]);
  const natural = useMemo(
    () => (artwork.svgSource ? getSvgNaturalSize(artwork.svgSource) : null),
    [artwork.svgSource],
  );

  const trimH = PREVIEW_HEIGHT;
  const trimW = trimH * (doc.widthMm / doc.heightMm);
  const scale = trimH / doc.heightMm;
  const bleed = doc.bleedMm * scale;
  const totalW = trimW + bleed * 2;
  const totalH = trimH + bleed * 2;

  // Resolve colour mappings (slot names -> current hex) for the preview.
  const mappedSvg = useMemo(() => {
    if (!artwork.svgSource) return "";
    const resolved = Object.fromEntries(
      Object.entries(artwork.colorMappings ?? {})
        .filter(([, slot]) => palette[slot as keyof typeof palette])
        .map(([original, slot]) => [original, palette[slot as keyof typeof palette]]),
    );
    return applyColorMappings(artwork.svgSource, resolved);
  }, [artwork.svgSource, artwork.colorMappings, palette]);

  const artworkRect = useMemo(() => {
    if (!mappedSvg || !natural) return null;
    return computeArtworkRect(layout.artwork, natural, trimW, trimH);
  }, [mappedSvg, natural, layout.artwork, trimW, trimH]);

  const padding = doc.paddingMm * scale;
  const maxTextWidth = Math.max(trimW - padding * 2, 10);

  const textStyles = resolveTextStyles(typography, palette);
  const { title: titleStyle, subtitle: subtitleStyle } = textStyles;

  const titleLines = useMemo(
    () =>
      wrapText(
        typography.title,
        maxTextWidth / (layout.title.size * scale),
        titleStyle.fontFamily,
        titleStyle.decorations.weight,
      ),
    [typography.title, titleStyle.fontFamily, titleStyle.decorations.weight, maxTextWidth, layout.title, scale, fontsVersion],
  );

  const subtitleLines = useMemo(
    () =>
      typography.subtitle
        ? wrapText(
            typography.subtitle,
            maxTextWidth / (layout.subtitle.size * scale),
            subtitleStyle.fontFamily,
            subtitleStyle.decorations.weight,
          )
        : [],
    [typography.subtitle, subtitleStyle.fontFamily, subtitleStyle.decorations.weight, maxTextWidth, layout.subtitle, scale, fontsVersion],
  );

  const titleSize = layout.title.size * scale;
  const titleLineHeight = titleSize * 1.15;
  const titleBlockTop = layout.title.y * trimH - (titleLines.length * titleLineHeight) / 2;

  const subtitleSize = layout.subtitle.size * scale;
  const subtitleLineHeight = subtitleSize * 1.15;
  const subtitleBlockTop =
    layout.subtitle.y * trimH - (subtitleLines.length * subtitleLineHeight) / 2;

  const anchorX =
    titleStyle.alignment === "left"
      ? bleed + padding
      : titleStyle.alignment === "right"
        ? bleed + trimW - padding
        : bleed + layout.title.x * trimW;
  const textAnchor =
    titleStyle.alignment === "left"
      ? "start"
      : titleStyle.alignment === "right"
        ? "end"
        : "middle";

  const subtitleAnchorX =
    subtitleStyle.alignment === "left"
      ? bleed + padding
      : subtitleStyle.alignment === "right"
        ? bleed + trimW - padding
        : bleed + layout.subtitle.x * trimW;
  const subtitleTextAnchor =
    subtitleStyle.alignment === "left"
      ? "start"
      : subtitleStyle.alignment === "right"
        ? "end"
        : "middle";

  const viewBox = `0 0 ${totalW} ${totalH}`;

  // Size the SVG in pixels: at zoom 1 it fits the container; zoom scales
  // beyond that and the container scrolls (overflow: auto).
  const aspect = totalW / totalH;
  const fitWidth = fitSize ? Math.min(fitSize.width, fitSize.height * aspect) : null;
  const svgWidth = fitWidth !== null ? fitWidth * zoom : undefined;

  return (
    <svg
      viewBox={viewBox}
      className="preview-svg"
      role="img"
      aria-label="Cover preview"
      style={{
        width: svgWidth !== undefined ? `${svgWidth}px` : "100%",
        maxWidth: "none",
        height: "auto",
        display: "block",
      }}
    >
      {/* Background fills the whole export area (trim + bleed). */}
      <rect x={0} y={0} width={totalW} height={totalH} fill={palette.primary} />

      {/* Artwork */}
      {mappedSvg && artworkRect && (
        <image
          href={svgToDataUrl(mappedSvg)}
          x={bleed + artworkRect.x}
          y={bleed + artworkRect.y}
          width={artworkRect.width}
          height={artworkRect.height}
          preserveAspectRatio={anchorToPreserveAspectRatio(layout.artwork.anchor)}
        />
      )}

      {/* Title lines (vertically centred on the layout position) */}
      {titleLines.map((line, i) => (
        <text
          key={`title-${i}`}
          x={anchorX}
          y={bleed + titleBlockTop + i * titleLineHeight + titleLineHeight / 2}
          fontFamily={titleStyle.fontFamily}
          fontSize={titleSize}
          fontWeight={titleStyle.decorations.weight}
          fontStyle={titleStyle.decorations.italic ? "italic" : undefined}
          textDecoration={titleStyle.decorations.underline ? "underline" : undefined}
          letterSpacing={titleStyle.decorations.letterSpacing * titleSize || undefined}
          fill={titleStyle.color}
          textAnchor={textAnchor}
          dominantBaseline="middle"
        >
          {titleStyle.decorations.uppercase ? line.toUpperCase() : line}
        </text>
      ))}

      {/* Subtitle lines */}
      {subtitleLines.map((line, i) => (
        <text
          key={`subtitle-${i}`}
          x={subtitleAnchorX}
          y={bleed + subtitleBlockTop + i * subtitleLineHeight + subtitleLineHeight / 2}
          fontFamily={subtitleStyle.fontFamily}
          fontSize={subtitleSize}
          fontWeight={subtitleStyle.decorations.weight}
          fontStyle={subtitleStyle.decorations.italic ? "italic" : undefined}
          textDecoration={subtitleStyle.decorations.underline ? "underline" : undefined}
          letterSpacing={subtitleStyle.decorations.letterSpacing * subtitleSize || undefined}
          fill={subtitleStyle.color}
          textAnchor={subtitleTextAnchor}
          dominantBaseline="middle"
        >
          {subtitleStyle.decorations.uppercase ? line.toUpperCase() : line}
        </text>
      ))}

      {/* Print guides */}
      {guides.showTrim && (
        <rect
          x={bleed}
          y={bleed}
          width={trimW}
          height={trimH}
          fill="none"
          stroke="#e05a4e"
          strokeWidth={0.8}
          strokeDasharray="6 3"
        />
      )}
      {guides.showSafe && (
        <rect
          x={bleed + doc.safeMarginMm * scale}
          y={bleed + doc.safeMarginMm * scale}
          width={Math.max(trimW - doc.safeMarginMm * scale * 2, 0)}
          height={Math.max(trimH - doc.safeMarginMm * scale * 2, 0)}
          fill="none"
          stroke="#4e7fe0"
          strokeWidth={0.8}
          strokeDasharray="3 3"
        />
      )}
      {guides.showBleed && (
        <rect
          x={0.4}
          y={0.4}
          width={totalW - 0.8}
          height={totalH - 0.8}
          fill="none"
          stroke="#e0a84e"
          strokeWidth={0.8}
          strokeDasharray="8 4"
        />
      )}
    </svg>
  );
}

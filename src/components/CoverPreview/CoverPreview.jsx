/**
 * Live cover preview rendered as SVG.
 *
 * The preview mirrors the physical trim area; bleed and safe margins are
 * drawn as labelled guides outside/inside the trim and are never part of
 * the exported artwork. Zoom changes display size only, never the design.
 */

import { useMemo } from 'react';
import { applyColorMappings, svgToDataUrl } from '../../features/artwork/svgUtils.js';
import { getLayoutPreset } from '../../features/layout/presets.js';

const PREVIEW_HEIGHT = 640; // SVG user units for the trim height

export default function CoverPreview({ project, guides, zoom }) {
  const { document: doc, palette, artwork, typography, layout } = project;

  const aspect = doc.widthMm / doc.heightMm;
  const trimH = PREVIEW_HEIGHT;
  const trimW = trimH * aspect;

  const bleed = guides.showBleed ? doc.bleedMm * (trimH / doc.heightMm) : 0;
  const safe = guides.showSafe ? doc.safeMarginMm * (trimH / doc.heightMm) : 0;

  const totalW = trimW + bleed * 2;
  const totalH = trimH + bleed * 2;

  const mappedArtwork = useMemo(() => {
    if (!artwork.svgSource) return '';
    const resolved = Object.fromEntries(
      Object.entries(artwork.colorMappings ?? {})
        .filter(([, slot]) => palette[slot])
        .map(([original, slot]) => [original, palette[slot]]),
    );
    return applyColorMappings(artwork.svgSource, resolved);
  }, [artwork.svgSource, artwork.colorMappings, palette]);

  const preset = getLayoutPreset(layout.preset);
  const titleSize = (typography.fontSize / doc.heightMm) * trimH;
  const subtitleSize = titleSize * 0.5;
  const titleY = (preset?.title.y ?? 0.5) * trimH + bleed;
  const subtitleY = (preset?.subtitle.y ?? 0.58) * trimH + bleed;
  const titleX = bleed + (preset?.title.x ?? 0.5) * trimW;

  const artworkScale = (artwork.scale ?? 1) * (preset?.artwork.scale ?? 1);
  const artworkY = bleed + (preset?.artwork.y ?? 0.5) * trimH;

  const anchor =
    typography.alignment === 'left' ? 'start' : typography.alignment === 'right' ? 'end' : 'middle';

  return (
    <svg
      className="preview-svg"
      viewBox={`0 0 ${totalW} ${totalH}`}
      style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: '100%' }}
      role="img"
      aria-label={`Cover preview for ${project.project.name}`}
    >
      {/* Bleed background (same colour, slightly larger area) */}
      <rect x="0" y="0" width={totalW} height={totalH} fill={palette.primary} />

      {/* Artwork layer */}
      {mappedArtwork && (
        <image
          href={svgToDataUrl(mappedArtwork)}
          x={bleed + trimW / 2}
          y={artworkY}
          width={trimW * 0.8 * artworkScale}
          height={trimH * 0.8 * artworkScale}
          preserveAspectRatio="xMidYMid meet"
          transform={`rotate(0 ${bleed + trimW / 2} ${artworkY})`}
        />
      )}

      {/* Text layer */}
      <text
        x={titleX}
        y={titleY}
        textAnchor={anchor}
        fill={typography.color}
        fontFamily={typography.fontFamily}
        fontSize={titleSize}
        fontWeight={typography.fontWeight}
        dominantBaseline="middle"
      >
        {typography.title}
      </text>
      {typography.subtitle && (
        <text
          x={titleX}
          y={subtitleY}
          textAnchor={anchor}
          fill={typography.color}
          fontFamily={typography.fontFamily}
          fontSize={subtitleSize}
          fontWeight={Math.max(400, typography.fontWeight - 200)}
          dominantBaseline="middle"
        >
          {typography.subtitle}
        </text>
      )}

      {/* Guides — preview only, never exported */}
      {guides.showTrim && (
        <rect
          x={bleed}
          y={bleed}
          width={trimW}
          height={trimH}
          fill="none"
          stroke="#e05a4e"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
      )}
      {guides.showSafe && safe > 0 && (
        <rect
          x={bleed + safe}
          y={bleed + safe}
          width={trimW - safe * 2}
          height={trimH - safe * 2}
          fill="none"
          stroke="#4e7fe0"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      )}
      {guides.showBleed && bleed > 0 && (
        <>
          <rect
            x="1"
            y="1"
            width={totalW - 2}
            height={totalH - 2}
            fill="none"
            stroke="#e0a84e"
            strokeWidth="1.5"
            strokeDasharray="2 4"
          />
          <text x="6" y="14" fontSize="11" fill="#e0a84e" fontFamily="sans-serif">
            bleed
          </text>
        </>
      )}
    </svg>
  );
}

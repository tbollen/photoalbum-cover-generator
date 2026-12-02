/**
 * Inline Material Design Icons (MDI) as SVG paths.
 *
 * Path data comes from the official MaterialDesign-SVG repository
 * (https://github.com/Templarian/MaterialDesign-SVG), the source behind
 * https://fonts.google.com/icons. Icons are inlined rather than loaded as a
 * webfont so they render instantly, work offline, and add no network
 * dependency. All MDI icons are drawn on a 24×24 grid.
 */

const ICON_PATHS = {
  "folder-open-outline":
    "M6.1,10L4,18V8H21A2,2 0 0,0 19,6H12L10,4H4A2,2 0 0,0 2,6V18A2,2 0 0,0 4,20H19C19.9,20 20.7,19.4 20.9,18.5L23.2,10H6.1M19,18H6L7.6,12H20.6L19,18Z",
  "content-save-outline":
    "M17 3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V7L17 3M19 19H5V5H16.17L19 7.83V19M12 12C10.34 12 9 13.34 9 15S10.34 18 12 18 15 16.66 15 15 13.66 12 12 12M6 6H15V10H6V6Z",
  "download-outline":
    "M13,5V11H14.17L12,13.17L9.83,11H11V5H13M15,3H9V9H5L12,16L19,9H15V3M19,18H5V20H19V18Z",
  "numeric-1-box-outline":
    "M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M12,17H14V7H10V9H12",
} as const;

export type IconName = keyof typeof ICON_PATHS;

interface MaterialIconProps {
  name: IconName;
  /** Pixel size of the square icon box; defaults to 16. */
  size?: number;
}

/** Render an MDI icon inline, sized to match surrounding text. */
export default function MaterialIcon({ name, size = 16 }: MaterialIconProps) {
  return (
    <svg
      className="material-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d={ICON_PATHS[name]} />
    </svg>
  );
}

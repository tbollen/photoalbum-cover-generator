/**
 * Google Fonts picker: type a family name (with suggestions from a curated
 * popular list) or paste a Google Fonts embed code (<link href=...>,
 * @import, or a bare css2 URL). The css2 endpoint validates the name and
 * reveals the family's weights/italic. Added families appear in the title
 * and subtitle font dropdowns and are loaded on demand.
 *
 * The picker UI lives in a native <dialog> popup, opened by an
 * "Add Google font" button. It holds the search box, popular-font
 * suggestions, the embed-code field, and the list of fonts already in the
 * project. The dialog closes itself via a <form method="dialog"> button
 * and the Escape key — no JS needed for that part; only opening requires
 * showModal().
 */

import { useEffect, useRef, useState } from "react";
import {
  familiesFromCss2Url,
  parseEmbedCode,
  POPULAR_FAMILIES,
  probeGoogleFont,
  type GoogleFont,
} from "../../features/fonts/googleFonts.js";
import type { Typography } from "../../features/project/projectSchema.js";

interface GoogleFontPickerProps {
  typography: Typography;
  onTypographyChange: (patch: Partial<Typography>) => void;
}

export default function GoogleFontPicker({
  typography,
  onTypographyChange,
}: GoogleFontPickerProps) {
  const [query, setQuery] = useState("");
  const [probing, setProbing] = useState(false);
  const [found, setFound] = useState<GoogleFont | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [embedValue, setEmbedValue] = useState("");
  const [embedMessage, setEmbedMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const googleFonts = typography.googleFonts ?? {};
  const probeToken = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Debounced probe while the user types a family name.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setFound(null);
      setNotFound(false);
      setProbing(false);
      return;
    }
    setProbing(true);
    setNotFound(false);
    const token = ++probeToken.current;
    const timer = setTimeout(() => {
      probeGoogleFont(q)
        .then((font) => {
          if (token !== probeToken.current) return;
          setFound(font);
          setNotFound(font === null);
        })
        .finally(() => {
          if (token === probeToken.current) setProbing(false);
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const addFamily = (family: string, cssUrl: string) => {
    onTypographyChange({ googleFonts: { ...googleFonts, [family]: cssUrl } });
  };

  const handleAddFont = (font: GoogleFont) => {
    if (googleFonts[font.family]) return;
    // Request the standard weight range; css2 serves what the family has.
    // The exact-weight list format works for both static and variable fonts.
    const weights = font.weights.filter((w) => w >= 300 && w <= 800);
    const list = weights.length ? weights : [400, 700];
    const params = new URLSearchParams();
    if (font.italic) {
      params.set(
        "family",
        `${font.family}:ital,wght@${list.map((w) => `0,${w}`).join(";")};${list.map((w) => `1,${w}`).join(";")}`,
      );
    } else {
      params.set("family", `${font.family}:wght@${list.join(";")}`);
    }
    params.set("display", "swap");
    addFamily(font.family, `https://fonts.googleapis.com/css2?${params.toString()}`);
    setQuery("");
    setFound(null);
  };

  const handleEmbed = () => {
    const url = parseEmbedCode(embedValue);
    if (!url) {
      setEmbedMessage({
        kind: "error",
        text: "Could not find a Google Fonts URL. Paste the <link> tag, an @import line, or a css2 URL.",
      });
      return;
    }
    const families = familiesFromCss2Url(url);
    if (families.length === 0) {
      setEmbedMessage({
        kind: "error",
        text: "That URL is not a Google Fonts css2 link (expected fonts.googleapis.com with a family= parameter).",
      });
      return;
    }
    const next = { ...googleFonts };
    for (const family of families) next[family] = url;
    onTypographyChange({ googleFonts: next });
    setEmbedValue("");
    setEmbedMessage({ kind: "ok", text: `Added ${families.join(", ")}.` });
  };

  const removeFamily = (family: string) => {
    const next = { ...googleFonts };
    delete next[family];
    onTypographyChange({ googleFonts: next });
  };

  return (
    <div className="settings-section">
      <h2>Google Fonts</h2>

      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Add Google font…
      </button>

      <dialog
        ref={dialogRef}
        className="google-font-dialog"
        aria-labelledby="google-font-dialog-title"
      >
        <div className="google-font-dialog-header">
          <h3 id="google-font-dialog-title">Add a Google font</h3>
          {/* method="dialog" closes the popup natively, no JS. */}
          <form method="dialog">
            <button type="submit" className="google-font-dialog-close" aria-label="Close">
              ✕
            </button>
          </form>
        </div>

        <div className="field">
          <label htmlFor="google-font-search">Add a font by name</label>
          <input
            id="google-font-search"
            type="search"
            placeholder="e.g. Playfair Display"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            autoFocus
          />
          {probing && <p className="hint">Checking fonts.googleapis.com…</p>}
          {notFound && (
            <p className="error-text">
              Google Fonts has no family called “{query.trim()}”. Check the spelling
              (names are in English, e.g. “Playfair Display”) or paste an embed code below.
            </p>
          )}
          {found && (
            <div className="google-font-found">
              <button
                type="button"
                disabled={googleFonts[found.family] !== undefined}
                onClick={() => handleAddFont(found)}
                style={{ fontFamily: `"${found.family}", inherit` }}
              >
                Add “{found.family}”
                {googleFonts[found.family] ? " (already added)" : ""}
              </button>
              <p className="hint">
                Weights: {found.weights.join(", ")}
                {found.italic ? " · italic available" : ""}
              </p>
            </div>
          )}
          {!query.trim() && (
            <div className="google-font-suggestions">
              <p className="hint">Popular fonts:</p>
              <div className="google-font-chips">
                {POPULAR_FAMILIES.map((family) => (
                  <button
                    key={family}
                    type="button"
                    className="chip"
                    disabled={googleFonts[family] !== undefined}
                    onClick={() => setQuery(family)}
                    style={{ fontFamily: `"${family}", inherit` }}
                  >
                    {family}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="google-font-embed">…or paste an embed code</label>
          <textarea
            id="google-font-embed"
            rows={2}
            placeholder='<link href="https://fonts.googleapis.com/css2?family=…" rel="stylesheet">'
            value={embedValue}
            onChange={(e) => {
              setEmbedValue(e.target.value);
              setEmbedMessage(null);
            }}
            style={{ width: "100%", resize: "vertical" }}
          />
          <button type="button" className="small" onClick={handleEmbed} disabled={!embedValue.trim()}>
            Add font
          </button>
          {embedMessage && (
            <p className={embedMessage.kind === "ok" ? "hint" : "error-text"} role="status">
              {embedMessage.text}
            </p>
          )}
        </div>

        {Object.keys(googleFonts).length > 0 && (
          <div className="field">
            <label>Fonts in this project</label>
            <ul className="google-font-list">
              {Object.entries(googleFonts).map(([family, url]) => (
                <li key={family}>
                  <span style={{ fontFamily: `"${family}", inherit` }}>{family}</span>
                  <button
                    type="button"
                    className="small"
                    onClick={() => removeFamily(family)}
                    aria-label={`Remove ${family}`}
                  >
                    Remove
                  </button>
                  <span className="visually-hidden">{url}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </div>
  );
}

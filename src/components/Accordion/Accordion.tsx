/**
 * Collapsible settings section (accordion).
 *
 * Sections are collapsed by default; the header button toggles the body.
 * State is local so each section remembers its own open/closed state while
 * the app is running.
 */

import { useState, type ReactNode } from "react";

interface AccordionProps {
  title: string;
  /** Unique id used for aria wiring. */
  id: string;
  children: ReactNode;
  /** Optional summary shown next to the title when collapsed. */
  summary?: string;
}

export default function Accordion({ title, id, children, summary }: AccordionProps) {
  const [open, setOpen] = useState(false);
  const bodyId = `${id}-body`;
  return (
    <section className={`settings-section${open ? " open" : ""}`} aria-labelledby={`${id}-heading`}>
      <h2 className="accordion-header">
        <button
          type="button"
          className="accordion-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="accordion-chevron" aria-hidden="true">
            {open ? "▾" : "▸"}
          </span>
          <span id={`${id}-heading`} className="accordion-title">
            {title}
          </span>
          {!open && summary && <span className="accordion-summary">{summary}</span>}
        </button>
      </h2>
      {open && (
        <div id={bodyId} className="accordion-body">
          {children}
        </div>
      )}
    </section>
  );
}

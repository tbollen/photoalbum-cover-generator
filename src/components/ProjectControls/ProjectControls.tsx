/**
 * Header project controls: download the project as a file, import a project
 * file, and save the project to browser storage. Loading validates the
 * parsed JSON through App (onProjectLoad receives raw parsed data).
 */

import { useRef } from "react";
import MaterialIcon from "../MaterialIcon/MaterialIcon.js";
import { serializeProject, type Project } from "../../features/project/projectSchema.js";
import { saveProjectToStorage } from "../../features/project/projectStorage.js";
import { downloadTextFile } from "../../utils/download.js";

interface ProjectControlsProps {
  project: Project;
  /** Receives the raw parsed JSON; App validates and applies defaults. */
  onProjectLoad: (parsed: unknown) => void;
  onStatus: (status: { kind: "info" | "error" | "success"; text: string } | null) => void;
}

export default function ProjectControls({ project, onProjectLoad, onStatus }: ProjectControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const baseName =
    (project.project.name || "cover").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "") ||
    "cover";

  const handleDownload = () => {
    const data = serializeProject(project);
    downloadTextFile(`${baseName}.album.json`, JSON.stringify(data, null, 2));
    onStatus({ kind: "success", text: `Downloaded "${project.project.name}" as ${baseName}.album.json.` });
  };

  const handleSaveToBrowser = () => {
    const saved = saveProjectToStorage(project);
    onStatus(
      saved
        ? { kind: "success", text: `Saved "${project.project.name}" in this browser.` }
        : { kind: "error", text: "Could not save in this browser (storage unavailable)." },
    );
  };

  const handleLoad = async (file: File) => {
    try {
      const text = await file.text();
      onProjectLoad(JSON.parse(text));
    } catch {
      onStatus({ kind: "error", text: "Could not read the project file (invalid JSON)." });
    }
  };

  return (
    <div className="project-controls">
      <button type="button" className="small" onClick={handleSaveToBrowser}>
        <MaterialIcon name="content-save-outline" />
        Save project
      </button>
      <button type="button" className="small" onClick={handleDownload}>
        <MaterialIcon name="download-outline" />
        Download project
      </button>
      <button
        type="button"
        className="small"
        onClick={() => fileInputRef.current?.click()}
      >
        <MaterialIcon name="folder-open-outline" />
        Import project
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleLoad(file);
          // Allow re-selecting the same file later.
          e.target.value = "";
        }}
      />
    </div>
  );
}

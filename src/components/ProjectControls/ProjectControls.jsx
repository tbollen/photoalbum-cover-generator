/**
 * Project controls: save (download JSON) and open (import JSON) with
 * validation. Imported files are validated before replacing project state.
 */

import { useRef } from 'react';
import {
  serializeProject,
  validateProject,
} from '../../features/project/projectSchema.js';
import { downloadTextFile } from '../../utils/download.js';

export default function ProjectControls({ project, onProjectLoad, onStatus }) {
  const fileInputRef = useRef(null);

  const handleSave = () => {
    const data = serializeProject(project);
    const baseName = (project.project.name || 'album-project').replace(/[^\w-]+/g, '-');
    downloadTextFile(`${baseName}.album.json`, JSON.stringify(data, null, 2));
    onStatus({ kind: 'success', text: 'Project file downloaded.' });
  };

  const handleOpen = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const result = validateProject(parsed);
        if (!result.valid) {
          onStatus({ kind: 'error', text: `Cannot open project: ${result.error}` });
          return;
        }
        onProjectLoad(result.project);
        onStatus({ kind: 'success', text: `Opened "${result.project.project.name}".` });
      } catch {
        onStatus({ kind: 'error', text: 'Cannot open project: the file is not valid JSON.' });
      }
    };
    reader.onerror = () => onStatus({ kind: 'error', text: 'The file could not be read.' });
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <>
      <button type="button" onClick={() => fileInputRef.current?.click()}>
        Open
      </button>
      <button type="button" onClick={handleSave}>
        Save
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleOpen}
        aria-label="Open project file"
        className="visually-hidden"
      />
    </>
  );
}

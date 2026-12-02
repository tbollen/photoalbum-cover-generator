/**
 * File download helpers for project JSON and exported images.
 * All processing is local; files are handed to the browser's download flow.
 */

/** Trigger a browser download of a text file. */
export function downloadTextFile(
  fileName,
  content,
  mimeType = "application/json",
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Trigger a browser download of a Blob (e.g. a PNG canvas export). */
export function downloadBlob(fileName, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

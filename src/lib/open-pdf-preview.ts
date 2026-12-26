/** Build a blob: URL for an application/pdf payload. Caller must revoke it. */
export function createPdfPreviewUrl(contentBase64: string): string {
  const binary = atob(contentBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}

/**
 * Open a blank tab during the click so the later PDF preview is not treated as
 * a blocked popup after the file request finishes.
 */
export function reservePdfPreviewWindow(): Window | null {
  const previewWindow = window.open('about:blank', '_blank');
  if (previewWindow) {
    previewWindow.opener = null;
  }
  return previewWindow;
}

export function showPdfPreview(previewWindow: Window, previewUrl: string): void {
  previewWindow.location.replace(previewUrl);
}

export function revokePdfPreviewUrl(previewUrl: string): void {
  window.setTimeout(() => URL.revokeObjectURL(previewUrl), 60_000);
}

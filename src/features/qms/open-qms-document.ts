/** Office formats browsers cannot render inline — open via Microsoft viewer. */
const OFFICE_EXT = /\.(docx?|xlsx?|pptx?)$/i;
const OFFICE_MIME =
  /^(application\/(msword|vnd\.ms-excel|vnd\.ms-powerpoint|vnd\.openxmlformats-officedocument))/i;

function isOfficeDocument(fileName?: string | null, contentType?: string | null): boolean {
  if (fileName && OFFICE_EXT.test(fileName)) return true;
  if (contentType && OFFICE_MIME.test(contentType.trim())) return true;
  return false;
}

/**
 * Open a QMS file for viewing (not download).
 * PDFs/images open on the signed URL; Word/Excel/PowerPoint use Office Online.
 */
export function openQmsDocumentView(opts: {
  downloadUrl: string;
  fileName?: string | null;
  contentType?: string | null;
}): void {
  const url = opts.downloadUrl?.trim();
  if (!url) return;

  if (isOfficeDocument(opts.fileName, opts.contentType)) {
    const viewer = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`;
    window.open(viewer, '_blank', 'noopener,noreferrer');
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
}

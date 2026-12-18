// Unduhan berkas lokal via Blob + revokeObjectURL tanpa request jaringan (Arch §6.6, FR-01.05, FR-05.05).

export function sanitizeFilenamePart(raw: string): string {
  const base = raw.split(/[/\\]/).pop() ?? raw;
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 100);
  return cleaned.length > 0 ? cleaned : "dokumen";
}

export function stripLastExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? filename;
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx <= 0) {
    return base;
  }
  return base.slice(0, dotIdx);
}

export function buildPrivateKeyFilename(fingerprint: string): string {
  return `ecdsa-p256-private-${fingerprint.slice(0, 8)}.pem`;
}

export function buildPublicKeyFilename(fingerprint: string): string {
  return `ecdsa-p256-public-${fingerprint.slice(0, 8)}.pem`;
}

export function buildSignatureFilename(documentName: string): string {
  const stem = sanitizeFilenamePart(stripLastExtension(documentName));
  return `${stem}.sig.json`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const safeName = sanitizeFilenamePart(filename);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

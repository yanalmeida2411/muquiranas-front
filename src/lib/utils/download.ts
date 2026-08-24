/** Dispara o download de um Blob no navegador. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Revoga no proximo tick para o Firefox conseguir iniciar o download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Extrai o nome do arquivo do header Content-Disposition.
 * Requer que o backend exponha o header via Access-Control-Expose-Headers.
 */
export function filenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null;

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }

  const quotedMatch = /filename="([^"]+)"/i.exec(header);
  if (quotedMatch) return quotedMatch[1];

  const plainMatch = /filename=([^;]+)/i.exec(header);
  return plainMatch ? plainMatch[1].trim() : null;
}

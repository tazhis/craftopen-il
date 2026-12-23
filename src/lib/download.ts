export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(svgMarkup: string, filename: string): void {
  const clean = svgMarkup.startsWith('<?xml')
    ? svgMarkup
    : `<?xml version="1.0" encoding="UTF-8"?>\n${svgMarkup}`;
  downloadBlob(new Blob([clean], { type: 'image/svg+xml;charset=utf-8' }), filename);
}

export function downloadDxf(dxfContent: string, filename: string): void {
  downloadBlob(new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' }), filename);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadJson(data: unknown, filename: string): void {
  downloadBlob(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }),
    filename
  );
}

export function downloadBinaryFile(
  data: ArrayBuffer | Uint8Array,
  filename: string,
  mime = 'application/octet-stream'
): void {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  downloadBlob(new Blob([copy], { type: mime }), filename);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}

export function slugifyFilename(name: string, fallback = 'craftopen'): string {
  const s = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return s || fallback;
}

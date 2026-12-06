import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** Cabeceras del bloque `/*` de un archivo `_headers` de Cloudflare. */
export function parseHeadersFile(content: string): Record<string, string> {
  const headers: Record<string, string> = {};
  let inGlobalBlock = false;
  for (const line of content.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') continue;
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      inGlobalBlock = line.trim() === '/*';
      continue;
    }
    if (!inGlobalBlock) continue;
    const at = line.indexOf(':');
    if (at > 0) headers[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return headers;
}

/** Fuente única: `vite preview` (E2E) sirve las mismas cabeceras que producción (`public/_headers`). */
export function previewSecurityHeaders(): Record<string, string> {
  return parseHeadersFile(readFileSync(path.join(root, 'public/_headers'), 'utf8'));
}

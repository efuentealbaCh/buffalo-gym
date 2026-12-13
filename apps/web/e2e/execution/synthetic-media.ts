import { createHash } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import { type ExerciseMediaManifest, exerciseMediaManifestSchema } from '@app/shared';

// Medios SINTÉTICOS para el E2E de «Ver ejecución» (ADR 0015 D9): nada se descarga ni sale a la red.
// - Poses: PNG de color liso generados aquí (determinista).
// - Clip: un WebM de 2 s (VP8, 160×90) grabado una sola vez con MediaRecorder en el Chromium de Playwright y guardado
//   en base64. Se sirve con nombre y tipo «mp4» porque ese Chromium no decodifica H.264, pero sí reproduce este contenedor
//   aunque el tipo diga mp4: así el <video> llega a «listo» y se prueban la caché y los rangos de la service worker. NO
//   prueba la decodificación de H.264 (eso va en la lista manual de iPhone).
const CLIP_WEBM_BASE64 =
  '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';

export const CLIP_BYTES = new Uint8Array(Buffer.from(CLIP_WEBM_BASE64, 'base64'));

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, 4 + body.length);
  return out;
}

/** PNG RGB de color liso (160×100). */
export function solidPng(rgb: [number, number, number], width = 160, height = 100): Uint8Array {
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

export interface DemoItem {
  nameEn: string;
  /** El ejercicio trae clip además de las dos poses. */
  clip?: boolean;
  status?: 'active' | 'retired';
}

export interface DemoFile {
  bytes: Uint8Array;
  mime: 'image/png' | 'video/mp4';
}

export interface DemoMedia {
  manifest: ExerciseMediaManifest;
  /** Nombre de archivo → contenido (lo que sirve `/exercise-media/<archivo>`). */
  files: Map<string, DemoFile>;
  /** Nombre de archivo de cada rol por ejercicio. */
  byExercise: Map<string, { pose1: string; pose2: string; clip?: string }>;
}

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');

/** Manifiesto válido (pasa el esquema real de `@app/shared`) y los archivos que lo respaldan. */
export function buildDemoMedia(items: readonly DemoItem[]): DemoMedia {
  const files = new Map<string, DemoFile>();
  const byExercise: DemoMedia['byExercise'] = new Map();
  const credits: unknown[] = [];
  const manifestItems = items.map((item, index) => {
    const slug = slugOf(item.nameEn);
    const entry = (role: 'pose1' | 'pose2' | 'clip', data: DemoFile, extra: object) => {
      const hash = sha256(data.bytes);
      const file = `${slug}.${hash.slice(0, 12)}.${data.mime === 'video/mp4' ? 'mp4' : 'png'}`;
      files.set(file, data);
      return { role, upstreamPath: `synthetic/${slug}-${role}`, file, mime: data.mime, sha256: hash, bytes: data.bytes.byteLength, ...extra };
    };
    const pose1 = entry('pose1', { bytes: solidPng([200, 60 + index * 20, 40]), mime: 'image/png' }, { width: 160, height: 100 });
    const pose2 = entry('pose2', { bytes: solidPng([40, 60 + index * 20, 200]), mime: 'image/png' }, { width: 160, height: 100 });
    const clip = item.clip ? entry('clip', { bytes: CLIP_BYTES, mime: 'video/mp4' }, { width: 160, height: 90, durationMs: 2000 }) : null;
    byExercise.set(item.nameEn, { pose1: pose1.file, pose2: pose2.file, ...(clip ? { clip: clip.file } : {}) });
    credits.push({
      id: `credit-${index}`,
      author: `Autora de prueba ${index}`,
      title: `Obra ${item.nameEn}`,
      licenseName: clip ? 'CC BY 4.0' : 'CC BY-SA 4.0',
      licenseUrl: clip ? 'https://creativecommons.org/licenses/by/4.0/' : 'https://creativecommons.org/licenses/by-sa/4.0/',
      originUrl: `https://example.org/origen/${slug}`,
      changes: clip ? 'Recortado; Sin audio' : 'Sin cambios',
    });
    return { nameEn: item.nameEn, sourceId: clip ? 'synthetic' : 'everkinetic', creditId: `credit-${index}`, files: clip ? [pose1, pose2, clip] : [pose1, pose2], status: item.status ?? 'active', ...(item.status === 'retired' ? { retiredReason: 'prueba' } : {}) };
  });
  const manifest = exerciseMediaManifestSchema.parse({
    schemaVersion: 1,
    sources: ['synthetic', 'everkinetic'].map((id) => ({
      id,
      name: `Fuente sintética de prueba (${id})`,
      repoUrl: `https://github.com/example/${id}-media`,
      commit: 'a'.repeat(40),
      licenseFiles: [{ path: 'LICENSE.md', sha256: 'b'.repeat(64) }],
      consultedAt: '2026-12-12',
      legalApproval: { ref: 'docs/legal/ejecucion.md', approvedAt: '2026-12-12', humanReviewer: 'Prueba' },
    })),
    credits,
    items: manifestItems,
  });
  return { manifest, files, byExercise };
}

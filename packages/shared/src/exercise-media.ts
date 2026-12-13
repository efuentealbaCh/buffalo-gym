/** Medios de ejecución (ADR 0015, D1): manifiesto por ejercicio con atribución, límites y reglas R1 a R10. */
import { z } from 'zod';
import type { BodyPart, Muscle } from './taxonomy.ts';

/** pose1 = posición inicial (también es el póster); pose2 = posición final; clip = vídeo opcional. */
export const MEDIA_ROLES = ['pose1', 'pose2', 'clip'] as const;
export type MediaRole = (typeof MEDIA_ROLES)[number];

export const MEDIA_LIMITS = {
  imageMaxBytes: 102_400, // NF-22
  clipMaxBytes: 614_400, // tope duro; objetivo 300 000 (decisión del usuario)
  clipMinMs: 2_000,
  clipMaxMs: 10_000,
  clipMaxLongSide: 854, // 480p
  clipMaxShortSide: 480,
  maxActiveClips: 30, // núcleo de 20 a 30
  libraryMaxBytes: 25_000_000, // suma de todos los archivos activos
  manifestMaxBytes: 153_600,
} as const;

/** Licencias admitidas. Cualquier otra rechaza el manifiesto. */
export const MEDIA_LICENSES = [
  'CC BY-SA 4.0',
  'CC BY-SA 3.0',
  'CC BY 4.0',
  'CC BY 3.0',
  'CC0 1.0',
  'Public domain',
] as const;

/** Solo https: z.url() por defecto acepta javascript:, data: y file: (S-02). */
const httpsUrl = z.url({ protocol: /^https$/u });

const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
/** <slug>.<sha256[0:12]>.<ext>: el nombre cambia si cambia el contenido (cabecera immutable). */
export const MEDIA_FILE_PATTERN = /^[a-z0-9-]{2,100}\.[a-f0-9]{12}\.(png|webp|mp4)$/u;

export const mediaSourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,40}$/u), // 'everkinetic', 'bg-media'
  name: z.string().min(1),
  repoUrl: httpsUrl, // https://github.com/<owner>/<repo>
  commit: z.string().regex(/^[a-f0-9]{40}$/u), // fijo
  licenseFiles: z.array(z.object({ path: z.string().min(1), sha256 })).min(1),
  consultedAt: z.iso.date(),
  legalApproval: z.object({
    ref: z.string().regex(/^docs\/legal\/[^/]+\.md$/u), // dictamen revisado por una persona
    approvedAt: z.iso.date(),
    humanReviewer: z.string().min(1),
  }),
});

export const mediaCreditSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,60}$/u),
  author: z.string().min(1).max(120),
  title: z.string().min(1).max(200).optional(),
  licenseName: z.enum(MEDIA_LICENSES),
  licenseUrl: httpsUrl.optional(), // obligatorio salvo «Public domain» (R9)
  originUrl: httpsUrl, // página de origen (Commons, wger, repositorio)
  originSha256: sha256.optional(), // del original antes de procesar (clips)
  changes: z.string().min(1).max(300), // «Sin cambios» o la receta resumida
});

export const mediaFileSchema = z.object({
  role: z.enum(MEDIA_ROLES),
  upstreamPath: z.string().min(1).max(300), // ruta dentro de repoUrl@commit
  file: z.string().regex(MEDIA_FILE_PATTERN),
  mime: z.enum(['image/png', 'image/webp', 'video/mp4']),
  sha256,
  bytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationMs: z.number().int().positive().optional(), // obligatorio y solo en clip
});

const EXT_BY_MIME = { 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' } as const;

export const exerciseMediaSchema = z
  .object({
    nameEn: z.string().min(1).max(80), // = CatalogExercise.nameEn (no se edita, ADR 0007)
    sourceId: z.string(),
    creditId: z.string(), // un crédito por ejercicio: los 2 o 3 archivos son de la misma obra (R5)
    files: z.array(mediaFileSchema).min(2).max(3),
    status: z.enum(['active', 'retired']),
    retiredReason: z.string().min(1).optional(),
  })
  .superRefine((item, ctx) => {
    const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

    // R1: un pose1, un pose2 y como máximo un clip, con el tipo que corresponde a cada rol.
    const count = (role: MediaRole) => item.files.filter((f) => f.role === role).length;
    if (count('pose1') !== 1) add(['files'], 'R1: debe haber exactamente un pose1');
    if (count('pose2') !== 1) add(['files'], 'R1: debe haber exactamente un pose2');
    if (count('clip') > 1) add(['files'], 'R1: puede haber como máximo un clip');

    item.files.forEach((f, i) => {
      const isClip = f.role === 'clip';
      if (isClip && f.mime !== 'video/mp4') add(['files', i, 'mime'], 'R1: el clip debe ser video/mp4');
      if (!isClip && f.mime === 'video/mp4') add(['files', i, 'mime'], 'R1: las poses deben ser image/png o image/webp');

      // R2: tamaño, duración y dimensiones.
      if (isClip) {
        if (f.bytes > MEDIA_LIMITS.clipMaxBytes) add(['files', i, 'bytes'], `R2: el clip no puede pasar de ${MEDIA_LIMITS.clipMaxBytes} bytes`);
        if (f.durationMs === undefined) {
          add(['files', i, 'durationMs'], 'R2: el clip exige durationMs');
        } else if (f.durationMs < MEDIA_LIMITS.clipMinMs || f.durationMs > MEDIA_LIMITS.clipMaxMs) {
          add(['files', i, 'durationMs'], `R2: la duración del clip va de ${MEDIA_LIMITS.clipMinMs} a ${MEDIA_LIMITS.clipMaxMs} ms`);
        }
        if (Math.max(f.width, f.height) > MEDIA_LIMITS.clipMaxLongSide || Math.min(f.width, f.height) > MEDIA_LIMITS.clipMaxShortSide) {
          add(['files', i], `R2: el clip no puede pasar de ${MEDIA_LIMITS.clipMaxLongSide}x${MEDIA_LIMITS.clipMaxShortSide}`);
        }
      } else {
        if (f.bytes > MEDIA_LIMITS.imageMaxBytes) add(['files', i, 'bytes'], `R2: la imagen no puede pasar de ${MEDIA_LIMITS.imageMaxBytes} bytes`);
        if (f.durationMs !== undefined) add(['files', i, 'durationMs'], 'R2: durationMs solo existe en el clip');
      }

      // R3: <slug>.<sha256[0:12]>.<ext>, con la extensión del mime.
      const parts = f.file.split('.');
      if (parts[1] !== f.sha256.slice(0, 12)) add(['files', i, 'file'], 'R3: el nombre debe llevar los 12 primeros hex de sha256');
      if (parts[2] !== EXT_BY_MIME[f.mime]) add(['files', i, 'file'], 'R3: la extensión debe coincidir con mime');
    });

    // R4
    if (item.status === 'retired' && item.retiredReason === undefined) {
      add(['retiredReason'], 'R4: un ejercicio retirado exige retiredReason');
    }
  });

export const exerciseMediaManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    sources: z.array(mediaSourceSchema),
    credits: z.array(mediaCreditSchema),
    items: z.array(exerciseMediaSchema),
  })
  .superRefine((m, ctx) => {
    const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

    // R6: ids únicos y referencias existentes.
    const dupes = (key: 'sources' | 'credits') => {
      const seen = new Set<string>();
      m[key].forEach((x, i) => {
        if (seen.has(x.id)) add([key, i, 'id'], `R6: id duplicado en ${key}: ${x.id}`);
        seen.add(x.id);
      });
    };
    dupes('sources');
    dupes('credits');
    const sourceIds = new Set(m.sources.map((s) => s.id));
    const creditIds = new Set(m.credits.map((c) => c.id));
    m.items.forEach((it, i) => {
      if (!sourceIds.has(it.sourceId)) add(['items', i, 'sourceId'], `R6: la fuente ${it.sourceId} no existe`);
      if (!creditIds.has(it.creditId)) add(['items', i, 'creditId'], `R6: el crédito ${it.creditId} no existe`);
    });

    // R7: nameEn único entre los activos.
    const names = new Set<string>();
    m.items.forEach((it, i) => {
      if (it.status !== 'active') return;
      if (names.has(it.nameEn)) add(['items', i, 'nameEn'], `R7: nameEn activo duplicado: ${it.nameEn}`);
      names.add(it.nameEn);
    });

    // R8: tope de clips activos y de tamaño de la biblioteca activa.
    const activeFiles = m.items.filter((it) => it.status === 'active').flatMap((it) => it.files);
    const clips = activeFiles.filter((f) => f.role === 'clip').length;
    if (clips > MEDIA_LIMITS.maxActiveClips) add(['items'], `R8: máximo ${MEDIA_LIMITS.maxActiveClips} clips activos`);
    const total = activeFiles.reduce((sum, f) => sum + f.bytes, 0);
    if (total > MEDIA_LIMITS.libraryMaxBytes) add(['items'], `R8: la biblioteca activa no puede pasar de ${MEDIA_LIMITS.libraryMaxBytes} bytes`);

    // R9: licenseUrl obligatorio salvo Public domain.
    m.credits.forEach((c, i) => {
      if (c.licenseName !== 'Public domain' && c.licenseUrl === undefined) {
        add(['credits', i, 'licenseUrl'], 'R9: licenseUrl es obligatorio salvo Public domain');
      }
    });

    // R10: file único en todo el manifiesto, también entre retirados.
    const files = new Set<string>();
    m.items.forEach((it, i) =>
      it.files.forEach((f, j) => {
        if (files.has(f.file)) add(['items', i, 'files', j, 'file'], `R10: archivo repetido: ${f.file}`);
        files.add(f.file);
      }),
    );
  });
export type ExerciseMediaManifest = z.infer<typeof exerciseMediaManifestSchema>;
export type MediaFile = z.infer<typeof mediaFileSchema>;
export type MediaCredit = z.infer<typeof mediaCreditSchema>;

export const EMPTY_MEDIA_MANIFEST: ExerciseMediaManifest = { schemaVersion: 1, sources: [], credits: [], items: [] };

/** Lo que consume la UI; null si no hay medio activo o el ejercicio no tiene nameEn (ejercicio propio, CA-108). */
export interface ExecutionMedia {
  nameEn: string;
  pose1: MediaFile;
  pose2: MediaFile;
  clip: MediaFile | null;
  credit: MediaCredit;
}

export function executionMediaOf(manifest: ExerciseMediaManifest, nameEn: string | undefined): ExecutionMedia | null {
  if (!nameEn) return null;
  const item = manifest.items.find((it) => it.status === 'active' && it.nameEn === nameEn);
  if (!item) return null;
  const pose1 = item.files.find((f) => f.role === 'pose1');
  const pose2 = item.files.find((f) => f.role === 'pose2');
  const credit = manifest.credits.find((c) => c.id === item.creditId);
  if (!pose1 || !pose2 || !credit) return null;
  return { nameEn: item.nameEn, pose1, pose2, clip: item.files.find((f) => f.role === 'clip') ?? null, credit };
}

/** Nombres de archivo activos (para podar cachés y para el script). */
export function activeMediaFiles(manifest: ExerciseMediaManifest): Set<string> {
  return new Set(manifest.items.filter((it) => it.status === 'active').flatMap((it) => it.files.map((f) => f.file)));
}

/** Estiramiento y movilidad que la regla por nombre no atrapa (ADR 0016, PC-6). Nombre completo, sin distinguir mayúsculas. */
export const DEMO_EXCLUDED_NAMES: readonly string[] = ["child's pose", 'cat-cow'];

/** Alcance del usuario: fuera cardio, movilidad y estiramientos. */
export const DEMO_EXCLUDED_PRIMARY: readonly Muscle[] = ['cardiovascular', 'thoracic_spine', 'ankle'];
export function isDemoEligible(row: { bodyPart: BodyPart; primaryMuscle: Muscle; nameEn: string }): boolean {
  return (
    row.bodyPart !== 'cardio' &&
    !DEMO_EXCLUDED_PRIMARY.includes(row.primaryMuscle) &&
    !/\b(stretch|mobility)\b/iu.test(row.nameEn) &&
    !DEMO_EXCLUDED_NAMES.includes(row.nameEn.toLowerCase())
  );
}

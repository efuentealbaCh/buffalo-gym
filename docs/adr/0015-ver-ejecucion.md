# 0015. «Ver ejecución»: poses y clips abiertos como estáticos del mismo origen, manifiesto de medios y caché acotada

- Estado: **Aceptado** (2026-12-25). Aprobado por el usuario (✅arquitectura): «pasa la arquitectura a lo que recomiendas», transmitido por la sesión principal.
- Fecha: 2026-12-12
- Revisa: la **D5 (fase 2) del [ADR 0014](0014-ficha-visual-mapa-consejos-imagenes.md)**, en cinco puntos: forma del manifiesto (varios archivos por ejercicio y varias fuentes), ruta (`/exercise-images/` pasa a `/exercise-media/`), ubicación del esquema zod (pasa a `packages/shared`), nombre del comando (`images:fetch` pasa a `media:fetch`) y lugar de la imagen en la ficha (es el póster del botón «Ver ejecución»). El resto del ADR 0014 sigue vigente, incluidos el retiro de imágenes y la exigencia de aprobación de `legal`.
- **Sin migración.** No cambian el esquema de PostgreSQL, la API, la versión de Dexie ni la CSP. **No se agregan dependencias npm.**
- **Revisado en parte por el [ADR 0016](0016-animaciones-propias-por-patron.md)** (animaciones propias, aceptado el 2026-12-25). Cambian tres cosas:
  - la animación propia pasa a ser la fuente principal de la hoja, y las poses y los clips de este ADR quedan como reserva (su retiro es el punto de control PC-3 del 0016);
  - la D8 gana la fila «con animación propia»;
  - se agrega el crédito propio (`execution.credit.ai` o `.own`).

  El resto de este ADR no cambia.
- Decisiones del usuario (2026-12-12, transmitidas por la sesión principal, no por archivos):
  1. Se implementa «Ver ejecución» en la ficha, la rutina y la sesión, con la hoja «Cómo se hace» de la maqueta aprobada.
  2. Solo ejercicios de musculatura o de músculos concretos: cardio, estiramientos y movilidad quedan fuera.
  3. Se acepta más peso de la app.
  4. Híbrido: dos poses de Everkinetic alternadas, bajo demanda, como base; un núcleo de 20 a 30 clips reales recomprimidos (unos 300 KB) con licencia abierta, empezando por dominio público (CDC) y CC BY de Commons; mapa y consejos para todos; sin embed de terceros; sin enlace externo en esta entrega.
  5. Carpeta de assets con licencia propia BY-SA aceptada (D-FV-10).
  6. Sin migración de esquema salvo que sea imprescindible (no lo es: ver [Consecuencias](#consecuencias)).
- Entradas:
  - [investigación de GIF y vídeo](../investigacion/ejecucion-gif-video.md) (RC-E1 a RC-E9, preguntas 10 a 12 para `arquitecto`);
  - [especificación de UX](../ux/ejecucion.md) y [maqueta](../ux/maquetas/ejecucion/index.html) (estados, textos, D-EJ-01 a D-EJ-08);
  - [requisitos de la ficha visual](../requisitos/ficha-visual-ejercicios.md) (CA-104 a CA-110, NF-21 a NF-23) y NF-04 de los [requisitos del MVP](../requisitos/buffalo-gym-mvp.md);
  - ADR [0006](0006-offline-first-y-sincronizacion.md), [0007](0007-catalogo-e-importador.md), [0012](0012-repo-publico-gitflow-y-ci.md) y [0014](0014-ficha-visual-mapa-consejos-imagenes.md);
  - código leído el 2026-12-12: `apps/web/vite.config.ts`, `apps/web/public/_headers`, `apps/web/security-headers.ts`, `apps/web/playwright.config.ts`, `apps/web/package.json`, `apps/web/src/{pwa,i18n}/*`, `apps/web/src/features/{account,catalog,routines,workout}/*`, `packages/shared/src/{index.ts,taxonomy.ts,schemas/catalog.ts}`, `catalog/own/{nombres-ejercicios,overrides}.csv` y `NOTICE.md`.

## Contexto

Hechos del código y de los datos que condicionan el diseño:

| Hecho | Fuente |
|---|---|
| El service worker es `generateSW` de `vite-plugin-pwa` 2.0.0 (Workbox 7.4), precachea `**/*.{js,css,html,svg,png,woff2}` y **no tiene caché en tiempo de ejecución** | `apps/web/vite.config.ts`, `apps/web/package.json` |
| CSP `default-src 'self'; img-src 'self' data: blob:; … connect-src 'self'; frame-ancestors 'none'`, sin `media-src` ni `frame-src`; `Referrer-Policy: no-referrer`. `vite preview` sirve las mismas cabeceras (las pruebas E2E detectan violaciones) | `apps/web/public/_headers`, `apps/web/security-headers.ts` |
| Los ajustes de dispositivo que no se sincronizan van en `localStorage` (`bg.installGuideDismissedUntil`, tema local) | `src/pwa/install-dismiss.ts`, `src/features/theme/ThemeProvider.tsx` |
| Nada del ADR 0014 está implementado todavía: no existen `muscle-map.ts`, `technique.ts`, `apps/web/scripts/` ni `apps/web/src/assets/exercise-images/` | árbol del repositorio en `develop` (735b787) |
| `CatalogExercise.nameEn` es opcional; los ejercicios propios no lo tienen | `packages/shared/src/schemas/catalog.ts` |
| E2E: Playwright con Chromium (proyectos `movil` y `escritorio`), **sin WebKit** | `apps/web/playwright.config.ts` |
| Catálogo: 285 filas; 15 con parte del cuerpo `cardio`; 2 de movilidad (`Rotación torácica`, `Movilidad de tobillo en pared`) y 4 estiramientos (`… stretch`). **Quedan 264 elegibles.** La lista núcleo aprobada (60) tiene 2 de cardio: **58 núcleo elegibles** | conteo con `awk` sobre `catalog/own/nombres-ejercicios.csv`, 2026-12-12; anexo de los requisitos |
| Workbox: guardar medios mientras se reproducen no funciona (la reproducción pide rangos y recibe 206). Hay que guardar el archivo completo antes y servirlo con `CacheFirst`, `CacheableResponsePlugin({ statuses: [200] })` y `RangeRequestsPlugin`, con `crossorigin` en `<video>` incluso en el mismo origen | [Workbox, audio y vídeo en caché](https://developer.chrome.com/docs/workbox/serving-cached-audio-and-video) (consultado 2026-12-12) |
| `generateSW` admite `rangeRequests` y `cacheableResponse` en `runtimeCaching[].options`. Con `statuses` y `headers` a la vez, «both conditions must be met» | [workbox-build](https://developer.chrome.com/docs/workbox/modules/workbox-build), [workbox-cacheable-response](https://developer.chrome.com/docs/workbox/modules/workbox-cacheable-response) (consultados 2026-12-12) |
| En iOS, reproducir vídeo desde URL `blob:` falló en algunas versiones (17.4.1, arreglado en 17.5 según el hilo) y hay una regresión de iOS 26 con vídeo en PWA que se queda en el primer fotograma al reabrir | [foro de Apple 751063](https://developer.apple.com/forums/thread/751063), [WebKit 300990](https://bugs.webkit.org/show_bug.cgi?id=300990), [WebKit 232076](https://bugs.webkit.org/show_bug.cgi?id=232076) (resultados de búsqueda, 2026-12-12; no reproducidos) |

## Decisiones

Cada decisión trae como máximo dos opciones, la elegida, el motivo y cómo se revierte. Las demás alternativas están en [Alternativas descartadas](#alternativas-descartadas).

### D1. Un manifiesto de medios por ejercicio, versionado en la web, con su contrato zod en `packages/shared`

| Opción | A favor | En contra |
|---|---|---|
| **A. JSON versionado en `apps/web/src/assets/exercise-media/exercise-media.manifest.json`, cargado de forma diferida en el bundle; esquema y funciones puras en `packages/shared/src/exercise-media.ts` (elegida)** | La atribución viaja con la app y se ve sin conexión (CA-105). No hay API, tabla ni migración. El esquema lo comparten el script de descarga y la UI, y se prueba en `shared` como el resto de contratos. El chunk diferido no pesa en la carga inicial y se precachea con el patrón `**/*.js` | Cambiar un medio exige publicar la web (igual que en el ADR 0014) |
| B. Campos o tabla nueva servidos en `GET /catalog` | Se actualiza sin publicar la web | Migración, cambio de contrato de red, punto de control de esquema y la atribución dependería de haber sincronizado el catálogo |

**Por qué A:** es lo mismo que el ADR 0014 ya decidió para las imágenes, ampliado a varios archivos. Se mueve el esquema a `shared` porque ahora lo usan dos consumidores (script y UI) y porque es un contrato que conviene probar con los demás.

**Cómo se revierte:** se borra el manifiesto y la carpeta `features/execution/`; una versión de la app borra las dos cachés al arrancar. No hay datos de usuarios ni de la base que tocar.

#### Contrato exacto (`packages/shared/src/exercise-media.ts`)

```ts
import { z } from 'zod';
import type { BodyPart, Muscle } from './taxonomy.ts';

/** pose1 = posición inicial (también es el póster); pose2 = posición final; clip = vídeo opcional. */
export const MEDIA_ROLES = ['pose1', 'pose2', 'clip'] as const;
export type MediaRole = (typeof MEDIA_ROLES)[number];

export const MEDIA_LIMITS = {
  imageMaxBytes: 102_400,       // NF-22
  clipMaxBytes: 614_400,        // tope duro; objetivo 300 000 (decisión del usuario)
  clipMinMs: 2_000,
  clipMaxMs: 10_000,
  clipMaxLongSide: 854,         // 480p
  clipMaxShortSide: 480,
  maxActiveClips: 30,           // núcleo de 20 a 30
  libraryMaxBytes: 25_000_000,  // suma de todos los archivos activos
  manifestMaxBytes: 153_600,
} as const;

/** Licencias admitidas. Cualquier otra rechaza el manifiesto. */
export const MEDIA_LICENSES = ['CC BY-SA 4.0', 'CC BY-SA 3.0', 'CC BY 4.0', 'CC BY 3.0', 'CC0 1.0', 'Public domain'] as const;

const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
/** <slug>.<sha256[0:12]>.<ext>: el nombre cambia si cambia el contenido (cabecera immutable). */
export const MEDIA_FILE_PATTERN = /^[a-z0-9-]{2,100}\.[a-f0-9]{12}\.(png|webp|mp4)$/u;

export const mediaSourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,40}$/u),            // 'everkinetic', 'bg-media'
  name: z.string().min(1),
  repoUrl: z.url(),                                        // https://github.com/<owner>/<repo>
  commit: z.string().regex(/^[a-f0-9]{40}$/u),             // fijo
  licenseFiles: z.array(z.object({ path: z.string().min(1), sha256 })).min(1),
  consultedAt: z.iso.date(),
  legalApproval: z.object({
    ref: z.string().regex(/^docs\/legal\/[^/]+\.md$/u),    // dictamen revisado por una persona
    approvedAt: z.iso.date(),
    humanReviewer: z.string().min(1),
  }),
});

export const mediaCreditSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,60}$/u),
  author: z.string().min(1).max(120),
  title: z.string().min(1).max(200).optional(),
  licenseName: z.enum(MEDIA_LICENSES),
  licenseUrl: z.url().optional(),                           // obligatorio salvo «Public domain»
  originUrl: z.url(),                                       // página de origen (Commons, wger, repositorio)
  originSha256: sha256.optional(),                          // del original antes de procesar (clips)
  changes: z.string().min(1).max(300),                      // «Sin cambios» o la receta resumida
});

export const mediaFileSchema = z.object({
  role: z.enum(MEDIA_ROLES),
  upstreamPath: z.string().min(1).max(300),                 // ruta dentro de repoUrl@commit
  file: z.string().regex(MEDIA_FILE_PATTERN),
  mime: z.enum(['image/png', 'image/webp', 'video/mp4']),
  sha256,
  bytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationMs: z.number().int().positive().optional(),       // obligatorio y solo en clip
});

export const exerciseMediaSchema = z.object({
  nameEn: z.string().min(1).max(80),                        // = CatalogExercise.nameEn (no se edita, ADR 0007)
  sourceId: z.string(),
  creditId: z.string(),                                     // un crédito por ejercicio: los 2 o 3 archivos son de la misma obra
  files: z.array(mediaFileSchema).min(2).max(3),
  status: z.enum(['active', 'retired']),
  retiredReason: z.string().min(1).optional(),
}); // + superRefine con las reglas R1 a R5

export const exerciseMediaManifestSchema = z.object({
  schemaVersion: z.literal(1),
  sources: z.array(mediaSourceSchema),
  credits: z.array(mediaCreditSchema),
  items: z.array(exerciseMediaSchema),
}); // + superRefine con las reglas R6 a R10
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
export function executionMediaOf(manifest: ExerciseMediaManifest, nameEn: string | undefined): ExecutionMedia | null;

/** Nombres de archivo activos (para podar cachés y para el script). */
export function activeMediaFiles(manifest: ExerciseMediaManifest): Set<string>;

/** Alcance del usuario: fuera cardio, movilidad y estiramientos. */
export const DEMO_EXCLUDED_PRIMARY: readonly Muscle[] = ['cardiovascular', 'thoracic_spine', 'ankle'];
export function isDemoEligible(row: { bodyPart: BodyPart; primaryMuscle: Muscle; nameEn: string }): boolean;
// bodyPart !== 'cardio' && !DEMO_EXCLUDED_PRIMARY.includes(primaryMuscle) && !/\b(stretch|mobility)\b/iu.test(nameEn)
```

**Reglas del `superRefine`** (cada una con su prueba):

| # | Regla |
|---|---|
| R1 | Exactamente un `pose1` y un `pose2`, ambos `image/png` o `image/webp`; como máximo un `clip`, que debe ser `video/mp4` |
| R2 | Imágenes con `bytes ≤ imageMaxBytes`; clip con `bytes ≤ clipMaxBytes`, `durationMs` entre `clipMinMs` y `clipMaxMs` y lados dentro de 854 × 480. `durationMs` solo existe en el clip |
| R3 | `file` empieza por el slug, sigue con `sha256.slice(0, 12)` y su extensión coincide con `mime` |
| R4 | `status: 'retired'` exige `retiredReason` |
| R5 | Un ejercicio con clip toma sus dos poses del mismo clip (fotogramas fijos): por eso hay un solo `creditId` por ejercicio |
| R6 | `id` de fuentes y créditos únicos; todo `sourceId` y `creditId` existe |
| R7 | `nameEn` único entre los activos |
| R8 | Clips activos ≤ `maxActiveClips`; suma de `bytes` de los activos ≤ `libraryMaxBytes` |
| R9 | `licenseUrl` obligatorio salvo `Public domain` |
| R10 | `file` único en todo el manifiesto (también entre retirados, para que un nombre no se reutilice) |

El script agrega las comprobaciones que necesitan otros archivos (ver D2).

### D2. Dónde se alojan los archivos y cómo llegan a la compilación

Lo que va al repositorio principal es **solo el manifiesto** (D-FV-12). Los archivos se descargan al compilar desde un commit fijo y se comprueba su sha256, como en el ADR 0014.

- **Poses de Everkinetic:** se descargan **sin modificar** desde `everkinetic/data` en un commit fijo (PNG, `sourceId: 'everkinetic'`, un crédito común). No se recolorean ni se recortan (D-FV-10; S1 de la investigación queda para `legal`).
- **Clips y sus dos fotogramas fijos:** hay que recomprimirlos (cortar a 2–10 s, 480p, sin audio, H.264), así que **no existe un original descargable con el resultado**. ¿Dónde vive la versión procesada?

| Opción | A favor | En contra |
|---|---|---|
| **H1. Repositorio público aparte, `buffalo-gym-media` (elegida, sujeta al punto de control PC-2)**, con los archivos procesados, `LICENSE.md` por licencia, `sources.json` (origen, sha256 del original, autor, licencia) y `process.sh` (receta de `ffmpeg` fija). La app los descarga de `raw.githubusercontent.com/<owner>/buffalo-gym-media/<commit>/<ruta>` con sha256 | Es la «carpeta de assets con licencia propia» que pide BY-SA, publicada como tal y separada del código Apache-2.0. Respeta D-FV-12: nada binario en el historial del repo principal. Un retiro urgente se resuelve en un repo pequeño. El script es el mismo para las dos fuentes (`git` + commit + sha256) y su resultado es reproducible | Hay que crear un segundo repo público (lo hace el usuario: es publicar). La receta de `ffmpeg` corre una vez, a mano, en la máquina de `integraciones`, no en la CI |
| H2. Carpeta `media/` dentro de este repositorio, con su `LICENSE` BY-SA | Sin segundo repo ni red al compilar | **Contradice D-FV-12 (aprobada)**: unos 10 a 15 MB de binarios quedan para siempre en el historial de un repo público, y retirar un clip ante un reclamo exige reescribir el historial |

**Por qué H1:** cumple las dos decisiones aprobadas a la vez (carpeta BY-SA propia y nada binario en el historial) con el mismo mecanismo de descarga del ADR 0014. Si el usuario no quiere un segundo repo, H2 es la salida, pero exige revisar D-FV-12 con él.

**Cómo se revierte:** retirar los clips en el manifiesto (`status: 'retired'`) y archivar el repo de medios. El código no cambia.

#### Formato del repo de medios (lo prepara `integraciones` en EJ-2b; lo publica el usuario)

```text
buffalo-gym-media/
├─ README.md          hoja de muestra: miniaturas de pose1/pose2 y cada clip, con su crédito (para la revisión PC-5)
├─ LICENSE.md         cada archivo conserva la licencia de su origen; las adaptaciones de obras BY-SA van bajo BY-SA 4.0;
│                     nada de esta carpeta está bajo Apache-2.0
├─ LICENSES/          textos de CC BY-SA 4.0, CC BY-SA 3.0, CC BY 3.0, CC BY 4.0 y CC0 1.0
├─ sources.json       por clip: originUrl, originSha256, autor, título, licencia, recorte (inicio y duración)
├─ process.sh         receta fija; anota la salida de `ffmpeg -version`
└─ media/<slug>.<sha12>.{mp4,webp}
```

Receta propuesta (ajustable por `integraciones` para quedar en unos 300 KB; la que se use se copia a `changes`):

```sh
ffmpeg -ss "$START" -t "$DUR" -i "$IN" -an \
  -vf "scale='min(854,iw)':-2,fps=24,format=yuv420p" \
  -c:v libx264 -profile:v main -level 3.1 -crf 28 -preset slow -movflags +faststart "$OUT.mp4"
ffmpeg -ss "$T_POSE" -i "$IN" -frames:v 1 -vf "scale='min(854,iw)':-2" -c:v libwebp -quality 75 "$OUT-pose.webp"
```

`ffmpeg` (y su codificador libx264, GPL) solo corre fuera del repo y de la CI: no es una dependencia del proyecto y el vídeo resultante no queda bajo GPL.

#### Script de descarga (reemplaza al `fetch-exercise-images.ts` del ADR 0014)

- `apps/web/scripts/fetch-exercise-media.ts` (Node 24, sin dependencias). Comando de la raíz: `pnpm media:fetch`.
- **Con red:**
  - solo `https://raw.githubusercontent.com/<owner>/<repo>/<commit>/<upstreamPath>`, armado desde `repoUrl` y `commit` de la fuente (host permitido fijo, `redirect: 'error'`, tiempo de espera de 30 s, corte al pasar del límite del rol);
  - comprueba `bytes` y `sha256`, escribe de forma atómica en `apps/web/public/exercise-media/<file>` y borra de esa carpeta lo que no está activo;
  - verifica `licenseFiles` de cada fuente;
  - cualquier discrepancia termina con código 1.
- **`--check` (sin red, lo corre la CI):**
  - valida con `exerciseMediaManifestSchema` (R1 a R10) y el tamaño del JSON (`manifestMaxBytes`);
  - cada `nameEn` activo existe en `catalog/own/nombres-ejercicios.csv` y cumple `isDemoEligible` (se mapea la fila con la taxonomía);
  - cada `legalApproval.ref` existe en el repo;
  - **un ejercicio con clip exige consejos publicados** (`tecnica.csv` con `revisado=si`, ADR 0014), porque son su alternativa en texto (D5);
  - imprime la cobertura: `elegibles 264 | con poses N | con clip M (≤ 30) | núcleo elegible con demostración X/58 | biblioteca Y MB de 25`.
- **`vite build` no usa la red.** Sin archivos descargados, la hoja muestra los estados de error o sin conexión y la ficha muestra el mapa (CA-107). La entrega corre `pnpm media:fetch` antes de `pnpm build`.
- `apps/web/public/exercise-media/` va en `.gitignore` y `check-repo-hygiene.sh` rechaza cualquier archivo bajo esa ruta.

### D3. Offline: descarga bajo demanda, ajuste «Guardar demostraciones» y caché acotada

Las imágenes y los clips se tratan distinto porque Workbox maneja bien las imágenes (respuesta 200 completa) y mal los vídeos (206).

| Opción para los clips | A favor | En contra |
|---|---|---|
| **A. La app guarda el clip completo con `fetch` + `cache.put` en una caché propia, y el service worker lo sirve con `CacheFirst` + `rangeRequests` sin escribir nunca en ella (elegida)** | Es la receta de Workbox. El `<video>` usa siempre la misma URL del mismo origen: no hay URL `blob:` (frágil en iOS) ni cambio de CSP. El tope en bytes y el interruptor los controla la app, porque es la única que escribe. Cabe en `generateSW`: sin dependencias nuevas | La app lleva unas 120 líneas de gestión de caché (con pruebas). La «guarda» que impide escribir al service worker es una cabecera que nunca llega (ver abajo) |
| B. La app guarda el `Blob` (Cache API o IndexedDB) y reproduce con `URL.createObjectURL` | Sin ruta en el service worker | Fallos conocidos de vídeo `blob:` en iOS (17.4.1) y CSP `media-src blob:`; en IndexedDB, además, versión nueva de Dexie |

**Por qué A:** es el camino documentado y más robusto en iOS, y no toca CSP, Dexie ni dependencias.

#### Configuración (`apps/web/vite.config.ts`, dentro de `workbox`)

```ts
globIgnores: ['**/exercise-media/**'],            // nunca se precachean
runtimeCaching: [
  {
    // Poses y fotogramas: la SW las guarda al verlas (200 completo). El tamaño lo acota el número: cada una ≤ 100 KB.
    urlPattern: /\/exercise-media\/[a-z0-9-]+\.[a-f0-9]{12}\.(?:png|webp)$/u,
    handler: 'CacheFirst',
    options: {
      cacheName: 'exercise-media-img-v1',
      expiration: { maxEntries: 300, maxAgeSeconds: 15_552_000 /* 180 días */, purgeOnQuotaError: true },
      cacheableResponse: { statuses: [200] },
    },
  },
  {
    // Clips: la SW solo LEE de la caché (con rangos). Los escribe la app completos con saveClip().
    // Ninguna respuesta trae x-bg-sw-store, así que la SW nunca guarda un clip por su cuenta, aunque reciba un 200.
    urlPattern: /\/exercise-media\/[a-z0-9-]+\.[a-f0-9]{12}\.mp4$/u,
    handler: 'CacheFirst',
    options: {
      cacheName: 'exercise-media-clip-v1',
      rangeRequests: true,
      cacheableResponse: { statuses: [200], headers: { 'x-bg-sw-store': '1' } },
    },
  },
],
```

Una prueba de la web comprueba que `_headers` no envía `x-bg-sw-store` (si alguien la agrega, la SW empezaría a guardar clips sin pasar por el tope).

#### Gestión en la app (`apps/web/src/features/execution/media-cache.ts`)

```ts
export const IMAGE_CACHE = 'exercise-media-img-v1';
export const CLIP_CACHE = 'exercise-media-clip-v1';
export const CLIP_CACHE_MAX_BYTES = 30_000_000;
export const mediaUrl = (file: string) => `/exercise-media/${file}`;

export type SaveResult = 'saved' | 'already' | 'quota' | 'integrity' | 'network';
interface Deps { caches: CacheStorage; fetch: typeof fetch; subtle: SubtleCrypto; maxBytes: number; bytesOf: (file: string) => number | undefined }

export function isClipSaved(file: string, deps?: Partial<Deps>): Promise<boolean>;
/** fetch completo (200, sin Range) → compara bytes y sha256 → desaloja FIFO hasta que quepa → cache.put con Content-Type y Content-Length. */
export function saveClip(clip: MediaFile, deps?: Partial<Deps>): Promise<SaveResult>;
export function removeClip(file: string, deps?: Partial<Deps>): Promise<void>;
/** Ejercicios con algo guardado y bytes (del manifiesto, no de la red), sumando las dos cachés. */
export function mediaUsage(manifest: ExerciseMediaManifest, deps?: Partial<Deps>): Promise<{ exercises: number; bytes: number }>;
/** «Borrar demostraciones»: vacía las dos cachés y devuelve los bytes liberados. */
export function clearMedia(manifest: ExerciseMediaManifest, deps?: Partial<Deps>): Promise<number>;
/** Al arrancar: borra de las dos cachés lo que no está activo (retiro, ADR 0014). */
export function pruneMedia(active: ReadonlySet<string>, deps?: Partial<Deps>): Promise<void>;
```

- **Desalojo:** FIFO por orden de inserción de `cache.keys()`; nunca se desaloja el clip que se está guardando. Con la biblioteca actual (≤ 25 MB en total) el tope de 30 MB no se alcanza: es una red de seguridad por si la biblioteca crece.
- **Integridad:** `crypto.subtle.digest('SHA-256')` sobre el `ArrayBuffer` (un clip pesa ≤ 600 KB). Un archivo truncado o distinto no se guarda (`'integrity'`).
- **Cuota:** un `QuotaExceededError` devuelve `'quota'`; la hoja reproduce igual desde la red y muestra el aviso de espacio con la acción «Borrar demostraciones» (caso borde de la UX).
- **Las cachés no son datos personales** (como `bg-catalog`): no se borran al cerrar sesión. Sí las borra «Borrar demostraciones».

#### Ajuste «Guardar demostraciones» (`save-setting.ts`)

- `localStorage['bg.execution.saveDemos']` = `'1'` o `'0'`. Es por dispositivo, no se sincroniza y **no exige migración** (no va en `user_settings`).
- **Por defecto: activado** (punto de control PC-3). Motivo: la app es offline-first, en el gimnasio la señal suele ser mala y toda la biblioteca pesa menos de 25 MB.
- Activado: al ver un clip, la app lo guarda primero (`saveClip`) y luego lo reproduce desde la caché (una sola descarga, ya verificada).
- Desactivado: el clip se reproduce desde la red (la SW pasa el 206 sin guardarlo) y la hoja ofrece «Descargar para ver sin conexión ({size})» para ese ejercicio.
- Apagar el interruptor no borra lo guardado (UX §6).
- Las poses se guardan siempre al verlas, porque pesan unos 12 a 40 KB cada una. Por eso la fila «Descargar / Guardada» de la hoja **solo aparece con clip**.

#### Bajo demanda

| Dónde | Qué se pide a la red y cuándo |
|---|---|
| Ficha | Solo `pose1` (el póster, `loading="lazy"`), y solo si el ejercicio tiene medio |
| Rutina y sesión | Nada hasta tocar «Ver» |
| Hoja abierta | `pose2` y, si hay, el clip |

#### Presupuesto (NF-04: menos de 100 MB guardados)

| Pieza | Máximo |
|---|---|
| Precache (hoy 1,08 MB) + chunk de la hoja + chunk del manifiesto (≤ 150 KB sin comprimir) | ≈ 1,3 MB |
| `bg-catalog` con consejos (ADR 0014, NF-17) | < 10 MB |
| `exercise-media-img-v1` | 300 × 100 KB = 30 MB de tope teórico; real ≈ 264 × 2 × 25 KB ≈ 13 MB |
| `exercise-media-clip-v1` | 30 MB de tope; real ≤ 30 × 600 KB = 18 MB (objetivo 9 MB) |
| **Peor caso** | **≈ 71 MB** (< 100 MB). Como las cachés solo guardan archivos activos y la biblioteca está acotada a 25 MB (R8), el caso real es ≤ 25 MB de medios |

### D4. CSP y cabeceras

| Opción | A favor | En contra |
|---|---|---|
| **A. La CSP no cambia (elegida)** | `media-src` y `frame-src` caen en `default-src 'self'`: el `<video>` del mismo origen funciona y cualquier `<iframe>` de terceros (YouTube) queda bloqueado. No hay URL `blob:` para vídeo (D3), así que no hace falta `media-src blob:`. `img-src 'self' data: blob:` ya cubre las poses | La intención no queda escrita en la cabecera |
| B. Agregar `media-src 'self'` explícito | Documenta la intención | Cambia una cabecera probada sin efecto real |

**Por qué A:** el comportamiento es el mismo y no hay que tocar una cabecera de seguridad. La intención queda escrita en una prueba de `security-headers.test.ts`: la CSP no contiene `frame-src`, `media-src` con hosts externos ni `https:`, y `Referrer-Policy` sigue en `no-referrer`.

**Cabeceras nuevas** (`public/_headers`, solo caché):

```text
/exercise-media/*
  Cache-Control: public, max-age=31536000, immutable
```

El nombre lleva el hash, así que se puede cachear para siempre. `X-Content-Type-Options: nosniff` ya aplica a todo. El tipo MIME lo pone el host por la extensión. **Sin embed, sin `frame-src` y sin cambiar `Referrer-Policy`.**

### D5. Formato y reproducción accesible

| Opción | A favor | En contra |
|---|---|---|
| **A. Un solo formato: MP4 H.264 (Main, 3.1, yuv420p), sin pista de audio, `+faststart`, ≤ 480p, 2 a 10 s; fotogramas fijos en WebP (elegida)** | Lo reproducen Safari (todas las versiones de iOS que soporta la PWA), Chrome, Edge y Firefox. Un solo archivo por clip: la mitad de bytes y de manifiesto que con dos formatos. `<video>` tiene pausa y velocidad nativas por JS | El Chromium de Playwright no trae H.264: las pruebas E2E no pueden comprobar que se decodifica (ver [D9](#d9-pruebas-y-verificación)) |
| B. WebM VP9 + MP4 de respaldo | WebM pesa menos (unos 30 a 40 % en el ejemplo de web.dev) | Dos archivos por clip y dos sha256; Safari iOS tiene WebM completo solo desde 17.4 |

GIF y WebP animado quedan fuera: no se pueden pausar con controles nativos (2.2.2) y pesan más.

#### Elemento de vídeo

```tsx
<video
  src={mediaUrl(clip.file)} poster={mediaUrl(pose1.file)}
  muted playsInline loop={!reducedMotion} preload="none" crossOrigin="anonymous"
  disablePictureInPicture disableRemotePlayback aria-hidden="true"
/>
```

- Sin `controls` ni `autoplay`: la hoja llama a `play()` al abrirse por el toque del usuario. Como no empieza sola, cae fuera de 2.2.2, pero igual hay pausa siempre visible.
- `muted` + `playsInline`: reproducción en línea en iOS, sin pantalla completa.
- `crossOrigin="anonymous"`: lo exige la receta de Workbox, incluso en el mismo origen.

#### Poses alternadas (sin clip)

- Dos `<img>` superpuestas y un temporizador en JS: posición 1, 1,6 s; fundido de 0,6 s; posición 2, 1,6 s; fundido de 0,6 s. Ciclo de 4,4 s a 1× y 8,8 s a 0,5× (UX §3.4).
- El chip «Posición 1 / 2» sigue al temporizador.

#### Controles y accesibilidad (UX §3 a §8)

- Pausar o Reanudar, Reiniciar, y velocidad 0,5× / 1× (`playbackRate` en el clip; período del temporizador en las poses).
- **`prefers-reduced-motion: reduce`**, leído al abrir:
  - no arranca;
  - muestra `pose1` y el selector «Ver posición 1 / 2» (cambio instantáneo);
  - «Reproducir» hace un ciclo de poses, o reproduce el clip una vez con `loop=false`, y se detiene.
- **Alternativa en texto:**
  - el escenario lleva `role="img"` y un nombre de `execution.stage.alt` o `execution.stage.alt.clip` con el nombre del ejercicio, que remite a «Consejos»;
  - los consejos (ADR 0014) son la alternativa completa;
  - un clip **exige** consejos publicados (D2, `--check`);
  - un ejercicio con solo poses y sin consejos queda con el nombre genérico (punto de control PC-7).
- El póster de la ficha lleva `alt` de `execution.poster.alt`. No hay texto alternativo en el manifiesto: sale de i18n con el nombre del ejercicio.
- **Degradación sin red:** clip no guardado + sin conexión → si las poses están en caché, se muestran las poses (con su aviso); si no, el estado «Sin conexión». Nunca hay error rojo por falta de red (CA-107).

### D6. Componentes y claves i18n

Carpeta nueva `apps/web/src/features/execution/`:

| Archivo | Responsabilidad |
|---|---|
| `manifest.ts` | `loadMediaManifest(): Promise<ExerciseMediaManifest>`. Usa `import.meta.glob('../../assets/exercise-media/exercise-media.manifest.json', { import: 'default' })`: si el archivo no existe todavía, devuelve `EMPTY_MEDIA_MANIFEST` y la app compila igual. Valida con el esquema; si es inválido, devuelve vacío y lo registra en consola. Memoizado |
| `useExecutionMedia.ts` | `useExecutionMedia(exercise) → { media: ExecutionMedia \| null; hasTips: boolean; loading: boolean }` |
| `media-cache.ts`, `save-setting.ts` | D3 |
| `useReducedMotion.ts` | `matchMedia('(prefers-reduced-motion: reduce)')` con suscripción |
| `ExecutionButton.tsx` | `{ exercise, variant: 'poster' \| 'pill' \| 'inline', restEndsAt?: number \| null }`. Visibilidad en D8. Nombre accesible `execution.view.aria` |
| `ExecutionSheet.tsx` | Hoja inferior en móvil y diálogo en escritorio (D-EJ-01 y D-EJ-08 recomendados por `ux`), con el patrón de hoja existente: foco al título, foco atrapado, `Esc` y foco de vuelta al botón. Pestañas «Ejecución / Consejos» (D-EJ-02) y franja de descanso si recibe `restEndsAt` |
| `ExecutionPlayer.tsx` | Estado `loading \| ready \| error \| offline \| nodemo`, más `saved` y `reducedMotion`. Elige `ClipPlayer` o `PosePlayer` |
| `ExecutionCredit.tsx` | Línea de crédito bajo los controles y bajo el póster |
| `SavedDemosCard.tsx` | Tarjeta de Ajustes: interruptor, ayuda, uso y borrar con confirmación |
| `MediaCreditsSection.tsx` | Sección de Créditos (D7) |

En las pantallas existentes:

- `ExerciseDetailPage.tsx` agrega el póster sobre el mapa;
- `RoutineEditorPage.tsx` agrega «▶ Ver» por ejercicio;
- `SessionPage.tsx` agrega «Ver ejecución» bajo el nombre y pasa `restEndsAt`;
- `AccountPage.tsx` agrega `SavedDemosCard`;
- `CreditsPage.tsx` agrega `MediaCreditsSection`;
- `pwa/` llama a `pruneMedia` al arrancar, en segundo plano, cuando existen `caches` y el manifiesto.

**Claves i18n** (`apps/web/src/i18n/es-CL.ts`; los textos finales los fija `redactor-ux` a partir de [UX §10](../ux/ejecucion.md#10-textos-nuevos-para-redactor-ux)):

- **Se toman de UX §10 tal cual:**
  - `execution.view`, `.view.short`, `.view.aria`, `.poster.hint`, `.title`, `.tab.move` y `.tab.tips`;
  - `execution.stage.alt`, `.pose.1`, `.pose.2`, `.pause`, `.resume` y `.restart`;
  - `execution.speed`, `.speed.half`, `.speed.one`, `.speed.half.aria`, `.speed.one.aria`, `.play`, `.reduce.note` y `.reduce.pose`;
  - `execution.loading`, `.error.title`, `.error.body`, `.offline.title`, `.offline.body`, `.goTips`, `.download`, `.saved`, `.saved.remove` y `.saved.remove.aria`;
  - `execution.nodemo.title`, `.nodemo.body`, `.credit.clip` y `.rest`;
  - `execution.settings.title`, `.settings.save`, `.settings.on`, `.settings.off`, `.settings.hint`, `.settings.used`, `.settings.clear`, `.settings.clear.title`, `.settings.clear.body` y `.settings.clear.ok`.
- **Nuevas:**

  | Clave | Uso |
  |---|---|
  | `execution.stage.alt.clip` | Nombre del escenario con vídeo sin sonido |
  | `execution.poster.alt` | `alt` del póster de la ficha |
  | `execution.poster.hint.clip` | Pista bajo el póster cuando hay vídeo |
  | `execution.credit.poses` | «Ilustraciones de {autor}, licencia {licencia}.» |
  | `execution.credit.changes` | «Cambios: {cambios}» |
  | `execution.credit.link` | Enlace a la fuente y la licencia, al tocar |
  | `execution.offline.poses` | Aviso cuando sin red se muestran las poses en lugar del clip |
  | `execution.error.space` | Sin espacio para guardar, con la acción «Borrar demostraciones» |
  | `execution.downloading` | Mientras se guarda un clip |
  | `credits.media.title`, `credits.media.poses`, `credits.media.clips`, `credits.media.notApache` | Sección de Créditos |
- **No se agregan:** `execution.external`, `.external.note`, `.external.off` (no hay enlace externo en esta entrega) ni `execution.credit.own` (no hay animación propia).
- **Cuidado con `t()`:** parte el texto por « / » cuando recibe `n`. Los textos con `{n}` (`settings.used`) deben respetar esa regla o no usar « / ».

### D7. Atribución visible y Créditos

- **En la hoja:** la línea de crédito siempre está visible bajo los controles: autor, licencia y, al tocar, enlace a la fuente y a la licencia y los cambios. Sale del manifiesto incluido en el bundle, así que **se ve sin conexión**.
- **En la ficha:** una línea corta bajo el póster (CA-105).
- **Créditos (CA-110):** una sección «Demostraciones» con:
  - Everkinetic: licencia, enlace y número de ejercicios;
  - cada clip: título, autor, licencia, origen y cambios;
  - el aviso de que estos medios **no** están bajo Apache-2.0 y de dónde se publican las adaptaciones (repo de medios).
- **Enlaces:** los externos solo se siguen al tocarlos, con `target="_blank" rel="noopener noreferrer"`. No se pide nada a terceros al abrir una ficha (NF-23).
- **`NOTICE.md`:** el paso de `documentador` agrega una sección por fuente y una nota del repo de medios.

### D8. Alcance: qué ejercicios llevan demostración y qué se ve cuando no hay

| Capa | Ejercicios | Criterio |
|---|---|---|
| Elegibles | 264 de 285 | `isDemoEligible`: fuera cardio (15), movilidad (2) y estiramientos (4). Lo comprueba `--check` |
| Poses | Unos 90 a 120 (estimación de la investigación, cruce manual) | Todo elegible con equivalente claro en Everkinetic. `integraciones` propone la tabla de emparejamiento `nameEn ↔ upstreamPath` y el usuario revisa la muestra (PC-5) |
| Clips | De 20 a 30, tope en R8 | De los **58 núcleo elegibles**, con consejos publicados. Prioridad: primero los que no tienen poses o las tienen confusas. Licencias, en este orden: dominio público (CDC) → CC BY 3.0/4.0 (Commons, FitnessScape) → CC BY-SA (wger, Wensceslao). Fuera: Your Move (en proceso de borrado), Colossus (licencia sin revisar) y todo lo descartado en la investigación |
| Sin medio | El resto | Mapa y consejos |

**Qué se ve (completa D-EJ-05):**

| Caso | Ficha | Rutina y sesión |
|---|---|---|
| Ejercicio propio (sin `nameEn`) | Sin póster (CA-108) | Sin botón |
| Con medio | Póster `pose1` + crédito | Botón; la hoja abre en «Ejecución» |
| Sin medio y con consejos | **Sin póster** (los consejos ya están en la página; el mapa es lo principal, CA-104) | Botón; la hoja abre en «Consejos» con «Sin demostración todavía» |
| Sin medio y sin consejos | Sin póster | Sin botón |

### D9. Pruebas y verificación

| Nivel | Qué | Dónde |
|---|---|---|
| `shared` | R1 a R10 (casos válidos e inválidos), `executionMediaOf` (activo, retirado, sin `nameEn`, con y sin clip), `isDemoEligible` con las 21 exclusiones reales, `activeMediaFiles` | `exercise-media.test.ts` |
| Script | `--check` con manifiestos de prueba: `nameEn` inexistente, no elegible, duplicado, sha256 que no coincide con el nombre, presupuesto superado, clip sin consejos y `legalApproval.ref` inexistente. Descarga con un `fetch` falso: host distinto, redirección, exceso de bytes y sha256 distinto | `apps/web/scripts/*.test.ts` |
| Web, unitarias | `media-cache` con una `CacheStorage` falsa: guarda y verifica, rechaza integridad, FIFO al pasar el tope, `'quota'`, poda de retirados, uso y borrado. `save-setting` (valor por defecto). Máquina de estados del reproductor con temporizadores falsos. Movimiento reducido con `matchMedia` falso. Reglas de visibilidad de D8. Foco y `Esc` de la hoja. `_headers`: CSP sin `frame-src` ni hosts externos y sin `x-bg-sw-store` | `features/execution/*.test.ts(x)`, `security-headers.test.ts` |
| E2E (Chromium) | Abrir la hoja desde ficha, rutina y sesión, y comprobar que el descanso sigue. Con el interruptor activado: tras ver un clip, `exercise-media-clip-v1` lo contiene; con `context.setOffline(true)` la hoja abre en «listo» (la respuesta de la SW es 206 desde la caché). Sin guardar y sin red: estado «Sin conexión» o poses. `emulateMedia({ reducedMotion: 'reduce' })`: no arranca. **Ninguna petición sale del origen** (`page.on('request')`). Sin violaciones de CSP | `apps/web/e2e/execution.spec.ts`. Necesita `pnpm media:fetch` antes; sin medios se salta con un motivo escrito. La CI no descarga medios |
| Peso | `du -sb apps/web/public/exercise-media` ≤ 25 MB; precache de `dist` (sin `exercise-media`) ≤ precache anterior + 300 KB; ningún archivo de `exercise-media` en el manifiesto de precache (`grep exercise-media dist/sw.js` solo encuentra las rutas de `runtimeCaching`) | qa, con salida pegada |
| Manual | Decodificación y bucle del clip en Chrome, Firefox y **Safari de un iPhone real** (iOS 17 o superior) con la PWA instalada: ver, guardar, modo avión, **cerrar y reabrir la PWA** (regresión de iOS 26) y volver a ver | qa, lista en su reporte |

`accesibilidad` audita la hoja (teclado, lector de pantalla, 2.2.2, 2.3.3 y 1.2.1). `seguridad` revisa el script (cadena de suministro), la ruta de la SW y la CSP.

## Plan de implementación

Numeración propia de esta feature (EJ-*). `scrum` la lleva a `docs/tareas/` y marca los pasos 20 a 23 del tablero de la ficha como absorbidos: la fase 2 del ADR 0014 se entrega aquí.

| # | Agente | Paso | Zona de escritura | Depende de | Terminado cuando | Verificación | Paralelo |
|---|---|---|---|---|---|---|---|
| PC-1 | usuario | ✅arquitectura de este ADR; elegir H1 o H2 (PC-2) y el valor por defecto del interruptor (PC-3) | - | - | OK escrito | - | - |
| EJ-L | `legal` (opus/high) | Dictamen `docs/legal/ejecucion.md`: Everkinetic (S1, si no lo cubre el paso 9 de la ficha); personas reales en clips (Leyes 19.628 y 21.719, RC-E9); CC BY 3.0 de origen YouTube recortado en Commons (S2); dominio público del CDC; BY-SA de recompresiones y fotogramas; textos de crédito y de `LICENSE.md` del repo de medios | `docs/legal/ejecucion.md` | PC-1 | Dictamen con revisión humana (PC-4) | Lectura humana | Con EJ-1 a EJ-4 |
| EJ-1 | `backend` | Contrato `exercise-media.ts` (D1) | `packages/shared/src/{exercise-media.ts,exercise-media.test.ts,index.ts}` | PC-1 | R1 a R10, `executionMediaOf`, `activeMediaFiles` e `isDemoEligible` con pruebas | `pnpm --filter @app/shared test && pnpm typecheck` | No (va primero y es corto) |
| EJ-2a | `integraciones` | Script de descarga y `--check` (D2), manifiesto vacío y, cuando haya `legalApproval`, las poses de Everkinetic con su tabla de emparejamiento | `apps/web/scripts/**` (+ pruebas) y `apps/web/src/assets/exercise-media/**` | EJ-1; poses: EJ-L o el paso 9 de la ficha aprobado | `--check` en verde con el manifiesto vacío y con las poses; la descarga real deja los archivos con sha256 correcto; el informe de cobertura sale en consola | `node apps/web/scripts/fetch-exercise-media.ts --check && node apps/web/scripts/fetch-exercise-media.ts && pnpm --filter @app/web test -- scripts` | Con EJ-3 y EJ-4 |
| EJ-3 | `devops` | `.gitignore` (`apps/web/public/exercise-media/`), regla de higiene, script raíz `media:fetch`, `media:fetch -- --check` en el job `check` de la CI y `Cache-Control` de `/exercise-media/*` en `_headers` (la CSP no se toca) | `.gitignore`, `infra/scripts/check-repo-hygiene.sh`, `.github/workflows/ci.yml`, `package.json` de la raíz y `apps/web/public/_headers` | EJ-1 | `check:repo` falla con un archivo agregado bajo `apps/web/public/exercise-media/` y pasa sin él; la CI corre el `--check` | `pnpm check:repo && pnpm media:fetch -- --check` | Con EJ-2a y EJ-4 |
| EJ-T | `redactor-ux` | Textos finales de `execution.*` y `credits.media.*` (D6) | `docs/ux/textos/ejecucion.md` | PC-1 | Tabla de claves completa, en es-CL | Lectura | Con EJ-1 |
| EJ-4 | `frontend` | Carpeta `features/execution/` (D3, D5, D6), integración en ficha, rutina, sesión, Ajustes y Créditos, `runtimeCaching` y `globIgnores`, poda al arrancar y textos | `apps/web/src/features/execution/**` (nueva), `apps/web/src/features/catalog/ExerciseDetailPage.tsx`, `apps/web/src/features/routines/RoutineEditorPage.tsx`, `apps/web/src/features/workout/SessionPage.tsx`, `apps/web/src/features/account/{AccountPage,CreditsPage}.tsx`, `apps/web/src/pwa/**`, `apps/web/vite.config.ts`, `apps/web/src/i18n/es-CL.ts`, `apps/web/src/styles/**` y `apps/web/src/security-headers.test.ts` | EJ-1, EJ-T y el paso 12 de la ficha (`TechniqueTips`) fusionado | Pruebas unitarias de D9 en verde; compila sin manifiesto y con él; sin `dangerouslySetInnerHTML`; la CSP no cambia | `pnpm --filter @app/web test && pnpm --filter @app/web build && grep -rn dangerouslySetInnerHTML apps/web/src` (sin resultados) | Con EJ-2a y EJ-3 |
| PC-2 | usuario | Crear el repo público `buffalo-gym-media` (si eligió H1) | - | PC-1 | Repo creado | - | - |
| EJ-2b | `integraciones` | Preparar el repo de medios en su copia local (procesar 20 a 30 clips y sus fotogramas, `sources.json`, `LICENSE.md`, `README.md` de muestra) y agregarlos al manifiesto con el commit fijado | Copia local de `buffalo-gym-media` y `apps/web/src/assets/exercise-media/**` | EJ-2a, PC-2, EJ-L con revisión humana (PC-4) y los consejos del núcleo publicados (paso 13 de la ficha) | Clips ≤ 600 KB (objetivo 300 KB), biblioteca ≤ 25 MB y `--check` en verde. El push del repo de medios lo hace el usuario | `pnpm media:fetch -- --check && pnpm media:fetch` | No |
| PC-5 | usuario | Revisar la muestra (emparejamiento de poses y calidad de los clips) en el `README.md` del repo de medios | - | EJ-2b | OK | - | - |
| EJ-5 | `qa` | E2E y comprobaciones de peso y manuales de D9 | `apps/web/e2e/**` | EJ-2a, EJ-3, EJ-4 (los casos de clip, también EJ-2b) | Suite en verde y salida de peso pegada; lista manual de iPhone con resultado o marcada «no verificado» | `pnpm media:fetch && pnpm --filter @app/web test:e2e -- execution` | No |
| EJ-6 | `accesibilidad`, `reviewer`, `seguridad` | Auditorías (solo lectura) | - | EJ-5 | Sin hallazgos críticos ni altos abiertos | Informes | Entre sí |
| EJ-7 | `documentador` | `NOTICE.md` (fuentes de medios), guía de desarrollo (`media:fetch`) y `GLOSSARY.md` (demostración, pose, clip) | Esos archivos | EJ-6 | Docs coherentes con los comandos | Seguir `verify-buffalo-gym` | No |

**Secuencia:**

1. EJ-1 va primero.
2. Después corren en paralelo EJ-2a, EJ-3 y EJ-4. Sus zonas son disjuntas: el manifiesto es de `integraciones`, `vite.config.ts` es de `frontend` y `_headers` es de `devops`.
3. EJ-4 compila sin el manifiesto gracias a `import.meta.glob`, así que no espera a EJ-2a. Para sus pruebas usa manifiestos de prueba dentro de `features/execution/`.
4. Si EJ-1 y el paso 11a de la ficha tocan `packages/shared/src/index.ts` a la vez, el conflicto es de una línea y se resuelve al fusionar.
5. Se puede entregar en dos olas: primero las poses (EJ-2a → EJ-5) y después los clips (EJ-2b → EJ-5). La segunda ola no cambia código de la web.

Roles que no participan: `dba` (no hay migración), `mobile` (no hay app nativa) y `datos-ia`.

## Puntos de control

| # | Decisión del usuario | Recomendación |
|---|---|---|
| PC-1 | ✅arquitectura de este ADR, que también revisa la D5 del ADR 0014 | - |
| PC-2 | Alojamiento de los clips procesados: H1 (repo público aparte) o H2 (carpeta en este repo, revisando D-FV-12) | **H1** |
| PC-3 | «Guardar demostraciones» activado o desactivado por defecto | **Activado** |
| PC-4 | Revisión humana del dictamen de `legal` antes de que un archivo de terceros entre al manifiesto (el campo `legalApproval` lo hace obligatorio) | Obligatorio |
| PC-5 | Muestra de poses y clips | Revisar antes de fusionar EJ-2b |
| PC-6 | **No hay migración.** Solo haría falta si el interruptor se quisiera sincronizar entre dispositivos (`user_settings`); no se propone | - |
| PC-7 | Poses sin consejos: ¿se muestran con el nombre genérico como alternativa (1.1.1) o solo cuando el ejercicio tenga consejos? | Mostrarlas; `accesibilidad` lo confirma. Si no basta, se agrega un campo `description` al manifiesto (cambio menor del esquema JSON, sin migración) |
| PC-8 | Ficha sin medio: sin póster (se desvía de D-EJ-05 solo en la ficha) | Sin póster |

## Consecuencias

- **No cambian:** el esquema de PostgreSQL, la API, la versión de Dexie, la CSP, `Referrer-Policy` ni las dependencias npm.
- **Cambia:** `vite.config.ts` gana `globIgnores` y dos rutas de `runtimeCaching`. `_headers` gana un bloque de caché.
- El ADR 0014 D5 queda absorbido aquí:
  - la imagen de la ficha de CA-105 es el póster `pose1`;
  - la caché `exercise-images-v1` pasa a llamarse `exercise-media-img-v1`;
  - `fetch-exercise-images.ts` pasa a ser `fetch-exercise-media.ts`.
- La compilación de entrega depende de la red (`media:fetch`) y de dos commits fijos en GitHub. El sha256 impide que cambie el contenido; si un repo desaparece, se compila sin medios y quedan el mapa y los consejos.
- La app pesa unos 0,2 MB más en precache (la hoja y el manifiesto). Los medios, hasta 25 MB, se bajan solo bajo demanda.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| iOS: vídeo en PWA que se queda en el primer fotograma al reabrir (iOS 26) u otras regresiones de WebKit | No se usa `blob:`. La SW sirve con rangos (receta de Workbox). La prueba manual en iPhone incluye cerrar y reabrir. Si falla, la hoja cae a las poses: los dos fotogramas siempre existen (R1, R5) |
| El Chromium de Playwright no decodifica H.264 | El E2E comprueba caché, red y estados, no la decodificación. La decodificación se comprueba a mano (D9) |
| Alguien agrega la cabecera `x-bg-sw-store` o cambia la guarda, y la SW guarda clips sin tope | Prueba sobre `_headers`; comentario en `vite.config.ts`; revisión de `seguridad` |
| `cache.keys()` no respeta el orden de inserción en algún navegador | El desalojo deja de ser FIFO pero sigue respetando el tope en bytes. Con la biblioteca ≤ 25 MB no se llega a desalojar |
| Derechos de imagen de personas reales y procedencia de CC BY de origen YouTube (S2, S3) | EJ-L con revisión humana; preferir dominio público y clips ya revisados en Commons; retiro con `status: 'retired'` y poda al arrancar |
| Estilos mezclados (dibujos de Everkinetic, fotos del CDC, vídeo de gimnasio) | Un clip toma también sus poses (R5), así que cada ejercicio es coherente consigo mismo. El usuario revisa la muestra (PC-5) |
| Un clip no baja de 600 KB con calidad aceptable | Recortar duración o resolución; si no, el ejercicio queda solo con poses |
| Rangos en el host de producción (Cloudflare) no verificados | No se despliega hoy. Con el clip guardado, los rangos los resuelve la SW desde la caché; sin guardar, depende del host. Se comprueba antes de cualquier ✅producción |
| Un dispositivo sin conexión conserva un medio retirado | Igual que en el ADR 0014: se borra al arrancar la app actualizada y se informa a `legal` |
| La receta de `ffmpeg` da bytes distintos según su versión, así que otro mantenedor no reproduce los mismos archivos | El manifiesto fija los bytes publicados (commit + sha256). La receta y la versión quedan en el repo de medios para regenerar si hace falta, con un sha256 nuevo |

## Alternativas descartadas

- **Embed de YouTube o `youtube-nocookie`:** exige `frame-src` y Referer (choca con `no-referrer`), rompe NF-23, no funciona sin conexión y envía la IP a Google.
- **Enlace externo de texto:** pospuesto por decisión del usuario. La hoja admite agregarlo luego como un estado más.
- **URL `blob:` desde Cache API o IndexedDB** (D3-B): fallos conocidos en iOS e IndexedDB exigiría una versión nueva de Dexie.
- **`injectManifest` con un service worker propio:** daría control total, pero cambia el modo de la PWA (ADR 0006) y agrega módulos de Workbox como dependencias. `generateSW` alcanza.
- **Recomprimir en la CI o en cada compilación:** `ffmpeg` como herramienta de la CI, bytes no reproducibles entre versiones y un sha256 que no se puede fijar en el manifiesto.
- **Precachear todos los medios:** obliga a bajar unos 25 MB en cada instalación y actualización, contra «bajo demanda».
- **Servir medios desde la API o Postgres:** migración, ancho de banda de Render y endpoint con sesión, sin necesidad con licencias que permiten redistribuir.
- **WebM + MP4, GIF, WebP animado, AVIF o Lottie:** ver D5. Lottie, además, no tiene colección de ejercicios y agrega un reproductor.
- **Animación propia dibujada para los 264:** esfuerzo sin medir (C2 de la investigación) y fuera de la decisión del usuario.

## Revisar si

- `legal` no admite clips con personas reales o algún tipo de licencia: se quedan solo las poses;
- el usuario elige H2, o quiere el interruptor sincronizado entre dispositivos (exige migración: punto de control de esquema);
- la prueba en iPhone falla con la ruta de la SW;
- la biblioteca necesita pasar de 25 MB o de 30 clips;
- se decide curar enlaces externos (estado «Enlace externo» de la UX).

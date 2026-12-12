# 0014. Ficha visual: mapa muscular propio, consejos de técnica en `instructions` e imágenes de fase 2 como estáticos

- Estado: **Propuesto** (pendiente de ✅arquitectura). ✅requisitos dado por el usuario el 2026-12-12. La parte de **fase 2 (imágenes) es provisional**: queda sujeta al dictamen de `legal` (paso 9 del [tablero](../tareas/ficha-visual-ejercicios.md)), a la PARADA E y a su propia ✅arquitectura (PARADA F).
- Fecha: 2026-12-12
- Revisa: [ADR 0007](0007-catalogo-e-importador.md), en tres puntos: «Instrucciones (P-24)», «Fase 2 (P-25)» y la regla CAT-03. El resto del ADR 0007 sigue vigente.
- **Sin migración.** No cambia el esquema de PostgreSQL ni la versión de Dexie. No agrega dependencias.
- **Revisado por el [ADR 0015](0015-ver-ejecucion.md)** («Ver ejecución», propuesto el 2026-12-12), solo en la D5 (fase 2). Si se aprueba el 0015, cambian cinco cosas:
  - el manifiesto pasa a tener varios archivos por ejercicio y varias fuentes;
  - la ruta `/exercise-images/` pasa a ser `/exercise-media/`;
  - el esquema zod pasa a `packages/shared`;
  - el script se llama `fetch-exercise-media.ts` (`media:fetch`);
  - la imagen de la ficha (CA-105) pasa a ser el póster del botón.

  Los pasos 20 a 23 del tablero quedan absorbidos por los pasos EJ-* del 0015. El resto de este ADR no cambia.
- Entradas:
  - [requisitos de la ficha visual](../requisitos/ficha-visual-ejercicios.md), con las decisiones D-FV-01 a D-FV-16, HU-22 a HU-29, CA-86 a CA-110 y NF-17 a NF-24;
  - [investigación de licencias de imágenes](../investigacion/imagenes-ejercicios-licencias.md);
  - ADR [0006](0006-offline-first-y-sincronizacion.md), [0007](0007-catalogo-e-importador.md) y [0012](0012-repo-publico-gitflow-y-ci.md);
  - código leído el 2026-12-12: `packages/shared/src/{taxonomy.ts,schemas/catalog.ts}`, `apps/api/src/catalog-import/**`, `apps/api/src/modules/catalog/service.ts`, `apps/api/src/db/migrations/0001_init.sql`, `apps/web/src/local-db/catalog-db.ts`, `apps/web/src/api/client.ts`, `apps/web/vite.config.ts`, `apps/web/public/_headers`, `apps/web/src/features/catalog/{ExerciseDetailPage,BodyArt}.tsx`, `apps/web/src/features/account/CreditsPage.tsx` e `infra/scripts/check-repo-hygiene.sh`.

## Contexto

La ficha de un ejercicio muestra hoy una ilustración genérica por parte del cuerpo y los músculos como etiquetas. Si `instructions` trae algo, lo muestra como lista numerada, pero hoy está vacía en los 285 ejercicios. La feature agrega cuatro cosas:

- un mapa muscular propio con vista frontal y posterior;
- consejos de técnica en cuatro bloques;
- un informe automático de cobertura;
- en la fase 2, imágenes de Everkinetic.

Hechos del código que condicionan el diseño:

| Hecho | Fuente |
|---|---|
| `instructions text[] NOT NULL DEFAULT '{}' CHECK (cardinality(instructions) = 0 OR cardinality(instructions) >= 3)`. No hay restricción por elemento | `0001_init.sql:131` |
| El importador **no escribe `instructions`**: `CatalogCandidate`, `ExistingExercise`, `diff()` y los `INSERT`/`UPDATE` de `apply.ts` no la incluyen. `GET /catalog` sí la lee y la devuelve | `core/{types,plan,apply}.ts`, `modules/catalog/service.ts` |
| La web valida `GET /catalog` con `catalogResponseSchema`. Un cliente con el JS viejo valida con el esquema viejo (`0 o ≥ 3`) | `apps/web/src/api/client.ts:172` |
| Dexie guarda el objeto `CatalogExercise` completo. `instructions` no es un índice | `catalog-db.ts:18` |
| Una versión nueva del catálogo nace solo si `buildPlan` detecta cambios. Los dispositivos la descargan cuando `catalogVersion` sube (ADR 0006) | `core/apply.ts`, `core/plan.ts` |
| El precache de Workbox toma `**/*.{js,css,html,svg,png,woff2}` y no tiene caché en tiempo de ejecución | `vite.config.ts:59` |
| La CSP es `img-src 'self' data: blob:` y `default-src 'self'`, sin `unsafe-inline` | `public/_headers` |
| La higiene del repositorio solo admite en `catalog/` los archivos `own/*.csv` y `README.md` | `check-repo-hygiene.sh` |
| Primarios del CSV: 15 «sistema cardiovascular», 1 «columna torácica» y 1 «tobillo» (17 no dibujables); 3 «core» y 1 «cuerpo completo» se resaltan según D-FV-08; 8 primarios profundos según `regiones.md` de `ux` (manguito rotador 3, braquial 3, psoas 1, sóleo 1). `ux` clasifica el tibial anterior (1) como directo, aunque CA-88 lo nombraba entre los profundos | conteo propio sobre `catalog/own/nombres-ejercicios.csv`, 2026-12-12 |
| `ux` entregó el mapa: `docs/ux/mapa-muscular/{mapa-frontal.svg,mapa-posterior.svg,regiones.md}` (commit 316167f), con 16 regiones frontales y 14 posteriores (10 347 bytes entre los dos SVG). Cada región es un `<g data-region>`; el lado derecho es un espejo hecho con `<use href="#…">` interno. El dibujo trae `<style>` con clases, `<defs>`/`<pattern>` para el rayado del secundario, `<title>` e `id` con prefijo `f-` o `b-` | `.worktrees/ux-5/docs/ux/mapa-muscular/` |

El requisito decía «21 sin región evidente». Con D-FV-08, el core y el cuerpo completo sí se resaltan, así que **quedan 17 no dibujables y 268 con mapa resaltado**.

## Decisiones

Cada decisión indica las opciones (máximo dos), la elegida, el motivo y cómo se revierte.

### D1. Consejos de técnica en la columna `instructions` existente (confirma D-FV-06)

| Opción | A favor | En contra |
|---|---|---|
| **A. Tupla fija de 4 textos en `instructions text[]`, cargada desde `catalog/own/tecnica.csv` (elegida)** | El `CHECK` actual la admite (4 ≥ 3): no hay migración, ni punto de control de esquema, ni ✅producción para Neon. La versión de Dexie no cambia. Sincroniza con el mecanismo de `catalog_versions` que ya existe (CA-103). Los clientes con el JS viejo aceptan 4 elementos | El orden posicional es implícito: el significado de cada índice vive en `packages/shared` |
| B. Columna `technique jsonb` nueva (migración `0004`) | Campos con nombre en la base | Es un cambio de esquema: punto de control, `dba`, ✅producción en Neon y un campo nuevo en el contrato. No aporta nada que zod no valide ya |

**Por qué A:** es la opción más simple que cumple, y el esquema actual ya la admite. **El CHECK lo permite: no hace falta migración.** Endurecer el CHECK a `cardinality IN (0, 4)` sería un cambio de esquema sin beneficio real, porque zod ya valida en la importación. Queda descartado.

**Cómo se revierte:** `tecnica.csv` es la fuente de verdad. Pasar a la opción B consiste en una migración aditiva, en apuntar el importador a la columna nueva y en volver a importar. Para retirar los consejos basta con vaciar `tecnica.csv` (o marcar sus filas con `revisado=no`) e importar: `instructions` vuelve a `[]` y nace una versión nueva del catálogo.

#### Contrato de `catalog/own/tecnica.csv`

- UTF-8, separador `;`, sin comillas (es el mismo lector `parseDelimited`). Las líneas en blanco se saltan.
- Cabecera exacta: `nombre_en;posicion_inicial;ejecucion;errores_comunes;respiracion;revisado`. Si es distinta, falla el archivo completo (`CatalogFileError`).
- El archivo es opcional (`readOptionalCsv`). Si no existe, ningún ejercicio tiene consejos.
- Un texto **no puede contener `;` ni saltos de línea**: con ellos la fila queda con otro número de columnas y se rechaza.
- `nombre_en`: igual al de `nombres-ejercicios.csv` (se compara por `slugify`). Si no existe o está repetido, la fila se rechaza.
- `revisado`: `si` o `no`, obligatorio. Se normaliza, así que `sí` vale como `si`. Cualquier otro valor rechaza la fila.
- **Procedencia (CA-99):** todo lo que está en `catalog/own/` es propio, de la fuente `own` con licencia Apache-2.0. La procedencia la da el archivo, sin columna propia, y el informe la declara.

**Qué se publica:**

| Fila | Efecto |
|---|---|
| `revisado=si` y cumple CA-98 | `instructions = [posicion_inicial, ejecucion, errores_comunes, respiracion]` |
| `revisado=no` | No se publica: el ejercicio queda con `instructions = []`. Se valida igual, y si incumple CA-98 se informa como **advertencia** sin fallar, para orientar a quien redacta |
| `revisado=si` que incumple CA-98, `revisado` inválido, `nombre_en` desconocido o repetido, o número de columnas distinto | **Se rechaza la fila y también el ejercicio**, con el mismo patrón que `overrides.csv`. El ejercicio no se actualiza en la base (conserva lo que tenía), el retiro general se omite y `catalog:check` sale con código 1 (CAT-08) |

#### Límites de CA-98 en `packages/shared/src/technique.ts` (contrato exacto)

```ts
import { z } from 'zod';

/** Orden de la tupla en `instructions` (CA-97). El índice es el contrato. */
export const TECHNIQUE_SECTIONS = ['startPosition', 'execution', 'commonMistakes', 'breathing'] as const;
export type TechniqueSection = (typeof TECHNIQUE_SECTIONS)[number];

/** CA-98: valores de `pm`, recalibrables con la muestra de 10. */
export const TECHNIQUE_LIMITS = { sectionMaxChars: 200, totalMaxChars: 700, sentenceMaxWords: 20 } as const;

/** Tope en el contrato de red: holgado para recalibrar CA-98 sin que un cliente con JS viejo rechace el catálogo. */
export const INSTRUCTION_WIRE_MAX_CHARS = 1000;

/** Caracteres medidos por punto de código. */
export function charCount(text: string): number;               // Array.from(text).length
/** Frases: cortes tras . ! ? … seguidos de espacio. */
export function splitSentences(text: string): string[];        // text.trim().split(/(?<=[.!?…])\s+/u).filter(Boolean)
/** Palabras: tokens separados por espacio que contienen al menos una letra o un dígito. */
export function countWords(sentence: string): number;          // sentence.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w)).length

/** Una sección: 1..200 caracteres, sin caracteres de control, termina en . ! ? o …, y ninguna frase pasa de 20 palabras. */
export const techniqueSectionSchema: z.ZodType<string>;
/** Las 4 secciones, con un total de 700 caracteres como máximo. Es lo que valida el importador (estricto). */
export const techniqueTipsSchema: z.ZodType<[string, string, string, string]>;
export type TechniqueTips = z.infer<typeof techniqueTipsSchema>;

/** Contrato de red de `CatalogExercise.instructions` (tolerante): [] o 4 textos de 1..1000 caracteres. */
export const catalogInstructionsSchema: z.ZodType<[] | [string, string, string, string]>;

/** Para la UI: null si no hay consejos; si hay, las secciones con nombre. */
export function techniqueTipsOf(instructions: readonly string[]): Record<TechniqueSection, string> | null;
```

- `schemas/catalog.ts` cambia `instructions` a `catalogInstructionsSchema`. Lo que viaja por la red es `[]` o 4 textos. Se reemplaza la prueba que hoy acepta 3.
- El importador valida con `techniqueTipsSchema`, que es estricto. **La red tolera más que el importador a propósito:** si se recalibra CA-98, una PWA con JS viejo no rechaza el catálogo completo.
- La regla «termina en `.`, `!`, `?` o `…`» se agrega porque el corte en frases depende de esa puntuación. Si la muestra de 10 consejos la hace incómoda, se quita con un cambio de una línea.

#### Cambios en el importador (paso 11)

| Archivo | Cambio |
|---|---|
| `core/types.ts` | `CatalogCandidate.instructions: string[]`. El adaptador `own` lo inicia en `[]` |
| `core/technique.ts` (nuevo) | `TECHNIQUE_FILE = 'tecnica.csv'` y `TECHNIQUE_HEADER`. `applyTechnique(candidates, records, sourceFile)` devuelve `{ candidates, rejected: MapError[], warnings: MapError[], stats }` |
| `sources/index.ts` | `SourceConfig.techniquePath?: string`. Para `own` vale `'catalog/own/tecnica.csv'` |
| `core/pipeline.ts` | Orden: `read → map → overrides → technique → validate → replacements`. La técnica va después de los overrides porque el informe usa `isCore` |
| `core/validate.ts` | `catalogExerciseInput.instructions = z.union([z.tuple([]), techniqueTipsSchema])` |
| `core/plan.ts` | `ExistingExercise.instructions`. `diff()` agrega `'instructions'` (con `sameList`) |
| `core/apply.ts` | `loadExisting` selecciona `instructions`. El `INSERT` y el `UPDATE` la escriben |
| `catalog/README.md` | Formato de `tecnica.csv` |

`text_reviewed` (columna `revisado` de `overrides.csv`, que se refiere al **nombre**) y `revisado` de `tecnica.csv` (que se refiere a los **consejos**) son cosas distintas y no se mezclan.

### D2. Tabla músculo → región y vista en `packages/shared/src/muscle-map.ts`

| Opción | A favor | En contra |
|---|---|---|
| **A. Constante TypeScript `MUSCLE_MAP` tipada como `Record<Muscle, MuscleMapEntry>` y una función pura `exerciseMap()` (elegida)** | Un código nuevo en `taxonomy.ts` sin entrada **no compila** (CA-91 en `typecheck`), y además lo comprueba una prueba. Corre sin red para el catálogo y para los ejercicios propios (HU-29, CA-108). La usan la web y el informe de `catalog:check` sin duplicarla (NF-24) | Cambiar una región exige publicar la web. Es aceptable, porque las regiones son parte del dibujo y viajan con él |
| B. `catalog/own/mapa.csv` cargado por el importador y servido en `GET /catalog` | Se edita sin tocar código | Los ejercicios propios también lo necesitan sin red, así que habría que bajar una tabla aparte. Además, la tabla depende del SVG, que vive en la web. Exige un campo nuevo en el contrato y una regla de higiene |

**Por qué A:** el mapa es una propiedad del dibujo, que viaja en la web. Una sola tabla con tipo exhaustivo cumple CA-91 y NF-24 sin cambiar la API.

**Cómo se revierte:** es un archivo de datos puro. Moverlo o reemplazarlo no toca la base ni los datos de usuarios.

#### Contrato exacto

```ts
import type { Muscle } from './taxonomy.ts';

export const MAP_VIEWS = ['front', 'back'] as const;
export type MapView = (typeof MAP_VIEWS)[number];

/**
 * Regiones dibujadas en cada vista: copia literal de docs/ux/mapa-muscular/regiones.md (16 frontales, 14 posteriores).
 * En el SVG, cada región es un <g data-region="<id>"> que contiene los dos lados (el derecho como espejo).
 * Formato de id: ^[a-z]+(-[a-z]+)*$. Los ids son estables: no se renombran sin versionar la tabla.
 */
export const MAP_REGIONS = {
  front: ['trapezius-upper', 'deltoid-front', 'deltoid-side', 'pectoral-upper', 'pectoral-lower', 'biceps',
          'brachialis', 'brachioradialis', 'forearm-front', 'abs-upper', 'abs-lower', 'obliques', 'hip-front',
          'adductors', 'quadriceps', 'tibialis'],
  back:  ['trapezius-upper', 'trapezius-mid', 'deltoid-side', 'deltoid-rear', 'scapular-zone', 'triceps',
          'forearm-back', 'lats', 'lower-back', 'glute-medius', 'glutes', 'hamstrings', 'calves', 'soleus'],
} as const;
export type FrontRegion = (typeof MAP_REGIONS.front)[number];
export type BackRegion = (typeof MAP_REGIONS.back)[number];

/** systemic: no es un músculo (sistema cardiovascular). mobility: es movilidad articular (columna torácica, tobillo). */
export type NotDrawableReason = 'systemic' | 'mobility';

export type MuscleMapEntry =
  | { kind: 'regions'; front: readonly FrontRegion[]; back: readonly BackRegion[]; depth: 'surface' | 'deep' }
  | { kind: 'whole_figure' }
  | { kind: 'not_drawable'; reason: NotDrawableReason };

export const MUSCLE_MAP = { /* tabla de abajo */ } as const satisfies Record<Muscle, MuscleMapEntry>;

export type HighlightLevel = 'primary' | 'secondary';

export interface ExerciseMap {
  /** 'not_drawable' si el principal no es dibujable: no se resalta nada (CA-89). */
  mode: 'highlight' | 'not_drawable';
  /** Toda la figura resaltada con ese nivel (cuerpo completo). Una región explícita gana sobre este valor. */
  wholeFigure: HighlightLevel | null;
  front: Partial<Record<FrontRegion, HighlightLevel>>;
  back: Partial<Record<BackRegion, HighlightLevel>>;
  /** Músculos con depth 'deep', en orden y sin repetir: la leyenda los presenta como «zona aproximada» (CA-88). */
  deepMuscles: Muscle[];
  /** Músculos sin región, que se nombran solo en texto. */
  notDrawableMuscles: Muscle[];
}

/** Función pura y total: no lanza con ningún Muscle e ignora los repetidos. */
export function exerciseMap(primary: Muscle, secondary: readonly Muscle[]): ExerciseMap;
```

**Reglas de `exerciseMap`:**

1. Si el principal es `not_drawable`:
   - `mode = 'not_drawable'`, `front = back = {}` y `wholeFigure = null`;
   - `notDrawableMuscles` reúne el principal y los secundarios no dibujables;
   - `deepMuscles = []`;
   - los secundarios dibujables **no se resaltan** (CA-89) y el informe los señala para revisión.
2. Si no, `mode = 'highlight'`:
   - principal `whole_figure`: `wholeFigure = 'primary'`;
   - principal `regions`: cada una de sus regiones queda en `'primary'`.
3. Los secundarios se procesan en orden:
   - `not_drawable`: se agregan a `notDrawableMuscles`;
   - `whole_figure`: `wholeFigure ??= 'secondary'`;
   - `regions`: cada región queda en `'secondary'` solo si todavía no es `'primary'`.
4. Nivel efectivo de una región en la UI: `map[view][region] ?? map.wholeFigure ?? sin resaltar`.

**Tabla de los 34 códigos.** Es el contrato que `ux` rellena y `backend` implementa:

| # | Código | Tipo | Frontal | Posterior | Profundidad o motivo |
|---|---|---|---|---|---|
| 1 | `pectorals` | regions | pectoral-upper, pectoral-lower | | surface |
| 2 | `upper_pectorals` | regions | pectoral-upper | | surface |
| 3 | `lower_pectorals` | regions | pectoral-lower | | surface |
| 4 | `lats` | regions | | lats | surface |
| 5 | `traps` | regions | trapezius-upper | trapezius-upper, trapezius-mid | surface |
| 6 | `mid_traps` | regions | | trapezius-mid | surface |
| 7 | `spinal_erectors` | regions | | lower-back | surface |
| 8 | `thoracic_spine` | not_drawable | | | mobility |
| 9 | `deltoids` | regions | deltoid-front, deltoid-side | deltoid-side, deltoid-rear | surface |
| 10 | `front_delts` | regions | deltoid-front | | surface |
| 11 | `side_delts` | regions | deltoid-side | deltoid-side | surface |
| 12 | `rear_delts` | regions | | deltoid-rear | surface |
| 13 | `rotator_cuff` | regions | | scapular-zone | deep |
| 14 | `biceps` | regions | biceps | | surface |
| 15 | `triceps` | regions | | triceps | surface |
| 16 | `brachialis` | regions | brachialis | | deep |
| 17 | `brachioradialis` | regions | brachioradialis | | surface |
| 18 | `forearms` | regions | forearm-front, brachioradialis | forearm-back | surface |
| 19 | `quadriceps` | regions | quadriceps | | surface |
| 20 | `hamstrings` | regions | | hamstrings | surface |
| 21 | `glutes` | regions | | glutes, glute-medius | surface |
| 22 | `glute_medius` | regions | | glute-medius | surface |
| 23 | `adductors` | regions | adductors | | surface |
| 24 | `hip_flexors` | regions | hip-front | | deep |
| 25 | `calves` | regions | | calves | surface |
| 26 | `soleus` | regions | | soleus | deep |
| 27 | `tibialis_anterior` | regions | tibialis | | surface (`ux`: «directo». CA-88 lo nombraba entre los profundos; manda `regiones.md`) |
| 28 | `ankle` | not_drawable | | | mobility |
| 29 | `rectus_abdominis` | regions | abs-upper, abs-lower | | surface |
| 30 | `lower_abs` | regions | abs-lower | | surface |
| 31 | `obliques` | regions | obliques | | surface |
| 32 | `core` | regions | abs-upper, abs-lower, obliques | lower-back | surface (D-FV-08) |
| 33 | `full_body` | whole_figure | (todas) | (todas) | D-FV-08 |
| 34 | `cardiovascular` | not_drawable | | | systemic |

**Quién manda en qué:**

- En los **ids de región, la vista de cada uno, las regiones de cada código y su tipo** (`directo` → `surface`, `profundo` → `deep`, `cuerpo completo` → `whole_figure`, `no dibujable` → `not_drawable`), manda `docs/ux/mapa-muscular/regiones.md` (commit 316167f). Esta tabla es copia literal de esa: 26 directos, 4 profundos, 1 cuerpo completo y 3 no dibujables. Si `ux` cambia la suya, el paso 11 copia el cambio a `MAP_REGIONS` y a `MUSCLE_MAP`. `docs/ux/verificacion/mapa.mjs` ya cruza la tabla de `ux` con la taxonomía y con los SVG.
- En la **forma del contrato** (tipos, `exerciseMap` y sus reglas 1 a 4), mandan este ADR y CA-89. Un cambio en eso vuelve al `arquitecto`.
- **Diferencia con `regiones.md` que decide el usuario:**
  - la regla 5 de `ux` oculta las figuras solo si **la unión** de regiones queda vacía, así que con un principal no dibujable y secundarios dibujables mostraría esos secundarios;
  - CA-89 dice que, con un principal no dibujable, no se resalta ningún músculo; la regla 1 de este ADR sigue CA-89.
  - Mientras el usuario no decida otra cosa, manda CA-89. Con `mode = 'not_drawable'` no se dibujan las figuras: solo el texto y la lista. Coincide con la regla 5 de `ux` en el caso sin secundarios.

**Pruebas (paso 11, `muscle-map.test.ts`):**

- los 34 códigos de `MUSCLES` tienen entrada (CA-91);
- toda región de una entrada pertenece a `MAP_REGIONS` de su vista;
- una entrada `regions` tiene al menos una región;
- toda región de `MAP_REGIONS` la usa al menos un músculo (sin huérfanas);
- las reglas 1 a 4 se cumplen con casos de ejemplo: cardio con secundarios, core, cuerpo completo como principal y como secundario, secundario redundante y profundo;
- un ejercicio propio de prueba con cada código como principal no lanza (CA-92, parte de ejercicios propios).

### D3. Cómo llega el SVG a la ficha

| Opción | A favor | En contra |
|---|---|---|
| **A. Los dos SVG de `ux`, importados con `?raw` (Vite, sin dependencias) y convertidos en elementos React por un recorrido con lista blanca (elegida)** | El SVG de `ux` es la única fuente de la geometría y se puede retocar sin tocar componentes. Va dentro del JS del chunk de la ficha, así que **lo precachea** el patrón `**/*.js` actual (CA-96) sin cambiar `vite.config.ts`. Sin `innerHTML` ni `dangerouslySetInnerHTML`. Cada región se colorea con CSS por `data-state` | Unas 60 líneas propias de recorrido y validación, con pruebas |
| B. Pasar a mano cada vista a un componente TSX | Cero código de recorrido | El SVG de `ux` y el TSX se separan con el tiempo. Cada retoque del dibujo es un cambio de código hecho a mano |

**Por qué A:** cumple a la vez que haya una sola fuente, que funcione sin conexión, el tope de 40 KB y la ausencia de `innerHTML`, sin dependencias ni configuración nueva.

**Cómo se revierte:** se convierte cada SVG a TSX una vez, con los mismos `data-region`. `MUSCLE_MAP` y la CSS no cambian.

#### Contrato del SVG (ajustado al dibujo real de `ux`, commit 316167f; lo comprueba una prueba del paso 12)

- **Archivos de la app:** copias exactas de los de `ux`.

  | Origen (`ux`) | Destino en la app |
  |---|---|
  | `docs/ux/mapa-muscular/mapa-frontal.svg` | `apps/web/src/assets/muscle-map/front.svg` |
  | `docs/ux/mapa-muscular/mapa-posterior.svg` | `apps/web/src/assets/muscle-map/back.svg` |

  Una prueba compara los bytes de cada par: si se separan, la CI falla.
- **Peso:** `front.svg` + `back.svg` ≤ 40 960 bytes sin comprimir (NF-17), comprobado por una prueba. Hoy pesan 10 347 bytes.
- **Elementos permitidos:** `svg`, `title`, `style`, `defs`, `pattern`, `g`, `path`, `ellipse`, `circle`, `rect`, `polygon`, `polyline`, `line` y `use`.
- **`<style>` y `<title>` se leen, pero no se renderizan:**
  - un `<style>` en línea dentro del DOM lo bloquea la CSP actual (`default-src 'self'` sin `style-src 'unsafe-inline'`), y además usa `prefers-color-scheme` en lugar del tema elegido en la app (`data-theme`);
  - el paso 12 pasa sus reglas a `apps/web/src/styles/` con las mismas clases de `ux` (`mm`, `mm-f`, `mm-p`, `sf`, `so`, `b`, `r`, `ph`, `pl`), los mismos selectores `[data-state=primary|secondary]` y la regla `forced-colors`;
  - los valores `--mm-*` se fijan en `:root` y `[data-theme="light"]`. El `<style>` del archivo queda como referencia de diseño, y para ver el SVG suelto;
  - el `<title>` sobra, porque el SVG va con `aria-hidden`.
- **Atributos permitidos:**
  - `xmlns`, `viewBox`, `width`, `height` (en la raíz, el tamaño lo controla la CSS);
  - `class`;
  - `id`, que debe empezar por `f-` en `front.svg` y por `p-` en `back.svg` y ser único: las dos vistas conviven en el mismo documento;
  - `d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `x1`, `y1`, `x2`, `y2`, `points` y `transform`;
  - `patternUnits` y `patternTransform`;
  - `href`, solo de la forma `#<id>` y apuntando a un `id` del mismo archivo;
  - `data-region`, `aria-hidden` y `focusable`.
- **Prohibido** (el recorrido lanza un error):
  - `script`, `foreignObject`, `image` y `text`;
  - todo atributo `on*`, el atributo `style`, `xlink:href` y un `href` que no sea `#id` local;
  - `fill` y `stroke` como atributos (el color va por clase);
  - cualquier otro elemento o atributo que no esté en la lista.
- **Regiones:** cada región es un `<g class="r" data-region="<id>">`, que ya incluye los dos lados (el derecho como espejo con `<use>`). El componente pone `data-state` en ese `<g>`. Lo que no lleva `data-region` (silueta y contorno: `sf`, `so`, `b`) nunca se resalta.
- **Validación cruzada (prueba):** el conjunto de `data-region` de `front.svg` es igual a `MAP_REGIONS.front`, y lo mismo con `back`. No sobran ni faltan regiones.

#### Componente (paso 12)

- `features/catalog/muscle-map/svg-tree.ts`:
  - `parseSvgTree(raw)` usa `DOMParser` con `image/svg+xml`, una sola vez por vista (memoizado);
  - devuelve `{ tag, attrs, children }` y **lanza** si encuentra un elemento o atributo fuera de la lista blanca, lo que en la práctica es un fallo en la prueba y en el desarrollo;
  - `renderSvgTree(tree, levelOf)` crea elementos con `createElement` (React traduce `class` a `className`), omite `style` y `title`, y agrega `data-state="primary|secondary"` a los `<g data-region>` resaltados.
- `MuscleMap.tsx` recibe `{ primary, secondary }`, llama a `exerciseMap()` y muestra:
  - las dos vistas con su título visible (CA-86);
  - la leyenda;
  - la nota de zona aproximada para `deepMuscles` (CA-88);
  - el texto de no dibujable (CA-89). Con `mode = 'not_drawable'` no dibuja las figuras.
- **Accesibilidad:** los `<svg>` llevan `aria-hidden="true"` y `focusable="false"`. La fuente accesible única es la lista visible «Principal: …; Secundarios: …» con las etiquetas de `taxonomy.ts`. El patrón exacto (`figure`/`figcaption` o `aria-labelledby`) lo fijan `ux` y `accesibilidad` para cumplir CA-93.
- En la ficha, `MuscleMap` reemplaza a `<BodyArt size="large">` (D-FV-07). `BodyArt` sigue en las listas.
- `TechniqueTips.tsx` usa `techniqueTipsOf()`:
  - con consejos, muestra cuatro secciones y el aviso fijo (CA-97, CA-100);
  - sin consejos, muestra un mensaje sin títulos vacíos (CA-101);
  - en ejercicios propios no aparece (CA-108).

### D4. Informe de CA-92 dentro de `pnpm catalog:check`

| Opción | A favor | En contra |
|---|---|---|
| **A. Secciones nuevas en el `CheckResult`, la consola y el JSON del informe de `catalog:check` (elegida)** | La CI ya lo corre (ADR 0012). El informe también queda en `catalog_versions.report` al importar | `pipeline.ts` crece un poco |
| B. Comando aparte `catalog:map-report` | Separa responsabilidades | Es un comando más que nadie corre si no está en la CI |

**Por qué A:** reutiliza el flujo y la CI que ya existen. **Cómo se revierte:** se borran las secciones. No hay datos persistentes, salvo el JSON del informe.

#### Contrato

- **`core/pipeline.ts`:**
  - `RuleStatus` pasa a `'pass' | 'fail' | 'phase2' | 'info'`, y `RuleResult.id` agrega `'CA-91' | 'CA-92' | 'CA-102'`;
  - `ok` sigue siendo «ninguna regla en `fail`»;
  - se agrega `export const TECHNIQUE_REQUIRED_FOR_CORE = false`, que el paso 13 pasa a `true` al cargar los consejos revisados del núcleo.
- **`core/visual-report.ts` (nuevo):**

```ts
export type MapReviewReason =
  | 'primary_group_mismatch'          // grupo del principal ≠ parte del cuerpo (y la parte no es full_body); informativo
  | 'secondary_not_drawable'          // un secundario no tiene región
  | 'secondaries_hidden'              // principal no dibujable con secundarios dibujables (CA-89 los oculta)
  | 'secondary_redundant';            // todas las regiones del secundario ya son del principal

export interface MuscleMapReport {
  total: number;                      // candidatos válidos
  highlighted: number;                // mode 'highlight'
  notDrawable: number;                // mode 'not_drawable'
  withoutSecondaries: number;
  deepPrimary: number;
  review: { row: number; name: string; reasons: MapReviewReason[] }[];
}

export interface TechniqueReport {
  rowsRead: number;
  published: number;                  // revisado=si y válidas
  pendingReview: number;              // revisado=no
  draftWarnings: MapError[];          // revisado=no que incumplen CA-98
  core: { total: number; withTips: number; missing: string[] };   // nombres del núcleo sin consejos publicados
  coveragePct: number;                // published / total * 100, con 1 decimal
  provenance: 'own';                  // CA-99: todo sale de catalog/own (Apache-2.0)
}

export function buildMuscleMapReport(candidates: readonly CatalogCandidate[]): MuscleMapReport;
```

- **`CheckResult`** agrega `muscleMap: MuscleMapReport` y `technique: TechniqueReport`. `buildReport` los incluye en el JSON con esas mismas claves.

**Reglas nuevas:**

| Regla | Estado | Detalle |
|---|---|---|
| CA-91 | `fail` si algún código de `MUSCLES` no tiene entrada en `MUSCLE_MAP` (o una región no está en `MAP_REGIONS`). Si no, `pass` | «34 de 34 códigos con región o no dibujables» |
| CA-92 | `info`. Pasa a `fail` solo si `exerciseMap` lanza con algún ejercicio | «N con mapa resaltado, M no dibujables, K sin secundarios, P con principal profundo» |
| CA-102 | `info` mientras `TECHNIQUE_REQUIRED_FOR_CORE` sea `false`. Con `true`, `fail` si `core.missing` no está vacío | «núcleo X/Y con consejos; cobertura Z % de 285» |

**Consola** (las listas, con el mismo `list()` y tope de 60):

```text
Mapa muscular (CA-92): 285 ejercicios | con mapa resaltado 268 | no dibujables 17 | sin secundarios 285 | principal profundo 8
Revisar mapa (n):
  fila <n>: <nombre> (primary_group_mismatch)
Consejos (CA-102): publicados 0 | por revisar 0 | núcleo 0/0 | cobertura 0,0 % | procedencia: propia
Aviso: consejos sin revisar que no cumplen CA-98 (n): tecnica.csv fila <n> campo <columna>: <motivo>
```

Valores esperados con los datos del 2026-12-12 (sin `tecnica.csv` y con `overrides.csv` vacío): 268, 17, 285 y 8. Se recalcularon con la tabla de `regiones.md`: 4 códigos profundos; el tibial anterior es directo. Son la línea base de la prueba del paso 11.

### D5. Fase 2 (provisional, sujeta a `legal`): imágenes de Everkinetic como estáticos del mismo origen

> Nota (2026-12-12): el [ADR 0015](0015-ver-ejecucion.md), propuesto, revisa esta sección. Mantiene el principio (estáticos del mismo origen, commit fijo, sha256, aprobación de `legal`, sin tablas ni endpoint). Cambia el manifiesto, la ruta, las cachés y el lugar de la imagen en la ficha. Mientras no haya ✅arquitectura del 0015, este texto sigue siendo la referencia.

| Opción | A favor | En contra |
|---|---|---|
| **A. PNG originales descargados al compilar desde un commit fijo y con su sha256, servidos como estáticos del mismo origen, con un manifiesto versionado en la web y caché en tiempo de ejecución con límite (elegida, D-FV-10 y D-FV-12)** | **No hay tablas, ni endpoint, ni migración.** No pasa tráfico por Render. La CSP `img-src 'self'` no cambia. Las imágenes nunca entran al historial de git. La atribución viaja en el bundle y se ve sin conexión | La compilación de entrega necesita red. Un dispositivo que no actualiza la app conserva una imagen retirada hasta que actualiza |
| B. Imágenes en Postgres (`bytea`) servidas con sesión por `GET /api/catalog/images/:id` (plan del ADR 0007 para RepDB) | Se controla quién las ve | Era para una fuente **no redistribuible**. Con CC BY-SA no hace falta, y agrega una migración, ancho de banda de Render, respaldos más pesados y un endpoint |

**Por qué A:** con una licencia que permite redistribuir, lo más simple es tratarlas como un estático más. Por eso **ni la fase 1 ni la fase 2 crean tablas de imágenes**. Esto reemplaza el «la fase 2 las agrega con una migración aditiva» del ADR 0007.

**Cómo se revierte:**

1. Se borran el manifiesto, el script y la regla `runtimeCaching`.
2. Una versión de la app borra la caché `exercise-images-v1` al arrancar (`caches.delete`).
3. No hay datos de usuarios ni de la base que tocar.

**Lo que `legal` puede cambiar sin rehacer el diseño:**

- la versión de la licencia (3.0 o 4.0, supuesto S3);
- si se admite reescalar o convertir (supuesto S4);
- el texto de la atribución y su lugar.

#### Manifiesto (lo escribe `integraciones` en el paso 21)

- **Ruta:** `apps/web/src/assets/exercise-images/everkinetic.manifest.json`. Está versionado y se importa como JSON en el bundle. Va en la web y no en `catalog/`, porque la higiene solo admite `catalog/own/*.csv` y quien lo consume es la UI.
- **Esquema:** `apps/web/src/features/catalog/images/manifest.ts`. Lo usan el script y la UI. Va en zod y no en `packages/shared`, porque la API no lo usa.

```ts
const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
export const exerciseImageManifestSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    id: z.literal('everkinetic'),
    name: z.string().min(1),
    author: z.string().min(1),
    homepageUrl: z.url(),
    repoUrl: z.url(),
    commit: z.string().regex(/^[a-f0-9]{40}$/u),               // fijo
    licenseName: z.string().min(1),                             // p. ej. «CC BY-SA 3.0», según legal
    licenseUrl: z.url(),
    licenseFile: z.object({ path: z.string().min(1), sha256 }), // texto de licencia en ese commit
    versionConsulted: z.string().min(1),
    consultedAt: z.iso.date(),
    legalApproval: z.object({
      ref: z.string().regex(/^docs\/legal\/[^/]+\.md$/u),       // dictamen revisado por una persona
      approvedAt: z.iso.date(),
      humanReviewer: z.string().min(1),
    }),
  }),
  images: z.array(z.object({
    nameEn: z.string().min(1).max(80),                          // = CatalogExercise.nameEn (nombre_en no se edita, ADR 0007)
    upstreamPath: z.string().min(1),                            // ruta dentro del repositorio, en `commit`
    file: z.string().regex(/^[a-z0-9-]{2,100}\.[a-f0-9]{12}\.png$/u), // <slug>.<sha256[0:12]>.png
    sha256,
    bytes: z.number().int().positive().max(102_400),            // NF-22
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string().min(1).max(160),                            // es-CL: ejercicio y qué muestra (CA-105)
    author: z.string().min(1),
    licenseName: z.string().min(1),
    licenseUrl: z.url(),
    changes: z.string().min(1),                                 // «Sin cambios» o lo que admita legal
    status: z.enum(['active', 'retired']),
    retiredReason: z.string().min(1).optional(),                // obligatorio si status = retired
  })),
});
```

Validaciones adicionales del script, que rechazan la carga (CA-106):

- `nameEn` repetido entre las imágenes activas;
- un `nameEn` que no está en `catalog/own/nombres-ejercicios.csv`;
- `file` cuyo hash no coincide con el `sha256`;
- `retired` sin motivo.

**Solo PNG**, sin SVG de terceros: así no se sirve contenido activo y el peso es predecible. Si una imagen pasa de 100 KB, queda fuera, salvo que `legal` admita reescalarla.

#### Descarga al compilar (script del paso 21; CI del paso 22)

- **Script:** `apps/web/scripts/fetch-exercise-images.ts` (Node 24, sin dependencias). Comando de la raíz: `pnpm images:fetch`. Con `--check` solo valida el manifiesto y el CSV, sin red, y lo corre el job `check` de la CI.
- **Descarga:**
  - solo de `https://raw.githubusercontent.com/everkinetic/data/<commit>/<upstreamPath>`, con un host permitido fijo, `redirect: 'error'`, tiempo de espera y corte al pasar de 102 400 bytes;
  - comprueba el `sha256`, escribe de forma atómica en `apps/web/public/exercise-images/<file>` y borra de esa carpeta lo que no está activo;
  - también verifica `licenseFile`;
  - si algo no coincide, termina con código 1.
- **`vite build` no usa la red.** Sin imágenes descargadas, la ficha muestra el mapa (CA-107). El pipeline de entrega (`devops`) corre `pnpm images:fetch` antes de `pnpm build`.
- **Ignorado por git:** `apps/web/public/exercise-images/` va en `.gitignore`, y `check-repo-hygiene.sh` rechaza cualquier archivo bajo esa ruta.

#### Servicio, caché y CSP

| Pieza | Valor |
|---|---|
| URL | `/exercise-images/<file>` (mismo origen; NF-23) |
| `public/_headers` | Agregar `/exercise-images/*` con `Cache-Control: public, max-age=31536000, immutable` (el nombre lleva el hash). **La CSP no cambia** (`img-src 'self' data: blob:`) |
| Precache | `workbox.globIgnores: ['**/exercise-images/**']`, porque si no el patrón `png` las precachearía |
| Caché en ejecución | `workbox.runtimeCaching`: `urlPattern: /\/exercise-images\/[a-z0-9-]+\.[a-f0-9]{12}\.png$/u`, `handler: 'CacheFirst'`, `cacheName: 'exercise-images-v1'`, `expiration: { maxEntries: 120, maxAgeSeconds: 15_552_000 /* 180 días */, purgeOnQuotaError: true }`, `cacheableResponse: { statuses: [200] }` |
| Límite | 120 × 100 KB ≈ 12 MB como máximo, bajo los 100 MB de NF-04. Cuando se llena, se descarta primero la imagen pedida hace más tiempo ([workbox-expiration](https://developer.chrome.com/docs/workbox/modules/workbox-expiration): «the entry least-recently requested will be removed from the cache first»). `maxEntries` se puede bajar en la compilación con `BG_IMAGE_CACHE_MAX_ENTRIES`, para la prueba de CA-107 |
| UI | `<img src alt width height loading="lazy" decoding="async">`. Con `onError` se oculta la imagen y queda el mapa, sin mensaje (CA-107). La atribución (autor, licencia, enlace y cambios) sale del manifiesto incluido en el bundle y acompaña a la imagen. En Créditos, la fuente aparece siempre, también sin conexión (CA-105, CA-110) |

#### Retiro de una imagen

1. En el manifiesto, la imagen pasa a `status: 'retired'` con `retiredReason` (PR). La entrada no se borra, para que quede registro.
2. La siguiente compilación no la descarga, y el script borra el archivo. La UI deja de referenciarla porque solo usa las activas.
3. Al arrancar, la app ejecuta `pruneExerciseImageCache(activeFiles)` (`apps/web/src/pwa/`), que borra de `exercise-images-v1` toda entrada que no esté activa.
4. Se quita de `NOTICE.md` si ya no queda ninguna imagen de esa fuente. **No hay que limpiar el historial de git**, porque las imágenes nunca se versionaron.
5. Si es urgente (un reclamo), se hace lo mismo y además se despliega, lo que requiere ✅producción. Un dispositivo sin conexión conserva la copia hasta que actualiza la app. Es un límite que hay que aceptar, y se informa a `legal`.

## Zonas de escritura y secuencia

| Paso (tablero) | Agente | Zona de escritura | No toca |
|---|---|---|---|
| **11a** (primer commit del paso 11) | `backend` | `packages/shared/src/{muscle-map.ts,muscle-map.test.ts,technique.ts,technique.test.ts,index.ts}` y `packages/shared/src/schemas/{catalog.ts,catalog.test.ts}` | `apps/web/**` |
| **11b** | `backend` | `apps/api/src/catalog-import/**`, `apps/api/test/catalog*.int.test.ts`, `catalog/own/{overrides.csv,tecnica.csv}` y `catalog/README.md` (en `apps/api/src/modules/catalog/**` no se espera ningún cambio) | `apps/web/**`, el esquema SQL y las migraciones |
| **12** | `frontend` | `apps/web/src/features/catalog/**` (incluida la carpeta nueva `muscle-map/`), `apps/web/src/features/account/CreditsPage.tsx`, `apps/web/src/assets/muscle-map/**`, `apps/web/src/i18n/es-CL.ts`, `apps/web/src/styles/**` y `apps/web/src/api/mock/catalog-fixture.ts` | `packages/shared/**`, `vite.config.ts`, `public/_headers` y `catalog/**` |
| 13 | `backend` | `catalog/own/tecnica.csv` (consejos revisados) y `TECHNIQUE_REQUIRED_FOR_CORE` en `core/pipeline.ts` | igual que 11b |
| 21 (fase 2) | `integraciones` | `apps/web/scripts/fetch-exercise-images.ts` (+ prueba), `apps/web/src/assets/exercise-images/everkinetic.manifest.json` y `apps/web/src/features/catalog/images/manifest.ts` (+ prueba) | el resto de `apps/web/src` |
| 22 (fase 2) | `devops` | `.gitignore`, `infra/scripts/check-repo-hygiene.sh`, `.github/workflows/ci.yml`, el script `images:fetch` del `package.json` de la raíz y `apps/web/public/_headers` (solo `Cache-Control` de `/exercise-images/*`) | la CSP |
| 23 (fase 2) | `frontend` | `apps/web/vite.config.ts` (`globIgnores`, `runtimeCaching`), `apps/web/src/pwa/**` (`pruneExerciseImageCache`) y `apps/web/src/features/catalog/**`, **salvo** `images/manifest.ts` | el manifiesto y el script |

**Secuencia sin conflictos:**

1. **11a va primero y es corto:** son los contratos de `shared`.
2. Después corren en paralelo **11b** (importador) y **12** (web). La rama de 12 parte del commit de 11a, o de `develop` si 11a ya está fusionado. 12 también necesita el SVG del paso 5 y los textos del paso 6.
3. Fusión: 11 antes que 12. Las zonas son disjuntas, así que no hay conflictos de texto.
4. Si 12 necesita cambiar un contrato de `shared`, lo pide en Pendientes al paso 11 y **no lo edita**.
5. 11b no cambia ningún archivo de la web. Si cambia el tipo de `instructions` (tupla), la web debe seguir compilando sin cambios: el paso 11 lo verifica con `pnpm typecheck` en todo el repositorio.
6. 13 va después de 11, porque los dos escriben en `catalog/own/`.
7. Fase 2: 21 → 22 ∥ 23. 22 y 23 parten de 21 por el manifiesto. Las zonas de 22 y 23 son disjuntas: `vite.config.ts` es de 23 y `_headers` de 22.

**Verificación por paso:**

| Paso | Terminado cuando | Comando |
|---|---|---|
| 11a | Pruebas de `muscle-map` y `technique` en verde; `catalogExerciseSchema` acepta `[]` y 4 textos y rechaza 3 | `pnpm --filter @app/shared test && pnpm typecheck` |
| 11b | `catalog:check` muestra la línea base (268, 17, 285, 8) y las reglas CA-91, CA-92 y CA-102. Una fila de `tecnica.csv` con `revisado=si` válida llega a `instructions` y crea una versión nueva; repetir la carga no la cambia; una fila inválida rechaza el ejercicio; los datos de usuarios no cambian (CA-103, CAT-07) | `pnpm catalog:check && pnpm --filter @app/api test && pnpm --filter @app/api test:int -- catalog` |
| 12 | El SVG cumple la lista blanca, pesa 40 960 bytes o menos y sus regiones coinciden con `MAP_REGIONS`; las dos copias son iguales; la ficha muestra el mapa, la lista y los consejos o su estado vacío; no hay `dangerouslySetInnerHTML` | `pnpm --filter @app/web test && pnpm --filter @app/web build` y `grep -rn dangerouslySetInnerHTML apps/web/src` (sin resultados) |

## Consecuencias

- Fase 1: no hay migración, endpoint, dependencias nuevas, cambio de versión de Dexie ni cambio en la CSP.
- La ficha pesa unos 40 KB más en el JS de su chunk, que se precachea. Los consejos suman 200 KB como máximo a la descarga del catálogo (NF-17).
- CAT-03 pasa a medirse como «100 % con mapa o con texto de no dibujable». La regla CAT-03 del informe deja de decir «ilustración genérica» y remite a CA-92. Ese ajuste de texto en `pipeline.ts` lo hace el paso 11.
- En el contrato, `CatalogExercise.instructions` pasa de «ninguna o ≥ 3» a «`[]` o `[posición inicial, ejecución, errores comunes, respiración]`». Es compatible con los clientes existentes.
- En la fase 2, la compilación de entrega depende de la red (`images:fetch`) y de que el commit fijado siga disponible en GitHub. El sha256 impide que cambie el contenido. Si el repositorio desaparece, se hace la compilación sin imágenes y queda el mapa.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `ux` cambia ids o vistas de región después del 316167f | `regiones.md` manda. El paso 11 copia el cambio a `MAP_REGIONS`. Una prueba de la web compara el SVG con `MAP_REGIONS` en los dos sentidos |
| Las reglas CSS del `<style>` del SVG y su copia en `apps/web/src/styles/` se separan | El SVG de la app no aplica su `<style>` (la CSP lo bloquea), así que solo vale la copia. `ux` cambia los estilos en la copia de la app a través del paso de `frontend` |
| El SVG supera los 40 KB | La prueba falla; `ux` simplifica la geometría |
| CA-98 se recalibra después de publicar | La red tolera hasta 1000 caracteres, así que los clientes viejos no rechazan el catálogo. El importador aplica el valor nuevo |
| Un error en un consejo revisado deja de actualizar ese ejercicio y frena el retiro general | Es intencional, como en los overrides. `catalog:check` falla en la CI antes de fusionar |
| Las regiones aproximadas de los músculos profundos se leen como si fueran exactas | `deepMuscles` y la leyenda «zona aproximada» (CA-88) |
| Fase 2: el dictamen de `legal` no admite reescalar y hay PNG de más de 100 KB | Esas imágenes quedan fuera y la ficha muestra el mapa (D-FV-11) |
| Fase 2: una imagen retirada sigue en dispositivos sin conexión | Se borra de la caché al arrancar la app actualizada. Se informa a `legal` |

## Revisar si

- `legal` dictamina algo incompatible con la fase 2 (por ejemplo, que la atribución deba ir incrustada en la imagen);
- se agrega un código de músculo a la taxonomía;
- se decide que los consejos sean editables;
- aparece una fuente de imágenes no redistribuible (en ese caso vuelve la opción B de D5).

# 0016. Animaciones de ejecución propias por patrón de movimiento: figura vectorial con rig 2D, motor SVG y datos JSON en la web

- Estado: **Aceptado** (2026-12-25). Aprobado por el usuario (✅arquitectura): «pasa la arquitectura a lo que recomiendas», transmitido por la sesión principal.
- Fecha: 2026-12-12
- Revisa: el **[ADR 0015](0015-ver-ejecucion.md)** en tres puntos:
  - la fuente principal de la hoja «Cómo se hace» pasa a ser la animación propia; las poses y los clips quedan como reserva (D4);
  - la tabla de visibilidad de su D8 gana la fila «con animación propia»;
  - se agregan las claves de crédito propio que el 0015 excluía (`execution.credit.own` o `execution.credit.ai`, según `legal`).

  También toca el ADR 0014 en un punto: el mapa muscular gana una variante compacta en la hoja, sincronizada por fase. La tabla `MUSCLE_MAP` y sus reglas no cambian. El resto de los ADR 0014 y 0015 sigue vigente.
- **Sin migración.** No cambian el esquema de PostgreSQL, la API, la versión de Dexie, la CSP, `vite.config.ts` ni el service worker. **No se agregan dependencias npm.**
- Decisión del usuario (2026-12-12, transmitida por la sesión principal, no por archivos). Prioridad máxima:
  - animaciones de ejecución **propias**: una figura estilizada vectorial que pasa entre poses clave por articulación, con equipo simple (barra, mancuerna, banco, polea, máquina);
  - organizadas **por patrón de movimiento** (unas 25 a 30 plantillas con variaciones de equipo) y sincronizadas con el mapa de músculos;
  - sin conexión, de 1 a 3 KB por animación, con pausa, respeto de `prefers-reduced-motion` y descripción textual;
  - solo ejercicios de musculatura: 264 elegibles; cardio, estiramientos y movilidad quedan fuera;
  - sin IA generativa de imágenes y sin calcar material de terceros;
  - deben convivir con las poses y los clips del ADR 0015.
- Entradas:
  - ADR [0014](0014-ficha-visual-mapa-consejos-imagenes.md) (D2 y D3: mapa muscular) y [0015](0015-ver-ejecucion.md) (D1, D5, D6 y D8);
  - [UX de «Ver ejecución»](../ux/ejecucion.md) (§3, §5, §8 y §12) y [regiones del mapa](../ux/mapa-muscular/regiones.md);
  - [dictamen de `legal` sobre «Ver ejecución»](../legal/ejecucion.md) (§4.1 `execution.credit.ai`, §6 responsabilidad y revisión técnica, §7 y D-EJ-L09);
  - código leído el 2026-12-12:
    - `packages/shared/src/{exercise-media.ts,muscle-map.ts,taxonomy.ts,index.ts}` en `develop` (e4e8c40);
    - `apps/web/src/features/execution/**`, `apps/web/src/features/catalog/muscle-map/MuscleMap.tsx`, `apps/web/vite.config.ts` y `apps/web/src/i18n/es-CL.ts` en `feature/ejecucion-web` (f1aafbe, PR #45, sin fusionar);
    - `catalog/own/*.csv`, `catalog/README.md`, `infra/scripts/check-repo-hygiene.sh` y `package.json` de la raíz y de `apps/web`.

## Contexto

| Hecho | Fuente |
|---|---|
| La hoja «Cómo se hace» ya existe en la rama del PR #45: `ExecutionPlayer` elige entre `ClipPlayer` y `PoseViewer`. Los controles (`PlayerControls`, `ReducedControls`) y `useReducedMotion` son reutilizables. `ReducedControls` solo admite las posiciones 1 y 2 | `features/execution/*.tsx` (f1aafbe) |
| `availability.ts` decide la visibilidad con `isDemoEligible`, `executionMediaOf` y `techniqueTipsOf`. El crédito sale de `credit.ts` | `features/execution/{availability,credit}.ts` |
| El manifiesto de medios se carga con `import.meta.glob` diferido y es opcional; se valida en el cliente y, si es inválido, queda vacío | `features/execution/manifest.ts` |
| El precache de Workbox toma `**/*.{js,css,html,svg,png,woff2}` e ignora `**/exercise-media/**`. Un JSON importado desde `src/` termina dentro de un chunk JS y **se precachea sin tocar la configuración** | `apps/web/vite.config.ts` |
| CSP `default-src 'self'` sin `style-src 'unsafe-inline'`: un `<style>` en línea queda bloqueado. Los atributos SVG (`x1`, `transform`) y el CSSOM (`el.style.x = …`) no están sujetos a esa directiva | `public/_headers`; ADR 0014 D3 |
| El mapa muscular se renderiza desde los SVG de `ux` con `parseSvgTree` y `renderSvgTree`. Cada región es un `<g data-region>` con `data-state` | `features/catalog/muscle-map/{MuscleMap.tsx,svg-tree.ts}` |
| `catalog/` solo admite `own/*.csv` y `README.md`, y es la entrada del importador | `check-repo-hygiene.sh`, `catalog/README.md` |
| La web no tiene `fast-check`, `@axe-core/playwright` ni una biblioteca de animación. Tiene Vitest con jsdom, Testing Library y Playwright (solo Chromium) | `apps/web/package.json` |
| Catálogo: 285 filas y **264 elegibles** según `isDemoEligible`. Entre ellas están `Child's pose` y `Cat-cow`, que son estiramiento y movilidad aunque la regla las deje pasar (ver PC-6). Hay 58 elegibles en el núcleo | `nombres-ejercicios.csv`, `overrides.csv` (conteo con un script propio, 2026-12-12) |
| `legal`, §4.1: si se usa una animación hecha por un agente, el crédito debe decirlo: «Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.» (`execution.credit.ai`). D-EJ-L09 («sin interpolación») se refiere a las poses de Everkinetic, porque interpolarlas sería adaptarlas. **No aplica a una animación propia** | `docs/legal/ejecucion.md` |

## Decisiones

Cada decisión trae como máximo dos opciones, la elegida, el motivo y cómo se revierte. Las demás alternativas están en [Alternativas descartadas](#alternativas-descartadas).

### D1. Formato de una animación: rig 2D con ángulos anatómicos por fotograma clave, en capas patrón → montaje → ejercicio

| Opción | A favor | En contra |
|---|---|---|
| **A. Esqueleto 2D fijo (`ANIMATION_RIG`) con 21 canales: posición y giro de la raíz y ángulos anatómicos en grados (flexión +). Fotogramas clave parciales con arrastre, tramos con duración, *easing* y fase. El patrón define el movimiento; el montaje (equipo y posición) y el ejercicio solo agregan capas (elegida)** | Lo pueden escribir y revisar personas: «rodilla 95» se entiende y se compara con un rango articular. Los rangos sirven de prueba automática. Un patrón de unos 1,5 KB más unos 150 B por ejercicio cumple «1 a 3 KB por animación». La geometría (largos) es una sola para todas las animaciones | Movimientos fuera del plano (rotaciones, aperturas) solo se aproximan. El autor ajusta a mano los contactos (pies en el suelo) |
| B. Trazos SVG por fotograma (*morphing* de `path`) | Libertad de dibujo total | Cada ejercicio se dibuja aparte: no hay plantillas. Pesa unas 5 a 10 veces más. No se pueden comprobar rangos ni contactos, y la sincronización por fase queda a mano |

**Por qué A:** es lo único que hace posible «por patrón con variaciones de equipo» y que las propiedades se puedan probar. **Cómo se revierte:** son datos y funciones puras nuevas. Se borran los archivos y la hoja vuelve a las poses y clips del ADR 0015 (D4).

#### Convenciones del rig

- **Escenario:**
  - `viewBox="0 0 160 100"` (16:10, el marco del escenario de la UX), con `y` hacia abajo y suelo en `y = 94`;
  - la figura de pie mide 75 unidades;
  - **vista lateral (`side`):** la figura mira hacia `+x` y la cámara ve su lado **izquierdo**: `L` es el lado cercano y `R` el lejano, que se dibuja detrás y con otro tono;
  - **vista frontal (`front`):** la figura mira a la cámara, así que su izquierda (`L`) queda a la derecha de la pantalla;
  - la vista cenital de los ejercicios tumbados (aperturas en banco) se dibuja como `front` con `rootRot`.
- **Pose de reposo (todos los canales en 0, raíz en `REST_ROOT`):**
  - de pie y erguido, brazos colgando y pies planos;
  - en lateral, el pie apunta a `+x`;
  - en frontal, el pie es un trazo corto hacia afuera.
- **Cadena de articulaciones:**
  - raíz (cadera, centro de la pelvis) → `spine` (zona lumbar) → `chest` (tórax) → `neck` (cabeza);
  - desde el tórax: `clav` (desplaza el hombro) → `shoulder` → `elbow` → `wrist`;
  - desde la raíz: `hip` → `knee` → `ankle`.
- **Ángulo en pantalla de un segmento:** dirección de reposo rotada por la suma de `signo × ángulo` de toda su cadena, más `rootRot`. `rotate(+)` es horario, igual que en SVG.

**Signos (son el contrato; los comprueba el *golden* de D6):**

| Canal | Lateral: significado de + | Lateral: signo en pantalla | Frontal: significado de + | Frontal: signo en pantalla |
|---|---|---|---|---|
| `rootRot` | Todo el cuerpo se inclina hacia delante (90 = plancha boca abajo; −90 = tumbado boca arriba) | +1 | El cuerpo se inclina hacia su izquierda | +1 |
| `spine`, `chest`, `neck` | Flexión (hacia delante) | +1 | Flexión lateral hacia su izquierda | +1 |
| `twist` | Se ignora | - | Rotación axial del tronco: el ancho de hombros se multiplica por `cos(twist)` | - |
| `clavL/R` | Protracción: el hombro avanza `0,15 × grados` unidades | - | Elevación: el hombro sube `0,15 × grados` unidades | - |
| `shoulder` | Flexión (brazo adelante y arriba) | −1 | Abducción | L −1, R +1 |
| `elbow`, `wrist` | Flexión | −1 | Giro en el mismo sentido que la abducción de ese lado | L −1, R +1 |
| `hip` | Flexión (muslo adelante) | −1 | Abducción | L −1, R +1 |
| `knee` | Flexión (pierna atrás) | +1 | Giro en el mismo sentido que la abducción de ese lado | L −1, R +1 |
| `ankle` | Dorsiflexión (punta arriba) | −1 | Inversión | L −1, R +1 |

#### Contrato exacto (`packages/shared/src/exercise-animation.ts`, archivo nuevo)

```ts
import { z } from 'zod';

export const ANIMATION_VIEWS = ['side', 'front'] as const;
export type AnimationView = (typeof ANIMATION_VIEWS)[number];

/** Canales de una pose: rootX/rootY en unidades del escenario; el resto, ángulos anatómicos en grados (tabla de signos). */
export const ANIMATION_CHANNELS = [
  'rootX', 'rootY', 'rootRot', 'spine', 'chest', 'neck', 'twist',
  'clavL', 'shoulderL', 'elbowL', 'wristL', 'clavR', 'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR',
] as const;
export type AnimationChannel = (typeof ANIMATION_CHANNELS)[number];
export type Pose = Record<AnimationChannel, number>;
export type PartialPose = Partial<Pose>;

export const STAGE = { width: 160, height: 100, floorY: 94, margin: 2 } as const;
/** Largos en unidades del escenario. Es geometría del esqueleto (contrato de datos), no del dibujo: el trazo, el color y la cabeza los pone la web. */
export const ANIMATION_RIG = {
  headRadius: 5, neck: 3, chest: 13, spine: 10, upperArm: 14, forearm: 12, hand: 4,
  thigh: 19, shin: 18, foot: 7, ankleHeight: 2, shoulderHalfWidth: 8, hipHalfWidth: 4.5, clavShiftPerDeg: 0.15,
} as const;
/** Raíz de la pose de reposo: el tobillo queda en floorY - ankleHeight. */
export const REST_ROOT = { x: 80, y: 55 } as const;

type Range = readonly [min: number, max: number];
/** Orientativos (rangos activos habituales). Atrapan errores de datos; no validan técnica. */
export const JOINT_LIMITS: Record<AnimationView, Record<Exclude<AnimationChannel, 'rootX' | 'rootY'>, Range>> = {
  side: {
    rootRot: [-180, 180], spine: [-30, 60], chest: [-25, 45], neck: [-45, 60], twist: [-60, 60],
    clavL: [-20, 20], clavR: [-20, 20], shoulderL: [-60, 185], shoulderR: [-60, 185],
    elbowL: [0, 150], elbowR: [0, 150], wristL: [-70, 80], wristR: [-70, 80],
    hipL: [-30, 135], hipR: [-30, 135], kneeL: [0, 155], kneeR: [0, 155], ankleL: [-50, 30], ankleR: [-50, 30],
  },
  front: {
    rootRot: [-180, 180], spine: [-35, 35], chest: [-30, 30], neck: [-40, 40], twist: [-60, 60],
    clavL: [-10, 30], clavR: [-10, 30], shoulderL: [-45, 185], shoulderR: [-45, 185],
    elbowL: [-150, 150], elbowR: [-150, 150], wristL: [-45, 45], wristR: [-45, 45],
    hipL: [-30, 70], hipR: [-30, 70], kneeL: [-150, 150], kneeR: [-150, 150], ankleL: [-30, 30], ankleR: [-30, 30],
  },
};

/** Puntos del cuerpo que pueden anclarse, sostener equipo o tener contacto. hands/knees/ankles/toes = punto medio. */
export const EFFECTORS = [
  'root', 'head', 'chestTop', 'handL', 'handR', 'hands', 'kneeL', 'kneeR', 'knees',
  'ankleL', 'ankleR', 'ankles', 'toeL', 'toeR', 'toes',
] as const;
export type Effector = (typeof EFFECTORS)[number];

export const EASINGS = ['linear', 'ease-in-out', 'ease-in', 'ease-out'] as const; // cuadráticas, sin rebote
/** concentric/isometric resaltan fuerte el mapa; eccentric/rest, normal (D2). */
export const ANIMATION_PHASES = ['concentric', 'eccentric', 'isometric', 'rest'] as const;
export type AnimationPhase = (typeof ANIMATION_PHASES)[number];

export const ANIMATION_LIMITS = {
  keyframesMin: 2, keyframesMax: 8, selectorMax: 4,
  segmentMinMs: 300, segmentMaxMs: 2_500, holdMaxMs: 1_500,
  cycleMinMs: 1_500, cycleMaxMs: 6_000,        // a 1×, después de aplicar tempo
  tempoMin: 0.75, tempoMax: 1.5,
  propsMax: 8, exercisesPerPatternMax: 25, patternsMax: 32,
  contactTolerance: 1.5,                        // unidades del escenario
  resolvedMaxBytes: 3_072,                      // JSON minificado de una animación resuelta (D1 del usuario: 1 a 3 KB)
  patternFileMaxBytes: 10_240,                  // archivo de patrón con todos sus ejercicios
  libraryMaxBytes: 163_840,                     // suma de los archivos de patrón
} as const;

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/u).max(40);
const num = z.number().finite();
const partialPoseSchema = z.partialRecord(z.enum(ANIMATION_CHANNELS), num);
const point = z.object({ x: num.min(0).max(STAGE.width), y: num.min(0).max(STAGE.height) });
const angle = num.min(-180).max(180);
/** Descripción textual (alternativa de la animación): 20..240 caracteres, termina en punto, sin «;» ni saltos de línea. */
export const animationAltSchema = z.string().min(20).max(240).regex(/^[^;\n]+\.$/u);

export const HELD_PROPS = ['barbell', 'ezbar', 'trapbar', 'dumbbell', 'kettlebell', 'plate', 'medball', 'handle', 'rope'] as const;
export const animationPropSchema = z.union([
  z.object({ kind: z.literal('bench'), at: point, length: num.min(10).max(60), angle }),           // tabla con patas
  z.object({ kind: z.literal('box'), at: point, w: num.min(4).max(60), h: num.min(4).max(40) }),
  z.object({ kind: z.literal('pad'), at: point, w: num.min(2).max(40), h: num.min(2).max(40), angle }), // asiento, respaldo, rodillo
  z.object({ kind: z.literal('bar'), at: point }),                                                  // barra fija o paralela
  z.object({ kind: z.literal('rails'), x: num.min(0).max(STAGE.width), top: num.min(0), bottom: num.max(STAGE.height) }), // Smith o rack
  z.object({ kind: z.literal('ball'), at: point, r: num.min(4).max(16) }),
  z.object({ kind: z.literal('pulley'), id, at: point }),
  z.object({ kind: z.enum(HELD_PROPS), at: z.enum(EFFECTORS) }),                                    // se mueve con el efector
  z.object({ kind: z.literal('cable'), from: id, to: z.enum(EFFECTORS) }),                          // from = id de una polea
  z.object({ kind: z.literal('band'), from: point, to: z.enum(EFFECTORS) }),
  z.object({ kind: z.literal('lever'), pivot: point, to: z.enum(EFFECTORS) }),                      // brazo de máquina, landmine
]);
export type AnimationProp = z.infer<typeof animationPropSchema>;

export const keyframeSchema = z.object({
  pose: partialPoseSchema,                                   // canales que cambian respecto del fotograma anterior (el 0, respecto de base)
  holdMs: z.number().int().min(0).max(ANIMATION_LIMITS.holdMaxMs).optional(),          // por defecto 0
  holdPhase: z.enum(ANIMATION_PHASES).optional(),            // por defecto 'rest'
  toNextMs: z.number().int().min(ANIMATION_LIMITS.segmentMinMs).max(ANIMATION_LIMITS.segmentMaxMs), // el último vuelve al 0
  phase: z.enum(ANIMATION_PHASES),                           // fase del tramo hacia el siguiente
  easing: z.enum(EASINGS).optional(),                        // por defecto 'ease-in-out'
  selector: z.boolean().optional(),                          // aparece en «Ver posición» (movimiento reducido); por defecto true
});

/** Capa que modifica un patrón: la usan el montaje (equipo y posición) y el ejercicio. */
export const animationLayerSchema = z.object({
  view: z.enum(ANIMATION_VIEWS).optional(),
  anchor: z.enum(EFFECTORS).optional(),
  props: z.array(animationPropSchema).max(ANIMATION_LIMITS.propsMax).optional(), // reemplaza la lista entera
  offset: partialPoseSchema.optional(),                      // se suma en todos los fotogramas
  pose: z.array(partialPoseSchema).max(ANIMATION_LIMITS.keyframesMax).optional(), // por índice de fotograma, con arrastre propio
  tempo: num.min(ANIMATION_LIMITS.tempoMin).max(ANIMATION_LIMITS.tempoMax).optional(), // multiplica duraciones
  alt: animationAltSchema.optional(),
});

export const animationExerciseSchema = animationLayerSchema.extend({
  nameEn: z.string().min(1).max(80),                         // = CatalogExercise.nameEn (clave estable, ADR 0007)
  setup: id,
  status: z.enum(['active', 'draft', 'retired']),
  reviewedAt: z.iso.date().optional(),                       // revisión humana (rol y fecha en el PR; sin nombres en git)
  retiredReason: z.string().min(1).max(200).optional(),
});

export const animationPatternSchema = z.object({
  schemaVersion: z.literal(1),
  id,
  view: z.enum(ANIMATION_VIEWS),
  author: z.enum(['ai-assistant', 'human']),                 // elige el texto de crédito (D5)
  base: partialPoseSchema,                                   // sobre la pose de reposo
  keyframes: z.array(keyframeSchema).min(ANIMATION_LIMITS.keyframesMin).max(ANIMATION_LIMITS.keyframesMax),
  anchor: z.enum(EFFECTORS),                                 // punto fijo en el escenario ('root' = la raíz manda)
  contacts: z.array(z.object({ at: z.enum(EFFECTORS), segments: z.array(z.number().int().min(0)).optional() })).max(4).optional(),
  alt: animationAltSchema,
  setups: z.record(id, animationLayerSchema),
  exercises: z.array(animationExerciseSchema).min(1).max(ANIMATION_LIMITS.exercisesPerPatternMax),
}); // + superRefine con A1 a A8

export const animationLibrarySchema = z.array(animationPatternSchema).max(ANIMATION_LIMITS.patternsMax); // + superRefine con L1 y L2
export type AnimationPattern = z.infer<typeof animationPatternSchema>;
export type AnimationExercise = z.infer<typeof animationExerciseSchema>;
export type AnimationLibrary = z.infer<typeof animationLibrarySchema>;
export const EMPTY_ANIMATION_LIBRARY: AnimationLibrary = [];
```

**Reglas del `superRefine`** (cada una con su prueba):

| # | Regla |
|---|---|
| A1 | Hay al menos un montaje, y el `setup` de cada ejercicio existe en `setups` |
| A2 | `pose` de una capa no tiene más elementos que `keyframes` |
| A3 | Con `anchor ≠ 'root'`, `rootX` y `rootY` solo aparecen en `base`, en el fotograma 0 o en `offset` (el motor los recalcula) |
| A4 | La duración del ciclo (`Σ toNextMs + holdMs`, multiplicada por el `tempo` del montaje y del ejercicio) queda entre `cycleMinMs` y `cycleMaxMs` |
| A5 | Al menos un tramo o pausa es `concentric` o `isometric` |
| A6 | Los índices de `contacts[].segments` son menores que `keyframes.length`. Como máximo `selectorMax` fotogramas tienen `selector` verdadero o sin definir |
| A7 | `status: 'active'` exige `reviewedAt`; `status: 'retired'` exige `retiredReason` |
| A8 | `nameEn` no se repite dentro del patrón |
| L1 | Los `id` de patrón son únicos en la biblioteca |
| L2 | Un `nameEn` no retirado aparece en un solo patrón de toda la biblioteca |

#### Resolución de capas (`resolveAnimation`)

Valor de un canal `c` en el fotograma `i`:

1. **Capa del patrón:** se parte de la pose de reposo, se le aplica `base` y luego los fotogramas `0..i`. Cada fotograma solo cambia los canales que trae; los demás arrastran el valor anterior.
2. **Capas del montaje y del ejercicio**, en ese orden: si la capa tiene `pose`, sus valores mandan sobre el patrón para los canales que toca, también con arrastre por índice. El ejercicio manda sobre el montaje.
3. Se suman los `offset` del montaje y del ejercicio.
4. `view`, `anchor`, `props` y `alt` se toman del ejercicio, si no del montaje y si no del patrón. `tempo` es el producto de los dos.

#### Motor puro (`packages/shared/src/exercise-animation-engine.ts`, archivo nuevo)

```ts
export interface ResolvedKeyframe { pose: Pose; holdMs: number; holdPhase: AnimationPhase; toNextMs: number; phase: AnimationPhase; easing: Easing; selector: boolean }
export interface ResolvedAnimation {
  patternId: string; setup: string; nameEn: string; view: AnimationView; anchor: Effector;
  author: 'ai-assistant' | 'human'; props: AnimationProp[]; contacts: { at: Effector; segments: number[] | null }[];
  keyframes: ResolvedKeyframe[]; cycleMs: number; alt: string;
}
export function resolveAnimation(pattern: AnimationPattern, exercise: AnimationExercise): ResolvedAnimation;
/** Índice nameEn → animación. Por defecto solo 'active'; includeDraft para la galería de desarrollo. */
export function indexAnimations(library: AnimationLibrary, opts?: { includeDraft?: boolean }): Map<string, ResolvedAnimation>;

export interface AnimationSample { pose: Pose; phase: AnimationPhase; keyframe: number; segmentProgress: number }
/** Pura: t se toma módulo cycleMs. La velocidad la aplica quien llama (t × 0,5). */
export function sampleAt(anim: ResolvedAnimation, tMs: number): AnimationSample;

export type Vec = { x: number; y: number };
export interface FigureFrame {
  points: Record<'root' | 'waist' | 'chestTop' | 'headCenter' | `${'shoulder' | 'elbow' | 'wrist' | 'handTip' | 'hip' | 'knee' | 'ankle' | 'toe'}${'L' | 'R'}`, Vec>;
  effectors: Record<Effector, Vec>;
}
/** Cinemática directa. Con anchor ≠ 'root', traslada la figura para que el efector quede en `anchorAt`. */
export function forwardKinematics(pose: Pose, view: AnimationView, anchor?: { effector: Effector; at: Vec }): FigureFrame;
/** Cuadro completo en t: muestrea, resuelve el ancla (posición del efector en el fotograma 0) y aplica la cinemática directa. */
export function frameAt(anim: ResolvedAnimation, tMs: number): { frame: FigureFrame; phase: AnimationPhase; keyframe: number };

export function phaseIntensity(phase: AnimationPhase): 'strong' | 'normal'; // concentric|isometric → strong

export type AnimationIssue = { code: 'rom' | 'bounds' | 'floor' | 'contact' | 'loop' | 'size'; at: number; detail: string };
/** Propiedades de D6: rangos, escenario, suelo, contactos, continuidad del bucle y tamaño. Lo usan las pruebas, no la app. */
export function checkAnimation(anim: ResolvedAnimation, opts?: { samples?: number }): AnimationIssue[];
```

**Reglas del motor:**

- **Línea de tiempo del fotograma `i`:** primero `holdMs`, con la fase `holdPhase`; después el tramo `i → i+1`, con la fase `phase`. El último tramo vuelve al fotograma 0, así que el bucle es cerrado.
- **Interpolación:** lineal por canal sobre el *easing* del tramo:
  - `ease-in-out`: `t < 0,5 ? 2t² : 1 − 2(1−t)²`;
  - `ease-in`: `t²`;
  - `ease-out`: `1 − (1−t)²`.

  No hay rebote, así que un valor nunca sale del intervalo entre sus dos fotogramas. Los ángulos no se envuelven: los rangos ya impiden saltos de 360°.
- **Ancla:**
  - se calcula la posición del efector en el fotograma 0 con la raíz en `(rootX, rootY)`;
  - en cada cuadro, la figura se traslada (sin rotarla) para que el efector siga en ese punto.

  Así, una dominada mueve el cuerpo con las manos fijas en la barra, y un jalón al pecho mueve los brazos con la pelvis fija. Es el mismo patrón con otra ancla.
- **Determinismo:** las funciones son puras, sin `Date`, `Math.random` ni DOM. Los números se redondean a 0,01 solo al dibujar.

### D2. Motor de reproducción: SVG con `requestAnimationFrame` que solo actualiza atributos, y mapa compacto sincronizado por fase

| Opción | A favor | En contra |
|---|---|---|
| **A. Un SVG que React monta una vez (líneas, cabeza y equipo) y un bucle `requestAnimationFrame` que, en cada cuadro, llama a `frameAt()` y escribe atributos (`x1`…`y2`, `cx`, `cy`, `transform` del equipo) por `ref`, sin volver a renderizar React (elegida)** | El cálculo es la misma función pura que se prueba en `shared`: no hay dos motores. El ancla y los contactos se resuelven en cada cuadro de forma exacta. Pausar es dejar de pedir cuadros. La velocidad es `t × 0,5`. Con movimiento reducido no se pide ningún cuadro. Es DOM accesible: `role="img"`, `forced-colors` y tema por CSS. Los atributos SVG no chocan con la CSP. Sin dependencias, en unas 150 líneas | Corre en el hilo principal: unos 25 segmentos por cuadro, despreciable. Hay que detenerlo al ocultar la pestaña o la hoja |
| B. Web Animations API (o `@keyframes` CSS) sobre `<g>` anidados con `rotate()` por articulación | El navegador lleva el tiempo, y pausa y velocidad son nativas | Una traslación de raíz que depende del ancla no es interpolable entre fotogramas: las manos «resbalan» de la barra. `transform-origin` en `<g>` de SVG tiene diferencias entre navegadores (Safari). Los `@keyframes` generados necesitan `<style>`, bloqueado por la CSP. La fase del mapa necesitaría temporizadores paralelos. Probarla en jsdom no es fiable |

Canvas queda descartado: no es DOM accesible, no hereda `forced-colors` ni el tema, y jsdom no lo implementa.

**Por qué A:** es la opción más ligera que mantiene una sola fuente de verdad (las funciones puras), es exacta con anclas y se prueba sin navegador. **Cómo se revierte:** el componente se reemplaza por otro motor que consuma `frameAt()`. Los datos y el contrato no cambian.

#### Componentes (`apps/web/src/features/execution/animation/`, carpeta nueva)

| Archivo | Responsabilidad |
|---|---|
| `library.ts` | `loadAnimationLibrary(): Promise<{ index: Map<string, ResolvedAnimation>; status: 'ok' \| 'missing' \| 'invalid' }>`. Usa `import.meta.glob('../../../assets/exercise-animation/patterns/*.json', { eager: true, import: 'default' })` **dentro de un módulo que se importa de forma diferida**, como el manifiesto del ADR 0015: un solo chunk. Valida con `animationLibrarySchema`; si es inválida, usa `EMPTY_ANIMATION_LIBRARY` y lo anota en consola. Memoizado. `setLibrarySource()` para pruebas |
| `useAnimationClock.ts` | `useAnimationClock({ cycleMs, playing, speed, active, reduced, onCycleEnd? }) → { tMs, phase… }`. `raf` y `now` se inyectan (pruebas con reloj falso). No pide cuadros si `!playing`, `!active`, `reduced` sin «Reproducir» o `document.hidden` (escucha `visibilitychange`). «Reproducir» con movimiento reducido: un ciclo y se detiene |
| `FigureSvg.tsx` | Dibuja una `FigureFrame`: primero el lado lejano y el equipo fijo, luego el tronco y la cabeza, y al final el lado cercano y el equipo sostenido. Líneas con `stroke-linecap="round"` y clases `fig-near`, `fig-far` y `fig-equip`. Sin `fill`/`stroke` en atributos ni `style` en línea. Recibe `frame` (render estático: póster, *golden* y movimiento reducido) o un `ref` que actualiza el reloj |
| `AnimationPlayer.tsx` | Escenario `role="img"` con nombre `execution.stage.alt.own` y `{descripcion}` = `alt`, más el chip de fase y el mapa compacto. Reutiliza `PlayerControls` (Pausar o Reanudar, Reiniciar, 0,5× y 1×) y una `ReducedControls` generalizada a N posiciones (las de `selector`, máximo 4) |
| `PhaseMiniMap.tsx` | Mapa compacto: una sola vista (la que tiene más regiones `primary` según `exerciseMap()`, frontal si hay empate o si es cuerpo completo), con `aria-hidden`. Reutiliza `parseSvgTree` y `renderSvgTree` del mapa (ADR 0014 D3) y pone `data-intensity="strong \| normal"` en su raíz según `phaseIntensity(phase)` |
| `AnimationPoster.tsx` | Póster de la ficha: `FigureSvg` estático en el fotograma 0, sin reloj |
| `DevAnimationGallery.tsx` | Galería con todas las animaciones, incluidos los borradores, cada una con su reproductor y `checkAnimation()` en pantalla. Solo en desarrollo (`import.meta.env.DEV`); en producción la ruta redirige a `/`. La usa la revisión de muestras (PC-4) |

**Sincronización con el mapa:**

- Los músculos salen **siempre del catálogo** (`primaryMuscle`, `secondaryMuscles` → `exerciseMap()`), nunca de la animación: una sola fuente (NF-24).
- La animación solo aporta la fase. `concentric` e `isometric` dan `strong`; `eccentric` y `rest` dan `normal`. La intensidad **nunca apaga** el resaltado: también se trabaja en la fase excéntrica.
- El cambio es un atributo, como mucho unas 2 veces por segundo (tramo mínimo de 300 ms). La transición CSS de 200 ms se quita con movimiento reducido.
- No hay destellos (2.3.1) ni anuncios: la fase no va en una región viva.
- El chip de fase muestra texto (`execution.phase.*`), no solo color (1.4.1), y lleva `aria-hidden`: la alternativa es `alt` más los consejos.

**Accesibilidad (WCAG 2.2 AA, igual que en el ADR 0015):**

- **2.2.2:** la animación arranca porque la persona tocó «Ver ejecución», y Pausar está siempre visible.
- **Movimiento reducido:** no arranca, muestra el fotograma 0 y el selector de posiciones (cambio instantáneo), y «Reproducir» hace un solo ciclo.
- **1.1.1:** `alt` describe el movimiento («Figura de lado, acostada en un banco: baja la barra hasta el pecho y la empuja hasta estirar los brazos.»). Los consejos siguen siendo la alternativa completa.
- **`forced-colors`:** la figura usa `CanvasText` y el equipo `GrayText`.

### D3. Patrones, montajes y ejercicios: dónde viven los datos

| Opción | A favor | En contra |
|---|---|---|
| **A. Un JSON por patrón en `apps/web/src/assets/exercise-animation/patterns/<id>.json`, con su movimiento, sus montajes y la lista de ejercicios que lo usan (`nameEn`, `setup` y capa propia). Contrato en `shared` (elegida)** | Cada archivo es una unidad de revisión: un patrón, su *golden* y sus ejercicios. Varios agentes pueden escribir en paralelo sin tocar el mismo archivo. Viaja en el bundle y se precachea (D4). No hay API, migración ni regla de higiene nueva. La prueba de datos cruza `nameEn` con el CSV del catálogo | Cambiar una animación exige publicar la web (como el mapa en el ADR 0014 y el manifiesto en el 0015) |
| B. `catalog/own/animaciones.csv` (`nombre_en;patron;montaje;revisado`) más los patrones en JSON en la web | Las personas editan el emparejamiento junto a `tecnica.csv` | `catalog/` es la entrada del importador y él no usaría este archivo. La web tendría que leer y parsear un CSV de fuera de `apps/web`. El movimiento y la asignación quedan en dos formatos y dos lugares, y las capas de un ejercicio no caben en una celda |

**Por qué A:** es lo mismo que ya se decidió para el mapa (D2 del ADR 0014: los datos que dependen del dibujo viajan con la web) y para el manifiesto (D1 del ADR 0015), sin un formato más. **Cómo se revierte:** se borra la carpeta. No hay datos de usuarios ni de la base.

**Cómo un ejercicio usa un patrón:** el ejercicio está en `exercises[]` del archivo de su patrón, con su clave estable `nameEn`, y elige un `setup` (montaje: equipo y posición). Si hace falta, agrega su capa (`offset`, `pose` por fotograma, `props`, `anchor`, `view`, `tempo` o `alt`). Ejemplo resumido de `horizontal-press.json`:

```json
{ "schemaVersion": 1, "id": "horizontal-press", "view": "side", "author": "ai-assistant", "anchor": "root",
  "alt": "Figura de lado, acostada: baja el peso hasta el pecho y lo empuja hasta estirar los brazos.",
  "base": { "rootRot": -90, "rootX": 74, "rootY": 70, "hipL": 80, "kneeL": 90, "hipR": 80, "kneeR": 90 },
  "keyframes": [
    { "pose": { "shoulderL": 90, "elbowL": 0, "shoulderR": 90, "elbowR": 0 }, "holdMs": 300, "toNextMs": 1400, "phase": "eccentric" },
    { "pose": { "shoulderL": 15, "elbowL": 95, "shoulderR": 15, "elbowR": 95 }, "holdMs": 200, "holdPhase": "isometric", "toNextMs": 1000, "phase": "concentric" }
  ],
  "contacts": [{ "at": "ankles" }],
  "setups": {
    "barbell-flat": { "props": [{ "kind": "bench", "at": { "x": 52, "y": 74 }, "length": 44, "angle": 0 }, { "kind": "barbell", "at": "hands" }] },
    "barbell-incline": { "offset": { "rootRot": 30 }, "props": [{ "kind": "bench", "at": { "x": 52, "y": 78 }, "length": 44, "angle": -30 }, { "kind": "barbell", "at": "hands" }] },
    "machine-seated": { "offset": { "rootRot": 90 }, "anchor": "root", "props": [{ "kind": "pad", "at": { "x": 66, "y": 40 }, "w": 4, "h": 30, "angle": 0 }, { "kind": "lever", "pivot": { "x": 70, "y": 20 }, "to": "hands" }] }
  },
  "exercises": [
    { "nameEn": "Barbell bench press", "setup": "barbell-flat", "status": "draft" },
    { "nameEn": "Incline barbell bench press", "setup": "barbell-incline", "status": "draft",
      "alt": "Figura de lado en un banco inclinado: baja la barra a la parte alta del pecho y la empuja hacia arriba." }
  ] }
```

Los valores del ejemplo ilustran la forma. Los reales los fija el paso AN-3 y los comprueba `checkAnimation()`.

#### Tabla patrón → ejercicios (propuesta inicial, 30 patrones)

Cubre **261 de los 264 elegibles**; los 3 restantes los decide el usuario (PC-6). La tabla se comprobó con un script sobre `nombres-ejercicios.csv`: cada elegible aparece una sola vez. Al escribir los datos, AN-3 puede mover un ejercicio de patrón o crear un montaje. La prueba de datos solo exige la cobertura, la unicidad y los límites. «Ancla» es el valor del patrón y un montaje puede cambiarla («pies» = `ankles`, «manos» = `hands`, «puntas» = `toes`, «rodillas» = `knees`, «raíz» = `root`). «KF» es el número de fotogramas clave previsto.

| # | Patrón (`id`) | Vista | Ancla | KF | Montajes (variaciones de equipo y posición) | Ejercicios |
|---|---|---|---|---|---|---|
| 1 | `horizontal-press` | lateral | raíz | 2 | barra plana, inclinada y declinada; mancuernas plana, inclinada, declinada y en el suelo; Smith plana e inclinada; máquina sentada e inclinada; landmine de pie; banda de pie; polea Pallof; balón | Barbell bench press, Incline barbell bench press, Decline barbell bench press, Dumbbell bench press, Incline dumbbell press, Decline dumbbell press, Machine chest press, Incline machine chest press, Close-grip bench press, Dumbbell floor press, Landmine press, Reverse-grip bench press, Smith machine bench press, Smith machine incline press, Smith machine close-grip press, Banded chest press, Stability ball dumbbell press, Pallof press (18) |
| 2 | `push-up` | lateral | manos | 2 | suelo; pies en banco; manos en banco; diamante; anillas; con palmada; con rotación | Push-up, Decline push-up, Incline push-up, Diamond push-up, Clap push-up, Rotational push-up, Ring push-up (7) |
| 3 | `horizontal-fly` | frontal (cenital) | raíz | 2 | mancuernas plana e inclinada; polea media, alta-baja y baja-alta; pec deck; *inversos* (pose 0 y 1 intercambiadas): pec deck inverso, polea, mancuernas inclinado, banda | Dumbbell fly, Incline dumbbell fly, Cable fly, High-to-low cable crossover, Low-to-high cable crossover, Pec deck fly, Rear delt dumbbell raise, Reverse pec deck, Cable rear delt fly, Band pull-apart (10) |
| 4 | `vertical-pull` | frontal | manos | 3 | barra prona, supina y neutra; asistida; lastre; anillas; muscle-up; jalón ancho, cerrado, neutro y tras nuca (ancla raíz, asiento); banda | Pull-up, Chin-up, Neutral-grip pull-up, Assisted pull-up, Weighted pull-up, Ring pull-up, Muscle-up, Lat pulldown, Close-grip lat pulldown, Neutral-grip lat pulldown, Behind-the-neck lat pulldown, Banded pulldown (12) |
| 5 | `row` | lateral | pies | 2 | barra inclinado y Pendlay; mancuerna a una mano en banco; dos mancuernas; pecho apoyado (mancuernas y máquina); polea sentado (normal y abierta); máquina; T-bar; Meadows; Smith; banda; kettlebell; face pull (polea y banda); invertido en barra y anillas (ancla manos) | Barbell row, Pendlay row, One-arm dumbbell row, Chest-supported dumbbell row, Seated cable row, Wide-grip seated cable row, Machine row, Chest-supported machine row, T-bar row, Meadows row, Smith machine row, Two-arm dumbbell row, Banded row, Dumbbell high row, Incline bench dumbbell row, Kettlebell row, Face pull, Banded face pull, Inverted row, Ring row (20) |
| 6 | `straight-arm` | lateral | pies | 2 | jalón con brazos rectos; pullover (polea y mancuerna); elevación frontal (mancuernas y disco); Y en banco inclinado; dislocación con banda; rueda abdominal (ancla rodillas); lanzamiento de balón; cuerdas de batalla | Straight-arm pulldown, Cable pullover, Dumbbell pullover, Dumbbell front raise, Plate front raise, Y raise, Band shoulder dislocate, Ab wheel rollout, Medicine ball slam, Battle ropes (10) |
| 7 | `overhead-press` | lateral | pies | 2 a 3 | barra de pie y sentado; mancuernas de pie y sentado; máquina; Smith; kettlebell; Arnold; push press (flexión de rodilla en `pose`); thruster (sentadilla en `pose`) | Barbell overhead press, Seated barbell overhead press, Dumbbell shoulder press, Seated dumbbell shoulder press, Arnold press, Machine shoulder press, Push press, Smith machine shoulder press, Kettlebell press, Dumbbell thruster (10) |
| 8 | `frontal-shoulder` | frontal | pies | 2 | elevación lateral (mancuernas, polea, máquina y banda); remo al mentón (barra y mancuernas); encogimiento (barra, mancuernas y barra por detrás: solo `clav`); rotación externa (mancuerna tumbado de lado y polea 90/90) | Dumbbell lateral raise, Cable lateral raise, Machine lateral raise, Banded lateral raise, Upright row, Dumbbell upright row, Barbell shrug, Dumbbell shrug, Behind-the-back barbell shrug, Dumbbell external rotation, Cable external rotation (11) |
| 9 | `elbow-flexion` | lateral | pies | 2 | barra; barra Z; mancuernas; martillo; polea con barra y con cuerda; polea alta doble; banco inclinado; concentrado; predicador (Z, mancuerna y máquina); spider; banda; muñeca y muñeca inversa (solo `wrist`) | Barbell curl, EZ-bar curl, Dumbbell curl, Hammer curl, Cable rope hammer curl, Incline dumbbell curl, Concentration curl, Preacher curl, Dumbbell preacher curl, Machine preacher curl, Cable curl, Cable double biceps curl, Spider curl, Reverse curl, Banded biceps curl, Zottman curl, 21s curl, Cable rope curl, Cross-body hammer curl, Wrist curl, Reverse wrist curl (21) |
| 10 | `elbow-extension` | lateral | raíz | 2 | jalón de tríceps (cuerda, barra, una mano, banda y agarre invertido); sobre la cabeza (mancuerna y polea); tumbado (barra Z y mancuernas); patada; máquina; Tate | Skull crusher, Dumbbell skull crusher, Cable rope pushdown, Cable bar pushdown, Single-arm cable pushdown, Overhead dumbbell triceps extension, Overhead cable triceps extension, Triceps kickback, Machine triceps extension, Banded triceps pushdown, Tate press, Reverse-grip pushdown, Lying dumbbell triceps extension (13) |
| 11 | `dip` | lateral | manos | 2 | paralelas (pecho y tríceps); banco; máquina; anillas | Chest dip, Bench dip, Triceps dip, Machine dip, Ring dip (5) |
| 12 | `squat` | lateral | pies | 2 | barra atrás y delante; Smith; goblet; kettlebell; balón medicinal; sumo; hack; palanca; peso corporal; banda; cajón; pausa (`holdMs`); pistol (una pierna, la otra al frente); sissy | Barbell back squat, Front squat, Smith machine squat, Goblet squat, Hack squat, Dumbbell sumo squat, Pistol squat, Pause squat, Sissy squat, Box squat, Bodyweight squat, Banded squat, Kettlebell squat, Medicine ball squat, Lever squat (15) |
| 13 | `leg-press` | lateral | raíz | 2 | 45°; horizontal; a una pierna | Leg press, 45-degree leg press, Horizontal leg press, Single-leg leg press (4) |
| 14 | `lunge` | lateral | pies | 2 | mancuernas; barra; búlgara en banco (mancuernas y Smith); subida al cajón; deslizador; con salto | Bulgarian split squat, Smith machine Bulgarian split squat, Dumbbell lunge, Walking lunge, Reverse lunge, Barbell lunge, Step-up, Jump lunge, Slider lunge (9) |
| 15 | `lateral-lunge` | frontal | pies | 2 | mancuernas; salto lateral | Lateral lunge, Lateral bound (2) |
| 16 | `deadlift` | lateral | pies | 2 | barra convencional y sumo; barra hexagonal; kettlebell; banda | Conventional deadlift, Sumo deadlift, Trap bar deadlift, Banded deadlift, Kettlebell deadlift (5) |
| 17 | `hip-hinge` | lateral | pies | 2 | rumano (barra, mancuernas, Smith y a una pierna); piernas rígidas; buenos días (barra y banda); swing (brazos en `pose`); hiperextensión (ancla pies en banco) | Romanian deadlift, Dumbbell Romanian deadlift, Single-leg Romanian deadlift, Stiff-leg deadlift, Good morning, Banded good morning, Smith machine Romanian deadlift, Kettlebell swing, Back extension (9) |
| 18 | `hip-thrust` | lateral | pies | 2 | puente en el suelo; banco con barra y con mancuerna; máquina; banda; a una pierna (suelo y banco) | Glute bridge, Barbell hip thrust, Machine hip thrust, Single-leg hip thrust, Banded glute bridge, Single-leg glute bridge, Dumbbell hip thrust (7) |
| 19 | `hip-extension` | lateral | manos y rodillas | 2 | patada en polea y en máquina; cuadrupedia; hiperextensión inversa; bird dog; superman | Cable glute kickback, Machine glute kickback, Donkey kick, Reverse hyperextension, Bird dog, Superman (6) |
| 20 | `knee-isolation` | lateral | raíz | 2 | extensión (máquina y una pierna); curl tumbado, sentado, de pie y a una pierna; nórdico (ancla rodillas); deslizador; balón | Leg extension, Single-leg extension, Lying leg curl, Seated leg curl, Standing leg curl, Single-leg curl, Nordic hamstring curl, Slider leg curl, Stability ball leg curl (9) |
| 21 | `hip-abduction` | frontal | raíz | 2 | abductora y aductora (máquina); polea de pie; banda; paso lateral con banda; almeja (tumbado de lado) | Machine hip abduction, Machine hip adduction, Cable hip abduction, Banded hip abduction, Banded lateral walk, Clam shell (6) |
| 22 | `calf-raise` | lateral | puntas | 2 | máquina de pie y sentado; prensa; mancuerna; escalón; Smith; una pierna; tibial contra la pared (dorsiflexión, ancla talones) | Standing calf raise, Seated calf raise, Calf press, Dumbbell calf raise, Step calf raise, Smith machine calf raise, Single-leg calf raise, Tibialis raise (8) |
| 23 | `crunch` | lateral | raíz | 2 | suelo; polea de rodillas; máquina; con disco; bicicleta; V-up; toque de pies; balón | Crunch, Cable crunch, Machine crunch, Bicycle crunch, V-up, Weighted crunch, Toe touch crunch, Stability ball crunch (8) |
| 24 | `leg-raise` | lateral | raíz o manos | 2 | tumbado; colgado con piernas rectas y con rodillas; silla romana; crunch inverso; paralelas; anillas; dead bug | Lying leg raise, Hanging leg raise, Hanging knee raise, Captain's chair knee raise, Reverse crunch, Parallel bar leg raise, Ring leg raise, Dead bug (8) |
| 25 | `trunk-rotation` | frontal | raíz | 2 a 3 | giro ruso; leñador en polea; rotación en polea; lanzamiento rotacional; flexión lateral con mancuerna (`spine`); halo con kettlebell | Russian twist, Cable wood chop, Cable torso rotation, Rotational medicine ball throw, Dumbbell side bend, Kettlebell halo (6) |
| 26 | `hold` | lateral | según el montaje | 2 | plancha en antebrazos; plancha lateral (`view: front`); hollow; colgado; sentadilla profunda; plancha en balón. Toda la fase es `isometric` y solo «respira» | Plank, Side plank, Hollow body hold, Dead hang, Deep squat hold, Stability ball plank (6) |
| 27 | `plank-dynamic` | lateral | puntas | 4 | toque de hombro; arrastre; escalador; elevación de pierna; gateo de oso | Plank shoulder tap, Plank drag, Mountain climber, Plank leg raise, Bear crawl (5) |
| 28 | `olympic-lift` | lateral | pies | 5 a 7 | cargada; arranque; dos tiempos; kettlebell (cargada y arranque) | Power clean, Snatch, Clean and jerk, Kettlebell clean, Kettlebell snatch (5) |
| 29 | `jump` | lateral | raíz (fase de vuelo) | 3 a 6 | sentadilla con salto; salto al cajón; burpee | Jump squat, Box jump, Burpee (3) |
| 30 | `loaded-locomotion` | lateral | raíz (en el sitio) | 4 | paseo del granjero; empuje y arrastre de trineo | Farmer's walk, Sled push, Sled pull (3) |

Total: 261 ejercicios en 30 patrones.

**Núcleo:** los 58 núcleo elegibles caen en 23 de los 30 patrones (todos salvo `dip`, `lateral-lunge`, `hip-extension`, `plank-dynamic`, `olympic-lift`, `jump` y `loaded-locomotion`). Esos 23 forman la ola 1 (AN-3a).

**Tamaño:**

| Pieza | Cálculo | Total |
|---|---|---|
| Núcleo de un patrón (`base`, fotogramas, contactos, `alt`) | ≈ 1,2 KB × 30 | ≈ 36 KB |
| Montajes | ≈ 150 B × ~200 | ≈ 30 KB |
| Ejercicios | ≈ 120 B × 261 | ≈ 31 KB |
| **Biblioteca** | ≈ 100 KB sin comprimir; ≈ 15 a 20 KB con gzip (supuesto, se mide en AN-5) | Tope de 160 KB (`libraryMaxBytes`) |

- Una animación resuelta pesa entre 1 y 3 KB (`resolvedMaxBytes`, con su prueba).
- Un archivo de patrón pesa como máximo 10 KB.

### D4. Integración con la hoja «Cómo se hace» (ADR 0015) y con el service worker

| Opción | A favor | En contra |
|---|---|---|
| **A. La animación propia es la fuente principal. Las poses y los clips del 0015 quedan como reserva para los ejercicios sin animación activa, y se pueden retirar más adelante (elegida, retiro en PC-3)** | Respeta «convivir». Ningún ejercicio pierde demostración mientras se escriben las olas. El código del PR #45 sigue sirviendo. Retirar a terceros después es cambiar `status: 'retired'` en el manifiesto, sin código | Durante la transición la hoja tiene dos estilos (figura propia y dibujo de Everkinetic) |
| B. Retirar ya las poses y los clips (no hacer EJ-2a ni EJ-2b del 0015) | Un solo estilo, sin licencias BY-SA ni personas reales y sin `media:fetch` | Hasta terminar las olas, unos 200 ejercicios quedan sin demostración. Contradice «convivir» |

**Por qué A:** cumple la decisión del usuario y no deja huecos. Además permite **congelar EJ-2b** (clips de personas reales, la parte con más riesgo legal) sin perder nada: es la recomendación de PC-3.

**Orden de precedencia en `availability.ts`:**

```ts
type Demo =
  | { kind: 'own'; animation: ResolvedAnimation }
  | { kind: 'media'; media: ExecutionMedia }   // ADR 0015
  | null;
// own (active, elegible) > media (clip > poses) > null; visible = demo !== null || hasTips (D8 del 0015)
```

**Tabla de D8 del 0015, fila nueva:**

| Caso | Ficha | Rutina y sesión |
|---|---|---|
| Con animación propia activa | `AnimationPoster` (fotograma 0) + crédito propio | Botón; la hoja abre en «Ejecución» con `AnimationPlayer` |

Con animación propia no aplican la fila «Descargar / Guardada», ni los estados «Cargando», «Error de carga» y «Sin conexión»: no hay red. `ExecutionPlayer` ramifica al principio: `demo.kind === 'own'` → `AnimationPlayer`; si no, el flujo actual sin cambios.

**Service worker:**

| Opción | A favor | En contra |
|---|---|---|
| **A. Precache: la biblioteca viaja en un chunk JS diferido y la precachea el patrón `**/*.js` actual (elegida)** | Siempre disponible sin conexión, sin descargar nada ni tocar `vite.config.ts`. Pesa unos 20 KB con gzip | Cada versión nueva de la web vuelve a bajar el chunk si cambió |
| B. JSON en `public/exercise-animation/` con `CacheFirst` en tiempo de ejecución | Se baja solo lo que se mira | Sin conexión, una animación no vista no existe: contradice «offline». Agrega una ruta de caché y su poda |

**Por qué A:** el peso es mínimo frente a la precache actual (~1,08 MB) y el tope del 0015 («precache anterior + 300 KB») lo absorbe. **Cómo se revierte:** se quita la rama `own` de `availability.ts` y se borra la carpeta de datos; la hoja queda como en el 0015.

### D5. Procedencia y créditos

- **Licencia:** los datos (JSON) y el código son obra del proyecto, **Apache-2.0**, como `catalog/own/` (`legal` §5, D-EJ-L05). No hay archivos de terceros ni nada que descargar.
- **Cómo se hacen (lo que pidió el usuario):**
  - los ángulos se escriben a mano en JSON, con conocimiento general de biomecánica y coherentes con `tecnica.csv`;
  - **está prohibido**:
    - calcar, medir o extraer poses de vídeos, fotos, GIF o ilustraciones de terceros (también de Everkinetic y de los clips del 0015);
    - usar IA generativa de imágenes o vídeo;
    - pedir a un modelo que «copie» la animación de una marca o un sitio.
  - El PR de cada ola declara que se cumplió (casilla en la descripción) y `reviewer` lo comprueba.
- **Crédito en la hoja y bajo el póster.** `author` del patrón elige el texto:
  - `ai-assistant` → `execution.credit.ai` (texto de `legal` §4.1: «Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0.»);
  - `human` → `execution.credit.own` («Animación propia de Buffalo Gym.»).

  `legal` confirma los dos textos (paso AN-L). **Sin enlaces externos**: no hay fuente ni licencia de terceros que enlazar.
- **Créditos:** una línea `credits.animations` («Las animaciones de ejecución son propias de Buffalo Gym, hechas con un asistente de IA, y tienen licencia Apache-2.0.»). La sección de demostraciones de terceros del 0015 sigue existiendo mientras haya medios activos.
- **`NOTICE.md`:** no hace falta una sección nueva, porque es material Apache-2.0 del propio repositorio. `documentador` agrega una línea que diga que las animaciones son propias y que la persona que reutiliza el repositorio no recibe material de terceros con ellas.
- **Revisión técnica (`legal` §6, aplicado por analogía con los clips):**
  - una animación solo pasa a `active` con `reviewedAt`, después de que el usuario revisa la muestra de su ola en la galería (PC-4);
  - si la animación y los consejos difieren en algo visible, se corrige una de las dos;
  - en los ejercicios de riesgo R1 a R7, el usuario decide si basta su revisión (PC-5).

### D6. Pruebas

Sin dependencias nuevas: las «propiedades» se comprueban con muestreo determinista (60 muestras por ciclo y todos los fotogramas), no con `fast-check`.

| Nivel | Qué | Dónde |
|---|---|---|
| `shared`: contrato | A1 a A8, L1 y L2 con casos válidos e inválidos. `animationAltSchema`. Los límites de `ANIMATION_LIMITS` | `exercise-animation.test.ts` |
| `shared`: *golden* numérico | `forwardKinematics(REST_POSE, 'side')` da exactamente: raíz (80, 55); cintura (80, 45); `chestTop` y hombros (80, 32); centro de la cabeza (80, 24); codo (80, 46); muñeca (80, 58); rodilla (80, 74); tobillo (80, 92); punta (87, 92). En `front`: hombros (72, 32) y (88, 32), caderas (75,5, 55) y (84,5, 55). Un caso por signo de la tabla de D1 (por ejemplo, `shoulderL: 90` en lateral pone la muñeca en `x > 80`). `sampleAt` en los bordes de cada tramo y a mitad con cada *easing*. Ancla: el efector anclado no se mueve más de 1e-9 | `exercise-animation-engine.test.ts` |
| `shared`: propiedades del motor | Con 3 patrones de prueba: `sampleAt(0)` es igual a `sampleAt(cycleMs)` (bucle continuo); a 0,5× el ciclo dura el doble; los valores interpolados quedan entre los de los fotogramas vecinos; `phaseIntensity` es total; `resolveAnimation` respeta la precedencia de capas | Mismo archivo |
| Web: datos reales | Por cada archivo de `patterns/*.json`: pasa el esquema; pesa ≤ 10 KB; cada ejercicio resuelto pesa ≤ 3 KB; **`checkAnimation()` sin incidencias** (rangos por vista, figura y equipo dentro del escenario con margen, nada bajo el suelo, contactos a ≤ 1,5 unidades en sus tramos, bucle continuo); cada `nameEn` existe en `catalog/own/nombres-ejercicios.csv` y cumple `isDemoEligible`. Informe de cobertura en una prueba que no falla: `elegibles 264 \| con animación activa N \| borrador M \| núcleo activo X/58` | `apps/web/src/features/execution/animation/library.data.test.ts` |
| Web: *golden* visual (texto) | Una hoja SVG por patrón (`FigureSvg` estático de cada fotograma de su primer montaje, uno al lado del otro), generada con `renderToStaticMarkup` y comparada con `toMatchFileSnapshot` (`__goldens__/<patron>.svg`). Es texto: se revisa en el diff y se abre en el navegador. Se regenera con `vitest -u` y el cambio se revisa en el PR | `features/execution/animation/__goldens__/` |
| Web: reproductor y accesibilidad | Con `raf` y `now` falsos: sin movimiento reducido arranca; Pausar no pide más cuadros; Reiniciar vuelve a t = 0; 0,5× avanza a la mitad; `active=false` y `document.hidden` detienen; con movimiento reducido **no se llama a `raf`**, se ve el fotograma 0 y el selector cambia de posición; «Reproducir» hace un ciclo y se detiene. El escenario tiene `role="img"` y el nombre `alt`; el mapa compacto y el chip tienen `aria-hidden`; no hay `aria-live` en la fase; `data-intensity` cambia con la fase. Precedencia own > media en `availability.test.ts`. `grep` sin `dangerouslySetInnerHTML` ni `style=` en `FigureSvg` | `features/execution/animation/*.test.tsx`, `availability.test.ts` |
| E2E (Chromium) | Ficha con animación: el póster SVG existe; abrir la hoja reproduce; Pausar congela (dos capturas de atributos iguales tras 500 ms); `emulateMedia({ reducedMotion: 'reduce' })` no anima; con `context.setOffline(true)` tras la primera carga la hoja sigue animando; **ninguna petición sale del origen** al abrir la hoja; sin violaciones de CSP | `apps/web/e2e/execution-animation.spec.ts` |
| Peso | `dist`: tamaño del chunk de la biblioteca (gzip) y precache antes y después (≤ + 60 KB), con la salida pegada | `qa` |
| Manual | La galería de desarrollo a 360 px, en tema claro y oscuro, con `forced-colors` y en un iPhone real con la PWA (fluidez y batería: la animación se detiene al cerrar la hoja) | `qa` y revisión del usuario (PC-4) |

`accesibilidad` audita la hoja con la animación (2.2.2, 2.3.1, 2.3.3, 1.1.1, 1.4.1, 1.4.11 contraste de la figura sobre el escenario y `forced-colors`). `seguridad` no hace falta: no entra nada externo, no hay red ni HTML generado. Si `reviewer` ve algo que lo amerite, se agrega.

## Plan de implementación

Numeración propia de esta feature (AN-*). `scrum` la lleva a `docs/tareas/`.

**Requisito previo:** fusionar el PR #45 (`feature/ejecucion-web`) en `develop`. AN-2 modifica sus archivos.

| # | Agente | Paso | Zona de escritura | Depende de | Terminado cuando | Verificación | Paralelo |
|---|---|---|---|---|---|---|---|
| PC-1 | usuario | ✅arquitectura de este ADR y respuestas a PC-2 a PC-6 | - | - | OK escrito | - | - |
| AN-L | `legal` (opus/high) | Confirmar: textos `execution.credit.ai` / `.own` y `credits.animations`; licencia Apache-2.0 de los datos; la regla «sin calcar» como suficiente; revisión técnica de R1 a R7 aplicada a animaciones; aviso `execution.notice` también con animación | `docs/legal/ejecucion.md` (sección nueva) | PC-1 | Dictamen con revisión humana | Lectura humana | Con AN-1, AN-U y AN-T |
| AN-U | `ux` | Estilo de la figura: grosores, tonos de cerca y lejos con los tokens del tema y `forced-colors`; dibujo de cada tipo de equipo de D1 en las dos vistas; composición del escenario (figura, suelo, mapa compacto, chip de fase) a 360 px y en escritorio; especificación de `data-intensity` del mapa. Entrega un SVG de muestra de la pose de reposo en las dos vistas, hecho con los números de `ANIMATION_RIG` | `docs/ux/animaciones/**` | PC-1 | Especificación con tokens y contraste ≥ 3:1 de la figura y el equipo sobre el escenario | `node docs/ux/verificacion/…` si se agrega una comprobación; lectura | Con AN-1, AN-L y AN-T |
| AN-T | `redactor-ux` | Textos: `execution.stage.alt.own`, `execution.phase.{concentric,eccentric,isometric,rest}`, `execution.pose.n` (posición N), `execution.credit.own` y `.ai` (texto de `legal`), `credits.animations`; guía de estilo de `alt` (20 a 240 caracteres, «Figura de lado/de frente…», verbo en presente, sin juicios ni «error») | `docs/ux/textos/animaciones.md` | PC-1 | Tabla de claves completa en es-CL | Lectura | Con AN-1 |
| AN-1 | `backend` | Contrato y motor puros (D1) con sus pruebas (D6, filas `shared`) y la exportación en `index.ts` | `packages/shared/src/{exercise-animation.ts,exercise-animation.test.ts,exercise-animation-engine.ts,exercise-animation-engine.test.ts,index.ts}` | PC-1 | Pruebas en verde con el *golden* de la pose de reposo exacto | `pnpm --filter @app/shared test && pnpm typecheck` | No (va primero) |
| AN-2 | `frontend` | Carpeta `features/execution/animation/` (D2), precedencia en `availability.ts`, rama `own` en `ExecutionPlayer` y `ExecutionButton` (póster), `ReducedControls` con N posiciones, `PhaseMiniMap` reutilizando el mapa, estilos de la figura, crédito y Créditos, galería de desarrollo, prueba de datos y *goldens*. Con **dos patrones semilla** (`squat` y `elbow-flexion`, un ejercicio cada uno, en `draft`) para probar | `apps/web/src/features/execution/**`, `apps/web/src/features/catalog/muscle-map/**` (solo para exportar lo que use el mapa compacto), `apps/web/src/features/account/CreditsPage.tsx`, `apps/web/src/i18n/es-CL.ts`, `apps/web/src/styles/**`, `apps/web/src/routes/**` y `apps/web/src/routeTree.gen.ts` (solo la ruta de desarrollo) y `apps/web/src/assets/exercise-animation/patterns/{squat,elbow-flexion}.json` | AN-1, AN-U, AN-T y el PR #45 fusionado | Pruebas de D6 (web) en verde; compila sin la carpeta de datos (`status: 'missing'`); sin `dangerouslySetInnerHTML`; `vite.config.ts` y `_headers` sin cambios | `pnpm --filter @app/web test && pnpm --filter @app/web build && git diff --exit-code develop -- apps/web/vite.config.ts apps/web/public/_headers` | No |
| AN-3a | `frontend` (dos instancias en worktrees separados) | **Ola 1:** los 23 patrones del núcleo con **todos** sus ejercicios en `draft`. Se reparten por archivo: instancia A, patrones 1 a 12; instancia B, patrones 13 a 25 que estén en la ola | `apps/web/src/assets/exercise-animation/patterns/<sus patrones>.json` y `__goldens__/<sus patrones>.svg` | AN-2 | `checkAnimation()` sin incidencias en todos; *goldens* generados; informe de cobertura pegado | `pnpm --filter @app/web test -- animation` | Sí, entre las dos instancias (archivos disjuntos) |
| PC-4a | usuario | Revisar la ola 1 en la galería (`pnpm dev` → `/dev/animaciones`) y los *goldens*; dar fecha de revisión por patrón | - | AN-3a | OK por patrón (o lista de cambios) | - | - |
| AN-3b | `frontend` | Pasar a `active` con `reviewedAt` lo aprobado en PC-4a y corregir lo observado | Los mismos JSON | PC-4a | Núcleo activo ≥ 58/58 en el informe | Igual que AN-3a | No |
| AN-4 | `qa` | E2E, peso y verificación manual de D6 | `apps/web/e2e/execution-animation.spec.ts` | AN-3b | Suite en verde y salidas pegadas; lista de iPhone con resultado o «no verificado» | `pnpm --filter @app/web build && pnpm --filter @app/web test:e2e -- execution-animation` | No |
| AN-5 | `accesibilidad`, `reviewer` | Auditorías de solo lectura. `reviewer` comprueba además las zonas de escritura y la casilla «sin calcar» | - | AN-4 | Sin hallazgos críticos ni altos abiertos | Informes | Entre sí |
| AN-6 | `documentador` | `GLOSSARY.md` (animación propia, patrón, montaje, fotograma clave, fase), guía de desarrollo (cómo escribir un patrón, galería, *goldens*), `NOTICE.md` (una línea) | Esos archivos | AN-5 | Docs coherentes con los comandos | Seguir `verify-buffalo-gym` | No |
| AN-3c | `frontend` (dos instancias) | **Ola 2:** los 7 patrones restantes y los ejercicios que faltan (hasta 261), con su revisión (PC-4b) y su paso a `active` | Los JSON de esos patrones | AN-3b (puede ir en paralelo con AN-4 a AN-6) | Informe: elegibles con animación activa 261/264 | Igual que AN-3a | Sí |

**Secuencia:**

1. Van primero PC-1 y el PR #45 fusionado.
2. Luego corren en paralelo AN-1, AN-U, AN-T y AN-L. Sus zonas son disjuntas.
3. Sigue AN-2.
4. Después AN-3a, con dos instancias en paralelo.
5. Siguen PC-4a, AN-3b, AN-4, AN-5 y AN-6.
6. La ola 2 (AN-3c) no cambia código: solo datos y *goldens*.

**Roles que no participan:** `dba` (sin migración), `integraciones` (no hay terceros), `devops` (no cambian la CI ni los encabezados: las pruebas nuevas entran en `pnpm test`, que la CI ya corre), `mobile`, `datos-ia` y `seguridad` (ver D6).

## Puntos de control

| # | Decisión del usuario | Recomendación |
|---|---|---|
| PC-1 | ✅arquitectura de este ADR, que revisa en parte el 0015 y el 0014 | - |
| PC-2 | ¿Las 30 plantillas de la tabla de D3 sirven como punto de partida? | Sí; AN-3 puede mover ejercicios sin volver al `arquitecto` mientras cumpla los límites |
| PC-3 | Terceros del ADR 0015: (a) mantener las poses de Everkinetic como reserva y **congelar EJ-2b** (clips con personas reales), o (b) retirar también las poses al terminar la ola 2 | **(a) ahora y (b) al llegar a 261/264.** Con (b), `media:fetch`, el repo de medios y la parte BY-SA dejan de hacer falta |
| PC-4 | Revisión de cada ola en la galería antes de pasar a `active` | Obligatoria: es la revisión técnica humana de `legal` §6 |
| PC-5 | Ejercicios R1 a R7 (bisagra pesada, barra sobre el cuerpo o la cara, sobre la cabeza, balísticos, peso corporal avanzado): ¿basta tu revisión o se exige una persona con formación, como en los clips? | Tu revisión con la casilla «coherente con los consejos»; `legal` lo confirma en AN-L |
| PC-6 | Fuera de las plantillas: `Turkish get-up` (demasiadas fases fuera del plano) y `Child's pose` y `Cat-cow`, que son estiramiento y movilidad aunque `isDemoEligible` las admite | `Turkish get-up` se queda con consejos (y poses si existen). `Child's pose` y `Cat-cow` se excluyen agregando `child's pose` y `cat-cow` a la regla en `isDemoEligible` (cambio de una línea en `shared`, dentro de AN-1). Así quedan 262 elegibles |

## Consecuencias

- **No cambian:** el esquema de PostgreSQL, la API, la versión de Dexie, la CSP, `_headers`, `vite.config.ts`, el service worker ni las dependencias npm. Tampoco `MUSCLE_MAP` ni sus reglas.
- **Cambia:**
  - `packages/shared` gana dos archivos (contrato y motor);
  - la web gana una carpeta de animación y una carpeta de datos;
  - `availability.ts` y `ExecutionPlayer` ganan la rama `own`.
- Si PC-6 se aprueba, `isDemoEligible` excluye 2 nombres más y quedan 262 elegibles.
- La precache crece unos 20 a 30 KB con gzip (chunk de la biblioteca y del reproductor).
- La hoja funciona sin conexión para todo ejercicio con animación propia, sin descargar nada.
- La galería de desarrollo no llega a producción (la ruta redirige a `/`; su código es pequeño y va en un chunk diferido).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Técnica mal representada en una animación escrita por un agente: riesgo de lesión y contradicción con los consejos (`legal` §6) | Nada pasa a `active` sin la revisión del usuario (PC-4) y la casilla «coherente con los consejos». Los rangos articulares atrapan valores imposibles. R1 a R7 según PC-5 |
| El 2D no representa bien los movimientos fuera del plano (aperturas, rotaciones, rotación externa) | Vista cenital como `front` con `rootRot`, `twist` como acortamiento del ancho de hombros, y `alt` y consejos como alternativa. Si la revisión lo rechaza, ese ejercicio queda con poses o consejos (D4) |
| Calidad visual pobre («monigote») | Estilo de `ux` (AN-U) con equipo dibujado y lado lejano en otro tono; revisión en la galería |
| Volumen de trabajo de 261 entradas | Patrones y montajes reutilizables (unos 150 B por ejercicio); dos olas; dos instancias en paralelo sobre archivos disjuntos |
| Pies o manos que «resbalan» al interpolar ángulos | Ancla exacta por cuadro (D2) y prueba de contactos a ≤ 1,5 unidades en 60 muestras por ciclo. El autor agrega un fotograma intermedio si hace falta |
| Consumo de batería en el gimnasio | El bucle se detiene al pausar, al ocultar la pestaña, al cambiar de pestaña de la hoja y al cerrarla. Verificación manual en iPhone (AN-4) |
| `ExecutionPlayer` del PR #45 ya es complejo | La rama `own` va al principio y en un componente aparte; el flujo de medios no cambia |
| El texto de crédito con «asistente de IA» puede no gustar | Lo fija `legal` (AN-L). El campo `author` permite `human` si una persona rehace un patrón |
| Dependencia del PR #45 sin fusionar | AN-1, AN-U, AN-T y AN-L no dependen de él. AN-2 espera la fusión |

## Alternativas descartadas

- **Canvas 2D:** no es accesible, no hereda el tema ni `forced-colors`, y jsdom no lo implementa (D2).
- **Lottie u otra biblioteca de animación:** es una dependencia nueva con su reproductor, la licencia de LottieFiles está «en espera» según `legal` (§7), y no aporta nada al rig.
- **SMIL (`<animate>` en el SVG):** no se puede probar sin navegador, la pausa y la velocidad son poco fiables entre navegadores y no resuelve el ancla.
- **Animación esquelética 3D (three.js o glTF):** dependencia pesada, fuera de «1 a 3 KB» y de «vectorial simple».
- **Generar o «interpolar» las poses de Everkinetic:** sería una adaptación BY-SA (`legal` D-EJ-L09) y no es propio.
- **Rotoscopia de vídeos abiertos (aunque sean CC BY):** contradice «sin calcar terceros».
- **Servir la biblioteca desde la API (`GET /catalog`):** exige un campo o una tabla nuevos, migración y sincronización para algo que depende del dibujo de la web (mismo motivo que la D2 del ADR 0014).
- **Una animación completa por ejercicio, sin patrones:** unas 8 veces más datos y revisión, sin reutilizar montajes.

## Revisar si

- la revisión de PC-4 rechaza muchos movimientos fuera del plano: evaluar un tercer `view: 'top'` o un acortamiento (`scale`) por segmento, como cambio menor del esquema JSON, sin migración;
- se quiere resaltar en la propia figura el segmento que trabaja: hace falta una tabla músculo → segmento, que duplicaría el mapa;
- la biblioteca pasa de 160 KB o de 32 patrones: dividir el chunk por patrón (`import.meta.glob` diferido por archivo);
- se retiran todos los medios de terceros (PC-3 b): simplificar `ExecutionPlayer` y retirar `media:fetch`.

## Actualización 2026-12-25: figura v2

El dibujo de la figura y del equipo sigue ahora la especificación [figura-v2.md](../ux/animaciones/figura-v2.md): siluetas fijas por segmento que se mueven con `transform`.

- **No cambian** el contrato (formato y esquema del JSON) ni el motor de `packages/shared`.
- **Sí cambian los valores de un patrón:** en `patterns/push-up.json` se ajustaron la muñeca, `rootRot`, `shoulder` y `rootY` para que la mano abierta apoye. Los otros 22 archivos quedan igual.

| Medida (2026-12-25) | Valor | Límite |
|---|---|---|
| Biblioteca de patrones (23 archivos de la ola 1, tal como están en el repositorio) | 151 405 B | 163 840 B (`libraryMaxBytes`); ver la decisión pendiente |
| JSON de una animación resuelta | Cumple en todos los ejercicios (`library.data.test.ts`) | 3 072 B (`resolvedMaxBytes`) |
| `defs` del SVG, por instancia | 3,0 a 3,4 KB | Sin límite propio: solo en memoria |
| SVG resuelto completo, por instancia | 10,2 a 13,0 kB (media 11,3) | Sin límite propio: solo en memoria |
| Código compartido de figura y equipo (`figure.ts` + `FigureSvg`, minificado) | 19 238 B | 25 KB (NF-25): cumple |
| Lo anterior más reproductor, reloj, minimapa y crédito | 23 445 B | Sin límite propio |
| Lo anterior más `PlayerControls` | 25 457 B | Sin límite propio. Si el límite de 25 KB se aplicara al conjunto, estaría agotado: quedan 143 B con 25 600 B y se pasa por 457 B con 25 000 B |
| Precache frente a `develop` | 1268,05 → 1277,35 KiB (+9,30 KiB); 1277,67 KiB en la última medición | + 60 KB (D6); ver la decisión pendiente |

El límite de 3 KB por animación se aplica al JSON resuelto, no al SVG que se genera a partir de él.

## Decisión pendiente: presupuesto de la biblioteca para la ola 2

**Estado: sin decidir. Decide el usuario.** Bloquea la ola 2 (AN-3c), no la ola 1.

### Situación

Cifras medidas sobre el commit `f998715`. Hay una corrección de `push-up.json` en curso, sin commit, que en este momento suma 1 241 B a la fuente (152 646 B) y 1 067 B al JSON minificado (114 318 B). No cambia la recomendación; hay que volver a medir al cerrarla.

| Dato | Valor |
|---|---|
| Biblioteca en `f998715` | 151 405 B de 163 840 B (margen 12 435 B); 232 ejercicios, media 653 B |
| Ola 2 | 29 ejercicios ≈ +18,9 KB → **170 331 B, 6 491 B sobre el límite** |
| Margen por archivo (máximo 10 240 B) | `row.json` 49 B; `elbow-flexion.json` 79 B |
| NF-25 y CA-122 («conjunto ≤ 150 KB») | Con 153 600 B (KB de 1 024) quedan 2 195 B; con 150 000 B (decimal) ya se supera por 1 405 B |

- La estimación de la ola 2 es optimista. Son 7 patrones nuevos con pocos ejercicios, y los 5 archivos actuales de 4 a 6 ejercicios promedian 818 B por ejercicio. Con esa media se llega a unos 175 KB.
- Los 29 ejercicios van en archivos nuevos. El margen de `row.json` y `elbow-flexion.json` no frena la ola 2, pero sí cualquier corrección de esos dos patrones.

**Se mide el archivo fuente, no lo que se descarga.** El límite cuenta espacios y saltos de línea que el build elimina:

| Medida de los mismos 23 archivos | En `f998715` | Con la ola 2 (estimado) |
|---|---|---|
| Fuente en el repositorio (lo que mide la prueba) | 151 405 B | 170 a 175 KB |
| JSON minificado (`JSON.stringify`) | 113 251 B | ≈ 127,5 KB |
| Chunk `library-data` compilado | 102 932 B (17 425 B con gzip) | ≈ 116 KB |

CA-122 dice «Given la compilación, When se mide», así que la medida que pide el requisito es la del build.

### Opciones

| Opción | Efecto en el presupuesto | Sin conexión (NF-27, CA-121) | Costo |
|---|---|---|---|
| **a1. Un chunk por patrón, todos en la precache** | **Ninguno:** los bytes totales son los mismos o algo más. Con gzip empeora: unos 29 KB en 23 piezas frente a 17,5 KB juntas (medido sobre el JSON minificado) | Cumple | Hace falta un índice `nameEn` → patrón y estado, porque `ExecutionButton` decide con la biblioteca completa si se muestra. La carga pasa a ser por ejercicio. A favor: se interpreta solo lo que se abre, y una versión nueva solo baja los patrones que cambiaron |
| **a2. Un chunk por patrón, con precache selectiva** | Baja la precache | **No cumple:** una animación no vista no existiría sin conexión. NF-27 exige el 100 % desde la primera apertura | Lo de a1, más una caché en tiempo de ejecución (que NF-27 excluye) y cambiar los requisitos |
| **b1. Compactar los archivos del repositorio** | Ahorra 38 154 B (25,2 %): 113 251 B hoy y ≈ 127,5 KB con la ola 2. **No cambia lo que se descarga** | Cumple | Los diffs quedan en una línea por archivo y la revisión de ángulos se vuelve impracticable |
| **b2. Medir el JSON minificado y dejar la fuente legible** | Las mismas cifras que b1. `row.json` pasa a 9 017 B y `elbow-flexion.json` a 9 047 B (margen de unos 1,2 KB cada uno) | Cumple | Dos líneas en `library.data.test.ts` y el valor de `libraryMaxBytes` |
| **c. Subir `libraryMaxBytes`** | Cabe con unos 180 KB | Cumple | Se aleja más de los 150 KB de NF-25 y habría que cambiar el requisito. No arregla el máximo por archivo |

### Precache (D6: ≤ + 60 KB)

- Los +9,30 KiB se miden contra `develop`, que ya incluye la ola 1. No miden el costo total de las animaciones.
- D6 no dice si los 60 KB son con o sin compresión. Sin comprimir, el chunk de la biblioteca (102 932 B) ya los supera por sí solo. Con gzip, la biblioteca y el chunk de `ExecutionButton` suman unos 23 KB y cumplen.
- La ola 2 agrega unos 13 KB sin comprimir, cerca de 2 KB con gzip.
- Solo a2 bajaría la precache, y no cumple NF-27.

### Recomendación

**b2, con el límite bajado a 153 600 B** (150 KB de 1 024 B, la misma unidad que `resolvedMaxBytes` y `patternFileMaxBytes`).

- Es el cambio más pequeño: no toca la carga, el service worker ni los datos, y la ola 2 cabe con unos 26 KB de margen.
- Deja una sola cifra en los requisitos y en el código.
- Cambia la vara de medir, no el peso. Es legítimo porque CA-122 pide medir la compilación y el límite baja en vez de subir, pero el usuario debe aceptarlo a sabiendas.
- **a1 no se recomienda como solución al presupuesto**, porque no reduce el total. Conviene retomarla si interpretar la biblioteca resulta lento en un teléfono de gama media (sin medir hoy) o si se supera el límite nuevo.

### Qué debe decidir el usuario

1. La opción: b2 (recomendada), a1, b1 o c.
2. La unidad de NF-25 y CA-122: 153 600 B (recomendada) o 150 000 B. Con b2, la ola 2 cabe en las dos.
3. Si «conjunto» incluye el código de la figura. Con b2 y la ola 2, sumar los 25 457 B del reproductor da ≈ 152,9 KB: casi sin margen con 153 600 B y por encima de 150 000 B. Se recomienda mantenerlos separados, porque ese código ya tiene su propio límite de 25 KB.
4. Si los + 60 KB de D6 se miden con gzip (recomendado) o sin comprimir.

Si se elige b2, `frontend` cambia la prueba, `backend` cambia `libraryMaxBytes` en `packages/shared` y `pm` precisa NF-25 y CA-122. Hasta entonces siguen vigentes los límites actuales y el criterio de «Revisar si».

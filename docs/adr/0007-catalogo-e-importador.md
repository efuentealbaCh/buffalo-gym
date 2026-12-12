# 0007. Catálogo: importador independiente de la fuente; fase 1 con la lista propia en CSV

- Estado: **Aprobado** (✅arquitectura, 2026-12-06). No es asesoría legal: la fase 2 (imágenes de terceros) depende de P-25 y de `legal`.
- Fecha: 2026-12-05. Revisado el 2026-12-06 con P-01:
  - la fase 1 usa la lista propia `catalog/own/nombres-ejercicios.csv`;
  - una ilustración genérica por parte del cuerpo;
  - sin instrucciones (P-24);
  - las imágenes de terceros salen del alcance actual.
- Revisado por [0014](0014-ficha-visual-mapa-consejos-imagenes.md) (Propuesto, 2026-12-12): consejos de técnica en `instructions` (tupla de 4 desde `catalog/own/tecnica.csv`, sin migración), mapa muscular en `packages/shared/src/muscle-map.ts` y, en la fase 2, imágenes como estáticos de la web, sin tablas ni endpoint.
- Entradas: [contenido de ejercicios](../investigacion/contenido-ejercicios.md), [catálogo RepDB](../investigacion/catalogo-repdb.md); requisitos CAT-01 a CAT-09, CA-08 a CA-11, CA-40 a CA-42, CA-73, CA-74, P-01, P-24, P-25 y NF-14

## Contexto

La fase 1 del catálogo son 285 nombres propios en un CSV versionado en el repositorio público (CAT-09):

- Separador `;` y listas con `|`.
- Columnas: `nombre;nombre_en;parte_cuerpo;musculo_principal;equipamiento;alias`.
- Los valores están en español libre y hay que llevarlos a una taxonomía cerrada.
- El CSV no trae identificador, tipo de registro, músculos secundarios, instrucciones ni imágenes.

La fase 2 sumará imágenes, de RepDB (licencia restrictiva, que no se puede publicar en el repositorio) o SVG propios, e instrucciones. El diseño no debe depender de cuál se elija.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Importador de línea de comandos con adaptadores por fuente; catálogo en Postgres servido por la API con sesión (elegida)** | Se cambia o suma una fuente sin tocar el modelo ni la app. Los ids estables viven en la base, donde la API valida las referencias de rutinas e historial. Una fuente restringida en la fase 2 no llega a una URL pública ni al repositorio | El dueño ejecuta la carga desde su equipo. La primera descarga del catálogo pasa por la API |
| B. Catálogo como JSON dentro del build de la web | Más simple en la fase 1, porque la lista es propia y pública | No sirve para una fuente restringida (fase 2). La API igual necesita los ids para validar referencias, así que habría dos copias, y cada cambio de la lista obliga a publicar la web |

## Decisión

### Flujo del importador

Vive en `apps/api/src/catalog-import`:

```text
fuente (catalog/own/ en el repo; en la fase 2, data/<fuente>/ fuera del repo)
  -> adapter.read(path)       : AsyncIterable<RawRecord>
  -> adapter.map(raw)         : CatalogCandidate | MapError (usa <fuente>.mapping.ts)
  -> overrides                : catalog/own/overrides.csv (datos propios, en el repo)
  -> validate                 : zod CatalogExerciseInput + reglas CAT
  -> plan                     : diferencias contra la base por (source_id, source_key)
  -> apply (una transacción)  : upsert de catalog_sources y catalog_exercises; nueva catalog_versions
  -> report                   : consola + data/reports/<fecha>-<fuente>.json (ignorado por git)
```

**Comandos:**

| Comando | Qué hace |
|---|---|
| `pnpm catalog:check` | Hace `read`, `map`, `overrides` y `validate` sin base. Termina con código distinto de 0 si se rechaza alguna fila o falla una regla CAT obligatoria. Corre en la CI (ADR 0012) |
| `pnpm catalog:import -- --source own` | Aplica sobre la base |
| `pnpm catalog:validate` | Mide las reglas sobre la base (CA-40) |

**Contrato del adaptador:**

- `{ id, meta: { name, licenseName, licenseUrl, attributionText, attributionUrl, redistributable }, read(path), map(raw) }`.
- El núcleo no conoce ninguna fuente.
- Si `redistributable` es falso, el núcleo se niega a leer una ruta dentro del repositorio que no esté bajo `data/` (ADR 0012).

### Adaptador `own` (fase 1, CA-74)

**Lectura:**

- UTF-8, separador `;` y una cabecera exacta de 6 columnas; si la cabecera es distinta, falla todo el archivo.
- Las listas (`equipamiento`, `alias`) se separan por `|`. Cada elemento se recorta, se quitan los vacíos y se eliminan los repetidos.

**Clave estable:** `source_key` = slug de `nombre_en`, en minúsculas ASCII y con guiones. Por ejemplo, `Barbell bench press` da `barbell-bench-press`. Los 285 `nombre_en` son únicos (verificado el 2026-12-06).

- Se usa `nombre_en` y no `nombre` porque el nombre en español se va a corregir con vocabulario de Chile (CAT-02).
- Regla: **`nombre_en` no se edita**. Si hay que corregirlo, se agrega la línea `clave_vieja;clave_nueva` a `catalog/own/reemplazos.csv`. El importador marca la clave vieja como `retired` con `replaced_by` apuntando a la nueva, y así las rutinas y el historial siguen siendo válidos.

**Mapeo:** se comparan los valores normalizados (minúsculas, sin tildes y sin espacios sobrantes) con las tablas de abajo, en `own.mapping.ts`. Un valor sin mapeo rechaza la fila con el motivo y el valor.

**`overrides.csv`** (`nombre_en;tipo_registro;nucleo;musculos_secundarios;revisado`) completa lo que el CSV no trae:

- `tipo_registro`: `peso_reps`, `reps`, `tiempo` o `distancia_tiempo`;
- `nucleo`: `si`/`no` (CAT-02);
- los músculos secundarios, como lista con `|`;
- `revisado`: si una persona revisó el texto.

Sin override, el tipo de registro es **`weight_reps`**, como piden los requisitos.

**Informe de revisión.** El informe lista aparte, para que el usuario los revise y los pase a `overrides.csv`:

- Sospechosos de **tiempo o distancia**, por estos criterios:
  - parte del cuerpo `cardio`;
  - equipamiento `ninguno`;
  - nombres con «plancha», «hold», «estiramiento», «postura», «gato-vaca», «movilidad», «colgarse», «sentadilla profunda» o «paseo del granjero».
- Sospechosos de **solo reps**, cuando el único equipamiento es `peso corporal`. Esto es una propuesta del arquitecto, porque con `weight_reps` el peso es obligatorio (CA-66).

**Validación por fila. Se rechaza con su motivo:**

- `nombre` vacío o de más de 80 caracteres;
- `nombre` o `nombre_en` repetidos;
- parte del cuerpo, músculo o equipamiento sin mapeo;
- sin equipamiento;
- un alias de más de 40 caracteres o más de 20 alias.

Las filas válidas se aplican y las rechazadas se informan (CA-74, CAT-08). Repetir la carga no duplica nada, porque se hace upsert por `(source_id, source_key)` (CA-42).

**Fuente:**

| Campo | Valor |
|---|---|
| `id` | `own` |
| `name` | «Lista propia de Buffalo Gym» |
| Licencia | Apache-2.0, la del repositorio (AQ-06) |
| `attribution_text` | «Nombres de ejercicios escritos para Buffalo Gym» |
| `redistributable` | `true` |

En «Créditos» se indica que los nombres son propios (CA-11).

### Taxonomía (`packages/shared/src/taxonomy.ts`)

Los códigos están en inglés y las etiquetas en español de Chile. Cada músculo tiene un grupo, que es la parte del cuerpo con que se agrupa en la UI. Esa relación no se exige al validar: por ejemplo, «Flexiones diamante» es de pecho con tríceps como músculo principal.

**Partes del cuerpo** (8, también con CHECK en la base):

| CSV | Código |
|---|---|
| pecho | `chest` |
| espalda | `back` |
| hombros | `shoulders` |
| brazos | `arms` |
| piernas | `legs` |
| abdomen | `abs` |
| cuerpo completo | `full_body` |
| cardio | `cardio` |

**Músculos** (34 códigos para los 35 valores del CSV; «hombros» y «deltoides» se unen). Sin sinónimos duplicados: las regiones como «pectoral superior» se mantienen porque no son sinónimos.

| Grupo | Código (CSV, si difiere de la etiqueta) |
|---|---|
| `chest` | `pectorals` (pectoral), `upper_pectorals` (pectoral superior), `lower_pectorals` (pectoral inferior) |
| `back` | `lats` (dorsal ancho), `traps` (trapecio), `mid_traps` (trapecio medio), `spinal_erectors` (erectores), `thoracic_spine` (columna torácica; etiqueta «Columna torácica (movilidad)») |
| `shoulders` | `deltoids` (deltoides, hombros), `front_delts` (deltoides anterior), `side_delts` (deltoides lateral), `rear_delts` (deltoides posterior), `rotator_cuff` (manguito rotador) |
| `arms` | `biceps` (bíceps), `triceps` (tríceps), `brachialis` (braquial), `brachioradialis` (braquiorradial), `forearms` (antebrazo) |
| `legs` | `quadriceps` (cuádriceps), `hamstrings` (isquiotibiales), `glutes` (glúteos), `glute_medius` (glúteo medio), `adductors` (aductores), `hip_flexors` (psoas; etiqueta «Flexores de cadera (psoas)»), `calves` (pantorrillas), `soleus` (sóleo), `tibialis_anterior` (tibial anterior), `ankle` (tobillo; etiqueta «Tobillo (movilidad)») |
| `abs` | `rectus_abdominis` (recto abdominal), `lower_abs` (recto abdominal inferior), `obliques` (oblicuos), `core` (core) |
| `full_body` | `full_body` (cuerpo completo) |
| `cardio` | `cardiovascular` (sistema cardiovascular) |

**Equipamiento** (40 códigos para los 41 valores del CSV; «mancuerna» y «mancuernas» se unen):

| Tipo | Código (CSV) |
|---|---|
| Barras y pesos | `barbell` (barra), `ez_bar` (barra Z), `trap_bar` (barra hexagonal), `pullup_bar` (barra de dominadas), `dumbbell` (mancuerna, mancuernas), `kettlebell`, `plate` (disco), `added_weight` (lastre) |
| Bancos y soportes | `bench` (banco), `incline_bench` (banco inclinado), `decline_bench` (banco declinado), `preacher_bench` (banco predicador), `hyperextension_bench` (banco de hiperextensiones), `captains_chair` (silla romana), `rack`, `parallel_bars` (paralelas) |
| Máquinas | `machine` (máquina), `smith_machine` (máquina Smith), `cable` (polea), `landmine` |
| Accesorios | `rings` (anillas), `band` (banda), `stability_ball` (balón suizo), `medicine_ball` (balón medicinal), `ab_wheel` (rueda abdominal), `box` (cajón), `sliders` (deslizadores), `sled` (trineo), `battle_ropes` (cuerdas de batalla), `jump_rope` (cuerda de saltar) |
| Cardio | `treadmill` (cinta de correr), `stationary_bike` (bicicleta estática), `spin_bike` (bicicleta de spinning), `bicycle` (bicicleta), `elliptical` (elíptica), `rowing_machine` (remo ergómetro), `stair_climber` (escaladora), `pool` (piscina) |
| Sin equipo | `bodyweight` (peso corporal), `none` (ninguno; etiqueta «Sin equipamiento») |

Para el filtro «Mi gimnasio» (CA-15), `bodyweight` y `none` siempre cuentan como disponibles.

**Tipos de registro:**

| Código | Etiqueta |
|---|---|
| `weight_reps` | Peso y reps |
| `reps` | Reps |
| `time` | Tiempo |
| `distance_time` | Distancia y tiempo |

### Imágenes e instrucciones

- **Fase 1 (CA-73):** 8 ilustraciones genéricas propias, una por parte del cuerpo, en SVG con el estilo «Brasa», diseñadas por `ux`.
  - Van en `apps/web/src/assets/illustrations/<código>.svg`, dentro del build y precacheadas, así que funcionan sin conexión (CA-32).
  - Su texto alternativo es «Ilustración genérica: <parte del cuerpo>».
  - La fase 1 no crea ninguna tabla ni endpoint de imágenes.
- **Instrucciones (P-24):** no hay en el MVP. La columna `instructions` existe vacía, con `CHECK (cardinality = 0 OR cardinality >= 3)`.
- **Fase 2 (P-25):** cuando se decida la fuente, se agregará con una migración aditiva:
  - **RepDB**, si el usuario consulta a support@repdb.co y `legal` aprueba: adaptador `repdb` con los datos solo en `data/repdb/`, y las imágenes servidas con sesión desde Postgres (`bytea`) por `GET /api/catalog/images/:id`.
  - **SVG propios:** estáticos de la web.

  Las imágenes de terceros quedan fuera de alcance por ahora.

### Reglas CAT y su comprobación

| Regla | Se comprueba con |
|---|---|
| CAT-01: 285 publicables | `catalog:check` y `catalog:validate` |
| CAT-02: lista núcleo | `nucleo` en `overrides.csv`. La revisa el usuario (CA-41) |
| CAT-03: imágenes | Se informa como «fase 2», sin fallar |
| CAT-04: cobertura | Se informa por grupo, con la lista de excepciones |
| CAT-05: idioma | Una heurística marca nombres que parecen solo en inglés («Face pull», «Muscle-up», «Hollow hold») como advertencia para revisión, sin fallar |
| CAT-06: fuente y licencia | Toda fila tiene fuente con licencia |
| CAT-07: no tocar datos de usuarios | El importador nunca escribe en tablas de usuarios. Prueba de integración: cargar dos veces no cambia nada del usuario |
| CAT-08: carga repetible e informe | Informe de rechazados |
| CAT-09: formato | El CSV se versiona. Los ejercicios que se agreguen siguen las mismas 6 columnas |

### Ids estables y reemplazos (CAT-07)

- `catalog_exercises.id` (uuid) se asigna en la primera carga. Las siguientes actualizan por `(source_id, source_key)`.
- Lo que desaparece de la fuente se marca `retired` y nunca se borra.
- Las rutinas y las sesiones guardan una copia del nombre, así que editar el catálogo no altera el pasado.

## Consecuencias

- Un clon limpio ya trae el catálogo completo de la fase 1. CA-38 se cumple con `pnpm catalog:import -- --source own`.
- El catálogo pesa menos de 1 MB en la base y unos 100 KB de JSON por descarga (ADR 0003).
- `overrides.csv` y `reemplazos.csv` son datos propios y públicos, y se versionan.
- La fase 2 con RepDB vuelve a traer los riesgos de licencia, los respaldos con datos restringidos y la salida de imágenes por Render. Se decide entonces.

## Revisar si

Se decide la fuente de imágenes (P-25), se agregan instrucciones (P-24) o el repositorio pasa a privado.

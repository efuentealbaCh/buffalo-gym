# Contenido de ejercicios: catálogo de openGym y alternativas

- Fecha de consulta de todas las fuentes: 2026-12-05
- Decisión que informa: de dónde sale el contenido de ejercicios de la app (texto, taxonomía, media, mapa muscular). La decisión es de `pm` y del usuario.
- Evidencia que la cambiaría: términos oficiales de AscendAPI/ExerciseDB y de Gym visual leídos en su origen; si el repo será público; origen real de textos e imágenes de cada fuente.
- No es asesoría legal. Las citas web provienen de resúmenes automáticos de cada página; hay que releer el texto original antes de incorporar contenido.

## Resumen

1. La media de openGym (Gym visual) no se puede usar en una app independiente sin licencia propia, ni alimentar a una IA con ella. Confirmado en openGym y en el dataset intermedio. Confianza alta.
2. La MIT de `hasaneyldrm/exercises-dataset` **excluye expresamente la media**. Declara cubrir el texto de instrucciones y la estructura, pero a la vez no reclama propiedad del contenido subyacente y no menciona ExerciseDB. openGym dice que ese texto viene de ExerciseDB v1, cuya documentación gratuita indica uso no comercial con atribución. La cadena de la MIT sobre el texto es **dudosa**. Confianza media.
3. El resto del texto de openGym es AGPL-3.0: copiarlo no es compatible con publicar bajo Apache-2.0.
4. Ninguna alternativa revisada reúne a la vez licencia permisiva limpia, buen español, media animada y procedencia verificada. Las opciones se comparan en la matriz.

## Hechos

### 1. Catálogo de openGym (clon local, solo lectura)

Rutas relativas a la raíz del clon. Repositorio original: https://github.com/DuarteSantos8/openGym

**Licencias** (`NOTICE.md`, `catalogue/README.md`, `catalogue/media/NOTICE.md`)

| Parte | Licencia declarada |
|---|---|
| Código | AGPL-3.0, con permisos adicionales para tiendas de apps y SDK de Garmin |
| Media (`catalogue/media/`) | © Gym visual, licenciada solo para openGym. Terceros no pueden reutilizarla, extraerla ni integrarla en apps independientes. Prohibido usarla para entrenar, alimentar o dar prompts a IA. Un fork no comercial de openGym puede conservar la de 180 px sin modificar |
| Texto de entradas `textSource: "exercisedb"` | Nombres, músculos e instrucciones: ExerciseDB v1 (AscendAPI), vía `hasaneyldrm/exercises-dataset`, bajo MIT |
| Resto (ejercicios nuevos, descripciones, correcciones de mapa muscular, traducciones) | AGPL-3.0, según `NOTICE.md` |
| Geometría del mapa muscular (`frontend/src/lib/body-paths.js`) | Derivada de MuscleMap (MIT, © 2026 Melih Colpan), convertida de Swift a JSON y sin subgrupos |

**Esquema** (`scripts/catalogue/validate.mjs`; un JSON por ejercicio en `catalogue/exercises/<id>.json`)

| Campo | Notas |
|---|---|
| `id` | 4 o 5 dígitos, permanente |
| `name` | inglés en minúsculas |
| `bodyPart` | 11 valores: back, cardio, chest, lower arms, lower legs, neck, shoulders, upper arms, upper legs, waist, full body |
| `equipment` | 35 valores |
| `target` | 25 valores |
| `secondaryMuscles` | lista sobre 44 valores, con sinónimos (p. ej. `lats` y `latissimus dorsi`) |
| `category` | opcional, 12: strength, stretching, mobility, plyometrics, cardio, olympic, calisthenics, pilates, yoga, combat, isometric, rehab |
| `description`, `instructions[]` | el README pide 4 a 7 pasos; el validador exige al menos 2 en texto no importado |
| `muscleMap` | opcional: `primaries`, `secondaries`, `weights` (0 a 1), `bodyPart`; 22 músculos dibujables |
| `hold`, `assisted`, `track`, `needs`, `machineKind` | comportamiento de registro y equipo (`machineKind`: 28 valores, obligatorio en máquinas) |
| `femaleVariant`, `maleVariant`, `variantOf` | enlaces entre dibujos masculino y femenino |
| `textSource` | solo `exercisedb` |

**Volumen**

| Medida | Valor |
|---|---|
| Archivos en `catalogue/exercises/` | 6554 |
| Variantes de dibujo (`variantOf`) | 922 |
| Ejercicios con texto propio | 5632 |
| Con `textSource: "exercisedb"` | 1322 (`NOTICE.md` y `README.md` dicen 1324; diferencia de 2 sin explicar) |

**Idiomas:** inglés base más 23 archivos en `catalogue/i18n/`: ar, bn, cs, da, de, es, fa, fr, hi, hu, it, ja, ko, pl, pt, pt-BR, ru, sv, th, tr, uk, zh, zh-TW.

**Español (`es.json`):** 5632 líneas `"name"`, 1249 `"instructions"` y 1 `"description"`. Es decir, hay nombres para casi todo, instrucciones para una minoría (cerca de 22 %) y prácticamente ninguna descripción.

**Posible contradicción en el español:** la instrucción en español del ejercicio `0001` en openGym empieza igual que la que muestra el README de `hasaneyldrm/exercises-dataset` ("Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo."). `NOTICE.md` afirma que todas las traducciones se escribieron para openGym (AGPL). Solo se comparó esa frase.

**Origen de entradas nuevas:** `scripts/catalogue/drafts-from-pack.py` genera borradores (id, sexo, título legible, categoría) a partir de los nombres de archivo del paquete de Gym visual; `import-drafts.mjs` incorpora el texto redactado a partir de ellos.

**Formato de media:** `media/still/<id>.webp` y `media/clip/<id>.mp4`, 180 px como máximo en el repo. Se informó que la media LFS no estaba descargada; `.gitattributes` no declara LFS y no se hallaron punteros LFS. No se abrió ningún archivo de media, por la prohibición de uso con IA.

### 2. Estadísticas del catálogo openGym (5632 ejercicios, sin variantes)

Obtenidas contando coincidencias en los JSON; `bodyPart` según `catalogue/browse/README.md`.

| Parte del cuerpo | Ejercicios | % |
|---|---|---|
| upper legs | 1605 | 28,5 |
| waist | 863 | 15,3 |
| back | 720 | 12,8 |
| shoulders | 618 | 11,0 |
| upper arms | 561 | 10,0 |
| chest | 477 | 8,5 |
| full body | 251 | 4,5 |
| lower legs | 239 | 4,2 |
| lower arms | 139 | 2,5 |
| cardio | 93 | 1,7 |
| neck | 66 | 1,2 |

| Grupo muscular (`target`) | Ejercicios |
|---|---|
| upper back, lats, traps, spine | 771 |
| bíceps, tríceps, antebrazos | 705 |
| glutes | 685 |
| hamstrings, calves, adductors, abductors, hip flexors, shins | 663 |
| deltoides (4 valores) | 630 |
| abs | 608 |
| quads | 587 |
| obliques, serratus anterior, levator scapulae, cardiovascular system | 503 |
| pectorals | 480 |

| Equipamiento | Ejercicios |
|---|---|
| body weight | 2246 |
| dumbbell | 757 |
| cable | 446 |
| band + resistance band | 410 |
| barbell | 389 |
| leverage machine | 279 |
| kettlebell | 187 |
| sled machine, assisted, ez barbell, olympic barbell, trap bar | 159 |
| weighted | 148 |
| smith machine | 94 |
| stability ball | 71 |
| resto (19 valores) | 446 |

### 3. `hasaneyldrm/exercises-dataset`

- README: "Code, tooling, dataset structure, and instruction text are released under the MIT License". Media: "© Gym visual and redistributed here with permission, at 180×180". "This repository does not claim ownership of the underlying exercise content or media". También indica fines educativos y de investigación. [F1]
- LICENSE: excluye `images/` y `videos/` de la MIT; clonar no licencia la media. NOTICE: la reutilización se rige por los términos de Gym visual, con atribución "© Gym visual — https://gymvisual.com/". [F2][F3]
- 1324 ejercicios; campos `id, name, category, body_part, equipment, instructions, instruction_steps, muscle_group, secondary_muscles, target, media_id, image, gif_url, attribution, created_at`; miniaturas y GIF de 180×180. [F1]
- Instrucciones en 10 idiomas, incluido español (otra parte de la misma página dice 6). No explica cómo se tradujeron. [F1]
- El README no menciona ExerciseDB ni AscendAPI. [F4]
- Issue #96: el autor no puede confirmar que el permiso de Gym visual alcance apps comerciales de terceros. Issue #97 (uso comercial del texto MIT, 2026-11-25): sin respuesta visible. [F5][F6]

### 4. ExerciseDB (AscendAPI)

- Documentación V1 gratuita: GIF 180p, solo uso no comercial, atribución obligatoria; comercial requiere plan de pago. **Leído solo a través del extracto del buscador**: la carga directa no devolvió el texto. [F7]
- Guía de caché: en planes sin permiso explícito "you must not store any data returned by the API"; las URL de media rotan cada lunes. [F8]
- El repo `ExerciseDB/exercisedb-api` tiene LICENSE AGPL-3.0; su README remite a unos términos de uso que no se pudieron abrir (429 y 403). [F9][F10][F11]
- Cifras que no coinciden: 1500 (sitio, V1 gratis) [F12], "2,000+" (docs de AscendAPI) [F13], 1324 importados por openGym; plan Basic con 200 ejercicios y 2000 peticiones al mes [F14].

### 5. Gym visual

- Licencia comercial propietaria: pago único, uso en apps y webs permitido; prohíbe revender, redistribuir o poner la media disponible para descarga o reutilización, y usarla como base para generar contenido con IA. Solo cubre archivos comprados sin marca de agua. **Leído por extracto del buscador** (la página respondió 403). [F15]
- Precio de GIF animados: 3,6 USD de 1 a 9 y 0,9 USD desde 10, según extracto del buscador. [F16]

### 6. Alternativas

| Fuente | Ejercicios | Campos | Media | Español |
|---|---|---|---|---|
| free-exercise-db [F17][F18][F20] | "800+" (cerca de 870 según [F24]) | id, name, force, level, mechanic, equipment (12 + null), primaryMuscles y secondaryMuscles (17), instructions, category (7), images | fotos fijas JPG (2 en el ejemplo y según el repo de origen) | no declarado |
| wrkout/exercises.json [F19][F22] | no declarado | base del anterior | 2 imágenes por ejercicio | no declarado |
| wger [F25][F26][F27] | 979 en la API; 650 traducciones `es`; 402 imágenes; 178 videos | categoría, músculos, equipamiento, traducciones, alias, notas, imágenes, videos, licencia y autor | cobertura parcial | sí; 33 idiomas listados |
| RepDB free [F28][F29] | 708 | nombres, descripciones, instrucciones, consejos, categoría, fuerza, mecánica, dificultad, equipo, músculos, MET, etc. | 1231 ilustraciones WebP 512 px e iconos; sin animaciones en gratis | sí, completo según el proveedor |
| open-exercise-db (Cawlumm) [F24] | cerca de 870 | músculos, equipo, pasos, imágenes, traducciones, `license` y `source_url` por revisión | las de free-exercise-db | borrador hecho por LLM, marcado hasta revisión |
| open-exercise-illustrations [F30] | 415 (más 44 alias) | id, name, aliases, equipment, muscles, movementPattern, category, level, etc. | 796 WebP (inicio/fin), generadas con IA, sin revisión de entrenador | no mencionado |
| exercemus/exercises [F31] | no declarado | agrega wger y wrkout; licencia por ejercicio | URL de imagen y video | no declarado |
| MuscleMap [F32][F33] | no es catálogo | 22 músculos base y 14 subgrupos | trazados vectoriales en Swift (SwiftUI) | no aplica |
| react-native-body-highlighter [F34] | no es catálogo | partes del cuerpo | SVG para React Native; soporte web no declarado | no aplica |

Procedencia de free-exercise-db y wrkout:
- El mantenedor de free-exercise-db declara Unlicense pero escribió que no sabe de dónde vienen las imágenes y que su uso es "at your own risk". [F21]
- El `CONTRIBUTING.md` de wrkout dice que las imágenes se tomaron de internet, que el autor no tiene su copyright y desaconseja uso comercial. [F22]
- En el issue #305 de wrkout, un tercero atribuye contenido a Bodybuilding.com y lo califica de infractor; en 2025 el autor afirma que crea las imágenes él mismo en 3D (en el contexto de su producto de pago). Versiones contradictorias, sin resolver. [F23]

wger: código AGPL-3.0-or-later; datos de ejercicios "Creative Commons (see individual entries)" [F25]. La API lista CC-BY-SA 3, CC-BY-SA 4, CC0, CC-BY 4 y ODbL [F35]. En una muestra de 40 imágenes: 39 CC-BY-SA 3 y 1 CC-BY-SA 4; autores Everkinetic, wger.de, cshep442 o vacío [F36].

## Matriz de licencias

«Con Apache-2.0» se refiere a convivir con un proyecto Apache-2.0. La columna es una lectura del investigador, no un dictamen (ver S4).

| Fuente | Texto/datos | Media | Atribución | Con Apache-2.0 | En repo público | Seed o API | Riesgo de procedencia |
|---|---|---|---|---|---|---|---|
| openGym, texto propio | AGPL-3.0 | no aplica | aviso AGPL | no (copyleft; ASF lo clasifica X [F37]) | solo bajo AGPL | seed | bajo en licencia; nombres nuevos derivan de títulos de Gym visual |
| openGym, media | no aplica | Gym visual, solo openGym | obligatoria | no | no | ninguna | prohibido |
| hasaneyldrm, texto | MIT declarada | excluida | aviso MIT | sí, si la MIT es válida | sí, con la misma reserva | seed | **alto** |
| hasaneyldrm, media | no aplica | Gym visual con permiso a ese repo | "© Gym visual" | no | no sin licencia propia | ninguna | alto |
| ExerciseDB V1 API | términos AscendAPI: no comercial | igual | a AscendAPI | no como contenido incluido | no | solo API; sin almacenar en plan sin permiso | términos completos no leídos |
| Gym visual comprada | no aplica | comercial propietaria | según licencia | solo como activo aparte | no | archivos fuera del repo | bajo si se compra |
| free-exercise-db / wrkout, texto | Unlicense | no aplica | no exigida | sí (ASF A [F37]) | sí | seed | medio a alto |
| free-exercise-db / wrkout, fotos | no aplica | Unlicense declarada, origen desconocido | no exigida | nominalmente | desaconsejado | no recomendable como base | **alto** |
| wger | CC-BY-SA 3/4 y otras, por entrada | por entrada | autor, licencia, cambios; compartir igual [F38] | solo como datos separados con su licencia (ASF limita CC-BY-SA [F37]) | sí, separado y atribuido | API o volcado | medio (no auditado) |
| RepDB free | licencia propia [F29] | igual | enlace visible "Exercise data by RepDB (repdb.co)" | no es licencia abierta; solo uso dentro de la app | **no como dataset** (prohíbe republicar) | seed privado en la app | bajo a medio (declara obra propia) |
| open-exercise-db | CC0 | heredada de free-exercise-db | no exigida | sí en texto | sí | seed o autoalojado | igual que free-exercise-db; proyecto muy joven (3 estrellas, 39 commits) |
| open-exercise-illustrations | CC0 | CC0, IA | no exigida | sí | sí | seed | calidad anatómica sin validar |
| exercemus | repo MIT; contenido por ejercicio | por ejercicio | por ejercicio | caso a caso | caso a caso | seed | hereda wger y wrkout |
| MuscleMap | MIT | MIT | aviso MIT | sí | sí | convertir una vez | el origen del dibujo no se declara |
| react-native-body-highlighter | MIT | MIT | aviso MIT | sí | sí | adaptar | origen no declarado |

La licencia Apache 2.0 es compatible con GPLv3 [F39]; eso no permite redistribuir material AGPL bajo Apache-2.0.

## Combinaciones posibles (sin decidir)

| | A. Abierta, apta para repo público | B. Español e ilustraciones listas | C. Mayor volumen de instrucciones en español |
|---|---|---|---|
| Texto | free-exercise-db o open-exercise-db, con traducción revisada | RepDB free (708) | hasaneyldrm (1324, MIT declarada) |
| Media | open-exercise-illustrations (415, CC0) o ninguna | RepDB (fijas) | ninguna, o de otra fuente |
| Mapa muscular | MuscleMap desde el original | igual | igual |
| A favor | sin copyleft, redistribuible | español completo, poco trabajo | español ya escrito |
| En contra | dos catálogos que hay que emparejar a mano; español por revisar; procedencia del texto dudosa; imágenes IA sin revisión | datos fuera del repo público; atribución visible; licencia propia; sin animación | cadena de licencia dudosa y posible restricción no comercial de origen |
| Antes de elegir | medir solapamiento entre ambos | leer `LICENSE-DATA.md` completo | respuesta de AscendAPI sobre redistribución |

Complementos posibles a cualquiera: escribir contenido propio para los ejercicios que de verdad se usen (procedencia limpia, costo en tiempo); wger como fuente adicional en carpeta separada CC-BY-SA; comprar media a Gym visual y mantenerla fuera del repo.

## Supuestos (sin respaldo suficiente)

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S1 | Buffalo Gym no es un fork de openGym, así que la excepción de media para forks no comerciales no aplica | Confirmación del usuario |
| S2 | El uso es no comercial (usuario y quizá un amigo) | Confirmación del usuario. El uso personal no concede por sí mismo derechos sobre material ajeno |
| S3 | El repositorio es o será público bajo Apache-2.0 | Confirmación del usuario; cambia la viabilidad de B y de comprar media |
| S4 | Datos con otra licencia pueden convivir en un repo Apache-2.0 si van separados y rotulados | Revisión de `legal` |
| S5 | El español de openGym para las entradas importadas es el mismo de hasaneyldrm (y por tanto no sería obra AGPL de openGym) | Comparar por script los 1324 registros |
| S6 | free-exercise-db está solo en inglés | Inspeccionar `dist/exercises.json` |
| S7 | Comprar 1324 GIF a 0,9 USD costaría cerca de 1190 USD (cálculo propio; no incluye packs ni descuentos) | Cotizar en gymvisual.com y confirmar la licencia para PWA |
| S8 | Hechos como músculo o equipo tienen menos protección que el texto redactado y la selección de una base; varía por país | `legal` (Chile) |

## Preguntas sin respuesta

1. ¿Qué dicen los términos de uso completos de AscendAPI sobre redistribuir el texto de V1?
2. ¿Tenía `hasaneyldrm` derecho a licenciar ese texto bajo MIT? No se halló autorización de AscendAPI.
3. ¿Cuál es el texto íntegro de los "Terms and conditions of use" de Gym visual?
4. ¿Cuál es el origen real de textos e imágenes de wrkout/free-exercise-db?
5. ¿Qué calidad tiene el español de cada fuente? No se evaluó (solo se vieron muestras de openGym).
6. ¿Cuántos ejercicios de wger en español tienen imagen o video? No se cruzó.
7. ¿De dónde viene el dibujo de MuscleMap?

## Preguntas abiertas para el usuario (con valor asumido)

1. ¿Repo público? (asumido: sí)
2. ¿Habrá cobro o publicación en tiendas? (asumido: no)
3. ¿Es imprescindible la animación, o bastan imágenes fijas? (asumido: fijas bastan para empezar)
4. ¿Cuántos ejercicios se necesitan realmente? (asumido: cientos, no miles)
5. ¿Hay presupuesto para comprar media o datos? (asumido: no)
6. ¿Se aceptan ilustraciones generadas con IA? (asumido: sí, con revisión visual)
7. ¿Se usará IA sobre el contenido (coach, traducción)? (asumido: sí; excluye la media de Gym visual para ese fin)

## Confianza

| Hallazgo | Confianza |
|---|---|
| Estructura, campos y conteos de openGym | alta |
| Media de Gym visual no reutilizable | alta |
| Alcance declarado de la MIT de hasaneyldrm | alta |
| Validez de esa MIT sobre el texto | baja (no verificable) |
| Términos de ExerciseDB y Gym visual | media (extractos de buscador) |
| Cifras de alternativas | media (declaradas por cada proyecto; API de wger consultada) |
| Compatibilidad con Apache-2.0 | media, pendiente de `legal` |

## Siguiente paso recomendado

1. El usuario responde las preguntas abiertas 1 a 5.
2. Prueba comparativa: tomar unos 30 ejercicios habituales y medir en A, B y wger la cobertura, el español y las imágenes.
3. Si se considera C, preguntar por escrito a AscendAPI (support@ascendapi.com) y revisar con `legal`.
4. Con eso, `pm` define alcance.

## Fuentes (consultadas el 2026-12-05)

- F1 hasaneyldrm/exercises-dataset: https://github.com/hasaneyldrm/exercises-dataset
- F2 LICENSE del dataset: https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/LICENSE
- F3 NOTICE del dataset: https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/NOTICE.md
- F4 README del dataset: https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/README.md
- F5 Issue #96: https://github.com/hasaneyldrm/exercises-dataset/issues/96
- F6 Issue #97: https://github.com/hasaneyldrm/exercises-dataset/issues/97
- F7 ExerciseDB API V1 docs (vía buscador): https://oss.exercisedb.dev/docs
- F8 AscendAPI, caching: https://docs.ascendapi.com/guides/caching.md
- F9 ExerciseDB/exercisedb-api: https://github.com/ExerciseDB/exercisedb-api
- F10 LICENSE de exercisedb-api: https://raw.githubusercontent.com/ExerciseDB/exercisedb-api/main/LICENSE
- F11 Términos de uso (no accesibles): https://dub.sh/exercisedb-api-tos
- F12 exercisedb.dev: https://exercisedb.dev/
- F13 AscendAPI, introducción: https://docs.ascendapi.com/introduction
- F14 AscendAPI, quickstart: https://docs.ascendapi.com/quickstart.md
- F15 Gym visual, licencia (vía buscador): https://gymvisual.com/content/9-license
- F16 Gym visual, precios (vía buscador): https://gymvisual.com/content/6-price-rules
- F17 yuhonas/free-exercise-db: https://github.com/yuhonas/free-exercise-db
- F18 Esquema: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/schema.json
- F19 wrkout/exercises.json: https://github.com/wrkout/exercises.json
- F20 free-exercise-db README: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/README.md
- F21 free-exercise-db issue #2: https://github.com/yuhonas/free-exercise-db/issues/2
- F22 wrkout CONTRIBUTING: https://raw.githubusercontent.com/wrkout/exercises.json/master/CONTRIBUTING.md
- F23 wrkout issue #305: https://github.com/wrkout/exercises.json/issues/305
- F24 Cawlumm/open-exercise-db: https://github.com/Cawlumm/open-exercise-db
- F25 wger: https://github.com/wger-project/wger
- F26 wger API exerciseinfo: https://wger.de/api/v2/exerciseinfo/?limit=1 ; imágenes: https://wger.de/api/v2/exerciseimage/?limit=1 ; videos: https://wger.de/api/v2/video/?limit=1 ; español: https://wger.de/api/v2/exercise-translation/?language=4&limit=1
- F27 wger idiomas: https://wger.de/api/v2/language/?limit=50
- F28 RepDB/exercise-dataset: https://github.com/RepDB/exercise-dataset
- F29 RepDB licencia de datos: https://raw.githubusercontent.com/RepDB/exercise-dataset/main/LICENSE-DATA.md
- F30 open-exercise-illustrations: https://github.com/hitmanrepo/open-exercise-illustrations
- F31 exercemus/exercises: https://github.com/exercemus/exercises
- F32 MuscleMap: https://github.com/melihcolpan/MuscleMap
- F33 MuscleMap LICENSE: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/LICENSE
- F34 react-native-body-highlighter: https://github.com/HichamELBSI/react-native-body-highlighter
- F35 wger licencias: https://wger.de/api/v2/license/
- F36 wger muestra de imágenes: https://wger.de/api/v2/exerciseimage/?limit=40
- F37 ASF, licencias de terceros (política para proyectos de Apache, usada como referencia): https://www.apache.org/legal/resolved.html
- F38 CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/deed.en
- F39 GNU, lista de licencias: https://www.gnu.org/licenses/license-list.en.html

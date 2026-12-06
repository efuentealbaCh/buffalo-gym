# Catálogo RepDB: licencia, cobertura en español y calidad

- Fecha de consulta de todas las fuentes: 2026-12-05
- Decisión que informa: P-01 y opción A de `docs/requisitos/buffalo-gym-mvp.md` (condicionada a leer la licencia y revisar 30 ejercicios). Deciden `pm` y el usuario.
- Evidencia que la cambiaría: respuesta de RepDB que niegue servir datos desde la API propia o cachearlos; fallos de imagen frecuentes en la lista núcleo; dictamen de `legal`.
- No es asesoría legal. Las citas se obtuvieron con una herramienta que resume cada página; releer `LICENSE-DATA.md` en origen antes de adoptar.
- No se descargó el dataset al repo. Ver [Aviso sobre las imágenes vistas con IA](#aviso-sobre-las-imágenes-vistas-con-ia).

## Resumen

1. La licencia gratuita permite uso personal y comercial dentro de una app, con atribución visible. Prohíbe republicar o reempaquetar el dataset, también modificado, como dataset, repositorio de dataset o **API**. [R1]
2. PWA personal: permitido. API propia que solo alimenta la app: **no está resuelto en el texto gratuito**. Caché offline: no se menciona; es coherente con el uso dentro de la app. Conviene confirmar ambos por escrito.
3. Repo público con código y sin datos: no se identificó impedimento. Los riesgos están en lo que arrastre los datos (historial git, imágenes Docker, releases, endpoints o buckets abiertos).
4. 708 ejercicios, 708 con nombre en español y 708 con al menos una imagen (cálculo sobre estadísticas por columna). [R6]
5. Muestra de 30: el español se entiende pero necesita revisión; en 23 imágenes no se vio un problema evidente, 3 tienen un defecto de ejecución y 4 son dudosas.

## Hechos

### 1. Licencia gratuita (`LICENSE-DATA.md`) [R1]

| Tema | Texto |
|---|---|
| Uso | "Free for personal and commercial use inside applications." (apps, webs, investigación, sin costo) |
| Atribución | "Place a visible link — "Exercise data by RepDB (repdb.co)" — in your app's about/credits screen, your project's README, or your website footer." El `rel` es libre |
| Redistribución | "You may not republish, resell, or repackage the dataset — or a modified or derived dataset — as a dataset, dataset repository, or API." y "In-app use only." |
| Forks | Permitidos para contribuir de vuelta; no para republicarlos como dataset propio |
| Edición de imágenes | "Images may be resized, cropped, or recolored for in-app use." Las versiones reescaladas o sin fondo siguen bajo la prohibición de redistribuir |
| IA generativa | "The images may not be used as input, reference, or conditioning material for generative models", incluido restilizado, image-to-image, transferencia de estilo, ajuste fino y entrenamiento |
| Muestras premium | La carpeta `premium-samples/` es solo para evaluación |
| Garantía | "as is"; contenido informativo, no es consejo médico |
| Origen declarado | Producido por RepDB "with AI tools used as one of the steps"; declara no copiar ni derivar de datasets o bibliotecas de terceros; reclama derecho sui generis de base de datos (ley alemana) |
| Licenciante | Sergei Argutin, Berlín. support@repdb.co |

No se halló en el texto gratuito nada sobre: caché, offline, servidor propio, traducciones o correcciones del texto, revocación, cambios futuros de la licencia ni ley aplicable. Los términos del sitio dicen que la ley alemana rige la web y la licencia de RepDB, sin mencionar el nivel gratuito. [R5]

El README indica usar la copia alojada para pruebas y **empaquetar los archivos en producción**. [R2]

El archivo de licencia tiene al menos 8 commits entre 2026-06-29 y 2026-11-27. [R7]

**Licencia de pago, solo como contraste (no aplica a la gratuita).** La licencia Standard/Stills permite entregar registros e imágenes individuales a los usuarios del producto y prohíbe la disponibilidad masiva (archivo público, bucket abierto, descarga en bloque o proxy) [R4]. La web dice que se puede alojar y cachear offline [R8] y exponer endpoints desde un backend propio [R9]. Precios vistos: Stills 299 USD, Standard 499 USD, pago único; añaden 1024 px, quitan la atribución y Standard suma animaciones. [R2][R3]

La muestra previa de pago se ofrece para evaluar en prototipos bajo CC BY-NC; es otro paquete y no se descargó. [R8]

### 2. Cómo se aplica a Buffalo Gym (lectura del investigador, no dictamen)

| Escenario | Lectura | Confianza |
|---|---|---|
| PWA personal, usuario y algún amigo | Permitido, con atribución | alta |
| Imágenes y JSON incluidos en la app | Permitido; lo sugiere el propio README | alta |
| Caché offline (service worker, IndexedDB) | Coherente con "in-app use"; sin cláusula expresa | media |
| API propia que sirve el catálogo solo a la app, con sesión | Defendible como parte de la app, pero el texto prohíbe reempaquetar "as ... API" y no define el límite | **baja a media** |
| API o archivos estáticos accesibles sin sesión que permitan bajar todo | Riesgo alto de contar como redistribución | media |
| Repo público: código sí, datos no | Sin republicación; el README del proyecto puede llevar el crédito | media a alta |
| Datos o imágenes dentro del repo público, su historial, releases o imagen Docker pública | Republicación; no hacerlo | alta |
| Fixtures o capturas en el repo con contenido real | No tratado; usar datos inventados en tests | baja |
| Corregir o traducir el texto dentro de la app | No tratado para texto; un dataset modificado no se puede republicar | media a baja |
| Pasar las imágenes a una IA generativa (estilo, variantes, referencia) | Prohibido | alta |

Atribución mínima: enlace visible `Exercise data by RepDB (repdb.co)` apuntando a https://repdb.co, en la pantalla de créditos, el README o el pie [R1][R10]. La licencia pide uno de esos lugares.

### 3. Cobertura

| Medida | Valor | Cómo se obtuvo |
|---|---|---|
| Ejercicios gratuitos | 708 | [R2][R6] |
| Con `name_es` | 708 (0 nulos) | estadísticas de Hugging Face [R6] |
| Con descripción, instrucciones y consejos en español | declarado para todos [R2][R11]; **no contado**: esas columnas no aparecen en las estadísticas. En los tramos leídos no faltó ninguno | muestra |
| Con pose inicio y pico | 523 | [R6] |
| Con pose única (`main`) | 185 | [R6] |
| Con alguna imagen | 708 (523 + 185); cuadra con 1231 archivos | cálculo propio |
| Con equipamiento vacío | 217 (el CSV lo deja vacío en peso corporal [R11]; no se verificó que los 217 lo sean) | [R6] |
| Animaciones en el nivel gratuito | ninguna | [R2] |

El sitio lista 728 ejercicios (catálogo de pago) [R12]; el buscador mostró además 701 (npm) y 601 (un espejo). Parecen versiones distintas; no se verificó.

### 4. Muestra de 30 ejercicios [R13][R14][R15]

Se vieron 36 imágenes (30 ejercicios; ambas poses solo en press banca, sentadilla, peso muerto, hip thrust, jalón y flexión). El texto en español se leyó en 17 (uno parcial). El juicio visual lo hizo un modelo de IA, **no un entrenador**, y en la mayoría con una sola pose.

| Ejercicio (`id`) | Imagen | Español |
|---|---|---|
| `bench-press` | correcta; color de discos y soporte cambia entre poses | "Press de Banca con Barra"; 5 pasos; "Agarra la barra ligeramente más ancho" suena mal; "rack" |
| `squat` | correcta | "Sentadilla Trasera con Barra"; "Desrackea" |
| `deadlift` | **defecto**: en el inicio la cadera va muy alta y las piernas casi rectas, discos pequeños | "Peso Muerto con Barra"; "Bisagra en las caderas y agarra la barra" mal construida |
| `pull-up` | correcta; muestra un destello de marca de agua abajo a la derecha | "Dominada"; "jalando" |
| `barbell-row` | correcta | "Remo con Barra Inclinado"; claro y breve |
| `lat-pulldown` | **defecto**: la pose pico deja la barra a la altura de la cara; el texto pide llevarla al pecho | "Jalón al Pecho"; correcto |
| `hip-thrust` | **defecto**: la pose pico casi no difiere del inicio y no extiende la cadera | "Hip thrust con barra"; correcto |
| `leg-press` | correcta | "Prensa de Piernas"; bueno |
| `leg-extension` | correcta | bueno |
| `leg-curl` | correcta | "Curl de Piernas Tumbado"; bueno |
| `lateral-raise` | correcta | breve pero correcto; "Párate" |
| `dumbbell-shoulder-press` | correcta | completo y bueno |
| `barbell-curl` | correcta | bueno |
| `single-arm-db-row` | correcta | bueno |
| `push-up` | correcta en ambas poses | nombre "Push-Up" (no "flexión") |
| `plank` | correcta | "Plancha"; bueno |
| `dips` | correcta (solo pico) | "Fondos para Pecho" (leído en parte) |
| `ohp` | correcta | no leído |
| `front-squat` | correcta | no leído |
| `bulgarian-split-squat` | correcta | no leído |
| `lunge` | correcta | no leído |
| `romanian-deadlift` | correcta (discos pequeños) | no leído (nombre "Peso Muerto Rumano") |
| `wide-grip-seated-cable-row` | correcta; estilo algo más detallado | nombre "Remo en Polea Sentado en Agarre Ancho" |
| `db-bench-press` | correcta | no leído |
| `face-pull` | correcta | no leído |
| `seated-calf-raise` | correcta | no leído |
| `chin-ups` | dudosa: casi no se distingue el agarre supino del prono | no leído |
| `incline-bench-press` | dudosa: implemento ambiguo y banco con apoyo de pies propio de un declinado | no leído |
| `skull-crusher` | dudosa: la barra Z se ve incompleta | no leído |
| `tricep-pushdown` | dudosa: polea y cable sin estructura que los sostenga | no leído |

Observaciones transversales:
- Estilo muy consistente (mismo personaje sin rostro, fondo celeste, 512 px), legible en móvil. Una sola figura masculina en lo visto.
- El destello en `pull-up` se parece a la marca visible de Google Gemini (inferencia); es coherente con el uso de IA que declara la licencia.
- Texto: pasos cortos (4 a 6), muchos terminan en "Repite."; vocabulario mezclado ("Párate" y "jalar" junto a "Túmbate"); anglicismos ("Push-Up", "rack", "pad", "Hip thrust"); "barra Z" y "barra EZ" en el mismo ejercicio (`preacher-curl`). Vistos fuera de la muestra: "Clean and press con doble kettlebell", "Step Ups".
- Datos: en `hammer-curl` la descripción menciona el braquiorradial, que no figura en sus músculos; `hip-thrust` marca el glúteo medio como primario (discutible).
- Peso: los archivos vistos pesan entre 10 y 37 KB.

### 5. Comparación con free-exercise-db más traducción propia

| Criterio | RepDB free | free-exercise-db |
|---|---|---|
| Ejercicios | 708 | "800+" [R16] |
| Licencia | propia, no abierta; atribución | Unlicense [R16] |
| Datos en el repo público | no | nominalmente sí |
| Español | incluido; requiere revisión | no declarado; una búsqueda no halló traducción lista [R19] |
| Instrucciones | breves | en el ejemplo, 6 pasos detallados en inglés [R17] |
| Imágenes | ilustraciones homogéneas; defectos puntuales | fotos reales (850x567 en la vista) [R18] |
| Procedencia | declarada propia, asistida por IA | el mantenedor dice no saber el origen de las imágenes [R20]; en la foto de press banca vista, el short lleva un logotipo que parece de Bodybuilding.com, coherente con lo que denuncia un tercero [R21] |
| Ajuste a CAT-06 del borrador de requisitos | cumple en principio | las fotos quedan excluidas; el texto es dudoso |
| Trabajo para CAT-01 (300) y CAT-05 | revisar la lista núcleo | traducir y revisar al menos 300 y resolver imágenes |

## Supuestos (sin respaldo suficiente)

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S1 | Una API propia con sesión, usada solo por la PWA, cuenta como "in-app use" | Correo a support@repdb.co; `legal` |
| S2 | Guardar offline en el teléfono no es redistribuir | Misma consulta |
| S3 | Se pueden corregir y traducir los textos dentro de la app (incluso con IA sobre texto, P-11; la cláusula de IA solo nombra imágenes) | Misma consulta |
| S4 | La copia obtenida conserva los términos con que se bajó aunque la licencia cambie | `legal`; fijar commit y guardar copia de la licencia |
| S5 | Los 708 tienen instrucciones en español de al menos 3 pasos | Validación por script al cargar (CA-40) |
| S6 | Las 1231 imágenes pesan del orden de 20 a 30 MB, dentro de NF-04 (estimación desde la muestra) | Medir al descargar |
| S7 | Los defectos vistos son representativos; la tasa en el resto se desconoce | Revisión humana de la lista núcleo (CA-41) |
| S8 | Los `id` son estables entre versiones | Preguntar o comparar releases |

## Preguntas sin respuesta

1. ¿Dónde traza RepDB el límite entre backend de la app y "API" en el nivel gratuito?
2. ¿Qué protección tienen legalmente unas ilustraciones y textos asistidos por IA, y puede verificarse la declaración de origen propio? No hay forma de comprobarlo desde fuera.
3. ¿Cuál es la calidad en los 678 ejercicios no revisados?
4. ¿Cuántos registros tienen español incompleto? No se pudo contar sobre el archivo entero.
5. ¿La revisión visual de imágenes con un asistente de IA cae bajo la cláusula 5? El texto apunta a generar o recrear arte, pero dice "input, reference".

## Requisitos candidatos (para `pm`; solo si se adopta RepDB)

| ID | Candidato | Evidencia |
|---|---|---|
| RC-R1 | La app muestra un enlace visible de atribución con el texto exigido | [R1][R10] |
| RC-R2 | Ningún dato ni imagen de RepDB aparece en el repo, su historial, releases o artefactos públicos | [R1] |
| RC-R3 | El catálogo no se puede descargar en bloque sin sesión | [R1]; criterio expreso solo en la de pago [R4] |
| RC-R4 | Se registra la versión (commit) del dataset y una copia de su licencia | [R7] |
| RC-R5 | Ninguna imagen de RepDB se usa como entrada de modelos generativos | [R1] |
| RC-R6 | La lista núcleo permite corregir texto y sustituir o marcar una imagen | sección 4 |

## Recomendación (como evidencia, no decisión)

La evidencia favorece la opción A (RepDB free) sobre free-exercise-db más traducción: trae español e imágenes para los 708 y su procedencia está declarada, mientras que la alternativa arrastra un origen de fotos no conocido. La condición de P-01 queda **cumplida en parte**: la licencia permite la PWA y el repo público sin datos; la API propia y el offline no están escritos para el nivel gratuito; la muestra pasa para empezar, con revisión humana de la lista núcleo.

## Dudas, con opción por defecto

1. ¿Escribir a RepDB antes de adoptar? Por defecto: sí, preguntando por API propia con sesión, caché offline, corrección de textos y revisión asistida por IA. Se puede prototipar en local mientras tanto.
2. Si no responden: por defecto, adoptar con endpoints solo autenticados, sin descarga en bloque, y validación de `legal`. Si lo niegan, cotizar Stills (299 USD) con el usuario o ir a la opción C.
3. ¿Cómo entran los datos al proyecto? Por defecto: fuera del repo, obtenidos por quien instala desde el repositorio oficial en un commit fijo. El mecanismo lo define `arquitecto`.
4. ¿Quién revisa la lista núcleo (unos 60)? Por defecto: el usuario, con vocabulario de Chile y atención a peso muerto, jalón, hip thrust, dominada supina, press inclinado, press francés y extensión de tríceps.
5. ¿Imágenes defectuosas? Por defecto: ocultarlas y mostrar "sin imagen" (CA-10), y reportarlas a RepDB.

## Aviso sobre las imágenes vistas con IA

Para evaluar la calidad, 36 imágenes de RepDB (más 1 de free-exercise-db) se abrieron con un modelo de IA multimodal. No se generó, recreó ni modificó arte. La cláusula 5 prohíbe usarlas como "input, reference, or conditioning material for generative models"; no está claro si una revisión así queda incluida (pregunta 5). Hasta aclararlo, la revisión siguiente debería hacerla una persona. La herramienta dejó copias temporales fuera del repo, en `/home/oem/.claude/projects/-home-oem-Documentos-Repositorios-buffalo-gym/4aad9ef5-32e5-4566-bee5-f53f59aa5089/tool-results/`; se pueden borrar.

## Confianza

| Hallazgo | Confianza |
|---|---|
| Permiso de uso en app, atribución y prohibición de redistribuir | alta |
| API propia y offline en el nivel gratuito | baja a media |
| 708 con nombre en español e imagen | alta |
| 708 con instrucciones en español | media |
| Calidad de la muestra | media a baja (una pose en la mayoría, sin experto, texto en 17 de 30) |
| Comparación con free-exercise-db | media (un ejemplo de datos y una foto) |

## Siguiente paso recomendado

1. El usuario envía la consulta a support@repdb.co (duda 1).
2. `legal` revisa la cláusula 3 y 5 y la convivencia con el repo Apache-2.0.
3. `pm` cierra P-01 con estas condiciones.

## Fuentes (consultadas el 2026-12-05)

- R1 RepDB, LICENSE-DATA.md: https://raw.githubusercontent.com/RepDB/exercise-dataset/main/LICENSE-DATA.md
- R2 RepDB, README: https://raw.githubusercontent.com/RepDB/exercise-dataset/main/README.md
- R3 RepDB, sitio y precios: https://repdb.co
- R4 RepDB, licencia comercial: https://repdb.co/license/
- R5 RepDB, términos: https://repdb.co/terms/
- R6 Hugging Face, estadísticas por columna: https://datasets-server.huggingface.co/statistics?dataset=RepDB/exercise-dataset&config=default&split=train
- R7 Historial de LICENSE-DATA.md: https://github.com/RepDB/exercise-dataset/commits/main/LICENSE-DATA.md
- R8 RepDB, pricing: https://repdb.co/pricing/
- R9 RepDB, "exercise API": https://repdb.co/exercise-api/
- R10 RepDB, ATTRIBUTION.md: https://raw.githubusercontent.com/RepDB/exercise-dataset/main/ATTRIBUTION.md
- R11 Ficha en Hugging Face: https://huggingface.co/datasets/RepDB/exercise-dataset/raw/main/README.md
- R12 RepDB, listado de ejercicios: https://repdb.co/exercises/ y https://repdb.co/exercise-list.json
- R13 `exercises.json` (leído por tramos, sin guardarlo en el repo): https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/exercises.json
- R14 Imágenes: `https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@main/images/flat/<id>-<start|peak|main>.webp`, con los `id` de la tabla
- R15 Lista de archivos: https://data.jsdelivr.com/v1/packages/gh/RepDB/exercise-dataset@main?structure=flat
- R16 free-exercise-db: https://github.com/yuhonas/free-exercise-db
- R17 Ejemplo de registro: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Bench_Press_-_Medium_Grip.json
- R18 Foto de ejemplo: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg
- R19 Búsqueda "free-exercise-db Spanish translation exercises.json español fork" (sin resultado pertinente; no prueba que no exista)
- R20 free-exercise-db, issue #2 (consultado en `contenido-ejercicios.md`): https://github.com/yuhonas/free-exercise-db/issues/2
- R21 wrkout, issue #305 (consultado en `contenido-ejercicios.md`): https://github.com/wrkout/exercises.json/issues/305

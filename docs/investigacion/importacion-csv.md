# Importación CSV (Strong, Hevy, FitNotes) y procedencia de MuscleMap y open-exercise-illustrations

- Fecha de consulta de todas las fuentes: 2026-12-09
- Decisión que informa: (a) si y cómo importar historial de Strong, Hevy y FitNotes; (b) si el mapa muscular puede salir de MuscleMap o hay que dibujar SVG propios. La decisión es de `pm` y del usuario.
- Evidencia que la cambiaría: un archivo real exportado de cada app (ninguna fuente oficial publica las columnas); una respuesta del autor de `react-native-body-highlighter` sobre el origen de sus trazados; la lectura local de ambos archivos de trazados.
- No es asesoría legal. Las citas web provienen de resúmenes automáticos de cada página.
- Formato tomado de `contenido-ejercicios.md`. `funciones-app-fitness.md` no existe en el repo; solo se consultaron por búsqueda de texto las menciones de Strong/Hevy/FitNotes en `opengym-funcionalidades.md`, `docs/pending.md` y `docs/requisitos/buffalo-gym-mvp.md`.

## Resumen

1. **Ninguna de las tres apps publica oficialmente las columnas de su CSV.** Las fuentes oficiales solo dicen dónde exportar y que el CSV no se puede reimportar. Las columnas salen de conversores, plantillas y del importador de openGym. Confianza media-baja; hay que validar con un archivo real de cada app.
2. **Hay variantes por versión y por idioma** en las tres: separador `,` o `;`, unidades en columnas distintas, columna `Duration Sec` en Strong nuevo, `Kind` en FitNotes 2 (iOS), kg/lb o km/millas en Hevy. Un importador debe detectar cabeceras, no asumir una sola.
3. **MuscleMap: no se puede afirmar que sea seguro.** La MIT es compatible con Apache-2.0, pero el origen del dibujo no está declarado y hay indicio fuerte de que deriva de `react-native-body-highlighter` (MIT, © 2022 ELABBASSI Hicham), cuyo propio origen tampoco se declara y está cuestionado en dos issues sin respuesta. Detalle y veredicto abajo.
4. **open-exercise-illustrations (CC0): licencia clara, procedencia opaca.** Son imágenes generadas con IA, sin modelo declarado ni revisión de entrenador. Bajo riesgo legal práctico; riesgo de calidad anatómica.

## Hechos

### 1. Strong

| Dato | Evidencia | Fuente |
|---|---|---|
| Exporta CSV "spreadsheet friendly": iOS Ajustes > Export Strong Data; Android Ajustes > Export Data. Los archivos exportados **no se pueden reimportar en Strong**. Artículo actualizado por última vez el 2021-04-27 | Oficial, leída | [S1] |
| Cabecera común, separada por comas: `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE` | Plantilla de tercero, foro de intervals.icu, salida de un conversor al "formato Strong" que Hevy importa, y lista de cabeceras del importador de openGym. Sin fuente oficial | [S2][S3][S4][S5] |
| Variante vista en el ejemplo de un conversor a formato Strong, separada por `;`: `Date;Workout Name;Exercise Name;Set Order;Weight;Weight Unit;Reps;RPE;Distance;Distance Unit;Seconds;Notes;Workout Notes;Workout Duration` | Es salida de un conversor, no un export real de Strong | [S6] |
| Fecha `AAAA-MM-DD HH:MM:SS` (ej. `2024-01-22 12:28:00`; ejemplo con segundos `2018-06-25 09:45:13`). La plantilla usa `AAAA-MM-DD HH:MM` | Ejemplos de terceros | [S3][S6][S7] |
| Duración de sesión: `1h 05m` / `1h 14m` en dos conversores; `01:02:00` en la plantilla. No coinciden | Ejemplos de terceros | [S3][S6][S7] |
| Peso en una sola columna `Weight`, sin unidad en la variante común. La variante `;` añade `Weight Unit` y `Distance Unit` | Ejemplos de terceros | [S6][S7] |
| Distancia y tiempo de ejercicios cronometrados: columnas `Distance` y `Seconds`, vacías cuando no aplican | Plantilla de tercero | [S7] |
| Serie de calentamiento: **no consta en la cabecera común**. El importador de openGym dice que en Strong `Set Order` puede valer `W`, `D` o `F`, que las filas "Rest Timer" se omiten y las "Note" pasan a notas | Código de tercero, sin confirmar con un archivo real | [S5] |
| Variante "nueva": el mismo importador reconoce `Duration Sec` (segundos) y afirma que la exportación actual de Strong usa `;`. Strong y Hevy **localizan las fechas** (por eso openGym acepta meses en francés, español, alemán, neerlandés e italiano) | Código de tercero | [S5] |
| Hevy exige, para importar un CSV de Strong: app en inglés, sin editar el archivo, pesos en kg | Resumen de buscador (la página dio 403) | [H1] |

### 2. Hevy

| Dato | Evidencia | Fuente |
|---|---|---|
| Exportar: Perfil > Ajustes > Export & Import Data > Export Data; "Export Workouts" y "Export Measurements" son archivos separados | Resumen de buscador de la ayuda oficial (403 al abrir) | [H1][H2] |
| Cabecera (muestra de un proyecto de terceros): `title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_lbs,reps,distance_miles,duration_seconds,rpe` | Archivo de muestra, posiblemente sintético | [H3] |
| Cabecera según el importador de openGym: igual pero con `weight_kg` y `distance_km` | Código de tercero. **Contradice a [H3]** | [S5] |
| La API de Hevy usa `weight_kg`, `distance_meters` y fechas ISO 8601 | Documentación de la API vía buscador | [H4] |
| Tipos de serie: `set_type` con `warmup` y `normal` en la muestra; la documentación de la API lista `warmup`, `normal`, `failure`, `dropset` | Terceros y API | [H3][H4] |
| Fecha de la muestra `2024-01-15 10:00:00`. Un importador en OCaml agrupa las filas en sesiones por la terna exacta `(title, start_time, end_time)` y falla si falta una columna requerida | Terceros | [H3][H5] |
| Notas de sesión en `description`; los saltos de línea llegan como `\n` literal | Código de tercero | [S5] |
| Un tercero dice que el archivo puede venir como `.csv` o `.tsv` según el plan | Guía de tercero, sin confirmar | [H6] |

### 3. FitNotes

| Dato | Evidencia | Fuente |
|---|---|---|
| Solo Android (FitNotes). Ajustes > "Spreadsheet Export": CSV de "Workout" o "Body Tracker". **No se puede restaurar desde el CSV**; para eso existe el Backup (`FitNotes_Backup.fitnotes`). La página no describe las columnas | Oficial, leída | [F1] |
| Cabecera de un export antiguo (2014): `Date, Exercise, Category, Weight (kgs), Reps, Distance, Distance Unit, Time`; fecha `2014-08-03`; peso en kg | Gist de tercero | [F2] |
| Cabecera Android actual según el importador de openGym: `Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time,Comment` | Código de tercero | [S5] |
| FitNotes 2 (iOS): `Date,Exercise,Category,Weight (kg),Weight (lbs),Reps,Distance,Distance Unit,Time,Notes,Kind` | Código de tercero. La ficha de App Store menciona un cambio de formato CSV en alguna versión y que importa el CSV del FitNotes original | [S5][F3] |
| Un conversor lee `Date, Category, Exercise, Weight, Reps, Distance, Time, Comment`, **asume kilos** y entiende `Time` con sufijos `s`/`m` (sin sufijo, segundos). Al exportar hay que elegir "Workout data" e incluir comentarios | Código y README de tercero | [F4] |
| `Time` con formato `0:01:30` en isométricos; **no hay hora del día**, así que cada fecha es una sola sesión | Código de tercero | [S5] |
| Calentamiento: no consta en ninguna cabecera de Android; el significado de `Kind` en iOS no está documentado | Sin evidencia | — |

### 4. Tabla por aplicación (lo que un importador necesita)

| | Strong | Hevy | FitNotes |
|---|---|---|---|
| Separador | `,` en la cabecera común; `;` en la variante nueva según [S5] | `,` (posible `.tsv`, sin confirmar) | `,` (no hay evidencia de otro) |
| Fecha | `AAAA-MM-DD HH:MM:SS`, pero localizada según idioma de la app | `AAAA-MM-DD HH:MM:SS` en la muestra | `AAAA-MM-DD`, sin hora |
| Unidad de peso | columna `Weight` sin unidad, o con `Weight Unit` | `weight_kg` o `weight_lbs` según el archivo | `Weight (kgs)` antiguo, `Weight`+`Weight Unit` (Android), `Weight (kg)`/`Weight (lbs)` (iOS) |
| Calentamiento | `Set Order` = `W` (según [S5]) | `set_type` = `warmup` | no documentado |
| Distancia | `Distance` (+ `Distance Unit` en la variante nueva) | `distance_km` o `distance_miles` | `Distance` + `Distance Unit` |
| Tiempo | `Seconds` y `Duration`/`Duration Sec` | `duration_seconds` | `Time` (`h:mm:ss`) |
| Sesión | por `Date`+`Workout Name` | por `title`+`start_time`+`end_time` | por fecha |
| Orden de serie | `Set Order` | `set_index` | no existe; el orden de filas |
| Notas | `Notes`, `Workout Notes` | `exercise_notes`, `description` | `Comment` / `Notes` |
| Esfuerzo | `RPE` | `rpe` | no consta |
| Reimportable en la misma app | no [S1] | no consta | no [F1] |
| Variantes conocidas | 2 o más | 2 (unidades) | 3 |

### 5. MuscleMap (mapa muscular)

Repositorio: https://github.com/melihcolpan/MuscleMap

- **Licencia declarada:** MIT, "Copyright © 2026 Melih Colpan". Único archivo de licencia en el repo; no hay `NOTICE`, `CREDITS` ni `THIRD_PARTY`. [M1][M2]
- **Formato:** no hay SVG sueltos. Los trazados están embebidos en Swift: `Sources/MuscleMap/Data/{Male,Female}{Front,Back}Paths.swift`. Los subgrupos "se recortan del arte de su músculo padre". [M3][M4]
- **Origen del dibujo:** no declarado en README, cabeceras de archivo (solo "Created by Melih Colpan on 2026-02-09... Licensed under the MIT License") ni issues. [M4][M5][M6]
- **Historia:** 38 commits; el más antiguo visible es `v1.9.0` (2026-10-08). Último visible 2026-10-24. [M7]
- **Indicio de derivación (comprobación propia, de segunda mano):** el primer trazado del pecho izquierdo de MuscleMap (`MaleFrontPaths.swift`) empieza `M272.91 422.84c-18.95-17.19-22-57-12.64-78.79 5.57-12.99 26.54-24.37 39.97-25.87`, y el resumen del archivo `assets/bodyFront.ts` de `react-native-body-highlighter` confirma que contiene esa misma secuencia (path de 258 caracteres). El primer trazado del trapecio izquierdo (`MaleBackPaths.swift`) coincide en sus primeros 100 caracteres con el de `assets/bodyBack.ts` salvo el último carácter, que difiere entre las dos lecturas. Coordenadas con dos decimales iguales a lo largo de 80 a 100 caracteres no son casualidad. Solo se compararon dos trazados y mediante el resumidor de WebFetch, no con un diff local. [M8][M9][M10]
- **Aguas arriba:** `react-native-body-highlighter` es MIT, © 2022 ELABBASSI Hicham, repo creado el 2019-01-27, no es un fork. No declara el origen de los SVG. [M11][M12] Otra librería (`react-body-highlighter`) dice que sus polígonos se tomaron de ese paquete. [M13]
- **Cuestionamiento público sin respuesta:** issue #102 (2026-08-16) pregunta si los trazados son obra original, no calcados de otra ilustración anatómica, y si la MIT cubre el arte; tiene un comentario de otro usuario preguntando si hubo respuesta. Issue #111 (2026-11-27) pregunta si el autor tiene derechos para licenciarlos. Ambos abiertos, sin respuesta del mantenedor. [M14][M15][M16]
- **Cadena en openGym:** su `NOTICE.md` indica que la geometría deriva de MuscleMap (MIT, © 2026 Melih Colpan). Ver `contenido-ejercicios.md`.
- Existe otra línea, `muscle_map` de pub.dev, bifurcación de `muscle_selector` (EmilCes), MIT, con origen de SVG tampoco declarado. No se comparó con las anteriores. [M17]

### 6. open-exercise-illustrations

Repositorio: https://github.com/hitmanrepo/open-exercise-illustrations

- **Licencia:** CC0 1.0 (texto legal completo en `LICENSE`). El README no exige atribución y pide, como cortesía, un enlace. El texto CC0 incluye derechos de extracción de datos y de bases de datos, y su cláusula 4(c) indica que el autor no se responsabiliza de permisos de terceros. [O1][O2]
- **Origen:** "generadas con modelos de IA", revisadas "a ojo"; no se nombra modelo ni herramienta ni el origen de los metadatos (nombres, músculos, patrón de movimiento). Sin revisión de entrenador ni profesional médico; agarres, trayectorias de cable y geometría de máquinas "pueden ser imperfectos"; el equipo puede cambiar entre el cuadro inicial y el final; en unilaterales solo se muestra un lado. [O1]
- **Tamaño y edad:** 415 ejercicios, 796 WebP, 44 variantes de nombre; un solo commit, 2026-10-03. Raíz: `LICENSE`, `README.md`, `exercises.csv`, `exercises.json`, `images/`, `preview.jpg`. Sin issues legibles (la consulta devolvió vacío). [O1][O3][O4]
- **Con Apache-2.0:** la política de ASF coloca MIT en la Categoría A. CC0 no aparece en esa lista; la página la trata como "sin derechos reservados" y pide dar atribución "de forma similar" a la Categoría A. Lectura de resumidor; releer la página original. [A1]

## Veredicto sobre MuscleMap

**No es seguro en el sentido de "procedencia verificada". Es utilizable con riesgo residual aceptado, o hay que dibujar SVG propios.**

| Pregunta | Respuesta | Confianza |
|---|---|---|
| ¿Es compatible con Apache-2.0? | Sí en términos de licencia: la MIT es permisiva y ASF la clasifica Categoría A [A1]. | alta |
| ¿Hay que atribuir? | Sí. La MIT exige conservar el aviso de copyright y de permiso en copias o partes sustanciales. Como el dibujo parece derivar de `react-native-body-highlighter`, habría que conservar **dos** avisos: Colpan 2026 y ELABBASSI 2022. MuscleMap solo lista el primero, lo que además sugiere que su propio cumplimiento es incompleto. | media-alta |
| ¿De dónde salen los SVG? | Del autor de MuscleMap no se declara nada. Por coincidencia literal de coordenadas, derivan de `react-native-body-highlighter`. De ahí hacia atrás no se sabe. | media (derivación) / baja (origen último) |
| ¿Qué riesgo queda? | Si el dibujo original de 2019 fue calcado de una ilustración anatómica ajena, ninguna MIT posterior lo cubre. Dos usuarios lo preguntaron en 2026 y el autor no ha respondido. No hay prueba de infracción, tampoco de originalidad. | media |
| Consecuencia | Para un repo público bajo Apache-2.0 o una publicación en tiendas, la procedencia limpia no se puede demostrar con lo disponible. | media |

Opciones, sin decidir (la decisión es del usuario y de `pm`):

| Opción | A favor | En contra |
|---|---|---|
| A. Usar MuscleMap tal cual, con ambos avisos MIT en `NOTICE` | Rápido; 22 músculos y 4 vistas ya resueltos; coherente con la elección del usuario | Riesgo de origen no resuelto; riesgo reputacional si el repo es público |
| B. A, y preguntar por escrito al autor de `react-native-body-highlighter` y a Colpan | Barato; puede aclarar el origen | Puede no haber respuesta (dos issues siguen abiertos desde agosto y noviembre) |
| C. SVG propios (dibujados a mano o con una silueta propia, regiones simplificadas) | Procedencia limpia, sin avisos de terceros | Costo en tiempo de diseño; calidad inferior al principio |
| D. A durante el desarrollo privado y C antes de publicar el repo | Avanza ahora sin cerrar la puerta | Hay que rehacer el mapa; riesgo de olvidarlo (debería ser una tarea con fecha) |

Mi lectura como investigador: si el repo va a ser público o se publica en tiendas, la opción C (o D con una tarea de reemplazo explícita) es la defendible; si es uso personal privado, A o B es razonable. Falta la respuesta del usuario a "repo público".

## Supuestos (sin respaldo suficiente)

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S1 | Las cabeceras de terceros reflejan lo que las apps exportan hoy | Exportar un archivo real de cada app (con las unidades y el idioma del usuario) y comparar la fila de cabecera |
| S2 | La variante `;` de Strong es la actual y la `,` es la anterior | Mismo método; comprobar versión de la app |
| S3 | `weight_lbs`/`distance_miles` en Hevy dependen de la preferencia de unidades del usuario | Exportar con kg y con lb |
| S4 | No hay `Weight Unit` en FitNotes Android antiguo y sí en el actual | Archivo real de cada versión |
| S5 | Un calentamiento en Strong es `Set Order = W` | Archivo real con una serie marcada como calentamiento |
| S6 | La coincidencia de trazados MuscleMap-RNBH se extiende a todo el dibujo | Diff local de `MaleFrontPaths.swift`/`MaleBackPaths.swift` frente a `bodyFront.ts`/`bodyBack.ts` |
| S7 | El usuario no tiene historial que migrar (Q-19: "No") | Confirmación del usuario |
| S8 | Una MIT con aviso conservado basta para un repo Apache-2.0 | Revisión de `legal` |

## Preguntas sin respuesta

1. ¿Cuáles son las columnas exactas y el separador del export vigente de Strong, Hevy y FitNotes (y FitNotes 2)? Ningún documento oficial las da.
2. ¿Qué valores toma `Kind` en FitNotes 2 y existe una marca de calentamiento?
3. ¿Qué significa `Set Order` = `D` o `F` en Strong (probablemente "drop" y "failure", sin confirmar)?
4. ¿Hevy exporta `.csv` o `.tsv` según el plan?
5. ¿Cuál es el origen del dibujo original de `react-native-body-highlighter`?
6. ¿Qué modelo de IA generó las ilustraciones de open-exercise-illustrations y de dónde salen sus metadatos?
7. ¿Aceptan sus términos (de los modelos usados) uso comercial de las salidas? Sin dato.

## Riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación candidata |
|---|---|---|---|---|
| R1 | Importador roto por cambio de cabeceras entre versiones o por fechas localizadas | alta | medio | Detección por cabeceras, vista previa y rechazo con mensaje claro; fixtures por variante |
| R2 | Unidades mal interpretadas (kg/lb; km/millas) y datos silenciosamente erróneos | media | alto | Mostrar unidad detectada y pedir confirmación; no convertir sin avisar |
| R3 | Series de calentamiento contadas como trabajo | media | medio | Marcarlas al importar; excluirlas de volumen y récords |
| R4 | Duplicar sesiones al reimportar | media | medio | Clave de idempotencia por sesión y serie |
| R5 | Copiar código del importador de openGym (AGPL-3.0) a un proyecto Apache-2.0 | media | alto | Usarlo solo como referencia de hechos (nombres de columnas); escribir el código propio |
| R6 | Procedencia no demostrable del dibujo de MuscleMap | media | medio-alto si el repo es público | Opciones A a D arriba |
| R7 | Datos personales de salud en CSV subidos al servidor (Ley 21.719) | media | medio | Parsear en el cliente cuando sea posible; no registrar contenido; revisar con `legal` |
| R8 | Ilustraciones de IA con anatomía o equipo incorrectos | media | medio | Revisión visual previa a su uso; mostrar aviso |

## Requisitos candidatos (sin decidir alcance; la decisión es de `pm`)

Contexto: el MVP actual deja "importación CSV" como Could y el usuario respondió que no tiene historial por migrar (`docs/requisitos/buffalo-gym-mvp.md:44,86`; `docs/pending.md:53`). Estos candidatos solo valen si `pm` decide incluir importación.

| ID | Requisito candidato | Evidencia |
|---|---|---|
| RC-IMP-01 | Detectar la app de origen por la fila de cabecera, no por el nombre del archivo | Hay 2+ variantes por app [S2][S6][S5][H3][F2][F3] |
| RC-IMP-02 | Aceptar `,` y `;` como separador, detectado en la cabecera ignorando campos entre comillas | Strong variante `;` [S5][S6]; Hevy posible `.tsv` [H6] |
| RC-IMP-03 | Tolerar fechas con y sin hora, y avisar cuando el idioma del archivo no sea inglés | Fechas localizadas [S5]; Hevy exige inglés [H1]; FitNotes sin hora [S5] |
| RC-IMP-04 | Detectar la unidad por fila o por columna (`Weight Unit`, `weight_kg`/`weight_lbs`, `Weight (kg)`/`Weight (lbs)`), mostrarla al usuario y convertir con confirmación | [S5][H3][F3] |
| RC-IMP-05 | Reconocer series de calentamiento (`W`, `warmup`) y no contarlas como series de trabajo; si el origen no las marca (FitNotes), importarlas como series normales y decirlo | [S5][H3]; sin marca en FitNotes |
| RC-IMP-06 | Importar distancia y tiempo con su unidad (m, km, mi; segundos o `h:mm:ss`) para ejercicios cronometrados y de cardio | [S5][S6][H3][F2] |
| RC-IMP-07 | Mostrar una vista previa (sesiones, series, ejercicios nuevos, filas rechazadas con motivo) antes de guardar | Práctica del importador de openGym [S5]; riesgos R1 a R3 |
| RC-IMP-08 | Emparejar nombres de ejercicio contra el catálogo y permitir elegir o crear uno propio para lo no reconocido | [S5]; nombres en inglés en Hevy [H1] |
| RC-IMP-09 | Importación idempotente: reimportar el mismo archivo no duplica sesiones | R4; Hevy agrupa por `(title,start_time,end_time)` [H5] |
| RC-IMP-10 | No modificar ni borrar sesiones existentes en la fecha importada sin confirmación | Comportamiento de openGym ("no toca días que ya tienen sesión") según `opengym-funcionalidades.md:81` |
| RC-IMP-11 | Guardar `RPE` y notas cuando existan; descartar `Rest Timer` | [S5][S2] |
| RC-IMP-12 | El código del importador y sus fixtures son propios; los fixtures se generan con datos ficticios | R5 |
| RC-MAP-01 | Si se usa MuscleMap: conservar los avisos MIT de Colpan 2026 y de ELABBASSI 2022 en `NOTICE`, y registrar la incertidumbre de origen | [M2][M11] |
| RC-MAP-02 | Si el repo se publica: reemplazar el mapa por SVG propios antes de publicar, o contar con confirmación escrita de los autores | [M14][M15] |
| RC-ILU-01 | Si se usan ilustraciones de IA: revisión visual por ejercicio y aviso de que no son técnica validada | [O1] |

## Confianza

| Hallazgo | Confianza |
|---|---|
| Strong y FitNotes no permiten reimportar su CSV | alta (fuentes oficiales leídas) |
| Hevy: ruta de exportación y requisitos de importación de Strong | media (extractos de buscador, 403) |
| Cabeceras de cada app | media-baja (terceros; sin archivo real) |
| Variantes de Strong (`;`, `Duration Sec`, `W/D/F`) | baja (solo el código de openGym) |
| MuscleMap deriva de `react-native-body-highlighter` | media-alta (coincidencia literal en dos trazados, vía resumidor) |
| Origen último del dibujo | baja (no declarado; dos issues sin respuesta) |
| CC0 y origen IA de open-exercise-illustrations | alta en la licencia declarada; baja en procedencia |
| Compatibilidad con Apache-2.0 | media, pendiente de `legal` |

## Siguiente paso recomendado

1. El usuario exporta un CSV real de cada app que use (o confirma que no hay historial; Q-19 dice que no) y se comparan las cabeceras con la tabla.
2. Diff local de los trazados de MuscleMap contra `react-native-body-highlighter` (S6) para convertir el indicio en hecho.
3. El usuario responde "¿repo público?" y elige entre las opciones A a D del mapa muscular. Si publica, preguntar por escrito a ambos autores o pasar a SVG propios.
4. Con eso, `pm` decide si la importación entra en el alcance y `legal` revisa el aviso MIT y los datos personales.

## Fuentes (consultadas el 2026-12-09)

Strong
- S1 Strong Help Center, "Can I export my workout data?": https://help.strongapp.io/article/235-export-workout-data
- S2 Intervals.icu forum, importar datos de Strong (solo resultado de búsqueda): https://forum.intervals.icu/t/import-strong-data-weightlifting-app/5531
- S3 jaimergp, gist de conversión ZTH a formato Strong: https://gist.github.com/jaimergp/3d5a858a2d09954a834cc193b5f3766e
- S4 rosenpin/fitnotes-converter (README): https://github.com/rosenpin/fitnotes-converter
- S5 openGym, `docs/DATA_IMPORTS.md` y `frontend/src/lib/import-csv.js` (AGPL-3.0; leído solo como referencia de hechos): https://raw.githubusercontent.com/DuarteSantos8/openGym/main/docs/DATA_IMPORTS.md y https://raw.githubusercontent.com/DuarteSantos8/openGym/main/frontend/src/lib/import-csv.js
- S6 rosenpin, `example_output.csv`: https://raw.githubusercontent.com/rosenpin/fitnotes-converter/main/example_output.csv
- S7 RepStack, plantilla Strong CSV (tercero): https://repstack.pages.dev/tools/strong-csv-template/ ; guía: https://repstack.pages.dev/import/strong-csv/

Hevy
- H1 Hevy Help, importar CSV de Strong y exportar (403; solo extracto del buscador): https://help.hevyapp.com/hc/en-us/articles/38001424401943-How-to-Import-Strong-App-CSV-Files-and-Export-Your-Data-in-Hevy
- H2 Hevy Help, tutorial de importación (403; extracto): https://help.hevyapp.com/hc/en-us/articles/35687878672663-Tutorial-Log-Previous-Workouts-and-Import-CSV
- H3 ndeast/hevy-history-mcp, `sample_data.csv` (solo cabecera vía resultado de búsqueda): https://glama.ai/mcp/servers/@ndeast/hevy-history-mcp/blob/80f517dfe0551474cec14a2f2a39d15229fbb5db/sample_data.csv
- H4 Esquema de la API de Hevy (tercero): https://github-users.yhajoa.workers.dev/D-Kniec/hevy-api-ai/blob/main/docs/bronze_schema.md (no abrió, 429; dato tomado del extracto del buscador)
- H5 Importador en OCaml (404 al abrir; dato del extracto del buscador): https://git.mlnp.fr/hito.git/file/lib/web/hevy_csv.mli
- H6 RepStack, Hevy CSV (tercero): https://repstack.pages.dev/import/hevy-csv/

FitNotes
- F1 FitNotes, Settings (oficial): http://www.fitnotesapp.com/settings/
- F2 npiv, gist `fit.csv` (2014-09-19): https://gist.github.com/npiv/7e53a1057a9fbcbeeb67
- F3 App Store, FitNotes 2 (extracto del buscador): https://apps.apple.com/us/app/fitnotes-2-gym-workout-log/id1538896016
- F4 rosenpin/fitnotes-converter, `convert.py`: https://raw.githubusercontent.com/rosenpin/fitnotes-converter/main/convert.py

MuscleMap y derivados
- M1 MuscleMap LICENSE: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/LICENSE
- M2 MuscleMap README: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/README.md
- M3 Árbol del repo: https://api.github.com/repos/melihcolpan/MuscleMap/git/trees/main?recursive=1
- M4 `MaleFrontPaths.swift`: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/Sources/MuscleMap/Data/MaleFrontPaths.swift
- M5 Issues y PRs de MuscleMap: https://api.github.com/repos/melihcolpan/MuscleMap/issues?state=all&per_page=30
- M6 Repositorio: https://github.com/melihcolpan/MuscleMap
- M7 Commits: https://api.github.com/repos/melihcolpan/MuscleMap/commits?per_page=5
- M8 `MaleBackPaths.swift`: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/Sources/MuscleMap/Data/MaleBackPaths.swift
- M9 `bodyFront.ts` de react-native-body-highlighter: https://raw.githubusercontent.com/HichamELBSI/react-native-body-highlighter/main/assets/bodyFront.ts
- M10 `bodyBack.ts`: https://raw.githubusercontent.com/HichamELBSI/react-native-body-highlighter/main/assets/bodyBack.ts
- M11 LICENSE de react-native-body-highlighter: https://raw.githubusercontent.com/HichamELBSI/react-native-body-highlighter/main/LICENSE
- M12 Metadatos del repo: https://api.github.com/repos/HichamELBSI/react-native-body-highlighter
- M13 react-body-highlighter (README): https://raw.githubusercontent.com/giavinh79/react-body-highlighter/master/README.md
- M14 Issue #102: https://api.github.com/repos/HichamELBSI/react-native-body-highlighter/issues/102 y comentarios: https://api.github.com/repos/HichamELBSI/react-native-body-highlighter/issues/102/comments
- M15 Issue #111: https://api.github.com/repos/HichamELBSI/react-native-body-highlighter/issues/111
- M16 Listado de issues: https://api.github.com/repos/HichamELBSI/react-native-body-highlighter/issues?state=all&per_page=40 (solo leídos los primeros 100 000 caracteres de unos 297 000)
- M17 `muscle_map` en pub.dev: https://pub.dev/packages/muscle_map

open-exercise-illustrations y ASF
- O1 README: https://raw.githubusercontent.com/hitmanrepo/open-exercise-illustrations/main/README.md y https://github.com/hitmanrepo/open-exercise-illustrations
- O2 LICENSE: https://raw.githubusercontent.com/hitmanrepo/open-exercise-illustrations/main/LICENSE
- O3 Commits: https://api.github.com/repos/hitmanrepo/open-exercise-illustrations/commits?per_page=5
- O4 Contenido de la raíz: https://api.github.com/repos/hitmanrepo/open-exercise-illustrations/contents
- A1 ASF, licencias de terceros: https://www.apache.org/legal/resolved.html

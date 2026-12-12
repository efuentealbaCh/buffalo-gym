# Imágenes de ejercicios y mapa muscular: qué se puede reutilizar legalmente

- Fecha de consulta de todas las fuentes: 2026-12-12
- Decisión que informa: de dónde salen (a) el mapa anatómico SVG de músculos y (b) las imágenes de ejecución de los ejercicios, y cómo se atribuyen. La decide `pm` con el usuario; las licencias las revisa un humano.
- Evidencia que la cambiaría: respuesta de los autores a las dudas de procedencia (sección 6), dictamen de `legal` sobre CC BY-SA, o un cambio de licencia en las fuentes.
- **No es asesoría legal.** Las lecturas de licencia son del investigador. La decisión final de licencias requiere revisión humana (`legal` más el usuario). Muchas páginas se leyeron con una herramienta que resume el texto; lo importante hay que releerlo en origen.
- Contexto del repo: público, Apache-2.0, unos 10 usuarios invitados, sin monetización, PWA offline-first. Catálogo propio de 285 ejercicios en `catalog/own/nombres-ejercicios.csv`. `NOTICE.md` hoy solo atribuye Barlow, lucide-react y avisa que RepDB no se incluye.
- No se descargó ningún dato ni imagen al repo. No se abrió ninguna imagen: nada del juicio de calidad viene de ver imágenes. Hevy, RepCount, openGym, Google Imágenes y el scraper de Hevy no se usaron.

## Resumen

1. **No existe una fuente con licencia permisiva limpia (CC0/MIT) que traiga ilustraciones humanas verificables de ejecución.** Las opciones reales son: CC BY-SA (humanas, atribución y share-alike sobre las imágenes), CC0 generadas con IA (sin atribución, procedencia opaca) y Unlicense sin origen conocido (descartar).
2. **Ejecución: la mejor base verificable es Everkinetic** (dibujos de un autor identificado, CC BY-SA 3.0 en Wikimedia Commons y CC-BY-SA-4.0 en su repo de datos), disponible directo o vía wger. Cubre, por estimación manual, unos 90 a 120 de los 285 ejercicios (32 a 42 %), sobre todo pecho, brazos y piernas con barra o máquina. Nada de cardio, estiramientos, anillas ni casi nada de kettlebell o bandas. Confianza media.
3. **Mapa muscular: la opción con cadena de licencia verificable es el SVG de músculos de wger** (15 músculos, frente y espalda, capa principal y secundaria), que cita en su `SOURCES` dos archivos de Wikimedia Commons de Termininja bajo CC BY-SA 3.0. La alternativa más limpia es un **dibujo propio** (Apache-2.0, sin atribución), eventualmente calcado de láminas de Gray's Anatomy (dominio público). Las librerías MIT (MuscleMap, react-body-highlighter) son cómodas pero no declaran quién dibujó el cuerpo.
4. **CC BY-SA obliga a atribuir y, si se modifica la imagen (recolorear, convertir, vectorizar), a publicar esa versión bajo la misma licencia.** Incluir una imagen sin modificar junto a código propio no obliga a licenciar el código como BY-SA según la interpretación de Creative Commons (matiz por jurisdicción: no analizada para Chile). Con el diseño correcto (carpeta de assets con su propia licencia), el código sigue en Apache-2.0.
5. **Para una PWA offline, "descargar en tiempo de ejecución" no evita las obligaciones**: la imagen termina en el teléfono del usuario (copia distribuida), así que la atribución debe viajar con la app. Descargar en CI solo evita guardar binarios en el repo; para fuentes con licencia abierta no hace falta.
6. **Descartados con razón:** free-exercise-db y open-exercise-db (el propio mantenedor no sabe de dónde vienen las imágenes), ExerciseDB/AscendAPI, Gym visual y sus derivados (hasaneyldrm, openGym), RepDB como dataset (prohíbe republicar y su uso como entrada de IA generativa), Hevy, RepCount, MuscleWiki.

## Hechos

### 1. Tabla comparativa

Convenciones: «SA» = share-alike. Cobertura = ejercicios del catálogo de 285 que la fuente podría ilustrar, comparando nombres a mano (no hubo script: el entorno no tenía shell); es una **estimación**, no una medición.

| Fuente | Licencia del código/datos | Licencia de las imágenes | Atribución | Repo público Apache-2.0 | Modificar (recolor, SVG, WebP) | Restricciones | Tamaño | Cobertura estimada | Riesgo de procedencia |
|---|---|---|---|---|---|---|---|---|---|
| **Everkinetic** (everkinetic/data, Commons) [E1][E2][E3] | CC-BY-SA-4.0 (repo de datos) | CC BY-SA 3.0 en Commons (autor "Everkinetic") [E3]; CC-BY-SA-4.0 en su repo [E1]. **Versiones distintas, ver supuesto S3** | autor, enlace a licencia, indicar cambios [L1] | Sí, como carpeta de assets con su licencia | Sí; la versión modificada va bajo BY-SA (mismo elemento, esta versión o posterior) [L1] | SA sobre adaptaciones; no se puede añadir restricción técnica (DRM) [L1] | ~300 a 310 entradas; tamaño no medido (SVG y PNG) | 90 a 120 de 285 (32 a 42 %), con variantes cercanas | Medio. Autor identificado, sitio original caído; no se halló denuncia de copia; no auditado |
| **wger: imágenes de ejercicio** (wger.de API) [W1][W2] | App AGPL-3.0-or-later; datos "Creative Commons (see individual entries)" [W3] | 402 imágenes: 88 CC BY-SA 3, 308 CC BY-SA 4, 6 CC0, 0 CC BY 4, 0 ODbL [W2] | autor por imagen (`license_author`), a veces vacío [W2] | Sí, por imagen y con su autor; excluir las sin autor | Sí, con SA | SA; licencia y autor varían por imagen | 402 archivos, 300 "principales"; peso no medido | No medida. Ver nota de wger | Medio. 88 son Everkinetic; 308 son fotos de usuarios (17 autores en las 75 leídas) |
| **wger: SVG de músculos** [W4][W5] | igual que arriba | no declarada por archivo; `SOURCES` cita dos archivos de Commons (Termininja, CC BY-SA 3.0) [W5][C1][C2] | autor y licencia de la fuente | Sí, como assets con licencia propia | Sí, con SA | los overlays de wger pueden ser derivados; el `SOURCES` no dice qué licencia llevan | 15 músculos x 2 capas; peso no medido | 15 músculos (faltan p. ej. deltoide posterior, antebrazo, abductores, erectores) | Medio |
| **Workout Guide** (bryllim) [E4][E5] | MIT (código y docs) | CC BY-SA 4.0 (LICENSE-ASSETS), derivada de Everkinetic | ATTRIBUTION.md y `manifest.json` | Sí, con su licencia | Sí, con SA | 76 frames son "adaptaciones vectorizadas" de Everkinetic; cadena de derivación | 302 ilustraciones SVG 512x512; npm con 906 archivos | no medida (subconjunto estilo Everkinetic) | Medio. Dos eslabones; declara 4.0 donde Commons dice 3.0 |
| **open-exercise-illustrations** (hitmanrepo) [A1] | CC0 | CC0, **generadas con IA** (modelo no nombrado, sin prompts) | no exigida | Sí | Sí | Sin revisión de entrenador; agarres y máquinas pueden ser inexactos; 1 commit, 9 estrellas | 796 WebP, ~24 MB | no medida (415 ejercicios más 44 alias) | Medio a alto: ¿el modelo usó imágenes ajenas?; titularidad de salidas de IA incierta; el CC0 lo declara el repo, no se puede verificar |
| **free-exercise-db** (yuhonas) [F1][F2][F3] | Unlicense | Unlicense nominal | no exigida | Nominalmente sí | Nominalmente sí | El mantenedor escribió "no tengo idea de dónde vienen las imágenes ni si son libres de regalías" y "bajo tu riesgo"; un tercero (2025) dice que no lo son [F2] | JPG por ejercicio, tamaño no medido | alta (~870 ejercicios; coincidencia por nombre probablemente >50 %, no medida) | **Alto. Descartar** |
| **open-exercise-db** (Cawlumm) [F4] | MIT código, CC0 datos | importadas "as-is" de free-exercise-db | no exigida | Etiqueta CC0 no limpia el origen | igual | hereda el riesgo de free-exercise-db | ~870 | igual | **Alto. Descartar** |
| **exercemus/exercises** [X1] | MIT (código) | por ejercicio (wger y wrkout) | autor, licencia y enlace por ejercicio | caso a caso | caso a caso | hereda wger y wrkout (este último dice no tener copyright de sus imágenes, ver [P1]) | referencia por URL | no medida | Alto para la parte wrkout |
| **ExerciseDB / AscendAPI** [P1] | AGPL-3.0 (repo API) | V1 gratuita: solo no comercial con atribución, sin almacenar datos en planes sin permiso; términos de la API prohíben descarga masiva (extracto de buscador) [T1] | obligatoria | **No** | n/d | no comercial, sin caché | n/d | n/d | Descartar |
| **Gym visual** y derivados (hasaneyldrm, openGym) [P1] | MIT declarada solo sobre texto | propietaria; prohíbe redistribuir y usar con IA | obligatoria | **No** | **No** | media © Gym visual | n/d | n/d | Descartar |
| **RepDB free** [P2] | licencia propia | propia, solo "in-app use" | enlace visible "Exercise data by RepDB (repdb.co)" | **No** como dataset (prohíbe republicar, incluso derivados) | solo reescalar, recortar, recolorear dentro de la app | prohíbe usar las imágenes como entrada de modelos generativos | 1231 WebP (~20 a 30 MB, estimado) | 708 ejercicios | Ya analizado en [P2]. Dato abierto sin resolver: un buscador mostró "250 ejercicios" para el nivel gratuito, contra 708 en [P2]; no se verificó |
| **Wikimedia Commons: Muscular system (Termininja)** [C1][C2] | n/a | CC BY-SA 3.0 | autor, licencia, cambios | Sí, con SA sobre adaptaciones | Sí, con SA | derivadas de dos PNG de origen no verificado aquí | 3,74 MB y 3,17 MB | mapa completo, un solo dibujo con músculos separados (no verificado que cada músculo sea una forma independiente) | Medio |
| **Commons: Muscles front and back** [C3] | n/a | CC BY-SA 4.0; redibujo de una figura de OpenStax | autor (OpenStax, Kebert, umimeto.org) | Sí | Sí, con SA | la figura original de OpenStax se declara CC BY 4.0, pero lo afirma quien subió el archivo, no OpenStax [C4] | 342 KB | diagrama etiquetado, no resaltable por músculo (no verificado) | Medio |
| **Commons: Anatomical terminology muscles enko** (Pk0001) [C5] | n/a | CC BY-SA 4.0, "obra propia" | autor, licencia | Sí | Sí | parece un trazado de la figura de OpenStax; el autor dice obra propia sin indicar derivación (inferencia) | 2,2 MB | no verificado | Medio a alto |
| **Commons: Bouglé (Jmarchn)** [C6] | n/a | CC BY-SA 3.0; dibujo de Julien Bouglé | autor | Sí | Sí | "obra propia" del subidor, con dibujo de otro autor | 5 MB cada vista | no verificado | Medio |
| **Commons: Gray's Anatomy (Häggström)** [C7] | n/a | dominio público (PD-scan, publicado antes de 1931) | no exigida (se sugiere citar) | Sí | Sí | PNG con etiquetas; sirve como referencia para dibujo propio | no medido | n/a | Bajo |
| **MuscleMap** (Colpan) [M1][M2] | MIT, © 2026 Melih Colpan | MIT; el origen del dibujo no se declara | aviso MIT | Sí | Sí | solo Swift/SwiftUI; habría que convertir | no medido | 22 músculos base y 14 subgrupos | Medio: sin autoría del arte |
| **react-body-highlighter** (giavinh79) [M3] | MIT | polígonos tomados de react-native-body-highlighter | acreditar fuente en README | Sí | Sí | componente React; vista anterior y posterior | no medido | 20 grupos aprox. | Medio |
| **react-native-body-highlighter** (HichamELBSI) [M4] | MIT | MIT; sin créditos de arte | aviso MIT | Sí | Sí | RN, soporte web no declarado | no medido | 12 a 18 regiones | Medio: sin autoría del arte |

Nota wger, cobertura: la API muestra **300 ejercicios con imagen principal** [W2]; el cruce por nombre con el catálogo no se pudo hacer (la búsqueda de la API respondió 404 y la lista completa no cabía en la herramienta). Los 308 con CC BY-SA 4 son fotos de usuarios (estilo "4", ninguna marcada `is_ai_generated`, de las 75 leídas) con 17 autores distintos y 5 sin autor en esa muestra [W2]. El significado del campo `style` no se encontró documentado: no se interpreta.

### 2. Detalle por fuente

**Everkinetic**
- Repo `everkinetic/data`: "Open data project based on everkinetic.com created by Greg Priday"; licencia CC-BY-SA-4.0; no dice quién hizo las imágenes ni cómo se obtuvieron [E1].
- `exercises.json` (356 091 caracteres): campos `id, name, title, primer, type, primary, secondary, equipment, steps, tips, references, svg, png`; sin campos de licencia ni autor por entrada [E2]. Las ~300 entradas van de 0001 a ~0310; en las partes leídas unas 10 no tienen imagen (por ejemplo `chin-ups`, `wide-grip-lat-pull-down`, `bent-over-row-with-barbell`, `standing-calf-raise-with-dumbbell`).
- Commons, `Biceps-curl-1.gif`: autor "Everkinetic", fuente everkinetic.com, CC BY-SA 3.0, 2010 [E3]. La atribución la hace quien subió el archivo; no se verificó con Everkinetic.
- opentraining-exercises: "all images are under CC BY-SA 3.0", autor Everkinetic, sitio original caído, convertidas de GIF/PNG a SVG [E6].
- Contradicción: 3.0 (Commons, wger, opentraining) frente a 4.0 (everkinetic/data, Workout Guide, GymMane) [E1][E3][E4][E6][E7]. Ver S3.

**wger**
- Licencias disponibles en la API: CC BY-SA 3, CC BY 4, CC BY-SA 4, CC0, ODbL [W1].
- Imágenes por licencia (filtro `license=` de la API): CC BY-SA 3 = 88, CC BY-SA 4 = 308, CC0 = 6, CC BY 4 = 0, ODbL = 0; suma 402, igual al total [W2]. Autores de las CC BY-SA 3 (83 leídas): Everkinetic 79, vacío 3, wger.de 1; de las CC BY-SA 4 (75 leídas): Franpol 25, philip 11, cshep442 6, otros 33, vacío 5 [W2]. No se leyeron las CC0 ni el resto de cada página.
- Los campos `license_title`, `license_object_url` y `license_derivative_source_url` vienen vacíos en las leídas [W2]. Es decir: la API da licencia y autor, pero no el enlace al original.
- Músculos: 15 (id 1 a 15), cada uno con SVG `main` y `secondary` y bandera `is_front` [W4]. El directorio también tiene `muscular_system_front.svg` y `muscular_system_back.svg` [W5].
- `SOURCES` del directorio de músculos contiene solo dos URLs: `File:Muscular_system-back.svg` y `File:Muscular_system.svg` en Commons [W5].
- La API aplica límites por endpoint (por ejemplo 120 por minuto en un listado de ingredientes) y no documenta términos de uso, atribución ni caché [W6].
- Una fuente de terceros dice que la documentación 2.6 habla de CC BY-SA 3.0 para los datos iniciales; no se verificó en la documentación (la página consultada devolvió 404).

**Workout Guide (bryllim)**
- Código y docs MIT, assets CC BY-SA 4.0, 302 ilustraciones SVG de 512x512 con fondo transparente, más archivos PNG de compatibilidad [E4][E5].
- "Seventy-six first-pose frames are vector-traced adaptations" de SVG rasterizados de Everkinetic; URLs de origen y cambios en `packages/workout-guide/manifest.json` [E5].
- GymMane (app GPLv3) conserva ese arte bajo CC BY-SA 4.0 y menciona además "Open Exercise Art" de Alex Mollard (CC BY-SA 4.0), que **no se pudo encontrar** [E7].

**open-exercise-illustrations**
- CC0 1.0, 415 ejercicios y 44 alias, 796 WebP de ~24 MB, muñeco gris sin rostro con fondo oscuro, 768x1024 en su mayoría; no dice si resalta músculos (solo etiquetas en metadatos) [A1].
- Avisos del propio autor: sin revisión de entrenador ni profesional médico, pueden fallar agarres o máquinas, los ejercicios unilaterales muestran un solo lado [A1].

**free-exercise-db y open-exercise-db**
- Unlicense, "800+" ejercicios; el README no dice de dónde vienen las imágenes [F1]. Issue #2: el mantenedor no sabe su origen y las deja "bajo tu riesgo"; issue #12 (2024): preguntó por uso comercial y quedó "pendiente añadir al README" [F2][F3].
- open-exercise-db (CC0) importó las imágenes "as-is" de free-exercise-db; wger y exercemus quedaron como solo referencia por incompatibilidad con CC0 [F4].
- Los nombres del `dist/exercises.json` (leído completo, ~870) coinciden con muchas de las filas del catálogo (por ejemplo press de banca, curl, sentadilla, remo, peso muerto), pero eso es irrelevante mientras no se aclare el origen.

**Wikimedia Commons: anatomía**
- `Muscular system.svg` y `Muscular system-back.svg`: autor Termininja, CC BY-SA 3.0, 2012, derivadas de PNG (Pectoralis major, Tibial anterior y Gastrocnemius, Latissimus dorsi) [C1][C2]. Son la base que cita wger.
- `Muscles front and back.svg` (CC BY-SA 4.0): redibujo de la figura de OpenStax [C3]. La figura original de OpenStax figura como CC BY 4.0 en Commons, por declaración del subidor [C4].
- `Muscles anterior labeled.png` (Häggström): collage de láminas de Gray's Anatomy 1918, marca de dominio público, 25 sep 2026 última versión [C7].
- La categoría "SVG human muscular system" lista 10 archivos [C8].

**Librerías MIT de mapa corporal**
- MuscleMap: MIT, © 2026 Melih Colpan; 22 músculos base y 14 subgrupos; iOS, macOS y SwiftUI; el origen del arte no se declara [M1][M2]. Un estudio previo indica que openGym derivó de ahí su geometría [P1].
- react-body-highlighter: MIT; dice haber "aprovechado" los polígonos de react-native-body-highlighter; vistas anterior y posterior; sin atribución de arte propia [M3].
- react-native-body-highlighter: MIT; sin créditos de arte; README sin menciones de autoría del dibujo [M4].

**Descartados por términos (no se usó su contenido)**
- Hevy: sus términos dicen que software, bases de datos y gráficos pertenecen a Hevy o sus licenciantes, prohíben copiar, explotar o crear derivados de los servicios y usar bots sin autorización [H1].
- MuscleWiki y ExerciseDB: sus términos prohíben scraping y descarga masiva (extracto de buscador, no leído en origen) [T1].
- Gym visual, openGym, RepCount: ya cubiertos en [P1]; no se revisaron de nuevo.

### 3. Reglas de las licencias relevantes

| Tema | Texto o interpretación | Fuente |
|---|---|---|
| Atribución CC BY-SA 4.0 | Conservar identificación del autor, aviso de copyright, referencias a la licencia y descargo de garantía, y un enlace al material si es razonable; indicar si se modificó y conservar avisos previos de modificación; declarar la licencia con su texto o enlace | [L1] §3(a) |
| Share-alike | Al compartir material **adaptado** (derivado o basado en la obra y modificado de modo que requiera permiso), la licencia de quien adapta debe ser CC con los mismos elementos, esta versión o posterior, o una BY-SA compatible; no se pueden añadir términos ni medidas técnicas que restrinjan esos derechos | [L1] §3(b) |
| Qué dispara la SA | Solo las adaptaciones. "Simply including an SA work unmodified alongside unrelated materials does not produce an adaptation". Una traducción sí es adaptación. Depende de la jurisdicción. Sin distribución pública no hay obligación | [L2] |
| Software | Creative Commons recomienda no usar CC para software; sí permite CC para arte separado y CC0 para software. BY-SA 4.0 es compatible en un solo sentido con GPLv3 | [L3] |
| ASF (como referencia, Buffalo Gym no es proyecto Apache) | CC-BY: categoría B, solo con etiqueta y en binario. CC-BY-SA: categoría B con excepción para medios sin modificar. CC0: categoría A. NC: X | [L4] |
| BY-SA 3.0 a 4.0 | Recuerdo del texto de la 3.0 (§4(b)): una adaptación puede licenciarse bajo una versión posterior con los mismos elementos. **No se verificó en esta sesión** | sin fuente, ver S4 |

## Cobertura frente al catálogo

Método: lectura manual de los nombres de Everkinetic (casi completo) y de free-exercise-db (completo) contra `nombre_en` de las 285 filas. Sin shell, sin script: cifras aproximadas.

| Bloque del catálogo (filas) | Everkinetic | Observación |
|---|---|---|
| Pecho (1 a 26) | ~18 | banca plana, inclinada y declinada, mancuernas, aperturas, cruces, fondos, flexiones, pullover |
| Espalda y jalones (27 a 47) | ~9 | dominadas, jalones, remo en polea, barra T, remo invertido; `chin-up` y `bent-over-row-with-barbell` sin imagen |
| Peso muerto y espalda baja (48 a 59) | ~8 | convencional, rumano, buenos días, hiperextensión, superman, encogimientos |
| Hombros (60 a 80) | ~13 | prensas, laterales, frontales, remo al mentón; faltan face pull, rotaciones, Y raise |
| Brazos (81 a 108) | ~25 | la mejor cobertura: curl y tríceps en casi todas sus variantes |
| Piernas (109 a 158) | ~27 | sentadillas, prensa, extensión y curl, zancadas, talones; faltan hip thrust, goblet, búlgara |
| Abdomen (159 a 181) | ~7 | crunch, rueda, plancha lateral, flexión lateral |
| Cuerpo completo, cardio, estiramientos, movilidad (182 a 208, 277 a 285) | ~3 | prácticamente nada |
| Variantes Smith, bandas, anillas, kettlebell, balón (209 a 276) | ~12 | Smith, Tate, Zottman; bandas y anillas casi nada |
| **Total** | **~120 con variantes cercanas; ~90 si solo se cuentan coincidencias casi exactas** | rango 32 a 42 % |

free-exercise-db tendría una cobertura mayor (estimación >50 %), pero no se recomienda. wger, open-exercise-illustrations y Workout Guide: sin medir.

## Recomendación (como evidencia, no decisión)

### a) Mapa anatómico SVG de músculos

| Prioridad | Opción | Por qué | Condiciones |
|---|---|---|---|
| 1 | **Dibujo propio** en SVG, con las regiones de `packages/shared/src/taxonomy.ts`, apoyado visualmente en láminas de Gray's Anatomy (dominio público) [C7] | Licencia propia (Apache-2.0), sin atribución, sin SA, ajustado a la taxonomía de 22 o más músculos | Cuesta tiempo de diseño (`ux`). No copiar el trazado de ninguna fuente con licencia; si se calca una lámina de Gray's, anotar cuál |
| 2 | **SVG de wger** (15 músculos, capa principal y secundaria, frente y espalda) con crédito a wger y a Termininja | Listo para usar, es exactamente "músculos resaltados", y su cadena (SOURCES a Commons, CC BY-SA 3.0) se puede comprobar | Carpeta aparte con su licencia CC BY-SA; si se recolorea o edita, esa versión es BY-SA. Faltan músculos de nuestra taxonomía (deltoide posterior, antebrazo, abductores, erectores, tibial) que habría que dibujar aparte. **Confirmar con wger** qué licencia llevan los overlays de `main` y `secondary` |
| 3 | MuscleMap o react-body-highlighter (MIT) | Rápido de integrar (react-body-highlighter es React) y sin share-alike | Nadie declara quién dibujó el cuerpo (MuscleMap) o es una cadena de dos eslabones sin autoría (react-body-highlighter). Escribir al autor antes de adoptar; hasta entonces riesgo medio |

### b) Imágenes o ilustraciones de ejecución

| Prioridad | Opción | Por qué | Condiciones |
|---|---|---|---|
| 1 | **Everkinetic**, tomado de su origen (`everkinetic/data` y Commons) o vía wger | Autor identificado, dibujos de un solo estilo, licencia explícita en dos puntos independientes, unos 300 ejercicios | Asumir BY-SA 3.0 para los originales (supuesto S3). Guardar en carpeta de assets con licencia propia y un manifiesto de créditos. Resolver con `legal` si se recolorea o vectoriza (es adaptación: debe publicarse como BY-SA). Unos 10 ejercicios de Everkinetic no tienen imagen |
| 2 | **wger, solo imágenes con autor identificado** (CC BY-SA 4) para huecos de cobertura | 300 imágenes principales; la API da licencia y autor por imagen | Excluir las 5+ sin autor y las CC0 sin autor verificado. Son fotos de personas reales: pedir a `legal` si hay derechos de imagen o datos personales. Estilo distinto al de Everkinetic |
| 3 | **open-exercise-illustrations** (CC0, IA) | Sin atribución y 415 ejercicios, estilo consistente | Hacer una revisión humana de calidad, tener claro que la titularidad de salidas de IA es incierta y pedir al autor el modelo y términos usados. No mezclarlo con el estilo de Everkinetic en la misma pantalla |
| 4 | **Sin imagen de ejecución**: mostrar el mapa muscular (a) como único visual | Cubre el 100 % del catálogo sin riesgo de procedencia | Es el respaldo para el 58 a 68 % de ejercicios que Everkinetic no cubre |

Notas:
- Los ejercicios sin imagen son el caso mayoritario si solo se usa Everkinetic; hay que decidir (`pm`) si se acepta o si se complementa con la prioridad 2 o 3.
- No mezclar estilos dentro de una misma pantalla sin diseño (`ux`).
- No usar free-exercise-db, open-exercise-db, wrkout, RepDB (como dataset del repo), Gym visual, ExerciseDB ni nada de Hevy, openGym, RepCount o MuscleWiki.

### Repo frente a descarga en CI

| Escenario | Lectura |
|---|---|
| Imágenes CC BY-SA o CC0 dentro del repo público | Permitido por la licencia (redistribución con atribución). Subir peso al repositorio e historial git; lo decide `arquitecto` |
| Descarga en CI o postinstalación con commit fijo y checksum | Evita binarios en el repo y facilita retirar una imagen. No cambia la atribución: la app empaquetada igualmente distribuye copias |
| PWA con caché offline | Cada instalación guarda copias; la atribución y el texto de licencia deben estar dentro de la app y funcionar sin conexión |
| Fuentes con "no republicar" (RepDB, Gym visual) | No aplican a esta decisión: no entran al repo en ningún caso |

## Modelo de atribución propuesto (borrador, sujeto a revisión humana)

### Principios
1. Cada imagen de terceros lleva Título, Autor, Fuente (URL) y Licencia (enlace), más "cambios" si se modificó. Un manifiesto (por ejemplo `apps/web/public/assets-credits.json`) lo registra por archivo; los nombres de campo los define `arquitecto`.
2. Los assets CC BY-SA viven en una carpeta propia con su `LICENSE` (texto o enlace) y un aviso de que **no** están bajo Apache-2.0.
3. El crédito es visible dentro de la app, también sin conexión.
4. No ofuscar ni cifrar las imágenes (BY-SA 4.0 prohíbe añadir medidas técnicas que restrinjan los derechos) [L1].
5. Guardar commit, fecha y copia de la licencia de cada fuente.

### Texto para `NOTICE.md` (nueva sección)

```markdown
## Imágenes de ejercicios y mapa muscular

Estas imágenes **no** están bajo Apache-2.0: conservan la licencia de su autor y viven en `<carpeta-de-assets>/` con su propio aviso.

### Ilustraciones de ejercicios (Everkinetic)
- **Qué es:** ilustraciones de ejercicios de Everkinetic (http://everkinetic.com/, datos en https://github.com/everkinetic/data).
- **Autor:** Everkinetic (Greg Priday).
- **Licencia:** Creative Commons Atribución-CompartirIgual (CC BY-SA). Los archivos de Wikimedia Commons declaran la versión 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); el repositorio de datos declara la 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
- **Cambios:** `<describir: convertidas a WebP, reescaladas, recoloreadas, etc.>`. Las versiones modificadas se publican bajo la misma licencia.
- **Créditos por imagen:** `<ruta>/assets-credits.json`.

### Mapa muscular (<fuente final>)
- **Qué es:** `<si wger>` SVG de músculos del proyecto wger (https://github.com/wger-project/wger), basados en `Muscular system.svg` y `Muscular system-back.svg` de Termininja en Wikimedia Commons.
- **Licencia:** CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). `<si es dibujo propio: Apache-2.0, sin atribución necesaria>`
- **Cambios:** `<describir>`.

### Otras imágenes (wger, `<si se usan>`)
- Fotografías de ejercicios del proyecto wger (https://wger.de). Cada imagen indica su autor y licencia (CC BY-SA 4.0 salvo indicación) en `assets-credits.json`.

Este aviso no es asesoría legal; las condiciones válidas son las de cada licencia.
```

### Texto para la pantalla «Créditos» (borrador)

```
Imágenes de ejercicios
Ilustraciones: Everkinetic (everkinetic.com), licencia CC BY-SA. Las que hemos modificado se publican bajo la misma licencia.
Mapa muscular: <wger / Termininja, CC BY-SA 3.0> o <ilustración propia>.
Fotografías de wger.de: autor y licencia indicados en cada ejercicio.

[Ver créditos de cada imagen]   [Licencias]
```

- En cada ejercicio con imagen de terceros, una línea pequeña: «Imagen: *autor* · CC BY-SA 4.0» con enlace a la licencia y a la fuente.
- Las listas de créditos y los enlaces a las licencias deben estar en la caché offline.
- Cuando una imagen se sustituye o retira, actualizar el manifiesto y `NOTICE.md` en el mismo cambio.

## Requisitos candidatos (para `pm`; no deciden alcance)

| ID | Candidato | Evidencia |
|---|---|---|
| RC-I1 | Toda imagen de terceros tiene un registro con título, autor, fuente, licencia y cambios | [L1] §3(a) |
| RC-I2 | La app muestra el crédito de cada imagen, también sin conexión | [L1], PWA offline |
| RC-I3 | Los assets BY-SA están en carpeta separada con su licencia y no se describen como Apache-2.0 | [L1] §3(b), [L2] |
| RC-I4 | Ninguna imagen se incluye si su autor es desconocido o su procedencia está en duda (incluye fotos de wger sin autor) | [F2][W2] |
| RC-I5 | Un ejercicio sin imagen de ejecución sigue mostrando su mapa muscular | cobertura parcial |
| RC-I6 | Hay una forma documentada de retirar una imagen y su crédito | procedencia no auditada |
| RC-I7 | Ninguna imagen se usa como entrada de modelos generativos | RepDB [P2], Gym visual [P1] |

## Supuestos (sin respaldo suficiente)

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S1 | Los ejercicios sin imagen aceptable pueden mostrar solo el mapa muscular | Confirmación del usuario y `ux` |
| S2 | Los dibujos de Everkinetic son obra propia de su autor (no copiados de terceros) | Escribir al autor o a wger; buscar el aviso original en archive.org; revisión de `legal` |
| S3 | Para los originales de Everkinetic vale CC BY-SA 3.0 (Commons, wger, opentraining), no la 4.0 de su repo de datos; si se publica una adaptación bajo 4.0 hay que comprobar que la 3.0 lo permita | `legal`; leer el texto legal 3.0 §4(b) |
| S4 | La recoloración, el paso a WebP o a SVG son "adaptaciones" que obligan a publicar el resultado como BY-SA; el reescalado simple podría no serlo | `legal`; la definición depende de la jurisdicción (Chile no analizado) |
| S5 | Incluir imágenes BY-SA sin modificar en una carpeta separada no obliga a licenciar el código como BY-SA | `legal`; apoyado en [L2], que no trata software |
| S6 | Los overlays SVG de músculos de wger llevan CC BY-SA 3.0 por derivar de Termininja | Preguntar a wger; revisar el historial de la carpeta `muscles` |
| S7 | Las fotos de wger con autor identificado fueron subidas por su autor | wger no documenta cómo modera; sin verificar |
| S8 | open-exercise-illustrations no usó imágenes de terceros como referencia | Preguntar al autor |
| S9 | La cobertura real (90 a 120 de 285) se parece a la estimada | Script de cruce por nombre (`qa` o `datos-ia`) cuando haya shell |

## Preguntas sin respuesta

1. ¿Qué licencia exacta tienen los SVG `main` y `secondary` de músculos de wger? (el `SOURCES` solo cita dos archivos)
2. ¿Everkinetic publicó los dibujos bajo CC BY-SA 3.0 o 4.0, y existe un aviso original verificable (la web está caída)?
3. ¿Cuántos de los 285 ejercicios tienen imagen en wger? No se pudo cruzar.
4. ¿Qué modelo de IA usó open-exercise-illustrations y con qué términos?
5. ¿Qué es "Open Exercise Art" de Alex Mollard? No se encontró un repositorio.
6. ¿Cuántos ejercicios gratuitos tiene RepDB hoy, 250 o 708?
7. ¿Hay problemas de derechos de imagen o de datos personales en las fotos de usuarios de wger (Ley 19.628 y 21.719)? Para `legal`.
8. ¿Qué músculos de nuestra taxonomía no cubre ninguna fuente abierta?

## Riesgos

| Riesgo | Efecto | Mitigación |
|---|---|---|
| SA contagia a las imágenes modificadas | Las versiones recoloreadas son BY-SA; no se puede cerrar su licencia | Carpeta separada, aviso, modificar lo mínimo |
| Procedencia no auditada de Everkinetic y wger | Retirada de imágenes por reclamo de un tercero | Manifiesto por imagen y proceso de retiro (RC-I6) |
| Mezclar CC BY-SA 3.0 y 4.0 | Cumplimiento ambiguo al adaptar | Mantener cada archivo con su versión original y `legal` |
| IA sin revisión (open-exercise-illustrations) | Imágenes técnicamente incorrectas o con titularidad dudosa | Revisión humana; usarla solo si hace falta |
| Cambios de licencia futuros | Fuentes pueden modificar términos (RepDB cambió el suyo al menos 8 veces [P2]) | Fijar commit y guardar copia de la licencia |
| Cobertura parcial | Muchos ejercicios sin imagen | Mapa muscular como respaldo (RC-I5) |
| Confundir "el repo declara CC0/Unlicense" con "el autor tiene derechos" | Infracción de terceros | No usar free-exercise-db ni derivados |

## Confianza

| Hallazgo | Confianza |
|---|---|
| Licencias y conteos de la API de wger (402 imágenes, reparto por licencia) | alta (API consultada; filtros coherentes entre sí) |
| Reparto de autores en wger | media (solo 83 y 75 registros leídos) |
| Everkinetic: CC BY-SA, 3.0 en Commons y 4.0 en su repo | alta que existe la declaración; media sobre cuál rige |
| Procedencia propia de Everkinetic | media a baja (no se auditó) |
| free-exercise-db: origen desconocido | alta (cita del mantenedor) |
| SA solo para adaptaciones y mera inclusión no contagia | media (interpretación de CC, no es ley ni analiza software ni Chile) |
| Overlays de músculos de wger derivan de Termininja | media (por el `SOURCES`, sin confirmación) |
| Cobertura de Everkinetic (32 a 42 %) | media a baja (manual, sin script) |
| Cobertura de wger y open-exercise-illustrations | no medida |
| Calidad visual de cualquier imagen | no verificada (no se abrió ninguna) |
| Términos de ExerciseDB, MuscleWiki | media a baja (extracto de buscador) |
| Compatibilidad práctica con un repo Apache-2.0 | media, pendiente de `legal` |

## Siguiente paso recomendado

1. El usuario responde: ¿se acepta una carpeta de assets bajo CC BY-SA dentro del repo Apache-2.0? ¿Basta mostrar el mapa muscular cuando no hay imagen?
2. `legal` revisa S3, S4 y S5 y el texto de `NOTICE.md` y de «Créditos».
3. Escribir (el usuario, o con apoyo de `investigador`) al autor de wger y a Everkinetic/`everkinetic/data` por S2 y S6.
4. Prueba comparativa: tomar 30 ejercicios del catálogo y medir cobertura real en Everkinetic y wger con un script (S9); una persona revisa la calidad visual.
5. `pm` decide alcance; `arquitecto` define manifiesto de créditos y si los assets van en repo o en CI.

## Fuentes (consultadas el 2026-12-12 salvo indicación)

**Previas del repo**
- P1 `docs/investigacion/contenido-ejercicios.md` (2026-12-05)
- P2 `docs/investigacion/catalogo-repdb.md` (2026-12-05)

**Everkinetic y derivados**
- E1 everkinetic/data: https://github.com/everkinetic/data
- E2 everkinetic/data, `exercises.json`: https://raw.githubusercontent.com/everkinetic/data/master/dist/exercises.json
- E3 Commons, `Biceps-curl-1.gif`: https://commons.wikimedia.org/wiki/File:Biceps-curl-1.gif
- E4 Workout Guide: https://github.com/bryllim/workout-guide
- E5 Workout Guide, ATTRIBUTION y LICENSES: https://raw.githubusercontent.com/bryllim/workout-guide/main/ATTRIBUTION.md y https://raw.githubusercontent.com/bryllim/workout-guide/main/LICENSES.md (resumidos por la herramienta)
- E6 opentraining-exercises: https://github.com/chaosbastler/opentraining-exercises
- E7 GymMane, CREDITS: https://raw.githubusercontent.com/InlitX/GymMane/master/CREDITS.md

**wger**
- W1 Licencias: https://wger.de/api/v2/license/
- W2 Imágenes: https://wger.de/api/v2/exerciseimage/?limit=1 y filtros `license=1`, `license=2`, `license=3`, `license=4`, `license=5`, `is_main=true`; páginas de 100 en `license=1` y `license=2`
- W3 Repositorio: https://github.com/wger-project/wger
- W4 Músculos: https://wger.de/api/v2/muscle/
- W5 Directorio de músculos y `SOURCES`: https://github.com/wger-project/wger/tree/master/wger/core/static/images/muscles y https://raw.githubusercontent.com/wger-project/wger/master/wger/core/static/images/muscles/SOURCES
- W6 Documentación de la API (límites): https://wger.readthedocs.io/en/latest/api/api.html

**Wikimedia Commons**
- C1 `Muscular system.svg`: https://commons.wikimedia.org/wiki/File:Muscular_system.svg
- C2 `Muscular system-back.svg`: https://commons.wikimedia.org/wiki/File:Muscular_system-back.svg
- C3 `Muscles front and back.svg`: https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg
- C4 `1105 Anterior and Posterior Views of Muscles.jpg` (OpenStax): https://commons.wikimedia.org/wiki/File:1105_Anterior_and_Posterior_Views_of_Muscles.jpg
- C5 `Anatomical terminology muscles enko.svg`: https://commons.wikimedia.org/wiki/File:Anatomical_terminology_muscles_enko.svg
- C6 `Bougle, Human muscular system, anterior-ca.svg`: https://commons.wikimedia.org/wiki/File:Bougle,_Human_muscular_system,_anterior-ca.svg
- C7 `Muscles anterior labeled.png`: https://commons.wikimedia.org/wiki/File:Muscles_anterior_labeled.png
- C8 Categoría "SVG human muscular system": https://commons.wikimedia.org/wiki/Category:SVG_human_muscular_system

**free-exercise-db y relacionados**
- F1 free-exercise-db: https://github.com/yuhonas/free-exercise-db y `dist/exercises.json`
- F2 Issue #2: https://github.com/yuhonas/free-exercise-db/issues/2
- F3 Issue #12: https://github.com/yuhonas/free-exercise-db/issues/12
- F4 open-exercise-db: https://github.com/Cawlumm/open-exercise-db
- X1 exercemus/exercises: https://github.com/exercemus/exercises

**IA y librerías**
- A1 open-exercise-illustrations: https://github.com/hitmanrepo/open-exercise-illustrations
- M1 MuscleMap: https://github.com/melihcolpan/MuscleMap
- M2 MuscleMap, LICENSE: https://raw.githubusercontent.com/melihcolpan/MuscleMap/main/LICENSE
- M3 react-body-highlighter: https://github.com/giavinh79/react-body-highlighter
- M4 react-native-body-highlighter: https://github.com/HichamELBSI/react-native-body-highlighter y https://raw.githubusercontent.com/HichamELBSI/react-native-body-highlighter/main/README.md

**Licencias**
- L1 CC BY-SA 4.0, texto legal: https://creativecommons.org/licenses/by-sa/4.0/legalcode.en
- L2 CC, ShareAlike interpretation: http://wiki.creativecommons.org/ShareAlike_interpretation
- L3 CC, FAQ: https://creativecommons.org/faq/
- L4 ASF, licencias de terceros: https://www.apache.org/legal/resolved.html

**Términos de servicios descartados**
- H1 Hevy, términos: https://www.hevyapp.com/legal/terms-and-conditions/ (leídos solo para advertir; no se usó su contenido)
- T1 Resultados de búsqueda sobre términos de MuscleWiki (https://musclewiki.com/api-terms) y de ExerciseDB (https://exercisedb.notion.site/ExerciseDB-API-Terms-of-Use-226983b728ca8090bf7be79564e4b356). Solo extractos del buscador: la página de ExerciseDB no se pudo leer

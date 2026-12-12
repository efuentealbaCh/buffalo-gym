# Botón «Ver ejecución»: fuentes de GIF, animación y vídeo para novatos

- Fecha de consulta de todas las fuentes: 2026-12-12
- Decisión que informa: cómo mostrar «cómo se hace el ejercicio» (animación corta, vídeo o enlace) desde la ficha y desde la rutina o sesión. La decide `pm` con el usuario; `legal` revisa licencias; `arquitecto` el diseño de caché y manifiesto.
- Evidencia que la cambiaría: dictamen de `legal` sobre CC BY-SA 3.0/4.0 y CC BY 3.0, que el usuario rechace mostrar personas reales, o una respuesta de wger o de Everkinetic sobre procedencia.
- **No es asesoría legal.** Las lecturas de licencia son del investigador y muchas páginas se leyeron con una herramienta que resume el texto. La licencia final la revisa una persona (`legal` y el usuario).
- Extiende, sin repetir, [imagenes-ejercicios-licencias.md](imagenes-ejercicios-licencias.md) y el [ADR 0014](../adr/0014-ficha-visual-mapa-consejos-imagenes.md). Lo ya descartado allí (free-exercise-db, open-exercise-db, ExerciseDB/AscendAPI, Gym visual y derivados, RepDB como dataset, Hevy, RepCount, MuscleWiki) sigue descartado.
- **Limitación de método:** en esta sesión no hubo shell. No descargué ningún archivo y **no medí pesos**: todo tamaño de esta nota es el que declara la página de origen (Commons o API de wger). El cruce con el catálogo de 285 ejercicios se hizo a mano sobre `catalog/own/nombres-ejercicios.csv`, sin script (confianza media a baja). Por lo mismo no pude hacer el commit (ver reporte).

## Resumen

1. **No existe una biblioteca abierta, completa y coherente de GIF o vídeo para los 285 ejercicios.** Lo que hay son tres bolsas parciales con licencias distintas: vídeos de wger (CC BY-SA 4.0, 178 clips, unos 53 a 68 ejercicios del catálogo, pero en 1080p y de varios MB), clips sueltos de Wikimedia Commons (unos 25 a 35 ejercicios, licencias mezcladas: dominio público, CC BY 3.0, CC BY-SA 3.0 y 4.0) y las dos poses por ejercicio de Everkinetic (32 a 42 % del catálogo, ya previstas en la fase 2).
2. **Everkinetic no trae GIF: trae dos poses por ejercicio** («relaxation» y «tension», en SVG y PNG). Alternar las dos poses da una «animación» de bajo peso (unos 12 KB por pose en la muestra medida por Commons) sin sumar una fuente nueva, pero cubre a lo más el 42 %.
3. **El embed de YouTube choca hoy con tres reglas del proyecto**: NF-23 (sin terceros al abrir una ficha), `Referrer-Policy: no-referrer` (YouTube exige el Referer; sin él, el reproductor puede fallar con «error 153») y la CSP (`default-src 'self'`, sin `frame-src`). Tampoco funciona sin conexión. Un enlace de texto que sale de la app no tiene esos problemas, pero necesita a alguien que lo cure.
4. **Presupuesto:** con 3 pesos por clip (30 KB, 300 KB y 1 MB), 60 ejercicios pesan 1,8 MB, 18 MB y 60 MB; 285 ejercicios, 8,6 MB, 85,5 MB y 285 MB. Solo los dos primeros caben bajo los 100 MB guardados de NF-04, y solo el primero se acerca al orden de magnitud del precache actual (1,08 MB). El 3.º (1 MB por clip) rompe NF-04 con 285 ejercicios.
5. **Recomendación (no decisión):** híbrido por cobertura. Base: animación de dos poses de Everkinetic bajo demanda; encima, un núcleo corto de clips reales con licencia verificada (preferir CC BY 3.0 sin share-alike), recomprimidos y guardables sin conexión; para el resto, mapa muscular, consejos de texto y, si el usuario lo acepta, un enlace de texto curado. Embed descartado por ahora.

## Tabla comparativa de fuentes y opciones

Cobertura = ejercicios del catálogo de 285 que la fuente podría ilustrar (nombres comparados a mano). «SA» = share-alike. «Pesos» = declarados por la fuente, no medidos por mí.

| Fuente / opción | Formato real | Licencia (exacta según la página) | Atribución | Recomprimir (GIF→WebM, etc.) | Peso por clip declarado | Cobertura estimada de 285 | Riesgo de procedencia |
|---|---|---|---|---|---|---|---|
| **Everkinetic** (everkinetic/data, Commons) [A1][A2][A3] | Dos poses por ejercicio: `svg/NNNN-relaxation.svg` y `-tension.svg`, más PNG. No hay GIF en el repo. El `Biceps-curl-1` de Commons fue un GIF y hoy es PNG de 221x275 y 11 982 bytes [A1] | CC BY-SA 4.0 (repo de datos); CC BY-SA 3.0 (Commons) [A1][A2] | Autor «Everkinetic», licencia, cambios | Sí, con SA sobre lo adaptado | ~12 KB por pose (una muestra) | 90 a 120 (32 a 42 %), del estudio previo | Medio (autor identificado, sitio original caído) |
| **wger: vídeos** [W1][W2] | MP4 H.264, 1080p casi todos (98 de 100 en la primera página), 5,7 a 45,9 s | Todos CC BY-SA 4 (licencia id 2) en las 178 entradas leídas; autor «Goulart» en 176 y «gustavo5» en 2 [W1][W2] | Autor por vídeo (`license_author`), licencia | Sí, pero el resultado es adaptación: BY-SA | Mín. 0,6 MB, mediana ~7,9 MB, máx. ~30,9 MB (primeras 100 entradas); 2 entradas con tamaño 0 [W1] | 53 con nombre casi idéntico y hasta ~68 con coincidencias probables (ver «Cruce con el catálogo») | Medio: personas reales en gimnasio; wger no documenta moderación |
| **wger: imágenes** | Fotos fijas | Ver estudio previo | ver estudio previo | n/a | n/a | no relevante aquí | Medio |
| **Commons: serie FitnessScape** [D1][D2][D3][D4] | WebM VP9 sin audio, 1280x720, 3,8 a 7,4 s, recortes de un vídeo de YouTube | **CC BY 3.0** (sin SA), por la licencia CC que YouTube ofrecía «hasta el 31 de julio de 2025» [D2] | Autor FitnessScape, título, fuente, licencia | Sí; sin SA, pero hay que indicar el cambio | 285 KB a 552 KB (leído: sentadilla 552 KB, dominadas 350 KB, peso muerto 436 KB; el resto, de la lista de la categoría) | ~9 clips: sentadilla, press de banca, remo inclinado, peso muerto, crunch colgado, press inclinado, elevación de piernas, dominadas, press de hombros | Medio: licencia derivada de la etiqueta de YouTube; se confirmó en 3 de los 9 clips |
| **Commons: clips CDC y HHS** [C1][C2][C3][C4][D7] | 22 GIF animados «Growing Stronger» (5 a 62 KB, de 6 a 7 fotogramas, 6 a 7,5 s) y 2 vídeos WebM 320x240 («Chest Press», «Seated Leg Press», 3,4 y 6,3 MB) | Dominio público (obra del gobierno federal de EE. UU.), declarada por quien subió el archivo [C2][C3][C4][D7] | No exigida; conviene citar al CDC | Sí, sin obligación | 5 a 62 KB (GIF) | ~10 a 14 (sentadilla, zancada, subida al cajón, curl de bíceps, press de hombros, remo al mentón, elevación de talones, abdominal, hamstring y quad stretch, flexión en pared) | Bajo a medio: personas mayores, material de 2002 a 2012; no se verificó que cada foto sea 100 % del CDC (el CDC puede incluir fotos de terceros) |
| **Commons: Wensceslao (GIF)** [B2][B3][B4] | GIF animado: `Squats.gif` 640x480, 66 fotogramas, 2,6 s, 547 KB; `Pushups.gif` 52 fotogramas, 2,1 s, 569 KB; `Squats wbs.gif` 150x113, 112 KB | CC BY-SA 4.0 (3 archivos leídos); autor Wensceslao, obra propia [B2][B3][B4] | Autor, licencia, cambios | Sí, con SA | 112 a 569 KB | ~8 (sentadilla, flexión, abdominal, elevación de piernas, saltos de tijera, burpee, rodillas altas, cuerda) | Medio |
| **Commons: otros GIF** [B1][B5][B6] | `Pullup.gif` 152x168, 54 fotogramas, 706 KB: CC BY-SA 3.0 y GFDL 1.2+ (usuario de Wikipedia) [B5]; `PreacherBenchBicepsCurl.gif` 128 KB, `SmithMachineBenchPress.gif` 111 KB, `Pscleanjerk.gif` 130 KB (licencia **no leída**) [B6] | mixtas | por archivo | caso a caso | 111 a 706 KB | ~4 (dominadas, curl predicador, press en Smith, cargada de potencia) | Medio; revisar cada archivo |
| **Commons: Your Move (ymove.app)** [D5][D6] | WebM VP9 sin audio, 720x1280, 14 a 18 s, 1,06 y 1,81 MB | Declaran CC BY-SA 4.0, pero **tienen solicitud de borrado desde 2026-11-05** («no hay indicio de licencia CC en la fuente enlazada») [D5][D6] | n/a | n/a | 1,06 a 1,81 MB | n/a | **Alto. Descartar.** Es además una API comercial |
| **Commons: Colossus Fitness, Kettlebell farmer walks** [D8][D9] | Tutoriales largos (3 min 33 s, 33,7 MB; 20 s, 2,8 MB) | CC BY 3.0 «pendiente de revisión de licencia» (Colossus); CC BY-SA 4.0 (Taco Fleur) | por archivo | requiere recortar | 2,8 a 33,7 MB | 2 | Medio a alto (Colossus aún sin revisar) |
| **NIA Go4Life** (vídeos del NIA) [N1] | Vídeos en el canal de YouTube del NIA | Una copia archivada de 2013 dice que la información y publicaciones del sitio son de dominio público; los vídeos se podían incrustar; la campaña ya terminó; **términos actuales no verificados** [N1] | Se agradece citar al NIA | No verificado | n/a | no medida | Medio: términos desactualizados, solo búsqueda |
| **Lottie / LottieFiles** [L1] | JSON vectorial | «Lottie Simple License»: permite uso, modificación y redistribución, también comercial; atribución «fuertemente recomendada»; toda redistribución **debe llevar los mismos términos** y las modificaciones son derivadas bajo esa licencia [L1] | recomendada | Sí, bajo los mismos términos | no medido (más ligero que vídeo, por naturaleza vectorial; no medido) | Nula en la práctica: no se encontró una colección de ejercicios de gimnasio ni revisé el catálogo de LottieFiles | Medio; añade una dependencia de reproductor (no evaluada) |
| `omercotkd/exercises-gifs` [H1] | GIF de un dataset de Kaggle | «MIT» del repo, pero el README dice «no soy dueño del contenido, todos los derechos son de los creadores» [H1] | n/a | n/a | n/a | n/a | **Descartar.** La procedencia (Kaggle, GIF «Fitness Exercises with Animations») no es verificable; probable derivado de ExerciseDB (inferencia, no confirmada) |
| **Vídeo/GIF propietario** (ExerciseDB, MuscleWiki, Gym visual, Hevy, RepDB-GIF) | n/a | propietarias; términos prohíben descarga y reutilización (ver estudio previo) | n/a | No | n/a | n/a | **Descartar** |
| **Embed/enlace externo (YouTube)** [Y1][Y2][Y3] | iframe o enlace | Términos de YouTube y del canal; el embed está permitido, la descarga no [Y3] | n/a | No aplica (no se copia) | Depende del vídeo; no cacheable | Hasta 285 si alguien cura 285 enlaces | Bajo en licencia, alto en enlaces rotos, privacidad y offline |
| **Animación propia** de las poses (SVG/CSS o bucle propio) | SVG animado o CSS | Apache-2.0, sin atribución | no exigida | n/a | SVG pequeño; **no medido** | 285 si se dibujan (esfuerzo en «Opción C») | Bajo: obra propia, sin IA generativa (D-FV-02) |

### Cruce con el catálogo (hecho a mano, sin script)

- **wger, vídeos:** la API devuelve 178 vídeos [W1] sobre 60 ejercicios distintos (primeras 100 entradas) y 48 (siguientes 78), con solapamiento: unos 93 ids distintos. Leí los nombres en inglés de 91 de ellos con `exerciseinfo?id__in=` [W3]; **no pude leer 161 y 184** (respuesta truncada). Contra `nombre_en` hay **53 coincidencias casi exactas** (por ejemplo `Barbell bench press`, `Dumbbell fly`, `Lat pulldown`, `Pendlay row`, `Meadows row`, `Hack squat`, `Face pull`, `Barbell hip thrust`, `Machine hip abduction`, `Seated calf raise`, `Pull-up`, `Romanian deadlift`) y unas **15 más probables** (por ejemplo `Shoulder Press, Barbell` con `Barbell overhead press`, `Upright Row, SZ-bar` con `Upright row`, `Low Pulley Cable Fly` con `Low-to-high cable crossover`). Total: 53 (19 %) a ~68 (24 %). Sin coincidencia: `Reverse Nordic Curl`, `Incline bench pulldown`, `Cable Chest Press - Incline`, `Front Raise (Cable)`, `Cable Tricep Kickback`, entre otros. Confianza media: el cruce es manual.
- **Qué no cubre ninguna fuente de clips:** cardio (15 filas con sistema cardiovascular), kettlebell, bandas, anillas, balón, estiramientos y movilidad, y casi todo el bloque «variantes» (filas 209 a 285). Sentadillas, press y jalones de gimnasio sí.
- **Commons + CDC:** unos 25 a 35 ejercicios (9 a 12 %), con estilos distintos (un hombre, una mujer, ancianos, dibujo, fondo negro).
- **Unión de todo lo abierto:** no medida. Es plausible que se solape mucho en los básicos de barra y máquina; no afirmo un porcentaje.

## Hechos

Cada hecho lleva su fuente; las fuentes están al final. Fecha de consulta: 2026-12-12.

### Fuentes de clips y animaciones

1. El `Biceps-curl-1` de Commons figura hoy como PNG de 221x275 y 11 982 bytes (CC BY-SA 3.0, autor Everkinetic); su historial dice que fue un GIF convertido a PNG por un bot, y que el GIF original tenía una tabla de color no gris [A1]. Que el GIF original fuese animado **no se pudo comprobar**.
2. El `exercises.json` de Everkinetic ofrece, por ejercicio, dos imágenes con nombres `…-relaxation` y `…-tension` (SVG y PNG); no tiene campos de GIF. Algunos ejercicios tienen listas vacías [A3]. El repo declara CC-BY-SA-4.0 y se describe como «proyecto de datos abierto basado en everkinetic.com, creado por Greg Priday» [A2].
3. wger expone 178 vídeos con campos `license`, `license_author`, `size`, `duration`, `width`, `height`, `codec` [W1]. Todos los leídos son licencia id 2, «Creative Commons Attribution Share Alike 4» [W1][W2]. Resolución 1920x1080 en 98 de 100 (primera página) y 74 de 78 (segunda); 640x352 en 2+2; dos entradas con tamaño 0 y resolución 0x0 (parecen marcadores) [W1]. Peso: mínimo 602 310 bytes, mediana ~7,9 MB, máximo ~30,9 MB; duración 5,7 a 45,9 s [W1]. Cálculo hecho a mano por la herramienta; puede haber un error pequeño de conteo.
4. Las licencias de la API de wger son CC BY-SA 3, CC BY-SA 4, CC BY 4, CC0 y ODbL [W2]. Los campos `license_object_url` y `license_derivative_source_url` de los vídeos existen en el esquema [W1].
5. En Commons, `Category:Fitness animations` tiene 58 GIF [B1]. `Squats.gif` (66 fotogramas, 2,6 s, 547 KB, 640x480, CC BY-SA 4.0, Wensceslao, 2020) y `Pushups.gif` (52 fotogramas, 2,1 s, 569 KB) están leídos [B2][B3]. `Pullup.gif` pesa 706 KB, CC BY-SA 3.0 y GFDL [B5].
6. `Category:CDC strength training for older adults` tiene 22 GIF de 5 a 62 KB, todos con marca de dominio público por ser obra del gobierno de EE. UU. [C1]. `Squat` (7 fotogramas, 6 s, 18 KB), `Biceps curl` (6 fotogramas, 6,8 s, 17 KB) y `Lunge` (7 fotogramas, 7,5 s, 26 KB) están leídos [C2][C3][C4]. Fuente: las páginas «Growing Stronger» del CDC (2002, material de 2012 en Commons) [C2][C3][C4].
7. `Category:Videos of people demonstrating strength training exercises` tiene 31 vídeos. Los clips cortos de FitnessScape (3,8 a 7,4 s, 1280x720, sin audio, 285 a 552 KB) son recortes de un vídeo de YouTube, licenciados CC BY 3.0 «hasta el 31 de julio de 2025»; Commons advierte que el cambio de YouTube a CC BY 4.0 desde el 1 de agosto de 2025 no es retroactivo [D1][D2][D3][D4].
8. Los vídeos de «Your Move» (ymove.app) están nominados para borrado desde el 2026-11-05 por no haber indicio de licencia CC en la fuente [D5][D6].
9. La licencia de LottieFiles permite modificar y redistribuir, con atribución recomendada, pero exige que toda redistribución conserve los mismos términos y no permite imponer otros [L1].
10. El repo `omercotkd/exercises-gifs` es una copia de respaldo de GIF de un dataset de Kaggle; su README dice que no posee el contenido [H1].

### Enlace o embed externo

11. Los términos de YouTube prohíben descargar, copiar o redistribuir contenido salvo que el servicio lo autorice, y el acceso automatizado (bots, scrapers) [Y3]. Esos términos no tratan las licencias Creative Commons [Y3].
12. Condiciones para incrustar: el reproductor no se puede modificar salvo lo que la documentación de la API describa; no se pueden poner superposiciones sobre el reproductor; viewport mínimo de 200x200 px; **no se puede suprimir el encabezado Referer**; un solo reproductor con autoplay por pantalla, y solo si está visible en más de la mitad [Y1].
13. El modo de privacidad mejorada (`youtube-nocookie.com`) hace que las vistas del embed no influyan en la experiencia de YouTube del usuario y que los anuncios no sean personalizados; no impide que el sitio al que se navega rastree; falta de Referer puede dar «error 153» [Y2]. Un blog de terceros (fecha incierta) informa de que aun así se guarda un identificador `yt-remote-device-id` en el almacenamiento local; **no verificado** [Y5].
14. Una licencia CC BY de YouTube permite que terceros reutilicen el vídeo cumpliendo CC BY; la página no dice si el autor puede cambiarla después [Y4].
15. El proyecto hoy tiene `Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; … connect-src 'self'; frame-ancestors 'none'` y `Referrer-Policy: no-referrer` en `apps/web/public/_headers:4-5`. No hay `frame-src` ni `media-src`.
16. NF-23 (requisitos de la ficha visual): «sin pedir recursos a servidores de terceros al abrir una ficha (nada de enlaces directos a otros sitios ni CDN externos)». NF-04: menos de 100 MB guardados y menos de 200 MB en total [R1].

### Formatos, peso y navegadores

17. Ejemplo de web.dev: un GIF de 3,7 MB pasa a 551 KB en MP4 y a 341 KB en WebM (VP9, `-crf 41`); para imitar un GIF, `<video autoplay loop muted playsinline>` con WebM antes que MP4 [F1]. Es un solo ejemplo, no una regla.
18. MDN: GIF es el menos eficiente; WebP y AVIF animados comprimen mejor. AVIF animado: Chrome 85, Safari 16.1+, Firefox 113+; WebP animado: Safari 14+ en macOS Big Sur o posterior; AVIF no se muestra progresivamente [F2]. caniuse: AVIF en Safari iOS desde 16.0; WebP en Safari iOS desde 14; WebM en Safari iOS con soporte completo desde 17.4 y parcial de 12.2 a 17.3 [F3][F7][F8].
19. iOS permite autoplay inline si el vídeo está sin audio o silenciado, visible y con `playsinline` (sin él, entra a pantalla completa) [F4].
20. Workbox: la caché en tiempo de ejecución no guarda bien medios porque la reproducción pide respuestas parciales (206). Hay que guardar el archivo completo de antemano (precache, `cache.add()`), servirlo con `CacheFirst` + `CacheableResponsePlugin({statuses:[200]})` + `RangeRequestsPlugin`, y poner `crossorigin="anonymous"` en `<video>` incluso para el mismo origen [F5].
21. Precache actual: 1,08 MB; caché en ejecución prevista para imágenes: `exercise-images-v1`, 120 entradas, 180 días, `purgeOnQuotaError` (≈12 MB con el tope de 100 KB) [R2][R3].
22. Cloudflare (hosting del ADR 0003): 25 MiB por archivo y 20 000 archivos por sitio en el plan gratis; la página consultada no fija ancho de banda de estáticos [CF][R4]. El usuario indica que la app no se despliega hoy: esto solo acota un eventual despliegue.

### Accesibilidad

23. WCAG 2.2.2 (nivel A): lo que **empieza automáticamente**, dura más de 5 s y se muestra junto a otro contenido necesita pausar, detener u ocultar; «empieza automáticamente» significa que no es resultado directo de una acción del usuario [G1]. Por eso un clip que arranca al pulsar «Ver ejecución» cae fuera de 2.2.2, aunque ofrecer pausa sigue siendo buena práctica.
24. WCAG 1.2.1 (nivel A): para vídeo grabado sin audio hay que dar una alternativa para medios basados en el tiempo o una pista de audio con la misma información; sirve un texto que describa lo visual (G159) [G2]. Los consejos de técnica del ADR 0014 pueden cumplir esa función si describen el movimiento (a validar con `accesibilidad`).
25. WCAG 2.3.3 (nivel AAA): la animación de movimiento disparada por la interacción debe poder desactivarse salvo que sea esencial; `prefers-reduced-motion` es una técnica suficiente (C39) y es Baseline desde enero de 2020 [G3][F6].

## Supuestos (sin respaldo suficiente)

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S1 | Alternar las dos poses de Everkinetic con CSS no obliga a más que mostrar la imagen sin modificar; si se recolorea o se recorta, es adaptación y va como BY-SA | `legal` (arrastra S3 y S4 del estudio previo) |
| S2 | Los recortes de FitnessScape y de otros clips de YouTube con CC BY tienen licencia válida: depende de que la etiqueta de YouTube existiera al subir y de que quien subió a Commons la verificase; Commons mismo marca algunos como «pendiente de revisión» | Ver la página original archivada del vídeo de YouTube; revisión de `legal`; preferir clips ya revisados |
| S3 | Los clips de wger de «Goulart» son obra propia del autor y pueden mostrar personas identificables; wger no documenta una revisión de derechos de imagen | Preguntar a wger; `legal` sobre derechos de imagen y datos personales (Ley 19.628 y 21.719) |
| S4 | Un GIF con pocos fotogramas (como los del CDC) pesa unos 20 KB; un vídeo corto de 6 s en WebM VP9 a 720p pesa 300 a 550 KB. Esto sale de Commons, no de mis mediciones | Medir con `ffmpeg` sobre 5 clips reales cuando haya shell |
| S5 | Recomprimir un clip de wger de 8 MB (1080p, 13 s) a ≤ 500 KB (480p, 5 a 8 s, sin audio) es posible con calidad aceptable | Prueba con 3 clips; `ux` valida visualmente |
| S6 | Workbox `ExpirationPlugin` limita **número** de entradas, no bytes; con clips de pesos muy distintos, `maxEntries` no acota el almacenamiento | `arquitecto` / `frontend` leen la documentación de `workbox-expiration` (no la consulté en esta sesión) |
| S7 | `media-src` no se define hoy: un `<video>` con URL del mismo origen entra por `default-src 'self'`; si se usan URL `blob:`, haría falta `media-src 'self' blob:` | Comprobar con el navegador; es comportamiento estándar de CSP, no verificado aquí |
| S8 | El esfuerzo de animar poses propias es de 1 a 3 h por ejercicio con una figura base reutilizable (rango de trabajo, **no medido ni citado**) | Piloto de 3 ejercicios con `ux` y medir el tiempo real |
| S9 | Un enlace curado a un vídeo por ejercicio cuesta ~10 a 15 min de búsqueda y revisión por ejercicio, más una revisión periódica para enlaces rotos (rango de trabajo, **no medido**) | Piloto con 10 ejercicios |
| S10 | Los 10 usuarios invitados aceptan sin problema que el vídeo muestre personas reales | Pregunta al usuario |

## Opciones

Los pesos usan 30 KB, 300 KB y 1 MB (decimal) por clip. Los 30 KB están respaldados por GIF del CDC (5 a 62 KB) y por dos PNG de Everkinetic (~12 KB cada uno, una muestra); los 300 KB por la serie de WebM de FitnessScape (285 a 552 KB); el 1 MB por GIF de Commons (547 a 706 KB) y por los clips de «Your Move» (1,06 MB, descartados). El precache actual es 1,08 MB.

| Ejercicios | 30 KB | 300 KB | 1 MB | Tope ADR 0014 (120 entradas) con ese peso |
|---|---|---|---|---|
| 60 (núcleo) | 1,8 MB (1,7 veces el precache) | 18 MB (17 veces) | 60 MB (56 veces) | 120 × 30 KB = 3,6 MB; 120 × 300 KB = 36 MB; 120 × 1 MB = 120 MB (supera NF-04) |
| 285 (todos) | 8,6 MB (7,9 veces) | 85,5 MB (79 veces) | 285 MB (264 veces; supera NF-04 y los 200 MB totales) | igual: el tope por entradas no acota bytes (S6) |

Notas de lectura: (a) ninguna fuente abierta cubre los 285, así que las cifras de 285 son un techo teórico; (b) con 10 usuarios, una descarga única de 60 clips de 300 KB por persona suma unos 180 MB entre todos; cada archivo queda muy por debajo de los 25 MiB por archivo de Cloudflare, pero el límite de ancho de banda de estáticos no se verificó; (c) guardar en el repo público 85 MB de clips contradice el criterio del ADR 0014 (nada binario en el historial de git).

### Opción A: clips con licencia abierta, autoalojados y bajo demanda

- **Qué es:** descargar al compilar (como en ADR 0014, commit fijo y sha256), recomprimir a WebM/MP4 sin audio de 5 a 8 s y 480p, servir como estático del mismo origen, mostrar solo al pulsar «Ver ejecución».
- **A1 (wger, CC BY-SA 4.0):** 53 a 68 ejercicios (19 a 24 %); mismo estilo (un autor, 1080p, gimnasio); peso final estimado 300 KB por clip tras recomprimir (S5), o 8 MB mediana si se sirviera tal cual (no viable). Requiere carpeta de assets BY-SA y mostrar autor «Goulart» y licencia en cada clip.
- **A2 (Commons: FitnessScape CC BY 3.0, CDC dominio público, Wensceslao BY-SA 4.0):** unos 25 a 35 ejercicios; licencias distintas por archivo; estilos mezclados. Los CDC pesan 5 a 62 KB (muy ligeros) pero son de personas mayores y de 200x275 px.
- **Ventajas:** movimiento real; para novatos muestra el movimiento completo; sin dependencias nuevas si la recompresión se hace offline o en un script como el de ADR 0014.
- **Desventajas:** cobertura baja y desigual (sin cardio, bandas, anillas, kettlebell, estiramientos); personas reales (S3); BY-SA en lo recomprimido (A1); mantener un manifiesto con licencias distintas; estilos visuales mezclados.
- **Peso:** 300 KB por clip: 60 ejercicios = 18 MB; los ~68 máximos de A1 = ~20 MB. Cabe en NF-04.
- **Esfuerzo:** medio (script de descarga y recompresión, manifiesto por clip, UI de reproducción, caché explícita con `RangeRequestsPlugin`).
- **Riesgo:** medio (procedencia de wger no auditada; S2 para los clips de YouTube).

### Opción B: enlace o embed externo curado

- **B1 embed (YouTube con `youtube-nocookie.com`):** exige `frame-src https://www.youtube-nocookie.com` en la CSP (hoy el iframe quedaría bloqueado por `default-src 'self'`), permitir el Referer al menos para ese iframe (hoy `no-referrer`; YouTube lo exige, [Y1][Y2]), y romper NF-23 o aceptar un embed solo «al tocar». No funciona sin conexión. Términos: no se puede modificar el reproductor ni superponer elementos [Y1]. La IP del usuario va a Google (**revisar con `legal`**). Mantenimiento: alguien debe elegir y revisar 285 enlaces y reemplazar los rotos; no hay medición, ver S9.
- **B2 enlace de texto que sale de la app** (`target="_blank" rel="noopener noreferrer"`): sin cambios de CSP ni de Referrer-Policy y sin tráfico a terceros hasta que el usuario toque; no funciona sin conexión; el aviso «sale de la app» es un requisito de UX.
- **Canales:** institucionales con material de dominio público o CC BY: el CDC («CDCStreamingHealth» en [D7]), el NIA (Go4Life, términos actuales sin verificar [N1]). **No investigué canales de entrenamiento en español**: queda como pregunta abierta. Un vídeo con CC BY en YouTube permite reutilizarlo bajo CC BY (descargar y autoalojar) [Y4], y eso es lo que hace A2.
- **Peso:** 0 en la app (hasta que se abre).
- **Esfuerzo:** bajo en código, **alto y continuo en curaduría** (S9).
- **Riesgo:** enlaces rotos, cambio de términos, canal que borra el vídeo, privacidad.

### Opción C: animación propia de las poses

- **C1: dos poses de Everkinetic alternadas** (SVG o PNG, animación CSS por opacidad o un cambio de pose a ritmo lento): cobertura 90 a 120 (32 a 42 %); ~24 KB por ejercicio (dos poses, una muestra) = 120 ejercicios ~2,9 MB; cabe en el tope de 100 KB por imagen de NF-22. Se activa con el botón (no hay autoplay) y se pausa fácilmente; con `prefers-reduced-motion`, mostrar las dos poses lado a lado. No aporta nada para los ejercicios sin Everkinetic. Cambia el ADR 0014 (hoy un `file` por `nameEn`, no dos poses).
- **C2: dibujar nosotros las poses (SVG/CSS, sin IA generativa, coherente con D-FV-02):** 285 ejercicios = 570 poses (dos por ejercicio); con S8 (1 a 3 h por ejercicio) serían 285 a 855 h; un núcleo de 60, 60 a 180 h. Es la única vía con cobertura de 100 % y estilo único, sin atribución ni share-alike, pero es mucho trabajo de `ux` y de revisión de técnica. **S8 no está medido.**
- **Peso:** SVG pequeño (el mapa muscular de `ux` pesa 10 347 bytes con 30 regiones [R2]); por ejercicio, no medido.
- **Riesgo C1:** SA y S1. **Riesgo C2:** esfuerzo y calidad técnica (que un novato no aprenda mal la postura).

### Opción D (híbrido por cobertura, la que recomiendo evaluar)

| Capa | Qué se muestra en «Ver ejecución» | Cobertura aprox. | Peso aprox. |
|---|---|---|---|
| 1 | Dos poses de Everkinetic alternadas (C1) | 32 a 42 % | ~24 KB por ejercicio |
| 2 | Clip real recomprimido (A) solo para un núcleo de 20 a 30 ejercicios de barra y máquina donde la capa 1 no existe o es confusa | ~10 % más, a verificar | 300 KB por clip: 6 a 9 MB |
| 3 | Sin animación: mapa muscular + consejos de texto, y opcionalmente enlace de texto (B2) | resto | ~0 |

## Accesibilidad, UX y offline de «Ver ejecución»

- **Bajo demanda:** el clip o las poses se descargan al pulsar «Ver ejecución», no al abrir la ficha ni la rutina. Esto ahorra datos y evita 2.2.2 (inicio por acción del usuario [G1]).
- **Controles:** pausa/reproducir, repetir y, para vídeo, `<video>` nativo sin audio; si es GIF o WebP animado, no se puede pausar con controles nativos (el navegador no los da), así que no conviene GIF/WebP animado sin un control propio. Con `prefers-reduced-motion: reduce`, no arrancar y mostrar fotogramas fijos [F6][G3].
- **Alternativa en texto:** el texto de «consejos de técnica» (ADR 0014) o una descripción de 1 a 2 frases del movimiento [G2]; `alt` del póster o de las poses.
- **Sin audio:** los clips citados no traen audio, así que no hace falta localizar a español [D2][D5]. El vídeo con audio (p. ej. Colossus) no sirve.
- **Offline:** botón «Guardar para sin conexión» que descarga y guarda el clip completo en una caché con límite (S6), con estado visible. Si no está guardado y no hay red, mostrar las poses (si existen) o el mapa, sin error, igual que CA-107.
- **Límite:** el tope de 120 entradas del ADR 0014 no acota bytes con clips de pesos distintos (S6); definir un tope en MB y descartar por antigüedad.
- **iOS:** reproducción inline con `muted` y `playsinline` [F4]; WebM pleno solo desde iOS 17.4 (parcial antes), así que se necesita MP4/H.264 como respaldo o limitarse a un solo formato universal [F3][F8]. Verificar en un iPhone real.
- **Formato recomendado por esta evidencia:** WebM VP9 + MP4 H.264 de respaldo para clips con movimiento de cuerpo entero; PNG/SVG de poses para C1; GIF solo si el original ya es pequeño (CDC) y se acepta que no se pueda pausar. WebP/AVIF animado: soportados en Safari 14+ y 16.1+ [F2], pero no encontré pesos medidos para este tipo de contenido y no puedo recomendarlos con datos.

## Obligaciones de licencia al mostrar el clip (opciones viables)

| Opción | Qué hay que mostrar y guardar |
|---|---|
| C1 (Everkinetic) | Autor, licencia con enlace y cambios, visibles en la ficha y en Créditos, también sin conexión; `NOTICE.md` con la sección ya borrador en el estudio previo; carpeta de assets con su licencia |
| A1 (wger CC BY-SA 4.0) | Autor «Goulart» (o `license_author`), CC BY-SA 4.0 con enlace, fuente y «cambios: recomprimido, recortado»; la versión recomprimida se publica bajo BY-SA; no añadir medidas técnicas que restrinjan la licencia (no ofuscar ni cifrar) |
| A2 (FitnessScape CC BY 3.0) | Título, autor, URL de la fuente (Commons y el vídeo de YouTube), licencia y que se modificó. Sin SA. (Texto de la CC BY 3.0 no releído en esta sesión: validar con `legal`) |
| A2 (CDC, dominio público) | No exigida; conviene citar «CDC, Growing Stronger» y guardar el enlace de origen |
| B1/B2 | No se copia contenido: sin atribución de licencia, pero hay que respetar los términos del reproductor [Y1]; el aviso de privacidad debe mencionar a Google si hay embed (**revisar con `legal`**) |
| Todas | Entrada por clip en el manifiesto (autor, licencia, URL, versión, sha256, cambios); la pantalla «Créditos» y `NOTICE.md` se actualizan en el mismo cambio; derecho de retirada documentado (RC-I6 del estudio previo) |

## Requisitos candidatos (para `pm`; no deciden alcance)

| ID | Candidato | Evidencia |
|---|---|---|
| RC-E1 | La ficha y la rutina o sesión tienen un botón «Ver ejecución» que muestra el movimiento solo cuando se pulsa | Datos y 2.2.2 [G1] |
| RC-E2 | Sin animación disponible, el botón no aparece o muestra el mapa y los consejos, sin error | CA-107, S1 del estudio previo |
| RC-E3 | Con `prefers-reduced-motion`, no hay movimiento automático; se ofrece un control para reproducir | [F6][G3] |
| RC-E4 | Cada animación o clip tiene alternativa en texto | [G2] |
| RC-E5 | Cada clip tiene en el manifiesto autor, licencia, fuente, versión, sha256 y cambios, y su crédito visible también sin conexión | [L1 del estudio previo], CA-105 y CA-106 |
| RC-E6 | Los clips se pueden guardar para sin conexión con un límite en MB; sin conexión y sin copia guardada, el botón degrada sin error | S6, [F5] |
| RC-E7 | Peso máximo por clip y presupuesto total definidos (propuesta por el usuario: aceptan más peso) | Tabla de presupuesto |
| RC-E8 | Ningún recurso de terceros se pide al abrir una ficha; si hay enlace o embed, solo tras una acción explícita | NF-23 |
| RC-E9 | Los clips con personas reales requieren revisión de `legal` (derechos de imagen y datos personales) | S3 |

## Preguntas sin respuesta

**Para el usuario**
1. ¿Se aceptan personas reales en los clips (rostros, gimnasio ajeno)?
2. ¿Se acepta otra carpeta de assets BY-SA (wger/Everkinetic) en un repo Apache-2.0, además de CC BY 3.0 (FitnessScape) y dominio público?
3. ¿Qué peso total aceptan guardar en el teléfono (por ejemplo, 20 MB, 50 MB o hasta los 100 MB de NF-04)?
4. ¿Se acepta un enlace que salga de la app para los ejercicios sin animación, y quién lo cura?
5. ¿Hay prioridad por cubrir un núcleo (por ejemplo, 60) o todos?

**Para `legal`**
6. ¿Alternar dos poses de Everkinetic es «adaptación» (SA) o mera presentación?
7. ¿Vale la licencia CC BY 3.0 de un vídeo de YouTube etiquetado así, recortado en Commons por un tercero (S2)? ¿Qué copia del origen hay que guardar?
8. ¿Qué hacen la Ley 19.628 y la 21.719 con vídeos de personas identificables (S3), y con un embed que envía la IP a Google (B1)?
9. Si se recomprime un clip BY-SA 4.0 de wger: ¿qué texto de atribución y qué «cambios» deben figurar?

**Para `arquitecto`**
10. ¿El manifiesto del ADR 0014 admite varios archivos por ejercicio (poses, clip, póster)?
11. ¿Cómo se acota la caché de clips en bytes (S6) y cómo se guarda un clip completo con `RangeRequestsPlugin` (F5)?
12. ¿Hace falta `media-src` o `frame-src` en la CSP (S7)? ¿Cambia `Referrer-Policy` solo para un iframe?

**De evidencia pendiente**
13. Pesos reales de los clips recomprimidos (S4, S5) y de WebP/AVIF animados: sin medir.
14. Canales institucionales o de entrenadores en español con licencia abierta: no los investigué.
15. Qué ejercicios son los ids 161 y 184 de wger (no pude nombrarlos), y si todos los vídeos de wger siguen accesibles hoy (no abrí ningún archivo de vídeo).

## Recomendación (para decidir por `pm` con el usuario)

Recomiendo evaluar la **Opción D (híbrido)**, por este orden:

1. **Primero C1** (dos poses de Everkinetic con botón «Ver ejecución»): es lo más barato en peso (~24 KB por ejercicio, ~3 MB para ~120), reutiliza la fuente ya analizada en ADR 0014 y depende de una sola respuesta de `legal` (S1). Cubre 32 a 42 %.
2. **Después, un núcleo corto de clips reales (A)** de 20 a 30 ejercicios de barra y máquina no cubiertos, empezando por los de licencia menos exigente: CC BY 3.0 (FitnessScape, ~9 ejercicios, S2 pendiente) y dominio público (CDC); luego wger (CC BY-SA 4.0) para el resto. Con 300 KB por clip son 6 a 9 MB.
3. **Para los ejercicios sin animación:** mapa muscular y consejos (ya previstos); un enlace de texto curado (B2) solo si el usuario acepta curarlo.
4. **No recomiendo ahora:** embed de YouTube (choca con NF-23, `Referrer-Policy`, CSP y sin conexión), GIF o WebP animado sin control de pausa, la Opción C2 para los 285 (esfuerzo sin medir), ni ninguna fuente propietaria o de procedencia dudosa (Your Move, `exercises-gifs`).
5. **Antes de comprometer alcance**, un piloto corto: 5 clips recomprimidos (medir pesos reales), 3 ejercicios con dos poses y una revisión de `legal`.

**Confianza:** licencias y metadatos de Commons y de la API de wger, alta (leídos directamente); coberturas, media a baja (cruce manual); pesos finales de clips recomprimidos, baja (no medidos); esfuerzo de C2 y mantenimiento de enlaces, baja (rangos de trabajo sin fuente).

## Siguiente paso recomendado

1. El usuario responde las preguntas 1 a 5.
2. `legal` revisa S1, S2, S3 y las preguntas 6 a 9.
3. `arquitecto` responde las preguntas 10 a 12 y, si la opción incluye clips, amplía el ADR 0014.
4. Alguien con shell hace el piloto (medir 5 clips recomprimidos con `ffmpeg`, cruce por script para S4, S5 y la cobertura).
5. `pm` decide alcance; `ux` define el estado del botón y los controles; `accesibilidad` valida RC-E3 y RC-E4.

## Fuentes (consultadas el 2026-12-12)

**Everkinetic**
- A1 Commons, `Biceps-curl-1.gif`: https://commons.wikimedia.org/wiki/File:Biceps-curl-1.gif
- A2 everkinetic/data: https://github.com/everkinetic/data
- A3 `exercises.json`: https://raw.githubusercontent.com/everkinetic/data/master/dist/exercises.json (solo se leyeron los primeros 100 000 caracteres de 356 091)

**wger**
- W1 API de vídeos: https://wger.de/api/v2/video/?limit=100&offset=0 y `offset=100`
- W2 API de licencias: https://wger.de/api/v2/license/
- W3 API de ejercicios (nombres): https://wger.de/api/v2/exerciseinfo/?id__in=… (12 consultas de ≤ 8 ids)

**Wikimedia Commons**
- B1 `Category:Fitness animations`: https://commons.wikimedia.org/wiki/Category:Fitness_animations
- B2 `Squats.gif`: https://commons.wikimedia.org/wiki/File:Squats.gif
- B3 `Pushups.gif`: https://commons.wikimedia.org/wiki/File:Pushups.gif
- B4 `Squats wbs.gif`: https://commons.wikimedia.org/wiki/File:Squats_wbs.gif
- B5 `Pullup.gif`: https://commons.wikimedia.org/wiki/File:Pullup.gif
- B6 `Category:Weight training animations`: https://commons.wikimedia.org/wiki/Category:Weight_training_animations
- C1 `Category:CDC strength training for older adults`: https://commons.wikimedia.org/wiki/Category:CDC_strength_training_for_older_adults
- C2 `Squat-CDC…gif`: https://commons.wikimedia.org/wiki/File:Squat-CDC_strength_training_for_older_adults.gif
- C3 `Biceps curl-CDC…gif`: https://commons.wikimedia.org/wiki/File:Biceps_curl-CDC_strength_training_for_older_adults.gif
- C4 `Lunge-CDC…gif`: https://commons.wikimedia.org/wiki/File:Lunge-CDC_strength_training_for_older_adults.gif
- D1 `Category:Videos of people demonstrating strength training exercises`: https://commons.wikimedia.org/wiki/Category:Videos_of_people_demonstrating_strength_training_exercises
- D2 `Squat - exercise demonstration video.webm`: https://commons.wikimedia.org/wiki/File:Squat_-_exercise_demonstration_video.webm
- D3 `Pull-ups - exercise demonstration video.webm`: https://commons.wikimedia.org/wiki/File:Pull-ups_-_exercise_demonstration_video.webm
- D4 `Deadlift - exercise demonstration video.webm`: https://commons.wikimedia.org/wiki/File:Deadlift_-_exercise_demonstration_video.webm
- D5 `Barbell back squat exercise demonstration.webm` (Your Move): https://commons.wikimedia.org/wiki/File:Barbell_back_squat_exercise_demonstration.webm
- D6 `Lat pulldown exercise demonstration.webm` (Your Move): https://commons.wikimedia.org/wiki/File:Lat_pulldown_exercise_demonstration.webm
- D7 `Muscle Strengthening at the Gym - Chest Press.webm`: https://commons.wikimedia.org/wiki/File:Muscle_Strengthening_at_the_Gym_-_Chest_Press.webm
- D8 `How To Properly Dumbbell Shoulder Press.webm`: https://commons.wikimedia.org/wiki/File:How_To_Properly_Dumbbell_Shoulder_Press.webm
- D9 `Kettlebell Farmer Walks.webm`: https://commons.wikimedia.org/wiki/File:Kettlebell_Farmer_Walks.webm

**Otras fuentes de contenido**
- H1 omercotkd/exercises-gifs: https://github.com/omercotkd/exercises-gifs
- L1 Licencia de LottieFiles: https://lottiefiles.com/page/license
- N1 NIA Go4Life (resultado de búsqueda, copias archivadas de 2013): https://webarchive.library.unt.edu/web/20130214093334/http://go4life.nia.nih.gov/media-room

**YouTube**
- Y1 Required minimum functionality: https://developers.google.com/youtube/terms/required-minimum-functionality
- Y2 Modo de privacidad mejorada: https://support.google.com/youtube/answer/171780
- Y3 Términos del servicio: https://www.youtube.com/t/terms
- Y4 Licencia CC BY en YouTube: https://support.google.com/youtube/answer/2797468
- Y5 Blog de terceros sobre `yt-remote-device-id` (resultado de búsqueda, no leído en origen): https://www.goodreads.com/author_blog_posts/20193203-embed-youtube-videos-without-cookies

**Formatos y navegadores**
- F1 web.dev, reemplazar GIF por vídeo: https://web.dev/articles/replace-gifs-with-videos
- F2 MDN, tipos de imagen: https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types
- F3 caniuse AVIF: https://caniuse.com/avif
- F4 WebKit, políticas de vídeo en iOS: https://webkit.org/blog/6784/new-video-policies-for-ios/
- F5 Workbox, audio y vídeo en caché: https://developer.chrome.com/docs/workbox/serving-cached-audio-and-video
- F6 MDN, `prefers-reduced-motion`: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
- F7 caniuse WebP: https://caniuse.com/webp
- F8 caniuse WebM: https://caniuse.com/webm
- CF Cloudflare Pages, límites: https://developers.cloudflare.com/pages/platform/limits/

**Accesibilidad**
- G1 WCAG 2.2, SC 2.2.2: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide
- G2 WCAG 2.2, SC 1.2.1: https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html
- G3 WCAG 2.2, SC 2.3.3: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html

**Del repositorio**
- R1 `docs/requisitos/ficha-visual-ejercicios.md` (NF-04 y NF-23 vía `docs/requisitos/buffalo-gym-mvp.md`, NF-22 y NF-23 aquí)
- R2 `docs/adr/0014-ficha-visual-mapa-consejos-imagenes.md` (precache, `exercise-images-v1`, mapa de 10 347 bytes)
- R3 `docs/architecture.md:60` y `:617`
- R4 `docs/adr/0003-hosting-gratuito.md`; `apps/web/public/_headers:4-5`
- `docs/investigacion/imagenes-ejercicios-licencias.md` (estudio previo)

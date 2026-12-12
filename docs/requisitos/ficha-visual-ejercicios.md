# Ficha visual del ejercicio

- Estado: Borrador pendiente de aprobación del usuario (sin ✅requisitos)
- Fecha: 2026-12-12
- Relación con el MVP: amplía [buffalo-gym-mvp](buffalo-gym-mvp.md) (HU-05, CA-10, CA-11, CA-73, CAT-02, CAT-03, P-24, P-25). El mapa muscular figuraba como «Could, fuera del MVP»; este documento propone pasarlo a la fase 2 del catálogo. El documento del MVP no se edita aquí: los cambios que pide están en [Cambios que pide al MVP](#cambios-que-pide-al-mvp-aprobado).
- Numeración: continúa la del MVP para no chocar al integrarse (HU-22 en adelante, CA-86, NF-17, P-32). Las preguntas usan el prefijo `P-` del documento de requisitos; `docs/pending.md` usa `Q-` con otra numeración.
- Fuentes leídas: [MVP](buffalo-gym-mvp.md), [contenido de ejercicios](../investigacion/contenido-ejercicios.md), [funciones de apps fitness](../investigacion/funciones-app-fitness.md), [ADR 0007](../adr/0007-catalogo-e-importador.md), [UX del MVP](../ux/buffalo-gym-mvp.md), [ilustraciones genéricas](../ux/ilustraciones/README.md), `packages/shared/src/taxonomy.ts`, `packages/shared/src/schemas/catalog.ts`, `catalog/`, `apps/web/src/features/catalog/`.

## Objetivo

Que al abrir un ejercicio el usuario vea de un vistazo qué músculos trabaja (mapa propio, vista frontal y posterior), cómo se ejecuta (consejos breves en español de Chile) y, si existe una fuente de licencia abierta verificada, una imagen de la ejecución; todo disponible sin conexión y accesible. · Usuario afectado: el dueño y las hasta 10 personas invitadas, en teléfono Android o iPhone, en el gimnasio y a veces sin señal.

## Estado actual verificado en el código

Datos leídos del repositorio el 2026-12-12; no son supuestos.

| Hecho | Fuente |
|---|---|
| El catálogo tiene 285 ejercicios (286 líneas con cabecera) | `catalog/own/nombres-ejercicios.csv` |
| Hay 8 partes del cuerpo y 34 códigos de músculo, cada uno con etiqueta en español y grupo | `packages/shared/src/taxonomy.ts:25-75` |
| El esquema ya trae `primaryMuscle` y `secondaryMuscles` (lista, puede ir vacía) | `packages/shared/src/schemas/catalog.ts:22-23` |
| **Los músculos secundarios están vacíos en los 285 ejercicios**: el CSV no los trae y `catalog/own/overrides.csv` solo tiene la cabecera. El encargo suponía que estaban en los datos; el modelo los admite, los datos no | `catalog/README.md`, `catalog/own/overrides.csv` |
| La lista núcleo (`nucleo`) está vacía por la misma razón: ningún ejercicio es núcleo todavía | `catalog/own/overrides.csv`, `catalog/README.md` (Q-17 abierta en `docs/pending.md`) |
| `instructions` es una lista plana de texto: ninguna o al menos 3 pasos. No distingue posición inicial, ejecución, errores comunes ni respiración. Hoy está vacía y la ficha ya la muestra como lista numerada cuando existe | `schemas/catalog.ts:26-29`, `apps/api/src/db/migrations/0001_init.sql:131`, `ExerciseDetailPage.tsx:177-186` |
| La ficha muestra una ilustración genérica por parte del cuerpo (8 SVG, no por músculo) y los músculos solo como etiquetas de texto | `BodyArt.tsx:12`, `ExerciseDetailPage.tsx:90-101` |
| Los ejercicios propios del usuario también tienen músculo principal y secundarios | `packages/shared/src/schemas/entities.ts:49-50` |
| Hay 31 ejercicios con músculo principal profundo o no superficial: 15 «sistema cardiovascular», 3 «core», 1 «cuerpo completo», 1 «columna torácica», 1 «tobillo», 3 «manguito rotador», 1 «psoas», 3 «braquial», 1 «braquiorradial», 1 «sóleo», 1 «tibial anterior». De ellos, 21 (cardiovascular, core, cuerpo completo, columna torácica, tobillo) no tienen una región muscular evidente que resaltar | conteo propio sobre el CSV (columna `musculo_principal`) |
| El service worker precachea `js, css, html, svg, png, woff2`; no hay reglas de caché en tiempo de ejecución, así que hoy no existe caché de fotos ni su límite | `apps/web/vite.config.ts:59` |
| La fuente y licencia se guardan por fuente (`catalog_sources`), no por imagen; la ficha muestra «fuente, licencia» de la fuente `own` | `schemas/catalog.ts:6-13`, `ExerciseDetailPage.tsx:213-215` |

### Datos que hay que ampliar (sin decidir la solución: es del `arquitecto`)

1. Músculos secundarios de los 285 ejercicios (hoy 0 de 285).
2. Consejos de técnica estructurados en cuatro bloques por ejercicio (hoy solo una lista plana), con estado de revisión y procedencia propia.
3. Correspondencia de cada uno de los 34 códigos de músculo con una región y una vista (frontal o posterior) del mapa, o la declaración de «no dibujable» con motivo.
4. Imágenes (solo si P-34 las habilita): archivo, fuente, licencia, autor y atribución por imagen. La estructura actual es por fuente.
5. Lista núcleo definida y aprobada, porque es la prioridad de redacción de los consejos.

## Preguntas abiertas

Máximo 8, ordenadas por cuánto bloquean. Cada una con mi recomendación; si el usuario no responde, se sigue con ella y queda como supuesto.

| ID | Pregunta | Recomendación (por defecto) |
|---|---|---|
| P-32 | Los músculos secundarios no existen en los datos (0 de 285). ¿Se completan los 285 antes de publicar el mapa? | Sí, los 285, en un archivo de datos propio versionado. Redacta un agente, el usuario revisa primero la lista núcleo. Sin secundarios el mapa resalta solo el principal y vale menos. Un ejercicio puede quedar sin secundarios si de verdad no tiene (CA-90) |
| P-33 | ¿Los consejos de técnica entran para los 285 o primero para la lista núcleo (unos 60, CAT-02)? La lista núcleo todavía no está definida | Núcleo primero (HU-24 en MVP), el resto por lotes después. Antes, el usuario aprueba la lista núcleo (cierra Q-17) |
| P-34 | Imágenes de ejecución: ¿se incluyen solo si el informe de licencias del `investigador` halla una fuente abierta verificada? ¿Fijas o animadas? | Condicionado al informe. Solo imágenes fijas (P-07 ya decidido: bastan fijas). Si ninguna fuente pasa la verificación, no hay fotos y la ficha se apoya en el mapa. No se espera para entregar el resto |
| P-35 | La ilustración genérica por parte del cuerpo (CA-73), ¿se mantiene? | En la ficha, el mapa la reemplaza. En las listas se mantiene la genérica en miniatura hasta que `ux` proponga otra cosa. Una silueta genérica solo se usa donde el mapa no aplica (P-36), si `ux` la propone |
| P-36 | ¿Qué se muestra para los 21 ejercicios sin región evidente (15 cardio, 3 core, 1 cuerpo completo, 1 columna torácica, 1 tobillo)? | Core: abdomen, oblicuos y zona lumbar. Cuerpo completo: figura completa resaltada. Cardio, columna torácica y tobillo: sin mapa resaltado, con el texto del grupo («Trabajo cardiovascular») y la lista de músculos. Nunca resaltar un músculo que no corresponde |
| P-37 | Los consejos de técnica pueden causar daño si son erróneos y no hay entrenador certificado en el equipo. ¿Quién valida el contenido y qué aviso lleva? | Aviso fijo breve en la ficha («orientativo, no reemplaza a un profesional»), redactado por `redactor-ux` y revisado por `legal`. El usuario valida el núcleo antes de publicar. Textos conservadores: sin cargas, sin dosis, sin promesas de salud (CA-99) |
| P-38 | El mapa debe ser dibujo propio. ¿Se acepta que no se genere con IA ni se trace desde ninguna imagen o librería (MuscleMap, react-native-body-highlighter, openGym, Hevy, RepCount, buscadores)? P-10 aceptaba ilustraciones con IA para las imágenes de la fase 2 | Sí: dibujo vectorial original hecho por `ux`, con registro de procedencia (CA-109). P-10 no aplica al mapa. La investigación ya anota que el origen del dibujo de MuscleMap no se declara |
| P-39 | ¿Qué va primero en la fase 2: esta feature o la app de escritorio con Electron (D-07, primer paquete tras M2)? | Decide el usuario. Si no hay preferencia, el mapa primero: no tiene dependencias externas y es más pequeño; Electron necesita decisión del `arquitecto`. Los consejos y las imágenes pueden ir en paralelo |

## Historias

- HU-22 Como usuario quiero ver en la ficha de un ejercicio qué músculos trabaja, resaltados en una figura frontal y otra posterior, para entender de un vistazo qué estoy entrenando.
- HU-23 Como persona que usa lector de pantalla o no distingue colores quiero la misma información del mapa como texto (lista de músculos principal y secundarios) para no perder nada.
- HU-24 Como usuario quiero leer consejos breves de técnica (posición inicial, ejecución, errores comunes, respiración) en español de Chile para ejecutar mejor el ejercicio.
- HU-25 Como usuario quiero ver el mapa y los consejos sin conexión para consultarlos en el gimnasio aunque no haya señal.
- HU-26 Como usuario quiero ver una imagen de la ejecución cuando exista una de licencia abierta verificada, con su atribución, para ver cómo se hace. (Condicionada a P-34.)
- HU-27 Como usuario quiero que un ejercicio sin imagen o sin consejos se vea completo y claro, sin marcadores rotos ni secciones vacías.
- HU-28 Como dueño quiero que el mapa y los consejos salgan de los datos del catálogo y se validen automáticamente, y que cada recurso tenga su procedencia registrada, para que agregar o corregir un ejercicio no obligue a dibujar nada y el repositorio público no incluya material ajeno.
- HU-29 Como usuario quiero ver el mapa también en mis ejercicios propios para identificar qué músculos trabajan.

## Criterios de aceptación

### Mapa de músculos

- CA-86 (HU-22) Given un ejercicio del catálogo con músculo principal dibujable y secundarios, When abro su ficha, Then veo una figura en vista frontal y otra en vista posterior, con el principal y los secundarios resaltados de forma distinguible entre sí y el resto del cuerpo sin resaltar. Cada vista tiene su título visible («Vista frontal», «Vista posterior»).
- CA-87 (HU-22) Given un músculo que solo se ve por una cara (por ejemplo, isquiotibiales o dorsal ancho por atrás, pectoral por delante), When el ejercicio lo trabaja, Then se resalta en la vista que lo muestra; los que se ven en ambas (por ejemplo, deltoides) se resaltan en las dos. [Comprobación: prueba automática de la tabla músculo-vista y revisión visual de `ux`]
- CA-88 (HU-22) Given un ejercicio cuyo músculo es profundo (manguito rotador, psoas, braquial, sóleo, tibial anterior), When abro la ficha, Then el mapa resalta la zona visible más cercana y la lista de texto lo nombra con su nombre real; la leyenda no lo presenta como un músculo superficial.
- CA-89 (HU-22) Given un ejercicio cuyo principal no es dibujable (sistema cardiovascular, columna torácica, tobillo), When abro la ficha, Then no se resalta ningún músculo y se muestra un texto que lo explica y la lista de músculos. Given un ejercicio de core o de cuerpo completo, Then se muestra lo acordado en P-36 (por defecto, abdomen, oblicuos y lumbar; o figura completa).
- CA-90 (HU-22) Given un ejercicio sin músculos secundarios, When abro la ficha, Then el mapa resalta solo el principal y el texto indica que no hay secundarios; no aparece una sección vacía.
- CA-91 (HU-28) Given los 34 códigos de músculo de la taxonomía, When se ejecuta la comprobación automática, Then cada código tiene región y vista asignadas o está declarado «no dibujable» con motivo; si se agrega un código nuevo sin asignación, la comprobación falla.
- CA-92 (HU-28) Given los 285 ejercicios del catálogo y los ejercicios propios de prueba, When se ejecuta la comprobación, Then el mapa se genera sin error para todos y el informe indica cuántos ejercicios tienen mapa resaltado, cuántos usan el texto de «no dibujable» y cuántos no tienen secundarios. [Esperado hoy según el CSV: 21 sin región evidente, sujeto a P-36; secundarios 0 de 285 hasta cerrar P-32]

### Accesibilidad de la ficha visual

- CA-93 (HU-23) Given la ficha con mapa, When la recorro con lector de pantalla (TalkBack y VoiceOver), Then escucho una sola vez una descripción con el nombre del ejercicio y la lista «Principal: …; Secundarios: …» con las etiquetas de la taxonomía, y el dibujo no se lee en fragmentos ni como imagen sin nombre. La misma lista está visible en texto para todos. [Comprobación: prueba automática del nombre accesible; comprobación manual con lector en un Android y un iPhone]
- CA-94 (HU-23) Given el mapa en tema claro y en tema oscuro, When lo reviso en escala de grises o con simulación de daltonismo, Then el principal y los secundarios se distinguen por un rasgo no cromático (patrón, contorno o etiqueta) además del color, y las zonas resaltadas y el contorno tienen contraste de al menos 3:1 contra su fondo en ambos temas (CA-84, NF-07). [Comprobación: `docs/ux/verificacion/contraste.mjs` ampliado y revisión visual]
- CA-95 (HU-23) Given la ficha con mapa, When amplío el texto al 200 % o uso una pantalla de 360 px de ancho, Then no hay desplazamiento horizontal, la leyenda («principal», «secundario») sigue legible y el mapa no tapa ni desplaza texto.

### Sin conexión

- CA-96 (HU-25) Given la app instalada y sincronizada, When abro la ficha en modo avión, Then veo el mapa, la lista de músculos y los consejos, sin imágenes rotas ni avisos de error (extiende CA-26 y CA-32). [Comprobación: prueba de extremo a extremo sin red]

### Consejos de técnica

- CA-97 (HU-24) Given un ejercicio con consejos, When abro la ficha, Then veo cuatro secciones con título propio: posición inicial, ejecución, errores comunes y respiración, cada una con al menos una frase. [Comprobación: la validación del catálogo rechaza un ejercicio con consejos incompletos]
- CA-98 (HU-24) Given los consejos de un ejercicio, When se validan, Then cada sección tiene como máximo 200 caracteres y el conjunto, como máximo 700; ninguna frase pasa de 20 palabras. [Valores propuestos por `pm`, ajustables con la primera muestra de 10 ejercicios; medidos de forma automática]
- CA-99 (HU-24) Given los consejos de la lista núcleo, When los revisa el usuario, Then están en español de Chile (vocabulario coherente con nombres y alias, CAT-05), en segunda persona, escritos para Buffalo Gym (no copiados ni parafraseados de openGym, Hevy, RepCount, ni de ninguna otra fuente), sin dosis, sin cargas recomendadas y sin promesas de salud o de evitar lesiones. Cada ejercicio queda con «procedencia: propia» y «revisado: sí/no». [Comprobación: revisión manual del usuario; la procedencia se verifica en la validación]
- CA-100 (HU-24) Given una ficha con consejos, When la veo, Then aparece un aviso fijo y breve de que son orientativos y no reemplazan la guía de un profesional. [Texto: `redactor-ux`; revisión: `legal`]
- CA-101 (HU-27) Given un ejercicio sin consejos todavía, When abro la ficha, Then no veo títulos de sección vacíos; veo un mensaje claro de que aún no hay consejos para ese ejercicio, y la nota y los alias personales siguen disponibles.
- CA-102 (HU-24, HU-28) Given la lista núcleo aprobada (CAT-02), When se ejecuta la validación, Then el 100 % tiene consejos completos y revisados, y el informe muestra el porcentaje cubierto de los 285 (informativo; no es un fallo hasta que se acuerde la meta).
- CA-103 (HU-28) Given un catálogo actualizado con mapa, secundarios o consejos nuevos, When un dispositivo sincroniza, Then ve el contenido nuevo y se conservan notas, alias, favoritos, rutinas e historial (CAT-07).

### Imágenes de ejecución (condicionado a P-34)

- CA-104 (HU-27) Given un ejercicio sin imagen, When abro la ficha, Then el mapa es lo visual principal, sin marcador de error ni caja vacía. Given las listas, Then se ve la ilustración genérica por parte del cuerpo (CA-73), salvo cambio aprobado en P-35. En la ficha ya no aparece la ilustración genérica grande.
- CA-105 (HU-26) Given un ejercicio con imagen de una fuente de licencia abierta verificada, When abro la ficha, Then veo la imagen junto al mapa, con texto alternativo (nombre del ejercicio y qué muestra), y la atribución que exige la licencia (autor, licencia, enlace y cambios, si aplica) en la ficha o en Créditos; la atribución se ve también sin conexión.
- CA-106 (HU-26) Given una fuente de imágenes sin registro de nombre, URL de la licencia, versión consultada, fecha de consulta y aprobación de `legal`, When se intenta cargar sus imágenes, Then la carga las rechaza (CAT-06). No hay imágenes sin fuente y licencia.
- CA-107 (HU-26) Given imágenes guardadas en el dispositivo, When se supera el límite de almacenamiento definido (NF-22), Then se descartan las menos usadas, la ficha sigue mostrando el mapa y los consejos, y una imagen no disponible sin conexión se reemplaza por el mapa sin mensaje de error. [Comprobación: prueba con el límite reducido y sin red]

### Ejercicios propios, procedencia y créditos

- CA-108 (HU-29) Given un ejercicio propio con músculo principal y secundarios, When abro su ficha, Then veo el mapa con la misma lista de texto; no se muestran consejos ni imagen del catálogo, solo mi nota personal.
- CA-109 (HU-28) Given el repositorio, When `reviewer` o `legal` revisan el mapa, Then existe un registro de procedencia que declara dibujo original (quién, cuándo, con qué herramienta), licencia Apache-2.0 del repositorio y que no se derivó de MuscleMap, react-native-body-highlighter, openGym, Hevy, RepCount ni de imágenes de buscadores. [Comprobación manual descrita en el registro]
- CA-110 (HU-28) Given la sección de créditos, When la abro, Then indica que el mapa y los consejos son propios y lista, para cada fuente de imágenes, su nombre, licencia y enlace (extiende CA-11).

## No funcionales

| ID | Categoría | Requisito y métrica |
|---|---|---|
| NF-17 | Peso | Las dos vistas del mapa con todas sus regiones pesan en total como máximo 40 KB sin comprimir y van dentro del paquete (precacheadas). Los consejos de los 285 ejercicios suman como máximo 200 KB sin comprimir (285 × 700 caracteres) a la descarga del catálogo. Con eso, la fase 1 sigue bajo los 10 MB de NF-04 |
| NF-18 | Rendimiento | Con datos locales y sin red, la ficha muestra el mapa en menos de 300 ms desde que se abre, en el teléfono de menor gama del grupo (a fijar por `qa`; Q-18 sobre los teléfonos sigue abierta) |
| NF-19 | Accesibilidad | WCAG 2.2 AA en la ficha, en tema claro y oscuro: alternativa textual (1.1.1), información no solo por color (1.4.1), contraste de gráficos 3:1 (1.4.11), reflujo a 360 px y zoom al 200 % (1.4.4, 1.4.10). Si hay animación, respeta `prefers-reduced-motion`. Sin hallazgos críticos o serios abiertos |
| NF-20 | Idioma | Español de Chile; los nombres de músculos salen de las etiquetas de la taxonomía (una sola fuente de verdad); los términos poco conocidos (psoas, braquiorradial) llevan una aclaración corta |
| NF-21 | Licencias y procedencia | Repositorio público Apache-2.0 (NF-14). Todo recurso (SVG, texto, imagen) tiene procedencia registrada. Ningún material de Hevy, RepCount, openGym ni de buscadores. Material de terceros, solo con licencia abierta verificada por el `investigador` y aprobada por `legal`, con la atribución que la licencia exija (**revisar con legal**) |
| NF-22 | Caché de imágenes | Cada imagen fija pesa como máximo 100 KB (propuesta). El conjunto de imágenes en el teléfono respeta NF-04 (menos de 100 MB guardados y menos de 200 MB en total). El límite y el descarte lo define `arquitecto`; iOS puede desalojar datos (CA-69), por eso nada depende de que la imagen esté guardada |
| NF-23 | Privacidad | Sin datos personales nuevos, sin analítica y sin pedir recursos a servidores de terceros al abrir una ficha (nada de enlaces directos a otros sitios ni CDN externos). Consistente con NF-12 |
| NF-24 | Mantenibilidad | La correspondencia músculo-región es un dato único, versionado y con prueba. Agregar un ejercicio al CSV no exige dibujar ni tocar código de la ficha |

## Alcance

### MVP de esta feature (fase 2 del catálogo)

- Mapa de músculos propio, frontal y posterior, para los 285 ejercicios del catálogo y para los ejercicios propios (HU-22, HU-29), con lista de texto y leyenda (HU-23).
- Músculos secundarios completados para los 285 (P-32).
- Consejos de técnica de los cuatro bloques para la lista núcleo (unos 60), con aviso fijo, estado de revisión y procedencia (HU-24).
- Funcionamiento sin conexión (HU-25), estados sin imagen y sin consejos (HU-27), validaciones automáticas y créditos (HU-28).
- Mapa también como alternativa visual cuando no hay imagen (HU-27).

### Condicionado a la investigación de licencias (P-34)

- Imágenes fijas de ejecución con atribución y caché con límite (HU-26, CA-105 a CA-107, NF-22). Si no hay fuente verificada, queda fuera y el resto se entrega igual.

### Fuera de alcance

- Copiar o adaptar imágenes, textos, datos o código de Hevy, RepCount, openGym, Gym visual, o de resultados de buscadores de imágenes.
- Generar la geometría del mapa con IA o derivarla de MuscleMap, react-native-body-highlighter u otra librería.
- Animación o video propio, fotos subidas por el usuario (P-12).
- Consejos editables por los usuarios (la nota personal, RP-02, ya cubre lo suyo), consejos en otros idiomas, coach o consejos generados por IA en la app.
- Mapa interactivo (tocar un músculo para filtrar o ver ejercicios), figura por sexo o variantes de cuerpo.

### Ideas futuras

- Consejos de los ejercicios restantes (los 225 que no son núcleo), por lotes.
- Mapa de volumen semanal y de recuperación por músculo (FZ-10, RC-09, U-04 del UX), reutilizando las regiones y los músculos secundarios de esta feature.
- Filtrar el catálogo desde el mapa.
- Imágenes propias hechas por el equipo si no aparece una fuente abierta.

## Cambios que pide al MVP aprobado

No los hago aquí (el documento del MVP no es parte de este paso); quedan para `scrum` y la aprobación del usuario.

1. «Mapa muscular: Could» pasa a la fase 2 del catálogo (esta feature).
2. CA-73: en la ficha, el mapa reemplaza a la ilustración genérica; en listas se mantiene (CA-104, P-35).
3. CA-10 y P-24: «instrucciones» pasan a ser los cuatro bloques de técnica (CA-97); el campo plano actual deja de ser el formato previsto.
4. CAT-03 («90 % con imagen») y P-25 quedan subordinadas al resultado de P-34; si no hay fuente abierta verificada, la meta de imágenes se reformula en torno al mapa.
5. CAT-02: la lista núcleo, hoy vacía, pasa a ser la prioridad de redacción de consejos.

## Supuestos, riesgos y dependencias

### Supuestos

- El mapa se genera de los datos de cada ejercicio (principal y secundarios); no hay un dibujo por ejercicio.
- Los consejos son texto propio y corto; no se adaptan de ninguna fuente externa.
- Las cifras (700 caracteres, 40 KB, 100 KB por imagen, 300 ms, 20 palabras) son propuestas de `pm`, ajustables.
- La investigación de licencias del `investigador` llega antes de decidir P-34; este documento no anticipa su resultado.
- La forma anatómica del cuerpo humano no está protegida por sí misma, pero un dibujo concreto sí; por eso se exige dibujo original (CA-109). Que `legal` lo confirme.

### Riesgos

| Riesgo | Mitigación |
|---|---|
| Los 285 ejercicios no tienen secundarios: el mapa sería pobre | P-32; completar antes de publicar |
| Un consejo erróneo puede inducir una mala técnica o una lesión; el equipo no tiene entrenador certificado | Núcleo primero, revisión del usuario, textos conservadores, aviso fijo (P-37, CA-99, CA-100) |
| Datos del catálogo mal clasificados (por ejemplo, un principal incoherente con el grupo) harían un mapa engañoso | Revisión humana del núcleo; el informe de CA-92 lista los casos raros |
| El dibujo se parece o deriva de uno ajeno | Autoría original, registro de procedencia, revisión de `reviewer` y `legal` (CA-109) |
| No existe una fuente abierta de imágenes con procedencia limpia (free-exercise-db y wrkout declaran procedencia desconocida; wger es CC-BY-SA, con tensión frente a Apache-2.0 según la investigación) | Imágenes condicionadas (P-34); la ficha funciona sin ellas |
| El mapa depende solo del color | CA-94, CA-93 y NF-19 |
| Quitar la ilustración genérica de la ficha rompe pruebas o capturas existentes | CA-104 limita el cambio a la ficha; `qa` actualiza las pruebas de `BodyArt` |
| Mucho texto aumenta la descarga y el tamaño local del catálogo | NF-17 |
| iOS puede desalojar las imágenes guardadas | NF-22 y CA-107: la ficha no depende de ellas |
| Compite con Electron en la fase 2 | P-39 |
| Términos anatómicos poco conocidos (psoas, braquiorradial) | NF-20, aclaración corta de `redactor-ux` |

### Dependencias

- `investigador`: informe de fuentes de imágenes con licencia abierta (en curso en paralelo).
- `ux`: diseño del mapa (dos vistas, regiones, estados primario y secundario con rasgo no cromático, leyenda, tema claro y oscuro), silueta genérica si la propone, organización de la ficha.
- `redactor-ux`: aviso, títulos de sección, estados vacíos, textos de la leyenda y redacción de los consejos.
- `arquitecto`: modelo de datos de consejos, secundarios, regiones e imágenes; política de caché con límite; versión del catálogo (ADR 0007 se revisaría).
- `legal`: aviso de técnica, atribución y compatibilidad de licencias, procedencia del SVG. Revisión humana.
- Usuario: aprobar este documento, la lista núcleo (Q-17), y revisar secundarios y consejos del núcleo.
- `documentador`: actualizar créditos y guía del catálogo.

## Estimación de tamaño por pieza

Escala de la investigación: S = pocos días; M = una pantalla o módulo, modelo de datos nuevo o contenido a redactar; L = varios módulos o contenido grande. Estimación de `pm`; `scrum` la re-estima.

| # | Pieza | Tamaño | Notas |
|---|---|---|---|
| 1 | Diseño del mapa propio (figura, regiones de los 34 códigos, dos vistas, estados, leyenda, tema claro y oscuro) | L | Es el activo central y debe ser original; la calidad anatómica pesa |
| 2 | Tabla músculo-región-vista y componente de la ficha (mapa, lista de texto, leyenda, estados sin mapa) | M | Frontend; con la validación CA-91 y CA-92 |
| 3 | Completar músculos secundarios de los 285 y revisar el núcleo | M | Contenido más revisión humana |
| 4 | Modelo de datos, importación y validación de consejos (cuatro bloques, revisión, procedencia, límites) | M | `arquitecto`, `dba`, `backend` |
| 5 | Redacción de consejos de la lista núcleo (unos 60) | M | Más revisión del usuario |
| 6 | Redacción de consejos de los 225 restantes | L | Fuera del MVP de esta feature |
| 7 | Ficha: consejos, aviso, estados vacíos, créditos | S | Frontend con textos de `redactor-ux` |
| 8 | Accesibilidad y pruebas (lector de pantalla, contraste, sin red, 360 px) | M | `accesibilidad`, `qa` |
| 9 | Imágenes (condicionado): carga con licencia verificada, atribución, caché con límite | M | `integraciones` o `backend`, `frontend`, `devops` según el `arquitecto`; la verificación de licencias ya está en curso |
| 10 | Revisión de licencias, aviso y procedencia | S | `legal` con revisión humana |
| 11 | Documentación y créditos | S | `documentador` |

## Orden sugerido de implementación

| # | Parte | Agente |
|---|---|---|
| 1 | Aprobar este documento y responder P-32 a P-39; definir la lista núcleo (Q-17) | Usuario (`scrum` registra) |
| 2 | Diseño del mapa y de la ficha (pieza 1) y textos de apoyo | `ux`, `redactor-ux` |
| 3 | Modelo de datos, caché y revisión de ADR 0007 (✅arquitectura requerida) | `arquitecto`, luego `dba` |
| 4 | Secundarios de los 285 (pieza 3), en paralelo con 2 y 3 | `redactor-ux` redacta, usuario revisa |
| 5 | Importación y validaciones (piezas 4 y CA-91, CA-92) | `backend`, `qa` |
| 6 | Mapa y ficha (piezas 2 y 7) | `frontend` |
| 7 | Consejos del núcleo (pieza 5), en paralelo con 5 y 6 | `redactor-ux`, usuario revisa |
| 8 | Aviso, procedencia del SVG y licencias (pieza 10) | `legal` |
| 9 | Pruebas, accesibilidad, revisión, seguridad (pieza 8) | `qa`, `accesibilidad`, `reviewer`, `seguridad` |
| 10 | Imágenes, solo si P-34 las habilita (pieza 9) | `arquitecto`, `integraciones` o `backend`, `frontend`, `devops` |
| 11 | Créditos y documentación (pieza 11) | `documentador` |
| Después | Consejos de los 225 restantes (pieza 6) | `redactor-ux`, usuario revisa |

## Glosario

- **Ficha visual:** pantalla de un ejercicio con mapa de músculos, consejos de técnica y, si existe, imagen de ejecución.
- **Mapa de músculos:** dibujo propio del cuerpo, en vista frontal y posterior, con los músculos del ejercicio resaltados.
- **Principal / secundario:** músculo que más trabaja el ejercicio / músculos que ayudan o trabajan menos (`primaryMuscle`, `secondaryMuscles`).
- **Consejos de técnica:** texto propio en cuatro bloques: posición inicial, ejecución, errores comunes y respiración.
- **No dibujable:** código de músculo sin región evidente en el cuerpo (cardiovascular, columna torácica, tobillo), declarado con motivo.
- **Fuente abierta verificada:** fuente de imágenes cuya licencia leyó y registró el `investigador` y aprobó `legal`.
- **Ilustración genérica:** imagen de reemplazo por parte del cuerpo (ver MVP y CA-73).

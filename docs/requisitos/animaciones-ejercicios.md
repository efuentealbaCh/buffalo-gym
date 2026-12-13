# Animaciones propias de ejecución

- Estado: Borrador pendiente de ✅requisitos (el usuario no ha aprobado; las recomendaciones de las preguntas P-40 a P-47 no valen hasta ese ✅)
- Fecha: 2026-12-12
- Origen: decisión del usuario del 2026-12-12 (transmitida por la sesión principal): el equipo crea sus propias animaciones de ejecución en vez de depender de terceros; prioridad máxima, terminar lo antes posible.
- Relación: amplía «Ver ejecución» ([ADR 0015](../adr/0015-ver-ejecucion.md), [UX](../ux/ejecucion.md), [dictamen de `legal`](../legal/ejecucion.md)) y el [mapa muscular](../ux/mapa-muscular/regiones.md) de la [ficha visual](ficha-visual-ejercicios.md). Reemplaza en la práctica la línea «Animación propia dibujada para los 264: fuera de la decisión del usuario» de las alternativas descartadas del ADR 0015 y el supuesto «Solo Everkinetic» de D-FV-10 (ver [Convivencia](#convivencia-con-el-adr-0015)).
- Numeración: continúa la de la ficha visual (HU-30 en adelante, CA-111, NF-25, P-40). `docs/pending.md` usa `Q-` con otra numeración. Las plantillas de movimiento usan el prefijo `PT-` para no chocar con las preguntas `P-`.
- Fuentes leídas el 2026-12-12: [ADR 0015](../adr/0015-ver-ejecucion.md), [UX de «Ver ejecución»](../ux/ejecucion.md), [ficha visual](ficha-visual-ejercicios.md), [dictamen de `legal`](../legal/ejecucion.md), [regiones](../ux/mapa-muscular/regiones.md) y [procedencia](../ux/mapa-muscular/PROCEDENCIA.md) del mapa, [investigación de GIF y vídeo](../investigacion/ejecucion-gif-video.md) y `catalog/own/nombres-ejercicios.csv`. No se miró ninguna animación de otras apps.

## Objetivo

Que cada ejercicio de musculatura del catálogo se pueda ver ejecutado en una animación vectorial propia (figura estilizada que se mueve entre poses clave, con el equipo dibujado y el músculo trabajado resaltado), pausable, sin conexión y sin material de terceros. · Usuario afectado: el dueño y las hasta 10 personas invitadas, en teléfono Android o iPhone, en el gimnasio y a veces sin señal; sobre todo quien es novato y no sabe cómo se hace un ejercicio.

## Lo que encontré al leer los datos (afecta al alcance)

| Hecho | Consecuencia |
|---|---|
| El catálogo tiene 285 ejercicios; 264 son elegibles (fuera 15 de cardio, 2 de movilidad y 4 estiramientos). El núcleo aprobado de 60 tiene 2 de cardio (`Treadmill run`, `Stationary bike`): **58 núcleo elegibles** | La cobertura se mide sobre 264 y sobre 58 |
| Agrupando los 58 por movimiento salen **27 plantillas** (PT-01 a PT-27). **12 plantillas cubren 37 de los 58 (64 %)**; las otras 15 cubren los 21 restantes | **El encargo «12 patrones cubren el núcleo» no se cumple tal cual.** Propongo fase 1 = 12 plantillas (37/58) y fase 1b = 15 plantillas más (58/58). Es P-41 |
| Fuera de esos 27 hay unos 206 ejercicios elegibles más. La mayoría son variantes de equipo, agarre o postura de una plantilla existente; unos 30 piden 4 plantillas nuevas (fondos, pullover, patada de glúteo, control de core) y otros 3 grupos de 2 ejercicios | Total propuesto: **34 plantillas**, por encima de las «25-30» del encargo (P-47) |
| 34 ejercicios no conviene animarlos por ahora: 23 complejos, balísticos o de desplazamiento (cargadas, arrancada, burpee, trineo, saltos, `Muscle-up`…), 4 de movilidad que la regla del ADR 0015 no detecta (`Child's pose`, `Cat-cow`, `Deep squat hold`, `Band shoulder dislocate`) y 7 aislados sin plantilla compartida | Cobertura objetivo de la fase 2: **unos 230 de 264 (87 %)**. Conteo hecho a mano por `pm`; la cifra la fija la comprobación (CA-126) |
| Los consejos de técnica solo existen (y solo se publican revisados) para el núcleo | Fuera del núcleo la animación no tiene consejos que la respalden: hace falta una descripción propia de cada animación (CA-117) |

## Convivencia con el ADR 0015

Propuesta (P-40): **la animación propia es la fuente principal; las poses de Everkinetic y los clips abiertos quedan solo de reserva** para un ejercicio que aún no tenga animación propia aprobada.

- Un ejercicio con animación propia aprobada muestra solo ésa. No se mezclan estilos ni se piden poses o clips de terceros (CA-124).
- Un ejercicio sin animación propia conserva lo que ya prevé el ADR 0015 (poses o clip, si `legal` los aprobó) o el estado «Sin demostración todavía».
- **No se amplía lo de terceros:** el paso EJ-2b (procesar 20 a 30 clips, repo `buffalo-gym-media`) y nuevas fuentes quedan en pausa. Las poses de Everkinetic solo se activan si `legal` las aprueba y hay ejercicios que la animación propia aún no cubre. Si la animación propia llega a cubrir un ejercicio, la pose de terceros de ese ejercicio no se usa.
- **Qué se reutiliza del ADR 0015 sin cambios:** la hoja «Cómo se hace», los tres botones, pausa, reiniciar y velocidad, el estado «reducir movimiento», la franja de descanso, el aviso y la regla de visibilidad por ejercicio (D8). La fila «Descargar / Guardada» **no aplica** a la animación propia (viene en el paquete, CA-121).
- **Qué cambia** (lo decide `arquitecto`, con ✅arquitectura): el manifiesto por `nameEn` deja de ser solo de archivos externos; la regla `isDemoEligible` debe excluir también los 4 casos de movilidad del borde; el crédito pasa de `execution.credit.own` a `execution.credit.ai` (CA-129). Esto exige un ADR nuevo que revise el 0015; este documento no lo pre-decide.

## Preguntas abiertas

Ocho, ordenadas por cuánto bloquean. Si el usuario no responde, se sigue con la recomendación y queda como supuesto.

| ID | Pregunta | Recomendación (por defecto) |
|---|---|---|
| P-40 | ¿La animación propia es la fuente principal y las poses y clips de terceros solo reserva? ¿Se pausa el trabajo de clips (EJ-2b)? | Sí a las dos. Es lo que pidió el usuario y evita mezclar estilos. Las poses de Everkinetic siguen pendientes de `legal` y solo cubren huecos |
| P-41 | Con 12 plantillas se cubren 37 de los 58 del núcleo, no los 58. ¿Se acepta fase 1 = 12 plantillas, fase 1b = 15 más para cerrar el núcleo y fase 2 = el resto? | Sí. La fase 1 se entrega por plantilla (CA-131): cada plantilla aprobada ya suma ejercicios, sin esperar a las 12 |
| P-42 | ¿Quién valida la biomecánica de cada plantilla? El equipo no tiene entrenador certificado y una figura estilizada puede enseñar un ángulo o un recorrido equivocado | El usuario aprueba cada plantilla con una vista previa de todas sus variantes («✅plantilla», CA-125). Las plantillas de riesgo alto (columna «Riesgo» del mapeo) solo se publican con su aceptación escrita del riesgo, o con revisión de una persona con formación si la hay (coincide con D-EJ-L07 de `legal`) |
| P-43 | ¿Se excluyen de la animación propia los 34 ejercicios de la lista (23 complejos o balísticos, 4 de movilidad del borde, 7 aislados)? | Sí. Mantienen mapa, consejos y, si ya existen, las poses de terceros. Se revisa tras la fase 2 |
| P-44 | Prioridad máxima: ¿se empieza con un piloto de 3 plantillas (`PT-01` press horizontal, `PT-07` sentadilla, `PT-09` curl de bíceps) más la figura base y el equipo base, con una aprobación de estilo («✅estilo») antes de producir el resto? | Sí. Mide el esfuerzo real (el supuesto de 1 a 3 h por ejercicio de la investigación no está medido) y evita rehacer 12 plantillas si el estilo no convence |
| P-45 | Vista de la figura y lugar del resaltado: ¿una sola vista por plantilla (lateral por defecto; frontal para elevación lateral, apertura y abducción) con el músculo resaltado sobre la propia figura, y la lista de texto como respaldo? | Sí. `ux` decide el detalle; si una región no se ve desde esa vista, se nombra en la lista de texto (misma regla del mapa) |
| P-46 | La procedencia se declara como la del mapa: la hizo un agente de IA escribiendo datos y geometría a mano, sin modelos de imagen. ¿Se acepta que esa declaración sea visible en la hoja y en Créditos? | Sí. `legal` ya lo exige para una animación hecha por un agente (`execution.credit.ai`); lo revisa una persona |
| P-47 | ¿Se acepta pasar de 27 a 34 plantillas (más de las «25-30» pedidas) para llegar a unos 230 ejercicios, con la regla «una plantilla nueva solo si cubre 2 o más ejercicios»? | Sí, con ese tope. Los 7 ejercicios aislados quedan sin animación propia |

## Historias

- HU-30 Como usuario quiero ver una animación del movimiento al tocar «Ver ejecución» para entender cómo se hace un ejercicio de musculatura sin ir a buscar un vídeo.
- HU-31 Como usuario quiero ver resaltado en la animación el músculo que trabaja el ejercicio, en el momento del esfuerzo, para relacionar el movimiento con el músculo.
- HU-32 Como persona que usa lector de pantalla, que prefiere menos movimiento o que no distingue colores quiero una descripción en texto, controles de pausa y velocidad y el respeto a «reducir movimiento» para no perder la información.
- HU-33 Como usuario quiero que la animación funcione sin conexión desde que instalo la app, sin descargar nada aparte, para usarla en el gimnasio aunque no haya señal.
- HU-34 Como usuario quiero ver dibujado el equipo del ejercicio (barra, mancuernas, banco, polea, máquina) para reconocer qué variante tengo que hacer.
- HU-35 Como usuario quiero que un ejercicio sin animación propia se vea completo y claro, con su mapa, consejos y, si existe, la demostración de reserva, sin huecos ni errores.
- HU-36 Como dueño quiero que cada animación salga de datos (plantilla, variante de equipo y músculos), que se valide automáticamente y que yo apruebe cada plantilla antes de publicarla, para no mostrar una técnica incorrecta.
- HU-37 Como dueño quiero que la procedencia de las animaciones quede registrada (propias, sin copiar ni calcar otra app) para que el repositorio público no incluya material ajeno.
- HU-38 Como dueño quiero entregar y retirar las animaciones por plantilla, para ir sumando cobertura sin esperar al total y poder quitar una plantilla problemática sin tocar el resto.

## Criterios de aceptación

### Reproducción y contenido

- CA-111 (HU-30) Given un ejercicio con animación propia aprobada, When toco «Ver ejecución» desde la ficha, la rutina o la sesión, Then la hoja muestra la figura haciendo el movimiento completo en bucle entre sus poses clave, con el equipo del ejercicio, y la página no hace ninguna petición fuera de su propio origen. [Comprobación: E2E con registro de peticiones y en modo avión]
- CA-112 (HU-30) Given la animación en marcha a 1×, When mido un ciclo, Then dura entre 3 y 6 s (4,4 s por defecto, como en la UX) y a 0,5× dura el doble; «Pausar» la detiene en la posición actual sin reiniciar y cambiar la velocidad mantiene la posición. [Prueba con temporizadores falsos]
- CA-113 (HU-30) Given una plantilla y sus variantes, When se prueban, Then en cada pose clave los ángulos de las articulaciones están dentro de los rangos de la tabla de referencia de esa plantilla (la que aprobó el usuario, CA-125), y las variantes cambian solo lo que declaran (equipo, agarre, postura o lado). [Prueba automática de rangos; revisión visual del usuario]
- CA-114 (HU-30, HU-35) Given la hoja abierta con una animación propia, When la veo en la pestaña «Ejecución», Then veo el aviso de que la demostración es orientativa y esquemática (la figura no representa tu cuerpo ni tu carga) y no reemplaza a un profesional, sin tener que abrir «Consejos» (D-EJ-L06). [Texto: `redactor-ux`; revisión: `legal`]

### Músculos

- CA-115 (HU-31) Given un ejercicio con músculo principal dibujable y secundarios, When se reproduce, Then durante la fase de esfuerzo se resaltan el principal y los secundarios con los estados del mapa (principal y secundario distinguibles, con un rasgo que no sea solo color) y en la fase de retorno se atenúan; con la animación pausada o con «reducir movimiento», el resaltado queda fijo y visible.
- CA-116 (HU-31) Given la tabla código-región del mapa (`regiones.md`), When la animación resalta un músculo, Then usa esa misma tabla y las mismas reglas de resaltado (profundo, no dibujable, core y cuerpo completo, CA-88 y CA-89); la comprobación automática falla si un ejercicio animado resalta una región que no figura en la fila de sus códigos. Nunca se resalta un músculo que no corresponde.

### Accesibilidad

- CA-117 (HU-32) Given cualquier animación publicada, When la recorro con lector de pantalla (TalkBack y VoiceOver), Then el escenario tiene un nombre accesible con el ejercicio y una descripción en español de Chile del movimiento (posición inicial, qué se mueve y posición final; hasta 300 caracteres), propia de la plantilla y la variante, y la animación no se lee en fragmentos. [Comprobación: la validación del catálogo falla si una animación publicada no tiene descripción; manual en un Android y un iPhone]
- CA-118 (HU-32) Given `prefers-reduced-motion: reduce` activo, When abro la hoja, Then la animación no arranca sola, veo la posición 1 con el resaltado fijo y el selector «Ver posición 1 / 2» (cambio instantáneo); «Reproducir» hace un solo ciclo de 5 s como máximo y se detiene.
- CA-119 (HU-32) Given la hoja con una animación, When uso el teclado, el lector o el toque, Then «Pausar / Reanudar», «Reiniciar» y «0,5× / 1×» se alcanzan y se activan, miden al menos 44 px, tienen foco visible y la pausa está siempre visible (WCAG 2.2.2, 2.5.8); la animación no tiene destellos de más de 3 por segundo (2.3.1).
- CA-120 (HU-32) Given la figura, el equipo y el resaltado en tema claro y oscuro, When los reviso, Then cada uno tiene un contraste mínimo de 3:1 contra su fondo (1.4.11) y, en escala de grises o con simulación de daltonismo, el principal y los secundarios se siguen distinguiendo (CA-94). [Comprobación: `docs/ux/verificacion/contraste.mjs` ampliado y revisión visual de `accesibilidad`]

### Sin conexión y peso

- CA-121 (HU-33) Given la app instalada y actualizada, When abro «Ver ejecución» en modo avión por primera vez para un ejercicio que nunca vi, Then la animación se reproduce sin avisos de error y no aparece la fila «Descargar / Guardada». [Comprobación: E2E sin red]
- CA-122 (HU-33) Given la compilación, When se mide, Then cada animación (plantilla y variante) pesa como máximo 3 KB sin comprimir, la figura base y el equipo compartidos como máximo 25 KB y el conjunto como máximo 150 KB sin comprimir; la comprobación falla si algo lo supera e imprime el peso de cada plantilla. [NF-25]

### Equipo y variantes

- CA-123 (HU-34, HU-35) Given un ejercicio animado, When veo la animación, Then el equipo dibujado coincide con el campo de equipamiento del catálogo (barra, mancuernas, banco plano o inclinado, polea, máquina, barra de dominadas, barra Z, Smith, kettlebell, banda…) y ninguna máquina reproduce el diseño de una marca. [Comprobación automática: cada valor de equipamiento de un ejercicio animado tiene dibujo o está declarado «sin equipo»; revisión visual]
- CA-124 (HU-35) Given un ejercicio con animación propia aprobada y también poses o clip de terceros (ADR 0015), When abro la hoja, Then se muestra solo la animación propia. Given un ejercicio sin animación propia pero con poses o clip aprobados por `legal`, Then se muestran como prevé el ADR 0015. Given ninguna de las dos, Then el estado «Sin demostración todavía» con mapa y consejos (D8 del ADR 0015). Given un ejercicio de cardio, estiramiento, movilidad o propio, Then no cambia nada respecto del ADR 0015.

### Validación, procedencia y cobertura

- CA-125 (HU-36) Given una plantilla lista, When se prepara su publicación, Then existe una vista previa renderizada de todas sus variantes y el usuario la aprobó de forma explícita («✅plantilla», con fecha) en el registro de la plantilla; sin esa aprobación, sus ejercicios no muestran animación propia. Las plantillas de riesgo alto además llevan la aceptación escrita del riesgo (P-42). [Comprobación automática del estado; revisión manual]
- CA-126 (HU-36) Given el catálogo, When se ejecuta la comprobación, Then cada ejercicio elegible tiene una de estas dos cosas: plantilla y variante asignadas, o «sin animación propia» con motivo (complejo, balístico, desplazamiento, movilidad o aislado); ningún ejercicio apunta a una plantilla inexistente; el informe imprime `elegibles N | con animación aprobada A | asignados sin aprobar S | sin animación propia con motivo M | pendientes P | núcleo con animación X/58 | peso Y KB de 150`.
- CA-127 (HU-36) Given el cierre de cada fase, When se corre la comprobación, Then se cumple la meta de esa fase: fase 1, al menos 37 de los 58 del núcleo con animación aprobada; fase 1b, 58 de 58; fase 2, todo ejercicio elegible con animación aprobada o con su motivo de exclusión (unos 230 con animación, P-43 y P-47).
- CA-128 (HU-37) Given el repositorio, When `reviewer` o `legal` revisan, Then existe un registro de procedencia (como el del mapa) que declara: autor (agente y modelo), fecha, herramienta (escritura directa de datos y geometría), licencia Apache-2.0, ausencia de modelos generadores de imagen, ausencia de calco y que no se consultó ninguna animación ni imagen de Hevy, RepCount, Pump, MuscleWiki, openGym, Everkinetic u otras apps o bancos de ejercicios. Cada plantilla anota quién la hizo y cuándo. [Comprobación manual descrita en el registro]
- CA-129 (HU-37) Given la hoja y la pantalla de Créditos, When veo el crédito de una animación propia, Then dice que se hizo para Buffalo Gym con un asistente de IA y que es Apache-2.0 (`execution.credit.ai`, no `execution.credit.own`), sin atribuciones de terceros para esa animación; la sección de Créditos lo explica una vez. [Texto: `redactor-ux`; revisión: `legal` con revisión humana]

### Entrega incremental y retiro

- CA-130 (HU-38) Given una plantilla marcada como retirada en los datos, When se compila, Then todos sus ejercicios dejan de mostrar animación propia (caen a la reserva o a «Sin demostración todavía») sin cambiar código ni tocar las demás plantillas. [Prueba automática]
- CA-131 (HU-38) Given una entrega de una o más plantillas, When se integra, Then la comprobación pasa, el peso no supera el límite y el informe de cobertura sube respecto de la entrega anterior; no hace falta que estén todas las plantillas de la fase.
- CA-132 (HU-36, HU-38) Given una plantilla nueva en fase 2, When se propone, Then cubre 2 o más ejercicios sin plantilla y el total de plantillas no pasa de 34; si no, el ejercicio queda en «sin animación propia» (P-47). [Comprobación: el informe de CA-126 cuenta las plantillas]

## No funcionales

| ID | Categoría | Requisito y métrica |
|---|---|---|
| NF-25 | Peso | Animación (plantilla y variante) ≤ 3 KB sin comprimir; figura base y equipo compartidos ≤ 25 KB; conjunto ≤ 150 KB sin comprimir y precacheado. Se suma al presupuesto del ADR 0015 y NF-04 (menos de 100 MB guardados) se sigue cumpliendo. Sin medir gzip hoy |
| NF-26 | Rendimiento | Con el teléfono Android de gama media de referencia (a fijar por `qa`; Q-18 sobre los teléfonos sigue abierta): promedio de al menos 55 fps y ningún fotograma de más de 50 ms durante 10 s de reproducción, tanto con una plantilla simple como con la más pesada; primer fotograma visible en menos de 300 ms con datos locales (NF-18). Con la hoja cerrada o la página oculta no corre ninguna animación |
| NF-27 | Sin conexión | 100 % de las animaciones propias disponibles sin conexión desde la primera apertura tras instalar o actualizar, sin descarga aparte ni caché en tiempo de ejecución (CA-121) |
| NF-28 | Accesibilidad | WCAG 2.2 AA en la hoja, en tema claro y oscuro: 1.1.1 y 1.2.1 (descripción en texto), 1.4.1, 1.4.11, 2.2.2, 2.3.1, 2.5.8 y `prefers-reduced-motion`; a 360 px y zoom 200 % sin desplazamiento horizontal. Sin hallazgos críticos o serios abiertos. Extiende NF-19 |
| NF-29 | Licencias y procedencia | Obra propia, Apache-2.0 (NF-21). Sin IA generativa de imágenes, sin copiar ni calcar y sin consultar animaciones de otras apps. La figura es una abstracción: no hay personas reales (no hay riesgo de imagen ni datos personales). **Revisar con legal:** declaración de IA (CA-129), el alcance de la protección de una obra hecha por un agente («en la medida en que existan derechos») y la actualización de los términos (§7 y §11) |
| NF-30 | Mantenibilidad | Plantilla, variante y músculos son datos con un esquema que se valida. Agregar un ejercicio a una variante existente es una línea de datos y no obliga a dibujar nada. Retirar una plantilla es un cambio de datos (CA-130) |
| NF-31 | Compatibilidad | Funciona en Chrome para Android y en Safari de iPhone con la PWA instalada (iOS 17 o superior), sin depender de un códec de vídeo. Prueba manual en un iPhone real, como en el ADR 0015 |
| NF-32 | Idioma | Descripciones y textos en español de Chile; los nombres de músculos salen de las etiquetas de la taxonomía (NF-20) |

## Alcance

### Restricciones de producto declaradas por el usuario

- Figura estilizada que se mueve entre poses clave definidas por articulación; equipo simple dibujado.
- Una plantilla por patrón de movimiento, con variantes de equipo, agarre, postura y lado.
- Offline, ligera, pausable, con `prefers-reduced-motion` y descripción textual.
- Sin IA generativa de imágenes, sin copiar ni calcar y sin mirar animaciones de otras apps.

### Fase 1 (12 plantillas, 37 de los 58 del núcleo)

Plantillas PT-01 a PT-12 (ver el [mapeo](#mapeo-propuesto-núcleo-de-60-a-plantilla)): figura base, equipo base (barra, mancuernas, banco plano e inclinado, polea, máquina genérica, barra Z, Smith, barra de dominadas, kettlebell, banco predicador), resaltado sincronizado con el mapa, hoja integrada con las tres entradas, descripciones y comprobaciones. Se empieza por el piloto de P-44 y se entrega por plantilla (CA-131).

### Fase 1b (15 plantillas más, 58 de 58)

PT-13 a PT-27. Cierra el núcleo (CA-127).

### Fase 2 (hasta unos 230 de 264)

- Variantes de las 27 plantillas (Smith, mancuernas, banda, anillas, una pierna, declinado, agarres) para los ejercicios fuera del núcleo.
- Hasta 7 plantillas nuevas con 2 o más ejercicios (fondos, pullover, patada de glúteo, control de core, remo al mentón, rotación externa, curl de muñeca), con tope de 34 plantillas (CA-132).
- **Criterio para asignar un ejercicio fuera del núcleo** (aplica `ux` y lo revisa el usuario):
  1. Mismo recorrido de las mismas articulaciones que una plantilla existente y cambia solo el equipo, el agarre, la postura o el lado: es una variante de esa plantilla.
  2. Cambia el recorrido o el plano del movimiento: plantilla nueva, solo si cubre 2 o más ejercicios y no se pasa de 34.
  3. Complejo, balístico, de desplazamiento o de movilidad: «sin animación propia» con motivo.
  4. Un ejercicio solo, sin plantilla compartida: «sin animación propia» con motivo.
  5. En todos los casos, mismo músculo principal que el catálogo; si no concuerda, se corrige el catálogo antes, no la animación.
- **Sin animación propia por ahora (34):** `Power clean`, `Snatch`, `Clean and jerk`, `Turkish get-up`, `Dumbbell thruster`, `Burpee`, `Medicine ball slam`, `Battle ropes`, `Kettlebell clean`, `Kettlebell snatch`, `Kettlebell halo`, `Bear crawl`, `Rotational medicine ball throw`, `Sled push`, `Sled pull`, `Box jump`, `Muscle-up`, `Farmer's walk`, `Banded lateral walk`, `Jump lunge`, `Lateral bound`, `Jump squat`, `Clap push-up` (23 complejos, balísticos o de desplazamiento); `Child's pose`, `Cat-cow`, `Deep squat hold`, `Band shoulder dislocate` (4 de movilidad); `Tibialis raise`, `Nordic hamstring curl`, `Mountain climber`, `Ab wheel rollout`, `Pallof press`, `Dumbbell side bend`, `Dead hang` (7 aislados). Lista propuesta por `pm` a mano; P-43 la confirma.

### Fuera de alcance

- Cardio, estiramientos y movilidad (21 ejercicios ya fuera por el ADR 0015, más los 4 del borde).
- Personas reales, fotos, vídeo, 3D, figura por sexo o por tipo de cuerpo, vistas rotables.
- Generar o trazar la figura con modelos de imagen o desde cualquier otra app, banco de ejercicios o librería; mirar sus animaciones.
- Sonido y música.
- Animación para ejercicios propios del usuario (no tienen `nameEn`; CA-108 de la ficha).
- Contador de repeticiones, metrónomo o tempo configurable.
- Enlace externo o embed (sigue como en el ADR 0015: no hay).

### Ideas futuras

- Que quien crea un ejercicio propio elija una plantilla y una variante para que tenga animación.
- Tempo por plantilla (por ejemplo, 2 s bajando y 1 s subiendo) y repeticiones guiadas.
- Segunda vista por plantilla y comparación lado a lado con el mapa completo.
- Plantillas para los complejos, balísticos y de desplazamiento, cuando haya quien revise la técnica.
- Retirar de a poco las poses y clips de terceros al llegar al 100 % de cobertura (y su dependencia de `legal`).

## Mapeo propuesto: núcleo de 60 a plantilla

Propuesta de `pm`, a revisar por `ux` y el usuario. Los `nombre_en` son los de `catalog/own/nombres-ejercicios.csv`. «Fase» = 1 o 1b. La columna «Riesgo» marca los ejercicios de las categorías de riesgo del dictamen de `legal` (bisagra pesada, barra sobre el cuerpo o la cara, sobre la cabeza, balístico); la clasificación final la confirman el usuario y `legal` (P-42).

### Plantillas

| Plantilla | Movimiento | Fase | Núcleo |
|---|---|---|---|
| PT-01 | Press horizontal (empuje con codos a los lados del pecho) | 1 | 4 |
| PT-02 | Press inclinado | 1 | 2 |
| PT-03 | Press vertical (sobre la cabeza) | 1 | 3 |
| PT-04 | Tracción vertical (dominada y jalón) | 1 | 3 |
| PT-05 | Remo inclinado (tronco adelante, tirón al abdomen) | 1 | 3 |
| PT-06 | Bisagra de cadera (peso muerto, rumano, swing) | 1 | 3 |
| PT-07 | Sentadilla | 1 | 4 |
| PT-08 | Zancada y sentadilla dividida | 1 | 3 |
| PT-09 | Curl de bíceps | 1 | 5 |
| PT-10 | Extensión de tríceps (tumbado, sobre la cabeza, en polea) | 1 | 3 |
| PT-11 | Elevación de hombros (lateral y frontal) | 1 | 2 |
| PT-12 | Flexión de tronco (crunch) | 1 | 2 |
| PT-13 | Apertura (fly) | 1b | 2 |
| PT-14 | Flexión de brazos (push-up) | 1b | 1 |
| PT-15 | Remo sentado | 1b | 1 |
| PT-16 | Extensión lumbar | 1b | 1 |
| PT-17 | Encogimiento de hombros | 1b | 1 |
| PT-18 | Pájaro y face pull (abrir hacia atrás) | 1b | 2 |
| PT-19 | Prensa de piernas | 1b | 1 |
| PT-20 | Extensión de rodilla | 1b | 1 |
| PT-21 | Curl femoral | 1b | 2 |
| PT-22 | Puente de glúteos e hip thrust | 1b | 2 |
| PT-23 | Elevación de talones | 1b | 2 |
| PT-24 | Abducción de cadera | 1b | 1 |
| PT-25 | Plancha (isométrica) | 1b | 2 |
| PT-26 | Elevación de piernas colgado | 1b | 1 |
| PT-27 | Giro de tronco | 1b | 1 |

Fase 1: 37 ejercicios. Fase 1b: 21. Total 58 (más 2 de cardio fuera de alcance).

### Los 60

| # | nombre_en | Plantilla | Variante (equipo, postura) | Fase | Riesgo |
|---|---|---|---|---|---|
| 1 | Barbell bench press | PT-01 | barra, banco plano | 1 | barra sobre el cuerpo |
| 2 | Incline barbell bench press | PT-02 | barra, banco inclinado | 1 | barra sobre el cuerpo |
| 3 | Dumbbell bench press | PT-01 | mancuernas, banco plano | 1 | |
| 4 | Incline dumbbell press | PT-02 | mancuernas, banco inclinado | 1 | |
| 5 | Machine chest press | PT-01 | máquina, sentado | 1 | |
| 6 | Dumbbell fly | PT-13 | mancuernas, banco plano | 1b | |
| 7 | Cable fly | PT-13 | polea, de pie | 1b | |
| 8 | Push-up | PT-14 | peso corporal, suelo | 1b | |
| 9 | Pull-up | PT-04 | barra de dominadas, agarre prono | 1 | |
| 10 | Chin-up | PT-04 | barra de dominadas, agarre supino | 1 | |
| 11 | Lat pulldown | PT-04 | polea, sentado | 1 | |
| 12 | Barbell row | PT-05 | barra, tronco inclinado | 1 | bisagra pesada |
| 13 | One-arm dumbbell row | PT-05 | mancuerna, apoyo en banco, un lado | 1 | |
| 14 | Seated cable row | PT-15 | polea baja, sentado | 1b | |
| 15 | T-bar row | PT-05 | barra T o landmine, tronco inclinado | 1 | bisagra pesada |
| 16 | Conventional deadlift | PT-06 | barra desde el suelo | 1 | bisagra pesada |
| 17 | Back extension | PT-16 | banco de hiperextensiones | 1b | |
| 18 | Barbell shrug | PT-17 | barra, de pie | 1b | |
| 19 | Barbell overhead press | PT-03 | barra, de pie | 1 | sobre la cabeza |
| 20 | Dumbbell shoulder press | PT-03 | mancuernas, de pie | 1 | sobre la cabeza |
| 21 | Machine shoulder press | PT-03 | máquina, sentado | 1 | |
| 22 | Dumbbell lateral raise | PT-11 | mancuernas, lateral (vista frontal) | 1 | |
| 23 | Dumbbell front raise | PT-11 | mancuernas, frontal | 1 | |
| 24 | Face pull | PT-18 | polea alta, cuerda | 1b | |
| 25 | Reverse pec deck | PT-18 | máquina, sentado | 1b | |
| 26 | Barbell curl | PT-09 | barra, de pie | 1 | |
| 27 | Dumbbell curl | PT-09 | mancuernas, de pie | 1 | |
| 28 | Hammer curl | PT-09 | mancuernas, agarre neutro | 1 | |
| 29 | Preacher curl | PT-09 | barra Z, banco predicador | 1 | |
| 30 | Cable curl | PT-09 | polea baja, de pie | 1 | |
| 31 | Skull crusher | PT-10 | barra Z, tumbado | 1 | barra sobre la cara |
| 32 | Cable rope pushdown | PT-10 | polea alta, cuerda, de pie | 1 | |
| 33 | Overhead dumbbell triceps extension | PT-10 | mancuerna, sobre la cabeza | 1 | sobre la cabeza |
| 34 | Close-grip bench press | PT-01 | barra, agarre cerrado | 1 | barra sobre el cuerpo |
| 35 | Barbell back squat | PT-07 | barra en la espalda, rack | 1 | barra sobre el cuerpo |
| 36 | Goblet squat | PT-07 | mancuerna al pecho | 1 | |
| 37 | Smith machine squat | PT-07 | máquina Smith | 1 | barra sobre el cuerpo |
| 38 | Bulgarian split squat | PT-08 | mancuernas, pie trasero en banco | 1 | |
| 39 | Leg press | PT-19 | máquina, sentado | 1b | |
| 40 | Hack squat | PT-07 | máquina hack, espalda apoyada | 1 | |
| 41 | Leg extension | PT-20 | máquina, sentado | 1b | |
| 42 | Lying leg curl | PT-21 | máquina, tumbado | 1b | |
| 43 | Seated leg curl | PT-21 | máquina, sentado | 1b | |
| 44 | Romanian deadlift | PT-06 | barra desde arriba, piernas casi rectas | 1 | bisagra pesada |
| 45 | Dumbbell lunge | PT-08 | mancuernas, paso al frente y vuelta | 1 | |
| 46 | Walking lunge | PT-08 | mancuernas, pasos alternados en el lugar | 1 | |
| 47 | Barbell hip thrust | PT-22 | barra, espalda en banco | 1b | barra sobre el cuerpo |
| 48 | Glute bridge | PT-22 | peso corporal, suelo | 1b | |
| 49 | Standing calf raise | PT-23 | máquina, de pie | 1b | |
| 50 | Seated calf raise | PT-23 | máquina, sentado | 1b | |
| 51 | Machine hip abduction | PT-24 | máquina, sentado (vista frontal) | 1b | |
| 52 | Plank | PT-25 | peso corporal, antebrazos | 1b | |
| 53 | Side plank | PT-25 | peso corporal, lateral | 1b | |
| 54 | Crunch | PT-12 | peso corporal, suelo | 1 | |
| 55 | Cable crunch | PT-12 | polea alta, de rodillas | 1 | |
| 56 | Hanging leg raise | PT-26 | barra de dominadas, colgado | 1b | |
| 57 | Russian twist | PT-27 | peso corporal, sentado | 1b | |
| 58 | Kettlebell swing | PT-06 | kettlebell, balístico | 1 | balístico |
| 59 | Treadmill run | - | Fuera de alcance (cardio) | - | |
| 60 | Stationary bike | - | Fuera de alcance (cardio) | - | |

## Supuestos, riesgos y dependencias

### Supuestos

- Las cifras de plantillas (27, 34), de ejercicios cubiertos (37, 58, unos 230) y de pesos (3 KB, 25 KB, 150 KB) son propuestas de `pm` hechas a mano sobre el CSV, ajustables con el piloto de P-44 y con la comprobación CA-126.
- La figura base y el equipo se dibujan una vez y las plantillas los reutilizan; sin eso, 1 a 3 KB por animación no es alcanzable.
- Una máquina se dibuja de forma genérica por familia (prensa, jalón, press, curl), sin copiar el diseño de ninguna marca.
- Un ejercicio unilateral (un lado, una pierna) muestra un lado y la descripción dice que se alterna; lo ajusta `ux`.
- El esfuerzo de dibujar y validar una plantilla no está medido: la investigación lo estima en 1 a 3 h por ejercicio sin respaldo (S8). No hay fechas prometidas hasta el piloto.
- Esta feature no cambia el esquema de PostgreSQL, la API ni la versión de Dexie (a confirmar por `arquitecto`).

### Riesgos

| Riesgo | Mitigación |
|---|---|
| **Calidad biomecánica:** una figura estilizada con un ángulo o recorrido equivocado puede enseñar mal un ejercicio; el equipo no tiene entrenador certificado y los consejos solo cubren el núcleo | Tabla de referencia de ángulos por plantilla (CA-113); aprobación del usuario por plantilla con vista previa de todas las variantes (CA-125); plantillas de riesgo alto solo con aceptación escrita o revisión de una persona con formación (P-42); aviso visible en la pestaña «Ejecución» (CA-114); si el consejo y la animación se contradicen, se corrige la animación o se retira la plantilla (CA-130) |
| La animación de un ejercicio fuera del núcleo no tiene consejos que la respalden | Descripción propia obligatoria (CA-117); la fase 2 no publica una variante sin descripción |
| Parecido involuntario con animaciones ajenas, aunque no se hayan consultado | Registro de procedencia con su límite de garantía, como el del mapa (CA-128); figura deliberadamente simple; revisión de `reviewer` y `legal` |
| Una obra hecha por un agente puede no tener protección y su declaración de IA debe ser veraz | CA-129; `legal` con revisión humana (NF-29) |
| El esfuerzo de 34 plantillas con un solo agente de diseño es un cuello de botella y no está medido | Piloto de 3 plantillas (P-44); entrega por plantilla (CA-131); orden por número de ejercicios cubiertos; tope de 34 (CA-132) |
| 60 fps en un móvil de gama media y 1 a 3 KB por animación pueden chocar si la figura es compleja | NF-25 y NF-26 se miden en el piloto; si no se cumplen, se simplifica la figura antes de producir el resto |
| El resaltado se desincroniza del mapa si cambia la tabla de regiones | Una sola tabla y comprobación automática (CA-116); NF-24 de la ficha |
| La regla `isDemoEligible` del ADR 0015 no excluye `Child's pose`, `Cat-cow`, `Deep squat hold` ni `Band shoulder dislocate` | Lista de exclusión explícita en los datos de esta feature; `arquitecto` ajusta la regla |
| Mezclar estilos (figura propia y poses de terceros) en la misma lista | Un ejercicio muestra una sola fuente (CA-124) |
| Los usuarios novatos toman la figura como «el único modo correcto» | Descripción y aviso (CA-114, CA-117); `redactor-ux` lo dice en lenguaje simple |

### Dependencias

- Usuario: ✅requisitos, respuestas P-40 a P-47, ✅estilo del piloto, ✅plantilla de cada plantilla y la aceptación de riesgo de las plantillas de riesgo alto.
- `arquitecto`: ADR nuevo que revisa el ADR 0015 (modelo de datos de plantillas y variantes, convivencia con poses y clips, regla de elegibles, precache); ✅arquitectura. Propondrá si el cambio es estructural grande (nueva capa de datos y reproductor); la decisión de subir esfuerzo es del usuario.
- `ux`: figura base, equipo, tabla de referencia de ángulos, plantillas, vistas previas, resaltado y estados.
- `redactor-ux`: descripciones por plantilla y variante, aviso, créditos, textos de Ajustes si cambian.
- `frontend`: reproductor y resaltado dentro de la hoja; `backend` si el contrato de datos va en `packages/shared` (lo fija el ADR).
- `legal`: dictamen complementario (declaración de IA, términos §7 y §11, riesgo de las plantillas); revisión humana.
- `qa`, `accesibilidad`, `reviewer`, `documentador` (NOTICE, glosario, Créditos, guía).
- `investigador`: opcional, solo para fuentes abiertas de rangos articulares por movimiento (no para ver animaciones de otras apps). Pendiente de que el usuario lo pida.
- No participan: `dba` (sin migración), `mobile`, `datos-ia`, `seguridad` (no hay entradas externas ni red; `reviewer` la revisa en lo básico) ni `integraciones` (sin fuentes externas: EJ-2b queda en pausa).

## Orden sugerido de implementación

| # | Parte | Agente |
|---|---|---|
| 1 | Aprobar este documento y responder P-40 a P-47 | Usuario (`scrum` registra) |
| 2 | ADR que revisa el 0015 y ✅arquitectura | `arquitecto` |
| 3 | Dictamen complementario, en paralelo con 2 | `legal` |
| 4 | Figura base, equipo base y piloto de 3 plantillas (PT-01, PT-07, PT-09), con descripciones; ✅estilo | `ux`, `redactor-ux` |
| 5 | Datos, comprobaciones (CA-122, CA-126) y reproductor con resaltado | `backend` o `frontend` según el ADR |
| 6 | Resto de la fase 1 (PT-02 a PT-06, PT-08, PT-10 a PT-12), una tanda por vez con ✅plantilla | `ux`, `redactor-ux` |
| 7 | Pruebas, rendimiento (NF-26) y E2E sin red; accesibilidad y revisión por tanda | `qa`, `accesibilidad`, `reviewer` |
| 8 | Créditos, procedencia, NOTICE y glosario | `documentador` |
| 9 | Fase 1b y fase 2, repitiendo 6 a 8 | `ux` y siguientes |

## Glosario

- **Plantilla (PT):** definición de un patrón de movimiento por poses clave y articulaciones; de ella salen las animaciones de varios ejercicios.
- **Variante:** ajuste de una plantilla por equipo, agarre, postura o lado.
- **Pose clave:** posición de la figura (ángulo de cada articulación) entre las que se interpola el movimiento.
- **Figura base:** muñeco estilizado compartido por todas las plantillas.
- **Animación propia:** la que sale de esta feature; distinta de las poses y clips de terceros del ADR 0015.
- **✅plantilla / ✅estilo:** aprobaciones del usuario, por plantilla y del estilo del piloto; no las deduce nadie de archivos.
- **Elegible:** ejercicio de musculatura (264 de 285), según el ADR 0015.

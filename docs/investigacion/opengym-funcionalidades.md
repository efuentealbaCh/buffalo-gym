# Inventario de openGym y funciones candidatas

- Fecha de consulta (todas las fuentes): 2026-12-05
- Fuente principal: https://github.com/DuarteSantos8/openGym (AGPL-3.0), clon de solo lectura, commit `97f0c91`, `frontend/package.json` versión 1.4.6
- Decisión que informa: qué heredar, descartar o añadir en Buffalo Gym. La decide `pm`; este documento no fija alcance ni prioridad.

## Resumen

- openGym ya cubre casi todo lo que hace un registro de gimnasio: planes, sesión guiada, progresión automática, estadísticas, importación, sincronización y PWA offline. También coach con IA, MCP, entrenadores, biblioteca comunitaria y apps de reloj.
- La sobrecarga progresiva sugerida **ya existe** (reglas de progresión por rutina o ejercicio). Como función nueva solo quedan variantes, por ejemplo autorregulación por esfuerzo.
- Comparar entre dos amigos **no está resuelto**: la única comparación hallada exige al menos 3 personas, es anónima y pasa por el Coach. "Amigos en el mismo servidor" figura en el roadmap sin fecha.
- Varias funciones dependen de las apps nativas (relojes, widgets, salud, aviso al llegar al gimnasio) y no se trasladan tal cual a una PWA.
- La licencia de las animaciones es distinta de la del código y condiciona cualquier versión propia (revisar con legal).

Confianza: **alta** en que openGym declara estas funciones; **media** en que se comportan así (no se ejecutó la app y se leyó sobre todo documentación y parte del código); **media-baja** en las ausencias y en la evidencia externa.

## Hechos

Las rutas son relativas a la raíz del repo de openGym. Las descripciones son paráfrasis.

### Plataformas, datos y operación

| Función | Cómo funciona | Evidencia |
|---|---|---|
| Plataformas | Web y PWA contra servidor propio; apps iPhone/iPad y Android (Capacitor), solas en el teléfono o emparejadas a un servidor; demo en navegador | `README.md`, `docs/MOBILE.md`, `docs/ARCHITECTURE.md` |
| Variantes Android | APK en tres tamaños según calidad de animación, variante sin permiso de internet; Google Play en prueba cerrada según README y FAQ | `README.md`, `docs/FAQ.md`, `CHANGELOG.md` (v1.4.5) |
| Relojes | Apple Watch, Wear OS (beta), Garmin; app para Zepp OS (Amazfit). El teléfono dirige la sesión y el reloj la sigue | `docs/FAQ.md`, `docs/GARMIN.md`, `docs/WEAR_OS.md`, `docs/ZEPP_OS.md`, `watch-zepp/` |
| Widgets y atajos (nativo) | Widgets, Live Activity o notificación con registro de series, atajos de voz | `CHANGELOG.md` (v1.4.5), `docs/MOBILE.md` |
| Offline / PWA | El service worker guarda el shell de la app (red primero, caché tras 3 s sin respuesta); medios en caché aparte con límite de 150 MB o 3000 archivos; el estado vive en `localStorage`; nunca cachea `/api`. Aviso visible al trabajar sin red | `frontend/public/sw.js`, `frontend/public/manifest.json`, `README.md` |
| Modo invitado | Sin cuenta, datos solo en ese navegador; se puede desactivar | `docs/FAQ.md`, `docs/SELF_HOSTING.md` §2 y §4 |
| Sincronización | Documento por perfil con revisión; ante conflicto se fusiona campo a campo y los borrados se conservan | `README.md` ("How sync works"), `docs/WATCH_SYNC.md` |
| Autoalojamiento | Docker Compose (nginx + API Node, datos en JSON en `./data`); imágenes amd64/arm64; guías para HTTPS, NAS, subruta, Kubernetes, Helm y Nix | `README.md`, `docs/SELF_HOSTING*.md`, `docs/ARCHITECTURE.md` |
| Requisito HTTPS | Las passkeys exigen HTTPS (salvo `localhost`); en LAN sin HTTPS quedan invitado o contraseña. El push web también necesita HTTPS | `docs/SELF_HOSTING.md` §2 y §7 |
| Autenticación | Passkeys por defecto; contraseña y OIDC opcionales; emparejado de dispositivos con código o QR | `README.md`, `docs/SELF_HOSTING.md` §4 |
| Multiusuario | Perfiles con datos aislados; registro abierto por defecto, invitaciones opcionales; panel de administración y registro de actividad | `docs/SELF_HOSTING.md` §4, `README.md` |
| Entrenadores y gimnasios | Opcional (`TRAINERS=on`). El miembro elige por categoría si el entrenador ve, sugiere o cambia; hay comentarios, bandeja y deshacer | `docs/TRAINERS.md` |
| Biblioteca comunitaria | Opcional (`LIBRARY=on`): compartir ejercicios, planes y otros elementos en el servidor, con consentimiento y moderación; además un catálogo público de rutinas | `docs/SELF_HOSTING.md`, `docs/ROUTINES_LIBRARY.md`, `routines/README.md` |
| Respaldo y exportación | JSON (opcional ZIP con medios), CSV, copias automáticas en la app de teléfono, WebDAV | `docs/DATA_IMPORTS.md`, `docs/WEBDAV_BACKUP.md` |
| Notificaciones | Fin de descanso, recordatorio del día, aviso opcional por entreno saltado, recordatorios de mediciones | `docs/SELF_HOSTING.md` §7, `CHANGELOG.md` (v1.4.5) |
| Idiomas | 26 declarados, español incluido | `README.md`, `frontend/src/locales/es.js` |

### Planificación y entrenamiento

| Función | Cómo funciona | Evidencia |
|---|---|---|
| Rutinas y semana | Rutina por día de la semana, mover una sesión sin tocar el plan, o rotación A/B/C sin días fijos; carpetas, archivo, favoritas | `README.md`, `ROADMAP.md`, `CHANGELOG.md` (v1.4.6) |
| Planes de inicio y programas | Planes predefinidos editables (incluidos sin gimnasio); programas de varias semanas con objetivos en %1RM o RPE y descargas | `README.md`, `ROADMAP.md` (v1.4.4), `frontend/src/views/Programmes.jsx` |
| Compartir planes | Archivo, PDF imprimible o enlace; importar nunca sobrescribe las rutinas propias; pesos y nombre del remitente solo si se activan | `docs/DATA_IMPORTS.md`, `docs/MOBILE.md` ("Routine links") |
| Sesión guiada | La rutina del día prellena pesos, temporizador de descanso, detección de récords; vistas de tarjetas, lista o foco | `README.md`, `frontend/src/views/FocusView.jsx` |
| Registro por serie | Peso y reps, RIR/RPE opcional, calentamiento, drop, rest-pause, cluster, al fallo, tempo, por lado, notas, fotos o video | `README.md`, `CHANGELOG.md` |
| Otras modalidades | Tiempo, distancia, cardio, bandas, superseries, circuitos, AMRAP, EMOM, intervalos | `README.md`, `CHANGELOG.md` (v1.4.5) |
| Progresión sugerida | Reglas por rutina o ejercicio (lineal, Greyskull, doble, triple, por tiempo, ondulante, descansos decrecientes, escaleras); explica cada objetivo; fallar reps no sube carga y el estancamiento dispara descarga | `README.md`, `CHANGELOG.md` (v1.4.5), `frontend/src/lib/` |
| Descargas | Cada N semanas o sugeridas por caída de rendimiento; reducen series | `CHANGELOG.md` (v1.4.5), `docs/dev/DELOAD_WEEKS.md` |
| Equipamiento por gimnasio | Discos, barras, mancuernas y pilas por local; cálculo de discos; números y notas por gimnasio; ejercicio de reemplazo si la máquina está ocupada | `README.md`, `CHANGELOG.md` |
| Armar sesión | Se eligen músculos y 20/40/60 minutos; propone ejercicios según equipo y recuperación | `CHANGELOG.md` (v1.4.5), `frontend/src/views/Muscles.jsx` |
| Edición y carga manual | Editar sesiones guardadas, registrar pasadas (también escritas como texto, una línea por ejercicio) | `README.md`, `CHANGELOG.md` (v1.4.6) |
| Cierre automático | Pregunta tras un rato inactivo y termina la sesión olvidada sin descartar series | `CHANGELOG.md` (v1.4.5) |

### Ejercicios, cuerpo y progreso

| Función | Cómo funciona | Evidencia |
|---|---|---|
| Catálogo | 5.632 ejercicios con animación, descripción y pasos; editable por pull request | `ROADMAP.md` (v1.4.0), `README.md`, `catalogue/` |
| Navegar y filtrar | Búsqueda ordenada con tolerancia a errores, abreviaturas, plurales y similares; chips por parte del cuerpo; filtros múltiples por tipo (12 categorías) y equipo; filtro por el equipo del gimnasio activo; favoritos arriba; mejor peso en la fila; vista lista o tarjetas | `frontend/src/views/Library.jsx`, `frontend/src/lib/exercises.js`, `ROADMAP.md` (v1.4.0) |
| Explorar por músculo | Mapa corporal; combina músculos y grupos (por defecto todos a la vez), conteo por músculo, filtros de equipo y búsqueda | `frontend/src/components/MuscleExplorer.jsx` |
| Ejercicios propios | Con foto, GIF o video (se quita la ubicación antes de subir); foto propia sobre ejercicios incluidos; alias; escaleras de habilidad | `README.md`, `CHANGELOG.md` |
| Mapa muscular de progreso | README declara tres modos: volumen, recuperación y sin entrenar. La tarjeta actual del código tiene pestañas de series (contra rango objetivo, con chips de no entrenados), fatiga (con horas de recuperación) y fuerza | `README.md`; `frontend/src/views/Stats.jsx` (`MusclesCard`) |
| Récords | Se marcan en la serie: mayor peso, más reps con ese peso, mejor 1RM estimado, mayor serie; indica cuán cerca se está; tabla de récords de 1 a 12 reps | `CHANGELOG.md` (v1.4.5) |
| Progreso | 1RM estimado con curva (siete fórmulas y una combinada), balance estructural, niveles de fuerza según peso corporal, mapa de calor anual, volumen acumulado, resúmenes semanal, mensual y anual | `README.md`, `frontend/src/lib/onerm.js`, `CHANGELOG.md` |
| Peso corporal | Gráfico contra meta, ritmo semanal, rango opcional bajar/subir/mantener; varias lecturas por día; confirmación si difiere más de 15% | `README.md`, `docs/DATA_IMPORTS.md`, `CHANGELOG.md` (v1.4.6) |
| Mediciones y fotos | Medidas corporales con campos propios, presión y pulso; fotos de progreso con comparación | `CHANGELOG.md`, `frontend/src/views/Measurements.jsx`, `ProgressPhotos.jsx` |
| Bienestar | Chequeo diario (sueño, energía, dolor, estrés), sugerencia de sesión más ligera, diario de notas, sesiones de recuperación, actividades deportivas | `CHANGELOG.md` (v1.4.5) |
| Motivación | Racha con excusas por enfermedad o viaje, retos mensuales, niveles e insignias, compartir como imagen | `docs/MODULES.md`, `CHANGELOG.md` |
| Herramientas | %1RM, carga por RPE, DOTS/Wilks/IPF GL, BMI, FFMI, grasa corporal, ritmo | `CHANGELOG.md` (v1.4.5) |
| Módulos | Áreas enteras activables o no; ocultar no borra datos | `docs/MODULES.md` |

### Importación, check-in, integraciones e IA

| Función | Cómo funciona | Evidencia |
|---|---|---|
| Strong, Hevy, FitNotes | CSV detectado automáticamente; empareja nombres y crea ejercicios propios para lo no reconocido; no toca días que ya tienen sesión; resumen previo con elección por ejercicio y rango de fechas | `docs/DATA_IMPORTS.md`, `frontend/src/lib/import-csv.js` |
| Hevy por API | Requiere Hevy Pro; trae entrenos, rutinas y pesajes; la clave no se guarda | `docs/DATA_IMPORTS.md` |
| Otras importaciones | Anneal, Gravl, Liftosaur, Liftoff, StrongLifts, Fitbod, JEFIT, CSV genérico, peso desde Apple Health, actividades de Strava, medidas de Strong | `docs/DATA_IMPORTS.md`, `frontend/src/lib/import-apps.js` |
| Check-in QR / código de barras | Guarda solo el valor y el tipo del código y lo redibuja; alta por cámara o foto, y tecleado como último recurso; varias tarjetas. Barras: Code 128, Code 39, EAN-13, EAN-8, UPC-A. Funciona en app y PWA | `frontend/src/views/CheckIn.jsx`, `NOTICE.md`, `CHANGELOG.md` |
| NFC y llegada al gimnasio | Pegatinas NFC para iniciar, check-in o abrir ejercicio (en web, solo Chrome Android). El aviso por ubicación es de las apps. No clona tarjetas de acceso | `docs/MOBILE.md`, `README.md` |
| MCP | 12 herramientas de lectura (rutinas, sesión prevista, semana, entrenos, peso, medidas, 1RM, músculos, programas, búsqueda) y 4 de escritura (registrar entreno; crear, editar y borrar rutina). Local por stdio o contenedor HTTPS opcional | `mcp/README.md`, `docs/MCP_REMOTE.md`, `CHANGELOG.md` |
| Tokens de API | Permisos por categoría, caducidad y revocación; nunca incluyen fotos ni tarjetas de check-in | `docs/API_TOKENS.md` |
| Coach IA | Opcional y apagado por defecto; con clave propia o modelo local; crea y revisa planes, responde; cada cambio requiere aprobación | `docs/AI_COACH.md`, `api/coach/` |
| Comparación en la instancia | Dentro del Coach: la activa el administrador y cada persona; medianas y posición propia, sin nombres; no muestra nada hasta que compartan 3 personas | `docs/AI_COACH.md` ("Comparing with others") |
| Otras integraciones | Apple Health, Health Connect, Strava, webhooks firmados (inicio, fin, récord, pesaje), feed de calendario, openNutrition | `docs/INTEGRATIONS.md`, `docs/CALENDAR.md` |

### Roadmap declarado (no son funciones actuales)

Resto del motor de progresión (oleadas 5/3/1, generador de calentamiento, autorregulación por RPE), fusionar ejercicios, recuperación de cuenta, objetivos por ejercicio, amigos en el mismo servidor, y migración a base de datos (anunciada como la ruptura de compatibilidad). Evidencia: `ROADMAP.md` ("After v1.4.6", "Later: database storage"). El propio changelog muestra que algo parecido a parte de la lista ya salió (p. ej. rampa de calentamiento propia, v1.4.6).

### Licencia

- Código: AGPL-3.0; si se ofrece una versión modificada como servicio en red, hay que ofrecer su fuente (`README.md`, "License"; `LICENSE`).
- Animaciones e imágenes: fuera de la AGPL (Gym visual). `NOTICE.md` dice que un fork no comercial puede conservar sin modificar los medios de 180 px con el aviso; el aviso del titular citado en el mismo archivo restringe su uso a openGym y niega derechos a apps independientes. Además prohíbe usarlos para alimentar sistemas de IA. **Revisar con legal.**
- Texto de ejercicios: parte AGPL y parte MIT (ExerciseDB); geometría del mapa corporal MIT (`NOTICE.md`).

### Contradicciones entre fuentes

- Versión: `CHANGELOG.md` fecha v1.4.6 el 2026-11-30 y el clon tiene tag y paquete 1.4.6; `README.md` y `ROADMAP.md` aún la dan como planificada para diciembre, y la consulta a la página de GitHub devolvió 1.4.5 como última.
- Mapa muscular: ver la fila correspondiente.
- `mcp/README.md`: su sección de roadmap presenta el transporte HTTP como pendiente, mientras `CHANGELOG.md` (v1.4.5) lo da por entregado.

### Evidencia externa

| ID | Hallazgo | Fuente | Calidad |
|---|---|---|---|
| EX-1 | Hevy ofrece feed con me gusta y comentarios, comparación entre usuarios (incluido cara a cara por ejercicio) y rankings entre amigos | [Hevy, Social Features](https://www.hevyapp.com/features/social-features/) | Primaria del competidor, leída |
| EX-2 | Detalle de la comparación de Hevy: periodos, volumen, récords en ejercicios comunes | [Hevy Help, comparar con amigos](https://help.hevyapp.com/hc/en-us/articles/38223346135191-How-to-Compare-Your-Progress-With-Friends-on-Hevy) | Solo resumen del buscador (403 al abrir) |
| EX-3 | ACSM 2026 (revisión de revisiones): fuerza favorecida por cargas altas (80% 1RM o más), hipertrofia por 10 o más series semanales; la constancia pesa más que la complejidad. No se obtuvo su guía específica de progresión | [ACSM, actualización 2026](https://acsm.org/resistance-training-guidelines-update-2026/) | Solo resumen del buscador (403 al abrir) |
| EX-4 | Según un resumen de una revisión de 20 estudios longitudinales (c. 2016), el apoyo social ayuda a sostener el ejercicio según su tipo; el apoyo negativo y la presión pueden perjudicar; resultados mixtos sobre quién lo da | [Cornell, Exercise and social support](https://evidencebasedliving.human.cornell.edu/blog/exercise-and-social-support-what-we-know) | Secundaria, leída; sin fecha visible |
| EX-5 | WebKit puede desalojar datos de un origen (cuota, presión de espacio o inactividad); el modo persistente protege y se pide con `StorageManager.persist()`, y abrirse como app en pantalla de inicio influye en que se conceda | [WebKit, Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/) | Primaria, leída |

## Funciones nuevas candidatas (sin priorizar)

"No hallada" significa que no apareció en la documentación leída ni en búsquedas puntuales del código; no es prueba de ausencia. Hipótesis de uso: 1 o 2 personas. El orden no indica preferencia.

| ID | Requisito candidato | Qué hay hoy en openGym | Razón / evidencia | Comprobación observable |
|---|---|---|---|---|
| RC-01 | Comparar cara a cara con un amigo (récords, volumen, constancia en ejercicios comunes) | Solo medianas anónimas desde 3 personas, vía Coach | `docs/AI_COACH.md`: con 2 no muestra nada; EX-1, EX-2; roadmap menciona amigos | Con 2 perfiles que aceptan, cada uno ve ambos valores por ejercicio común |
| RC-02 | Comparación relativa justa (según peso corporal o como % de mejora propia) | DOTS, Wilks y niveles de fuerza, individuales | Herramientas existentes (`CHANGELOG.md` v1.4.5) sin vista entre dos | Se muestran valor absoluto y relativo, y se puede ocultar el peso corporal |
| RC-03 | Ver el entreno del amigo y reaccionar o comentar | Comentarios solo de entrenador a miembro; compartir rutina o sesión por enlace | `docs/TRAINERS.md`, `docs/MOBILE.md`; EX-1 | Un comentario de A en una sesión de B llega a B sin modificar sus datos |
| RC-04 | Reto o meta compartida entre dos (cooperativa o competitiva) | Retos mensuales y rachas individuales; no hallado compartido | `docs/MODULES.md`; EX-4 (la presión puede perjudicar, convendría que sea opcional) | Ambos ven el avance conjunto y cualquiera puede salir |
| RC-05 | Control por categoría de lo que ve el amigo, revocable, sin roles de entrenador | Permisos por categoría solo para entrenadores y gimnasios | `docs/TRAINERS.md`. **Revisar con legal** (datos personales y de salud) | Al revocar, la siguiente consulta del amigo ya no muestra el dato |
| RC-06 | Coordinar cuándo entrenar juntos (ver días planificados del otro, avisar que voy) | Calendario por usuario; webhook de inicio de sesión | `docs/CALENDAR.md`, `docs/INTEGRATIONS.md`; EX-4 (apoyo práctico) | A ve los días que B decidió compartir |
| RC-07 | Sesión en pareja: dos personas alternan series y cada una guarda en su historial | No hallado (las superseries son de una persona) | Búsqueda sin resultados en `frontend/src`; supuesto S-3 | Una sesión conjunta produce dos registros separados y correctos |
| RC-08 | Sugerencia de carga autorregulada por RIR/RPE, aceptable o rechazable | Progresión por reglas ya existe; autorregulación por RPE pendiente (#120) | `ROADMAP.md`; EX-3 no resuelve la regla concreta | Con igual peso y reps pero distinto RIR, la sugerencia difiere y explica por qué |
| RC-09 | Proponer ajuste de series semanales cuando un músculo queda bajo o sobre su rango | Muestra rangos; arma sesión suelta; cambios al plan vía Coach | `frontend/src/views/Stats.jsx`; EX-3 (volumen semanal) | Con un músculo bajo rango, ofrece un cambio concreto sin aplicarlo solo y sin requerir IA |
| RC-10 | Objetivo por ejercicio (peso o reps, fecha) con avance | Meta de peso corporal; objetivos por ejercicio en roadmap | `ROADMAP.md` | Se define un objetivo y se ve cuánto falta |
| RC-11 | Ajustar la rutina de hoy a un tiempo disponible | Constructor por músculos con 20/40/60 min; no hallado recorte de la rutina planificada | `CHANGELOG.md` (v1.4.5); supuesto S-4 | Al indicar 30 min, propone qué recortar y la progresión no se distorsiona |
| RC-12 | Resguardo de datos en PWA: pedir almacenamiento persistente y avisar si no hay copia o sincronización reciente | Copia automática en app de teléfono y WebDAV; no hallado `storage.persist` en `frontend/src` | EX-5; `docs/DATA_IMPORTS.md` | Pasados N días sin copia ni sincronización aparece un aviso |
| RC-13 | Registro de molestias por zona o ejercicio que sugiera alternativas | Dolor muscular en chequeo diario, notas, día lesionado, memoria del Coach | `CHANGELOG.md` (v1.4.5); supuesto S-5 | Una molestia activa hace visible una alternativa al abrir el ejercicio afectado |

Alternativa existente a considerar antes de RC-01, RC-03 y RC-05: con `TRAINERS=on`, un administrador puede habilitar a alguien como entrenador libre y el otro le comparte datos; en teoría puede hacerse en ambos sentidos (`docs/TRAINERS.md`). No es comparación entre pares y no se probó.

## Supuestos

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S-1 | Las funciones documentadas se comportan como se describen | Levantar openGym en local o usar la demo y recorrer cada fila relevante |
| S-2 | El usuario y su amigo quieren compararse, no solo compartir rutinas | Entrevista breve (guion abajo) |
| S-3 | Entrenan juntos presencialmente al menos a veces | Entrevista |
| S-4 | La falta de tiempo interrumpe sesiones | Entrevista; revisar historial importado |
| S-5 | Las molestias físicas afectan la elección de ejercicios | Entrevista |
| S-6 | El teléfono principal puede instalar la PWA con lo necesario (cámara, push, offline) | Prueba en los teléfonos reales de ambos |
| S-7 | Las funciones nativas (reloj, salud, widgets, aviso por ubicación) no estarán en una PWA pura | `arquitecto` verifica capacidades web por plataforma |

## Preguntas abiertas

Cada una con el valor por defecto usado aquí.

1. ¿"Versión propia" es fork de openGym o reimplementación? Por defecto: sin decidir; se documenta la licencia y no se copia nada.
2. ¿Uso estrictamente no comercial? Por defecto: sí.
3. ¿El amigo compartirá el mismo servidor? Por defecto: sí, un servidor y dos perfiles.
4. ¿Qué teléfonos (iOS o Android) y se usa reloj? Por defecto: desconocido; se asume solo PWA, sin reloj.
5. ¿Hay historial en Strong, Hevy, FitNotes u openGym que migrar? Por defecto: desconocido.

## Preguntas sin respuesta

- Qué funciones usa de verdad la gente de openGym: no hay datos de uso (el proyecto declara no tener telemetría) y no se revisaron issues ni Discord.
- Rendimiento y estabilidad reales de la PWA en iOS y Android: no probados.
- Comportamiento actual del desalojo de almacenamiento en la última versión de iOS para apps en pantalla de inicio: EX-5 no menciona el plazo de 7 días.
- Si las animaciones pueden usarse en Buffalo Gym: requiere `legal` y posiblemente consultar a Gym visual.
- No se revisaron a fondo `api/`, la apertura de la mayoría de `views/` ni `catalogue/`.

## Guion de entrevista (usuario y amigo, por separado)

1. Cuéntame tu última sesión de gimnasio, de la llegada a la salida. ¿Qué anotaste y dónde?
2. ¿Cómo decides hoy qué peso usar?
3. ¿Cuándo fue la última vez que cambiaste o abandonaste una sesión? ¿Qué pasó?
4. ¿Qué sabes del entrenamiento del otro y cómo te enteras?
5. ¿Qué preferirías que el otro no viera?
6. ¿Qué dejaste de usar en otras apps de registro y por qué?

Síntesis: anotar cada respuesta como hecho observado (conducta pasada) u opinión; vincularla a un RC; considerar señal la conducta reciente concreta, y conflicto cualquier desacuerdo entre ambos (en especial en RC-01 a RC-05).

## Siguiente paso recomendado

1. Probar la demo o una instancia local con los dos teléfonos y marcar filas útiles, sobrantes y no confirmadas (S-1, S-6).
2. Entrevista corta con el guion.
3. `legal`: licencia AGPL, medios y datos compartidos entre dos personas.
4. `pm`: decidir alcance con este inventario y los candidatos.

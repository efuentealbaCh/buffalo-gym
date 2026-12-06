# Catálogo de funciones de apps fitness (más allá del gimnasio)

- Fecha de consulta (todas las fuentes): 2026-12-06
- Decisión que informa: qué funciones evaluar para añadir a la PWA Buffalo Gym después del MVP. La decide `pm`; este documento no fija alcance ni prioridad.
- Contexto asumido: PWA, unos 10 usuarios, hosting gratuito, Android e iPhone, sin app nativa, uso no comercial, Chile.
- Ya cubierto en: [funciones de openGym](opengym-funcionalidades.md) (RC-01 a RC-13) y [requisitos del MVP](../requisitos/buffalo-gym-mvp.md) (Must/Should/Could/Won't, RP-01 a RP-08, fuera de alcance). Aquí se marca «Ya considerado» y no se vuelve a evaluar.

## Resumen

- Se listan 124 funciones en 15 categorías (varias se repiten entre categorías, por ejemplo CL-01 y FZ-05). Unas 30 ya figuran en el MVP o en la investigación previa (marcadas «Ya considerado»); otras tantas lo están en parte; el resto es nuevo para el proyecto.
- Lo que una PWA hace bien en ambos sistemas: registro manual de cualquier actividad, calculadoras, temporizadores, rachas, metas, resúmenes, compartir como imagen, exportar e importar archivos, pantalla siempre encendida, badge en el ícono y voz sintetizada.
- Lo que una PWA no hace en iPhone: Web Bluetooth (pulsómetro, sensores), Web NFC, vibración, sincronización en segundo plano. HealthKit y Health Connect son APIs nativas: no se hallaron vías web directas. En Android sí funcionan Web Bluetooth y Web NFC (Chrome).
- Push en iPhone solo con la PWA instalada en pantalla de inicio (iOS 16.4 o superior). Los recordatorios programados exigen algo que corra a la hora indicada, lo que choca con un servidor gratuito que se duerme (NF-10 del MVP): validar con `arquitecto`.
- Lo más pesado en contenido (clases en video, yoga guiado, base de alimentos) cuesta licencias o horas de redacción; con 10 usuarios y sin presupuesto, rinde menos que las herramientas pequeñas y la constancia.
- Datos de salud más sensibles: sueño, FC, presión, molestias, dieta detallada, fotos del cuerpo y ubicación/rutas. Todo lo marcado M o A pasa por `legal`.

Confianza: **media**. Alta en los límites de plataforma (fuentes primarias o tabla de compatibilidad actualizada 13-10-2026); media en las funciones de apps (fichas de tienda y páginas del fabricante, no se probaron las apps); baja en los precios y en lo que es gratis o de pago (cambia, y varias fuentes son blogs de comparación).

## Cómo leer las tablas

- **Cx** (complejidad, para el equipo actual): S = pocos días, sin datos nuevos de servidor o con tabla simple; M = una pantalla o módulo propio, modelo de datos nuevo o contenido a redactar; L = varios módulos, contenido grande, terceros o infraestructura nueva.
- **PWA (A / i)**: Android / iPhone. Sí = APIs web estándar en ambos; Parc. = con límites (se indican); No = requiere app nativa o la plataforma no lo ofrece.
- **Salud**: B = datos de uso (entrenos, preferencias); M = datos corporales básicos o hábitos (peso, medidas, comida, edad); A = salud o muy íntimo (sueño, FC, presión, dolor, fotos del cuerpo, ubicación). M y A: revisar con `legal` (Leyes 19.628 y 21.719, ver NF-12 del MVP).
- **Encaje (10 usuarios, sin presupuesto)**: Alto = sirve a todos, sin costo de contenido ni infraestructura; Medio = útil con trabajo moderado o dependiente de datos; Bajo = costo de contenido, licencias o infraestructura desproporcionado.
- **Estado**: «Ya considerado (ref)» = está en el MVP o en la investigación; «Parcial» = algo cubierto; «Nuevo».
- Todas las funciones de la columna «Dónde existe» indican la fuente; «sin fuente propia» significa práctica común que no se verificó en una app concreta.

## Hechos

### Límites de la plataforma web (Android / iPhone)

| ID | Hecho | Fuente |
|---|---|---|
| H-01 | Web Push en iPhone solo en PWA añadida a pantalla de inicio, desde iOS 16.4; el permiso se pide tras un gesto del usuario. Otros navegadores en iOS no sustituyen este camino | [WebKit, Web Push para iOS][webkit-push] |
| H-02 | Declarative Web Push (sin service worker) desde iOS 18.4, solo PWA instalada | [firt.dev][firt] |
| H-03 | Web Bluetooth: Safari/iOS no lo soporta (3.2 a 26.5 en caniuse); Chrome Android sí. WebKit lo lista como «no considerado». Existen navegadores o extensiones de terceros que lo emulan | [caniuse][caniuse-bt] |
| H-04 | Web NFC no soportado en iOS | [firt.dev][firt] |
| H-05 | Background Sync y Periodic Background Sync no soportados en iOS; Vibration API no soportada en iOS | [firt.dev][firt] |
| H-06 | Wake Lock: iOS 16.4 en pestañas y 18.4 en PWA instalada. Un comentario en un bug de WebKit contradice esto, sin resolver | [firt.dev][firt], [WebKit bug 254545][wk-wake] |
| H-07 | Badging en PWA instalada desde iOS 16.4; Web Share desde iOS 12.1 (Web Share 2.0 desde 15.0); síntesis de voz desde iOS 7; sensores de movimiento con permiso desde iOS 13 | [firt.dev][firt] |
| H-08 | iOS: sin aviso de instalación (`beforeinstallprompt`); sin acceso público al sistema de archivos (sí el privado del origen); bloqueo de orientación parcial | [firt.dev][firt] |
| H-09 | WebKit puede desalojar datos locales; el almacenamiento persistente protege y se pide con `StorageManager.persist()` | [WebKit, política de almacenamiento][webkit-storage] (ya en RC-12) |
| H-10 | Health Connect (Android) es una API de Jetpack para apps nativas, con permisos por tipo de dato. No se halló una API web de Health Connect ni de HealthKit; el patrón documentado en foros y guías es app nativa más servidor | [Android Developers Blog][hc], [permisos Health Connect][hc-perm], [foro Apple][apple-forum] |
| H-11 | openGym ya hace en PWA, y es dato de su documentación: escaneo de QR/barras por cámara, importación de peso desde Apple Health y de actividades de Strava mediante archivos o API, feed de calendario | [inventario openGym](opengym-funcionalidades.md) |

### Contradicciones entre fuentes

- Strava, segmentos: una fuente dice que los segmentos son gratis y solo los rankings son de pago; otra dice que son exclusivos de la suscripción. Ver [Wareable][strava-w] y [Trusted Reviews][strava-tr]. Verificar en la página oficial de precios antes de usar este dato.
- Garmin, Training Readiness: el manual de Garmin lista seis entradas (sueño, tiempo de recuperación, estado de VFC, carga aguda, historial de sueño y de estrés) y no Body Battery; un blog dice que sí la usa. Se toma el manual ([Garmin][garmin-tr]).
- MyFitnessPal, escáner de barras en la versión de pago desde 2024: solo lo afirman blogs de comparación sin fuente oficial ([ejemplo][mfp-cmp]); Cronometer lo declara gratis en móvil ([blog de Cronometer][cron-blog]), pero otra reseña lo da como parte de Gold. Sin confirmar.
- Wake Lock en PWA de iOS: ver H-06.

## Catálogo por categoría

### 1. Fuerza (complementos al registro base)

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| FZ-01 | Calculadora de discos por barra (con discos disponibles del gimnasio) | [FitNotes 2][fitnotes], [Gym Log][gymlog], openGym | S | Sí / Sí | B | Alto | Parcial (RP-01 equipamiento; la calculadora no figura) |
| FZ-02 | Generador de calentamiento hasta el peso de trabajo | [Gym Log][gymlog], [Platepusher][platepusher]; roadmap de openGym | S | Sí / Sí | B | Alto | Nuevo |
| FZ-03 | Tipos de serie: calentamiento, drop, al fallo, rest-pause, tempo, por lado | [Hevy][hevy-track], openGym | S | Sí / Sí | B | Alto | Parcial (calentamiento en CA-20) |
| FZ-04 | Superseries, circuitos, AMRAP y EMOM | [Hevy][hevy-guide] (superseries), openGym | M | Sí / Sí | B | Medio | Ya considerado (Could: superseries) |
| FZ-05 | 1RM estimado y carga como %1RM | openGym (siete fórmulas) | S | Sí / Sí | B | Alto | Nuevo |
| FZ-06 | RIR/RPE por serie y carga autorregulada | openGym | M | Sí / Sí | B | Medio | Ya considerado (RC-08, Could) |
| FZ-07 | Progresión sugerida (doble progresión, descargas) | openGym | M | Sí / Sí | B | Alto | Ya considerado (Should) |
| FZ-08 | Programas de varias semanas (objetivos en %1RM o RPE, semanas de descarga) | openGym, [Nike Training Club][ntc] (planes de 4 a 6 semanas, según Nike) | L | Sí / Sí | B | Medio | Nuevo |
| FZ-09 | Sesión generada según equipo, recuperación y tiempo | [Fitbod][fitbod] (según equipo y nivel), openGym (20/40/60 min) | L | Sí / Sí | B | Bajo | Parcial (RC-11 y RC-09, Could) |
| FZ-10 | Mapa de recuperación por músculo («qué tan fresco está») | [Fitbod][fitbod-tr] (pestaña Recuperación), openGym | M | Sí / Sí | B | Medio | Ya considerado (Could: mapa muscular) |
| FZ-11 | Sustituir un ejercicio si la máquina está ocupada | Reseñas de [Fitbod][fitbod-tr]; openGym | M | Sí / Sí | B | Medio | Nuevo |
| FZ-12 | Récords y volumen acumulado | openGym | S | Sí / Sí | B | Alto | Ya considerado (Must: récords; volumen en RC-09) |
| FZ-13 | Notas, ajustes de máquina, favoritos y alias | openGym | S | Sí / Sí | B | Alto | Ya considerado (RP-02 a RP-04) |
| FZ-14 | Fotos o video propios en las series (técnica) | openGym | M | Parc. / Parc. (captura por archivo; peso del almacenamiento) | M | Bajo | Ya considerado (RP-07 Could; P-12 no) |

### 2. Cardio, running, ciclismo y natación

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| CR-01 | Registro manual de una actividad (tipo, fecha, duración, distancia, esfuerzo) | [Apple Fitness][applefit] (entrenos personalizados), openGym | S | Sí / Sí | B | Alto | Parcial (tipo «distancia y tiempo», CA-20) |
| CR-02 | Ritmo, velocidad y conversión tiempo-distancia | openGym (ritmo) | S | Sí / Sí | B | Alto | Nuevo |
| CR-03 | Grabación en vivo con GPS y mapa | [Strava][strava-w] (grabar y subir; mapas, rutas) | L | Parc. / Parc. (solo con la pantalla encendida; no verificado el comportamiento en segundo plano; teselas de mapa con licencia o costo) | A (ubicación) | Bajo | Ya considerado (fuera de alcance: cardio con GPS) |
| CR-04 | Importar GPX, TCX o FIT de otro dispositivo | openGym (actividades de Strava); sin fuente propia para GPX | M | Sí / Sí (subida de archivos) | A (rutas) | Medio | Nuevo |
| CR-05 | Temporizador de intervalos (HIIT, tabata, EMOM) | [Down Dog HIIT][dd-hiit], [NTC][ntc], openGym | M | Parc. / Parc. (sin sonido ni vibración garantizados con pantalla bloqueada; vibración no existe en iPhone, H-05) | B | Medio | Nuevo |
| CR-06 | Pulsómetro por Bluetooth en vivo | Sin fuente propia de app web; hardware BLE estándar | L | Sí (Chrome) / No (H-03) | A (FC) | Bajo | Nuevo |
| CR-07 | Zonas de FC y FC máxima (calculadora) | Sin fuente propia; [Garmin][garmin-tr] usa FC en sus métricas | S | Sí / Sí | M | Medio | Nuevo |
| CR-08 | Pasos y podómetro | Sin fuente propia. Sensores de movimiento con permiso en iOS desde 13 (H-07); sin ejecución en segundo plano (H-05) | M | Parc. / Parc. | M | Bajo | Nuevo |
| CR-09 | Carga de entrenamiento y «actividad recomendada hoy» | [Gentler Streak][gentler] (Activity Path), [Apple Fitness][applefit] (training load), [Garmin][garmin-tr] (Training Readiness) | L | Parc. / Parc. (sin datos de reloj; sería un cálculo propio con duración por esfuerzo, supuesto) | A | Bajo | Nuevo |
| CR-10 | Segmentos, rankings y mapa de calor personal | [Strava][strava-w] (parte de pago, ver contradicciones) | L | Parc. / Parc. | A (ubicación) | Bajo | Nuevo |
| CR-11 | Natación: piscina con largos, estilo y tiempo, a mano | Sin fuente propia (relojes lo miden solos; no se consultó) | S | Sí / Sí | B | Medio | Nuevo |
| CR-12 | Ciclismo: potencia y cadencia por sensores BLE | Sin fuente propia | L | Sí (Chrome) / No (H-03) | M | Bajo | Nuevo |
| CR-13 | Planes de entrenamiento para correr (5 km, 10 km) | [Strava][strava-w] (planes, de pago), [NTC][ntc] | L | Sí / Sí | B | Bajo | Nuevo |

### 3. Deportes y clases

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| DP-01 | Registro de actividades deportivas genéricas (fútbol, pádel, escalada, baile) con duración y esfuerzo | openGym (actividades deportivas), [Apple Fitness][applefit] | S | Sí / Sí | B | Alto | Nuevo |
| DP-02 | Clases guiadas en video o audio (200+ entrenos gratuitos, 5 a 50 min) | [NTC][ntc] (según Nike), [Apple Fitness+][applefit] (de pago) | L | Parc. / Parc. (reproducción sí; el costo está en producir o licenciar el contenido) | B | Bajo | Nuevo |
| DP-03 | Entrenos sin equipo por duración y foco, con contenido propio | [NTC][ntc] | M | Sí / Sí | B | Medio | Parcial (rutinas de inicio, Should) |
| DP-04 | Entreno diario sugerido según nivel y objetivo | [NTC][ntc] (plan diario según nivel y objetivo, según Nike) | L | Sí / Sí | M | Bajo | Nuevo |
| DP-05 | Biblioteca compartida de rutinas del grupo | openGym (biblioteca comunitaria) | M | Sí / Sí | B | Medio | Fuera de alcance (MVP: biblioteca comunitaria) |

### 4. Movilidad, yoga y estiramientos

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| MV-01 | Rutinas de movilidad o estiramientos propias, con temporizador por postura | [NTC][ntc] (movilidad, yoga), [Down Dog][dd] | M | Sí / Sí | B | Alto | Nuevo |
| MV-02 | Calentamiento y enfriamiento sugeridos según los músculos de la sesión | Sin fuente propia | M | Sí / Sí | B | Medio | Nuevo |
| MV-03 | Sesión de yoga generada (duración, nivel, foco; gustar o descartar posturas) | [Down Dog][dd] | L | Sí / Sí | B | Bajo | Nuevo |
| MV-04 | Guía por voz durante la rutina (síntesis de voz del dispositivo) | Sin fuente propia en apps; iOS soporta síntesis de voz desde 7 (H-07) | M | Sí / Sí (con la pantalla encendida) | B | Medio | Nuevo |
| MV-05 | Respiración o meditación con temporizador | [Apple Fitness+][applefit] (meditación) | M | Sí / Sí | B | Medio | Nuevo |
| MV-06 | Registro de pruebas de flexibilidad o rango de movimiento | Sin fuente propia | S | Sí / Sí | M | Bajo | Nuevo |

### 5. Nutrición e hidratación

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| NU-01 | Contador de agua (toque rápido, meta diaria) | [Cronometer][cron-water] (agua como objetivo nutricional, widget) | S | Sí / Sí | B | Alto | Nuevo (fuera de alcance: nutrición) |
| NU-02 | Registro rápido de calorías o proteína del día, sin base de alimentos | Sin fuente propia (versión recortada de NU-03) | S | Sí / Sí | M | Alto | Nuevo |
| NU-03 | Diario de comidas con base de alimentos, calorías y macros | [Cronometer][cron-blog], MyFitnessPal | L | Sí / Sí (la base de datos y su licencia son el problema) | M a A | Bajo | Nuevo |
| NU-04 | Escáner de código de barras de alimentos | [Cronometer][cron-blog] (móvil), MyFitnessPal ([ver contradicciones][mfp-cmp]); openGym lee códigos por cámara | L | Parc. / Parc. (lectura por cámara demostrada en openGym; no se verificó el soporte de cada navegador) | M | Bajo | Nuevo |
| NU-05 | Micronutrientes y vitaminas | [Cronometer][cron-blog] (más de 84 nutrientes según una reseña, sin verificar) | L | Sí / Sí | M a A | Bajo | Nuevo |
| NU-06 | Temporizador de ayuno intermitente | [Cronometer][cron-fast] (Gold, de pago) | S | Sí / Sí (con recordatorio solo por push, ver 13) | A | Medio | Nuevo |
| NU-07 | Calculadora de gasto calórico y macros objetivo | openGym (herramientas); sin fuente propia para TDEE | S | Sí / Sí | M | Medio | Nuevo |
| NU-08 | Importar alimentos desde base abierta | openGym (openNutrition) | M | Sí / Sí | M | Bajo | Nuevo |

### 6. Sueño y recuperación

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| SR-01 | Chequeo diario subjetivo (sueño, energía, dolor, estrés) | openGym | S | Sí / Sí | A | Medio | Parcial (RC-13: molestias, Could) |
| SR-02 | Registro manual de horas de sueño | Sin fuente propia | S | Sí / Sí | A | Medio | Nuevo |
| SR-03 | Sueño, VFC o Body Battery automáticos | [Garmin][garmin-tr] (Training Readiness, VFC); requiere reloj | L | No / No (H-10: dependen de reloj y app nativa) | A | Bajo | Nuevo (fuera de alcance: relojes, salud) |
| SR-04 | Sesión más ligera sugerida según el chequeo | openGym, [Gentler Streak][gentler] (Go Gentler) | M | Sí / Sí | A | Medio | Nuevo |
| SR-05 | Días de descanso, enfermedad, lesión o viaje que no rompen la racha | [Gentler Streak][gentler], openGym | S | Sí / Sí | M (enfermedad o lesión) | Alto | Parcial (RP-08, Could) |
| SR-06 | Semana de descarga sugerida por caída de rendimiento | openGym | M | Sí / Sí | B | Medio | Nuevo |
| SR-07 | FC en reposo y presión registradas a mano | openGym (presión y pulso) | S | Sí / Sí | A | Bajo | Nuevo |

### 7. Medidas corporales

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| MC-01 | Peso corporal con gráfico y meta | [FitNotes 2][fitnotes] (Body Tracker), openGym | S | Sí / Sí | M | Alto | Ya considerado (Should, P-19) |
| MC-02 | Medidas (cintura, brazo, pecho, etc.) | [FitNotes 2][fitnotes], openGym | S | Sí / Sí | M | Medio | Ya considerado (Could) |
| MC-03 | Fotos de progreso con comparación lado a lado | openGym | M | Parc. / Parc. (captura por archivo; cuota de almacenamiento, H-09) | A | Bajo | Ya considerado (Could; P-12 dice que no) |
| MC-04 | Grasa corporal, IMC y masa libre de grasa (calculadoras) | openGym | S | Sí / Sí | M | Medio | Nuevo |
| MC-05 | Ritmo semanal de cambio y confirmación de lecturas atípicas | openGym | S | Sí / Sí | M | Medio | Nuevo |
| MC-06 | Niveles de fuerza según peso corporal | openGym | S | Sí / Sí | M | Medio | Ya considerado (RC-02, depende de P-19) |

### 8. Hábitos, metas y constancia

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| HB-01 | Meta semanal de entrenos (por ejemplo 3 por semana) con avance | [Apple Fitness][applefit] (metas), [Streaks][streaks] (frecuencia a elección) | S | Sí / Sí | B | Alto | Parcial (RP-08, Could) |
| HB-02 | Racha flexible: descanso cuenta, «regla de los 2 días» | [Streaks][streaks], [Gentler Streak][gentler] | S | Sí / Sí | B | Alto | Parcial (RP-08: «sin rachas que castiguen») |
| HB-03 | Mapa de calor anual de constancia | openGym | S | Sí / Sí | B | Alto | Nuevo |
| HB-04 | Resúmenes semanal, mensual y anual | openGym | M | Sí / Sí | B | Alto | Parcial (RP-08, resumen semanal) |
| HB-05 | Hábitos diarios genéricos (estirar, agua, caminar) con cuadrícula | [Streaks][streaks] (cuadrícula de colores, estadísticas) | M | Sí / Sí | B | Medio | Nuevo |
| HB-06 | Objetivo por ejercicio con fecha y avance | openGym (roadmap) | S | Sí / Sí | B | Alto | Ya considerado (RC-10, Could) |
| HB-07 | Retos mensuales personales | openGym | S | Sí / Sí | B | Medio | Nuevo |
| HB-08 | Planificación semanal por día o rotación A/B | openGym | M | Sí / Sí | B | Alto | Ya considerado (Should) |
| HB-09 | Diario de notas del día | openGym | S | Sí / Sí | M | Medio | Nuevo |

### 9. Social y comparación

Con 10 usuarios, lo social funciona mejor que con 2, pero depende de RC-05 (control de lo que ve cada uno) y de `legal`.

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| SO-01 | Comparar con un amigo (récords, volumen, constancia) | [Hevy][hevy-social] | M | Sí / Sí | M | Alto | Ya considerado (RC-01, Should) |
| SO-02 | Ranking entre amigos | [Hevy][hevy-social] | M | Sí / Sí | M | Alto | Parcial (RC-01) |
| SO-03 | Feed con reacciones y comentarios | [Hevy][hevy-social], [Strava][strava-w] (kudos, gratis según Wareable) | M | Sí / Sí | M | Medio | Ya considerado (RC-03, Could) |
| SO-04 | Grupos o clubes del gimnasio | [Strava][strava-w] (clubes) | M | Sí / Sí | M | Medio | Nuevo (fuera de alcance: más de 2 cuentas) |
| SO-05 | Retos entre usuarios | [Strava][strava-w] (challenges), openGym | M | Sí / Sí | M | Medio | Ya considerado (RC-04, Could) |
| SO-06 | Compartir un resumen como imagen o enlace (hoja de compartir) | openGym (imagen), Web Share (H-07) | S | Sí / Sí | B | Alto | Nuevo |
| SO-07 | Compartir una rutina por enlace o PDF | openGym | M | Sí / Sí | B | Alto | Nuevo |
| SO-08 | Ubicación en vivo con contactos de confianza | [Strava Beacon][strava-w] | L | Parc. / Parc. | A | Bajo | Nuevo |
| SO-09 | Control de visibilidad por categoría | openGym (solo con entrenadores) | M | Sí / Sí | A | Alto | Ya considerado (RC-05, Should) |
| SO-10 | Coordinar y entrenar en pareja | openGym | L | Sí / Sí | B | Bajo | Ya considerado (RC-06, RC-07: Won't) |

### 10. Gamificación

La evidencia (EX-4 de [openGym](opengym-funcionalidades.md)) dice que el apoyo social ayuda y la presión puede perjudicar; las mecánicas de castigo se anotan pero no se recomiendan sin validar.

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| GM-01 | Insignias y logros (primer récord, 10 sesiones) | openGym, [Apple Fitness][applefit] (premios) | M | Sí / Sí | B | Alto | Nuevo |
| GM-02 | Niveles y puntos de experiencia | [Habitica][habitica], openGym | M | Sí / Sí | B | Medio | Nuevo |
| GM-03 | Recompensas propias («me compro algo si cumplo X») | [Habitica][habitica] (recompensas con oro) | S | Sí / Sí | B | Medio | Nuevo |
| GM-04 | Penalización por fallar (puntos de vida, daño al grupo) | [Habitica][habitica] | M | Sí / Sí | B | Bajo | Nuevo; **no recomendado** sin validar (contradice «sin rachas que castiguen» de RP-08) |
| GM-05 | Mascota o bisonte que evoluciona con la constancia | Idea derivada de la marca (P-23); sin app de referencia consultada | M | Sí / Sí | B | Medio | Nuevo |
| GM-06 | Celebración al lograr un récord | openGym | S | Sí / Sí | B | Alto | Parcial (CA-35: se señala el récord) |
| GM-07 | Eventos o temporadas (mes de movilidad) | [Strava][strava-w] (retos mensuales) | M | Sí / Sí | B | Medio | Nuevo |

### 11. Calculadoras y herramientas

Todas funcionan sin servidor ni datos guardados (se pueden usar sin conexión).

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| CL-01 | 1RM y %1RM, carga por RPE | openGym | S | Sí / Sí | B | Alto | Nuevo (ver FZ-05) |
| CL-02 | Discos de la barra | [FitNotes 2][fitnotes] | S | Sí / Sí | B | Alto | Nuevo (ver FZ-01) |
| CL-03 | IMC, FFMI y grasa corporal | openGym | S | Sí / Sí | M | Medio | Nuevo (ver MC-04) |
| CL-04 | Ritmo y tiempos de carrera | openGym | S | Sí / Sí | B | Medio | Nuevo (ver CR-02) |
| CL-05 | Calorías y macros objetivo | openGym; sin fuente propia | S | Sí / Sí | M | Medio | Nuevo (ver NU-07) |
| CL-06 | DOTS, Wilks, IPF GL | openGym | S | Sí / Sí | M | Bajo | Nuevo (de nicho) |
| CL-07 | Temporizadores sueltos (cuenta atrás, cronómetro, tabata) | Común en [Down Dog HIIT][dd-hiit], [Hevy][hevy-guide] (descanso) | S | Parc. / Parc. (ver CR-05) | B | Alto | Parcial (CA-24, solo descanso) |
| CL-08 | Pantalla encendida durante la sesión | Soportado en iOS 18.4 como PWA (H-06) | S | Sí / Sí (iOS 18.4 o superior en PWA) | B | Alto | Nuevo |
| CL-09 | Badge con un contador en el ícono | Soportado como PWA instalada en iOS (H-07) | S | Sí / Sí | B | Medio | Nuevo |
| CL-10 | Voz que dicta los pasos de la sesión | H-07 | M | Sí / Sí | B | Medio | Nuevo (ver MV-04) |

### 12. Integraciones con salud y wearables

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| IN-01 | Escribir o leer en Apple Health | [Hevy][hevy-appstore] (exporta entrenos a Apple Health, app nativa) | L | No / No (H-10) | A | Bajo | Ya considerado (fuera de alcance) |
| IN-02 | Leer o escribir en Health Connect | API de Android nativo ([Android Developers][hc]) | L | No / No (H-10) | A | Bajo | Ya considerado (fuera de alcance) |
| IN-03 | Importar peso o actividades desde el archivo exportado de Apple Health o Strava | openGym (importación por archivo) | M | Sí / Sí | A | Medio | Ya considerado (importación CSV, Could) |
| IN-04 | Conexión con Strava por API | openGym | M | Sí / Sí | A | Bajo | Ya considerado (fuera de alcance: Strava); condiciones de la API no consultadas |
| IN-05 | Sensores BLE (FC, potencia, cadencia) | Sin fuente propia de app web | L | Sí (Chrome) / No (H-03) | A | Bajo | Nuevo |
| IN-06 | Relojes (Apple Watch, Wear OS, Garmin) | openGym (apps nativas) | L | No / No | A | Bajo | Ya considerado (fuera de alcance) |
| IN-07 | Calendario externo (feed ICS) | openGym | M | Sí / Sí | B | Medio | Nuevo |
| IN-08 | NFC o QR para iniciar sesión o registrarse en el gimnasio | openGym (NFC solo Chrome Android, QR por cámara) | M | Parc. / Parc. (NFC no en iPhone, H-04) | B | Bajo | Ya considerado (fuera de alcance) |
| IN-09 | Webhooks o API para terceros | openGym | L | Sí / Sí | M | Bajo | Ya considerado (fuera de alcance) |

### 13. Notificaciones

El MVP excluye push, correo y ubicación; estas entradas son para después.

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| NT-01 | Aviso de fin de descanso | openGym | M | Parc. / Parc. (iOS solo PWA instalada, H-01; con la app en segundo plano no está garantizado) | B | Medio | Ya considerado (CA-25: sin garantía en MVP) |
| NT-02 | Recordatorio de entreno del día | openGym | M | Sí / Parc. (necesita algo que corra a la hora; con un servidor que duerme, depende de un disparador externo) | B | Medio | Nuevo |
| NT-03 | Recordatorio de pesaje, agua o medidas | openGym | M | Sí / Parc. (igual que NT-02) | M | Medio | Nuevo |
| NT-04 | Aviso opcional si te saltaste un entreno | openGym | M | Sí / Parc. | B | Bajo | Nuevo; la presión puede perjudicar (EX-4) |
| NT-05 | Push sin service worker (Declarative Web Push) | iOS 18.4 o superior ([firt.dev][firt]) | M | No aplica / Sí | B | Medio | Nuevo |
| NT-06 | Vibración o háptica al terminar un descanso | Vibration API: no en iOS (H-05) | S | Sí / No | B | Bajo | Nuevo |
| NT-07 | Resumen semanal por correo | Sin fuente propia | M | Sí / Sí | B | Bajo | Ya considerado (fuera de alcance: correo) |

### 14. Exportar e importar

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| EX-01 | Exportar JSON y CSV | openGym | S | Sí / Sí | M | Alto | Ya considerado (CA-36, Must) |
| EX-02 | Importar CSV de Strong, Hevy o FitNotes | openGym | M | Sí / Sí | B | Medio | Ya considerado (Could; P-17 no) |
| EX-03 | PDF imprimible de una rutina | openGym | M | Sí / Sí | B | Medio | Nuevo |
| EX-04 | Respaldo automático a la nube del usuario (WebDAV) | openGym | M | Sí / Parc. (en iPhone depende de que la app esté abierta; sin sincronización en segundo plano, H-05) | M | Bajo | Nuevo |
| EX-05 | Aviso de que no hay copia reciente y almacenamiento persistente | WebKit (H-09), openGym | S | Sí / Sí | B | Alto | Ya considerado (RC-12, Must) |
| EX-06 | Escribir un archivo de copia directamente en el teléfono | No disponible en iOS (H-08); en Android no se verificó | S | Parc. / No | B | Bajo | Nuevo |

### 15. Accesibilidad y unidades (kg/lb)

| ID | Función | Dónde existe | Cx | PWA (A / i) | Salud | Encaje | Estado |
|---|---|---|---|---|---|---|---|
| AC-01 | Alternar kg y lb (y cm/pulgadas, km/millas) en toda la app | Práctica común en apps de pesas; sin fuente propia consultada | M | Sí / Sí | B | Medio | Ya considerado (Won't: solo kg) |
| AC-02 | Saltos de carga configurables (1,25; 2,5; 5 kg) y peso de la barra | [FitNotes 2][fitnotes] (varias barras), openGym | S | Sí / Sí | B | Alto | Nuevo |
| AC-03 | Tema oscuro y tamaño de letra ajustable | Sin fuente propia | S | Sí / Sí | B | Alto | Parcial (NF-07: WCAG 2.2 AA) |
| AC-04 | Reducir movimiento y animaciones | Sin fuente propia | S | Sí / Sí | B | Alto | Parcial (NF-07) |
| AC-05 | Gráficos con alternativa en tabla y descripción para lector de pantalla | Sin fuente propia | S | Sí / Sí | B | Alto | Parcial (NF-07) |
| AC-06 | Botones grandes para usar con una mano o con guantes | Sin fuente propia | S | Sí / Sí | B | Alto | Ya considerado (NF-06: 44 px) |
| AC-07 | Coma decimal, formato dd-mm-aaaa, semana desde lunes | — | S | Sí / Sí | B | Alto | Ya considerado (NF-05) |

## Propuesta de agrupación en paquetes (sin decidir alcance)

Los paquetes son una forma de agrupar para decidir; no están priorizados ni fijan orden. Cada función conserva su ID.

| Paquete | Qué reúne | Depende de | Notas para decidir |
|---|---|---|---|
| **Esencial de gimnasio** | FZ-01, FZ-02, FZ-03, FZ-05, FZ-11, CL-01, CL-02, CL-07, CL-08, AC-02, AC-03 a AC-05, EX-03 | MVP | Todo cabe en S o M, sin datos sensibles y funciona sin conexión. Es el que menos riesgo trae |
| **Constancia** | HB-01 a HB-05, HB-07, SR-05, GM-01, GM-03, GM-06, CL-09 | Historial del MVP | Bajo costo, riesgo medio de «presión» si es mal diseñado (EX-4); rachas flexibles. Retirar GM-04 salvo evidencia |
| **Avisos** | NT-01 a NT-03, NT-05, NT-06, CL-09 | `arquitecto` (programar envíos con servidor gratuito, ADR 0003) | Android es más simple que iPhone (instalación obligatoria, H-01). Transversal a otros paquetes |
| **Cardio ligero** | CR-01, CR-02, CR-05, CR-07, CR-11, DP-01, CL-04 | MVP (tipo de registro distancia/tiempo) | Sin GPS en vivo ni BLE; actividad a mano. CR-04 (importar GPX) es opcional y trae datos de ubicación |
| **Movilidad y calentamiento** | MV-01, MV-02, MV-04, MV-05, FZ-02 | Contenido propio (redactor) | Barato en infraestructura; el costo es el contenido y las imágenes |
| **Nutrición ligera** | NU-01, NU-02, NU-06, NU-07, CL-05 | `legal` | Sin base de alimentos, sin escáner ni micronutrientes (NU-03, NU-04, NU-05 quedan fuera del paquete). El ayuno (NU-06) es dato de salud |
| **Cuerpo y bienestar** | MC-01 a MC-06, SR-01, SR-02, SR-04, SR-06, SR-07, CL-03 | `legal` (obligatorio) | Concentra los datos M y A. MC-03 fotos tiene el costo de almacenamiento y de sensibilidad más alto |
| **Social del grupo** | SO-01 a SO-07, SO-09, GM-02, GM-07 | RC-05 (visibilidad), `legal`, tope de cuentas | Con 10 personas tiene sentido; SO-08 queda aparte (ubicación) |
| **Datos y portabilidad** | EX-02, EX-04, IN-03, IN-07, AC-01, FZ-14, MC-03 | MVP | AC-01 es el cambio más transversal (unidades en toda la base) |
| **No viables hoy en PWA** (solo para referencia) | IN-01, IN-02, IN-06, SR-03, CR-06 y IN-05 en iPhone, CR-12, NT-06 en iPhone, EX-06 en iPhone, CR-03 si debe grabar en segundo plano | App nativa | Cuenta con límites del sistema (H-03 a H-05, H-10) o con costo desproporcionado |
| **Costo de contenido alto** | DP-02, DP-04, MV-03, NU-03 a NU-05, CR-09, CR-10, CR-13, FZ-08, FZ-09 | Contenido o terceros | Rinden poco con 10 usuarios y sin presupuesto |

## Supuestos

| ID | Supuesto | Cómo validarlo |
|---|---|---|
| S-01 | El proyecto pasa de 2 a unos 10 usuarios, lo que contradice el tope de 2 cuentas (P-05 del MVP) y el modelo de ADR 0005 | Confirmar con el usuario; `arquitecto` revisa límites del hosting gratuito |
| S-02 | Los usuarios son adultos que entrenan en gimnasio y quizá hacen otro deporte; no se sabe qué quieren | Entrevista corta o encuesta (guion abajo) |
| S-03 | Push en Android funciona con Chrome y PWA instalada | No se consultó fuente específica de Android; probar en un teléfono real |
| S-04 | Un servidor gratuito que se duerme no puede lanzar recordatorios a la hora indicada sin un disparador externo | `arquitecto`: revisar ADR 0003 y probar un cron gratuito |
| S-05 | La geolocalización en una PWA no sigue grabando con la pantalla apagada, sobre todo en iPhone | Prueba en teléfonos reales; no hallado documentado |
| S-06 | Una carga de entrenamiento calculada con duración por esfuerzo percibido es suficiente sin reloj | `datos-ia` o fuente deportiva; sin evidencia aquí |
| S-07 | La lectura de código de barras por cámara funciona en las PWA de ambos sistemas | Probar con la cámara de cada teléfono; openGym lo hace, pero no se probó |
| S-08 | Los precios y qué es de pago en Strava, MyFitnessPal, Cronometer y Garmin cambian y varias fuentes son blogs | Mirar las páginas oficiales antes de citarlos |
| S-09 | Los datos de sueño, fotos, presión, FC, dieta y ubicación son datos de salud o muy íntimos bajo la normativa chilena | `legal` (siempre con revisión humana) |

## Preguntas abiertas

Cada una con el valor por defecto usado aquí.

1. ¿Cuántas cuentas habrá? Por defecto: unas 10 (pedido del usuario), aunque el MVP dice tope 2; se anotó como S-01.
2. ¿Qué es más importante: gimnasio, cardio, constancia o nutrición? Por defecto: sin orden; el catálogo no prioriza.
3. ¿El resto del grupo usará iPhone o Android? Por defecto: ambos.
4. ¿Se acepta que la app avise solo si está instalada? Por defecto: sí.
5. ¿Los datos de salud (sueño, presión, fotos) son aceptables en el servidor? Por defecto: sin decidir; pasa a `legal`.

## Preguntas sin respuesta

- Qué funciones usaría de verdad el grupo: no hay datos de usuarios; el guion de abajo lo mide.
- Comportamiento real de la PWA de cada plataforma (GPS con pantalla apagada, sonido con pantalla bloqueada, cámara y códigos): no se probó ninguna.
- Funcionalidad exacta de Strong: no se obtuvo su página oficial; sus funciones se leen por apps similares y por la documentación de importación de openGym.
- Qué es gratis o de pago hoy en cada app (ver contradicciones).
- Cómo cambia el soporte web de iPhone con iOS 27 (septiembre de 2026): un blog de 2026 dice que no trajo novedades para PWA, sin verificar con Apple.
- Disponibilidad y condiciones de bases de alimentos abiertas, de teselas de mapa gratuitas y de la API de Strava: no se investigaron.
- Si una vía web a Apple Health o Health Connect (por ejemplo, vía Atajos de iOS o una app intermedia) es viable y aceptable: no se halló evidencia.

## Guion de entrevista (cada persona del grupo, por separado)

1. Cuéntame qué hiciste esta semana para moverte o entrenar, de lunes a domingo. ¿Qué anotaste y dónde?
2. ¿Qué otras actividades haces además del gimnasio y cómo las registras hoy?
3. ¿Qué dejaste de usar de otra app de entrenamiento o de comida, y por qué?
4. ¿Qué te hace saltarte un entreno? Cuéntame la última vez.
5. ¿Qué te gustaría saber de tu progreso que hoy no sabes?
6. ¿Qué de lo tuyo prefieres que nadie más del grupo vea?
7. ¿Qué te molesta que una app te avise o te diga?

Síntesis: anotar cada respuesta como conducta pasada (señal) u opinión; asociarla a un ID del catálogo; contar cuántas personas la mencionan sin que se les sugiera; tratar como conflicto lo que una persona quiere ver y otra no quiere compartir (SO y SR).

## Fuentes (consultadas el 2026-12-06)

La calidad se indica entre paréntesis. «Resumen» significa que solo se leyó el resumen del buscador, no la página.

- [WebKit, Web Push para iOS y iPadOS][webkit-push] (primaria, resumen)
- [iOS PWA Compatibility, Maximiliano Firtman][firt] (secundaria especializada, leída; actualizada el 13-10-2026)
- [caniuse, Web Bluetooth][caniuse-bt] (compatibilidad, resumen)
- [WebKit bug 254545, Wake Lock][wk-wake] (primaria, resumen)
- [WebKit, Updates to Storage Policy][webkit-storage] (primaria, ya leída en el inventario de openGym)
- [Android Developers Blog, Introducing Health Connect][hc] y [permisos][hc-perm] (primaria, resumen)
- [Foro de Apple, HealthKit y web][apple-forum] (primaria, resumen)
- [Hevy: registrar entrenos][hevy-track], [guía de funciones][hevy-guide], [funciones sociales][hevy-social], [ficha en App Store][hevy-appstore] (primaria del competidor, resumen)
- [FitNotes 2][fitnotes], [Gym Log][gymlog], [Platepusher][platepusher] (fichas de tienda, resumen)
- [Fitbod, App Store][fitbod] y [reseña de TechRadar][fitbod-tr] (ficha y secundaria, resumen)
- [Gentler Streak, App Store][gentler] (ficha, resumen)
- [Apple Fitness y Fitness+, App Store][applefit] (ficha, resumen)
- [Garmin, manual de Training Readiness][garmin-tr] (primaria, resumen)
- [Wareable, Strava Premium][strava-w] y [Trusted Reviews, Strava][strava-tr] (secundarias, resumen)
- [Cronometer, ayuno][cron-fast], [widgets y agua][cron-water], [blog sobre MyFitnessPal][cron-blog] (primaria del competidor, resumen); [comparación][mfp-cmp] (blog, resumen)
- [Nike Training Club][ntc] (primaria, marketing, resumen)
- [Down Dog][dd] y [Down Dog HIIT][dd-hiit] (primaria, resumen)
- [Streaks, App Store][streaks] (ficha, resumen)
- [Habitica Wiki][habitica] (comunidad, resumen)
- Internas: [inventario de openGym](opengym-funcionalidades.md), [requisitos del MVP](../requisitos/buffalo-gym-mvp.md)

## Siguiente paso recomendado

1. `pm`: elegir con este catálogo qué paquetes evaluar y en qué orden; resolver S-01 (tope de cuentas) antes.
2. Entrevista corta al grupo con el guion, para pasar de «útil en otras apps» a «útil aquí».
3. `legal`: revisar los paquetes «Cuerpo y bienestar», «Nutrición ligera» y «Social del grupo», y la ubicación (CR-03, CR-04, SO-08).
4. `arquitecto`: verificar S-03, S-04, S-05 y S-07 con prueba en teléfonos reales y revisar si el hosting gratuito soporta avisos programados.
5. Si `pm` lo pide, pasar los paquetes elegidos a «requisitos candidatos» con `traductor-requisitos` (no se hizo aquí).

[webkit-push]: https://webkit.org/?p=13878
[firt]: https://firt.dev/notes/pwa-ios/
[caniuse-bt]: https://caniuse.com/web-bluetooth
[wk-wake]: https://bugs.webkit.org/show_bug.cgi?id=254545
[webkit-storage]: https://webkit.org/blog/14403/updates-to-storage-policy/
[hc]: https://android-developers.googleblog.com/2022/05/introducing-health-connect.html
[hc-perm]: https://developer.android.com/health-and-fitness/health-connect/ui/permissions
[apple-forum]: https://developer.apple.com/forums/thread/668521
[hevy-track]: https://www.hevyapp.com/features/track-workouts/
[hevy-guide]: https://help.hevyapp.com/hc/en-us/articles/33106320824727-Everything-You-Need-to-Know-About-the-Hevy-App-2025-Features-Guide
[hevy-social]: https://www.hevyapp.com/features/social-features/
[hevy-appstore]: https://apps.apple.com/ph/app/id1458862350?l=en-gb
[fitnotes]: https://apps.apple.com/gh/app/id1538896016?l=en-gb
[gymlog]: https://apps.apple.com/app/id6783645092
[platepusher]: https://apps.apple.com/app/id6762568058
[fitbod]: https://apps.apple.com/au/app/id1041517543
[fitbod-tr]: https://www.techradar.com/health-fitness/fitbod-app-review
[gentler]: https://apps.apple.com/us/app/gentler-streak-workout-tracker/id1576857102
[applefit]: https://apps.apple.com/app/id1208224953
[garmin-tr]: https://www8.garmin.com/manuals/webhelp/GUID-31D23DBB-57C2-4DF7-A0C9-8D1A00AB4BE7/EN-US/GUID-C21BE0C8-A08E-4DA1-B6C6-2E0E2DDDB372.html
[strava-w]: https://www.wareable.com/sport/is-strava-premium-worth-it
[strava-tr]: https://www.trustedreviews.com/explainer/what-is-strava-4259841
[cron-fast]: https://support.cronometer.com/hc/en-us/articles/360036371551-Fasting
[cron-water]: https://support.cronometer.com/hc/en-us/articles/4407693442324-iOS-Home-Screen-Widgets
[cron-blog]: https://cronometer.com/blog/my-fitness-pal-to-cronometer/
[mfp-cmp]: https://www.promealplan.com/en/blog/cronometer-vs-myfitnesspal
[ntc]: https://www.nike.com/au/ntc-app
[dd]: https://www.downdogapp.com/
[dd-hiit]: https://hiit.downdogapp.com
[streaks]: https://apps.apple.com/ca/app/id963034692?l=en-ca
[habitica]: https://habitica.fandom.com/wiki/Habitica_Wiki

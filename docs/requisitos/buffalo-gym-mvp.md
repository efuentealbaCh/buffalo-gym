# Buffalo Gym: MVP

- Estado: Borrador
- Fecha: 2026-12-05
- Fuentes: [funciones de openGym](../investigacion/opengym-funcionalidades.md), [contenido de ejercicios](../investigacion/contenido-ejercicios.md), [stack y hosting](../investigacion/stack-y-hosting.md)

## Objetivo

Una PWA de gimnasio personal con un buen catálogo de ejercicios en español, donde cada persona arma sus rutinas y registra lo que entrena desde el teléfono, con o sin señal.

- Usuario afectado: el dueño (desarrollador, usa y administra) y, como mucho, un amigo que se registre.
- Versión propia inspirada en las funciones de openGym: no se copia su código (AGPL-3.0), sus textos de ejercicios o traducciones, ni los medios de Gym visual.
- Entrega: funciona en local; hosting gratuito (frontend, backend y base de datos separados) preparado y **sin desplegar**.

## Preguntas abiertas

Ninguna detiene el borrador: se sigue con la opción por defecto.

### Bloqueantes (responder en ✅requisitos)

| ID | Pregunta | Por defecto |
|---|---|---|
| P-01 | ¿De dónde sale el catálogo? (ver [Catálogo](#requisitos-del-catálogo-de-ejercicios)) | RepDB free (708), cargado sin publicar el dataset en el repo, **condicionado** a leer su licencia completa y a la prueba de 30 ejercicios. Si falla: contenido propio |
| P-02 | ¿El repositorio es o será público (hoy tiene licencia Apache-2.0)? | Sí, público |
| P-03 | ¿Comparar con el amigo entra en el MVP? | No; es lo primero después del MVP (Should) |
| P-04 | ¿Hay que registrar entrenamientos sin conexión? | Sí, es Must |
| P-05 | ¿Quién puede registrarse? | Solo el dueño y quien tenga una invitación suya; tope de 2 cuentas |

### No bloqueantes

| ID | Pregunta | Por defecto |
|---|---|---|
| P-06 | ¿Uso estrictamente no comercial, sin cobro ni tiendas? | Sí |
| P-07 | ¿Bastan imágenes fijas o es imprescindible la animación? | Bastan fijas |
| P-08 | ¿Cuántos ejercicios se necesitan? | Cientos: mínimo 300 |
| P-09 | ¿Hay presupuesto para comprar medios o datos? | No |
| P-10 | ¿Se aceptan ilustraciones generadas con IA? | Sí, con revisión visual de la lista núcleo |
| P-11 | ¿Se usará IA sobre el contenido (traducir, redactar, coach)? | Solo para redactar o traducir en la preparación del catálogo, si la licencia de la fuente lo permite; no hay coach en el MVP |
| P-12 | ¿Los usuarios suben fotos propias? | No; catálogo fijo |
| P-13 | ¿Registrar tarjeta en un proveedor de hosting es aceptable? | No |
| P-14 | ¿Habrá dominio propio? | No |
| P-15 | ¿Es aceptable esperar cerca de 1 minuto en el primer acceso al servidor? | Sí, si la app abre y registra sin esperar al servidor |
| P-16 | ¿Qué teléfonos usan y hay reloj? | Un Android y/o un iPhone; sin reloj |
| P-17 | ¿Hay historial en Strong, Hevy, FitNotes u openGym que migrar? | No; sin importación en el MVP |
| P-18 | ¿Se comparte un mismo servidor con dos perfiles? | Sí |
| P-19 | ¿Se registra peso corporal o medidas en el MVP? | No; peso corporal queda en Should, revisar con legal |
| P-20 | ¿El amigo quiere compararse, entrenan juntos, les corta el tiempo, hay molestias físicas? (supuestos S-2 a S-5 de la investigación) | Compararse: probablemente; el resto: sin evidencia, no se prioriza. Validar con el guion de entrevista |
| P-21 | ¿Cómo se recupera una contraseña olvidada, sin correo? | El dueño la restablece como tarea de administración |
| P-22 | ¿Unidades? | Solo kg |
| P-23 | ¿Nombre «Buffalo Gym» y animal bisonte (ver [logo](../marketing/marca/logo.md))? | Sí a ambos |

## Enfoque de alcance

| Enfoque | A favor | En contra |
|---|---|---|
| 1. Solo catálogo consultable | Mínimo trabajo; concentra en el contenido | No reemplaza una libreta: no registra nada |
| **2. Catálogo + rutinas + registro offline + historial (recomendado)** | Usable en el gimnasio desde el primer día; la comparación se apoya después en datos reales | El registro offline con sincronización es la parte más delicada |
| 3. Enfoque 2 + funciones entre amigos | Es la diferencia más clara frente a openGym (RC-01) | Más alcance, datos compartidos que requieren legal, y sin evidencia de que el amigo lo quiera |

Se recomienda el 2. Se pasaría al 3 si el usuario confirma que el amigo usará la app desde el inicio y quiere compararse.

## Priorización (MoSCoW)

- **Must:** es el MVP.
- **Should:** primera iteración después del MVP.
- **Could:** ideas futuras sin compromiso.
- **Won't:** fuera de alcance.

### Funciones base (heredadas como idea)

| Función | Prioridad |
|---|---|
| Catálogo con búsqueda, filtros y ficha | Must |
| Ejercicios propios (solo texto) | Must |
| Rutinas con ejercicios, series y repeticiones objetivo, descanso | Must |
| Sesión guiada, registro por serie, temporizador de descanso | Must |
| Historial, última vez y récords por ejercicio | Must |
| Instalación como PWA y registro offline | Must |
| Cuentas con datos aislados, exportación y borrado | Must |
| Rutinas de inicio escritas por nosotros | Should |
| Días de la semana o rotación A/B por rutina | Should |
| Progresión sugerida simple (doble progresión), aceptable o rechazable | Should |
| Gráfico de progreso por ejercicio | Should |
| Peso corporal (revisar con legal) | Should |
| Mapa muscular | Could |
| Registrar sesiones pasadas, superseries, importación CSV | Could |
| Medidas corporales y fotos de progreso | Could (revisar con legal) |

### Candidatas de la investigación

| ID | Función | Prioridad | Motivo |
|---|---|---|---|
| RC-12 | Resguardo de datos en PWA y aviso | **Must** | Sin esto se pueden perder registros |
| RC-01 | Comparar cara a cara con el amigo | Should | Diferenciador; requiere consentimiento y legal |
| RC-05 | Control revocable de lo que ve el amigo | Should | Condición previa de RC-01, RC-02 y RC-03 |
| RC-02 | Comparación relativa (% de mejora propia) | Should | Hace justa la comparación; la versión por peso corporal depende de P-19 |
| RC-10 | Objetivo por ejercicio | Could | Útil para una persona, no imprescindible |
| RC-08 | Carga autorregulada por RIR/RPE | Could | Va después de la progresión simple |
| RC-11 | Recortar la rutina a un tiempo disponible | Could | Necesidad no validada |
| RC-13 | Molestias y alternativas | Could | Dato de salud; necesidad no validada; revisar con legal |
| RC-03 | Ver y comentar el entreno del amigo | Could | Con 2 personas, la mensajería externa lo cubre en parte |
| RC-09 | Ajuste de series semanales por músculo | Could | Requiere volumen histórico y rangos justificados |
| RC-04 | Reto compartido | Could | La presión puede perjudicar (EX-4); sería opcional |
| RC-06 | Coordinar cuándo entrenar juntos | Won't | Se resuelve hablando |
| RC-07 | Sesión en pareja | Won't | Complejidad alta, supuesto sin validar |

### Características propias (hacen la app personal)

| ID | Característica | Prioridad |
|---|---|---|
| RP-01 | «Mi gimnasio»: marcar el equipamiento disponible y ver primero lo que se puede hacer | Must |
| RP-02 | Notas personales por ejercicio (ajuste de asiento, agarre, máquina) visibles al registrar | Must |
| RP-03 | «Mis ejercicios»: favoritos y usados aparecen primero | Must |
| RP-04 | Nombres como se dicen en el gimnasio: alias propios por ejercicio, buscables | Must |
| RP-05 | «La última vez» a la vista en cada serie | Must |
| RP-06 | Identidad Buffalo Gym (nombre, ícono) y textos en español de Chile | Must |
| RP-07 | Foto propia de la máquina de mi gimnasio | Could |
| RP-08 | Resumen semanal de constancia sin rachas que castiguen | Could |

## Historias

- HU-01 Como usuario quiero instalar la app en mi teléfono para abrirla como cualquier app.
- HU-02 Como dueño quiero que solo se registre quien yo invite para que la app siga siendo privada.
- HU-03 Como usuario quiero que mis datos sean solo míos para que el otro no los vea ni cambie.
- HU-04 Como usuario quiero buscar y filtrar ejercicios en español para encontrar el que necesito.
- HU-05 Como usuario quiero ver la ficha de un ejercicio para ejecutarlo correctamente.
- HU-06 Como usuario quiero personalizar el catálogo (ejercicios propios, favoritos, alias, notas, mi equipamiento) para que refleje mi gimnasio.
- HU-07 Como usuario quiero crear y editar rutinas para saber qué hacer cada vez.
- HU-08 Como usuario quiero registrar mi sesión serie a serie, viendo lo anterior, para progresar sin depender de la memoria.
- HU-09 Como usuario quiero un temporizador de descanso para respetar las pausas.
- HU-10 Como usuario quiero registrar sin señal para no perder nada en el gimnasio.
- HU-11 Como usuario quiero ver mi historial y récords para saber si avanzo.
- HU-12 Como usuario quiero exportar y borrar mis datos para tener control sobre ellos.
- HU-13 Como dueño quiero el proyecto funcionando en local y el hosting gratuito preparado para desplegar cuando yo decida.

## Criterios de aceptación

### Instalación e identidad

- CA-01 (HU-01) Given la app servida en un contexto seguro, When se abre en Chrome de Android, Then se puede instalar y abre en ventana propia con nombre e ícono Buffalo Gym.
- CA-02 (HU-01) Given Safari en iPhone, When se usa «Agregar a inicio», Then abre sin barra del navegador y con su ícono. [Comprobación en equipo real; requiere HTTPS o un medio de prueba que defina `arquitecto`.]

### Cuentas y aislamiento

- CA-03 (HU-02) Given una instalación sin cuentas, When el dueño crea la primera, Then queda como dueño.
- CA-04 (HU-02) Given una cuenta de dueño, When alguien intenta registrarse sin invitación válida, con una ya usada o superando el tope, Then no se crea la cuenta y ve el motivo en español.
- CA-05 (HU-02) Given un usuario registrado, When cierra sesión y vuelve a ingresar con sus credenciales, Then ve sus datos; con credenciales erróneas no ingresa y el mensaje no revela si la cuenta existe.
- CA-06 (HU-03) Given los usuarios A y B, When A pide, modifica o borra por su identificador una rutina, sesión, nota o ejercicio propio de B, Then la respuesta es la misma que para un recurso inexistente y nada de B cambia.
- CA-07 (HU-03) Given dos cuentas usadas en el mismo teléfono, When A cierra sesión e ingresa B, Then no se muestra ningún dato de A, tampoco sin conexión.

### Catálogo

- CA-08 (HU-04) Given el catálogo cargado, When escribo «biceps», «Bíceps» o parte de un nombre o alias, Then aparecen los ejercicios correspondientes, sin distinguir mayúsculas ni tildes.
- CA-09 (HU-04) Given el catálogo, When filtro por grupo muscular y equipamiento, solos o combinados con texto, Then solo veo los que cumplen todo; si no hay, un estado vacío permite limpiar filtros o crear un ejercicio.
- CA-10 (HU-05) Given un ejercicio del catálogo, When abro su ficha, Then veo nombre, músculos principal y secundarios, equipamiento, instrucciones en español e imagen, o un marcador claro de «sin imagen».
- CA-11 (HU-05) Given contenido de terceros, When consulto la ficha o la sección de créditos, Then veo la atribución y licencia que exige su fuente.

### Personalización

- CA-12 (HU-06) Given que falta un ejercicio, When creo uno con nombre, músculo principal, equipamiento y tipo de registro, Then puedo usarlo en rutinas y sesiones, y solo yo lo veo.
- CA-13 (HU-06) Given un ejercicio, When lo marco favorito o ya lo he usado, Then aparece antes que el resto en el selector de ejercicios.
- CA-14 (HU-06) Given un ejercicio, When le agrego una nota o un alias, Then la nota se ve en la ficha y al registrarlo, y el alias lo encuentra en la búsqueda; el otro usuario no los ve.
- CA-15 (HU-06) Given que marqué mi equipamiento, When activo «Mi gimnasio», Then el catálogo muestra solo ejercicios que puedo hacer con él (incluido peso corporal) y puedo desactivarlo.

### Rutinas

- CA-16 (HU-07) Given sesión iniciada, When creo una rutina con ejercicios ordenados, series, repeticiones o tiempo objetivo y descanso, Then queda guardada y puedo editarla, reordenarla, duplicarla y eliminarla.
- CA-17 (HU-07) Given sesiones hechas con una rutina, When la edito o elimino, Then las sesiones pasadas no cambian.

### Sesión y registro

- CA-18 (HU-08) Given una rutina, When inicio una sesión, Then veo sus ejercicios con las series prellenadas con lo de la última vez o, si no hay, con el objetivo.
- CA-19 (HU-08) Given una serie prellenada correcta, When la marco hecha, Then se registra con un solo toque.
- CA-20 (HU-08) Given una sesión activa, When registro una serie, Then puedo ingresar peso (kg, con decimales) y repeticiones, solo repeticiones, tiempo, o distancia y tiempo según el tipo de ejercicio, y marcarla como calentamiento; los valores negativos o no numéricos se rechazan.
- CA-21 (HU-08) Given una sesión activa, When agrego, quito, cambio un ejercicio o inicio una sesión sin rutina, Then se registra lo hecho sin modificar la rutina.
- CA-22 (HU-08) Given una sesión activa, When cierro o recargo la app, Then al volver sigue ahí con todo lo registrado.
- CA-23 (HU-08) Given una sesión, When la termino, Then pasa al historial con fecha, duración y series; si la descarto, se me pide confirmación.
- CA-24 (HU-09) Given un descanso definido, When marco una serie, Then parte la cuenta regresiva, que puedo saltar o ajustar.
- CA-25 (HU-09) Given un descanso en curso, When bloqueo el teléfono o cambio de app y vuelvo, Then el tiempo restante es correcto (desfase máximo 1 s). El aviso sonoro en segundo plano no está garantizado en el MVP.

### Sin conexión y resguardo

- CA-26 (HU-10) Given que ingresé y sincronicé antes, When abro la app en modo avión, Then puedo consultar catálogo, rutinas e historial, y completar una sesión de principio a fin.
- CA-27 (HU-10) Given datos creados sin conexión, When vuelve la señal con la app abierta, Then se sincronizan sin acción mía, sin duplicados aunque haya reintentos.
- CA-28 (HU-10) Given cambios pendientes, When miro la app, Then se indica cuántos faltan por sincronizar; si caduca la sesión o falla el envío, no se pierden.
- CA-29 (HU-10) Given cambios pendientes, When intento cerrar sesión, Then se me advierte antes de descartar nada.
- CA-30 (HU-10) Given el mismo usuario con cambios en dos dispositivos, When ambos sincronizan, Then no desaparece ninguna sesión registrada.
- CA-31 (HU-10) Given la app instalada, When se usa por primera vez, Then solicita almacenamiento persistente al navegador; y si hay cambios sin sincronizar por más de 7 días, muestra un aviso. [RC-12]
- CA-32 (HU-10) Given mis rutinas sincronizadas, When estoy sin conexión, Then las imágenes de sus ejercicios se ven.

### Historial

- CA-33 (HU-11) Given sesiones registradas, When abro el historial, Then las veo por fecha, puedo abrir el detalle, corregirlas y eliminarlas con confirmación.
- CA-34 (HU-11) Given un ejercicio con registros, When abro su historial, Then veo las series por fecha, el mayor peso y las más repeticiones por peso, sin contar calentamientos.
- CA-35 (HU-11) Given una serie que supera un récord, When la registro, Then se señala como récord, también sin conexión.

### Mis datos

- CA-36 (HU-12) Given datos propios, When exporto, Then obtengo un archivo legible por máquina (JSON; el historial de series además en CSV) con rutinas, sesiones, ejercicios propios, notas y preferencias, y nada del otro usuario.
- CA-37 (HU-12) Given mi cuenta, When pido borrarla y confirmo, Then se eliminan mis datos del servidor y del dispositivo, sin afectar los del otro. [Revisar con legal]

### Local y hosting

- CA-38 (HU-13) Given un clon limpio y los requisitos documentados, When sigo la guía, Then la app, la API y la base arrancan en local con datos del catálogo cargados.
- CA-39 (HU-13) Given la entrega, When reviso configuración y guía de despliegue, Then describen frontend, backend y base de datos como piezas separadas en planes gratuitos, con variables de entorno de ejemplo, respaldo y restauración; no se ha desplegado nada ni hay secretos en el repo.

## Requisitos del catálogo de ejercicios

El contenido es la prioridad del producto.

### Campos mínimos

| Campo | Requisito |
|---|---|
| Identificador | Estable; no cambia al actualizar el catálogo |
| Nombre | Español, obligatorio |
| Alias | Incluye el nombre en inglés cuando la fuente lo tenga |
| Músculo principal | Obligatorio, de una lista cerrada en español, sin sinónimos duplicados |
| Músculos secundarios | Lista, puede ir vacía |
| Grupo o parte del cuerpo | Obligatorio, para filtrar |
| Equipamiento | Obligatorio, lista cerrada en español |
| Tipo de registro | Peso y reps, reps, tiempo, o distancia y tiempo |
| Instrucciones | Español, al menos 3 pasos |
| Imagen | Opcional por ejercicio, con texto alternativo |
| Procedencia | Fuente, licencia, atribución y si el texto fue revisado |

### Reglas y metas medibles

- CAT-01 Cantidad: al menos 300 ejercicios publicables (todos los campos obligatorios completos).
- CAT-02 Lista núcleo: unos 60 ejercicios habituales, acordados con el usuario, presentes al 100 %, con imagen y texto revisado por una persona.
- CAT-03 Imágenes: al menos 90 % del catálogo con una imagen fija. Sin animación ni video.
- CAT-04 Cobertura: cada grupo muscular tiene al menos un ejercicio con peso corporal y uno con mancuernas, salvo excepciones listadas.
- CAT-05 Idioma: 100 % de nombres e instrucciones en español; en la lista núcleo, vocabulario usado en Chile.
- CAT-06 Licencia: ningún registro o imagen sin fuente y licencia identificadas; se excluyen código, textos y traducciones de openGym, medios de Gym visual y fuentes de procedencia desconocida.
- CAT-07 Actualizar el catálogo no borra ni altera ejercicios propios, notas, alias, favoritos, rutinas ni historial.
- CAT-08 La carga del catálogo es repetible y valida los campos obligatorios; informa los rechazados.

Estas reglas son parte de la aceptación de HU-04 y HU-05.

- CA-40 (HU-05) Given el catálogo cargado, When se ejecuta la validación, Then informa y cumple CAT-01, CAT-03, CAT-05 (presencia de español) y CAT-06.
- CA-41 (HU-05) Given la lista núcleo, When el usuario la revisa a mano, Then confirma CAT-02, la calidad del español y que cada imagen corresponde al ejercicio.
- CA-42 (HU-06) Given datos personales sobre el catálogo, When se vuelve a cargar, Then se conservan (CAT-07) y no hay duplicados.

### Opciones de fuente (P-01)

| Opción | A favor | En contra |
|---|---|---|
| **A. RepDB free, 708 (recomendada, condicionada)** | Español completo según el proveedor; ilustraciones; cumple CAT-01 con poco trabajo | Licencia propia, no abierta: prohíbe republicar el dataset; atribución con enlace visible; español y calidad no evaluados |
| B. free-exercise-db u open-exercise-db + open-exercise-illustrations | Apta en lo nominal para repo público | Procedencia del texto dudosa; hay que traducir y emparejar a mano; 415 ilustraciones generadas con IA sin revisión |
| C. Contenido propio | Procedencia limpia, vocabulario a gusto | Redactar cientos cuesta tiempo; sin imágenes resueltas |

Antes de adoptar A: leer completa su licencia de datos (incluido si permite servir datos e imágenes en una PWA y guardarlos offline) y revisar 30 ejercicios habituales. Si falla, usar C para la lista núcleo y bajar CAT-01 con aprobación del usuario. No se recomiendan el texto de `hasaneyldrm` (cadena de licencia dudosa) ni las fotos de free-exercise-db o wrkout (origen desconocido).

## Requisitos no funcionales

| ID | Categoría | Requisito y métrica |
|---|---|---|
| NF-01 | PWA | Cumple los criterios de instalabilidad de Chrome (CA-01) y CA-02 en iPhone |
| NF-02 | Offline | Instalada y ya sincronizada, abre sin red en menos de 3 s en los teléfonos de los usuarios; 0 series perdidas en la prueba: sesión completa en modo avión, cierre forzado y reconexión |
| NF-03 | Rendimiento | Búsqueda y filtros muestran resultados en menos de 500 ms con 1.000 ejercicios; registrar una serie se refleja en menos de 200 ms, sin esperar al servidor |
| NF-04 | Almacenamiento | Catálogo con imágenes: menos de 200 MB en total; lo guardado en el teléfono, menos de 100 MB |
| NF-05 | Idioma | 100 % de la interfaz en español de Chile; fechas dd-mm-aaaa, coma decimal (se acepta punto al escribir), kg, semana desde lunes, hora de America/Santiago |
| NF-06 | Usabilidad | Teléfono primero: sin desplazamiento horizontal a 360 px; objetivos táctiles de al menos 44 px en la sesión; usable en escritorio a 1280 px |
| NF-07 | Accesibilidad | WCAG 2.2 AA en los flujos del MVP, sin hallazgos críticos o serios abiertos |
| NF-08 | Aislamiento | 100 % de los tipos de recurso privados tienen prueba de acceso cruzado entre dos usuarios (CA-06) |
| NF-09 | Seguridad | Contraseñas nunca almacenadas ni registradas en claro; tras 10 intentos fallidos en 15 min se frena el ingreso; HTTPS obligatorio fuera de local; sin secretos en el repo |
| NF-10 | Hosting | Costo 0 USD al mes con 2 usuarios; sin tarjeta (P-13); base de datos sin caducidad por calendario; con el servidor dormido (hasta 60 s) el registro sigue funcionando |
| NF-11 | Respaldo | Existe un procedimiento de respaldo y restauración de la base, probado una vez en local |
| NF-12 | Privacidad (**revisar con legal**) | Solo se pide lo necesario (identificador, contraseña, nombre visible); sin analítica ni rastreadores de terceros. Cuentas e historial de entrenamiento son datos personales; peso, medidas, fotos o molestias (futuros) pueden ser datos corporales o de salud. Revisar Leyes 19.628 y 21.719, alojamiento fuera de Chile, consentimiento y borrado antes de que se registre el amigo |

## Alcance

### MVP

Todo lo marcado Must: instalación PWA, cuentas por invitación, catálogo en español con búsqueda y filtros, personalización (RP-01 a RP-06), rutinas, sesión con temporizador, registro offline con sincronización, historial y récords, resguardo (RC-12), exportar y borrar, funcionamiento local y hosting preparado.

### Ideas futuras

- Siguiente iteración (Should): comparación con el amigo con control de visibilidad (RC-05, RC-01, RC-02), rutinas de inicio, calendario o rotación, progresión simple, gráficos, peso corporal.
- Sin compromiso (Could): RC-03, RC-04, RC-08 a RC-11, RC-13, RP-07, RP-08, mapa muscular, medidas y fotos, sesiones pasadas, superseries, importación CSV.

### Fuera de alcance

- Despliegue a producción.
- Fork de openGym o copia de su código, textos, traducciones o medios.
- Medios de Gym visual, aunque sea con atribución; compra de medios o datos (P-09).
- Registro abierto, más de 2 cuentas, entrenadores, gimnasios, biblioteca comunitaria, panel de administración.
- Coach IA, MCP, API para terceros.
- Apps nativas o tiendas, relojes, widgets, Apple Health, Health Connect, Strava.
- Notificaciones push, correo, check-in QR o NFC, ubicación.
- Pagos o suscripciones.
- Nutrición, cardio con GPS.
- Subida de fotos o videos.
- Libras y otros idiomas.
- RC-06 y RC-07.

## Supuestos, riesgos y dependencias

### Supuestos

- Uso personal, no comercial, 1 o 2 personas, desde Chile.
- Un usuario usa principalmente un teléfono a la vez.
- La señal en el gimnasio puede ser mala (no medido).
- Las metas numéricas (300, 60, 90 %, tiempos y tamaños) son propuestas de `pm`.
- El stack inspirado en Munch Mate recortado lo decide `arquitecto`.

### Riesgos

| Riesgo | Mitigación |
|---|---|
| Ninguna fuente de contenido reúne licencia limpia, buen español y medios verificados | Prueba de 30 ejercicios antes de construir la carga; plan B propio |
| RepDB en repo público: publicar el dataset violaría su licencia | Datos fuera del repo; CA-38 documenta cómo obtenerlos (revisar con legal) |
| iOS puede desalojar datos locales | RC-12, sincronización frecuente y exportación |
| Sincronización offline con errores o duplicados | CA-27 a CA-30 y NF-02 con pruebas |
| Frontend y API en dominios gratuitos distintos pueden romper la sesión en Safari (SU-08) | `arquitecto` lo resuelve antes de diseñar el ingreso |
| Límites o condiciones del hosting gratuito cambian | Respaldo exportable; verificar límites antes de desplegar |
| El amigo no usa la app o no quiere compartir datos | Comparación fuera del MVP; entrevista previa |

### Dependencias

- Respuestas a P-01 a P-05 en ✅requisitos.
- `legal`: licencia del catálogo y NF-12.
- `investigador`: licencia completa de RepDB y muestra de 30 ejercicios.
- Usuario: aprobar la lista núcleo (CAT-02) y probar en los teléfonos reales.

## Orden sugerido de implementación

| # | Parte | Agente |
|---|---|---|
| 1 | Validar fuente del catálogo (P-01) y licencia | `investigador`, `legal` |
| 2 | Arquitectura: stack, sincronización offline, sesión entre dominios, hosting | `arquitecto` |
| 3 | Flujos, estados y dirección visual; textos es-CL | `ux`, `redactor-ux` |
| 4 | Base local del proyecto | `devops` |
| 5 | Esquema y carga del catálogo (CAT-01 a CAT-08) | `dba`, `backend` |
| 6 | Cuentas, invitación y aislamiento | `backend` |
| 7 | Catálogo y personalización | `backend`, `frontend` |
| 8 | Rutinas y sesión con almacenamiento local | `backend`, `frontend` |
| 9 | Sincronización, instalación PWA, historial, exportar y borrar | `backend`, `frontend` |
| 10 | Pruebas, accesibilidad, revisión y seguridad | `qa`, `accesibilidad`, `reviewer`, `seguridad` |
| 11 | Hosting preparado sin desplegar; documentación | `devops`, `documentador` |

## Glosario

- **Ejercicio:** movimiento del catálogo o creado por un usuario.
- **Catálogo:** ejercicios comunes a todos los usuarios.
- **Ejercicio propio:** creado por un usuario y visible solo para él.
- **Rutina:** plantilla ordenada de ejercicios con objetivos.
- **Sesión:** un entrenamiento realizado en una fecha.
- **Serie:** unidad registrada dentro de un ejercicio de una sesión.
- **Récord:** mejor marca propia en un ejercicio.
- **Sincronizar:** llevar al servidor lo registrado en el dispositivo y traer lo nuevo.
- **Dueño:** primera cuenta; invita al otro usuario.
- **Lista núcleo:** ejercicios habituales con revisión humana.

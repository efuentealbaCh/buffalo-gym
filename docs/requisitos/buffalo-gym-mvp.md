# Buffalo Gym: MVP

- Estado: Aprobado (2026-12-06) · ✅requisitos dada por el usuario con cambios (ver [Decisiones del usuario](#decisiones-del-usuario))
- Fecha: 2026-12-06 (creado 2026-12-05; cambios D-06 a D-09 el 2026-12-06)
- Fuentes: [funciones de openGym](../investigacion/opengym-funcionalidades.md), [contenido de ejercicios](../investigacion/contenido-ejercicios.md), [catálogo RepDB](../investigacion/catalogo-repdb.md), [stack y hosting](../investigacion/stack-y-hosting.md), [UX](../ux/buffalo-gym-mvp.md), [logo](../marketing/marca/logo.md)
- Marca de cambios: las líneas modificadas el 2026-12-06 llevan «[Cambio: id]» con el id de la decisión que las originó.

## Objetivo

Una PWA de gimnasio con un catálogo de ejercicios en español, donde cada persona arma sus rutinas, registra lo que entrena desde el teléfono (con o sin señal), elige kg o lb y, si lo consiente, se compara con otras personas del grupo.

- Usuario afectado: el dueño (desarrollador, usa y administra) y hasta unas 10 personas invitadas por él (amigos), con una mezcla de Android e iPhone; de forma opcional, quien use la app de escritorio (después del MVP). [Cambio: P-05, P-16, D-07]
- Versión propia inspirada en las funciones de openGym: no se copia su código (AGPL-3.0), sus textos de ejercicios o traducciones, ni los medios de Gym visual.
- Entrega: funciona en local; hosting gratuito (frontend, backend y base de datos separados) preparado y **sin desplegar**. Repositorio público. [Cambio: P-02]

## Decisiones del usuario

✅requisitos del 2026-12-06 (vigente). D-06 a D-09 son cambios posteriores del mismo día, pedidos por el usuario sobre el documento ya aprobado. Las preguntas no listadas aquí (P-04, P-06 a P-15, P-17 a P-21, P-23) siguen con su opción por defecto, salvo el ajuste indicado en la columna de efecto.

| ID | Decisión del usuario | Efecto en este documento |
|---|---|---|
| P-01 | Catálogo: primero solo nombres, después imágenes. Lista propia de 285 nombres en `catalog/own/nombres-ejercicios.csv`, escrita sin copiar de ninguna base. Las imágenes se deciden después: RepDB (cargado por el usuario, previa consulta a support@repdb.co) o SVG propio | Opción C pasa a ser la fuente de la fase 1. CAT-01 a CAT-09 reescritas; «90 % con imagen» (CAT-03) pasa a la fase 2; en el MVP, ilustración genérica por grupo muscular (CA-73). CA-10, CA-11, CA-32, CA-40, CA-41 ajustados. Nuevas P-24, P-25 |
| P-02 | Repositorio público: sí | NF-14; riesgos de datos de terceros y de historial |
| P-03 | Comparar con el amigo entra en el MVP | RC-01 y RC-05 pasan de Should a **Must**; HU-14, HU-15, CA-51 a CA-59; consentimiento explícito; NF-13; «revisar con legal» |
| P-05 | Unos 10 usuarios, no 2. Invitación del dueño, tope configurable (por defecto 10), roles dueño/miembro, límites de abuso | HU-18, HU-19; CA-04, CA-43 a CA-50; NF-10 y NF-12 reescritos; riesgos de hosting y privacidad; términos y aviso de privacidad mínimos (revisar con legal) |
| P-16 | Mezcla de Android e iPhone; el sistema distingue el dispositivo (tipo, SO, PWA instalada) | HU-17, CA-67 a CA-72; NF-15 |
| P-22 | Unidades: kg y lb a elección de cada usuario | HU-16, CA-60 a CA-66; CA-20, CA-36 y NF-05 ajustados; «Libras» sale de fuera de alcance |
| D-01 | Electron: sí se incluye (cambia la recomendación del ADR 0002) | HU-20 y CA-77 a CA-82 como **Should**; NF-16; decisión técnica pendiente del `arquitecto`; ADR 0002 debe revisarse |
| D-02 | Dirección visual A «Brasa» ([UX](../ux/buffalo-gym-mvp.md)) | RP-06, CA-76 |
| D-03 | Logo C «Cuernos-barra» ([logo](../marketing/marca/logo.md)); su punto débil es la legibilidad a 16 px | CA-75 (favicon simplificado); nota para `ux` |
| D-04 | Git: gitflow (`main`/`develop`/`feature/*`) y conventional commits, ya en vigor | Supuesto de proceso; sin requisito de producto |
| D-05 | Lista de ideas de funciones de app fitness en general, no solo gym, a cargo de `investigador` | Enlazada en [Ideas futuras](#ideas-futuras); no se copia |
| D-06 | Tema claro, oscuro y «seguir al sistema» desde el inicio; oscuro por defecto; se guarda en `user_settings.theme` (`dark`/`light`/`system`); en `system` se usa `prefers-color-scheme` (2026-12-06) | HU-21, CA-76 ajustado, CA-84 nuevo, CA-36 y NF-07 ajustados, RP-06; `ux` debe definir los tokens del tema claro (Brasa hoy es solo oscuro) |
| D-07 | Electron (RE-01) sigue fuera del MVP, pero es la mejora inmediatamente posterior: **Must de la fase 2**, primer paquete tras M2 (2026-12-06). Sus criterios (CA-77 a CA-82) no cambian | RE-01, P-26, HU-20, NF-16, alcance, orden. No bloquea M2 ni ningún CA del MVP |
| D-08 | La CLI para restablecer la contraseña del dueño entra en el MVP (2026-12-06) | RA-01, HU-18, CA-83 nuevo (CA-47 solo cubre a los miembros) |
| D-09 | `legal` participa desde ahora; sus textos están listos antes de invitar a una persona real (2026-12-06). El usuario escribió «D-2»; como D-02 ya es la dirección Brasa, se registra como D-09 | RL-01, CA-49, CA-50, NF-12, riesgos, dependencias y orden (paso 2 sube a bloqueo de la primera invitación) |

## Preguntas abiertas

Todas se siguen con la opción por defecto; no detienen el trabajo.

### Resueltas en ✅requisitos (2026-12-06)

| ID | Pregunta | Estado |
|---|---|---|
| P-01 | ¿De dónde sale el catálogo? | Resuelta: lista propia de nombres; imágenes después (ver Decisiones) |
| P-02 | ¿El repositorio es o será público? | Resuelta: sí |
| P-03 | ¿Comparar con el amigo entra en el MVP? | Resuelta: sí |
| P-04 | ¿Hay que registrar entrenamientos sin conexión? | Por defecto aceptado: sí, es Must |
| P-05 | ¿Quién puede registrarse? | Resuelta: por invitación del dueño, unas 10 personas, tope configurable (10) |

### Nuevas (supuestas por defecto, a confirmar sin urgencia)

| ID | Pregunta | Por defecto |
|---|---|---|
| P-24 [cambio propuesto por ficha visual, vigente con ✅requisitos: las instrucciones de la fase 2 son los cuatro bloques de técnica del núcleo] | ¿Las fichas del MVP llevan instrucciones? La lista propia solo trae nombre, nombre en inglés, parte del cuerpo, músculo principal, equipamiento y alias | No en el MVP; las instrucciones propias van en la fase 2, primero la lista núcleo |
| P-25 [cambio propuesto por ficha visual, vigente con ✅requisitos: fase 2 solo con Everkinetic y caché en tiempo de ejecución; el mapa propio cubre el resto] | ¿Cómo se resuelven las imágenes (fase 2)? | Decidir antes de empezar la fase 2: RepDB, si el usuario consulta a support@repdb.co y la licencia permite servirlo en una PWA y guardarlo offline sin publicar el dataset; si no, SVG propios. Mientras tanto, ilustración genérica por grupo muscular |
| P-26 | ¿Prioridad de la app de escritorio con Electron? | [Cambio: D-07] Resuelta: **Must de la fase 2**, primer paquete tras M2; fuera del MVP y sin bloquear M2 (antes: Should) |
| P-27 | ¿Qué se compara entre personas? | Dos categorías: «récords» (mayor peso y más repeticiones por peso, por ejercicio) y «constancia» (sesiones por semana en las últimas 4 semanas). Sin peso corporal ni notas |
| P-28 | ¿Hay menores entre los invitados? | No: la invitación declara que la persona es mayor de 18 años. Revisar con legal (Ley 21.719) |
| P-29 | [Cambio: D-06] ¿Qué pasa con el tema antes de la primera sincronización o en un dispositivo nuevo? | Se usa `dark` (valor por defecto) hasta que llegue la preferencia de la cuenta; el tema elegido se aplica también sin conexión |
| P-30 | [Cambio: D-08] ¿Quién puede usar la CLI de restablecer la contraseña del dueño? | Solo quien tiene acceso a la máquina o al entorno donde corre el servidor (acceso de operador); no existe como función web y no requiere correo |
| P-31 | [Cambio: D-07] ¿Qué significa «primer paquete tras M2» para Electron? | Es lo primero que se planifica y construye al cerrar M2, antes que el resto de los Should (RC-02, RD-02, etc.); M2 no depende de Electron |

### No bloqueantes (originales)

| ID | Pregunta | Por defecto |
|---|---|---|
| P-06 | ¿Uso estrictamente no comercial, sin cobro ni tiendas? | Sí |
| P-07 | ¿Bastan imágenes fijas o es imprescindible la animación? | Bastan fijas |
| P-08 | ¿Cuántos ejercicios se necesitan? | [Cambio: P-01] Los 285 de la lista propia; ampliar después si hace falta (antes: mínimo 300) |
| P-09 | ¿Hay presupuesto para comprar medios o datos? | No |
| P-10 | ¿Se aceptan ilustraciones generadas con IA? | Sí, con revisión visual de la lista núcleo (aplica a la fase 2 de imágenes) |
| P-11 | ¿Se usará IA sobre el contenido (traducir, redactar, coach)? | Solo para redactar o traducir en la preparación del catálogo, si la licencia de la fuente lo permite; no hay coach en el MVP |
| P-12 | ¿Los usuarios suben fotos propias? | No; catálogo fijo |
| P-13 | ¿Registrar tarjeta en un proveedor de hosting es aceptable? | No |
| P-14 | ¿Habrá dominio propio? | No |
| P-15 | ¿Es aceptable esperar cerca de 1 minuto en el primer acceso al servidor? | Sí, si la app abre y registra sin esperar al servidor |
| P-16 | ¿Qué teléfonos usan y hay reloj? | [Cambio: P-16] Mezcla de Android e iPhone (y algún escritorio); sin reloj |
| P-17 | ¿Hay historial en Strong, Hevy, FitNotes u openGym que migrar? | No; sin importación en el MVP |
| P-18 | ¿Se comparte un mismo servidor entre perfiles? | [Cambio: P-05] Sí, entre hasta unas 10 cuentas |
| P-19 | ¿Se registra peso corporal o medidas en el MVP? | No; peso corporal queda en Should, revisar con legal |
| P-20 | ¿El amigo quiere compararse, entrenan juntos, les corta el tiempo, hay molestias físicas? | [Cambio: P-03] Compararse: resuelto, entra en el MVP. El resto: sin evidencia, no se prioriza |
| P-21 | ¿Cómo se recupera una contraseña olvidada, sin correo? | El dueño la restablece como tarea de administración (CA-47) |
| P-22 | ¿Unidades? | [Cambio: P-22] kg y lb a elección de cada usuario, kg por defecto |
| P-23 | ¿Nombre «Buffalo Gym» y animal bisonte (ver [logo](../marketing/marca/logo.md))? | Sí a ambos |

## Enfoque de alcance

| Enfoque | A favor | En contra |
|---|---|---|
| 1. Solo catálogo consultable | Mínimo trabajo; concentra en el contenido | No reemplaza una libreta: no registra nada |
| 2. Catálogo + rutinas + registro offline + historial | Usable en el gimnasio desde el primer día | El registro offline con sincronización es la parte más delicada |
| **3. Enfoque 2 + comparación entre personas (elegido por el usuario, 2026-12-06)** | Es la diferencia más clara frente a openGym (RC-01); con ~10 personas tiene sentido | Más alcance, datos compartidos entre terceros que requieren legal |

Se parte del 3 con la comparación mínima de P-27; el resto de funciones entre amigos (RC-03, RC-04) queda fuera del MVP.

## Priorización (MoSCoW)

- **Must:** es el MVP.
- **Must de la fase 2:** obligatorio, pero después del MVP y sin bloquear M2 (RE-01, y las imágenes del catálogo). [Cambio: D-07]
- **Should:** primera iteración después del MVP, tras lo anterior.
- **Could:** ideas futuras sin compromiso.
- **Won't:** fuera de alcance.

### Funciones base (heredadas como idea)

| Función | Prioridad |
|---|---|
| Catálogo con búsqueda, filtros y ficha (solo nombres e ilustración genérica en la fase 1) | Must |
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
| RC-01 | Comparar cara a cara con otra persona del grupo | **Must** [Cambio: P-03] | Diferenciador; decidido por el usuario; requiere consentimiento y legal |
| RC-05 | Control revocable de lo que ve el otro | **Must** [Cambio: P-03] | Condición previa de RC-01, RC-02 y RC-03 |
| RC-02 | Comparación relativa (% de mejora propia) | Should | Hace justa la comparación; la versión por peso corporal depende de P-19 |
| RC-10 | Objetivo por ejercicio | Could | Útil para una persona, no imprescindible |
| RC-08 | Carga autorregulada por RIR/RPE | Could | Va después de la progresión simple |
| RC-11 | Recortar la rutina a un tiempo disponible | Could | Necesidad no validada |
| RC-13 | Molestias y alternativas | Could | Dato de salud; necesidad no validada; revisar con legal |
| RC-03 | Ver el detalle del entreno de otra persona y comentarlo | Could | La comparación mínima ya está en RC-01; la mensajería externa cubre el resto |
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
| RP-06 | Identidad Buffalo Gym: nombre, logo C «Cuernos-barra», dirección visual A «Brasa» en tema oscuro (por defecto) y claro, y textos en español de Chile [Cambio: D-02, D-03, D-06] | Must |
| RP-09 | Tema de la interfaz: oscuro, claro o «seguir al sistema», a elección de cada usuario [Cambio: D-06] | Must |
| RP-07 | Foto propia de la máquina de mi gimnasio | Could |
| RP-08 | Resumen semanal de constancia sin rachas que castiguen | Could |

### Candidatas nuevas (2026-12-06)

| ID | Función | Prioridad | Origen |
|---|---|---|---|
| RU-01 | Unidades kg/lb por usuario, con conversión sin alterar el historial | Must | P-22 |
| RA-01 | Administración mínima del dueño: tope, invitaciones, roles, restablecer contraseña de miembros, desactivar cuenta, límites de abuso; y CLI para restablecer la contraseña del propio dueño [Cambio: D-08] | Must | P-05, D-08 |
| RL-01 | Términos de uso y aviso de privacidad mínimos, aceptados al registrarse (revisar con legal); redactados por `legal` antes de invitar a una persona real [Cambio: D-09] | Must | P-05, D-09 |
| RD-01 | Reconocer el dispositivo, guiar la instalación, avisar límites de iOS y listar «Mis dispositivos» | Must | P-16 |
| RD-02 | Quitar un dispositivo de la lista y cerrar su sesión a distancia | Should | P-16 |
| RE-01 | App de escritorio opcional con Electron (Windows, Linux, macOS) que envuelve la PWA | **Must de la fase 2** (primer paquete tras M2; fuera del MVP, no bloquea M2) [Cambio: D-07] | D-01, D-07 |
| RI-01 | Calculadora de discos por unidad | Could | P-22 |

## Historias

- HU-01 Como usuario quiero instalar la app en mi teléfono para abrirla como cualquier app.
- HU-02 Como dueño quiero que solo se registre quien yo invite para que la app siga siendo privada.
- HU-03 Como usuario quiero que mis datos sean solo míos, salvo lo que yo decida compartir, para que nadie más los vea ni cambie.
- HU-04 Como usuario quiero buscar y filtrar ejercicios en español para encontrar el que necesito.
- HU-05 Como usuario quiero ver la ficha de un ejercicio para saber qué músculos trabaja y qué equipamiento usa.
- HU-06 Como usuario quiero personalizar el catálogo (ejercicios propios, favoritos, alias, notas, mi equipamiento) para que refleje mi gimnasio.
- HU-07 Como usuario quiero crear y editar rutinas para saber qué hacer cada vez.
- HU-08 Como usuario quiero registrar mi sesión serie a serie, viendo lo anterior, para progresar sin depender de la memoria.
- HU-09 Como usuario quiero un temporizador de descanso para respetar las pausas.
- HU-10 Como usuario quiero registrar sin señal para no perder nada en el gimnasio.
- HU-11 Como usuario quiero ver mi historial y récords para saber si avanzo.
- HU-12 Como usuario quiero exportar y borrar mis datos para tener control sobre ellos.
- HU-13 Como dueño quiero el proyecto funcionando en local y el hosting gratuito preparado para desplegar cuando yo decida.
- HU-14 Como usuario quiero compararme con otra persona del grupo, ejercicio por ejercicio, para motivarme con datos reales. [Cambio: P-03]
- HU-15 Como usuario quiero decidir con quién me conecto y qué ve cada persona, y poder retirarlo cuando quiera, para compartir solo lo que acepto. [Cambio: P-03]
- HU-16 Como usuario quiero usar kg o lb según prefiera, sin que mi historial cambie, para registrar con las unidades de mi gimnasio. [Cambio: P-22]
- HU-17 Como usuario quiero que la app reconozca mi dispositivo para guiarme en la instalación, avisarme de los límites de mi sistema y mantener cada dispositivo sincronizado. [Cambio: P-16]
- HU-18 Como dueño quiero administrar quién entra (invitaciones, tope, roles, restablecer contraseña, desactivar cuentas) y limitar el abuso para que el servicio gratuito aguante a unas 10 personas. [Cambio: P-05]
- HU-19 Como usuario quiero conocer y aceptar los términos y el aviso de privacidad para saber qué se hace con mis datos. [Cambio: P-05]
- HU-20 Como usuario de escritorio quiero una app opcional que abra Buffalo Gym en su propia ventana para usarla desde Windows, Linux o macOS sin perder nada de la versión web. [Cambio: D-01, D-07] (Must de la fase 2, fuera del MVP)
- HU-21 Como usuario quiero elegir tema claro, oscuro o el del sistema para leer cómodo según mi entorno y mi dispositivo. [Cambio: D-06]

## Criterios de aceptación

### Instalación e identidad

- CA-01 (HU-01) Given la app servida en un contexto seguro, When se abre en Chrome de Android, Then se puede instalar y abre en ventana propia con nombre e ícono Buffalo Gym.
- CA-02 (HU-01) Given Safari en iPhone, When se usa «Agregar a inicio», Then abre sin barra del navegador y con su ícono. [Comprobación en equipo real; requiere HTTPS o un medio de prueba que defina `arquitecto`.]
- CA-75 (HU-01) [Cambio: D-03] Given el logo C «Cuernos-barra», When se ve el favicon de la pestaña a 16 px y a 32 px, sobre fondo claro y oscuro, Then se reconocen los dos cuernos y la barra (versión simplificada del logo, no su reducción literal); el ícono de la PWA existe en 192 y 512 px, con variante enmascarable. [Comprobación manual con captura al 100 %; para `ux`]
- CA-76 (HU-01) [Cambio: D-02, D-06] Given las pantallas del MVP, When se revisan contra la dirección A «Brasa» en el tema oscuro (por defecto) y en el claro (modo foco con una acción grande abajo, tokens del documento UX para ambos temas), Then coinciden en colores, tipografías y componentes en los dos temas; las desviaciones están anotadas y aprobadas por el usuario. El tema claro deriva de los mismos tokens de Brasa, definido por `ux`.
- CA-84 (HU-21) [Cambio: D-06] Given una cuenta nueva, When abro la app por primera vez, Then el tema es oscuro. Given Ajustes > Tema con tres opciones (oscuro, claro, seguir al sistema), When elijo «claro» u «oscuro», Then toda la interfaz cambia de inmediato, sin recargar, y se guarda en mi cuenta (`user_settings.theme` = `light` o `dark`). Given elijo «seguir al sistema» (`system`), When el sistema operativo o el navegador pasa de claro a oscuro (`prefers-color-scheme`), Then la app cambia con él sin recargar y sin que yo toque nada. Given elegí un tema en un dispositivo, When ingreso y sincronizo en otro dispositivo mío, Then ahí se aplica el mismo tema (en `system`, según el sistema de ese dispositivo). Given que no hay conexión, When abro la app, Then se aplica el último tema conocido en ese dispositivo (CA-26). Given cualquier tema, When reviso los textos, controles, estados y la ilustración genérica de las pantallas del MVP, Then cumplen contraste AA (NF-07) en los dos temas. [Comprobación: prueba automática de la preferencia y de `prefers-color-scheme`; revisión de contraste en ambos temas; sin parpadeo del tema equivocado al abrir con tema guardado, comprobación manual]

### Cuentas y aislamiento

- CA-03 (HU-02) Given una instalación sin cuentas, When el dueño crea la primera, Then queda con rol dueño.
- CA-04 (HU-02) [Cambio: P-05] Given una cuenta de dueño, When alguien intenta registrarse sin invitación válida, con una ya usada, caducada o revocada, o con el tope de cuentas alcanzado, Then no se crea la cuenta y ve el motivo en español.
- CA-05 (HU-02) Given un usuario registrado, When cierra sesión y vuelve a ingresar con sus credenciales, Then ve sus datos; con credenciales erróneas no ingresa y el mensaje no revela si la cuenta existe.
- CA-06 (HU-03) [Cambio: P-03] Given los usuarios A y B sin conexión de visibilidad entre ellos, When A pide, modifica o borra por su identificador una rutina, sesión, nota o ejercicio propio de B, Then la respuesta es la misma que para un recurso inexistente y nada de B cambia. Con conexión, A solo puede leer lo que B le otorgó (CA-54) y nunca modificar nada de B.
- CA-07 (HU-03) Given dos cuentas usadas en el mismo teléfono, When A cierra sesión e ingresa B, Then no se muestra ningún dato de A, tampoco sin conexión.

### Administración del dueño, límites y legal

- CA-43 (HU-18) [Cambio: P-05] Given un tope de cuentas de 10 (valor por defecto, configurable sin cambiar el código) y 10 cuentas activas, When una persona con invitación válida intenta registrarse, Then no se crea y ve el motivo; Given el dueño sube el tope a 12, When esa persona lo intenta de nuevo, Then se crea.
- CA-44 (HU-18) Given una invitación creada por el dueño, When se usa una vez, pasan 7 días (valor por defecto, configurable) o el dueño la revoca, Then deja de servir y el dueño ve su estado (pendiente, usada, caducada, revocada).
- CA-45 (HU-18) Given una cuenta con rol miembro, When intenta una acción de dueño (invitar, cambiar el tope, restablecer contraseñas, desactivar cuentas, ver la lista de usuarios), Then se rechaza y nada cambia. Given el dueño con miembros activos, When intenta borrar su cuenta, Then se le pide antes traspasar el rol a otro usuario.
- CA-83 (HU-18) [Cambio: D-08] Given que el dueño olvidó su contraseña y no hay otra vía de recuperación (sin correo), When un operador con acceso al entorno del servidor ejecuta el comando documentado de restablecer la contraseña del dueño (en local y, cuando se despliegue, en el hosting), Then el comando pide la clave nueva por la entrada estándar (sin eco y sin pasarla como argumento), se cierran las sesiones del dueño en todos sus dispositivos y puede ingresar de inmediato con la clave elegida [Cambio: decisión del usuario 2026-12-06, se sigue el ADR 0005 en lugar de una clave temporal]; la clave no queda en registros ni en el repositorio. Given el mismo comando con un usuario que no es dueño, o sin acceso al entorno, When se intenta, Then se rechaza y nada cambia; el comando no está disponible desde la web ni desde la API. Given la guía de operación, When se revisa, Then describe el comando y cómo se prueba en local (comprobación manual descrita y, si es posible, prueba automática).
- CA-46 (HU-18) Given el dueño y un miembro sin conexión de visibilidad, When el dueño abre la lista de usuarios, Then ve nombre visible, rol, estado, fecha de alta y cantidad de dispositivos, y ningún dato de entrenamiento.
- CA-47 (HU-18) Given un miembro que olvidó su contraseña, When el dueño la restablece, Then se muestra una clave temporal una sola vez, se cierran las sesiones del miembro y debe cambiarla al ingresar. Given el dueño desactiva una cuenta, When esa persona intenta ingresar, Then no puede y sus datos se conservan hasta que se borren a pedido.
- CA-48 (HU-18) Given límites por usuario con valores por defecto configurables (200 ejercicios propios, 100 rutinas, notas de hasta 1.000 caracteres, 5 invitaciones pendientes del dueño), When se excede uno, Then se rechaza con un mensaje en español que dice cuál es el límite, y lo ya guardado no se pierde ni se bloquea la sincronización de lo demás.
- CA-85 (HU-19) [Cambio: D-09] Given que el dueño va a invitar a la primera persona real, When revisa la lista de verificación previa a la invitación, Then los términos de uso, el aviso de privacidad y el texto de consentimiento de comparación (CA-49, CA-50, CA-51) están redactados por `legal` y revisados por una persona; sin eso, la función de invitar a personas reales queda deshabilitada en el entorno donde se vayan a usar (las cuentas de prueba con datos ficticios no cuentan). [Revisar con legal]
- CA-49 (HU-19) Given una invitación válida, When la persona crea su cuenta, Then debe marcar, sin casilla premarcada, la aceptación de los términos de uso y del aviso de privacidad, y declarar que es mayor de 18 años; se guardan versión y fecha; sin esa aceptación no se crea la cuenta. [Textos: `legal`, con revisión humana]
- CA-50 (HU-19) Given un usuario con sesión, When abre Ajustes > Privacidad, Then lee el aviso: qué datos se guardan, para qué, quién puede verlos (solo las conexiones que él autorizó) y que el dueño, como administrador técnico, puede tener acceso técnico a la base de datos. [Revisar con legal]

### Comparación entre personas

- CA-51 (HU-15) [Cambio: P-03] Given dos usuarios A y B, When A invita a B a conectarse y B ve una explicación de qué datos de A compartiría y de B, y acepta pulsando un botón explícito, Then se crea la conexión; si B rechaza o no responde, A no ve nada de B ni B de A.
- CA-52 (HU-14) Given una conexión en la que B compartió «récords», When A abre «Comparar con B» en un ejercicio que ambos registraron, Then ve lado a lado el mayor peso y las repeticiones más altas por peso (sin calentamientos) de cada uno, cada valor en la unidad de A.
- CA-53 (HU-14) Given una conexión, When A compara un ejercicio que B nunca registró o que B ocultó, Then A ve un estado vacío que no distingue entre ambos casos y no revela otros datos de B. Given B compartió «constancia», When A abre la comparación general, Then ve las sesiones por semana de las últimas 4 semanas de ambos.
- CA-54 (HU-15) Given una conexión, When A cambia lo que comparte con B (categorías «récords» y «constancia», y ocultar ejercicios concretos), Then desde la siguiente consulta de B (máximo 60 s con conexión) B ve solo lo que A dejó compartido. Por defecto, al conectar no se comparte nada hasta que cada uno lo active.
- CA-55 (HU-15) Given una conexión, When A la revoca, Then B deja de ver datos de A desde su siguiente consulta, recibe un aviso neutro («A dejó de compartir») y ninguno de sus dispositivos conserva datos de A.
- CA-56 (HU-15) Given cualquier comparación, When se revisa lo que A puede ver de B, Then nunca incluye notas personales, alias, ejercicios propios, peso corporal ni sesiones en detalle.
- CA-57 (HU-14) Given un dispositivo sin conexión, When abro «Comparar», Then veo un aviso de que requiere conexión y el dispositivo no guarda datos de otras personas.
- CA-58 (HU-15) Given una cuenta borrada o desactivada, When se procesa, Then desaparecen sus conexiones y lo que compartía; la otra persona deja de verlo en la siguiente consulta.
- CA-59 (HU-15) Given un usuario con conexiones, When exporta sus datos, Then el archivo incluye el registro de lo que compartió y con quién, y las fechas de consentimiento y revocación (CA-36). [Revisar con legal]

### Unidades

- CA-60 (HU-16) [Cambio: P-22] Given una cuenta nueva, When veo cualquier peso, Then está en kg; Given elijo lb en Ajustes, When navego sesión, rutinas, historial y récords, Then todos los pesos aparecen en lb, y la preferencia se guarda en mi cuenta y se aplica en todos mis dispositivos.
- CA-61 (HU-16) Given una serie guardada de 100 kg, When cambio a lb, Then el historial muestra 220,5 lb; al volver a kg muestra 100 kg exactos, y la serie guardada no se modificó. (Conversión 1 lb = 0,45359237 kg; el peso se guarda en una unidad canónica, kg, sin redondear. Visualización: kg con hasta 2 decimales, lb con hasta 1, redondeo al más cercano con 0,5 hacia arriba.)
- CA-62 (HU-16) Given un usuario en lb, When ingresa 135 lb, guarda, sincroniza y recarga, Then ve 135 lb (no 134,9 ni 135,1) y, si cambia a kg, ve 61,23 kg.
- CA-63 (HU-16) Given un récord en 100 kg, When cambio la unidad, Then la misma serie sigue señalada como récord; ninguna serie gana ni pierde un récord por la conversión.
- CA-64 (HU-16) Given una serie prellenada con la última vez (60 kg) y un usuario en lb, When la veo, Then muestra 132,3 lb; Given la marco hecha sin editar el peso, Then se guarda el mismo peso canónico (60 kg), sin deriva por redondeo.
- CA-65 (HU-16) Given la unidad kg, When uso los botones de ajuste de peso, Then los pasos son 1,25, 2,5 y 5 kg; Given lb, Then son 2,5, 5 y 10 lb. Los discos de referencia son kg: 1,25, 2,5, 5, 10, 15, 20 y 25; lb: 2,5, 5, 10, 25, 35 y 45.
- CA-66 (HU-16) Given una serie con peso, When ingreso un valor, Then acepto coma o punto, hasta 2 decimales en kg y 1 en lb; rechazo valores negativos, cero con peso obligatorio, no numéricos o mayores que 1.000 kg (o su equivalente en lb).

### Dispositivos

- CA-67 (HU-17) [Cambio: P-16] Given la app abierta en el navegador sin instalar, When la abre una persona en Safari de iPhone, Then ve una guía de instalación con los pasos de iOS (sin mencionar los de Android); When la abre en Chrome de Android, Then ve la opción de instalar y los pasos propios de Android. Puede descartar la guía y no vuelve a salir por 30 días.
- CA-68 (HU-17) Given la app instalada (abierta como app propia), When se abre, Then no muestra la guía de instalación y «Mis dispositivos» marca ese dispositivo como instalado.
- CA-69 (HU-17) Given un dispositivo iOS, When uso la app, Then veo un aviso que explica que el sistema puede borrar los datos locales (más probable si no está instalada o si no se usa por un tiempo), que conviene sincronizar con frecuencia y exportar, y que las notificaciones push no están disponibles en el MVP. Given Android, Then no veo ese aviso.
- CA-70 (HU-17) Given un dispositivo mal reconocido (por ejemplo, un iPad que se presenta como Mac), When corrijo el tipo o el sistema en «Mis dispositivos», Then la app usa mi corrección.
- CA-71 (HU-17) Given «Mis dispositivos», When la abro, Then veo por cada uno: nombre editable, tipo (teléfono, tablet, escritorio), sistema operativo, instalado sí/no, última sincronización y cambios pendientes; el dispositivo actual aparece marcado.
- CA-72 (HU-17) Given dos dispositivos del mismo usuario, uno sin conectar durante 14 días, When ese dispositivo vuelve a sincronizar, Then recibe todos los cambios ocurridos y envía los suyos, sin perder ni duplicar nada, y cada dispositivo muestra su propio estado de sincronización.

### Catálogo

- CA-08 (HU-04) Given el catálogo cargado, When escribo «biceps», «Bíceps» o parte de un nombre o alias, Then aparecen los ejercicios correspondientes, sin distinguir mayúsculas ni tildes.
- CA-09 (HU-04) Given el catálogo, When filtro por parte del cuerpo, músculo y equipamiento, solos o combinados con texto, Then solo veo los que cumplen todo; si no hay, un estado vacío permite limpiar filtros o crear un ejercicio.
- CA-10 (HU-05) [Cambio: P-01] [cambio propuesto por ficha visual, vigente con ✅requisitos: las instrucciones pasan a ser los cuatro bloques de técnica revisados y la ilustración de la ficha pasa a ser el mapa] Given un ejercicio del catálogo, When abro su ficha, Then veo nombre, nombre en inglés, parte del cuerpo, músculo principal (y secundarios si los hay), equipamiento, tipo de registro, mis notas y alias, la ilustración (CA-73) y, si existen, instrucciones en español. Las instrucciones y la imagen propia del ejercicio no son obligatorias en la fase 1.
- CA-11 (HU-05) [Cambio: P-01] Given contenido de terceros (por ejemplo, imágenes de RepDB en la fase 2), When consulto la ficha o la sección de créditos, Then veo la atribución y licencia que exige su fuente. En la fase 1 los nombres son propios y la sección de créditos lo indica.
- CA-73 (HU-05) [Cambio: P-01] [cambio propuesto por ficha visual, vigente con ✅requisitos: en la ficha el mapa reemplaza la ilustración genérica; en las listas se mantiene] Given un ejercicio sin imagen propia, When veo la lista o la ficha, Then aparece la ilustración genérica de su parte del cuerpo o grupo muscular, con texto alternativo, y ninguna imagen rota ni marcador de error.
- CA-74 (HU-04) [Cambio: P-01] Given `catalog/own/nombres-ejercicios.csv` (separador `;`, listas con `|`), When se ejecuta la carga, Then se importan las 285 filas válidas o se informan las rechazadas y su motivo, sin duplicados al repetirla, y cada ejercicio queda con nombre, nombre en inglés, parte del cuerpo, músculo principal, equipamiento (uno o más) y alias.

### Personalización

- CA-12 (HU-06) Given que falta un ejercicio, When creo uno con nombre, músculo principal, equipamiento y tipo de registro, Then puedo usarlo en rutinas y sesiones, y solo yo lo veo.
- CA-13 (HU-06) Given un ejercicio, When lo marco favorito o ya lo he usado, Then aparece antes que el resto en el selector de ejercicios.
- CA-14 (HU-06) Given un ejercicio, When le agrego una nota o un alias, Then la nota se ve en la ficha y al registrarlo, y el alias lo encuentra en la búsqueda; ningún otro usuario los ve.
- CA-15 (HU-06) Given que marqué mi equipamiento, When activo «Mi gimnasio», Then el catálogo muestra solo ejercicios para los que tengo todo el equipamiento que piden (incluido peso corporal) y puedo desactivarlo.

### Rutinas

- CA-16 (HU-07) Given sesión iniciada, When creo una rutina con ejercicios ordenados, series, repeticiones o tiempo objetivo y descanso, Then queda guardada y puedo editarla, reordenarla, duplicarla y eliminarla.
- CA-17 (HU-07) Given sesiones hechas con una rutina, When la edito o elimino, Then las sesiones pasadas no cambian.

### Sesión y registro

- CA-18 (HU-08) Given una rutina, When inicio una sesión, Then veo sus ejercicios con las series prellenadas con lo de la última vez o, si no hay, con el objetivo.
- CA-19 (HU-08) Given una serie prellenada correcta, When la marco hecha, Then se registra con un solo toque.
- CA-20 (HU-08) [Cambio: P-22] Given una sesión activa, When registro una serie, Then puedo ingresar peso (en mi unidad, kg o lb, con decimales según CA-66) y repeticiones, solo repeticiones, tiempo, o distancia y tiempo según el tipo de ejercicio, y marcarla como calentamiento; los valores negativos o no numéricos se rechazan.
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
- CA-30 (HU-10) Given el mismo usuario con cambios en dos dispositivos, When ambos sincronizan, Then no desaparece ninguna sesión registrada (ver también CA-72).
- CA-31 (HU-10) Given la app instalada, When se usa por primera vez, Then solicita almacenamiento persistente al navegador; y si hay cambios sin sincronizar por más de 7 días, muestra un aviso. [RC-12]
- CA-32 (HU-10) [Cambio: P-01] Given mis rutinas sincronizadas, When estoy sin conexión, Then las ilustraciones genéricas se ven; en la fase 2, también las imágenes de los ejercicios de mis rutinas.

### Historial

- CA-33 (HU-11) Given sesiones registradas, When abro el historial, Then las veo por fecha, puedo abrir el detalle, corregirlas y eliminarlas con confirmación.
- CA-34 (HU-11) Given un ejercicio con registros, When abro su historial, Then veo las series por fecha, el mayor peso y las más repeticiones por peso, sin contar calentamientos.
- CA-35 (HU-11) Given una serie que supera un récord, When la registro, Then se señala como récord, también sin conexión.

### Mis datos

- CA-36 (HU-12) [Cambio: P-22, P-03] Given datos propios, When exporto, Then obtengo un archivo legible por máquina (JSON; el historial de series además en CSV) con rutinas, sesiones, ejercicios propios, notas, preferencias (incluidas la unidad y el tema, [Cambio: D-06]) y el registro de lo que compartí (CA-59); los pesos van en kg canónico y la unidad elegida va indicada; no incluye datos de otras personas.
- CA-37 (HU-12) [Cambio: P-03] Given mi cuenta, When pido borrarla y confirmo, Then se eliminan mis datos del servidor y del dispositivo, y mis conexiones (CA-58), sin afectar los de nadie más. [Revisar con legal]

### Local y hosting

- CA-38 (HU-13) [Cambio: P-01] Given un clon limpio y los requisitos documentados, When sigo la guía, Then la app, la API y la base arrancan en local con los 285 ejercicios de la lista propia cargados (CA-74).
- CA-39 (HU-13) Given la entrega, When reviso configuración y guía de despliegue, Then describen frontend, backend y base de datos como piezas separadas en planes gratuitos, con variables de entorno de ejemplo, respaldo y restauración; no se ha desplegado nada ni hay secretos en el repo.

### Catálogo: validación de calidad

Las reglas CAT-* (abajo) son parte de la aceptación de HU-04 y HU-05.

- CA-40 (HU-05) [Cambio: P-01] Given el catálogo cargado, When se ejecuta la validación, Then informa y cumple CAT-01, CAT-05 y CAT-06; CAT-03 queda marcado como «fase 2» y no cuenta como fallo.
- CA-41 (HU-05) [Cambio: P-01] Given la lista núcleo, When el usuario la revisa a mano, Then confirma CAT-02, la calidad del español y los nombres tal como se dicen en el gimnasio; las imágenes por ejercicio se revisan en la fase 2.
- CA-42 (HU-06) Given datos personales sobre el catálogo, When se vuelve a cargar, Then se conservan (CAT-07) y no hay duplicados.

### App de escritorio con Electron (Must de la fase 2, fuera del MVP)

[Cambio: D-07] Criterios sin cambios. Aplican a partir de M2, como primer paquete de la fase 2; ninguno es condición para cerrar M2 ni para el MVP. La decisión técnica está pendiente del `arquitecto`.

- CA-77 (HU-20) [Cambio: D-01] Given el repositorio, When se ejecuta el empaquetado documentado, Then se generan instaladores o paquetes para Windows, Linux y macOS (o, si macOS exige un equipo Apple que no hay, el motivo y el procedimiento quedan documentados).
- CA-78 (HU-20) Given la app de escritorio instalada, When inicio sesión, Then veo las mismas pantallas, datos y cuentas que en la PWA; el código de escritorio no contiene lógica de negocio ni pantallas propias (se comprueba en revisión de código).
- CA-79 (HU-20) Given la app de escritorio sin conexión, When registro una sesión, Then se comporta como en CA-26 y CA-27, o la limitación queda documentada con la decisión del `arquitecto`.
- CA-80 (HU-20) Given que no instalé la app de escritorio, When uso Buffalo Gym en el navegador o como PWA, Then todas las funciones están disponibles; la app de escritorio no es requisito de nada.
- CA-81 (HU-20) Given la app de escritorio, When el contenido web intenta ejecutar comandos o leer archivos del sistema sin una acción mía (como elegir dónde guardar una exportación), Then se bloquea; los enlaces externos se abren en el navegador.
- CA-82 (HU-20) Given una nueva versión de la web publicada, When abro la app de escritorio, Then muestra la versión nueva (sin reinstalar) o avisa que hay una; la versión se ve en «Acerca de».

## Requisitos del catálogo de ejercicios

El contenido es la prioridad del producto. [Cambio: P-01] Fase 1 (MVP): nombres propios, sin imágenes por ejercicio. Fase 2: imágenes (fuente por decidir, P-25) e instrucciones (P-24).

### Campos mínimos

| Campo | Requisito |
|---|---|
| Identificador | Estable; no cambia al actualizar el catálogo |
| Nombre | Español, obligatorio |
| Nombre en inglés | En la lista propia, como alias adicional |
| Alias | Lista de nombres como se dicen en el gimnasio, buscables |
| Músculo principal | Obligatorio, de una lista cerrada en español, sin sinónimos duplicados |
| Músculos secundarios | Lista, puede ir vacía (la lista propia no los trae en la fase 1) |
| Parte del cuerpo | Obligatorio, para filtrar |
| Equipamiento | Obligatorio, lista cerrada en español; uno o más (el CSV usa varios, por ejemplo «barra\|banco») |
| Tipo de registro | Peso y reps, reps, tiempo, o distancia y tiempo. La lista propia no lo trae: la carga asigna «peso y reps» y los ejercicios de tiempo o distancia se listan aparte para que el usuario los revise |
| Instrucciones | Opcional en la fase 1; en la fase 2, español, al menos 3 pasos |
| Imagen | Fase 1: ilustración genérica por parte del cuerpo; fase 2: imagen por ejercicio, con texto alternativo |
| Procedencia | Fuente, licencia, atribución y si el texto fue revisado (fase 1: «propia») |

### Reglas y metas medibles

- CAT-01 Cantidad: los 285 ejercicios de `catalog/own/nombres-ejercicios.csv` publicables (campos obligatorios completos). Ampliar después si el uso lo pide. [Cambio: P-01; antes 300]
- CAT-02 Lista núcleo: unos 60 ejercicios habituales, acordados con el usuario, presentes al 100 % con nombre y alias revisados por una persona. En la fase 2 se suman imagen e instrucciones revisadas. [Cambio: P-01]
- CAT-03 [cambio propuesto por ficha visual, vigente con ✅requisitos: pasa a «100 % con mapa de músculos o texto de no dibujable; imágenes informativas», ver [ficha-visual-ejercicios](ficha-visual-ejercicios.md)] Imágenes (**fase 2**): al menos 90 % del catálogo con una imagen fija propia del ejercicio. Sin animación ni video. En el MVP basta la ilustración genérica por grupo (CA-73). [Cambio: P-01]
- CAT-04 Cobertura: cada grupo muscular tiene al menos un ejercicio con peso corporal y uno con mancuernas, salvo excepciones listadas.
- CAT-05 Idioma: 100 % de nombres en español; en la lista núcleo, vocabulario usado en Chile.
- CAT-06 Licencia: ningún registro o imagen sin fuente y licencia identificadas; la lista propia se declara de autoría propia, sin copiar de ninguna base; se excluyen código, textos y traducciones de openGym, medios de Gym visual y fuentes de procedencia desconocida. Un dataset de terceros (RepDB) no se publica en el repositorio.
- CAT-07 Actualizar el catálogo no borra ni altera ejercicios propios, notas, alias, favoritos, rutinas ni historial.
- CAT-08 La carga del catálogo es repetible y valida los campos obligatorios; informa los rechazados.
- CAT-09 La lista propia se versiona en el repositorio público como dato fuente; los ejercicios que el usuario agregue a futuro mantienen el mismo formato. [Cambio: P-01, P-02]

### Opciones de fuente

| Opción | Estado |
|---|---|
| **C. Contenido propio (elegida para la fase 1)** | Procedencia limpia, vocabulario a gusto; 285 nombres ya escritos. Sin imágenes ni instrucciones |
| A. RepDB free, 708 | Candidata para las imágenes de la fase 2. Licencia propia, no abierta: prohíbe republicar el dataset; atribución con enlace visible. Antes de adoptarla, el usuario consulta a support@repdb.co y se lee completa su licencia (incluido si permite servir datos e imágenes en una PWA y guardarlos offline); revisar 30 ejercicios habituales |
| B. SVG propios | Alternativa para la fase 2 si RepDB no encaja; costo de diseño |
| Otras (free-exercise-db, open-exercise-db, `hasaneyldrm`, wrkout) | No recomendadas: procedencia dudosa o ilustraciones generadas con IA sin revisión |

## Requisitos no funcionales

| ID | Categoría | Requisito y métrica |
|---|---|---|
| NF-01 | PWA | Cumple los criterios de instalabilidad de Chrome (CA-01) y CA-02 en iPhone |
| NF-02 | Offline | Instalada y ya sincronizada, abre sin red en menos de 3 s en los teléfonos de los usuarios; 0 series perdidas en la prueba: sesión completa en modo avión, cierre forzado y reconexión |
| NF-03 | Rendimiento | Búsqueda y filtros muestran resultados en menos de 500 ms con 1.000 ejercicios; registrar una serie se refleja en menos de 200 ms, sin esperar al servidor; con el servidor despierto y 10 usuarios sincronizando a la vez, el 95 % de las sincronizaciones responde en menos de 2 s [Cambio: P-05] |
| NF-04 | Almacenamiento | Fase 1: catálogo e ilustraciones genéricas en menos de 10 MB; con imágenes por ejercicio (fase 2): menos de 200 MB en total y menos de 100 MB guardados en el teléfono [Cambio: P-01] |
| NF-05 | Idioma y formato | 100 % de la interfaz en español de Chile; fechas dd-mm-aaaa, coma decimal (se acepta punto al escribir), kg o lb a elección del usuario (kg por defecto), semana desde lunes, hora de America/Santiago [Cambio: P-22] |
| NF-06 | Usabilidad | Teléfono primero: sin desplazamiento horizontal a 360 px; objetivos táctiles de al menos 44 px en la sesión; usable en escritorio a 1280 px |
| NF-07 | Accesibilidad | WCAG 2.2 AA en los flujos del MVP, **en el tema claro y en el oscuro** (contraste de texto al menos 4,5:1, de componentes y estados al menos 3:1, medido en ambos), sin hallazgos críticos o serios abiertos; el favicon y las ilustraciones genéricas tienen alternativa textual y se ven bien en ambos temas [Cambio: D-06] |
| NF-08 | Aislamiento | 100 % de los tipos de recurso privados tienen prueba de acceso cruzado entre dos usuarios (CA-06); los recursos compartidos tienen prueba de que solo se ve lo otorgado (CA-54, CA-56) [Cambio: P-03] |
| NF-09 | Seguridad | Contraseñas nunca almacenadas ni registradas en claro; tras 10 intentos fallidos en 15 min se frena el ingreso; límite de solicitudes por usuario y por dirección en la API (valor propuesto: 60 por minuto, a ajustar por `arquitecto`); invitaciones de un solo uso y caducidad; HTTPS obligatorio fuera de local; sin secretos en el repo [Cambio: P-05] |
| NF-10 | Hosting | Costo 0 USD al mes con hasta 10 usuarios; sin tarjeta (P-13); base de datos sin caducidad por calendario; con 10 usuarios activos durante 12 meses (3 sesiones por semana, 20 series cada una), la base ocupa menos del 50 % del límite del plan gratuito elegido (a verificar por `arquitecto`); con el servidor dormido (hasta 60 s) el registro sigue funcionando [Cambio: P-05] |
| NF-11 | Respaldo | Existe un procedimiento de respaldo y restauración de la base, probado una vez en local |
| NF-12 | Privacidad (**revisar con legal**) | [Cambio: P-05] Los usuarios son terceros, no solo el dueño. Solo se pide lo necesario (identificador, contraseña, nombre visible, declaración de mayoría de edad); sin analítica ni rastreadores de terceros. Cuentas, historial de entrenamiento, vínculos entre personas y datos del dispositivo son datos personales; peso corporal, medidas, fotos o molestias (futuros) pueden ser datos de salud. `legal` participa desde ahora, no al final [Cambio: D-09]. Antes de que se registre cualquier persona distinta del dueño: términos de uso y aviso de privacidad mínimos (HU-19), Leyes 19.628 y 21.719 (confirmar su vigencia y obligaciones), alojamiento fuera de Chile, consentimiento, derechos de acceso, borrado y exportación, y el acceso técnico del dueño a la base |
| NF-13 | Compartir datos (**revisar con legal**) | [Cambio: P-03] El consentimiento es explícito, específico por categoría, revocable en cualquier momento y sin casillas premarcadas; no se comparte nada por defecto; se registra qué se otorgó, a quién y cuándo, y se puede exportar (CA-59). Se trata como dato sensible: no se comparte peso corporal ni nada de salud |
| NF-14 | Repositorio público | [Cambio: P-02] Sin secretos, datos personales reales ni datasets de terceros en el repo ni en su historial; los datos de ejemplo y las pruebas usan datos ficticios; la lista propia de ejercicios sí puede publicarse |
| NF-15 | Dispositivos (**revisar con legal**) | [Cambio: P-16] Del dispositivo solo se guardan tipo, sistema operativo (versión mayor), si está instalada la PWA, nombre y última sincronización; sin identificadores de hardware ni huellas. El reconocimiento es de mejor esfuerzo y el usuario puede corregirlo (CA-70) |
| NF-16 | App de escritorio (Must de la fase 2, fuera del MVP) | [Cambio: D-01, D-07] Sin lógica duplicada respecto a la PWA (CA-78); el contenido web no accede al sistema de archivos ni a comandos sin acción del usuario (CA-81); el empaquetado es reproducible desde un clon limpio y documentado |

## Alcance

### MVP

Todo lo marcado Must (la app de escritorio con Electron no entra: es el Must de la fase 2): instalación PWA, tema claro, oscuro o del sistema [Cambio: D-06], cuentas por invitación con roles y administración mínima (con CLI para restablecer la contraseña del dueño [Cambio: D-08]), términos y aviso de privacidad, catálogo propio de 285 nombres en español con búsqueda y filtros y con ilustración genérica por grupo, personalización (RP-01 a RP-06), rutinas, sesión con temporizador, unidades kg/lb, registro offline con sincronización por dispositivo, reconocimiento de dispositivo con guía de instalación y avisos de iOS, historial y récords, resguardo (RC-12), comparación entre personas con consentimiento y control revocable (RC-01, RC-05), exportar y borrar, funcionamiento local y hosting preparado.

### Ideas futuras

- Fase 2, primer paquete tras M2 (**Must**): app de escritorio con Electron (RE-01, P-26, CA-77 a CA-82). No bloquea M2. [Cambio: D-07]
- Siguiente iteración (Should): comparación relativa (RC-02), cerrar sesión a distancia de un dispositivo (RD-02), rutinas de inicio, calendario o rotación, progresión simple, gráficos, peso corporal.
- Fase 2 del catálogo: imágenes por ejercicio (CAT-03, decisión P-25) e instrucciones (P-24).
- Sin compromiso (Could): RC-03, RC-04, RC-08 a RC-11, RC-13, RP-07, RP-08, RI-01 (calculadora de discos), mapa muscular [cambio propuesto por ficha visual, vigente con ✅requisitos: pasa a la fase 2 del catálogo, ver [ficha-visual-ejercicios](ficha-visual-ejercicios.md)], medidas y fotos, sesiones pasadas, superseries, importación CSV.
- Ideas de funciones de apps fitness en general (no solo gym): [funciones-app-fitness](../investigacion/funciones-app-fitness.md), elaborada por `investigador`. No se copia aquí; las que se elijan entran como requisitos nuevos con su propia aprobación.

### Fuera de alcance

- Despliegue a producción.
- Fork de openGym o copia de su código, textos, traducciones o medios.
- Medios de Gym visual, aunque sea con atribución; compra de medios o datos (P-09).
- Registro abierto, cuentas por encima del tope configurado, entrenadores, gimnasios, biblioteca comunitaria, panel de administración más allá de la administración mínima de HU-18.
- Coach IA, MCP, API para terceros.
- Apps nativas móviles o en tiendas (la app de escritorio con Electron es la única excepción, como Must de la fase 2 y fuera del MVP [Cambio: D-07]), relojes, widgets, Apple Health, Health Connect, Strava.
- Notificaciones push, correo, check-in QR o NFC, ubicación.
- Pagos o suscripciones.
- Nutrición, cardio con GPS.
- Subida de fotos o videos.
- Otros idiomas.
- RC-06 y RC-07.

## Supuestos, riesgos y dependencias

### Supuestos

- Uso personal y entre amigos, no comercial, de hasta unas 10 personas, desde Chile.
- Un usuario usa principalmente un teléfono a la vez, aunque puede tener más de un dispositivo.
- La señal en el gimnasio puede ser mala (no medido).
- Las metas numéricas (285, 60, 90 %, tiempos, tamaños y límites de abuso) son propuestas de `pm`, ajustables.
- El stack inspirado en Munch Mate recortado lo decide `arquitecto`.
- Los datos de otras personas nunca se guardan en el dispositivo sin conexión (simplifica la revocación, CA-55, CA-57).
- Proceso (D-04): ramas `main`/`develop`/`feature/*` y conventional commits; sin commits ni fusiones sin confirmación del usuario.
- Las respuestas por defecto no listadas en las Decisiones se consideran aceptadas con la aprobación.

### Riesgos

| Riesgo | Mitigación |
|---|---|
| El MVP creció (comparación, unidades, dispositivos, administración, legal, marca) | `scrum` re-estima; el orden sugerido mantiene primero lo que desbloquea el uso diario |
| Catálogo solo con nombres e ilustración genérica resulta poco atractivo | Fase 2 de imágenes; lista núcleo con alias bien elegidos; ilustraciones por grupo cuidadas |
| Terceros usan la app y el dueño, como administrador, puede ver la base | Aviso explícito (CA-50), revisión con `legal`, el dueño no ve entrenamientos desde la app (CA-46) |
| Comparar puede generar presión o exponer datos | Nada compartido por defecto, consentimiento explícito y revocable, solo récords y constancia (P-27) |
| Ley 21.719: obligaciones y vigencia aún por confirmar | `legal` participa desde ahora y sus textos están listos antes de invitar a la primera persona real (CA-85) [Cambio: D-09] |
| Tema claro: Brasa se diseñó solo oscuro; el claro puede incumplir contraste o desviarse de la marca; doble trabajo de QA y accesibilidad | `ux` define los tokens claros antes de `frontend`; CA-84 y NF-07 miden ambos temas |
| Electron como primer paquete tras M2 compite con otros Should y hereda el riesgo de iOS | No bloquea M2; la PWA sigue siendo la referencia de pruebas |
| La CLI del dueño depende de acceso al servidor; en hosting gratuito puede no haber terminal | `arquitecto`/`devops` verifican antes de desplegar cómo se ejecuta ahí (CA-83); en local siempre está disponible |
| Hosting gratuito con 10 usuarios: límites de almacenamiento, conexiones, horas de servicio o suspensión | NF-10, límites de abuso (CA-48, NF-09), respaldo exportable; verificar límites antes de desplegar |
| iOS puede desalojar datos locales | RC-12, CA-69, sincronización frecuente y exportación |
| Sincronización offline con errores o duplicados, ahora entre varios dispositivos | CA-27 a CA-30, CA-72 y NF-02 con pruebas |
| Conversión kg/lb con deriva por redondeo | Unidad canónica sin redondear, CA-61 a CA-64 con pruebas |
| Reconocimiento de dispositivo erróneo (por ejemplo, iPad como Mac) | Corrección manual (CA-70) |
| Frontend y API en dominios gratuitos distintos pueden romper la sesión en Safari (SU-08) | `arquitecto` lo resuelve antes de diseñar el ingreso (ADR 0004) |
| RepDB en repo público: publicar el dataset violaría su licencia | Datos fuera del repo; guía para obtenerlos (revisar con legal) |
| Electron: mantenimiento, firma de instaladores y compilar para macOS; no reproduce Safari iOS, el mayor riesgo | Es Must de la fase 2, fuera del MVP; la PWA sigue siendo la referencia de pruebas; decisión técnica del `arquitecto` |
| Repo público con datos personales o secretos en el historial | NF-14; revisión de `seguridad` |
| Logo C ilegible a 16 px | Favicon simplificado (CA-75) |

### Dependencias

- Aprobación ya dada (✅requisitos, 2026-12-06).
- `arquitecto`: revisar [ADR 0002](../adr/0002-pwa-sin-electron.md) (Electron), [ADR 0003](../adr/0003-hosting-gratuito.md) (capacidad para ~10 usuarios), [ADR 0005](../adr/0005-autenticacion-dos-cuentas.md) (de dos cuentas a ~10 con roles), [ADR 0006](../adr/0006-offline-first-y-sincronizacion.md) (sincronización por dispositivo) y [ADR 0007](../adr/0007-catalogo-e-importador.md) (lista propia); decidir cómo se comparten datos, cómo se almacenan los pesos y cómo se envuelve la PWA en Electron.
- `legal` (desde ahora, D-09; bloquea la primera invitación a una persona real): términos, aviso de privacidad, consentimiento de comparación, datos de dispositivo, menores, Leyes 19.628 y 21.719; licencia de RepDB para la fase 2.
- `ux` y `redactor-ux`: tokens y pantallas del tema claro (Brasa solo trae el oscuro), selector de tema en Ajustes, flujos de conexión, comparación, unidades, dispositivos y administración; favicon simplificado del logo C; textos es-CL.
- `investigador`: [funciones-app-fitness](../investigacion/funciones-app-fitness.md) (en preparación).
- Usuario: consultar a support@repdb.co (para la fase 2), aprobar la lista núcleo (CAT-02), revisar los ejercicios de tiempo o distancia, probar en teléfonos Android e iPhone reales.
- `documentador`: actualizar los documentos del proyecto que hoy suponen 2 cuentas, solo kg o la ausencia de Electron.

## Orden sugerido de implementación

| # | Parte | Agente |
|---|---|---|
| 1 | Revisar ADR 0002, 0003, 0005, 0006 y 0007 con las decisiones nuevas | `arquitecto` |
| 2 | Términos, aviso de privacidad, consentimiento de comparación, menores (en paralelo con 3 a 5; deben estar listos antes de invitar a una persona real, CA-85) [Cambio: D-09] | `legal` |
| 3 | Flujos, estados, favicon simplificado y dirección Brasa en tema oscuro y claro; textos es-CL [Cambio: D-06] | `ux`, `redactor-ux` |
| 4 | Base local del proyecto con gitflow | `devops` |
| 5 | Esquema y carga de la lista propia (CAT-01 a CAT-09, CA-74) | `dba`, `backend` |
| 6 | Cuentas, invitaciones, roles, administración, límites, aceptación de términos y CLI para restablecer la contraseña del dueño (CA-83) [Cambio: D-08] | `backend`, `frontend` (la CLI: `backend`; guía de operación: `devops`) |
| 6b | Tema oscuro, claro y del sistema: preferencia en la cuenta, aplicación sin conexión y contraste AA (CA-84) [Cambio: D-06] | `frontend`, `backend` (preferencia) |
| 7 | Catálogo con ilustración genérica y personalización | `backend`, `frontend` |
| 8 | Unidades kg/lb (almacenamiento canónico, conversión, incrementos) | `backend`, `frontend` |
| 9 | Rutinas y sesión con almacenamiento local | `backend`, `frontend` |
| 10 | Sincronización por dispositivo, reconocimiento de dispositivo, guía de instalación, historial, exportar y borrar | `backend`, `frontend` |
| 11 | Conexiones y comparación con consentimiento revocable | `backend`, `frontend` |
| 12 | Pruebas, accesibilidad, revisión y seguridad | `qa`, `accesibilidad`, `reviewer`, `seguridad` |
| 13 | Hosting preparado sin desplegar; documentación | `devops`, `documentador` |
| Fase 2, primer paquete tras M2 | App de escritorio con Electron (Must, no bloquea M2) [Cambio: D-07] | `arquitecto`, `frontend`, `devops` |
| Fase 2 | Fase 2 del catálogo (imágenes e instrucciones) | `investigador`/`ux`, `frontend` |

## Glosario

- **Ejercicio:** movimiento del catálogo o creado por un usuario.
- **Catálogo:** ejercicios comunes a todos los usuarios; fase 1: 285 nombres propios.
- **Ejercicio propio:** creado por un usuario y visible solo para él.
- **Rutina:** plantilla ordenada de ejercicios con objetivos.
- **Sesión:** un entrenamiento realizado en una fecha.
- **Serie:** unidad registrada dentro de un ejercicio de una sesión.
- **Récord:** mejor marca propia en un ejercicio.
- **Sincronizar:** llevar al servidor lo registrado en el dispositivo y traer lo nuevo.
- **Dueño:** primera cuenta; invita a las demás y administra.
- **Miembro:** cuenta invitada, sin permisos de administración.
- **Tope de cuentas:** máximo de cuentas activas, configurable (por defecto 10).
- **Conexión:** vínculo aceptado por ambas personas, que habilita compartir lo que cada una decida.
- **Categoría compartida:** conjunto de datos que se puede otorgar o retirar («récords», «constancia»).
- **Unidad canónica:** unidad (kg) en que se guarda el peso, sin redondear; la unidad elegida solo cambia cómo se muestra.
- **Dispositivo:** teléfono, tablet o computador donde un usuario usa la app, con su propio estado de sincronización.
- **Ilustración genérica:** imagen de reemplazo por parte del cuerpo, usada mientras un ejercicio no tiene imagen propia.
- **App de escritorio:** envoltorio opcional de la PWA para Windows, Linux y macOS (Must de la fase 2, fuera del MVP).
- **Tema:** apariencia de la interfaz: oscuro (por defecto), claro o «seguir al sistema» (según `prefers-color-scheme`); se guarda por cuenta.
- **M2:** hito del plan de ejecución que cierra el MVP (ver `docs/pending.md`).
- **Lista núcleo:** ejercicios habituales con revisión humana.

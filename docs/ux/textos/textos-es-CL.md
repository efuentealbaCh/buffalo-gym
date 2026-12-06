# Textos de la interfaz (es-CL, tratamiento «tú»)

Fuente: `docs/ux/prototipos/buffalo-gym-prototipo.html` (`data-key`), [sistema-diseno.md §11](../sistema-diseno.md) y [buffalo-gym-mvp.md §8](../buffalo-gym-mvp.md). Los códigos de error están en [errores-api.md](errores-api.md).

## Convenciones

- **Variables:** `{unit}` (kg o lb), `{n}` (cantidad), `{v}` (versión legal). Variables adicionales, documentadas en cada fila: `{nombre}`, `{rutina}`, `{total}`, `{fecha}`, `{min}`, `{peso}`, `{reps}`, `{fuente}`, `{licencia}`, `{vista}`, `{max}`. Los nombres se escriben tal cual, sin espacios.
- **Plurales:** cuando aparece `{n}` con plural, el texto trae las dos formas separadas por ` / `: forma `one` (n = 1) / forma `other` (resto). El integrador elige según n.
- **Cifras:** separador decimal con coma, miles con punto (`1.000`), como en el prototipo.
- **Legal:** las claves `legal.*` y `privacy.*` llevan el marcador `Borrador 0-draft`. La redacción real la hace `legal` (ver Pendientes). El texto provisional del prototipo va en las notas, solo como referencia.
- **Límites de caracteres:** los botones y etiquetas deben caber en una línea a 360 px; los títulos, en 2 líneas como máximo.

## Ingreso, registro e invitaciones

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `auth.login.title` | Ingresar | Pantalla de ingreso, título | |
| `auth.login.subtitle` | Registra tu entrenamiento, con o sin señal. | Ingreso, bajo el título | |
| `auth.offline.first` | El primer ingreso en este dispositivo necesita conexión. Si ya ingresaste antes, abre la app: tus datos están guardados aquí. | Ingreso sin conexión y sin sesión previa | |
| `auth.server.waking` | El servidor está despertando; puede tardar hasta 1 minuto. No pierdes nada. | Ingreso, aviso de carga | Se muestra mientras el servidor responde por primera vez |
| `auth.error.credentials` | Usuario o contraseña incorrectos. | Ingreso, error bajo el formulario | Mismo texto para cuenta inexistente y clave mala (no se distingue) |
| `auth.error.throttle` | Demasiados intentos. Espera 15 minutos y vuelve a probar. | Ingreso, tras 429 | Confirmado: el freno de ingreso es de 15 minutos (ADR 0005; `Retry-After` 900 s). Texto fijo y correcto hoy. Propuesta para la fase siguiente, si el tiempo puede variar: `Demasiados intentos. Espera {n} y vuelve a probar.`, donde `{n}` lo formatea el cliente desde `Retry-After` («15 minutos», «1 minuto», «45 segundos»). Requiere que `frontend` pase `n` y actualice `auth-pages.test.tsx` y el E2E |
| `auth.field.user` | Nombre de usuario | Ingreso y registro, etiqueta | |
| `auth.field.password` | Contraseña | Ingreso y registro, etiqueta | |
| `auth.password.forgot` | ¿Olvidaste tu contraseña? Pídele al dueño que la restablezca. | Ingreso, bajo el formulario | Sin recuperación por correo en el MVP |
| `auth.login.submit` | Ingresar | Ingreso, botón principal | |
| `auth.offline.reason` | Desactivado: sin conexión. | Motivo bajo el botón desactivado (ingreso y registro) | |
| `auth.login.haveInvite` | Tengo una invitación | Ingreso, enlace secundario | |
| `auth.login.firstOwner` | Primera vez en esta instalación: crear cuenta de dueño | Ingreso, enlace si no hay usuarios | |
| `auth.register.title` | Crear cuenta | Registro con invitación, título | |
| `auth.setup.title` | Cuenta de dueño | Alta del primer dueño, título | |
| `auth.setup.body` | Eres la primera persona de esta instalación: serás el dueño y podrás invitar a otras personas. | Alta del dueño, bajo el título | |
| `auth.offline.register` | Para crear la cuenta necesitas conexión. | Registro sin conexión | |
| `auth.register.checking` | Revisando la invitación… | Registro, mientras valida el código | Estado de carga |
| `auth.back.login` | Volver a ingresar | Enlace en pantallas de invitación inválida | |
| `auth.invite.from` | Invitación de {nombre} | Registro, encabezado de la invitación | `{nombre}` = `displayName` de quien invita |
| `auth.invite.valid` | Válida hasta {fecha} · un solo uso | Registro, bajo la invitación | `{fecha}` en formato dd-mm-aaaa |
| `auth.invite.invalid.title` | Esta invitación no es válida | Registro, código inválido | `INVITATION_INVALID` |
| `auth.invite.invalid.body` | Revisa que copiaste el enlace completo o pide otra. | Idem | |
| `auth.invite.used.title` | Esta invitación ya se usó | Registro, código usado | `INVITATION_USED` |
| `auth.invite.used.body` | Cada invitación sirve una sola vez. Pide otra a quien te invitó. | Idem | |
| `auth.invite.expired.title` | Esta invitación caducó | Registro, código vencido | `INVITATION_EXPIRED` |
| `auth.invite.expired.body` | Las invitaciones duran 7 días. Pide una nueva. | Idem | Corrige «Duran 7 días» del prototipo (concordancia). Los 7 días son `INVITATION_TTL_DAYS` por defecto |
| `auth.invite.revoked.title` | Esta invitación fue retirada | Registro, código retirado | `INVITATION_REVOKED` |
| `auth.invite.revoked.body` | Quien te invitó la canceló. Pregúntale. | Idem | |
| `auth.invite.cap.title` | No hay cupo por ahora | Registro, sin cupo | `ACCOUNT_LIMIT_REACHED` |
| `auth.invite.cap.body` | Se alcanzó el máximo de cuentas. Avisa a quien te invitó. | Idem | |
| `auth.field.displayName` | Nombre visible | Alta de dueño y registro | 1 a 40 caracteres |
| `auth.error.required` | Escribe un nombre. | Error de `displayName` vacío | |
| `auth.field.user.hint` | Sin espacios. Tus amigos lo usan para invitarte. | Bajo el campo de usuario | 3 a 30 caracteres, `a-z 0-9 . _ -`, sin mayúsculas |
| `auth.error.username` | Usa de 3 a 30 letras, números, puntos, guiones o guion bajo, sin espacios. | Error de usuario inválido | Nuevo. Reemplaza el error genérico de `VALIDATION_FAILED` en ese campo |
| `auth.password.rules` | Mínimo {n} caracteres. | Bajo el campo de contraseña | `{n}` = 10 |
| `auth.error.password` | La contraseña debe tener entre 10 y 128 caracteres. | Error de contraseña fuera de rango | Nuevo |
| `auth.consent.legend` | Antes de crear la cuenta | Título del grupo de casillas | |
| `auth.consent.terms` | Acepto los términos de uso | Casilla 1 | Enlace a términos. Texto de consentimiento: revisar con `legal` |
| `auth.consent.privacy` | Acepto la política de privacidad | Casilla 2 | Enlace a privacidad. Revisar con `legal` |
| `auth.consent.age` | Declaro que soy mayor de 18 años | Casilla 3 | Revisar con `legal` (la regla de edad) |
| `auth.consent.version` | Versión {v} | Bajo cada casilla legal | `{v}` = `termsVersion` o `privacyVersion` |
| `auth.error.consent` | Marca las tres casillas para crear la cuenta. | Error de `LEGAL_ACCEPTANCE_REQUIRED` | |
| `auth.register.submit` | Crear cuenta | Registro, botón principal | |
| `auth.field.setupCode` | Código de instalación | Alta del dueño, etiqueta del campo | Lo entrega quien administra el servidor. Error: `error.SETUP_CODE_INVALID` |
| `auth.field.invitationCode` | Código de invitación | Registro, etiqueta del campo | Se rellena solo si entra por el enlace de invitación. Errores: `auth.invite.*` |

## Instalación

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `install.title` | Instalar Buffalo Gym | Guía de instalación, título | |
| `install.detecting` | Reconociendo tu dispositivo… | Guía, carga | |
| `install.done.title` | Ya está instalada | Guía, app ya instalada | |
| `install.done.body` | Abres Buffalo Gym como app propia. No hace falta nada más. | Idem | |
| `install.done.cta` | Ir a Hoy | Idem, botón | |
| `install.android.lead` | Te detectamos en Android con Chrome. | Guía Android | |
| `install.android.cta` | Instalar app | Guía Android, botón que dispara el aviso del navegador | |
| `install.android.alt` | Si no aparece la ventana: menú ⋮ de Chrome, luego «Instalar app». | Guía Android, texto alternativo | |
| `install.android.s1` | Toca el menú ⋮ de Chrome, arriba a la derecha. | Guía Android, paso 1 | |
| `install.android.s2` | Elige «Instalar app» o «Agregar a la pantalla principal». | Guía Android, paso 2 | |
| `install.android.s3` | Confirma. Buffalo Gym queda en tu lista de apps. | Guía Android, paso 3 | |
| `install.android.fail.title` | No se pudo abrir la instalación | Guía Android, si el aviso falla | |
| `install.android.fail.body` | Usa el menú de Chrome: Instalar app. | Idem | |
| `install.ios.lead` | Te detectamos en iPhone con Safari. | Guía iPhone | |
| `install.ios.s1` | Toca el botón Compartir | Guía iPhone, paso 1 (inicio) | Se une con `install.ios.s1b` |
| `install.ios.s1b` | en la barra de Safari. | Guía iPhone, paso 1 (final) | Fragmento: va justo después del ícono de Compartir |
| `install.ios.s2` | Baja y elige «Agregar a inicio». | Guía iPhone, paso 2 | |
| `install.ios.s3` | Toca «Agregar». Abre Buffalo Gym desde el ícono nuevo. | Guía iPhone, paso 3 | |
| `install.ios.browser.title` | Abre esta página en Safari | Guía iPhone, en otro navegador | |
| `install.ios.browser.body` | En iPhone solo Safari puede agregar la app al inicio. Copia el enlace y pégalo en Safari. | Idem | |
| `install.copyLink` | Copiar enlace | Botón de la guía iPhone | |
| `install.ios.limits.title` | Qué debes saber en iPhone | Guía iPhone, aviso | |
| `install.ios.limits.body` | iOS puede borrar los datos guardados en el teléfono si no la instalas o no la usas por un tiempo. Sincroniza seguido y exporta tus datos de vez en cuando. Los avisos push no están disponibles. | Idem | Frase que ya usa el prototipo; no prometer avisos |
| `install.offline` | Esta guía se ve sin conexión. Para instalar, vuelve a abrir la página con señal. | Guía, sin conexión | |
| `install.next` | Seguir: marcar «Mi gimnasio» | Guía, botón tras instalar | Selección de «Mi gimnasio» sin diseñar (pendiente de `ux`) |
| `install.dismiss` | Ahora no (no vuelve a salir por 30 días) | Guía, enlace para descartar | |
| `install.banner.title` | Instala la app | Banda de Hoy | |
| `install.banner.body` | Se abre más rápido y funciona sin señal. | Idem | |
| `install.banner.cta` | Ver cómo | Idem, botón | |
| `storage.persist.cta` | Pedir almacenamiento seguro | Botón de la guía o de la sesión | |
| `storage.persist.title` | Guarda tus datos en este teléfono | Aviso previo a la petición | Nuevo. Texto para la petición de persistencia del navegador |
| `storage.persist.body` | Así el navegador tiene menos posibilidades de borrarlos si le falta espacio. Puede pedirte permiso. | Idem | Nuevo. Frase sobre el comportamiento del navegador; confirmar con `frontend` |

## Hoy y sincronización

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `nav.today` | Hoy | Pestaña y título de Hoy | |
| `nav.exercises` | Ejercicios | Pestaña | |
| `nav.routines` | Rutinas | Pestaña | |
| `nav.progress` | Progreso | Pestaña | |
| `sync.ok` | Sincronizado | Barra de estado | |
| `sync.sending` | Enviando… | Barra de estado, mientras envía | Nuevo |
| `sync.offline.pending` | Sin conexión · {n} cambio por sincronizar / Sin conexión · {n} cambios por sincronizar | Barra de estado sin conexión | Plural |
| `sync.offline.pending.short` | {n} pendiente / {n} pendientes | Indicador compacto | Plural |
| `sync.failed` | Falló el envío · Reintentar | Barra de estado tras error | Acción dentro del texto: el botón «Reintentar» es el mismo elemento |
| `sync.expired` | Tu sesión venció. Ingresa para enviar tus cambios. | Barra de estado, sesión caída | Nuevo. Tus cambios siguen en el teléfono |
| `sync.stale7days` | Hace más de 7 días sin sincronizar. Conéctate para enviar tus cambios. | Barra de estado, dispositivo sin enviar | Nuevo. Umbral de 7 días del prototipo |
| `home.greeting` | Hola, {nombre} | Hoy, saludo | Nuevo. `{nombre}` = `displayName`; el prototipo no lo muestra, confirmar con `ux` |
| `home.next.label` | Próxima rutina | Hoy, encabezado de la tarjeta | Nuevo (MVP §8) |
| `home.next.name` | {rutina} | Hoy, nombre de la rutina | |
| `home.next.meta` | {n} ejercicio / {n} ejercicios · {n} serie / {n} series · unos {min} min | Hoy, resumen de la rutina | Plural en cada `{n}`. `{min}` es estimado |
| `home.start` | Empezar sesión | Hoy, botón principal | |
| `home.freeSession` | Entreno libre | Hoy, botón secundario | |
| `home.resume` | Sesión en curso: {rutina} | Hoy, aviso de sesión abierta | `{rutina}` puede ser «Entreno libre» |
| `home.resume.cta` | Continuar | Hoy, botón del aviso | |
| `home.error` | No se pudo sincronizar. Tus registros siguen en este teléfono. | Hoy, aviso de error | |
| `home.empty.title` | Aún no tienes rutinas | Hoy sin rutinas | |
| `home.empty.body` | Crea una rutina o entrena libre y arma el día sobre la marcha. | Idem | |
| `home.empty.create` | Crear rutina | Idem, botón | |
| `home.date` | {fecha} | Hoy, fecha | Formato «Domingo 06-12-2026»: día de la semana con mayúscula inicial y fecha dd-mm-aaaa. Se usa también en el resumen |

## Sesión de entrenamiento

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `session.title` | {rutina} | Encabezado de la sesión | Si es libre, «Entreno libre» |
| `session.finish` | Terminar | Encabezado, acción | |
| `session.finish.cta` | Terminar sesión | Pie de la sesión | |
| `session.empty.title` | Entreno libre: aún sin ejercicios | Sesión sin ejercicios | |
| `session.empty.body` | Agrega el primero y empieza a registrar. | Idem | |
| `session.exercise.add` | Agregar ejercicio | Sesión, botón | |
| `session.exercise.pos` | Ejercicio {n} de {total} | Sesión, posición en la rutina | |
| `session.exercise.name` | {nombre} | Sesión, nombre del ejercicio | Nombres largos ocupan 2 líneas |
| `session.exercise.done` | Ejercicio completo | Sesión, acción | |
| `session.exercise.swap` | Cambiar ejercicio | Sesión, acción | Nuevo (MVP §8) |
| `session.note` | Nota: {nota} | Sesión, nota del ejercicio | Texto libre del usuario |
| `session.rest.title` | Descanso | Sesión, temporizador | |
| `session.rest.skip` | Saltar descanso | Sesión, temporizador | |
| `session.set.label` | Serie {n} de {total} | Sesión, serie actual | |
| `session.set.add` | Agregar serie | Sesión, acción | Nuevo (MVP §8) |
| `session.set.done` | Serie hecha | Sesión, acción principal de la serie | |
| `session.set.warmup` | Marcar calentamiento | Sesión, casilla de la serie | Los calentamientos no cuentan en récords |
| `session.last` | La última vez: {peso} × {reps} | Sesión, referencia previa | Nuevo en el texto (MVP §8). `{peso}` lleva la unidad, p. ej. «62,5 kg» |
| `session.record` | Récord: {peso} × {reps} | Sesión, si la serie bate un récord | Nuevo (MVP §8). Confirmar con `ux` si se muestra |
| `session.reps.unit` | reps | Sesión, unidad del campo de repeticiones | Minúscula |
| `session.step.label` | Paso: | Sesión, etiqueta del campo de paso (tiempo o distancia) | Minúscula final del campo |
| `session.error.invalidNumber` | Escribe un peso mayor que 0. No se guardó. | Sesión, valor no válido | |
| `session.error.storage.title` | No se puede guardar en este teléfono | Sesión, almacenamiento lleno o bloqueado | |
| `session.error.storage` | El almacenamiento está lleno o bloqueado. Lo que registres ahora podría perderse. Libera espacio o exporta la sesión. | Idem | |
| `session.error.storage.cta` | Exportar sesión | Idem, botón | |
| `session.discard` | Descartar sesión | Sesión, menú y resumen | |
| `session.discard.title` | ¿Descartar la sesión? | Diálogo de confirmación | |
| `session.discard.confirm` | Se perderán las series registradas. No se puede deshacer. | Diálogo | |
| `session.discard.keep` | Seguir entrenando | Diálogo, botón secundario | |
| `session.discard.cta` | Descartar | Diálogo, botón destructivo | |

## Resumen de la sesión

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `summary.title` | Resumen de la sesión | Encabezado | |
| `summary.saving` | Guardando la sesión… | Estado de carga | |
| `summary.saved` | Sesión guardada. | Confirmación | |
| `summary.saved.offline` | Guardada en este teléfono. Se enviará cuando vuelva la señal. | Confirmación sin conexión | |
| `summary.empty.title` | No registraste series | Resumen vacío | |
| `summary.empty.body` | Puedes volver a la sesión o descartarla. | Idem | |
| `summary.empty.back` | Volver a la sesión | Idem, botón | |
| `summary.error.title` | No se pudo guardar en este teléfono | Error al guardar | |
| `summary.error.retry` | Reintentar | Error al guardar, botón | |
| `summary.min` | minutos | Estadística, unidad | Va junto a `{n}` en la tarjeta |
| `summary.sets` | series | Estadística, unidad | |
| `summary.volume` | {n} {unit} movidos | Estadística de volumen | `{unit}` = kg o lb |
| `summary.exercises` | Ejercicios | Encabezado de la lista | |
| `summary.records` | Récords de hoy | Sección de récords | |
| `summary.record.weight` | Mayor peso | Etiqueta del récord | |
| `summary.edit` | Corregir series | Acción | |
| `summary.save` | Guardar sesión | Botón principal | |

## Catálogo y ejercicios propios

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `catalog.title` | Ejercicios | Encabezado de la lista | |
| `catalog.search.label` | Buscar ejercicio | Etiqueta accesible del campo | Visible solo para lectores de pantalla |
| `catalog.search.placeholder` | Buscar por nombre o alias | Campo de búsqueda | Límite: una línea |
| `catalog.myGym` | Mi gimnasio | Filtro | |
| `catalog.count` | {n} ejercicio / {n} ejercicios | Contador de resultados | Plural |
| `catalog.downloading` | Descargando el catálogo… {n} % | Carga del catálogo | `{n}` = porcentaje |
| `catalog.error.title` | La descarga quedó incompleta | Error del catálogo | |
| `catalog.error.body` | Mostramos lo que alcanzó a bajar. | Idem | |
| `catalog.error.retry` | Reintentar | Idem, botón | |
| `catalog.empty.title` | No encontramos ese ejercicio | Búsqueda sin resultados | |
| `catalog.empty.body` | Prueba con otro nombre o crea uno propio. | Idem | |
| `catalog.empty.clear` | Limpiar filtros | Idem, botón | Clave única; `catalog.clear` del MVP es la misma acción |
| `catalog.empty.create` | Crear ejercicio propio | Idem, botón | |
| `exercise.howTo` | Cómo se hace | Ficha del ejercicio, sección | Nuevo (MVP §8) |
| `exercise.history` | Historial | Ficha del ejercicio, sección | Nuevo (MVP §8) |
| `exercise.note` | Nota | Ficha del ejercicio, sección | Nuevo (MVP §8) |
| `exercise.addToRoutine` | Agregar a rutina | Ficha del ejercicio, acción | Nuevo (MVP §8) |
| `exercise.noImage` | Sin imagen por ahora | Ficha, sin ilustración | Nuevo. La fase 1 no tiene imágenes |
| `exercise.attribution` | Datos: {fuente}, licencia {licencia} | Pie de la ficha | Nuevo (MVP §8). `{fuente}` y `{licencia}` vienen de `sources` del catálogo |
| `exercise.new.title` | Ejercicio propio | Formulario, título | |
| `exercise.offline` | Puedes crearlo sin señal. Se guarda aquí y se envía después. | Formulario sin conexión | |
| `exercise.field.name` | Nombre | Formulario | |
| `exercise.error.name` | Escribe un nombre. | Error de nombre vacío | |
| `exercise.field.muscle` | Músculo principal | Formulario | |
| `exercise.error.muscle` | Elige el músculo principal. | Error | |
| `exercise.field.equipment` | Equipamiento | Formulario | |
| `exercise.error.equipment` | Elige al menos un equipamiento. | Error | |
| `exercise.field.type` | Cómo se registra | Formulario, tipo de registro | Opciones pendientes (ver Pendientes) |
| `exercise.field.alias` | Alias (opcional) | Formulario | |
| `exercise.field.alias.hint` | Sirve para encontrarlo al buscar. Solo tú lo ves. | Bajo el campo | |
| `exercise.field.note` | Nota (opcional) | Formulario | |
| `exercise.field.note.hint` | Hasta 1.000 caracteres. Solo tú la ves. | Bajo el campo | Límite `LIMIT_NOTE_CHARS` (1.000 en el prototipo) |
| `exercise.error.limit` | Llegaste al límite de {n} ejercicios propios. Borra alguno para crear otro. | Formulario, límite | `{n}` = 200 (`LIMIT_CUSTOM_EXERCISES`) |
| `exercise.save` | Guardar ejercicio | Formulario, botón | |

## Rutinas

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `routines.new` | Nueva rutina | Lista de rutinas, acción | |
| `routines.empty.title` | Aún no tienes rutinas | Lista vacía | |
| `routines.empty.body` | Una rutina es tu plan: ejercicios, series y descansos. | Idem | |
| `routines.empty.cta` | Crear mi primera rutina | Idem, botón | |
| `routines.error` | No se pudieron traer tus rutinas nuevas | Lista, error de carga | |
| `routines.error.body` | Ves las que están en este teléfono. | Idem | |
| `routines.offline` | Puedes editar sin señal. Los cambios quedan pendientes. | Lista sin conexión | |
| `routines.error.limit` | Llegaste al límite de {n} rutinas. | Formulario, límite | `{n}` = 100 (`LIMIT_ROUTINES`) |
| `routines.field.name` | Nombre de la rutina | Formulario | |
| `routines.error.name` | Falta el nombre de la rutina. | Error | |
| `routines.exercises` | Ejercicios | Formulario, sección | |
| `routines.noExercises` | Esta rutina no tiene ejercicios todavía. | Formulario, vacío | |
| `routines.addExercise` | Agregar ejercicio | Formulario, acción | |
| `routines.error.exercises` | Agrega al menos un ejercicio. | Error al guardar | |
| `routines.save` | Guardar rutina | Formulario, botón | |
| `routines.history.note` | Cambiar o borrar una rutina no modifica tu historial. | Formulario, nota | |
| `routines.menu.title` | Rutina | Menú de la rutina, título | |
| `routines.edit` | Editar | Menú | |
| `routines.duplicate` | Duplicar | Menú | |
| `routines.delete` | Eliminar | Menú | |
| `routines.delete.title` | ¿Eliminar la rutina? | Diálogo | |
| `routines.delete.body` | Tu historial no cambia. Podrás deshacerlo unos segundos. | Diálogo | |
| `routines.delete.cta` | Eliminar | Diálogo, botón destructivo | |
| `routines.deleted` | Rutina eliminada. | Aviso tras eliminar | Nuevo. Deshacer del MVP, pendiente de diseño |
| `routines.undo` | Deshacer | Aviso tras eliminar, botón | Nuevo |

## Progreso

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `progress.error` | No se pudo traer lo nuevo | Error de carga | |
| `progress.error.body` | Ves lo guardado en este teléfono. | Idem | |
| `progress.empty.title` | Aún no hay sesiones | Progreso vacío | |
| `progress.empty.body` | Cuando termines tu primera sesión verás aquí tus récords y tu historial. | Idem | |
| `progress.empty.cta` | Ir a entrenar | Idem, botón | |
| `progress.friends.title` | Compararte con amigos | Tarjeta | |
| `progress.friends.body` | Solo ven lo que tú decidas compartir. | Idem | |
| `progress.records` | Récords recientes | Sección | |
| `progress.history` | Historial | Sección | |

## Cuenta y ajustes

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `account.title` | Cuenta y ajustes | Encabezado | |
| `account.error.title` | No se pudo guardar el cambio | Error al guardar un ajuste | |
| `account.error.body` | Volvimos a la configuración anterior. Prueba de nuevo. | Idem | |
| `account.offline` | Sin conexión: tus ajustes se guardan aquí y se envían después. Borrar la cuenta necesita conexión. | Ajustes sin conexión | |
| `account.role.owner` | Dueño | Rol | |
| `account.role.member` | Miembro | Rol | |
| `account.units` | Unidad de peso | Ajuste | |
| `account.units.hint` | 100 kg = 220,5 lb. Tu historial no cambia: solo cómo se muestra. | Bajo el ajuste | Ejemplo fijo del prototipo |
| `account.units.steps` | Pasos del peso: 1,25, 2,5 y 5 kg. | Bajo el ajuste | Los pasos dependen de `{unit}`; la regla está en `units.ts`. Confirmar los valores en lb con `ux` |
| `account.theme` | Apariencia | Ajuste | |
| `account.theme.dark` | Oscuro | Opción de tema (por defecto) | Nuevo. Valor `dark` |
| `account.theme.light` | Claro | Opción de tema | Nuevo. Valor `light` |
| `account.theme.system` | Seguir al sistema | Opción de tema | Nuevo. Valor `system` (usa `prefers-color-scheme`) |
| `account.social` | Amigos | Sección | |
| `account.friends.sub` | {n} solicitud pendiente / {n} solicitudes pendientes | Fila de amigos | Plural |
| `account.device` | Este teléfono | Fila de dispositivo | |
| `account.install.sub` | Guía para tu dispositivo | Fila de instalación | |
| `account.devices.sub` | {n} dispositivo / {n} dispositivos | Fila de dispositivos | Plural |
| `account.data` | Mis datos | Sección | |
| `account.export` | Exportar mis datos | Fila | |
| `account.export.sub` | JSON y CSV | Fila | |
| `account.privacy.sub` | Qué se guarda y quién lo ve | Fila | No es texto legal; redacción de `ux` |
| `account.admin` | Administración | Fila (solo dueño) | |
| `account.admin.sub` | {n} de {max} cuentas | Fila de administración | `{max}` = `maxAccounts` |
| `account.session` | Sesión | Sección | |
| `account.logout` | Cerrar sesión | Fila | |
| `account.delete` | Borrar mi cuenta | Fila | |
| `account.delete.offline` | Borrar la cuenta requiere conexión. | Bajo la fila, sin conexión | |
| `account.delete.title` | Borrar mi cuenta | Diálogo | |
| `account.delete.body` | Se borrarán tus datos del servidor y de este teléfono, y tus conexiones. No se puede deshacer. Exporta tus datos antes si los quieres. | Diálogo | |
| `account.delete.owner` | Eres el dueño y hay otras personas con cuenta. Antes de borrar la tuya, traspasa el rol de dueño. | Diálogo, dueño | |
| `account.delete.transfer` | Traspasar el rol de dueño | Diálogo, enlace | |
| `account.delete.confirmLabel` | Escribe tu usuario para confirmar | Campo del diálogo | Equivale a `account.delete.confirm` del MVP |
| `account.delete.cta` | Borrar para siempre | Diálogo, botón destructivo | Solo activo si el usuario coincide |
| `account.password.title` | Cambiar contraseña | Pantalla de cambio de contraseña, título | También sirve para el cambio obligatorio (`error.PASSWORD_CHANGE_REQUIRED`) |
| `account.password.current` | Contraseña actual | Cambio de contraseña, campo | |
| `account.password.new` | Contraseña nueva | Cambio de contraseña, campo | Mismas reglas que `auth.password.rules` y `auth.error.password` |
| `account.password.submit` | Cambiar contraseña | Cambio de contraseña, botón principal | |
| `account.error.password` | La contraseña no es correcta. | Cambio de contraseña o borrar la cuenta, si `INVALID_CREDENTIALS` | Variante de `error.INVALID_CREDENTIALS` para pantallas con contraseña actual |
| `account.legal.terms` | Términos de uso | Cuenta, enlace a los términos | |
| `common.copied` | Copiado | Aviso breve tras copiar un enlace o código | Confirmación tras `common.copy`. Anunciar también a lectores de pantalla |
| `admin.tab.invites` | Invitaciones | Administración, pestaña | |
| `admin.tab.users` | Usuarios | Administración, pestaña | |
| `admin.tab.limits` | Límites | Administración, pestaña | |
| `admin.cap.down` | Bajar el tope | Administración, botón de cupo (etiqueta accesible) | |
| `admin.cap.up` | Subir el tope | Administración, botón de cupo (etiqueta accesible) | |
| `admin.cap.value` | {n} de {max} | Administración, valor del cupo | `{n}` = cuentas activas, `{max}` = `maxAccounts` |
| `admin.invite.status.pending` | Pendiente | Lista de invitaciones, estado | |
| `admin.invite.status.used` | Usada | Lista de invitaciones, estado | |
| `admin.invite.status.expired` | Caducada | Lista de invitaciones, estado | |
| `admin.invite.status.revoked` | Retirada | Lista de invitaciones, estado | |
| `admin.invite.revoke` | Retirar | Invitación pendiente, botón | Anula la invitación; no borra la cuenta de nadie |
| `admin.invite.expires` | Vence {fecha} | Invitación pendiente, fecha | `{fecha}` en dd-mm-aaaa |
| `admin.invite.created` | Creada {fecha} | Invitación, fecha de creación | `{fecha}` en dd-mm-aaaa |
| `admin.invite.usedBy` | Usada por {nombre} | Invitación usada | `{nombre}` = `displayName` de quien se registró |
| `admin.invite.link` | Enlace de invitación | Invitación recién creada, etiqueta del enlace | Se muestra completo solo una vez (`admin.invite.shown`) |
| `admin.invite.cap` | Para reactivar, primero hay que liberar un cupo. | Reactivar con el tope lleno | Usado con `error.ACCOUNT_LIMIT_REACHED` |
| `admin.user.active` | Activa | Lista de usuarios, estado | |
| `admin.user.disabled` | Desactivada | Lista de usuarios, estado | |
| `admin.user.reactivate` | Reactivar | Usuario desactivado, botón | Si no hay cupo, ver `admin.invite.cap` |
| `admin.user.meta` | @{usuario} · alta {fecha} · {n} dispositivo / @{usuario} · alta {fecha} · {n} dispositivos | Lista de usuarios, línea secundaria | Plural por `{n}` (dispositivos). `{fecha}` en dd-mm-aaaa |
| `admin.transfer.open` | Traspasar el rol de dueño | Administración, acción para abrir el traspaso | Mismo texto que `admin.transfer.title` |

## Cierre de sesión

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `logout.title` | ¿Cerrar sesión? | Diálogo | |
| `logout.body` | Tus datos quedan guardados y los verás al volver a ingresar. | Diálogo | |
| `logout.cta` | Cerrar sesión | Diálogo, botón | |
| `logout.pending.title` | Tienes cambios sin enviar | Diálogo con cambios pendientes | |
| `logout.pending.body` | {n} cambio no se ha sincronizado. Si cierras sesión ahora, se perderán. / {n} cambios no se han sincronizado. Si cierras sesión ahora, se perderán. | Idem | Plural |
| `logout.pending.keep` | Esperar y sincronizar | Idem, botón principal | |
| `logout.pending.discard` | Cerrar sesión y descartar {n} cambios | Idem, botón destructivo | Plural: «descartar 1 cambio» |

## Dispositivos

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `devices.title` | Mis dispositivos | Encabezado | |
| `devices.error` | No se pudo traer la lista. Ves este teléfono. | Error de carga | |
| `devices.offline` | Sin conexión: ves solo lo que sabe este teléfono. | Sin conexión | |
| `devices.current` | Este dispositivo | Etiqueta del dispositivo actual | |
| `devices.rename` | Cambiar nombre | Acción | |
| `devices.fix` | Corregir tipo | Acción | Aparece dos veces en el prototipo; misma clave |
| `devices.stale` | Hace más de 7 días que no sincroniza. Ábrela con señal para enviar sus {n} cambios. | Fila de dispositivo | Plural en «cambio/cambios» |
| `devices.note` | Cerrar sesión a distancia llegará más adelante. | Pie de la lista | |

## Legal (texto marcador)

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `privacy.title` | Borrador 0-draft | Pantalla y fila de privacidad y términos | Provisional del prototipo: «Privacidad y términos». Redacción real: `legal` |
| `legal.privacy.summary.title` | Borrador 0-draft | Privacidad, sección 1 | Provisional: «Qué datos se guardan» |
| `legal.privacy.summary.body` | Borrador 0-draft | Idem | Provisional: «{legal.privacy.summary}: tu nombre visible, usuario, entrenamientos, rutinas, notas, tus dispositivos y lo que compartes con tus amigos.» Variable de `legal` |
| `legal.privacy.who.title` | Borrador 0-draft | Privacidad, sección 2 | Provisional: «Quién puede verlos» |
| `legal.privacy.who.body` | Borrador 0-draft | Idem | Provisional: «{legal.privacy.who}: solo las conexiones que tú autorizas. El dueño, como administrador técnico, puede tener acceso técnico a la base de datos.» |
| `legal.terms.title` | Borrador 0-draft | Privacidad, aceptación registrada | Provisional: «Aceptación registrada» |
| `legal.page.draft` | Borrador: requiere revisión de un abogado humano. | Franja superior de las páginas legales | No es contenido legal: es el aviso de estado. Se quita cuando `legal` publique la versión final. Mismo texto que el marcador de `docs/legal/*` |
| `legal.page.version` | Versión {v} | Encabezado de la página legal | `{v}` = versión legal vigente |
| `legal.page.terms` | Términos de uso | Título de la página de términos | |
| `legal.page.privacy` | Aviso de privacidad | Título de la página de privacidad | |

## Administración (solo dueño)

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `admin.title` | Invitaciones y usuarios | Encabezado | |
| `admin.denied.title` | Solo el dueño puede ver esto | Miembro entra a administración | |
| `admin.denied.body` | Si necesitas algo, pídeselo a quien administra Buffalo Gym. | Idem | |
| `common.back.home` | Volver a Hoy | Idem, botón | |
| `admin.offline` | La administración necesita conexión. | Sin conexión | |
| `admin.error` | No se pudo cargar la lista | Error de carga | |
| `admin.cap.label` | Cuentas activas | Indicador de cupo | |
| `admin.cap.hint` | Tope máximo, configurable | Bajo el indicador | |
| `admin.invite.new` | Invitar a alguien | Acción de invitaciones | |
| `admin.invite.empty.title` | Aún no invitaste a nadie | Invitaciones vacías | |
| `admin.invite.empty.body` | Crea una invitación y compártela por tu mensajería. Sirve una vez y dura 7 días. | Idem | |
| `admin.invite.limit` | Hasta {n} invitaciones pendientes a la vez. | Aviso al llegar al tope | `{n}` = 5 (`LIMIT_PENDING_INVITATIONS`) |
| `admin.invite.new.title` | Nueva invitación | Diálogo | |
| `admin.invite.expiry` | Dura {n} días | Diálogo, vigencia | `{n}` = 7 (`INVITATION_TTL_DAYS`) |
| `admin.invite.once` | Sirve una sola vez. La persona deberá aceptar los términos. | Diálogo | |
| `admin.invite.create` | Crear invitación | Diálogo, botón | |
| `admin.invite.shown` | Cópiala ahora y envíala por tu mensajería. No se vuelve a mostrar completa. | Diálogo tras crear | El código se muestra una sola vez |
| `common.copy` | Copiar | Botón de copiar código o clave | |
| `admin.users.empty` | Solo estás tú por ahora. | Lista de usuarios | |
| `admin.users.note` | Ves quién tiene cuenta, no sus entrenamientos. | Pie de la lista | |
| `admin.reset.title` | Restablecer contraseña | Diálogo | |
| `admin.reset.body` | Se cerrarán las sesiones de esta persona y deberá cambiar la clave al ingresar. | Diálogo | |
| `admin.reset.cta` | Restablecer | Diálogo, botón | |
| `admin.reset.shown` | Clave temporal. Se muestra una sola vez. | Diálogo tras restablecer | |
| `admin.deactivate.title` | ¿Desactivar la cuenta? | Diálogo | |
| `admin.deactivate.body` | No podrá ingresar. Sus datos se conservan hasta que se borren a pedido. | Diálogo | |
| `admin.deactivate.cta` | Desactivar | Diálogo, botón | |
| `admin.transfer.title` | Traspasar el rol de dueño | Diálogo | |
| `admin.transfer.body` | La otra persona será la dueña y tú pasarás a ser miembro. | Diálogo | |
| `admin.transfer.pick` | Elige a quién | Campo | |
| `admin.transfer.cta` | Traspasar | Diálogo, botón | |
| `admin.limit.exercises` | Ejercicios propios por persona | Límites | |
| `admin.limit.routines` | Rutinas por persona | Límites | |
| `admin.limit.note` | Largo de las notas | Límites | |
| `admin.limit.invites` | Invitaciones pendientes | Límites | |
| `admin.limit.hint` | Se cambian en la configuración del servidor, no desde la app. | Pie de límites | |

## Amigos y conexiones

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `friends.title` | Amigos y conexiones | Encabezado | |
| `friends.offline` | Las conexiones necesitan conexión. Este teléfono no guarda datos de otras personas. | Sin conexión | |
| `friends.error` | No se pudo traer tus conexiones | Error de carga | |
| `friends.empty.title` | Aún no te conectas con nadie | Vacío | |
| `friends.empty.body` | Invita a un amigo por su nombre de usuario. No se comparte nada hasta que cada uno lo decida. | Idem | |
| `friends.invite` | Invitar a un amigo | Acción | |
| `friends.requests` | Solicitudes | Sección | |
| `friends.request.body` | Antes de aceptar, mira qué implica. | Sección | |
| `friends.request.review` | Revisar solicitud | Acción | |
| `friends.connected` | Conectados | Sección | |
| `friends.row.sees` | Ves: {vista} · Te ve: {vista} | Fila de conexión | `{vista}` = «récords», «constancia», «récords y constancia» o «nada» |
| `friends.row.none` | Aún no comparten nada | Fila sin nada compartido | |
| `friends.sent` | Invitaciones enviadas | Sección | |
| `friends.sent.waiting` | Esperando respuesta | Fila | |
| `friends.sent.cancel` | Cancelar | Fila, acción | |
| `friends.invite.title` | Invitar a un amigo | Diálogo | |
| `friends.invite.body` | Escribe su nombre de usuario. Si acepta, podrán elegir qué compartir. Por defecto no se comparte nada. | Diálogo | |
| `friends.invite.field` | Nombre de usuario | Campo | |
| `friends.invite.cta` | Enviar invitación | Diálogo, botón | |
| `friends.invite.notFound` | No encontramos a nadie con ese nombre de usuario. | Error de `NOT_FOUND` al invitar | Nuevo. No confirma si la cuenta existe fuera de la búsqueda exacta |
| `friends.invite.self` | No puedes invitarte a ti mismo. | Error de `VALIDATION_FAILED` al invitar | Nuevo |
| `friends.accept.title` | {nombre} quiere conectarse | Diálogo de solicitud | |
| `friends.accept.body` | Si aceptas, ustedes podrán ver lo que cada uno decida compartir. | Idem | |
| `friends.accept.can` | {nombre} podrá ver, solo si tú lo activas: tus récords y tu constancia. | Idem | |
| `friends.accept.never` | Nunca verá tus notas, alias, ejercicios propios, peso corporal ni el detalle de tus sesiones. | Idem | |
| `friends.accept.default` | Al aceptar, no se comparte nada. Tú eliges después, y puedes retirarlo cuando quieras. | Idem | |
| `friends.accept.cta` | Aceptar conexión | Idem, botón | |
| `friends.accept.reject` | Rechazar | Idem, botón secundario | |
| `friend.offline` | Sin conexión: no puedes cambiar lo que compartes. Se hace en línea para que el cambio llegue enseguida. | Detalle de conexión sin conexión | |
| `friend.error` | No se pudo guardar el cambio | Error al cambiar lo compartido | |
| `friend.error.body` | Lo que comparte no cambió. Prueba de nuevo. | Idem | |
| `friend.empty.title` | No compartes nada con {nombre} | Detalle, sin nada compartido | |
| `friend.empty.body` | Por defecto no ve nada. Si quieres, activa lo que prefieras. | Idem | |
| `friend.empty.cta` | Elegir qué compartir | Idem, botón | |
| `friend.lead` | Tú decides qué ve {nombre}. Puedes cambiarlo o retirarlo cuando quieras. | Detalle, encabezado | |
| `friend.sees.you` | Lo que {nombre} ve de ti | Sección | |
| `friend.sees.her` | Lo que tú ves de {nombre} | Sección | |
| `friend.compare` | Comparar con {nombre} | Acción | |
| `friend.stop.title` | Dejar de compartir | Sección | |
| `friend.stop` | Dejar de compartir o eliminar la conexión | Acción | |
| `friend.revoke.title` | Dejar de compartir con {nombre} | Diálogo | |
| `friend.revoke.body` | {nombre} dejará de ver tus datos desde su próxima consulta y recibirá un aviso neutro. No guarda nada tuyo en su teléfono. | Diálogo | |
| `friend.revoke.all` | Dejar de compartir todo | Diálogo, botón | |
| `friend.revoke.remove` | Eliminar la conexión | Diálogo, botón destructivo | |
| `share.records` | Récords | Casilla de lo que se comparte | |
| `share.records.hint` | Tu mayor peso y tus mejores repeticiones por ejercicio. | Bajo la casilla | |
| `share.consistency` | Constancia | Casilla | |
| `share.consistency.hint` | Cuántas sesiones haces por semana, últimas 4 semanas. | Bajo la casilla | |
| `share.hide.title` | Ocultar ejercicios concretos | Sección | |
| `share.never.title` | Nunca se comparte | Aviso | |
| `share.never.body` | Notas, alias, ejercicios propios, peso corporal ni el detalle de tus sesiones. | Idem | |
| `share.delay` | {nombre} ve el cambio en su próxima consulta (hasta 60 segundos). | Tras cambiar lo compartido | |

## Comparación

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `compare.title` | Tú y {nombre} | Encabezado | |
| `compare.offline` | Comparar necesita conexión. Este teléfono no guarda datos de otras personas. | Sin conexión | |
| `compare.loading` | Consultando lo que {nombre} compartió… | Carga | |
| `compare.error.title` | No se pudo consultar | Error | |
| `compare.error.body` | Revisa tu conexión y prueba de nuevo. | Idem | |
| `compare.stopped.title` | {nombre} dejó de compartir | Estado de conexión sin datos | |
| `compare.stopped.body` | Ya no puedes ver sus datos. Tus datos siguen siendo solo tuyos. | Idem | |
| `compare.empty.title` | Sin datos para comparar | Ejercicio sin datos | |
| `compare.empty.body` | Aún no hay datos de este ejercicio para comparar. | Idem | |
| `compare.exercise` | Ejercicio | Selector | |
| `compare.you` | Tú | Columna propia | |
| `compare.best` | Tu mejor marca | Columna propia (récord) | |
| `compare.best.peer` | Su mejor marca | Columna de la otra persona | Nuevo. El prototipo usa la misma clave; se separa por contexto |
| `compare.maxweight` | Mayor peso | Fila | |
| `compare.repsByWeight` | Más repeticiones por peso | Fila | |
| `compare.weekly` | Sesiones por semana, últimas 4 semanas | Gráfico | |
| `compare.weekly.hint` | Semanas desde el lunes. La barra rayada es {nombre}. | Bajo el gráfico | Descripción para accesibilidad (la barra rayada se ve también en el texto) |

## Comunes

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `common.retry` | Reintentar | Errores de carga | |
| `common.close` | Cerrar | Diálogos | |
| `common.cancel` | Cancelar | Diálogos | |
| `common.back` | Volver | Encabezados de detalle | |
| `app.name` | Buffalo Gym | Título de la app, instalación | Nombre propio; no se traduce |
| `app.loading` | Cargando… | Estado de carga (lector de pantalla) | |
| `shell.skip` | Saltar al contenido | Primer enlace de teclado | Visible solo al recibir foco |
| `nav.label` | Navegación principal | Etiqueta accesible de la barra de pestañas | Solo lectores de pantalla |
| `common.showPassword` | Mostrar contraseña | Botón del campo de contraseña (etiqueta accesible) | |
| `common.hidePassword` | Ocultar contraseña | Botón del campo de contraseña (etiqueta accesible) | Alterna con `common.showPassword` |
| `pwa.update.title` | Hay una versión nueva | Aviso de actualización de la app | |
| `pwa.update.cta` | Actualizar | Aviso de actualización, botón | Recarga la app con la versión nueva. Confirmar con `frontend` cómo se comporta sin conexión |
| `picker.title` | Agregar ejercicio | Selector de ejercicios, título | |
| `picker.hint` | Tus favoritos y los que más usas, primero. | Selector, pie | |

## Pendientes

- `exercise.steps.*` (pasos de ejecución): es contenido del catálogo, no texto de interfaz. No se traduce aquí; decidir su origen con `pm` y `datos-ia`.
- `exercise.field.type`: faltan las opciones de tipo de registro (valores de `trackingType`). Pendiente de `arquitecto` o `ux`.
- Textos legales: `privacy.*` y `legal.*` llevan `Borrador 0-draft`; `legal` los redacta. Los consentimientos (`auth.consent.*`, `auth.error.consent`) también requieren revisión de `legal`.
- Textos nuevos sin pantalla en el prototipo (decisión de `ux`): `home.greeting`, `session.record`, `routines.deleted`, `routines.undo`, `account.error.password`, texto de cambio de contraseña (`error.PASSWORD_CHANGE_REQUIRED`), límite de notas.
- Claves del MVP §8 unidas a otra clave: `home.empty` → `home.empty.title`/`.body`; `install.guide.*` → `install.*`; `catalog.clear` → `catalog.empty.clear`; `account.delete.confirm` → `account.delete.confirmLabel`; `catalog.count` queda con plural.
- `auth.error.throttle` dice 15 minutos: coincide con el freno de ingreso (ADR 0005, 900 s). Si se quiere `{n}` con la duración real, `frontend` debe pasar `n` y actualizar `auth-pages.test.tsx` y el E2E (propuesta en la tabla).
- `admin.invite.revoke` = «Retirar», pero `error.INVITATION_LIMIT_REACHED` dice «cancela alguna». Unificar en «retira» requiere cambiar `AdminPage.test.tsx` (decisión de `ux`).
- `pwa.update.*`, `admin.invite.*` y `account.password.*`: confirmar con `frontend` la conducta sin conexión de la actualización y el flujo de cambio de contraseña obligatorio (`error.PASSWORD_CHANGE_REQUIRED` lleva a esa pantalla).
- `error.DEVICE_LIMIT_REACHED` depende de `DELETE /devices` (Should, RD-02). Si no entra en el MVP, cambiar el texto.
- `error.PAYLOAD_TOO_LARGE`: confirmar con `frontend` si el cliente divide los envíos.
- `storage.persist.title` y `storage.persist.body` describen el comportamiento del navegador; confirmar con `frontend`.

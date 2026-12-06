# Mensajes para los códigos de error de la API (es-CL, «tú»)

Fuente: «Contrato de API» de [architecture.md](../../architecture.md#contrato-de-api), incluidos los códigos de sincronización (`/sync`) y de conexiones y compartir (`/connections`, `/compare`, `sharing`). La clave es `error.<CODE>`. Cuando el mismo código necesita un texto distinto según la pantalla, se añade una clave específica en [textos-es-CL.md](textos-es-CL.md) y aquí se indica en la nota.

Reglas: el texto dice qué pasó y qué hacer; no culpa a la persona, no muestra detalles técnicos ni nombres de campos internos, y no confirma si una cuenta existe (`INVALID_CREDENTIALS`, `NOT_FOUND`). Si un código no está en esta tabla, el cliente muestra `error.INTERNAL`.

## Comunes

| Clave | Texto | Notas |
|---|---|---|
| `error.VALIDATION_FAILED` | Revisa los datos marcados en rojo. | 400. Los campos se marcan con `details.fieldErrors`; los textos por campo están en `auth.error.*` y `exercise.error.*` |
| `error.UNAUTHENTICATED` | Tu sesión terminó. Ingresa de nuevo para seguir. | 401. Los cambios pendientes se conservan en este teléfono |
| `error.FORBIDDEN` | No tienes permiso para hacer esto. | 403. Si es sobre ti mismo en administración, usar la misma frase |
| `error.ORIGIN_NOT_ALLOWED` | No pudimos verificar la solicitud. Recarga la página e intenta de nuevo. | 403. Nunca mencionar «origen» ni cabeceras |
| `error.PASSWORD_CHANGE_REQUIRED` | Antes de seguir, cambia tu contraseña. | 403. Lleva a «Cambiar contraseña»; el flujo de cambio no está en el prototipo (pendiente de `ux`) |
| `error.NOT_FOUND` | No encontramos eso. Quizá ya no existe. | 404. Texto genérico; ver `friends.invite.notFound` para invitar |
| `error.PAYLOAD_TOO_LARGE` | Son demasiados datos para enviar de una vez. Intenta de nuevo; no se perdió nada. | 413. Confirmar con `frontend` si el cliente divide los envíos (límite de sincronización: 500 mutaciones o 1 MB) |
| `error.RATE_LIMITED` | Hiciste muchas solicitudes seguidas. Espera {n} segundos y vuelve a probar. | 429 con `Retry-After`; `{n}` = segundos. Plural: «1 segundo» / «{n} segundos». En el ingreso se usa `auth.error.throttle` (con la espera formateada: minutos u horas si corresponde) |
| `error.INTERNAL` | Algo salió mal de nuestro lado. Tus datos siguen en este teléfono. Intenta de nuevo en un rato. | 500. No mostrar el código ni el mensaje técnico |

## Ingreso, registro y cuenta

| Clave | Texto | Notas |
|---|---|---|
| `error.SETUP_ALREADY_DONE` | Esta instalación ya tiene dueño. Ingresa con tu cuenta. | 409 en `POST /auth/setup`. Enlace a ingreso |
| `error.SETUP_CODE_INVALID` | El código de instalación no es válido. Revísalo con quien administra el servidor. | 403 en `POST /auth/setup` |
| `error.LEGAL_ACCEPTANCE_REQUIRED` | Acepta los términos y la política de privacidad para continuar. | 400. Muestra `auth.error.consent` en el formulario |
| `error.INVITATION_INVALID` | Esta invitación no es válida. Revisa que copiaste el enlace completo o pide otra. | 400. Igual a `auth.invite.invalid.*` |
| `error.INVITATION_USED` | Esta invitación ya se usó. Pide otra a quien te invitó. | 409. Igual a `auth.invite.used.*` |
| `error.INVITATION_EXPIRED` | Esta invitación caducó. Pide una nueva. | 410. Igual a `auth.invite.expired.*` |
| `error.INVITATION_REVOKED` | Esta invitación fue retirada. Pregúntale a quien te invitó. | 410. Igual a `auth.invite.revoked.*` |
| `error.INVITATION_LIMIT_REACHED` | Ya tienes {n} invitaciones pendientes. Espera a que las usen o cancela alguna. | 409. `{n}` = 5. Plural. Pantalla de administración |
| `error.ACCOUNT_LIMIT_REACHED` | Se alcanzó el máximo de cuentas. Avisa a quien te invitó. | 409. Al reactivar en administración: «Para reactivar, primero hay que liberar un cupo.» (usar `admin.invite.cap`) |
| `error.USERNAME_TAKEN` | Ese nombre de usuario ya existe. Prueba con otro. | 409 en registro |
| `error.INVALID_CREDENTIALS` | Usuario o contraseña incorrectos. | 401. Igual a `auth.error.credentials`. En cambio de contraseña o en borrar la cuenta: «La contraseña no es correcta.» (clave extra `account.error.password`, pendiente de `ux`) |
| `error.ACCOUNT_DISABLED` | Tu cuenta está desactivada. Pregúntale a quien administra Buffalo Gym. | 403 solo con la contraseña correcta. En traspaso: «Esa cuenta está desactivada. Elige a otra persona.» (pendiente de `ux`) |
| `error.ACCOUNT_NOT_DISABLED` | Para borrar una cuenta, primero hay que desactivarla. | 409 en administración |
| `error.DEVICE_LIMIT_REACHED` | Esta cuenta ya tiene el máximo de dispositivos. Quita uno en Mis dispositivos. | 409 al ingresar. Depende de `DELETE /devices` (prioridad Should, RD-02); si no se implementa, cambiar el texto (pendiente) |
| `error.LEGAL_VERSION_MISMATCH` | Los términos cambiaron mientras los leías. Revísalos y acéptalos de nuevo. | 409 en `POST /me/legal/accept`. Texto de `legal` pendiente |
| `error.OWNER_TRANSFER_REQUIRED` | Antes de borrar tu cuenta, traspasa el rol de dueño. | 409 en `DELETE /me`. Igual a `account.delete.owner` |

## Dispositivos

| Clave | Texto | Notas |
|---|---|---|
| `error.CANNOT_REMOVE_CURRENT_DEVICE` | No puedes quitar el dispositivo que estás usando. | 409 en `DELETE /devices/:id` |

## Sincronización (rechazos por mutación)

Estos códigos llegan dentro de `results[].code` cuando `status = rejected`. La app no los muestra uno por uno: los resume en la barra de estado y deja el cambio marcado.

| Clave | Texto | Notas |
|---|---|---|
| `error.sync.VALIDATION_FAILED` | Un cambio no se pudo guardar. Revisa tus registros y vuelve a enviar. | Resumen en la barra de estado. No se pierde lo guardado en el teléfono |
| `error.sync.NOT_FOUND` | Un cambio ya no tiene dónde guardarse. | Por ejemplo, un elemento borrado en otro dispositivo. Confirmar con `ux` si se avisa o se oculta |
| `error.sync.PARENT_NOT_FOUND` | Un cambio depende de algo que ya no existe. | Por ejemplo, una serie cuya sesión se borró. Confirmar con `ux` |
| `error.sync.EXERCISE_NOT_FOUND` | Un ejercicio ya no está en el catálogo. Quítalo y elige otro. | También en compartir (`PUT /connections/:id/sharing`) |
| `error.sync.LIMIT_EXCEEDED` | Llegaste al límite permitido. Borra algo para seguir. | Usar el texto específico según `details.limit`: `exercise.error.limit` (`customExercises`) o `routines.error.limit` (`routines`). Para notas: «Tu nota es demasiado larga. Acórtala.» (pendiente de `ux`) |

## Conexiones y comparación

| Clave | Texto | Notas |
|---|---|---|
| `error.CONNECTION_EXISTS` | Ya tienes una conexión con esa persona. | 409 en `POST /connections` |
| `error.EXERCISE_NOT_FOUND` | Ese ejercicio ya no está en el catálogo. | 400 en `PUT /connections/:id/sharing`. Igual al de sincronización |
| `error.NOT_FOUND` (en comparar) | No encontramos esa conexión. Vuelve a Amigos y revisa. | Para `GET /compare/...`: no distingue conexión inexistente, ajena o pendiente. Mismo código, texto propio |

## Conteo

Códigos revisados en «Contrato de API»: 30 únicos (9 comunes y 21 específicos). Cada uno tiene clave `error.<CODE>`; los de sincronización tienen además `error.sync.<CODE>` cuando el texto cambia. Ninguna clave de código queda sin texto.

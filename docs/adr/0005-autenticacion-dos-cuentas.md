# 0005. Autenticación: contraseña, invitaciones, roles, tope configurable y límites de abuso

- Estado: **Propuesto**, pendiente de ✅arquitectura. Debe revisarlo `seguridad`.
- Fecha: 2026-12-05. Revisado el 2026-12-06: pasa de 2 cuentas a unas 10 (P-05), con roles, administración del dueño, aceptación de términos y límites de abuso. El nombre del archivo se conserva para no romper los enlaces, aunque ya no se trata de «dos cuentas».
- Entradas: requisitos HU-02, HU-03, HU-18, HU-19, CA-03 a CA-07, CA-43 a CA-50, NF-08, NF-09, NF-12 y P-21

## Contexto

Habrá hasta unas 10 cuentas: el dueño y las personas que él invite. El tope es configurable, 10 por defecto. Las condiciones:

- No hay correo, así que tampoco recuperación por email.
- El servidor queda público en internet y los usuarios son terceros.
- La app debe seguir funcionando sin conexión con una sesión que dure.
- El dueño administra invitaciones, tope, contraseñas olvidadas y cuentas desactivadas, pero no ve entrenamientos ajenos (CA-46).
- Cada persona acepta los términos y el aviso de privacidad, y declara ser mayor de 18 años (CA-49).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Usuario y contraseña con argon2id, y sesión opaca en la base (elegida)** | Simple. Se revoca al instante, sin refresh tokens. Patrón conocido de Munch Mate. El dueño puede restablecer contraseñas sin correo | Una consulta a la base por petición, irrelevante con 10 usuarios |
| B. Passkeys (WebAuthn), como openGym | Sin contraseñas | Recuperar sin correo es más difícil, sobre todo para terceros. Exige HTTPS también en las pruebas locales con iPhone. Más código y una dependencia nueva |

## Decisión

### Arranque (CA-03)

- Con la tabla `users` vacía, `POST /api/auth/setup` crea al dueño si recibe el `SETUP_CODE` del entorno. Así nadie puede adelantarse a reclamar la primera cuenta en un servidor público.
- Al mismo tiempo se crea la fila única de `app_settings`, con `max_accounts = DEFAULT_MAX_ACCOUNTS` (10).
- Si ya hay usuarios, responde 409.

### Invitación y registro (CA-04, CA-43, CA-44, CA-49)

**El código:**

- El dueño genera un código aleatorio de 128 bits que se muestra una sola vez.
- Se guarda solo su hash SHA-256. Sirve para un uso y vence a los `INVITATION_TTL_DAYS` días (7).
- El dueño puede revocarlo, lo que fija `revoked_at`.
- Su estado se calcula: pendiente, usada, caducada o revocada.

**Al crear la invitación:**

- No puede haber más de `LIMIT_PENDING_INVITATIONS` (5) pendientes: si no, `INVITATION_LIMIT_REACHED`.
- Si las cuentas activas ya alcanzan el tope, se rechaza con `ACCOUNT_LIMIT_REACHED`.

**El registro corre en una transacción** con `pg_advisory_xact_lock` sobre una clave fija de registro:

1. Verifica el código. Cada motivo de rechazo tiene su código: `INVITATION_INVALID`, `INVITATION_USED`, `INVITATION_EXPIRED` o `INVITATION_REVOKED`.
2. Cuenta los usuarios `active` contra `app_settings.max_accounts` (`ACCOUNT_LIMIT_REACHED`). Las cuentas desactivadas no cuentan.
3. Exige que las aceptaciones vengan marcadas: términos, privacidad y mayoría de edad, en la versión vigente (`LEGAL_ACCEPTANCE_REQUIRED`).
4. Crea el usuario, guarda las aceptaciones en `legal_acceptances` y marca la invitación como usada.

**El tope no es un CHECK de la base**, porque compara filas entre sí. Lo hace cumplir la transacción con candado, y hay una prueba de concurrencia: dos registros simultáneos con el tope a una cuenta del límite. La base sí acota `max_accounts` entre 1 y 50: es la protección del plan gratuito.

**Versiones legales.** Las versiones vigentes son constantes de `packages/shared/src/legal.ts`, ligadas a los textos que entrega `legal`. Si cambian, `GET /me` devuelve `legal.pending = true` y la UI pide aceptarlas de nuevo con `POST /me/legal/accept`.

### Roles y administración (CA-45 a CA-47, RA-01)

**Roles.** `role` es `owner` o `member`, con un solo dueño gracias al índice único parcial `WHERE role = 'owner'`. El middleware `requireOwner` protege todas las rutas `/admin/*` y `/invitations*`. Un miembro recibe 403 `FORBIDDEN` y nada cambia.

**Rutas del dueño:**

| Ruta | Qué hace |
|---|---|
| `GET /admin/users` | Lista nombre de usuario, nombre visible, rol, estado, fecha de alta y cantidad de dispositivos. Ningún dato de entrenamiento |
| `GET` y `PATCH /admin/settings` | Lee y cambia el tope |
| `POST /admin/users/:id/reset-password` | Devuelve una clave temporal de 16 caracteres que se muestra una sola vez. Marca `must_change_password` y borra las sesiones de esa persona |
| `POST /admin/users/:id/deactivate` y `.../reactivate` | Desactivar borra las sesiones, las conexiones y los permisos (ADR 0009) y conserva los datos. Reactivar vuelve a comprobar el tope |
| `DELETE /admin/users/:id` | Borra una cuenta que ya esté desactivada, a pedido de esa persona. Exige la contraseña del dueño |
| `POST /admin/users/:id/transfer-ownership` | Traspasa el rol de dueño. Exige la contraseña del dueño y cambia los dos roles en una transacción |

**Restricciones de los miembros y del dueño:**

- Con `must_change_password`, toda ruta salvo `GET /me`, `POST /me/password` y `POST /auth/logout` responde 403 `PASSWORD_CHANGE_REQUIRED`.
- Una cuenta desactivada no puede ingresar. Responde `ACCOUNT_DISABLED` solo si la contraseña es correcta, para no revelar a un atacante que la cuenta existe.
- El dueño no puede desactivarse, ni borrarse si hay otros usuarios: recibe `OWNER_TRANSFER_REQUIRED` hasta traspasar el rol (CA-45). Si es el único usuario, puede borrarse. La base queda vacía y vuelve al arranque con `SETUP_CODE`.
- Si el dueño olvida su propia contraseña, existe `pnpm admin -- reset-password <usuario>`. Se ejecuta con `DATABASE_URL` en el equipo del dueño y pide la nueva contraseña por stdin. No hay endpoint para esto.

### Contraseñas y sesión

- Contraseñas con argon2id (m = 19 MiB, t = 2, p = 1), de 10 a 128 caracteres. Nunca se registran en logs.
- Token aleatorio de 32 bytes en la cookie `bg_session` (ADR 0004). En `auth_sessions` se guarda su SHA-256, unido a un dispositivo (ADR 0011).
- La sesión dura `SESSION_TTL_DAYS` (180) con renovación deslizante, como máximo una escritura al día.
- Cerrar sesión borra la sesión y el dispositivo. Cambiar la contraseña revoca las demás sesiones.

### Freno de ingreso y límites de peticiones (NF-09)

**Freno de ingreso:**

- Se lleva en `login_attempts`, en la base, porque Render reinicia el proceso al dormir.
- Con 10 fallos por usuario en 15 minutos, o 50 por IP, responde 429 con `Retry-After` sin verificar la contraseña.
- Los usuarios inexistentes también cuentan, y se calcula un hash ficticio para igualar los tiempos (CA-05).
- Se purga lo que tenga más de 1 día.

**Límite de peticiones:** ventana fija de 60 s en memoria del proceso. Es una sola instancia, y un reinicio que lo vacíe no importa porque el freno de ingreso sí persiste.

| Clave | Por defecto | Variable de entorno |
|---|---|---|
| Por usuario con sesión | 60/min | `RATE_LIMIT_USER_PER_MIN` |
| Por IP, cualquier ruta | 300/min | `RATE_LIMIT_IP_PER_MIN` |
| Por IP, rutas públicas de `/auth/*` | 20/min | `RATE_LIMIT_AUTH_IP_PER_MIN` |

- El límite por IP es más alto que el de usuario porque en un gimnasio varias personas comparten la misma IP. Un cliente normal hace de 2 a 6 peticiones por minuto (ADR 0006).
- Al exceder el límite: 429 `RATE_LIMITED` con `Retry-After`.

### Límites de abuso (CA-48)

Se leen del entorno; cambiarlos no requiere tocar el código.

| Límite | Por defecto | Variable |
|---|---|---|
| Ejercicios propios | 200 | `LIMIT_CUSTOM_EXERCISES` |
| Rutinas | 100 | `LIMIT_ROUTINES` |
| Caracteres por nota | 1.000 | `LIMIT_NOTE_CHARS` (la base acota en 4.000 como defensa) |
| Invitaciones pendientes | 5 | `LIMIT_PENDING_INVITATIONS` |
| Dispositivos por usuario | 10 | `LIMIT_DEVICES` (ADR 0011) |

- En la sincronización, crear una fila que exceda un límite rechaza **solo esa mutación** con `LIMIT_EXCEEDED` y `details: {limit, max}`. El resto del lote se aplica y lo ya guardado no cambia.
- El cliente recibe los límites en `GET /me` y los comprueba antes de crear. Así casi nunca llega un rechazo.

### Aislamiento (CA-06, NF-08)

- El middleware resuelve `req.user` desde la cookie, y todo repositorio recibe `userId` como primer argumento obligatorio.
- En la base, las tablas hijas tienen FK compuestas `(parent_id, user_id)`.
- Si el recurso es de otro usuario, la respuesta es igual a la de uno inexistente.
- La única lectura de datos ajenos es el módulo de compartir (ADR 0009).
- Cada tipo de recurso tiene una prueba de acceso cruzado.

### En el dispositivo (CA-07)

Cada usuario tiene su propia base `bg-user-<id>`, que se borra al cerrar sesión. Si hay pendientes, primero se avisa (CA-29).

## Consecuencias

- Sin correo no hay recuperación por cuenta propia: la contraseña olvidada se resuelve con el dueño (CA-47).
- Se elimina `jsonwebtoken`. No se agrega `express-rate-limit`.
- Sin conexión no se puede ingresar, pero quien ya ingresó sigue usando la app. Si la sesión caduca, los pendientes se conservan hasta volver a ingresar con la misma cuenta (CA-28).
- El dueño tiene acceso técnico a la base (`DATABASE_URL`). Lo dice el aviso de privacidad (CA-50, `legal`).

## Revisar si

- Se agrega correo, se superan las 50 cuentas o se despliegan varias instancias de la API: entonces el límite en memoria deja de servir.
- `seguridad` pide acortar la sesión de 180 días (AQ-09).

# 0005. Autenticación: contraseña, invitación, tope de 2 cuentas y aislamiento

- Estado: **Propuesto (PROVISIONAL)**. Pendiente de ✅requisitos y ✅arquitectura. Debe revisarlo `seguridad`.
- Fecha: 2026-12-05
- Entradas: requisitos HU-02, HU-03, CA-03 a CA-07, NF-08, NF-09, NF-12, P-05 y P-21

## Contexto

Habrá como máximo 2 cuentas: el dueño y un invitado. No hay correo, así que no hay recuperación por email. Los datos de cada uno deben estar aislados, y el servidor queda público en internet. Además, la app debe seguir funcionando sin conexión con una sesión que dure.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Usuario y contraseña con argon2id y sesión opaca en base de datos (elegida)** | Simple; se revoca al instante; sin refresh tokens; patrón conocido de Munch Mate (argon2, cookies `HttpOnly`) | Una consulta a la base por petición, irrelevante con 2 usuarios |
| B. Passkeys (WebAuthn), como openGym | Sin contraseñas | Recuperar la cuenta sin correo es más difícil; exige HTTPS también en las pruebas locales con iPhone; más código y una dependencia nueva |

## Decisión

- **Arranque (CA-03):** con la tabla `users` vacía, `POST /api/auth/setup` crea el dueño si recibe el `SETUP_CODE` del entorno. Así, en un servidor público nadie puede adelantarse a reclamar la primera cuenta. Con un usuario ya creado, responde 409.
- **Invitación (CA-04):** el dueño genera un código aleatorio de 128 bits que se muestra una sola vez, se guarda como hash, sirve para un solo uso y vence a los 7 días. El registro corre en una transacción con `pg_advisory_xact_lock`: verifica el código, cuenta los usuarios contra `MAX_ACCOUNTS` (2) y marca la invitación como usada. Cada motivo de rechazo tiene un código propio, que la UI muestra en español.
- **Contraseñas:** argon2id con m = 19 MiB, t = 2, p = 1, de 10 a 128 caracteres. Nunca se registran en logs.
- **Sesión:** token aleatorio de 32 bytes en la cookie `bg_session` (ADR 0004). Se guarda su SHA-256 en `auth_sessions`. Dura 180 días con renovación deslizante (como máximo una escritura al día). El cierre de sesión borra la fila. Cambiar la contraseña revoca las demás sesiones.
- **Freno (NF-09):** `login_attempts` en la base, no en memoria, porque Render reinicia el proceso al dormir. Con 10 fallos por usuario en 15 min o 50 por IP, responde 429 con `Retry-After`. Los usuarios inexistentes también cuentan, y el mensaje y el tiempo no revelan si la cuenta existe (CA-05).
- **Contraseña olvidada (P-21):** `pnpm admin -- reset-password <usuario>`, que se ejecuta con `DATABASE_URL`. Pide la nueva contraseña por stdin y revoca las sesiones. No hay endpoint.
- **Aislamiento (CA-06, NF-08):** el middleware resuelve `req.user` desde la cookie, y todo repositorio recibe `userId` como primer argumento obligatorio. En la base, las tablas hijas tienen FK compuestas `(parent_id, user_id)`. Si el recurso es de otro usuario, la respuesta es igual a la de uno inexistente. Cada tipo de recurso tiene una prueba de acceso cruzado.
- **En el dispositivo (CA-07):** cada usuario tiene su propia base `bg-user-<id>`, que se borra al cerrar sesión. Si hay pendientes, primero se avisa (CA-29).

## Consecuencias

- Sin correo no hay autoservicio para recuperar la contraseña; queda documentado como tarea de administración.
- Se elimina `jsonwebtoken`.
- Sin conexión no se puede ingresar, pero quien ya ingresó sigue usando la app. Si la sesión caduca, los pendientes se conservan hasta volver a ingresar con la misma cuenta (CA-28).

## Revisar si

Se pasa de 2 cuentas, se añade correo o aparece la comparación entre amigos (RC-05, que exige permisos por categoría).

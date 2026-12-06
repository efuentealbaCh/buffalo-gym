# 0011. Dispositivos: registro por usuario, ligado a la sesión, sin huellas

- Estado: **Propuesto**, pendiente de ✅arquitectura. `legal` debe revisarlo por NF-15.
- Fecha: 2026-12-06
- Entradas: requisitos RD-01 (Must) y RD-02 (Should) de P-16, HU-17, CA-67 a CA-72 y NF-15

## Contexto

El grupo mezcla Android e iPhone, y alguien puede usar escritorio o la app de Electron (ADR 0008). El sistema debe:

- Reconocer el tipo de dispositivo, el sistema operativo y si la PWA está instalada.
- Guiar la instalación y avisar de los límites de iOS.
- Listar «Mis dispositivos» con su estado de sincronización y permitir corregir el reconocimiento.
- No guardar identificadores de hardware ni huellas (NF-15).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Tabla `devices` por usuario, creada al ingresar con lo que declara el cliente; cada sesión de autenticación pertenece a un dispositivo (elegida)** | El dispositivo sobrevive al cambio de contraseña, al restablecimiento y a la caducidad: se reutiliza al volver a ingresar. Guarda la corrección manual (CA-70) y permite cerrar la sesión de un dispositivo a distancia (RD-02) | Una tabla más y un descriptor en el ingreso |
| B. Guardar los datos del dispositivo en `auth_sessions`, sin tabla propia | Una tabla menos | Al caducar o revocar la sesión se pierden el dispositivo, su corrección y su estado. Cada reingreso crea otro y «Mis dispositivos» se llena de duplicados |

## Decisión

Se elige la opción A.

**Detección.** La hace el cliente, como mejor esfuerzo, en `apps/web/src/device/detect.ts` (función pura con una tabla de user agents de prueba):

- Usa `navigator.userAgentData` (Chromium) y, como respaldo, el user agent.
- Un iPad que se presenta como Mac se reconoce por `Macintosh` con `navigator.maxTouchPoints > 1` y se toma como `ipados`/`tablet`.
- Sabe si la app está instalada con `matchMedia('(display-mode: standalone)')` o con `navigator.standalone` en iOS.
- Reconoce Electron por el token `BuffaloGymDesktop/` (ADR 0008).
- Del sistema solo se toma la versión mayor.

**Datos guardados (NF-15):**

| Campo | Valores |
|---|---|
| `name` | Editable. Por defecto, por ejemplo «iPhone» o «Android» |
| `form_factor` | `phone`, `tablet`, `desktop` o `unknown` |
| `os` | `android`, `ios`, `ipados`, `windows`, `macos`, `linux`, `chromeos` u `other` |
| `os_major` | Versión mayor del sistema |
| `app_mode` | `browser`, `installed_pwa` o `desktop_app` |
| `user_corrected` | Si el usuario corrigió el reconocimiento |
| Fechas y contador | `created_at`, `last_seen_at`, `last_push_at`, `last_pull_at` y `pending_count` |

No se guardan IP, user agent completo, modelo, resolución ni ningún identificador estable entre cuentas.

**Alta y reutilización:**

- `POST /auth/setup`, `/auth/register` y `/auth/login` reciben `device: {id?, name?, formFactor, os, osMajor, appMode}`.
- Si el `id` existe y es del mismo usuario, se reutiliza. Si no, se crea uno nuevo. La respuesta trae el `deviceId`, que el cliente guarda en `bg-meta`.
- Cada `auth_session` tiene un `device_id` único, con FK compuesta `(device_id, user_id)` hacia `devices` y borrado en cascada.

**Ciclo de vida:**

| Evento | Qué pasa con el dispositivo |
|---|---|
| Cerrar sesión | Se borran la sesión y el dispositivo (en ese equipo también se borra la base local) |
| Cambio o restablecimiento de contraseña, o desactivación de la cuenta | Se borran las sesiones y se conservan los dispositivos, que quedan «sin sesión». Al volver a ingresar se reutilizan |
| Borrado de la cuenta | Se borra todo en cascada |
| Ingreso con 10 dispositivos ya registrados | Se borran primero los que no tienen sesión, del más antiguo al más reciente. Si no basta, `DEVICE_LIMIT_REACHED` |

**Estado de sincronización (CA-71, CA-72):**

- El push actualiza `last_push_at`. El pull actualiza `last_pull_at` y `pending_count`, que el cliente informa con el parámetro `pending`. `last_seen_at` se escribe como máximo una vez por minuto.
- El cursor de sincronización vive en cada dispositivo. En el MVP las lápidas no se purgan, así que un dispositivo que vuelve tras 14 días o más recibe todo sin perder nada (ADR 0006).

**Corrección (CA-70):** `PATCH /devices/:id` permite cambiar `name`, `formFactor`, `os` y `osMajor`, y marca `user_corrected`. Desde entonces el cliente deja de sobrescribir esos campos con lo detectado. `appMode` sí se sigue actualizando solo, por ejemplo al instalar la PWA.

**Guía y avisos (CA-67 a CA-69):** solo en el cliente, según lo detectado:

- Guía de instalación con los pasos de iOS o de Android.
- Aviso de iOS sobre el borrado de datos locales y la falta de notificaciones push.
- Si se descarta la guía, no vuelve en 30 días. Eso se guarda en `localStorage` del dispositivo y no es un dato personal.

**Administración (CA-46):** el dueño solo ve la cantidad de dispositivos de cada cuenta.

**RD-02 (Should):** `DELETE /devices/:id` funciona sobre un dispositivo que no sea el actual. Borra el dispositivo y su sesión. Ese equipo verá «sesión caducada» y conservará sus pendientes (CA-28); no se borra nada a distancia.

## Consecuencias

- El reconocimiento puede fallar. Por eso existe la corrección manual, y ninguna regla de seguridad depende del tipo de dispositivo.
- Dos cuentas en el mismo teléfono son dos dispositivos sin relación entre sí (CA-07).
- El dato de dispositivo es personal (NF-15): va en el aviso de privacidad y en la exportación (`GET /devices`).

## Revisar si

Se agregan notificaciones push, que requieren una suscripción por dispositivo, o `legal` pide reducir los campos.

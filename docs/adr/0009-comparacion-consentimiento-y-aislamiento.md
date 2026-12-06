# 0009. Comparar entre personas: conexiones, permisos revocables y consultas en línea

- Estado: **Propuesto**, pendiente de ✅arquitectura. Debe revisarlo `seguridad`, y `legal` debe revisar el consentimiento (NF-13).
- Fecha: 2026-12-06
- Entradas: requisitos RC-01 y RC-05 (Must, P-03), HU-14, HU-15, CA-51 a CA-59, NF-08, NF-13 y P-27; supuesto de `pm` «los datos de otras personas nunca se guardan en el dispositivo sin conexión»

## Contexto

Ahora una persona puede ver datos de otra, pero solo los que esa otra le concedió, por categoría («récords» y «constancia»), con ejercicios ocultables y con permiso revocable en cualquier momento. No se puede filtrar nada más:

- ni notas, alias o ejercicios propios;
- ni peso corporal;
- ni sesiones en detalle (CA-56).

Hasta ahora, el diseño aislaba todo por `user_id` de la sesión (ADR 0005) y sincronizaba solo datos propios (ADR 0006).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Conexión bilateral y permisos por categoría y dirección, guardados en el servidor; la comparación se calcula en el servidor a pedido, en línea y sin caché (elegida)** | Revocar es inmediato: la consulta siguiente ya no devuelve nada (CA-54, CA-55) y no hay copias que borrar en dispositivos ajenos. Solo viaja un resumen (récords o conteos), nunca filas. La sincronización sigue manejando solo datos propios | Comparar exige conexión (CA-57) y, con la API dormida, la primera consulta puede tardar cerca de 1 min |
| B. Replicar al dispositivo del otro, por sincronización, los datos concedidos | Comparar funciona sin conexión | Revocar exigiría borrar datos en dispositivos ajenos que pueden estar sin conexión, sin garantía de que ocurra (incumple CA-55). Mezcla datos ajenos en el modelo de sincronización y en IndexedDB (contradice CA-57 y el supuesto de `pm`) |

## Decisión

Se elige la opción A.

**Modelo** (detalle en [arquitectura, esquema inicial](../architecture.md#esquema-inicial)):

| Tabla | Qué guarda |
|---|---|
| `connections` | Un par ordenado `user_a < user_b` (único), `requested_by`, estado `pending` o `active` y `accepted_at` |
| `share_grants` | Qué categoría (`records`, `consistency`) concede cada `owner_id` dentro de una conexión. La FK compuesta `(connection_id, user_a, user_b, connection_status)` hacia `connections (id, user_a, user_b, status)`, con `connection_status = 'active'`, y el `CHECK (owner_id IN (user_a, user_b))` hacen que la base rechace un permiso fuera del par o en una conexión pendiente. Si la conexión se borra, sus permisos se borran en cascada |
| `share_hidden_exercises` | Ejercicios del catálogo que el dueño oculta en una conexión. FK a `catalog_exercises`, porque los ejercicios propios nunca se comparten |
| `share_events` | Registro de consentimiento de cada usuario, solo de inserción: qué concedió o retiró, a quién y cuándo (NF-13, CA-59). Incluye el aviso neutro `connection_ended` para quien deja de ver datos |

**Flujo:**

1. A escribe el **nombre de usuario exacto** de B y pide conectar (`POST /connections {username}`). No hay un directorio de personas: los miembros no ven quiénes más usan la app, lo que coincide con S-01 de la [UX](../ux/sistema-diseno.md#13-supuestos-y-decisiones-por-defecto).
2. B ve la solicitud con la explicación de qué podría compartir cada uno y acepta con un botón explícito (CA-51). Si rechaza o no responde, no se comparte nada.
3. Al aceptar, la conexión queda activa **sin nada compartido** (CA-54). Cada uno activa sus categorías y oculta ejercicios con `PUT /connections/:id/sharing`, que reemplaza el estado completo y es idempotente.
4. A compara (`GET /compare/:connectionId/...`).

**Lectura de datos ajenos (aislamiento, NF-08):**

- Un único módulo de la API, `modules/sharing/access`, lee datos de otra persona. Cada consulta lleva el permiso en el mismo SQL:
  - `JOIN share_grants` con la categoría;
  - `JOIN connections` en estado `active`;
  - `JOIN users` de ambos en estado `active`;
  - `NOT EXISTS` sobre `share_hidden_exercises`.
- No existe una función que lea datos de otro usuario sin pasar por ese módulo. El resto de los repositorios sigue recibiendo solo el `userId` de la sesión.
- Solo se consideran ejercicios del catálogo, series hechas, sin calentamientos y de sesiones sin borrar.
- La respuesta es un resumen (`RecordSummary`) o conteos semanales. Nunca devuelve filas de series, notas, alias, nombres de rutinas ni fechas de sesiones concretas (CA-56).
- No se usa Row Level Security de Postgres: obligaría a abrir una transacción con `set_config` en cada consulta y a separar roles en las migraciones. Para un solo punto de lectura ajena se prefiere el módulo único con su matriz de pruebas.

**Respuestas que no revelan nada:**

| Caso | Respuesta |
|---|---|
| Conexión inexistente, ajena o pendiente | `404 NOT_FOUND`, igual que un recurso inexistente (CA-06) |
| Ejercicio oculto o nunca registrado | `record: null` en los dos casos (CA-53) |
| Categoría no concedida | `shared: false` (el otro ya sabe que la conexión existe) |

**Cálculo:**

- Récords: la misma función pura `packages/shared/src/domain/records.ts` que usa el cliente para los récords propios. Hay una sola definición para ambos (CA-34, CA-63).
- Constancia: sesiones terminadas por semana de lunes a domingo, en `America/Santiago`, de las últimas 4 semanas, contadas por `started_at`.
- Ambos lados se calculan con datos del servidor. Antes de comparar, el cliente envía sus pendientes.
- Los pesos van como `{amount, unit}` tal como se ingresaron, y el cliente los muestra en la unidad de quien mira (ADR 0010, CA-52).

**Sin conexión y caché (CA-55, CA-57):**

- Las respuestas de `/api/compare/*` y `/api/connections*` llevan `Cache-Control: no-store`, y el service worker no cachea `/api/*` (ADR 0006).
- Los datos ajenos viven solo en la memoria del componente y nunca se escriben en IndexedDB.
- Sin conexión, la UI muestra el aviso de que comparar requiere conexión.
- Como no hay copias, revocar no requiere limpiar dispositivos, y «máximo 60 s» (CA-54) se cumple en la consulta siguiente.

**Revocación, desactivación y borrado (CA-55, CA-58):**

- `DELETE /connections/:id` sirve para rechazar, cancelar o revocar. Borra la conexión y sus permisos en cascada, y registra `connection_revoked` para quien revoca y `connection_ended` para el otro. Este último aparece como aviso neutro, «X dejó de compartir», hasta marcarlo como visto.
- Desactivar o borrar una cuenta tiene el mismo efecto en todas sus conexiones.
- Al borrar una cuenta, `counterpart_id` pasa a `NULL` en los registros de los demás, que dicen «una persona» sin conservar su nombre.

**Registro y exportación (CA-59):** `GET /me/sharing-log` devuelve los `share_events` del usuario, con el nombre visible actual de la contraparte si existe. La exportación del cliente lo incluye cuando hay conexión (ADR 0006). El dueño no ve conexiones ajenas desde la app (CA-46).

**Límites:**

- Conexiones por usuario: como máximo el tope de cuentas.
- Ejercicios ocultos: 300 por conexión.
- Las consultas de comparación cuentan en el límite de peticiones por usuario (ADR 0005).

**Pruebas (NF-08):** una matriz de integración por endpoint de lectura ajena con estos casos:

- sin conexión;
- pendiente;
- activa sin permisos;
- con `records`;
- con `consistency`;
- ejercicio oculto;
- revocada;
- contraparte desactivada;
- contraparte borrada;
- `connectionId` de otra pareja;
- ejercicio propio, que nunca aparece.

## Consecuencias

- Comparar requiere servidor despierto y red. Es aceptable porque es una consulta ocasional, no parte del registro de la sesión.
- Una persona puede probar ejercicios uno por uno para saber cuáles registró la otra. Esa información ya está dentro de «récords», que la otra concedió, y los ocultos no se distinguen.
- Pedir una conexión por nombre de usuario revela si ese nombre existe y está activo (`NOT_FOUND` en caso contrario). Se acepta porque el grupo es pequeño, por invitación, y la ruta cuenta en el límite de peticiones por usuario. La alternativa, un directorio, expondría más: los nombres de todos.
- La solicitud muestra a B el nombre visible de A. Debe constar en el aviso de privacidad (`legal`).
- Hay 4 tablas nuevas y un módulo nuevo en la API. La sincronización no cambia.

## Revisar si

- Se piden la comparación relativa (RC-02), ver el detalle de otra persona (RC-03) o comparar sin conexión.
- `legal` exige otra forma de consentimiento o conservar el registro tras borrar la cuenta.

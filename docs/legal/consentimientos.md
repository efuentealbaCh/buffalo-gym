BORRADOR. REQUIERE REVISIÓN DE UN ABOGADO HABILITADO EN CHILE. No es asesoría legal.

# Consentimientos de Buffalo Gym

- Ids de documento: `age-declaration` (mayoría de edad) y `sharing-consent` (comparar por categoría). Las casillas de términos y privacidad aceptan los documentos `terms` y `privacy`.
- Versión de todos: `1.0-borrador`
- Fecha: 2026-12-06
- Estado: borrador sin revisión humana. No se puede usar con personas reales (CA-85).
- Requisitos que cubre: CA-49, CA-51, CA-53 a CA-55, CA-58, CA-59, NF-13 y P-28.
- Las claves (`legal.*`, `share.*`) siguen los grupos del [sistema de diseño §11](../ux/sistema-diseno.md). `redactor-ux` puede ajustar el tono, pero no el contenido: cualquier cambio de contenido vuelve a `legal` y crea una versión nueva.

## Criterios que siguen todos los textos

Se tomaron de lo verificado en la Ley 19.628, art. 4°, y en la Ley 21.719, art. 2° letra p) y art. 12 (detalle en el [README](README.md#artículos-citados-en-estos-borradores-texto-verificado)):

1. **Informado:** antes de aceptar, la persona ve para qué se usan sus datos y a quién se comunican.
2. **Expreso y por escrito:** una acción afirmativa en la app (marcar una casilla o pulsar un botón), nunca premarcada ni deducida del silencio. PENDIENTE DE CONFIRMAR: si una casilla electrónica cumple «constar por escrito» (punto A-02 de la [revisión](revision-humana.md)).
3. **Específico:** casillas separadas para términos, privacidad y mayoría de edad. Comparar se consiente aparte, por categoría y por persona, nunca junto con el registro.
4. **Revocable** con la misma facilidad con que se dio, sin efecto hacia atrás.
5. **Demostrable:** se guarda qué versión del texto se mostró, qué se aceptó y cuándo.

---

## 1. Registro: términos, privacidad y mayoría de edad (CA-49)

Pantalla: crear cuenta con invitación (`POST /auth/register`) y crear la cuenta del dueño (`POST /auth/setup`). Las tres casillas nacen **sin marcar**. El botón «Crear cuenta» se puede pulsar siempre; si falta alguna casilla, el error se muestra junto a ella (UX §CA-49).

| Clave | Texto | Documento y versión que registra |
|---|---|---|
| `legal.register.intro` | Antes de crear tu cuenta, lee y acepta lo siguiente. | |
| `legal.register.terms` | Acepto los [términos de uso]. | `terms` `1.0-borrador` |
| `legal.register.privacy` | Leí el [aviso de privacidad] y autorizo que mis datos se usen para las finalidades que ahí se indican, incluido que se guarden en servidores de Estados Unidos y que el dueño tenga acceso técnico a ellos. | `privacy` `1.0-borrador` |
| `legal.register.adult` | Declaro que soy mayor de 18 años. | `age-declaration` `1.0-borrador` |
| `legal.register.versions` | Términos y aviso de privacidad, versión {v}. | |
| `legal.register.error.terms` | Para crear tu cuenta tienes que aceptar los términos de uso. | |
| `legal.register.error.privacy` | Para crear tu cuenta tienes que aceptar el aviso de privacidad. | |
| `legal.register.error.adult` | Buffalo Gym es solo para mayores de 18 años. | |

Bajo las casillas, enlaces a las versiones cortas: «Resumen de los términos» (`legal.terms.summary`) y «Resumen de privacidad» (`privacy.summary`). Ambos con acceso al texto completo.

**Qué se registra** (API, en la misma transacción que crea la cuenta, ADR 0005):

| Dato | Dónde (arquitectura actual) | Brecha |
|---|---|---|
| Aceptación de términos: versión y fecha | `legal_acceptances (document = 'terms')` | Ninguna |
| Aceptación del aviso de privacidad: versión y fecha | `legal_acceptances (document = 'privacy')` | Ninguna |
| Declaración de mayoría de edad: fecha | `users.adult_declared_at` | No guarda la versión del texto. Propuesta F-02 de la [revisión](revision-humana.md#f-hallazgos-técnicos-derivados-a-otros-agentes) |

**Si alguien declara ser mayor y no lo es:** el dueño desactiva la cuenta y borra sus datos en cuanto lo sepa (decisión D-L08). La app no pide fecha de nacimiento ni documentos, para no recolectar más datos (minimización). Se acepta ese riesgo porque las invitaciones son personales y el grupo es de unas 10 personas conocidas del dueño.

> Nota para la revisión: la Ley 21.719, art. 16 quáter, que rige desde el 15-10-2027, permite tratar datos de adolescentes de 14 a 18 años con las reglas de los adultos, salvo los datos sensibles de menores de 16, que requieren a sus padres o representantes. Buffalo Gym va más allá y exige 18 años, como pide P-28.

## 2. Aceptar una versión nueva (cambio de términos o de privacidad)

Pantalla de bloqueo cuando `GET /me` devuelve `legal.pending = true`. Se acepta con `POST /me/legal/accept`.

| Clave | Texto |
|---|---|
| `legal.update.title` | Actualizamos los términos o el aviso de privacidad |
| `legal.update.body` | Para seguir usando Buffalo Gym, revisa los cambios y acéptalos. Si no estás de acuerdo, puedes exportar tus datos y borrar tu cuenta. |
| `legal.update.changes` | Qué cambió: {resumen de cambios} |
| `legal.update.terms` | Acepto los [términos de uso], versión {v}. |
| `legal.update.privacy` | Leí el [aviso de privacidad], versión {v}, y autorizo el uso de mis datos como ahí se indica. |
| `legal.update.accept` | Aceptar y continuar |
| `legal.update.export` | Exportar mis datos |
| `legal.update.delete` | Borrar mi cuenta |

Mientras no acepte, la persona solo puede leer los textos, exportar sus datos, borrar su cuenta o cerrar sesión. Los cambios guardados sin conexión no se pierden. PENDIENTE DE CONFIRMAR con `arquitecto`: hoy el ADR 0005 no restringe rutas con `legal.pending` (hallazgo F-04).

---

## 3. Comparar con otras personas (CA-51 a CA-59, NF-13)

El consentimiento para comparar tiene **cuatro momentos**. Ninguno comparte nada por sí solo, salvo el tercero.

### 3.1 Pedir una conexión (A escribe el nombre de usuario de B)

| Clave | Texto |
|---|---|
| `share.request.title` | Conectar con alguien |
| `share.request.field` | Nombre de usuario exacto |
| `share.request.help` | Escribe el nombre de usuario tal como lo usa la otra persona. Al enviar la solicitud, verá tu nombre visible. Conectarse no comparte nada: después cada uno elige qué compartir. |
| `share.request.send` | Enviar solicitud |
| `share.request.notFound` | No hay una cuenta activa con ese nombre de usuario. |
| `share.request.exists` | Ya tienes una conexión o una solicitud con esa persona. |

> Nota: `share.request.notFound` confirma, por diseño (AQ-01, ADR 0009), si un nombre de usuario existe. El aviso de privacidad lo informa (sección 4). Punto A-08 de la [revisión](revision-humana.md).

### 3.2 Recibir una solicitud (B decide)

| Clave | Texto |
|---|---|
| `share.incoming.title` | {nombre visible de A} quiere conectarse contigo |
| `share.incoming.body` | Si aceptas, no se comparte nada todavía. Luego cada uno puede elegir, por separado, compartir: **Récords** (tu mejor marca por ejercicio, sin fechas) y **Constancia** (cuántas sesiones hiciste cada semana, en las últimas 4). Nunca se comparten tus notas, rutinas, ejercicios propios, fechas ni peso corporal. Puedes terminar la conexión cuando quieras. |
| `share.incoming.accept` | Aceptar conexión |
| `share.incoming.decline` | Rechazar |
| `share.incoming.declined` | Rechazaste la solicitud. No se compartió nada. |

PENDIENTE DE CONFIRMAR con `ux` y `arquitecto`: si A ve «rechazada» o la solicitud solo desaparece (el ADR 0009 registra `connection_declined`, pero no dice si A recibe un aviso). Por defecto, A deja de ver la solicitud pendiente, sin aviso. Si cambia, hay que ajustar este texto.

### 3.3 Activar una categoría (el consentimiento propiamente tal)

Pantalla: detalle de la conexión, sección «Lo que compartes con {nombre}». Dos interruptores, **apagados por defecto** (CA-54). Al encender uno, se muestra una confirmación con el texto de consentimiento. Solo al confirmar se llama a `PUT /connections/:id/sharing`, que registra `grant_added`.

| Clave | Texto |
|---|---|
| `share.mine.title` | Lo que compartes con {nombre} |
| `share.mine.records` | Récords |
| `share.mine.records.help` | Tu mayor peso y tus mejores repeticiones por ejercicio del catálogo, sin fechas. |
| `share.mine.consistency` | Constancia |
| `share.mine.consistency.help` | Cuántas sesiones terminaste cada semana, en las últimas 4. |
| `share.consent.records.title` | ¿Compartir tus récords con {nombre}? |
| `share.consent.records.body` | {nombre} podrá ver, para cada ejercicio del catálogo que registraste y no ocultaste, tu mayor peso, tus repeticiones más altas por peso y tus mejores repeticiones, tiempo o distancia. No verá fechas, notas, rutinas, ejercicios propios ni sesiones en detalle. Podrá deducir qué ejercicios registraste. Puedes ocultar ejercicios o dejar de compartir cuando quieras; desde ese momento {nombre} deja de verlos. |
| `share.consent.consistency.title` | ¿Compartir tu constancia con {nombre}? |
| `share.consent.consistency.body` | {nombre} podrá ver cuántas sesiones terminaste cada semana, de lunes a domingo, en las últimas 4 semanas. No verá qué días ni a qué hora entrenaste, ni qué hiciste. Puedes dejar de compartir cuando quieras; desde ese momento {nombre} deja de verlo. |
| `share.consent.confirm` | Sí, compartir |
| `share.consent.cancel` | No compartir |
| `share.consent.version` | Consentimiento versión {v} |

### 3.4 Ocultar ejercicios, dejar de compartir y terminar la conexión

| Clave | Texto |
|---|---|
| `share.hidden.title` | Ejercicios ocultos para {nombre} |
| `share.hidden.help` | {nombre} no verá tus récords de estos ejercicios y no sabrá si los registraste. |
| `share.revoke.category` | Dejar de compartir {categoría} |
| `share.revoke.category.done` | Dejaste de compartir {categoría} con {nombre}. Desde ahora no la ve. |
| `share.end.button` | Terminar conexión |
| `share.end.confirm.title` | ¿Terminar la conexión con {nombre}? |
| `share.end.confirm.body` | Ninguno de los dos verá más lo que comparte el otro. {nombre} verá un aviso: «{tu nombre} dejó de compartir». Para volver a conectarse, alguien tendrá que enviar una solicitud nueva. |
| `share.end.confirm.ok` | Terminar |
| `share.notice.ended` | {nombre} dejó de compartir. |
| `share.notice.endedDeleted` | Una persona dejó de compartir. |

Dejar de compartir o terminar la conexión **no pide confirmar el consentimiento otra vez** y está siempre a dos toques, para que revocar sea tan fácil como otorgar (Ley 21.719, art. 12). Terminar la conexión sí pide confirmar, porque no se puede deshacer.

### 3.5 Qué se registra y qué se exporta (CA-59)

| Evento | Dónde | Brecha |
|---|---|---|
| Solicitud, aceptación, rechazo, cancelación, revocación y fin de la conexión | `share_events` (`connection_*`), con fecha y contraparte | Ninguna |
| Categoría otorgada o retirada | `share_events` (`grant_added`, `grant_removed`), con categoría y fecha | **No guarda la versión del texto mostrado** (`sharing-consent`). Propuesta F-02 |
| Ejercicio ocultado o mostrado | `share_events` (`exercise_hidden`, `exercise_shown`) | Ninguna |

El archivo que se exporta incluye este registro, con el nombre visible actual de la otra persona o «una persona» si borró su cuenta (`GET /me/sharing-log`). Sin conexión, el archivo indica que el registro no se incluyó (AQ-11).

> Nota para la revisión: la Ley 19.628, art. 4°, pide que la revocación también conste «por escrito». Se propone que el registro `grant_removed` con fecha cumpla ese papel. Punto A-02.

Borrador: requiere revisión de un abogado humano

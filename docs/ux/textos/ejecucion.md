# Textos finales de «Ver ejecución» (es-CL, tratamiento «tú»)

- Fuente: [especificación de UX](../ejecucion.md) (§10 y §5), [maqueta](../maquetas/ejecucion/index.html) (modo «Mostrar claves de texto»), [ADR 0015](../../adr/0015-ver-ejecucion.md) (D5, D6 y D7) y [dictamen de legal](../../legal/ejecucion.md) (§1, §2, §4, §6 y §8).
- Mismo formato que [ficha-visual.md](ficha-visual.md) y [textos-es-CL.md](textos-es-CL.md): clave, texto, dónde aparece y notas.
- Estado: **listo para `frontend`**, salvo las filas marcadas **«Legal»** (pasan por `legal` y revisión humana antes de publicarse) y las marcadas **«Pendiente»** (decisión abierta, ver [Pendientes](#pendientes)).
- Consejos de técnica (`ficha.tips.*`, cuerpos de consejos): fuera de esta tabla. Siguen con `revisado=no` en [consejos-tecnica.md](consejos-tecnica.md).

## Convenciones

- **Variables:** `{ejercicio}` (nombre del ejercicio), `{size}` (peso, p. ej. «0,8 MB»), `{n}` (cantidad), `{tiempo}` (m:ss), `{autor}`, `{licencia}`, `{titulo}`, `{cambios}` (lista ya unida con «; »), `{inicio}` y `{fin}` (segundos), `{ancho}` (px), `{contacto}`.
- **Plurales:** formas `one` / `other` separadas por ` / ` (solo en las claves que lo indican).
- **Cifras:** coma decimal, como en el prototipo (`0,8 MB`, `0,5×`).
- **Límites:** botón principal (52 px, una línea a 360 px): máx. 24 caracteres. Botón secundario o de texto: máx. 2 líneas. Títulos de hoja: máx. 2 líneas. Avisos: máx. 3 líneas a 360 px.
- **Tono:** sin promesas de rendimiento, salud ni resultados. Los consejos y la demostración son orientativos.
- **Nombre accesible:** los botones con texto visible llevan en el nombre accesible el texto visible (WCAG 2.5.3), salvo `execution.view.aria`, que ya lo contiene.

## Botón «Ver ejecución» (ficha, rutina, sesión)

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.view` | Ver ejecución | Ficha, poster del botón; sesión, botón bajo el nombre | Máx. 24 caracteres. Sesión: botón secundario, una línea |
| `execution.view.short` | Ver | Rutina, botón compacto (44 px) con icono | Máx. 6 caracteres. Va con icono, por eso el texto es corto |
| `execution.view.aria` | Ver ejecución: {ejercicio} | Nombre accesible de los tres botones | Reemplaza el texto visible en el nombre accesible de la rutina (2.5.3). Si el nombre del ejercicio ocupa dos líneas, se mantiene completo |
| `execution.poster.hint` | Mira el movimiento en 2 posiciones | Ficha, bajo «Ver ejecución» | Máx. 40 caracteres |
| `execution.poster.hint.clip` | Mira el movimiento en vídeo, sin sonido. | Ficha, bajo «Ver ejecución», cuando hay clip | Máx. 40 caracteres. Solo si el ejercicio tiene clip |
| `execution.poster.alt` | Posición inicial de {ejercicio} | Ficha, `alt` de la imagen del poster | El botón ya tiene nombre accesible (`execution.view.aria`); `frontend` puede dejar el `alt` vacío si el botón lo cubre. Texto de referencia |

## Hoja «Cómo se hace»: título, pestañas y escenario

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.title` | Cómo se hace | Título de la hoja (h2) | Máx. 2 líneas. Enfoca al abrir |
| `execution.tab.move` | Ejecución | Pestaña 1 | Máx. 12 caracteres |
| `execution.tab.tips` | Consejos | Pestaña 2 | Máx. 12 caracteres |
| `execution.stage.alt` | Animación de {ejercicio}: pasa de la posición 1 a la posición 2 y vuelve. Los pasos escritos están en Consejos. | Nombre accesible del escenario con dos posiciones (`role="img"`) | Lo lee el lector de pantalla una vez |
| `execution.stage.alt.clip` | Vídeo de {ejercicio}, sin sonido. Los pasos escritos están en Consejos. | Nombre accesible del escenario con clip | Solo si hay clip |
| `execution.pose.1` | Posición 1 | Chip del escenario; opción del selector con movimiento reducido | Máx. 16 caracteres |
| `execution.pose.2` | Posición 2 | Idem | Máx. 16 caracteres |

## Controles de la animación

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.pause` | Pausar | Botón principal, mientras se reproduce | Máx. 24. Va con icono de pausa (2.2.2) |
| `execution.resume` | Reanudar | Botón principal, en pausa | Máx. 24. Va con icono de reproducir |
| `execution.restart` | Reiniciar | Botón secundario | Máx. 24. Vuelve a la posición 1 |
| `execution.speed` | Velocidad | Etiqueta del grupo de velocidad | Máx. 16 |
| `execution.speed.half` | 0,5× | Botón de velocidad | Máx. 6 |
| `execution.speed.one` | 1× | Botón de velocidad | Máx. 6 |
| `execution.speed.half.aria` | 0,5×, velocidad media | Nombre accesible del botón | |
| `execution.speed.one.aria` | 1×, velocidad normal | Nombre accesible del botón | |
| `execution.play` | Reproducir | Botón con movimiento reducido (reproduce una vez) | Máx. 24. Se detiene al terminar el ciclo |
| `execution.reduce.note` | Tienes activado «reducir movimiento», así que la animación no se reproduce sola. | Aviso en la pestaña Ejecución, con movimiento reducido | Máx. 3 líneas a 360 px |
| `execution.reduce.pose` | Ver posición | Etiqueta del selector de posiciones (movimiento reducido) | Máx. 20 |

## Estados de la hoja

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.loading` | Cargando animación… | Estado cargando (`role="status"`) | Máx. 1 línea |
| `execution.error.title` | No pudimos cargar la animación | Estado de error (`role="alert"`) | Máx. 2 líneas. Sin detalle técnico ni culpa al usuario |
| `execution.error.body` | Revisa tu conexión e inténtalo otra vez. Los consejos siguen disponibles. | Idem | Máx. 3 líneas |
| `common.retry` | Reintentar | Estado de error, botón | Clave existente |
| `execution.offline.title` | Esta demostración no está guardada | Sin conexión y sin descargar (`role="status"`) | Máx. 2 líneas |
| `execution.offline.body` | Sin conexión no se puede ver. Mientras tanto, lee los consejos. | Idem | Máx. 3 líneas |
| `execution.offline.poses` | Sin conexión se ven las posiciones guardadas. El vídeo no está guardado en este teléfono. | Sin conexión con clip sin guardar y poses en caché | Máx. 3 líneas. Se muestra junto a las poses |
| `execution.goTips` | Leer los consejos | Botón en estados sin animación (pestaña Ejecución) | Máx. 24 |
| `execution.nodemo.title` | Sin demostración todavía | Estado sin demostración (abre en Consejos) | Máx. 2 líneas |
| `execution.nodemo.body` | Aún no tenemos una animación de este ejercicio. Lee los consejos de técnica. | Idem | Máx. 3 líneas |

## Descarga y guardado sin conexión

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.download` | Descargar para ver sin conexión ({size}) | Fila de descarga, solo con clip y «Guardar demostraciones» desactivado | Botón secundario, máx. 2 líneas. `{size}` = tamaño del clip del manifiesto. Sin «Guardar demostraciones» activo no se muestra |
| `execution.downloading` | Guardando para ver sin conexión… | Mientras se guarda el clip | Máx. 1 línea. Anunciar con `role="status"` |
| `execution.saved` | Guardada en tu teléfono | Fila de guardada (check + texto) | Máx. 1 línea |
| `execution.saved.remove` | Quitar | Botón de texto de la fila guardada | Máx. 12 |
| `execution.saved.remove.aria` | Quitar la demostración guardada en tu teléfono | Nombre accesible del botón «Quitar» | |
| `execution.error.space.title` | No hay espacio para guardar esta demostración | Error de cuota al guardar (`quota`) | Máx. 2 líneas |
| `execution.error.space.body` | El teléfono no tiene espacio suficiente para guardarla. Puedes verla con conexión mientras tanto. | Idem | Máx. 3 líneas. La hoja reproduce igual desde la red |
| `execution.error.space.cta` | Borrar demostraciones | Botón que lleva a Ajustes > Demostraciones (confirmación) | Máx. 28 |
| `execution.settings.cap.title` | Se llegó al límite de espacio para demostraciones | Aviso al alcanzar el tope de la caché de clips | **Pendiente:** no está en la maqueta. Ver Pendientes |
| `execution.settings.cap.body` | Para guardar otra, se quita la guardada hace más tiempo. Tus rutinas y tu historial no cambian. | Idem | **Pendiente:** confirmar con `ux` si el aviso aparece en la hoja o solo en Ajustes |

## Descanso sobre la hoja (sesión)

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.rest` | Descanso {tiempo} · sigue corriendo | Franja superior de la hoja durante la sesión | `{tiempo}` en m:ss (p. ej. «1:12»). Máx. 1 línea a 360 px |

## Aviso «orientativo» (dentro de la pestaña Ejecución y Consejos)

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.notice` | Demostración y consejos orientativos. No son consejo médico ni reemplazan la guía de un profesional. Si sientes dolor, detente. | Hoja: **pestaña Ejecución** (bajo el escenario, junto al crédito) **y pestaña Consejos** (antes de los cuatro bloques). En escritorio y en secciones, una vez antes de los consejos | **Legal** (§6, D-EJ-L06). Máx. 4 líneas a 360 px |
| `execution.notice.short` | Orientativo. No es consejo médico. Si sientes dolor, detente. | Solo si `execution.notice` no cabe a 360 px con zoom de 200 % | **Legal**. Máx. 2 líneas |
| `execution.notice.variant` | La persona del vídeo puede usar una variante distinta. Guíate por los consejos. | Pestaña Ejecución, solo con clip | **Legal** y **Pendiente**: solo si `ux` no puede asegurar la coherencia entre clip y consejos (dictamen §6, punto 3). Por defecto: no mostrar |
| `ficha.tips.notice` | Consejos orientativos. No reemplazan la guía de un profesional. | Ficha, bajo los consejos | Clave existente (ficha visual). Sigue en **Legal** |

## Créditos en la hoja (línea bajo los controles)

Las líneas siguen las fórmulas del [dictamen de legal §4.1](../../legal/ejecucion.md). Reemplazan a `execution.credit.own` y `execution.credit.clip` de la UX §10 y del ADR D6, que no bastan (dictamen, P-EJ-3). **Todas son Legal.**

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.credit.poses` | Ilustraciones: Everkinetic · «{titulo}» · CC BY-SA 4.0 · Se muestran alternadas. Cambios: {cambios}. | Línea de crédito de las dos poses, bajo los controles y bajo el poster | **Legal**. `{titulo}` lo fija el manifiesto. `{cambios}` = «Sin cambios» (ver Pendientes: las poses se descargan sin modificar, según ADR D2) |
| `execution.credit.by` | Vídeo: {autor} · «{titulo}» · {licencia} · Cambios: {cambios}. | Clip CC BY 3.0 o 4.0 | **Legal**. CC BY 3.0 exige título; si falta en el origen, el manifiesto lo completa con el nombre del archivo |
| `execution.credit.by.chain` | Vídeo: {autor} · «{titulo}» · {licencia} · Recorte publicado en Wikimedia Commons. Cambios: {cambios}. | Clip que es un recorte de otro vídeo (p. ej. de YouTube) | **Legal**. Solo con licencia de origen verificada (dictamen §2) |
| `execution.credit.bysa` | Vídeo: {autor} · «{titulo}» · {licencia}. Cambios: {cambios}. La versión modificada tiene la misma licencia. | Clip CC BY-SA | **Legal** |
| `execution.credit.cdc` | Fuente: CDC, «Growing Stronger». Dominio público en EE. UU., disponible gratis en el sitio del CDC. Cambios: {cambios}. Su uso no implica respaldo del CDC ni del Gobierno de EE. UU. | Clip del CDC | **Legal**. Cumple las cuatro condiciones del CDC (fuente, descargo, sin cambiar el contenido, disponibilidad). No usar el logo |
| `execution.credit.links` | Fuente · Licencia | Enlaces junto a la línea (en CDC, solo «Fuente») | Máx. 2 líneas. Los enlaces abren la página de origen y el texto de la licencia. No es enlace externo de la hoja (fuera de alcance) |
| `execution.credit.changes.none` | Sin cambios | Valor de `{cambios}` | Sin cambios de ningún tipo |
| `execution.credit.changes.trim` | Recortado ({inicio}–{fin} s) | Valor de `{cambios}` | Segundos del recorte |
| `execution.credit.changes.recompress` | Recomprimido a MP4 | Valor de `{cambios}` | **Pendiente**: el dictamen dice «a WebM y MP4»; el ADR D5 elige un solo formato, MP4. Se usa MP4 |
| `execution.credit.changes.noaudio` | Sin audio | Valor de `{cambios}` | |
| `execution.credit.changes.scale` | Reescalado a {ancho} px | Valor de `{cambios}` | `{ancho}` en píxeles |

Notas de `{cambios}`: se unen con «; » (p. ej. «Recortado (2–6 s); Recomprimido a MP4; Sin audio»). Si no cabe en 360 px, se muestra «Recortado y recomprimido» y el detalle queda en Créditos. Máx. 300 caracteres (`changes` del manifiesto).

## Créditos (pantalla «Créditos», sección «Demostraciones»)

Legal §4.2 usa `credits.demos.*`. Aquí se usa el nombre del ADR D6, `credits.media.*`. Ver Pendientes.

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `credits.media.title` | Demostraciones de ejercicios | Créditos, título de la sección | Máx. 2 líneas |
| `credits.media.intro` | Las ilustraciones y los vídeos cortos son de terceros y conservan su licencia. No están bajo la licencia del código de Buffalo Gym. | Créditos, bajo el título | **Legal** |
| `credits.media.poses` | Ilustraciones de Everkinetic (everkinetic.com), CC BY-SA 4.0. Se muestran alternadas. | Créditos, entrada por fuente (Everkinetic) | **Legal**. Se quita «algunas se reescalaron o cambiaron de formato» de la propuesta de legal: las poses no se modifican (ADR D2). Ver Pendientes |
| `credits.media.clips` | Vídeos de varios autores, cada uno con su licencia. Cada uno indica sus cambios. | Créditos, entrada por fuente (clips) | **Legal**. La lista de clips (autor, título, licencia, origen y cambios) se genera desde el manifiesto debajo de esta frase |
| `credits.media.cdc` | Algunos vídeos son del CDC de EE. UU. («Growing Stronger»), de dominio público en EE. UU. Su uso no implica respaldo del CDC ni del Gobierno de EE. UU. | Créditos, entrada por fuente (CDC) | **Legal**. Solo si hay clips del CDC activos |
| `credits.media.notApache` | Estos archivos no están bajo la licencia del código (Apache-2.0). Conservan la licencia de su autor. | Créditos, aviso dentro de la sección | **Legal**. Se muestra siempre que haya medios activos |
| `credits.media.people` | Si apareces en un vídeo o tienes derechos sobre uno y quieres que lo retiremos, escríbenos a {contacto}. | Créditos, pie de la sección | **Pendiente**: `{contacto}` lo decide el dueño (D-L01 y D-L02, no va en git). **Legal** |
| `credits.media.endorse` | Ningún autor ni institución citada patrocina ni respalda Buffalo Gym. | Créditos, pie de la sección | **Legal** |
| `credits.media.none` | Por ahora no hay demostraciones de terceros en esta versión. | Créditos, si no hay medios activos | Se oculta la sección si no hay medios y se muestra esta frase solo en la pantalla de Créditos. No anunciar demostraciones que no existen |

## Ajustes: «Demostraciones»

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.settings.title` | Demostraciones | Título de la tarjeta en Cuenta y ajustes | Máx. 2 líneas |
| `execution.settings.save` | Guardar demostraciones para usar sin conexión | Etiqueta del interruptor (`role="switch"`) | Máx. 2 líneas |
| `execution.settings.on` | Activado | Estado del interruptor, con check | Máx. 12 |
| `execution.settings.off` | Desactivado | Estado del interruptor | Máx. 12 |
| `execution.settings.hint` | Cada una ocupa cerca de {size}. Se descargan al verlas. | Ayuda bajo el interruptor | `{size}` = peso de una demostración (clip). Máx. 2 líneas |
| `execution.settings.used` | {n} demostración guardada · {size} / {n} demostraciones guardadas · {size} | Uso de espacio, bajo la ayuda | Plural `one` / `other` con « / ». `{size}` = total de las dos cachés. Máx. 2 líneas |
| `execution.settings.clear` | Borrar demostraciones | Botón destructivo (contorno) | Máx. 28 |
| `execution.settings.clear.title` | ¿Borrar las demostraciones guardadas? | Hoja de confirmación | Máx. 2 líneas |
| `execution.settings.clear.body` | Se liberan {size}. Tu historial y tus rutinas no cambian. Puedes volver a verlas con conexión y guardarlas otra vez. | Idem | Máx. 4 líneas. Sin promesa de rendimiento |
| `execution.settings.clear.ok` | Borrar | Botón de confirmación (destructivo) | Máx. 12 |
| `common.cancel` | Cancelar | Botón de la confirmación | Clave existente |

## Fuera de alcance (no se escriben en esta entrega)

| Clave o texto | Motivo |
|---|---|
| `execution.external` («Abrir vídeo en el navegador») | **Fuera de alcance.** Se decidió no hacer enlace externo en esta entrega (ADR 0015, decisión 4). Sin embed de terceros |
| `execution.external.note` | Fuera de alcance. Idem |
| `execution.external.off` | Fuera de alcance. Idem |
| `execution.credit.own` («Animación propia de Buffalo Gym.») | No hay animación propia en esta entrega (ADR D6). Reemplazada por `execution.credit.poses` |
| `execution.credit.ai` | No se usa. Solo si algún día una animación propia la hace un agente (dictamen §4.1) |
| `execution.credit.clip` («Vídeo de {autor}, licencia {licencia}.») | Reemplazada por `execution.credit.by`, `.by.chain`, `.bysa` y `.cdc` (dictamen §4.1) |

## Pendientes

Todo lo que depende de otra decisión aparece aquí. Nada se publica sin esta revisión.

1. **`legal` (bloqueante para las filas «Legal»):** revisar todas las líneas de crédito, el aviso `execution.notice` y `credits.media.*`, y dar el visto bueno humano antes de publicar. El dictamen de legal está en borrador; no vale como aprobación.
2. **Nombres de claves de Créditos:** `legal` usa `credits.demos.*` y el ADR D6 usa `credits.media.*`. Esta tabla usa `credits.media.*`. Hay que confirmarlo con `legal` y `frontend`.
3. **Fórmula de las poses (`execution.credit.poses`):** el ADR D6 propone «Ilustraciones de {autor}, licencia {licencia}.»; el dictamen propone una línea con «Se muestran alternadas». Se usa la del dictamen (es la que pide la regla de legal).
4. **Cambios de las poses:** el dictamen de legal ejemplifica «reescaladas y convertidas a WebP», pero el ADR D2 dice que las poses se descargan **sin modificar** (PNG). Por eso aquí `{cambios}` = «Sin cambios» y se quitó «algunas se reescalaron» de `credits.media.poses`. Confirmar con `legal` y `integraciones`. Si el manifiesto cambia, hay que revisar estas dos filas.
5. **Formato de los clips:** el dictamen dice «Recomprimido a WebM y MP4»; el ADR D5 elige un solo formato (MP4). Se usa MP4.
6. **Descripción de los clips en Créditos:** `credits.media.clips` repite la frase de legal («Se recortaron, se recomprimieron y se les quitó el audio»). Como es una generalización, confirmar que es verdadera para todos los clips activos antes de publicar, o generarla por clip.
7. **`{contacto}` (`credits.media.people`):** lo decide el dueño (D-L01 y D-L02). No se publica en git.
8. **Tope de espacio (`execution.settings.cap.*`):** el usuario pidió cubrirlo, pero la maqueta no lo muestra y el ADR D3 describe un desalojo FIFO. `ux` debe decidir si el aviso aparece en la hoja, en Ajustes o en ambos, y si el usuario ve el desalojo. Hasta entonces, la fila está marcada como pendiente.
9. **Aviso en la pestaña Ejecución:** legal pide `execution.notice` en las dos pestañas (D-EJ-L06). La maqueta solo lo pone en Consejos. Confirmar con `ux` el diseño en 360 px con zoom 200 %.
10. **`execution.notice.variant`:** solo si `ux` no garantiza la coherencia entre clip y consejos. Por defecto, no se muestra.
11. **Consejos de técnica:** sus textos no están en esta tabla. Siguen con `revisado=no` y no se publican sin validación del usuario.
12. **Sin verificar en esta entrega:** no hubo shell, así que no se ejecutó ninguna comprobación automática (por ejemplo, que todas las claves de `frontend` existan en `es-CL.ts` o que la maqueta siga cargando las mismas claves). La verificación fue por lectura de las fuentes citadas.
13. **Commit pendiente:** no hay shell en esta sesión, así que no se hizo el commit. Comando propuesto para la sesión principal (no ejecutado):
    ```sh
    git add docs/ux/textos/ejecucion.md
    git commit -m "docs(ux): final texts for watch execution feature" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
    ```
    No se verificó que la rama `feature/ejecucion-textos` exista en este worktree.

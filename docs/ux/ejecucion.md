# «Ver ejecución»: maqueta y especificación

- Estado: propuesta de `ux`, **sin aprobar y sin renderizar** (en este paso no hubo Bash: el HTML no se abrió y los PNG no se exportaron; ver [Verificación](#9-verificación-y-qué-falta)).
- Fecha: 2026-12-12. Dirección A «Brasa» (oscuro por defecto y claro), [sistema de diseño](sistema-diseno.md).
- Partes de: [ficha visual](mapa-muscular/ficha.md), [textos de la ficha](textos/ficha-visual.md), [consejos de técnica](textos/consejos-tecnica.md) y las pantallas actuales (`ExerciseDetailPage.tsx`, `SessionPage.tsx`, rutinas).
- Maqueta: [maquetas/ejecucion/index.html](maquetas/ejecucion/index.html) (tablero de 25 pantallas más una prueba navegable). PNG: `maquetas/ejecucion/png/` tras ejecutar [render.cjs](maquetas/ejecucion/render.cjs).
- Sin referencias externas. La figura animada es un dibujo propio (SVG animado por JS en la maqueta); no hay imágenes de terceros.

## 1. Idea en una línea

Un botón «Ver ejecución» abre una hoja con una animación corta en bucle de dos posiciones, controles y los consejos de técnica. El mismo botón vive en la ficha, la rutina y la sesión. La hoja no depende del origen del material: acepta animación propia, clip autoalojado o, de respaldo, un enlace externo.

## 2. Flujo y mapa de pantallas

```
Ejercicios → Ficha ──[Ver ejecución]──┐
Rutinas → Rutina ───[Ver]─────────────┼─→ Hoja «Cómo se hace» ─ Ejecución | Consejos ─ [Cerrar] → vuelve al botón
Sesión activa ──────[Ver ejecución]───┘          │
                                                 └─ estados: cargando · error · sin conexión · guardada ·
                                                    sin demostración · reducir movimiento · enlace externo
Ajustes → Demostraciones (guardar sin conexión, borrar)
```

| # | Pantalla | Cambio |
|---|---|---|
| 1 | Ficha | Poster-botón arriba del mapa; los consejos siguen en la página |
| 2 | Hoja «Cómo se hace» | Nueva: animación, controles, crédito, descarga, consejos |
| 3 | Rutina | Botón compacto «Ver» por ejercicio |
| 4 | Sesión | Botón «Ver ejecución» bajo el nombre; hoja sobre la sesión |
| 5 | Estados | 8 estados de la hoja (§5) |
| 6 | Ajustes | Tarjeta «Demostraciones» y confirmación de borrado |
| 7 | Escritorio | Diálogo o panel lateral |

## 3. Decisiones de diseño (lo ya resuelto)

1. **Visible, no escondido.** En la ficha es una tarjeta-botón con la primera posición y un reproducir de brasa, en la parte alta. No compite con la acción principal («Agregar a rutina» sigue siendo el único botón sólido de brasa).
2. **Botón compacto en rutina y sesión.** Rutina: «▶ Ver» de 44 px de alto (nombre accesible «Ver ejecución: {ejercicio}», que contiene el texto visible, WCAG 2.5.3). Sesión: «▶ Ver ejecución» bajo el nombre, a la izquierda de «Última: …», lejos de «Serie hecha» y de los pasos de ± (56 px) para no provocar toques errados.
3. **La sesión no se pierde.** La hoja es superpuesta; la pantalla de abajo queda intacta e inerte, el cronómetro y el descanso siguen corriendo, y la hoja muestra una franja «Descanso 1:12 · sigue corriendo». Al cerrar, el foco vuelve al botón que la abrió.
4. **Dos posiciones, en bucle.** Posición 1, pausa corta, transición, posición 2, pausa, vuelta. Ciclo de 4,4 s a 1× y 8,8 s a 0,5×. Un chip «Posición 1 / 2» marca la actual (relleno invertido, no solo color).
5. **Controles siempre presentes:** Pausar o Reanudar (texto e icono), Reiniciar, velocidad 0,5× / 1×. Cumple 2.2.2 (pausar, detener) y 2.5.8 (objetivos ≥ 44 px; los principales 52 px).
6. **Sin sonido ni reproducción con sonido.** No hay audio en el diseño.
7. **Crédito siempre visible** bajo los controles: «Animación propia de Buffalo Gym.» o «Vídeo de {autor}, licencia {licencia}.»
8. **Los consejos son la alternativa en texto** de la animación (1.1.1, 1.2.x). Están en la hoja y en la ficha; la animación lleva `role="img"` con nombre que apunta a ellos.

## 4. La hoja

| Parte | Detalle |
|---|---|
| Contenedor | Móvil: hoja inferior de hasta el 93 % del alto, con fondo inerte, foco atrapado, `Esc` cierra y el foco vuelve al botón (patrón de «Hoja inferior» del sistema). Escritorio: ver §7 |
| Cabecera | Título «Cómo se hace» (h2), nombre del ejercicio y cerrar (44 px) |
| Pestañas (principal) | «Ejecución» y «Consejos»; `role="tablist"`, flechas izquierda y derecha cambian de pestaña |
| Pestaña Ejecución | Escenario 16:10 con chips de posición, [Pausar][Reiniciar], velocidad, fila de descarga o de «Guardada», crédito |
| Pestaña Consejos | Cuatro bloques (posición inicial, ejecución, errores comunes, respiración) y el aviso fijo |
| Alternativa en secciones | Escenario fijo (2:1) arriba y los consejos desplazables debajo; se ve en la maqueta 08 y en el panel lateral |

## 5. Estados de la hoja

| Estado | Qué se ve | Salida |
|---|---|---|
| **Animación** (en línea, sin descargar) | Bucle + controles + «Descargar para ver sin conexión (0,8 MB)» | Descargar, cerrar |
| **Guardada** | Igual, con «Guardada en tu teléfono» (check + texto) y «Quitar» | Funciona sin conexión |
| **Cargando** | Esqueleto del escenario y de los botones, texto «Cargando animación…» (`role="status"`); fijo con movimiento reducido | Consejos accesibles en la otra pestaña |
| **Error de carga** | Aviso de error (`role="alert"`) con «Reintentar» (sin culpar, sin detalle técnico) | Consejos disponibles |
| **Sin conexión, no descargada** | Aviso de advertencia con motivo y botón «Leer los consejos». Ya no se ofrece descargar (necesita red) | Consejos |
| **Sin demostración** | Círculo con mancuerna, «Sin demostración todavía» y texto; abre directo en Consejos con el mismo aviso arriba | Consejos |
| **Reducir movimiento** | No arranca sola: posición fija, aviso, selector «Ver posición 1 / 2» (cambio instantáneo) y «Reproducir» (un solo ciclo de 4,4 s y se detiene; no supera los 5 s de WCAG 2.2.2) | El selector sustituye al movimiento |
| **Enlace externo** (respaldo) | Escenario estático con insignia de enlace, aviso «Se abre fuera de Buffalo Gym y necesita conexión.», botón «Abrir vídeo en el navegador» (`target=_blank`, `rel=noopener noreferrer`) y el crédito del vídeo. Sin conexión: botón con `aria-disabled` y «Desactivado: sin conexión» | Consejos |

En la lista de la rutina el botón se oculta solo si el ejercicio no tiene ni demostración ni consejos (ejercicio propio, CA-108). Si tiene consejos pero no demostración, el botón se muestra y abre la hoja en Consejos.

## 6. Ajustes: «Demostraciones»

Tarjeta con interruptor «Guardar demostraciones para usar sin conexión» (etiqueta de texto y check «Activado»), ayuda «Cada una ocupa cerca de 0,8 MB. Se descargan al verlas.», uso «Guardadas: 6 · 4,8 MB» y «Borrar demostraciones» (contorno destructivo). Confirmar en hoja: dice cuánto se libera y que el historial y las rutinas no cambian (regla 3 del sistema). Apagar el interruptor no borra lo guardado.

## 7. Escritorio (≥ 1024)

- **Diálogo modal (recomendado).** Centrado, 900 px: animación y controles a la izquierda, consejos a la derecha, sin pestañas, porque cabe todo.
- **Panel lateral no modal.** 460 px a la derecha; la ficha o la sesión siguen operables. Útil para entrenar con el portátil o la tablet. `role="complementary"`, sin inertizar el resto.
- Móvil y escritorio comparten los mismos estados y textos.

## 8. Accesibilidad y reglas (WCAG 2.2 AA)

| Criterio | Cómo se cumple |
|---|---|
| 2.2.2 Pausar, detener, ocultar | Botón Pausar o Reanudar siempre visible; con reducir movimiento no hay reproducción automática |
| 1.1.1 / 1.2.x Alternativa | Consejos en texto en la hoja y en la ficha; escenario con nombre accesible; chips decorativos con `aria-hidden` |
| 2.5.8 / NF-06 Objetivos | Todos los controles ≥ 44 px; los de reproducir y reiniciar 52 px; separación de 8 px |
| 2.5.3 Etiqueta en el nombre | «Ver» → «Ver ejecución: {ejercicio}»; «0,5×» → «0,5×, velocidad media» |
| 2.4.3 / 2.4.7 / 2.4.11 Foco | Contorno `--focus` de 3 px; al abrir, el foco va al título de la hoja; al cerrar, vuelve al botón; foco atrapado; `Esc` cierra |
| 4.1.2 Roles | `dialog` con `aria-modal`, `tablist/tab/tabpanel`, interruptor con `role="switch"` y `aria-checked`, grupo de velocidad con `aria-pressed` |
| 4.1.3 Mensajes | Cargando y sin conexión con `role="status"`; error con `role="alert"` |
| 1.4.1 No solo color | Posición actual: relleno invertido; guardada: check y texto; interruptor: texto «Activado» y check |
| 1.4.10 Reflujo | A 360 px y zoom 200 % sin desplazamiento horizontal; los botones se apilan |
| Teclado | Tab recorre cabecera, pestañas, controles y descarga; flechas cambian de pestaña |

**Contraste.** No hay colores nuevos: solo se combinan tokens ya calculados en [sistema-diseno.md §2.1](sistema-diseno.md) (no se recalcularon ni se ejecutó `contraste.mjs`). Pares usados y su ratio (oscuro / claro): texto y `muted` sobre `surface` 14,00 y 7,60 / 18,22 y 7,55; `muted` sobre `raised` (velocidad, chips) 6,63 / 6,04; `bg` sobre `text` (pestaña y chip activos) 16,19; `on-primary` sobre `primary` (reproducir) 5,95 / 6,37; `on-accent-fill` sobre `accent-fill` (franja de descanso) 5,66 / 6,37; `ok` sobre `surface` 8,96 / 6,53; `warn` sobre `warn-bg` 7,89 / 5,77; `text` sobre `danger-bg` 13,51 / 15,0; `accent-text` sobre `surface` (títulos de bloque) 9,99 / 6,37; borde de controles sobre `surface` 3,82 / 4,43 (mínimo 3). La figura usa los tokens `--mm-*` del mapa (contorno 3:1). `accesibilidad` debe verificar con transparencias y el render real.

## 9. Verificación y qué falta

**Hecho:** lectura de sistema de diseño, textos, mapa, requisitos y código; escritura del HTML y del script de exportación.

**No hecho (sin Bash en este paso):**

- Abrir `index.html`: es probable que aparezcan errores de JavaScript o de maquetación menores (nunca se ejecutó).
- Exportar los PNG: `NODE_PATH="$HOME/.cache/ui-mockups/node_modules" node docs/ux/maquetas/ejecucion/render.cjs` (si falta Playwright, `bash <skill ui-mockups>/scripts/render.sh` lo instala). El script imprime los errores de consola.
- Revisar cada PNG a 100 % y con zoom, en claro y oscuro; ajustar proporciones de la figura (placeholder) y del poster.
- Comprobar teclado y lector de pantalla: `accesibilidad`.

## 10. Textos nuevos (para `redactor-ux`)

Los textos son de relleno en es-CL con «tú»; `redactor-ux` los revisa. Todas las claves nuevas empiezan por `execution.`. Marcadores: `{ejercicio}`, `{size}`, `{n}`, `{autor}`, `{licencia}`, `{tiempo}`.

| Clave | Texto | Dónde aparece |
|---|---|---|
| `execution.view` | Ver ejecución | Poster de la ficha; botón de la sesión |
| `execution.view.short` | Ver | Botón compacto de la rutina |
| `execution.view.aria` | Ver ejecución: {ejercicio} | Nombre accesible de los tres botones |
| `execution.poster.hint` | Mira el movimiento en 2 posiciones | Ficha, bajo el botón |
| `execution.title` | Cómo se hace | Título de la hoja |
| `execution.tab.move` | Ejecución | Pestaña |
| `execution.tab.tips` | Consejos | Pestaña |
| `execution.stage.alt` | Animación de {ejercicio}: pasa de la posición 1 a la posición 2 y vuelve. Los pasos escritos están en Consejos. | Nombre accesible del escenario |
| `execution.pose.1` / `.2` | Posición 1 / Posición 2 | Chips del escenario; selector con reducir movimiento |
| `execution.pause` / `.resume` | Pausar / Reanudar | Botón principal de la hoja |
| `execution.restart` | Reiniciar | Botón secundario |
| `execution.speed` | Velocidad | Etiqueta del grupo |
| `execution.speed.half` / `.one` | 0,5× / 1× | Botones de velocidad |
| `execution.speed.half.aria` / `.one.aria` | 0,5×, velocidad media / 1×, velocidad normal | Nombre accesible |
| `execution.play` | Reproducir | Con reducir movimiento (un ciclo) |
| `execution.reduce.note` | Tienes activado «reducir movimiento», así que la animación no se reproduce sola. | Aviso en ese estado |
| `execution.reduce.pose` | Ver posición | Etiqueta del selector |
| `execution.loading` | Cargando animación… | Estado cargando |
| `execution.error.title` | No pudimos cargar la animación | Estado de error |
| `execution.error.body` | Revisa tu conexión e inténtalo otra vez. Los consejos siguen disponibles. | Estado de error |
| `execution.offline.title` | Esta demostración no está guardada | Sin conexión y sin descargar |
| `execution.offline.body` | Sin conexión no se puede ver. Mientras tanto, lee los consejos. | Idem |
| `execution.goTips` | Leer los consejos | Botón en los estados sin animación (pestañas) |
| `execution.download` | Descargar para ver sin conexión ({size}) | Fila de descarga |
| `execution.saved` | Guardada en tu teléfono | Fila de guardada |
| `execution.saved.remove` / `.aria` | Quitar / Quitar la demostración guardada en tu teléfono | Botón y su nombre accesible |
| `execution.nodemo.title` | Sin demostración todavía | Estado sin demostración |
| `execution.nodemo.body` | Aún no tenemos una animación de este ejercicio. Lee los consejos de técnica. | Idem |
| `execution.external` | Abrir vídeo en el navegador | Respaldo con enlace |
| `execution.external.note` | Se abre fuera de Buffalo Gym y necesita conexión. | Aviso del respaldo |
| `execution.external.off` | Desactivado: sin conexión | Motivo con el botón desactivado |
| `execution.credit.own` | Animación propia de Buffalo Gym. | Crédito (pasa por `legal`) |
| `execution.credit.clip` | Vídeo de {autor}, licencia {licencia}. | Crédito (pasa por `legal`) |
| `execution.rest` | Descanso {tiempo} · sigue corriendo | Franja en la hoja durante la sesión |
| `execution.settings.title` | Demostraciones | Ajustes, título de la tarjeta |
| `execution.settings.save` | Guardar demostraciones para usar sin conexión | Etiqueta del interruptor |
| `execution.settings.on` / `.off` | Activado / Desactivado | Texto de estado del interruptor |
| `execution.settings.hint` | Cada una ocupa cerca de {size}. Se descargan al verlas. | Ayuda bajo el interruptor |
| `execution.settings.used` | Guardadas: {n} · {size} | Uso de espacio |
| `execution.settings.clear` | Borrar demostraciones | Botón |
| `execution.settings.clear.title` | ¿Borrar las demostraciones guardadas? | Hoja de confirmación |
| `execution.settings.clear.body` | Se liberan {size}. Tu historial y tus rutinas no cambian. Podrás volver a descargarlas. | Idem |
| `execution.settings.clear.ok` | Borrar | Botón de confirmación |

**Claves existentes que se reutilizan:** `common.close`, `common.retry`, `common.cancel`, `sync.offline`, `exercise.addToRoutine`, `session.exercise.pos`, `session.exercise.menu`, `ficha.map.*`, `ficha.tips.title`, `ficha.tips.start`, `ficha.tips.move`, `ficha.tips.mistakes`, `ficha.tips.breath`, `ficha.tips.notice`. Los textos de los consejos son la muestra de [consejos-tecnica.md](textos/consejos-tecnica.md) (press de banca) y siguen con `revisado=no`: no se publican hasta que el usuario los valide.

## 11. Decisiones abiertas para el usuario

| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| D-EJ-01 | Hoja inferior o pantalla completa en móvil | Hoja inferior (93 % del alto) o pantalla completa | **Hoja inferior**: no saca de la sesión, vuelve al mismo punto y permite ver la serie al fondo; pantalla completa solo si la fuente es un clip grande |
| D-EJ-02 | Pestañas o secciones | «Ejecución / Consejos» en pestañas, o animación fija con consejos debajo | **Secciones con animación fija** si el espacio lo permite (ves el movimiento mientras lees); **pestañas** si la animación es grande o en 360 px con zoom. En escritorio, ambas a la vez |
| D-EJ-03 | Descarga bajo demanda o automática | Botón «Descargar», todo con Wi-Fi o al abrir | **Bajo demanda al ver (caché en tiempo de ejecución) y ajuste opcional «Guardar»**: respeta datos móviles y el espacio; se alinea con el límite de caché de la ficha visual (CA-96) |
| D-EJ-04 | Botón en rutina: «Ver» o solo icono | «Ver» con icono o icono solo | **«▶ Ver»**: un icono solo no se entiende para gente novata |
| D-EJ-05 | Botón cuando no hay demostración | Ocultar, o mostrarlo con «Sin demostración todavía» | **Mostrar si hay consejos** y ocultar solo si no hay nada que ver (ejercicio propio) |
| D-EJ-06 | «Reproducir» con reducir movimiento | Un ciclo, o solo el selector de posiciones | **Ambos** (así está maquetado): el selector es la alternativa sin movimiento |
| D-EJ-07 | Descanso sobre la hoja | Franja dentro de la hoja o ninguna | **Franja** (así está maquetado) |
| D-EJ-08 | Escritorio | Diálogo o panel lateral | **Diálogo** para la ficha; **panel** si se prueba en la sesión de escritorio |

## 12. Qué depende de la investigación de fuentes

| Tema | Si gana la animación propia | Si gana el clip abierto | Si gana el enlace externo |
|---|---|---|---|
| Escenario | La figura SVG dibujada (como la maqueta) por ejercicio | Un `<video>` o imagen animada autoalojada, mismo marco 16:10 | Poster estático con el botón de enlace |
| Peso y descarga | Muy bajo (SVG); la fila de descarga puede no hacer falta | Unos 0,8 MB por clip; usa descarga y ajuste | No hay descarga |
| Crédito | «Animación propia» | Autor y licencia visibles (obligatorio, pasa por `legal`) | «Vídeo de {autor}» y aviso de salida de la app |
| Sin conexión | Siempre | Solo si se guardó | No funciona |
| Esfuerzo | Alto (dibujar y animar cada ejercicio) | Medio | Bajo |
| Cambios en la maqueta | Ninguno | Ninguno | Solo el estado «Enlace externo» |

## 13. Handoff para `frontend`

- Componentes: `ExecutionButton` (variantes poster, pill, texto largo), `ExecutionSheet` (hoja o diálogo o panel), `ExecutionPlayer` (escenario, controles, estado), `TipsBlock` (reutilizable en la ficha), `SavedDemosCard` (Ajustes).
- La maqueta es referencia visual, **no código de producción**: la animación está hecha con JavaScript de demostración para dibujar el brazo; el producto usará el material elegido (clip, SVG o enlace).
- Comportamiento: abrir la hoja no navega ni cambia la ruta de la sesión; el cronómetro y el descanso siguen. Pausar no reinicia. Cambiar la velocidad mantiene la posición. Cerrar devuelve el foco al botón de origen.
- Reducir movimiento: leer `prefers-reduced-motion` al abrir; no iniciar la reproducción; mostrar el selector de posiciones.
- Casos borde: nombres largos del ejercicio (2 líneas), 360 px con zoom 200 %, texto del sistema grande, perder la conexión con la hoja abierta (pasar a «Sin conexión»), reintentar durante la carga, abrir el botón con la hoja abierta (ignorar), `Esc` en la hoja, ejercicio sin demostración en la rutina, descarga interrumpida y espacio insuficiente (mensaje con la acción «Borrar demostraciones»).
- `accesibilidad` puede auditar la maqueta y, después, la implementación. Puntos a mirar: anuncio al abrir la hoja, nombre de los tres botones, flechas en las pestañas, foco al cerrar y contraste real de los chips sobre el escenario.

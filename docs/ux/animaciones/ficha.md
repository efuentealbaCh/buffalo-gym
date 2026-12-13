# Cómo se integra la animación propia en «Cómo se hace»

- Estado: propuesta de `ux`, **sin renderizar ni aprobar**. ✅arquitectura **no** dado: lo que toca datos (dónde vive el patrón de cada ejercicio) es tentativo.
- Fecha: 2026-12-12.
- Parte de: [«Ver ejecución»](../ejecucion.md) (la hoja, los controles y los estados ya diseñados), [la ficha del mapa muscular](../mapa-muscular/ficha.md), [figura.md](figura.md), [patrones.md](patrones.md) y [props.md](props.md). Prueba de concepto: [maqueta.html](maqueta.html).
- Decisión que cierra: en [ejecucion.md §12](../ejecucion.md) gana la columna «animación propia» (la figura SVG por ejercicio). El usuario lo pidió el 2026-12-12.

## 1. Qué cambia respecto de la hoja ya diseñada

| Parte de la hoja | Antes (marco de [ejecucion.md](../ejecucion.md)) | Con la animación propia |
|---|---|---|
| Escenario | 16:10, «dos posiciones en bucle» | **1:1** (`viewBox` 320 × 320, rig v2): la figura llena ≥ 75 % del alto y una vista lateral de pie o tumbada cabe sin recortes; figura animada entre 2 y 3 poses clave, en bucle de 4,4 s. Cambia el marco de [ejecucion.md](../ejecucion.md) y el `viewBox` 160 × 100 del ADR 0016: lo decide `arquitecto` / `frontend` (ver el reporte) |
| Vista de 3 fases | No estaba | Tira de tres paneles con la misma cámara y una flecha discreta hacia la fase siguiente ([figura.md §8](figura.md)); opcional dentro de la hoja |
| Chips «Posición 1 / 2» | Relleno invertido en la posición actual | Chip de **fase** con texto: «Bajada», «Subida», «Pausa»; la pose fija se elige con el selector de posiciones |
| Músculo | No estaba | Iluminado en sincronía con el esfuerzo (ver §3) y leyenda «Principal / Secundario» bajo el escenario |
| Crédito | «Animación propia de Buffalo Gym.» | Igual (clave `execution.credit.own`); pasa por `legal` |
| Descarga sin conexión | Fila «Descargar (0,8 MB)» | **Desaparece**: el rig (≈ 3 KB) y los datos de los patrones (≈ 2 KB cada uno) viajan con la app y se precachean; no hay fila de descarga ni tarjeta «Demostraciones» en Ajustes |
| Poster en la ficha | Primera posición con botón | La primera pose del patrón, con el botón de reproducir (sin animar: es un `<svg>` estático) |
| Consejos | Pestaña o sección «Consejos» | Sin cambios; son la alternativa en texto de la animación |

Lo demás de la hoja no cambia: cabecera, pestañas, foco atrapado, Esc, franja de descanso en la sesión, escritorio (diálogo o panel). La animación no necesita red: el estado «Sin conexión, no descargada» no existe para las propias.

## 2. Controles

Los de [ejecucion.md §3](../ejecucion.md), con estos añadidos:

| Control | Detalle |
|---|---|
| **Pausar / Reanudar** | Botón principal de la hoja (52 px). Congela la pose y la iluminación del instante. Si hay movimiento reducido, ver §4 |
| **Reiniciar** | Vuelve a la primera pose y a la fase 1; no cambia pausa ni velocidad |
| **Velocidad** | 0,5× / 1× (grupo con `aria-pressed`). Cambiarla mantiene la pose |
| **Posición** | Selector «Posición 1, 2 o 3» (con el nombre: «arriba», «a mitad», «fondo»), 44 px. Siempre disponible; con movimiento reducido es el control principal. Elegir una pone pausa |
| **Fase** | Texto «Fase: Bajada (1 de 4)» sobre los controles, `aria-hidden` (la información de fondo está en los consejos y en el texto del patrón) |
| Leyenda | Dos muestras, igual que el mapa: relleno sólido = Principal; trama con borde discontinuo = Secundario (28 × 16 px, texto al lado). Si el patrón no tiene secundarios, solo «Principal» |
| Lista de músculos | La del mapa (`MuscleList`): principal y secundarios en texto, con las aclaraciones |

Todos ≥ 44 px, separación 8 px, orden de foco: cerrar, pestañas, Pausar, Reiniciar, velocidad, posiciones, leyenda (no foco), consejos.

## 3. Iluminación del músculo

- Regiones del [mapa](../mapa-muscular/regiones.md) en vista lateral; el patrón dice cuál es el principal y cuáles los secundarios (ver [patrones.md](patrones.md)). Los músculos que no se ven de lado se nombran en la lista de texto.
- Se ilumina de continuación: la **opacidad del relleno** sube con el esfuerzo (concéntrica) y baja al frenar, sin pasar de 0,5 abajo; el contorno de la región no cambia. Así no hay instante en que desaparezca el principal, y el cambio de intensidad no es el único canal (siempre hay relleno sólido frente a trama).
- Sincronía: la opacidad se calcula con la misma fase que la pose (misma `u` del mismo instante), no con otra animación: no se pueden desfasar.
- Pausar congela también la iluminación; con movimiento reducido, el selector de posición muestra la iluminación del extremo de esa pose.

## 4. Movimiento reducido (`prefers-reduced-motion: reduce`)

| Comportamiento | Detalle |
|---|---|
| Al abrir | No arranca sola: pose 1 fija, aviso «Tienes activado "reducir movimiento"…» (clave `execution.reduce.note`) |
| «Reproducir» | Un solo ciclo de 4,4 s y se detiene en la pose 1. Botón «Detener» durante el ciclo |
| Selector de posición | El control principal; cambio instantáneo, sin interpolación |
| Iluminación | Fija en la pose; el cambio entre poses es instantáneo |
| Preferencia cambiada con la hoja abierta | Se aplica al momento (se detiene o se ofrece reproducir) |

4,4 s está por debajo de los 5 s de WCAG 2.2.2 y el usuario lo inicia: no hace falta control de pausa, pero se ofrece «Detener».

## 5. Estados

| Estado | Qué se ve | Salida |
|---|---|---|
| **Animando** | Bucle, fase en texto, iluminación en sincronía | Pausar, cerrar |
| **Pausado** | Pose y músculo congelados; el botón dice «Reanudar» | Reanudar, elegir posición |
| **Posición fija** | Pose clave y sus músculos; el selector marca la elegida (`aria-pressed`) | Reproducir |
| **Cargando** | Esqueleto del escenario (rectángulo 16:10 y 2 líneas) con «Cargando animación…» (`role="status"`); fijo con movimiento reducido. Con módulos precacheados casi no se ve | Consejos en la otra pestaña |
| **Error de datos** | Aviso de error (`role="alert"`) con «Reintentar»: el patrón no cargó. Los consejos siguen | Consejos |
| **Sin demostración** | El ejercicio no tiene patrón (ejercicio propio, cardio, movilidad o patrón aún por dibujar): estado «Sin demostración todavía» de [ejecucion.md §5](../ejecucion.md), abre en Consejos | Consejos |
| **Sin conexión** | Igual que animando: todo es local; no hay aviso ni ícono roto | — |
| **Patrón parcial** | Si el ejercicio solo tiene dibujada la vista lateral y el músculo no se ve de lado, la figura se anima y el músculo se nombra solo en la lista | — |

## 6. Datos y peso

- Un patrón es un objeto JSON (poses, ciclo, músculos, equipo, texto alternativo), como `EJEMPLOS` en [herramientas/ejemplos.js](herramientas/ejemplos.js): ≈ 2 KB sin comprimir. Con 14 patrones y sus variantes, bajo 40 KB; con 28, bajo 80 KB. El rig suma ≈ 5 KB. No hace falta cargar los 14 a la vez: un módulo por patrón, cargado al abrir la hoja.
- **Decisión de `arquitecto`** (✅arquitectura pendiente): cómo se une cada ejercicio con su patrón y variante. Propuesta: columna `patron` en `catalog/own/overrides.csv` (`P01a`, `P07a`…, vacío = sin demostración) y los patrones en `apps/web`, con una prueba que falle si un ejercicio núcleo apunta a un patrón inexistente o si los ángulos de una pose salen del rango (`fueraDeLimites`).
- Sin dependencias nuevas: JavaScript puro y SVG; ni librería de animación ni Lottie.

## 7. Textos clave pendientes para `redactor-ux`

Los de relleno están en [patrones.md](patrones.md) (texto accesible de cada patrón) y en la maqueta. Todas las claves nuevas empiezan por `animation.`; se reutilizan las `execution.*` de [ejecucion.md §10](../ejecucion.md).

| Clave | Texto de relleno | Dónde |
|---|---|---|
| `animation.phase` | Fase: {fase} ({n} de {total}) | Sobre los controles (`aria-hidden`) |
| `animation.phase.down` / `.up` / `.hold` / `.rest` | Bajada / Subida / Pausa / Pausa en reposo | Nombre de la fase; cambian por patrón (`animation.phase.extend`, `.curl`…) |
| `animation.pose` | Posición {n}: {nombre} | Selector de posición |
| `animation.pose.up` / `.mid` / `.down` / `.bottom` / `.hang` | arriba / a mitad / abajo / fondo / colgado | Nombre de la pose |
| `animation.legend.primary` / `.secondary` | Principal / Secundario | Leyenda |
| `animation.muscles` | Músculos que trabaja | Encabezado de la lista |
| `animation.alt.<patrón>` | El texto accesible de cada patrón (14 + variantes) | Nombre accesible del escenario (`role="img"`) |
| `animation.view.front` / `.side` | vista frontal / vista lateral | Parte del texto accesible |
| `animation.nopattern.title` / `.body` | Sin demostración todavía / Aún no tenemos una animación de este ejercicio… | Estado sin patrón (reutiliza `execution.nodemo.*` si basta) |
| `animation.note.deep` | {músculo} es un músculo profundo; el mapa marca la zona visible más cercana | Si el principal es profundo (reutiliza `map.deep`) |
| `animation.credit` | Animación propia de Buffalo Gym. | Reutiliza `execution.credit.own` |

Nombres de músculos y aclaraciones: los de la ficha (`muscle.hint.*`, `map.*`); no se duplican.

## 8. Handoff para `frontend`

- Componentes: `ExecutionFigure` (SVG y rig), `ExecutionStage` (escenario, fase, leyenda), `PoseSelector`, y los de [ejecucion.md §13](../ejecucion.md). El renderizador del rig interpola ángulos y reescribe el SVG por cuadro (`requestAnimationFrame`); no usa SMIL ni CSS animations por segmento.
- Comportamiento: pausar no reinicia; cambiar la velocidad mantiene la pose; cerrar la hoja detiene el bucle y libera el `requestAnimationFrame`; con la pestaña oculta (`document.hidden`) se pausa; el `uid` de cada SVG es único por instancia.
- Casos borde: ejercicio sin patrón, patrón con una sola pose (plancha: solo iluminación pulsante), `prefers-reduced-motion` cambiando con la hoja abierta, 360 px con zoom 200 % (el escenario escala, la leyenda se envuelve), tema claro y oscuro, `forced-colors`, texto del sistema grande, pérdida de red (sin efecto) y varias animaciones en pantalla (solo se anima la de la hoja abierta).
- `accesibilidad` puede auditar: nombre del escenario, anuncio de la fase (no hay `aria-live`: no se anuncia cada cuadro), pausa, reducir movimiento, contraste real de la iluminación con transparencia y el uso de color como único canal (no lo es: sólido contra trama).

# Textos de las animaciones propias de ejecución (es-CL, tratamiento «tú»)

- Fuente: [ADR 0016](../../adr/0016-animaciones-propias-por-patron.md) (D2, D4, D5 y tabla AN-T), [textos de «Ver ejecución»](ejecucion.md) (claves ya existentes, no se repiten), [especificación de UX](../ejecucion.md) y [dictamen de legal §4.1 y §6](../../legal/ejecucion.md).
- Mismo formato que `ejecucion.md`: clave, texto, dónde aparece, notas.
- Estado: **borrador listo para `frontend`**, salvo las filas marcadas **Legal** (dependen de `legal` y de revisión humana antes de publicarse) y las marcadas **Pendiente** (decisión abierta, ver [Pendientes](#pendientes)).
- Ámbito: solo las animaciones propias (`kind: 'own'`). Las poses y los clips de terceros siguen con sus claves de `ejecucion.md`.

## Convenciones

- **Variables:** `{ejercicio}` (nombre del ejercicio), `{descripcion}` (campo `alt` del patrón o del ejercicio), `{n}` (número de posición, 1 a 4), `{total}` (cantidad de posiciones del selector, 2 a 4).
- **Guía de `alt`** (`animationAltSchema` del ADR 0016):
  - entre 20 y 240 caracteres, termina en punto, sin «;» ni saltos de línea;
  - empieza por la vista: «Figura de lado…» o «Figura de frente…» (o «Figura vista desde arriba…» para cenital);
  - verbo en presente, en orden de movimiento: qué se mueve, hacia dónde y cómo vuelve;
  - describe lo que se ve, sin juicios ni la palabra «error», «mal», «incorrecto» ni «peligroso»; no promete resultados ni salud;
  - no nombra el ejercicio: eso lo pone `execution.stage.alt.own`;
  - el equipo se nombra solo si se ve («barra», «mancuernas», «máquina»).
- **Plurales:** no hay claves con plural en esta tabla. Si `frontend` necesita «1 posición» / «2 posiciones», la forma es `one` / `other` con « / ».
- **Límites:** las etiquetas de posición caben en una línea a 360 px (máx. 16 caracteres). El escenario y el crédito, en 3 líneas como máximo.
- **Tono:** sin promesas de rendimiento, salud ni resultados. La animación es orientativa, como los consejos.

## Escenario y fase

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.stage.alt.own` | Animación de {ejercicio}. {descripcion} | Nombre accesible del escenario de la animación propia (`role="img"`) | Lo lee el lector de pantalla una vez. Reemplaza a `execution.stage.alt` solo con animación propia. `{descripcion}` = `alt` del ejercicio, o del patrón si el ejercicio no tiene uno. Máx. 280 caracteres en total. Los pasos escritos siguen en Consejos |
| `execution.phase.concentric` | Esfuerzo | Chip de fase, fase concéntrica | Máx. 16. Va con `aria-hidden` (la alternativa es `alt` más los consejos). **Pendiente:** confirmar con `ux` si «Esfuerzo» se entiende en todos los patrones (ver Pendientes) |
| `execution.phase.eccentric` | Regreso lento | Chip de fase, fase excéntrica | Máx. 16. Sin juicio: describe el tramo de vuelta |
| `execution.phase.isometric` | Pausa tensa | Chip de fase, fase isométrica (sostener) | Máx. 16 |
| `execution.phase.rest` | Reposo | Chip de fase, fase de reposo | Máx. 16 |

## Posiciones y controles de la animación

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.pose.n` | Posición {n} | Opción del selector «Ver posición» (movimiento reducido) con 3 o 4 posiciones; etiqueta del chip de posición | Máx. 16. Sustituye a `execution.pose.1` y `execution.pose.2` solo con animación propia; esas dos siguen para las poses de terceros |
| `execution.pose.n.aria` | Posición {n} de {total} | Nombre accesible de cada opción del selector de posiciones | Máx. 40. Para lector de pantalla; el texto visible es `execution.pose.n` |
| `execution.poster.hint.own` | Mira el movimiento animado. | Ficha, bajo «Ver ejecución», con animación propia | Máx. 40. **Nuevo.** Reemplaza a `execution.poster.hint` («en 2 posiciones»), que no vale con N posiciones |

Los demás controles (`execution.pause`, `execution.resume`, `execution.restart`, `execution.speed.*`, `execution.play`, `execution.reduce.note`, `execution.reduce.pose`) se reutilizan tal como están en `ejecucion.md`. Con movimiento reducido, `execution.play` reproduce un ciclo y se detiene, como indica el ADR 0016 D2.

## Créditos de la animación propia

| Clave | Texto | Dónde aparece | Notas |
|---|---|---|---|
| `execution.credit.ai` | Animación hecha para Buffalo Gym con un asistente de IA. Licencia Apache-2.0. | Línea de crédito bajo los controles de la hoja y bajo el póster, si el patrón tiene `author: 'ai-assistant'` | **Legal.** Texto del dictamen §4.1, sin cambios. Sin enlaces externos (no hay fuente de terceros). Es el texto que usan hoy todas las animaciones propias |
| `execution.credit.own` | Animación propia de Buffalo Gym. | Igual que el anterior, si el patrón tiene `author: 'human'` | **Legal.** Reinstaurada para animaciones propias hechas por personas (ADR 0016 D5). En `ejecucion.md` figura como «fuera de alcance»: esta fila la reemplaza para animaciones propias. No usar para poses de Everkinetic (dictamen §4) |
| `credits.animations` | Las animaciones de ejecución son propias de Buffalo Gym, hechas con un asistente de IA, y tienen licencia Apache-2.0. | Créditos, sección «Demostraciones de ejercicios», antes de la lista de fuentes de terceros | **Legal.** Texto del ADR 0016 D5. Si el patrón es `human`, la frase «hechas con un asistente de IA» no aplica: **Pendiente** (ver Pendientes), por ahora se usa la misma frase |

## Plantillas de `alt` por patrón (D3, 30 patrones)

Cada patrón tiene un `alt` de respaldo. Un ejercicio puede sobrescribirlo con uno propio. Las plantillas describen el movimiento visible, con la vista y el equipo base; `frontend` no las muestra tal cual: son el valor de `alt` que escriben los JSON de patrón (AN-3).

| # | Patrón (`id`) | Plantilla de `alt` |
|---|---|---|
| 1 | `horizontal-press` | Figura de lado, acostada en un banco: baja el peso hasta el pecho y lo empuja hasta estirar los brazos. |
| 2 | `push-up` | Figura de lado, boca abajo: baja el cuerpo doblando los codos y lo sube hasta estirar los brazos. |
| 3 | `horizontal-fly` | Figura vista desde arriba, acostada: abre los brazos a los lados y los vuelve a juntar sobre el pecho. |
| 4 | `vertical-pull` | Figura de frente, colgada de una barra: sube el cuerpo hasta acercar el pecho a la barra y lo vuelve a bajar. |
| 5 | `row` | Figura de lado, inclinada hacia delante: tira del peso hacia el abdomen y lo vuelve a bajar hasta estirar los brazos. |
| 6 | `straight-arm` | Figura de lado, con los brazos rectos: baja el peso en arco hasta los muslos y lo vuelve a subir por encima de la cabeza. |
| 7 | `overhead-press` | Figura de lado, de pie: sube el peso desde los hombros hasta estirar los brazos sobre la cabeza y lo vuelve a bajar. |
| 8 | `frontal-shoulder` | Figura de frente: sube los brazos a los lados hasta la altura de los hombros y los vuelve a bajar despacio. |
| 9 | `elbow-flexion` | Figura de lado, de pie: dobla los codos para subir el peso hacia los hombros y lo vuelve a bajar hasta estirar los brazos. |
| 10 | `elbow-extension` | Figura de lado: estira los brazos desde los codos hasta extenderlos y los vuelve a doblar hacia atrás. |
| 11 | `dip` | Figura de lado, sostenida en paralelas: baja el cuerpo doblando los codos y lo vuelve a subir hasta estirar los brazos. |
| 12 | `squat` | Figura de lado, de pie: baja la cadera doblando las rodillas y vuelve a subir hasta estirar las piernas. |
| 13 | `leg-press` | Figura de lado, sentada en una máquina: empuja la plataforma con las piernas y vuelve a doblar las rodillas. |
| 14 | `lunge` | Figura de lado: da un paso, baja la rodilla de atrás hacia el suelo y vuelve a la posición de pie. |
| 15 | `lateral-lunge` | Figura de frente: da un paso hacia un lado doblando una pierna y vuelve al centro. |
| 16 | `deadlift` | Figura de lado: baja la barra por delante de las piernas, dobla la cadera y se pone de pie con el peso. |
| 17 | `hip-hinge` | Figura de lado: lleva la cadera hacia atrás con las rodillas poco dobladas y vuelve a estirar el cuerpo. |
| 18 | `hip-thrust` | Figura de lado, con la espalda apoyada en un banco: sube la cadera hasta alinear el cuerpo y la vuelve a bajar. |
| 19 | `hip-extension` | Figura de lado, apoyada en manos y rodillas: estira una pierna hacia atrás y la vuelve a doblar. |
| 20 | `knee-isolation` | Figura de lado, sentada o acostada en una máquina: dobla o estira la rodilla contra la resistencia y vuelve a la posición inicial. |
| 21 | `hip-abduction` | Figura de frente: separa una pierna hacia un lado y la vuelve a juntar con la otra. |
| 22 | `calf-raise` | Figura de lado, de pie: sube sobre las puntas de los pies y vuelve a bajar los talones. |
| 23 | `crunch` | Figura de lado, acostada: levanta el tronco hacia las rodillas y lo vuelve a bajar. |
| 24 | `leg-raise` | Figura de lado, acostada o colgada: sube las piernas hacia delante y las vuelve a bajar. |
| 25 | `trunk-rotation` | Figura de frente, sentada: gira el tronco hacia un lado, vuelve al centro y gira hacia el otro lado. |
| 26 | `hold` | Figura de lado, en plancha: mantiene el cuerpo en línea recta sin moverse. Solo respira. |
| 27 | `plank-dynamic` | Figura de lado, en plancha: lleva una mano o una pierna hacia un lado y la regresa mientras mantiene el cuerpo firme. |
| 28 | `olympic-lift` | Figura de lado: sube la barra desde el suelo con un impulso de piernas hasta la posición final y la vuelve a bajar. |
| 29 | `jump` | Figura de lado: se agacha, salta hacia arriba con los brazos y aterriza con las rodillas dobladas. |
| 30 | `loaded-locomotion` | Figura de lado, de pie: camina en el sitio con el peso en las manos y pasos alternados. |

## No se escriben en esta entrega

| Clave o texto | Motivo |
|---|---|
| `execution.stage.alt` (dos posiciones) | Sigue en `ejecucion.md`; no cambia |
| `execution.credit.clip`, `execution.credit.poses` y demás créditos de terceros | Siguen en `ejecucion.md` y en el dictamen §4.1 |
| Textos de error o carga de la animación propia | No hay red: el ADR 0016 D4 quita los estados «Cargando», «Error de carga» y «Sin conexión» para este caso |
| Consejos de técnica | Fuera de esta tabla; siguen en `consejos-tecnica.md` con `revisado=no` |

## Pendientes

1. **`legal` (bloqueante para las filas Legal):** `execution.credit.ai`, `execution.credit.own`, `credits.animations` y el uso de la licencia Apache-2.0 de los datos (AN-L). El dictamen está en borrador y no vale como aprobación.
2. **`credits.animations` con animaciones hechas por personas:** la frase «hechas con un asistente de IA» solo es verdadera si el patrón es `ai-assistant`. Decisión: ¿se usa una frase distinta para `human`, o se generan dos frases? Confirmar con `pm` y `legal`.
3. **`execution.phase.concentric` («Esfuerzo»):** es neutra, pero puede no describir bien movimientos isométricos o de sostener. Confirmar con `ux` antes de `frontend`; alternativa: «Subiendo» (no sirve para aperturas ni cargadas).
4. **`execution.credit.own` frente a la hoja 0015:** `ejecucion.md` la deja «fuera de alcance» y este archivo la reinstaura solo para animaciones propias. Confirmar que no reaparece para poses de Everkinetic.
5. **`execution.poster.hint.own`:** es nueva porque el texto actual habla de «2 posiciones». Confirmar con `ux`.
6. **Plantillas de `alt` (D3):** son valores de partida. AN-3 puede cambiarlas por ejercicio, y el campo `alt` de cada ejercicio prevalece. Si el JSON del patrón no trae `alt`, el validador (`animationAltSchema`) exige uno.
7. **Revisión humana:** los textos no pasan por `checkAnimation()` ni por la galería de desarrollo. Revisar la longitud real con 360 px y zoom de 200 % antes de publicar.
8. **Verificación no hecha:** no hay shell en esta sesión. No se verificó que las claves existan en `es-CL.ts` ni que las longitudes de `alt` cumplan 20 a 240 caracteres con un script. Para comprobarlo: contar caracteres de cada plantilla de la tabla de D3 y de `execution.stage.alt.own` tras sustituir `{descripcion}`.
9. **Commit no hecho:** no hay Bash en esta sesión, así que no se hizo commit ni se creó la rama `feature/animaciones-textos`. Comandos propuestos para la sesión principal (no ejecutados):
   ```sh
   git -C .worktrees/redactor-an checkout -b feature/animaciones-textos develop
   git -C .worktrees/redactor-an add docs/ux/textos/animaciones.md
   git -C .worktrees/redactor-an commit -m "docs(ux): texts for own exercise animations" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
   ```

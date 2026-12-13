# Equipo dibujado y puntos de anclaje (v2)

- Estado: propuesta de `ux`, **sin renderizar ni ejecutar**. En código existen `barra`, `mancuerna` y `banco` plano ([herramientas/rig.js](herramientas/rig.js): `pesa`, `prop`, `extProp`); el resto está por programar cuando lo pida una plantilla ([plantillas.md](plantillas.md)). La hoja `props.svg` es de la v1 y está obsoleta.
- Fecha: 2026-12-12. Mismo lenguaje que la figura ([figura.md](figura.md)): contorno negro de 3 u, rellenos con tokens `--an-plate`, `--an-pad`, `--an-metal` y `--an-far`; todos ≥ 3:1 contra el fondo (ver §5 de la figura).
- Regla: el equipo es lo mínimo para entender el ejercicio, **con proporciones reales respecto de la figura** (1 u ≈ 0,75 cm). Sin marcas, textos ni colores de peso.

## Perspectiva oblicua

La barra y las mancuernas tienen su eje en profundidad. Para que se lean como lo que son, no se dibujan de canto (un círculo suelto, como en la v1) sino en perspectiva oblicua, con la misma profundidad que el lado lejano de la figura `(-9, -7)`:

- **Barra olímpica:** disco cercano en `mano + (12; 9,6)` y disco lejano en `mano + (-21; -16,6)`; elipses de 14 u de ancho y 52 u de alto (disco de 45 cm), buje metálico, tubo de 8 u que pasa por las manos y sobresale 18 % más allá de cada disco. El disco lejano va detrás de la figura; el cercano, delante de todo.
- **Mancuerna:** discos en `mano + (8; 7)` y `mano + (-9; -8)`, elipses de 12 × 32 u y mango de 7 u. La mano queda sobre el mango.
- **Banco con patas:** pad de 16 u de alto con extremos redondeados, patas de 9 u y un segundo pad y patas desplazadas `(-9, -7)` detrás, que le dan volumen. Su parte superior queda a `cadera + 21` (pelvis más contorno) y sus extremos se fijan respecto de la cadera (`a`, `b`). En el press de banca la cabeza descansa en el pad.

## Piezas

| # | Equipo | Dibujo | Anclajes | En código |
|---|---|---|---|---|
| 1 | Barra con discos | Ver arriba | Centro de la mano cercana; en la sentadilla, la mano llega a la espalda alta con `r` 0,7 y `g` −1 | Sí (`barra`) |
| 2 | Mancuerna | Ver arriba | Centro de la mano | Sí (`mancuerna`) |
| 3 | Banco plano | Ver arriba | Cadera sobre el pad; pies en el suelo | Sí (`banco`) |
| 4 | Banco inclinado | Respaldo a 30° o 45° y asiento | Hombros y cadera | Por programar |
| 5 | Polea o cable | Poste alto, polea de radio 12 u, cable de 3 u y asa de 18 × 10 u | Asa en la mano; la polea sube o baja según el ejercicio | Por programar |
| 6 | Máquina genérica | Asiento y respaldo con tapizado, palanca de 4 u y asa | Asa en la mano; cadera en el asiento | Por programar |
| 7 | Kettlebell | Cuerpo de radio 26 u y asa | Asa bajo la mano | Por programar |
| 8 | Barra de dominadas | Barra de 8 u con poste, a 2,05 m del suelo | Manos | Por programar |

## Reglas de colocación

- **Suelo y apoyos:** toda pose con los pies en el suelo ancla el tobillo en `y = 283` (mundo), y `animaciones.mjs` comprueba que el punto más bajo del pie, con su contorno, cae en `y = 300` ± 0,1.
- **Barra y mano:** la mano agarra el tubo por su centro; los discos quedan fuera de las manos, uno hacia la cámara y otro hacia el fondo. Que el disco cercano tape parte del brazo o del tronco es esperable (así se vería de lado).
- **Peso:** el equipo no indica carga.
- **Cámara:** las posiciones extremas del equipo (`extProp`) entran en la caja del encuadre, para que nada quede recortado.

## Pendiente

- Programar las piezas 4 a 8 cuando se dibuje una plantilla que las use (`overhead-press`, `pull-up`, `row-seated`, `hip-hinge`).
- Revisar sobre captura el tamaño de los discos en perspectiva (ahora 52 u de alto para la barra): si tapan demasiado la figura, bajar el radio a 22 u o acercar los discos.

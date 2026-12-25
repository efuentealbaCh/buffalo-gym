# La figura y su rig (v2)

- Estado: propuesta de `ux`, **sin renderizar ni ejecutar** (este paso no tuvo shell; la sesión principal renderiza la maqueta y devuelve capturas). Reemplaza la v1, que dibujaba una figura de palitos pequeña.
- Fecha: 2026-12-12.
- Código: [herramientas/rig.js](herramientas/rig.js). Datos: [herramientas/ejemplos.js](herramientas/ejemplos.js). Maqueta: [maqueta.html](maqueta.html) (se regenera con [herramientas/construir.mjs](herramientas/construir.mjs)). Equipo: [props.md](props.md). Plantillas: [plantillas.md](plantillas.md). Procedencia: [PROCEDENCIA.md](PROCEDENCIA.md).
- Las hojas `figura.svg`, `props.svg` y `ejemplos/*.svg` son de la v1 y quedan **obsoletas** (no coinciden con este rig); se proponen para borrar (ver el reporte).

## 1. Qué cambió y por qué

La maqueta v1, ya renderizada, mostró cinco fallos. Cada uno tiene su corrección:

| Fallo visto | Corrección en la v2 |
|---|---|
| Figura de ~30 % del recuadro | Cámara por plantilla (§3): la caja de todas las poses, el equipo, las flechas y el suelo se escala para ocupar 265 de 288 u útiles. Alto de las tres plantillas de referencia: ~85 a 91 % del alto útil |
| Sentadilla = mancha diagonal; curl = cápsula con un punto; press = bulto sobre banco pequeño | Proporciones de personaje (§2), articulaciones visibles, equipo con volumen (barra larga con discos en perspectiva oblicua, mancuernas con dos discos, banco con patas y lado lejano) |
| Cabeza fundida con el torso; brazos y piernas sin separar | Cuello visible de 11 u entre el tronco y la cabeza; tres tonos de relleno (lejano, tronco, cercano) con contorno negro de 3 u por lado; círculos en hombro, codo, muñeca, cadera, rodilla y tobillo |
| El músculo no se leía como anatomía | Formas de huso (fusiformes) con halo blanco, orientadas al eje del segmento: bíceps, cuádriceps, pectoral, etc. |
| Contraste del miembro lejano 2,99 y 2,77 | Todos los rellenos se miden contra el fondo en `contraste.mjs` (§5) |

## 2. Escenario, segmentos y proporciones

> **Obsoleta (2026-12-25):** el dibujo de esta sección lo sustituye la figura v2, ya implementada en la app; ver [figura-v2.md](figura-v2.md#2-proporciones).

| Dato | Valor |
|---|---|
| Lienzo | `viewBox="0 0 320 320"` (1:1, el recuadro de 320 px de la hoja). Unidad de mundo ≈ 0,75 cm: la figura de pie mide ~245 u ≈ 1,8 m con la cabeza |
| Orientación | La figura mira a `+x`; `y` crece hacia abajo; suelo en `y = 300` (mundo) |
| Lado cercano / lejano | El lejano se desplaza `(-9, -7)` u y va detrás, en un tono más oscuro |

| Segmento | Largo (u) | Grosor (u) | Notas |
|---|---|---|---|
| Tronco | 60 (cadera a hombro) | 34 | Un trazo de u = 14 a 50 más un círculo de pelvis de radio 18; el tope del tronco queda a u = 67 |
| Cuello | base a u = 64, hasta 26 u | 12 | Visible 11 u entre el contorno del tronco (u = 70) y el de la cabeza (u = 81) |
| Cabeza | radio 20, centro a u = 104 | círculo | Con nariz (círculo de radio 5,5) y un ojo de 2,8 u: marcan hacia dónde mira |
| Brazo | 44 | 17 | |
| Antebrazo | 38 | 15 | |
| Mano | 12 desde la muñeca | 15 | |
| Muslo | 60 | 26 | |
| Pierna | 58 | 20 | |
| Pie | talón 6 u detrás del tobillo, punta 26 u delante, 7 u bajo el tobillo | 14 | Con el pie plano el tobillo queda en `y = 283` |
| Contorno | 3 u por lado, negro (`--an-ink`) | | Contornos primero y rellenos después en cada grupo: la unión no deja costuras |
| Articulaciones | Círculos de radio 5,5 a 8 con borde negro | | Solo en el lado cercano |

Grosor mínimo de brazos y piernas: 14 u (pie) a 26 u (muslo) en unidades de mundo, y la cámara nunca reduce la escala por debajo de 1: en el viewBox de 320 el mínimo es ≥ 14.

## 3. Cámara (encuadre) por plantilla

`encuadre(ej)` calcula, una vez por plantilla, una caja con: todas las poses clave (cabeza, pelvis, tronco, ambos lados de los miembros), el equipo (barra, mancuernas, banco), los extremos de las flechas y el suelo. La escala es `265 / máx(ancho, alto)` entre 1 y 1,4; el centro horizontal es el de la caja y el suelo se asienta en `y = 304` (16 u de margen). Es la misma cámara para todas las poses y todos los instantes: la figura no «respira» al animar. Devuelve también el porcentaje del alto y del ancho útil (288 u) y el grosor mínimo de miembro, que la maqueta muestra y `animaciones.mjs` comprueba (≥ 75 % de alto).

Cámara lateral para press, curl y sentadilla (los tres ejemplos); las demás plantillas indican su vista en [plantillas.md](plantillas.md).

## 4. Convenciones de ángulo y signos (sin cambios respecto de la v1)

Ángulo de segmento «desde abajo, hacia delante»: `dir(φ) = (sen φ, cos φ)`; 0 = hacia el suelo, 90 = horizontal hacia delante, 180 = hacia arriba. El brazo es `-t + S`; el antebrazo, el del brazo `+ g · E`; el muslo, `-t + H`; la pierna, el del muslo `- K`.

| Parámetro | Qué mueve | 0° | Sentido + | Rango (`LIMITES`) |
|---|---|---|---|---|
| `t` | Tronco desde la vertical | Erguido | Hacia delante (−90 = tumbado de espaldas, cabeza a la izquierda) | −115 a 140 |
| `c` | Cabeza respecto del tronco | Alineada | Flexión | −30 a 45 |
| `S` | Hombro | Brazo colgando hacia la cadera | Flexión (adelante y arriba) | −60 a 180 |
| `E` | Codo | Extendido | Flexión | 0 a 150 |
| `H` | Cadera | Muslo alineado con el tronco | Flexión | −30 a 135 |
| `K` | Rodilla | Extendida | Flexión | 0 a 150 |
| `P` | Pie (absoluto) | Plano | Puntas arriba | dorsiflexión derivada de −50 a 30 |
| `r` | Proyección del brazo (codos fuera del plano) | — | 0,4 a 1 | |
| `g` | `−1` pliega el codo hacia atrás (barra en la espalda) | | | |

Pose plana y compacta: `{ t, c?, S, E, r?, g?, H, K, P? }`; `S2, E2, r2, H2, K2, P2` para un lado lejano distinto. El ancla (`ancla: ['tobillo', x]`) fija el pie cercano en el suelo.

## 5. Color y contraste

> **Obsoleta (2026-12-25):** el dibujo de esta sección lo sustituye la figura v2, ya implementada en la app; ver [figura-v2.md](figura-v2.md#5-paleta-y-contraste).

El componente solo lee `--an-*`; los respaldos de `rig.js` son los del tema claro (y, con `prefers-color-scheme: dark`, los del oscuro). `contraste.mjs` mide cada par con la fórmula WCAG y falla bajo 3:1 (1.4.11). **Los números que siguen son estimaciones a mano; no se ejecutó el script.** Los pares marcados se confirman al correrlo.

| Token | Claro | Oscuro | Contra el fondo (`surface`) claro / oscuro |
|---|---|---|---|
| `--an-ink` (contorno, ojo) | `#000000` | `#000000` | n/a (separa rellenos) |
| `--an-halo` (borde del músculo) | `#FFFFFF` | `#FFFFFF` | n/a (se mide contra los rellenos) |
| `--an-near` (miembro cercano y cabeza) | `#877A6E` | `#9E9083` | ≈ 4,2 / ≈ 5,3 |
| `--an-torso` | `#66594F` | `#877A6E` | ≈ 6,8 / ≈ 3,8 |
| `--an-far` (miembro lejano) | `#473C34` | `#7A6D61` | ≈ 10,7 / ≈ 3,1 |
| `--an-plate` (discos) | `#5C6670` | `#6E7A86` | ≈ 5,9 / ≈ 3,6 |
| `--an-pad` (banco) | `#6B7782` | `#8793A0` | ≈ 4,6 / ≈ 5,0 |
| `--an-metal` (barra, patas) | `#7B8791` | `#AEBAC4` | ≈ 3,7 / ≈ 7,2 |
| `--an-line` (suelo) | `#857568` | `#8A7A6E` | token `border` de la app |
| `--an-primary`, `--an-secondary` (músculo) | `#E8590C` | `#F26A21` | ≈ 3,6 / ≈ 5,1 |
| `--an-arrow` (flechas) | `#1A1412` | `#F6F1E8` | token `text` de la app |

- Relleno del músculo contra el cuerpo: el tono es parecido en luminosidad (matiz distinto), así que el límite lo da el **halo blanco de 3 u** (halo / miembro cercano ≈ 4,2 claro y ≈ 3,1 oscuro; halo / tronco ≈ 6,8 y ≈ 4,2). El contorno negro separa los rellenos (negro / tronco claro ≈ 3,1).
- La intensidad solo cambia `fill-opacity` del relleno (0,5 a 1); el halo conserva el 100 %, así que el músculo se ve en cualquier instante. El secundario es el mismo matiz en franjas diagonales con halo discontinuo: sólido contra franjas, no solo color.
- El lejano frente al cercano (≈ 2,6 claro) y el contorno negro frente al lejano claro (≈ 1,6) no llegan a 3: es el orden de las capas y el contorno de 3 u los que separan, y se informan como «informativos» en el script. Si la captura no los separa bien, hay que subir el tono del cercano o aclarar el lejano.
- `forced-colors`: contornos `CanvasText`, rellenos `Canvas`, músculo `Highlight`, barra `GrayText`.

## 6. Capas, de atrás hacia delante

> **Obsoleta (2026-12-25):** el dibujo de esta sección lo sustituye la figura v2, ya implementada en la app; ver [figura-v2.md](figura-v2.md#9-capas-de-atrás-hacia-delante).

1. Suelo (línea de 3 u).
2. Equipo posterior: banco y lado lejano de barra y mancuernas (disco, tubo).
3. Brazo y pierna del lado lejano.
4. Tronco, pelvis y cuello.
5. Cabeza (con nariz y ojo).
6. Pierna cercana, y encima los músculos de tronco, muslo y pierna.
7. Brazo cercano, y encima los músculos de brazo y antebrazo.
8. Círculos de articulación.
9. Equipo anterior (disco cercano de barra o mancuerna) y flecha de dirección en las vistas de fases.

## 7. Músculos

> **Obsoleta (2026-12-25):** el dibujo de esta sección lo sustituye la figura v2, ya implementada en la app; ver [figura-v2.md](figura-v2.md#7-músculos-sobre-la-figura).

`ZONAS` define cada región como un huso `[segmento, u0, u1, v, semiancho]` en el marco del segmento (`u` por el eje, `v` hacia la cara anterior), con los mismos ids que el [mapa muscular](../mapa-muscular/regiones.md). Principal: relleno sólido; secundario: franjas diagonales. Las regiones que no se ven de lado se nombran en el texto, no se dibujan. La región, la fase y la intensidad salen de los mismos datos que la pose: no se desfasan.

## 8. Vista de 3 fases

Cada plantilla trae `fases3` (tres poses del recorrido), el punto del cuerpo que `sigue` (`mano`, `cadera`, `rodilla`) y un desplazamiento `flecha`. La maqueta dibuja tres paneles con la misma cámara y una flecha discreta (asta fina y cabeza abierta de 3,5 u de trazo) desde ese punto en la pose actual hacia la siguiente; en la última, hacia la primera (el ciclo se cierra).

## 9. Estados, handoff y verificación

Estados, controles y movimiento reducido: [ficha.md](ficha.md) y [ejecucion.md](../ejecucion.md). Para `frontend`: usar `escena()` y `encuadre()` tal cual (puras, sin DOM); el SVG es en línea (no `<img>`) para heredar `--an-*`.

**Hecho:** diseño de la geometría y del encuadre calculado a mano (las tres poses de cada plantilla); código escrito pero no ejecutado.

**No hecho (sin shell):** renderizar la maqueta, correr `node docs/ux/animaciones/herramientas/construir.mjs`, `node docs/ux/verificacion/animaciones.mjs` y `node docs/ux/verificacion/contraste.mjs`, revisar las capturas en claro y oscuro a 164 y 320 px. Lo más probable de ajustar tras ver la captura: el tamaño de los discos en perspectiva oblicua, la separación visual de los tres tonos, el tamaño de la nariz y el ojo, y la posición de las flechas.

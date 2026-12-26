# Figura v2: ilustración plana con formas anatómicas

- Estado: **implementada (v2)** en [figure.ts](../../../apps/web/src/features/execution/animation/figure.ts) (commit `262851c`) y renderizada en [antes-despues/despues/](antes-despues/despues/). La diseñó `ux` sin shell y la implementó y renderizó `frontend`. Lámina: [figura-v2.svg](figura-v2.svg). Sustituye el dibujo de [figura.md](figura.md) §2, §5, §6 y §7. **No cambia el rig.**
- Fecha: 2026-12-25. ADR: [0016](../../adr/0016-animaciones-propias-por-patron.md) (D1 rig, D2 motor). Requisitos: [animaciones-ejercicios.md](../../requisitos/animaciones-ejercicios.md) (NF-25, NF-26, NF-28, NF-29). Regiones: [mapa-muscular/regiones.md](../mapa-muscular/regiones.md).
- Código afectado (lo cambia `frontend`, no `ux`): `apps/web/src/features/execution/animation/figure.ts`, `FigureSvg.tsx` y el bloque `--an-*` de `apps/web/src/styles/features.css`.
- Unidades: todo está en **unidades del escenario del motor** (160 × 100; figura de pie de 75 u; `ANIMATION_RIG`). Ya no hace falta el factor `K` de `rig.js`.

## 1. Qué falla hoy y qué cambia

| Fallo de la figura actual | Corrección en la v2 |
|---|---|
| Pila de óvalos beige con contorno negro de 4 px que pesa más que la figura | Sin tinta negra. Un borde fino (`--an-rim`, 0,5 u ≈ 1,9 px a 320 px) que en oscuro es un **hueco del color del escenario** y en claro un trazo marrón suave |
| Cabeza grande con un círculo de nariz pegado | Cabeza en una sola silueta (cráneo, frente, nariz pequeña integrada, mentón y mandíbula) de 9 u de alto, con cuello visible. El pelo y la oreja, en tono de sombra, marcan hacia dónde mira. Sin ojo |
| Brazo cercano y lejano en un solo tubo | El lejano va en otro tono (`--an-far`), desplazado (-2,75; -2,14) y separado por el borde. El cercano siempre lleva borde sobre el tronco |
| Tronco, cadera y muslos como tubos paralelos | Piezas con forma: pecho y dorsal en V, cintura más estrecha, pelvis con glúteo, muslo con cuádriceps e isquios, gemelo, tibia recta, antebrazo que se afina hacia la muñeca |
| Un círculo con borde en cada articulación | Sin círculos. Las piezas terminan en extremos redondeados que se solapan en la articulación y se funden (mismo tono, sin costura). El pliegue aparece solo cuando la articulación se dobla mucho (§4.4) |
| Pie de palito, sin manos | Pie con talón, empeine, puntera y planta plana sobre el suelo. Mano abierta o mano de agarre cuando sostiene equipo |
| Sin volumen ni grupos musculares | Un tono de sombra por pieza (cara posterior) y el músculo objetivo teñido **dentro** de la silueta, recortado por ella, con un halo del tono de piel |
| Equipo plano y de otro estilo | El mismo lenguaje: rellenos planos, el mismo borde, un tono de canto y un buje; barra más fina y realista |

Dirección visual: lámina de manual de fitness moderno, plana y limpia, de tonos cálidos (coherente con Brasa). Dos tonos por superficie (base y sombra) y un acento naranja solo para el músculo. Nada de degradados, brillos, texturas ni realismo.

## 2. Proporciones

Unidad: 1 cabeza = 9 u (de la coronilla al mentón). La figura de pie mide 74,7 u: **8,3 cabezas**, un canon atlético habitual en ilustración de fitness. La cabeza cabe dentro del `headRadius` 5 del rig, así que la comprobación `bounds` del motor sigue valiendo.

| Medida | u | Cabezas | Nota |
|---|---|---|---|
| Alto total (de pie) | 74,7 | 8,3 | Coronilla en y = 19,3; planta en y = 94 (suelo) |
| Cabeza (alto × fondo, lateral) | 9,0 × 8,2 (+0,6 de nariz) | 1 | Frontal: 9,0 × 7,8 |
| Cuello visible | ≈ 2 de largo, 4,4 de ancho | 0,25 | Del borde del pecho (chestTop + 2) a la mandíbula |
| Hombros (frontal, de deltoides a deltoides) | 22,2 | 2,5 | Articulaciones a ±8 (`shoulderHalfWidth`) |
| Pecho (fondo, lateral) | 9,7 | 1,1 | |
| Cintura (frontal × lateral) | 11,4 × 7,4 | 1,3 × 0,8 | |
| Caderas (frontal) | 15,8 | 1,75 | Articulaciones a ±4,5 (`hipHalfWidth`) |
| Brazo (ancho máx.) | 5,5 | 0,6 | Deltoides 2,8 por delante |
| Antebrazo (proximal → muñeca) | 4,4 → 2,3 | | |
| Mano (largo; agarre) | 4,0; 5,7 | 0,45 | |
| Muslo (ancho máx. → rodilla) | 8,5 → 3,9 | 0,95 | |
| Pierna (gemelo → tobillo) | 5,7 → 2,0 | | |
| Pie (talón a puntera; alto en el tobillo) | 10,0; 3,7 | 1,1 | Talón 2 u detrás del tobillo; planta a 2 u bajo el tobillo (`ankleHeight`) |

Los largos de los segmentos son los del rig (no cambian): tronco 10 + 13, cuello + cabeza 8, brazo 14, antebrazo 12, mano 4, muslo 19, pierna 18, pie 7.

## 3. Arquitectura del dibujo: piezas rígidas con `d` constante

Cada pieza es una silueta **fija** dibujada en el marco local de su segmento. En cada cuadro solo cambia su `transform="matrix(…)"`. Ventajas: nada de recalcular contornos por cuadro (NF-26), las uniones salen de los solapes y la geometría de cada pieza es una constante revisable.

### 3.1 Marco de cada pieza

Para un segmento de A a B: `U = unit(B - A)`, origen en A. La matriz es `matrix(U.x U.y V.x V.y O.x O.y)` (escala 1: los largos del rig son fijos). La `x` local va a lo largo del segmento; la `y` local, hacia `V`.

| Pieza (id) | Origen | U | V | Ángulos que la mueven |
|---|---|---|---|---|
| Pelvis `pv` | `root` | `rot(UP, rootRot)` | `(-U.y, U.x)` (delante) | `rootRot`, `rootX/Y` |
| Abdomen `ab` | `root` | `unit(waist - root)` | `(-U.y, U.x)` | + `spine` |
| Pecho `ch` | `waist` | `unit(chestTop - waist)` | `(-U.y, U.x)` | + `chest` (y `twist` en frontal, vía hombros) |
| Cuello `nk` y cabeza `hd` | `headCenter` | `unit(headCenter - chestTop)` | `(-U.y, U.x)` | + `neck` |
| Brazo `ua` | `shoulder` | `unit(elbow - shoulder)` | ver abajo | `clav`, `shoulder` |
| Antebrazo `fa` | `elbow` | `unit(wrist - elbow)` | ver abajo | + `elbow` |
| Mano `ho` / `hg` | `wrist` | `unit(handTip - wrist)` | ver abajo | + `wrist` |
| Muslo `th` | `hip` | `unit(knee - hip)` | ver abajo | `hip` |
| Pierna `sh` | `knee` | `unit(ankle - knee)` | ver abajo | + `knee` |
| Pie `ft` | `ankle` | `unit(toe - ankle)` | ver abajo (en el pie, `V` apunta al empeine) | + `ankle` |

Regla de `V` en miembros y pie:
- **Lateral:** `V = (U.y, -U.x)` en los dos lados (cara anterior; en el pie, hacia arriba). Es la regla de `segmentMatrix` actual.
- **Frontal:** lado `L` `V = (U.y, -U.x)`; lado `R` `V = (-U.y, U.x)`. Así `+V` es la cara lateral (afuera) de ambos miembros y el pie apunta hacia afuera con la planta abajo.
- Lado lejano en lateral: misma matriz con el origen desplazado `FAR = (-2,75; -2,14)` (el `FAR` actual).

Pseudocódigo (puro, sin DOM; reemplaza `stroked`, `limbArm`, `limbLeg`, `head` y `torso`):

```
frameOf(A, B, rule) = { U: unit(B - A), V: rule(U), O: A }
matrixOf(fr, offset = 0) = `matrix(${U.x} ${U.y} ${V.x} ${V.y} ${O.x + offset.x} ${O.y + offset.y})`
front  = (U) => ({ x: -U.y, y: U.x })   // torso y cabeza
sideV  = (U) => ({ x: U.y, y: -U.x })   // miembros en lateral y lado L en frontal
mirror = (U) => ({ x: -U.y, y: U.x })   // lado R en frontal
pelvisU = rot(UP, pose.rootRot)          // rootRot sale de la pose muestreada (ver §10, nota 2)
```

### 3.2 Siluetas (constantes)

Las cadenas `d` exactas están en [figura-v2.svg](figura-v2.svg) (`<path id="s-…">` para lateral y `id="f-…"` para frontal). Se copian tal cual como constantes en `figure.ts`. Resumen de la forma:

| Id | Forma | Extremos |
|---|---|---|
| `s-ua` | Deltoides redondo que se funde con bíceps (delante) y tríceps (detrás); se afina hacia el codo y termina en el olécranon | Tapa de 2,3 u sobre el hombro, extremo de 1,8 u tras el codo |
| `s-fa` | Braquiorradial abultado arriba, se afina hasta la muñeca | 1,5 u tras el codo, 0,5 u más allá de la muñeca |
| `s-ho` / `s-hg` | Mano abierta (manopla con el pulgar en `+V`) o puño cerrado cuyo centro queda en `handTip` | |
| `s-th` | Cuádriceps convexo delante, isquios detrás, rodilla redondeada | 2,6 u sobre la cadera (queda bajo la pelvis), 2 u más allá de la rodilla |
| `s-sh` | Tibia casi recta delante, gemelo marcado arriba detrás, tendón fino abajo | |
| `s-ft` | Talón redondo, empeine en pendiente, puntera y planta plana en `y = -2` (el suelo) | |
| `s-pv`, `s-ab`, `s-ch` | Pelvis con glúteo; abdomen con lumbar cóncava; pecho con pectoral, clavícula, trapecio y dorsal | Cada una se solapa ≥ 2 u con la siguiente |
| `s-nk`, `s-hd` | Cuello trapezoidal (de chestTop - 0,6 a bajo la mandíbula); cabeza de perfil | |
| `f-*` | Versiones frontales: pecho en V con trapecio, cintura, pelvis con entrepierna, muslo con vasto externo, pantorrilla simétrica, pie escorzado, cabeza ovalada | |

Sombras `*-s`: regiones amplias (no hace falta que calcen) que **se recortan** con la silueta de su pieza (`clipPath` en espacio local, §3.3). Van en la cara posterior (lateral) o medial (frontal), más el pelo y la oreja en la cabeza y los flancos del tronco en frontal.

### 3.3 Estructura DOM por pieza

```
<defs>  (una vez por instancia; ids con el prefijo único que ya da hatchId)
  <path id="{p}s-th" d="…"/>  …  <clipPath id="{p}c-s-th"><use href="#{p}s-th"/></clipPath>
<use class="an-rim-u" href="#{p}s-th" transform="M"/>          ← en la capa de borde del grupo (§6)
<g transform="M" class="an-skin">                                 ← relleno; el tono se hereda
  <use href="#{p}s-th"/>
  <g clip-path="url(#{p}c-s-th)">
    <use class="an-shade" href="#{p}s-th-s"/>
    <ellipse class="an-mh" …/> <ellipse class="an-m1" …/>          ← músculos de esta pieza (§7)
  </g>
</g>
```

- El `clipPath` sin `transform` recorta en el espacio local porque lo referencia un elemento dentro del `<g transform>`. Por seguridad entre navegadores, el `clip-path` va en un `<g>` hijo, nunca en el mismo elemento que lleva el `transform`.
- Los elementos de dentro (`use`, elipses de músculo) **no cambian nunca**. Por cuadro solo se escribe `transform` en el `<g>` y en el `<use>` de borde, y `stroke-width` en los pliegues (§4.4).
- `ElementSpec` necesita `tag: 'use' | 'g'` y `children`, o una capa con `transform` por pieza. Es un cambio de forma en `figure.ts` y `FigureSvg.tsx` (React escribe `href` y `clipPath`; `REACT_NAMES` suma `clip-path → clipPath`, `stroke-dasharray → strokeDasharray`).

## 4. Comportamiento

### 4.1 Mano

- `hg` (agarre) si hay equipo sujeto a esa mano: `HELD_PROPS` con `at` igual a `handL`, `handR` o `hands` (este cuenta para las dos), o `cable`, `band` o `lever` con `to` igual a esa mano, o un prop `bar` a ≤ 2 u de `handTip` en el fotograma 0. En otro caso, `ho`.
- Se decide una vez por animación (el equipo no cambia entre cuadros), así que la estructura es estable.
- El tubo del equipo va **detrás** de la mano, de modo que los dedos lo tapan (§9).

### 4.2 Lado lejano (lateral)

Brazo y pierna `R` con `FAR`, en `--an-far`. El brazo lejano va antes que la pierna lejana (es lo más lejano), cada uno con su borde. Sin músculos en el lado lejano.

### 4.3 Uniones sin círculos

Las piezas contiguas de un mismo grupo se pintan con el mismo tono y sin borde entre ellas. El borde del grupo se dibuja antes, como capa inferior de todas sus siluetas (relleno y trazo `--an-rim` de 1 u, que deja visibles 0,5 u por fuera). Resultado: una silueta continua con codos, rodillas y hombros redondos, sin costuras.

### 4.4 Pliegues progresivos

Para que una articulación muy doblada no se convierta en una mancha (gemelo contra isquios, antebrazo contra bíceps), la pieza distal lleva un trazo de borde **encima** de la proximal, cuyo ancho depende del ángulo:

| Pliegue | Pieza que se repasa | Encima de | Ancho del trazo (total) |
|---|---|---|---|
| Cadera | Muslo cercano (`hipL`) | Tronco | `1 · clamp((H - 45) / 35, 0, 1)` |
| Rodilla | Pierna + pie (`kneeL`) | Muslo | `1 · clamp((K - 60) / 40, 0, 1)` |
| Codo | Antebrazo + mano (`elbowL`) | Brazo | `1 · clamp((E - 60) / 40, 0, 1)` |
| Hombro | Brazo cercano completo | Tronco y pierna | Siempre 1 |

En frontal se usan `|K|` y `|E|`, y la cadera no lleva pliegue (las piernas van detrás del tronco). Es un `<use fill="none">` fijo; solo cambia `stroke-width`, y con 0 no se ve.

## 5. Paleta y contraste

Fórmula WCAG 2.x: `L = 0,2126 R + 0,7152 G + 0,0722 B`, con cada canal linealizado (`c ≤ 0,04045 ? c/12,92 : ((c + 0,055)/1,055)^2,4`), y ratio = `(L1 + 0,05)/(L2 + 0,05)`. Las cifras de estas tablas se calcularon a mano con 3 o 4 decimales de `L`; los tokens `--an-*` reales se comprueban en `figure-tokens.test.ts` (CAV-05). El escenario usa `--surface` (oscuro `#2A211D`, L = 0,0167; claro `#FFFFFF`, L = 1). También se anota contra `--bg` (`#1A1412`, L = 0,0076; `#F6F1E8`, L = 0,8834).

| Token nuevo | Uso | Oscuro | L | vs surface / vs bg | Claro | L | vs surface / vs bg |
|---|---|---|---|---|---|---|---|
| `--an-rim` | Borde, hueco, pliegues | `#2A211D` (= surface) | 0,0167 | (es el hueco) | `#75685E` | 0,1449 | **5,39** / 4,79 |
| `--an-skin` | Tronco, cabeza, miembros cercanos | `#DCD3CA` | 0,6608 | **10,66** / 12,34 | `#E6DDD3` | 0,7324 | 1,34 (silueta por `rim`) |
| `--an-skin-shade` | Sombra del cuerpo | `#B5A99E` | 0,4067 | **6,85** / 7,93 | `#CBBFB3` | 0,5321 | decorativo (dentro del borde) |
| `--an-far` | Miembros lejanos | `#9C9086` | 0,2874 | **5,06** / 5,86 | `#94877C` | 0,2508 | **3,49** / 3,10 |
| `--an-far-shade` | Sombra del lejano | `#847970` | 0,1975 | **3,71** / 4,30 | `#85786D` | 0,1952 | **4,28** / 3,81 |
| `--an-primary` (músculo) | Principal y franjas del secundario | `#C8460E` | 0,1669 | **3,25** / 3,77 | `#A63D0F` (= `--accent-fill`) | 0,1148 | **6,37** / 5,66 |
| `--an-metal` | Barra, patas, cable, buje | `#AEBAC4` | 0,4811 | **7,96** / 9,22 | `#6B7782` | 0,1794 | **4,58** / 4,07 |
| `--an-plate` | Cara del disco, kettlebell | `#6E7A86` | 0,1892 | **3,59** / 4,15 | `#4F5A65` | 0,0991 | **7,04** / 6,26 |
| `--an-plate-edge` | Canto del disco | `#8C98A4` | 0,3071 | **5,35** / 6,20 | `#6B7782` | 0,1794 | **4,58** / 4,07 |
| `--an-pad` | Tapizado del banco y la máquina | `#7C8794` | 0,2375 | **4,31** / 4,99 | `#7C8794` | 0,2375 | **3,65** / 3,25 |
| `--an-pad-shade` | Canto del tapizado | `#6E7A86` | 0,1892 | 3,59 | `#6B7782` | 0,1794 | 4,58 |
| `--an-line` (sin cambio) | Suelo | `var(--border)` `#8A7A6E` | 0,2041 | **3,81** | `#857568` | 0,1871 | **4,43** |

Pares internos que cargan información (1.4.11):

| Par | Oscuro | Claro | Cómo se cumple |
|---|---|---|---|
| Músculo / piel | 0,7108/0,2169 = **3,28** | 0,7824/0,1648 = **4,75** | Directo |
| Músculo / sombra | 2,25 | 3,53 | El **halo** (`--an-skin`, 0,5 u visibles) rodea el músculo: el músculo siempre linda con piel |
| Piel cercana / lejano | 0,7108/0,3374 = 2,11 | 2,60 | Lo separa el borde: hueco de surface (10,7 contra piel, 5,1 contra lejano) o trazo `rim` (4,0 contra piel claro) |
| Borde claro / piel claro | 0,7824/0,1949 = **4,01** | | El borde es lo que separa la silueta del blanco |
| Músculo al 60 % (fase normal) / piel | 1,97 | 2,4 | El trazo del músculo (0,35 u) queda al 100 %: el límite sigue a 3,28 / 4,75 |

Decisiones de color:
- **Figura clara y músculo profundo en los dos temas.** Un músculo naranja vivo sobre una piel media no llega a 3:1 en ningún tema (los dos tienen una luminancia parecida). Por eso la piel es clara y el músculo, un naranja tostado. En oscuro, `#C8460E` en vez de `--primary` `#F26A21`, que contra la piel daría 1,5.
- `--an-torso`, `--an-near`, `--an-ink` y `--an-halo` desaparecen: el tronco usa `skin`, el halo usa `skin` y la tinta pasa a `rim`. Dejarlos como alias un ciclo es decisión de `frontend`.
- `forced-colors`: borde y pliegues `CanvasText`; piel, sombra y lejano `Canvas` (el borde lleva toda la forma); músculo `Highlight` con trazo `CanvasText`; trama `Highlight`; equipo `GrayText` con relleno `Canvas`.

Clases CSS propuestas (sin `<style>` en línea; van en `features.css`): `.an-rim-u { fill: var(--_rim); stroke: var(--_rim); stroke-width: 1; stroke-linejoin: round }`, `.an-crease { fill: none; stroke: var(--_rim) }`, `.an-skin { fill: var(--_skin) }`, `.an-far { fill: var(--_far) }`, `.an-shade { fill: var(--_skin-shade) }` (`.an-far .an-shade { fill: var(--_far-shade) }`), `.an-mh { fill: none; stroke: var(--_skin); stroke-width: 1 }`, `.an-m1 { fill: var(--_pri); stroke: var(--_pri); stroke-width: .35; transition: fill-opacity var(--dur) linear }`, `.an-m2 { fill: url(#…); stroke: var(--_pri); stroke-width: .35; stroke-dasharray: .9 .5 }` (el `fill` de la trama sigue como atributo, como hoy), `.an[data-intensity='normal'] .an-m1 { fill-opacity: .6 }`.

## 6. Anchos de línea (en u; 1 u ≈ 3,8 px en el recuadro de 320 px y ≈ 1,9 px en el póster de 164 px)

| Trazo | Ancho | Nota |
|---|---|---|
| Borde de silueta (visible) | 0,5 | Trazo de 1 en la capa inferior. Mínimo de 1 px en el póster |
| Pliegue | 0 a 1 (0 a 0,5 visibles) | §4.4 |
| Halo del músculo (visible) | 0,5 | Trazo de 1 centrado en el borde del músculo |
| Trazo del músculo | 0,35 | Discontinuo `0,9 0,5` en el secundario |
| Trama del secundario | Franjas de 0,6 cada 1,4, a 45° en el marco local | Gira con el segmento |
| Suelo | 0,6 | |
| Tubo de barra / mancuerna | 1,3 / 1,6 (+1 de borde) | Barra real de 28 mm ≈ 1,2 u |
| Cable / banda | 0,5 / 0,8 (+0,6 de borde) | |
| Patas de banco y postes | 1,2 (+1) | |

## 7. Músculos sobre la figura

Cada región del [mapa muscular](../mapa-muscular/regiones.md) que se ve en la vista se dibuja como una **elipse en el marco local de una pieza**, recortada por la silueta de esa pieza. Así el tinte cubre la superficie (llega al borde de la figura y se curva con ella) y no flota como una pegatina. Va dentro del grupo de su pieza, por lo que sigue el orden de capas del cuerpo.

Lateral (solo lado cercano y tronco). Formato `pieza: cx, cy, rx, ry`:

| Región | Elipse | Región | Elipse |
|---|---|---|---|
| `deltoid-front` | `ua: 1,2, 2,0, 3,4, 1,7` | `pectoral-upper` | `ch: 10,8, 3,9, 2,6, 1,6` |
| `deltoid-side` | `ua: 0,2, 0, 2,8, 2,6` | `pectoral-lower` | `ch: 7,6, 3,8, 2,4, 1,4` |
| `deltoid-rear` | `ua: 1,2, -2,0, 3,4, 1,7` | `abs-upper` | `ch: 2,2, 3,3, 3,2, 1,0` |
| `biceps` | `ua: 7,8, 2,0, 4,8, 1,4` | `abs-lower` | `ab: 4,6, 3,2, 4,8, 1,0` |
| `triceps` | `ua: 7,4, -2,1, 5,8, 1,5` | `obliques` | `ab: 6,0, 0,6, 4,2, 1,8` |
| `brachialis` | `ua: 11,8, 1,4, 2,4, 1,0` | `lower-back` | `ab: 6,0, -3,0, 4,8, 1,1` |
| `forearm-front` | `fa: 5,0, 1,6, 5,4, 1,1` | `lats` | `ch: 6,6, -3,9, 5,6, 1,5` |
| `forearm-back` | `fa: 5,0, -1,5, 5,4, 1,0` | `trapezius-upper` | `ch: 13,8, -2,2, 1,6, 1,6` |
| `brachioradialis` | `fa: 2,6, 1,7, 3,4, 1,0` | `trapezius-mid` | `ch: 10,6, -3,6, 2,8, 1,0` |
| `quadriceps` | `th: 10, 3,4, 9,6, 2,6` | `glutes` | `pv: -1,4, -4,4, 3,2, 2,0` |
| `hamstrings` | `th: 10, -3,6, 9,4, 2,4` | `glute-medius` | `pv: 2,4, -2,8, 2,2, 1,6` |
| `calves` | `sh: 5,6, -2,8, 5,6, 1,9` | `hip-front` | `pv: 1,6, 3,4, 2,4, 1,0` |
| `soleus` | `sh: 11,5, -1,7, 4,2, 1,1` | `tibialis` | `sh: 8, 1,9, 6,5, 0,9` |

Frontal (los dos lados con la misma elipse; `+cy` = cara lateral): `pectoral-upper` `ch: 11,4, ±3,6, 1,8, 3,2`; `pectoral-lower` `ch: 8,6, ±3,8, 1,8, 3,4`; `trapezius-upper` `ch: 14,6, ±4,2, 1,0, 2,0`; `abs-upper` `ab: 9,4, 0, 2,6, 2,4`; `abs-lower` `ab: 3,6, 0, 3,2, 2,4`; `obliques` `ab: 6, ±4,4, 4,4, 1,2`; `hip-front` `pv: 1,2, ±4,4, 1,6, 1,4`; `deltoid-side` `ua: 0,4, 1,4, 3,0, 2,2`; `deltoid-front` `ua: 1,0, -0,8, 3,0, 1,6`; `biceps` `ua: 7,8, 0,2, 4,8, 1,6`; `brachialis` `ua: 11,8, 1,3, 2,2, 0,9`; `forearm-front` `fa: 5, -0,3, 5,2, 1,4`; `brachioradialis` `fa: 2,4, 1,3, 3,2, 1,0`; `quadriceps` `th: 9,6, 1,0, 9,0, 2,6`; `adductors` `th: 4,6, -2,6, 5,4, 1,4`; `tibialis` `sh: 8, 1,0, 6,4, 1,0`. Las regiones solo posteriores no se dibujan de frente (se nombran en el texto, como hoy). Hoy el frontal no pinta músculos; con esta tabla sí puede hacerlo.

Reglas: las de `regiones.md` (gana `primary`; `core` y `full_body` se expanden igual). Cada músculo son dos elementos, el halo `an-mh` y el relleno `an-m1` o `an-m2`. La intensidad solo toca `fill-opacity`. Esta tabla sustituye a `SHAPES` y `RIG_LENGTH` (es la misma lista de ids, en unidades del escenario).

## 8. Equipo con el mismo lenguaje

Rellenos planos, el mismo borde `--an-rim` y como mucho dos tonos más el metal. Sin tinta negra.

| Pieza | Dibujo v2 |
|---|---|
| Barra (lateral) | Perspectiva oblicua del `BAR` actual (lejano `(-6,43; -5,08)`, cercano `(3,67; 2,94)`). Tubo de 1,3 con borde. Disco = canto (elipse `plate-edge` desplazada 0,5 u hacia el fondo por el eje, con borde) + cara (`plate`, desplazada 0,5 u hacia la cámara) + buje (`metal`, 0,8 × 1,6). Radio 7,96 y `rx` 2,14 |
| Barra (frontal) | Tubo horizontal de semilargo 18 con borde; discos con canto hacia afuera (0,8 u), `rx` 1,6, `ry` 6, buje |
| Mancuerna | Igual que la barra a escala `DUMBBELL` (radio 4,9, `rx` 1,8); mango de 1,6 tapado por el puño |
| Discos sueltos / balón medicinal / kettlebell | Cara + canto; balón en `plate` con una franja de `plate-edge`; kettlebell con cuerpo `plate` de base plana y asa de `metal` de 1,2 |
| Banco / pad / caja | Rectángulos redondeados (`rx` 1,2) en `pad`, con una franja inferior de 1 u en `pad-shade` como canto. Patas de `metal` 1,2; las lejanas desplazadas `FAR` y en `pad-shade` |
| Polea | Círculo `metal` de r 2,4 con buje `plate` de r 0,9; brazo de `metal` 1,2 |
| Cable / banda | `metal` 0,5 / `plate-edge` 0,8, con un borde de 0,6 para cuando cruzan la figura |
| Palanca (máquina) / rails / barra fija | `metal` de 1,6 / 1,2 / 1,4 con borde; pivote como polea |
| Asa / cuerda | Asa en D de `metal` 1,0; cuerda en dos trazos `plate-edge` de 1,0 |

## 9. Capas, de atrás hacia delante

Lateral:
1. Suelo.
2. Equipo posterior: banco, polea, cable, disco lejano (canto, cara y buje) y tubo.
3. Brazo lejano: borde, relleno, sombra.
4. Pierna lejana: borde, relleno, sombra.
5. Borde del grupo principal (tronco + pierna cercana + brazo cercano).
6. Tronco (pelvis, abdomen, pecho, cuello y cabeza): relleno, sombra y músculos del tronco.
7. Pliegue de cadera, muslo (relleno, sombra, músculos), pliegue de rodilla, pierna y pie (relleno, sombra, músculos).
8. Borde del hombro, brazo (relleno, sombra, músculos), pliegue del codo, antebrazo y mano (relleno, sombra, músculos).
9. Equipo anterior: disco cercano, mancuerna cercana, asa. Flechas de la vista de fases.

Frontal: suelo → equipo posterior (tubo) → borde de todo → piernas R y L (con músculos) → tronco y cabeza (con músculos) → borde, brazos R y L (con músculos) → discos.

## 10. Peso y rendimiento

- **Datos (NF-25, ADR):** el formato del JSON de patrones **no cambia** y **no hay ningún canal nuevo**: cada animación resuelta sigue ≤ 3 072 B y la biblioteca ≤ 163 840 B. **Excepción en los valores:** se ajustó `patterns/push-up.json` para que la mano abierta apoye (muñeca, `rootRot`, `shoulder` y `rootY` en la pose base y en las variantes inclinada y declinada; en anillas, muñeca 0).
- **Código compartido (figura + equipo ≤ 25 KB):** medido, el chunk de `figure.ts` + `FigureSvg` minificados pesa 19 238 B ([ADR 0016](../../adr/0016-animaciones-propias-por-patron.md), «Actualización 2026-12-25»).
- **SVG resuelto de un ejercicio (DOM, solo en memoria, no se guarda):** medido, las `defs` pesan de 3,0 a 3,4 KB por instancia y el SVG completo, de 10,2 a 13,0 kB (ver ADR 0016, «Actualización 2026-12-25»). El límite de 3 KB se aplica al JSON resuelto, no a este SVG.
- **Por cuadro:** unas 34 escrituras de `transform`, 3 de `stroke-width` (pliegues) y el `fill-opacity` de la fase. Hoy son unas 60 líneas con 4 atributos cada una. Los recortes no cambian por cuadro.
- **Cámara:** `growLayers` ya no puede leer `x1`/`cx`. Cada pieza lleva su caja local precalculada (constante); se transforman sus 4 esquinas con la matriz y se suman a la caja (es conservador y suficiente).
- Nota 2: la pelvis necesita `rootRot` muestreado, que hoy `FigureFrame` no expone. Se obtiene sin canal nuevo con `frameAt`/`sampleAt` (la pose ya está en el muestreo), o se agrega `pelvisDir` a `FigureFrame` en `@app/shared` (cambio de tipo, no de datos). Elegirlo es cosa de `frontend` con `arquitecto`.

## 11. Criterios de aceptación visual (verificables)

Se comprueban con pruebas puras sobre `buildLayers` (geometría) y con capturas de la galería de desarrollo en claro y oscuro, a 164 y 320 px.

| Id | Criterio | Cómo se verifica |
|---|---|---|
| CAV-01 | De pie: alto de coronilla a planta de 74,7 ± 0,5 u; cabeza de 9 ± 0,3 u (8 a 8,6 cabezas) | Caja de `hd` + `ft` transformadas |
| CAV-02 | Ancho de hombros frontal / caderas frontal = 1,3 a 1,5 | Cajas de `f-ua` (L y R) y `f-th` |
| CAV-03 | Ninguna articulación se dibuja con un círculo; ningún `circle` en las capas del cuerpo | Prueba de estructura |
| CAV-04 | De pie, el punto más bajo del pie queda en `y = 94 ± 0,1`; en ningún cuadro baja de `94,1` | Caja transformada de `s-ft` |
| CAV-05 | Contraste: todos los pares de §5 marcados en negrita ≥ 3:1 en los dos temas, y músculo / piel ≥ 3:1 | `contraste.mjs` con los tokens nuevos |
| CAV-06 | Borde visible ≥ 1 px a 164 px (0,5 u × escala de cámara ≥ 1) | Cálculo con `cameraFor` en todas las animaciones |
| CAV-07 | Sentadilla profunda (`squat`, fotograma de abajo): pliegues de cadera y rodilla a ancho 1; el gemelo y el isquio se separan por el borde; la cabeza no toca el muslo (cajas a ≥ 1 u) | Geometría + captura |
| CAV-08 | Peso muerto (`hip-hinge`, abajo): la mano de agarre queda sobre el tubo; el disco cercano no tapa la cabeza; el brazo cercano lleva borde sobre el muslo | Orden de capas + captura |
| CAV-09 | Flexión de brazos (`push-up`, abajo): pliegue del codo a ancho ≥ 0,75; el brazo cercano se distingue del tronco (borde) y la mano abierta queda apoyada (base de `s-ho` a ≤ 0,5 u del suelo) | Geometría + captura |
| CAV-10 | Press por encima de la cabeza (arriba): la nariz (punto local `(-0,1; 4,85)` de `s-hd`) no queda bajo el brazo cercano; si queda tapada, se ajusta `neck` en los datos del patrón, no en el dibujo | Punto en polígono contra la caja del brazo + captura |
| CAV-11 | Brazo cercano y lejano distinguibles en todas las poses laterales: tono distinto y borde entre ellos; el lejano nunca va delante del tronco | Orden de capas |
| CAV-12 | Los músculos nunca salen de su silueta (recorte) y siempre los rodea el halo; el secundario se distingue del principal sin color (franjas + trazo discontinuo) | Estructura + captura en escala de grises |
| CAV-13 | Sombras dentro de la silueta (recorte); sin costuras visibles en codo, rodilla, hombro, cintura ni cuello con pliegue 0 | Captura a 320 px con zoom 400 % |
| CAV-14 | Por cuadro solo cambian `transform`, `stroke-width` de los pliegues y `fill-opacity`; la estructura (claves y número de elementos) no cambia entre cuadros | Prueba sobre `buildLayers` en 40 instantes |
| CAV-15 | `forced-colors`: la figura se lee como contorno `CanvasText` con el músculo en `Highlight` | Emulación en Playwright |
| CAV-16 | Sin `<style>` en línea, sin `style=`, sin imágenes ni scripts en el SVG de la app; la CSP no registra violaciones | E2E existente (`execution-animation.spec.ts`) |

## 12. Lámina (`figura-v2.svg`)

12 paneles: 3 poses (de pie, sentadilla profunda, press por encima de la cabeza con barra) × lateral y frontal × oscuro y claro, a la misma escala (1 u = 2 px), con el suelo en `y = 94`. Las matrices de cada pieza se calcularon a mano con las fórmulas de `forwardKinematics`; los ángulos de cada pose están en los comentarios. El SVG usa colores literales en atributos porque es un documento suelto (en la app salen de los tokens `--an-*` por clase). No tiene `<style>`, `style=`, scripts ni imágenes.

## 13. Limitaciones, riesgos y decisiones abiertas

1. **Sin escorzo en frontal.** El rig tiene largos fijos, así que una sentadilla frontal se ve como abducción de cadera (rodillas afuera). Es una limitación del rig, no del dibujo; la sentadilla ya se muestra de lado (`squat.json`).
2. **Cara anterior del brazo por encima de la cabeza.** Con el giro rígido, a `shoulder` > 120° en lateral la cara anterior del brazo queda atrás. Eso es correcto para elevaciones frontales, pero en un press el tríceps aparecería delante. Por eso la lámina resalta el deltoides lateral y no el tríceps. Opción sin datos nuevos: en lateral, con `shoulder` > 135°, ocultar `biceps`/`triceps` de la figura (siguen en el mini mapa). Requiere decisión.
3. **Músculo en oscuro `#C8460E` ≠ `--primary` del mini mapa.** El mini mapa del rincón sigue con su propio tono. Hay que verlo en captura y decidir si se alinea.
4. **Contrastes con margen justo** en el músculo oscuro (3,25 y 3,28) y en el lejano claro contra `--bg` (3,10): cualquier cambio de tokens debe pasar `figure-tokens.test.ts`.
5. **`defs` por instancia:** así quedó implementado (§10).
6. **Hoja obsoleta:** `figura.svg` y §2, §5, §6 y §7 de `figura.md` quedan reemplazadas por este documento.

**Procedencia (NF-29):** formas trazadas a mano por `ux` (agente de IA) como coordenadas a partir del rig del ADR 0016 y de proporciones de canon genéricas (cabezas). Sin calcar, sin imágenes de referencia, sin IA generativa de imágenes y sin consultar animaciones de otras apps. No se usaron fuentes externas en este paso. La entrada está en [PROCEDENCIA.md](PROCEDENCIA.md).

**Textos:** no hay textos nuevos de interfaz (las descripciones `alt` no cambian). Las etiquetas de la lámina son internas; no hay claves pendientes para `redactor-ux`.

**Handoff:** `frontend` implementa §3 a §9 en `figure.ts`, `FigureSvg.tsx` y `features.css`, y prueba CAV-01 a CAV-16. `accesibilidad` puede auditar el resultado (1.4.1, 1.4.11, `forced-colors`) en claro y oscuro.

## Anexo v2.1 – tonos

Estado: implementado en la Ola A (PR #52), con los ajustes del anexo v2.2 (ancho del trazo y color del secundario). Resuelve el punto 3 del §13. Cálculos a mano.

### Problema

La figura usa `--an-primary` (oscuro `#C8460E`) y el mini mapa usa `--primary` (`#F26A21`): el mismo músculo se ve de dos naranjas. Llevar `#C8460E` al mini mapa sin más no sirve, porque sobre su región sin resaltar (`--mm-base` = `--raised`, `#362B25`, L = 0,0265) da (0,1669 + 0,05) / (0,0265 + 0,05) = **2,84:1**, bajo 3. En claro ya coinciden (`#A63D0F`).

### Decisión

**Un solo tono, `--an-primary`, y el mini mapa de ejecución pasa a base `--surface`.** No cambian `--primary` (marca), `--an-primary` ni el mapa grande de la ficha del ejercicio.

| Tema | Músculo | Base del mini mapa | Músculo / base | Músculo / piel de la figura | Contorno (`--border`) / base | Secundario (`--accent-text`) / base |
|---|---|---|---|---|---|---|
| Oscuro | `#C8460E` | `--surface` `#2A211D` | **3,25** | 3,28 | 3,81 | 9,99 |
| Claro | `#A63D0F` | `--surface` `#FFFFFF` | **6,37** | 4,75 | 4,43 | 6,37 |

La silueta del mini mapa queda definida por su contorno (≥ 3:1), no por el relleno de la base, que iguala al fondo de la tarjeta.

### Cambio para `frontend` (`features.css`)

```css
/* Añadir a la regla .exec-mini existente */
--mm-primary: var(--an-primary);
--mm-base: var(--surface);

/* Regla nueva: el límite del músculo queda al 100 % aunque el relleno baje al 60 % */
.exec-mini .mm .r[data-state='primary'] { stroke: var(--_pri); stroke-width: 1.6; }

/* Dentro del @media (forced-colors: active) existente */
.exec-mini .mm .r[data-state='primary'] { stroke: CanvasText; }
```

- Los dos `--mm-*` van en la regla `.exec-mini` (no en otra): de ahí los lee `contraste.mjs`.
- La última línea es necesaria porque la regla nueva tiene más especificidad que la de `forced-colors` de `muscle-map.css`.
- En fase normal (`fill-opacity` 0,6) el relleno solo da cerca de 2:1 contra la base; el trazo mantiene 3,25 / 6,37.
- `PhaseMiniMap.tsx` no cambia.
- Comprobar en captura, en los dos temas y a 360 px, que el trazo de 1,6 (unidades del SVG, muy fino a 88 px de ancho) se ve.

### Alternativa descartada

Un tono oscuro nuevo, `#D04A10` (L = 0,1835), cumple sin tocar la base: 3,05 sobre `--raised` y 3,05 contra la piel. Queda descartado porque el margen es de 0,05 por los dos lados (cualquier ajuste de piel o de base lo rompe) y obliga a cambiar el token de la figura, ya validado.

## Anexo v2.2 – correcciones de la Ola A (dibujo compartido)

Estado: **implementado en la Ola A** (PR #52): CAV-17 a CAV-27 y CAV-30. Quedan para la **Ola B**:

- CAV-28 y CAV-29 (datos de patrones, §E).
- Las 25 excepciones de CAV-26, listadas en `CAV26_KNOWN_EXCEPTIONS` de `apps/web/src/features/execution/animation/figure.test.ts`. La regla de CAV-26 está comprobada por test, pero esos ejercicios todavía no la cumplen.

Amplía el anexo v2.1 (tonos). La propuesta se basó en las hojas [antes-despues/despues/](antes-despues/despues/), en la auditoría de accesibilidad y en la lectura del código, con cálculos a mano. Las hojas no incluyen el mini mapa; la cifra de unas 66 de 232 animaciones tapadas viene de la auditoría. El texto de abajo describe lo fusionado; las tablas de criterios siguen siendo la referencia para verificarlo.

«px» son píxeles CSS y «u» unidades del escenario. «Muestreo» son los instantes de `sampleTimes` de `figure.ts`, en todas las animaciones de la biblioteca. Esfuerzo: S (menos de medio día), M (hasta un día), L (más).

### A. Composición de la hoja (H2 y M3)

**Decisión H2: el mini mapa sale del escenario.** Reservar su rectángulo en la cámara encogería la figura (el mini mapa ocupa el 22 % del ancho y, a 280 px de escenario, unos 130 px de alto), justo lo contrario del punto 7.

Orden dentro de la pestaña «Ejecución»:

```
[ escenario 1:1: solo la figura ]
[ chip de fase ]
[ Pausar ] [ Reiniciar ]
  Velocidad [0,5x | 1x]
[ mini mapa ] [ leyenda principal / secundario ]
[  72 x 152 ] [ lista de músculos ]
  crédito, aviso
```

- Bloque de músculos: `display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 12px`. `.exec-mini` pasa a `position: static; width: 72px` (dibujo de unos 62 × 124 px). Con contenedor ≥ 360 px, 88 px.
- El mini mapa sigue `aria-hidden` y sin interacción: no necesita tamaño táctil. La información está en la lista de texto contigua.
- A 320 px: 280 px útiles = 72 + 12 + 196 de texto.
- El chip de fase también sale del escenario: hoy tapa la esquina superior izquierda (por ejemplo, el disco del press de banca).
- Con movimiento reducido, el mismo orden con `ReducedControls` en el lugar de los controles.
- Los controles, normales o reducidos, van dentro de un único contenedor, `.exec-own-ctl`, para poder moverlos como un bloque.

**M3: ventana baja** (`@media (max-height: 480px)`):

- `.exec-sheet`: `max-height: 100dvh; overflow-y: auto`. Cabecera, pestañas y descanso dejan de estar fijos y se desplazan con el contenido (`.exec-body` sin desplazamiento propio).
- `.exec-stage.own`: `max-width: min(100%, max(164px, calc(100dvh - 96px)))`.
- `.exec-own-ctl` justo debajo del escenario, con 8 px de separación y antes del chip, también con movimiento reducido (`order`: escenario 0, controles 1, chip 2, resto 3). El chip es `aria-hidden`, así que el foco no cambia.
- A 320 × 256: 164 (escenario) + 8 + 52 (botón `m`) = 224 px.

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-17 | A 320, 360 y 1280 px de ancho, los rectángulos de `.exec-mini` y `.exec-chip` no intersectan `.exec-stage` | E2E con `boundingBox()` | M |
| CAV-18 | El mini mapa mide ≥ 72 px de ancho; no hay desplazamiento horizontal a 320 px | E2E: `scrollWidth <= clientWidth` | S |
| CAV-19 | A 320 × 256 (equivale a 1280 × 1024 al 400 %), tras `scrollIntoView` del escenario, el escenario (≥ 164 px) y «Pausar» están enteros en el viewport a la vez. El botón de cerrar se alcanza desplazando y con Escape | E2E: `toBeInViewport({ ratio: 1 })` en los dos | M |

### B. Color y músculos (M1, M2 y tono)

**M1.** Con el relleno al 60 %, músculo / piel queda en 2,47 (claro) y 2,09 (oscuro). En oscuro harían falta opacidades de más de 0,9 (con 0,9: 2,96), así que subir la opacidad anula la atenuación. Se conserva `fill-opacity: 0.6` y el límite lo da un **borde sólido, opaco y de ancho fijo en pantalla**:

```css
.an-m1 { stroke: var(--_pri); stroke-width: 1.5px; stroke-opacity: 1; vector-effect: non-scaling-stroke; }
.an-mh { stroke-width: 3.5px; vector-effect: non-scaling-stroke; }  /* deja ≥ 1 px de piel fuera del borde */
.exec-mini .mm .r[data-state='primary'] { stroke: var(--_pri); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
```

La última regla sustituye el `stroke-width: 1.6` del anexo v2.1 (en unidades del SVG serían unos 0,5 px a 72 px de ancho). Se mantiene su `stroke: CanvasText` en `forced-colors`.

| Par (borde al 100 %) | Oscuro | Claro |
|---|---|---|
| Figura: `--an-primary` / `--an-skin` (halo) | (0,6608 + 0,05) / (0,1669 + 0,05) = **3,28** | (0,7324 + 0,05) / (0,1148 + 0,05) = **4,75** |
| Mini mapa: `--an-primary` / `--surface` | **3,25** | **6,37** |

**M2. El principal no se pierde bajo el brazo cercano.** No se reordenan las capas (el brazo va físicamente delante). En lateral se añade una capa `near-arm-over`, después de `near-arm` y antes de `props-front`, con **un solo contorno por pieza** (`pv`, `ab`, `ch` o `th`) que tenga músculo **principal**: una elipse sin relleno, recortada por su pieza y con su matriz.

- Con una región principal en la pieza, es la misma elipse del músculo.
- Con dos o más, es la elipse que envuelve la caja de todas las regiones principales de la pieza, para no dibujar contornos cruzados:

| Músculo principal | Pieza | `cx` | `cy` | `rx` | `ry` |
|---|---|---|---|---|---|
| Pectoral (`pectoral-upper` y `pectoral-lower`) | `ch` | 9,3 | 3,9 | 4,1 | 1,6 |
| Glúteo (`glutes` y `glute-medius`) | `pv` | 0 | -3,8 | 4,6 | 2,6 |

Lleva halo `--an-skin` de **3 px** (`.an-mo-h`; más ancho se leía como doble línea) y encima línea sólida `--an-primary` de 2 px (`.an-mo`), ambos `non-scaling-stroke`. Está siempre presente (la estructura no cambia entre cuadros). El secundario no lleva contorno. En los rellenos de una misma pieza, todos los halos `.an-mh` se dibujan antes que los rellenos, para que el halo de una región no corte la vecina.

**Tono único.** Implementado el anexo v2.1 en `.exec-mini` y en `.exec-muscles` (mini mapa y leyenda): `--mm-primary: var(--an-primary)` y `--mm-base: var(--surface)`. Además, `--mm-secondary: var(--an-primary)`: el secundario usa el mismo tono y lo distingue la trama, no `--accent-text` como en la tabla del v2.1. Contraste sobre `--surface`: 3,25 (oscuro) y 6,37 (claro).

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-20 | `.an-m1` y el principal del mini mapa tienen trazo ≥ 1,5 px y opacidad 1 en fase fuerte y normal; borde / color adyacente ≥ 3:1 | `getComputedStyle` en E2E + `contraste.mjs` + captura en fase excéntrica a 164 y 320 px | S |
| CAV-21 | En lateral, cada principal de `pv`, `ab`, `ch` o `th` tiene su contorno en una capa posterior a `near-arm`; en `push-up` abajo se ve el contorno del pectoral sobre el brazo | Test de orden de capas sobre `buildLayers` + captura | M |
| CAV-22 | `--mm-primary` resuelve igual que `--an-primary` en los dos temas | `contraste.mjs`: si difieren, imprime `FALLA` y suma a `fallos` | S |

### C. Figura: cabeza, trama y puente de glúteo

**Cabeza frontal.** Rasgos genéricos, sin identidad: sin ojos, boca ni cejas.

- Orejas: dos lóbulos añadidos a `f-hd`, que sobresalen unas 0,75 u. El sentido de giro es el del óvalo, para que el solape no abra huecos: derecha `M1.2 3.6C1.2 5-1 5-1 3.6Z`, izquierda `M-1-3.6C-1-5 1.2-5 1.2-3.6Z`.
- Nariz: una cuña en tono de sombra añadida a `f-hd-s`: `M0.5-0.2L-1.3-0.55C-1.7-0.3-1.7 0.3-1.3 0.55L0.5 0.2Z`.
- Lateral: sin cambios (perfil con nariz que sobresale ≥ 0,5 u, oreja y pelo en sombra).

**Trama del secundario.**

- Como máximo **3 regiones secundarias** dibujadas en la figura, las de mayor área (`rx × ry`); el empate se resuelve por id. Las demás siguen en la lista de texto (y en el mini mapa, si están en su vista).
- Franja ≥ 1,6 px y hueco ≥ 2 px en el póster de 164 px: con `k = camera.size / 164`, el patrón usa periodo `max(1.4, 3.6 * k)` u y franja `max(0.6, 1.6 * k)` u.
- Borde del secundario: 1 px, discontinuo `3 2`, `non-scaling-stroke`.

**Pierna del puente de glúteo (contorno que parece vacío).** Implementado: la sombra de brazo y antebrazo en lateral cubre entre el 40 y el 50 % de la pieza, y hay test de relleno de las piezas cercanas. Diagnóstico original: el contorno del hombro (`L:shoulder`, ancho siempre 1) dibuja el brazo entero sobre tronco y muslo; como brazo y cuerpo comparten tono, se lee como una silueta hueca. La corrección fue ensanchar esa sombra (`s-ua-s`, `s-fa-s`) para que el brazo se lea como volumen.

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-23 | `f-hd` tiene dos salientes a \|y\| ≥ 4,5 u y `f-hd-s` incluye la nariz; ningún elemento de ojos o boca | Caja de `shapeBox` y prueba de estructura + captura frontal | S |
| CAV-24 | Máximo 3 regiones `.an-m2` distintas (`data-region`) por animación; franja ≥ 1,6 px y hueco ≥ 2 px a 164 px | Test sobre `buildLayers` y atributos del `pattern` + captura de `push-up` y `row` | M |
| CAV-25 | Toda pieza cercana (`th`, `sh`, `ft`, `ua`, `fa`, mano y tronco) tiene un `use` con relleno distinto de `none`; en la captura de `hip-thrust` abajo, el centro del muslo no es color de fondo | Test de estructura + muestreo de píxel en Playwright | S a M |

### D. Cámara y equipo

**Figura pequeña.** La cámara es cuadrada y contiene todo el equipo; el mástil de `pulley` nace en `y = 0` y agranda el recuadro sin aportar nada. Cambio: el mástil va de `y = max(0, at.y - 8)` a la polea.

Con ese cambio, 25 ejercicios siguen sin cumplir CAV-26 (polea lejos de la figura, máquina, Smith o anillas, banda y cuerdas). Están en `CAV26_KNOWN_EXCEPTIONS` y se corrigen en la Ola B; el test falla si alguno empeora, si aparece uno nuevo o si uno ya corregido sigue en la lista.

En plancha, flexión y press de banca la figura ya ocupa casi todo el ancho; su poca altura es propia de un recuadro 1:1 y no se corrige aquí (ver decisiones).

**Disco cercano sobre la cara.** El orden físico se mantiene. Si en **algún** cuadro del muestreo un equipo anterior opaco (disco o disco suelto) cubre más del 15 % de la cabeza, ese disco se dibuja **translúcido en toda la animación**: `fill-opacity: 0.2` en cara y canto, contorno `--an-plate-edge` de 1,5 px sobre `--an-rim` de 3 px (`non-scaling-stroke`), buje opaco. Se decide una vez por animación, como los agarres. En `forced-colors`: sin relleno y contorno `GrayText`.

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-26 | La caja de la figura (capas sin `props-*`, unida en todo el muestreo) tiene `max(ancho, alto) / camera.size ≥ 0,75` y `camera.size ≤ 120`. Si algún patrón no cumple, se listan y se corrigen sus datos (Ola B) | Test sobre `boundsOf` y `cameraFor` en toda la biblioteca | M |
| CAV-27 | Con equipo anterior opaco, en todo cuadro queda visible ≥ 85 % de la cabeza (`hd`) | Test: rejilla de puntos dentro de `s-hd` transformada contra elipses y círculos de `props-front` sin la marca translúcida + captura de press de banca y sentadilla abajo | M |

### E. Datos de patrones (criterio aquí; se corrigen en la Ola B)

- **Pie con pierna vertical** (`leg-raise`, `floor`): hoy el tobillo queda a 0 y el pie forma una placa horizontal, duplicada por el pie lejano. Con la pierna a menos de 45° de la vertical hacia arriba, el pie va en punta relajada.
- **Piernas en X** (`vertical-pull`, frontal): `kneeL` y `kneeR` a -40 las cruzan. Quedan paralelas. Con las piernas rectas los pies pueden tocar el suelo: revisar `rootY` o la altura de la barra.

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-28 | En lateral, con `knee→ankle` a menos de 45° de la vertical hacia arriba, el ángulo entre `knee→ankle` y `ankle→toe` es ≤ 45° | Test de geometría sobre los patrones | S |
| CAV-29 | En frontal y de pie o colgado: `ankleL.x - ankleR.x` tiene el signo de `hipL.x - hipR.x`, con valor absoluto ≥ 4 u, y los segmentos `knee→ankle` no se cortan; pies sin pasar del suelo (CAV-04) | Test de geometría | S |

### F. Póster (B2)

A 320 px el póster mide unos 288 × 147 px: el SVG queda en 147 px, bajo los 164 que supone `POSTER_PX`, y el borde visible baja a unos 0,9 px. Se fija un alto mínimo sin engordar los trazos:

```css
.exec-poster .pv.own { width: 100%; min-height: 166px; }
```

| Id | Regla medible | Verificación | Esf. |
|---|---|---|---|
| CAV-30 | A 320 px, el `svg.an` del póster mide ≥ 164 × 164 px y `(camera.rim / 2) × 164 / camera.size ≥ 1` | E2E con `boundingBox()` + test existente de CAV-06 | S |

### Pendiente para la Ola B

1. CAV-28 y CAV-29 (datos de patrones).
2. Las 25 excepciones de CAV-26.

Al cambiar el dibujo o los datos hay que regenerar `goldens.test.tsx` (revisando la diferencia) y las hojas de `despues/`, y volver a medir el peso del chunk (§10). CAV-14 sigue vigente. `accesibilidad` puede repetir la auditoría de la Ola A (1.4.1, 1.4.10, 1.4.11, 2.2.2, `forced-colors`).

**Textos:** no hay textos nuevos ni claves para `redactor-ux`.

### Decisiones para el usuario

Ninguna bloquea; se indica lo que se aplica si no dices otra cosa.

1. **Mini mapa y chip fuera del escenario** (se aplica). Quedan menos a la vista a la vez que la figura.
2. **Tope de 3 secundarios en la figura** (se aplica). El resto queda en texto.
3. **Contorno del principal sobre el brazo** (se aplica). Es una convención tipo «transparencia»; la alternativa es aceptar que quede tapado.
4. **Escenario 4:3 para poses horizontales** (no se aplica). Quitaría aire en plancha y flexiones, sin agrandar la figura, y cambia la cámara 1:1: necesitaría revisión de `arquitecto` (ADR 0016).

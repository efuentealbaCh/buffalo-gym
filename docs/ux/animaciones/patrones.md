# Patrones de movimiento de la fase 1

- Estado: propuesta de `ux`, **sin renderizar**: este paso no tuvo Bash ni navegador (ver [PROCEDENCIA.md](PROCEDENCIA.md)). Los números de las tablas son los ángulos que el rig dibuja; solo los tres patrones de ejemplo (P01, P07 y P10) tienen datos ejecutables ([herramientas/ejemplos.js](herramientas/ejemplos.js), rig v2). El resto está especificado y por dibujar.
- **Rediseño v2 (2026-12-12):** la lista vigente de plantillas (30, con sus ejercicios y exclusiones) está en [plantillas.md](plantillas.md); esta página queda como referencia de ángulos de la fase 1 (P01 a P14) y su §4 está superada por esa tabla. En las tablas de poses, «—» significa «no aplica» (ese ángulo no se mueve o no se ve de lado); `animaciones.mjs` lo lee como tal y comprueba que cada fila tenga exactamente 9 columnas. Las poses de los tres ejemplos que difieren de estas tablas (el press de banca gana una pose «a mitad» y usa `H` 0 en lugar de −10) están en `ejemplos.js`.
- Fecha: 2026-12-12.
- Rig, convenciones de ángulo y límites: [figura.md](figura.md). Equipo y anclajes: [props.md](props.md). Núcleo de 60 ejercicios: [requisitos de datos de la ficha](../../requisitos/ficha-visual-datos.md) (sección «Revisión sugerida del núcleo»).
- Alcance: solo musculatura. Cardio (`Treadmill run`, `Stationary bike`), estiramientos y movilidad quedan fuera (2 de los 60 no tienen animación: ver la tabla del final).

## 1. Cómo leer las tablas

- **Ángulos** en grados, los del rig: `tronco` (t) inclinación desde la vertical, `hombro` flexión (S) respecto del tronco en vista lateral y abducción (Ab) en vista frontal, `codo` flexión, `cadera` flexión (o abducción en `P13e`), `rodilla` flexión, `tobillo` dorsiflexión derivada (negativa = flexión plantar), `ρ` factor de proyección del brazo (1 = en el plano de la cámara). `—` = no aplica o no se mueve.
- **Una animación es un ciclo de 4,4 s a 1×** (8,8 s a 0,5×), con las poses clave de cada tabla, interpolación de los ángulos por articulación (curva `ease`: lenta al empezar y al terminar) y pausas en los extremos. 4,4 s no supera los 5 s que WCAG 2.2.2 exime del control de pausa cuando la reproducción es de un solo ciclo con «reducir movimiento»; con la preferencia desactivada el bucle lleva siempre Pausar (ver [ficha.md](ficha.md)).
- **Intensidad de la iluminación** (0 a 1, opacidad del relleno de la región): concéntrica 0,6 a 1; pausa con el músculo contraído 1; excéntrica 1 a 0,5 (el músculo sigue frenando); pausa en reposo 0,5. Secundarios: 0,7 de la intensidad del principal (0,8 en el curl). Nunca baja de 0,5 en el principal: el relleno sólido y el contorno marcan «este es el músculo» en cualquier instante; el cambio de opacidad solo indica el esfuerzo. Excepciones en cada patrón.
- **Músculos**: regiones del [mapa muscular](../mapa-muscular/regiones.md) en vista lateral; las que no se ven de lado (aductores, tibial en algunas poses) se nombran en el texto, no se dibujan.
- **Fases**: cada ciclo suma 4.400 ms. «De a» son poses de la tabla de ángulos.
- **Errores típicos a evitar visualmente**: lo que el dibujo no debe sugerir (una figura mal animada enseña mal). Cada patrón lista los suyos.

## 2. Patrones de la fase 1 (14)

### P01 · Empuje horizontal (`empuje-horizontal`)

Vista lateral. Cubre núcleo #1, #2, #3, #4, #5 y #34. Principal: pectoral (`pectoral-upper`, `pectoral-lower`); secundarios: deltoides anterior (`deltoid-front`), tríceps (`triceps`). **Dibujado: SVG y datos** (`ejemplos/press-banca-*.svg`, `ejemplos.js` clave `press-banca`).

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P01a | arriba (banco plano; #1, #3) | -90 | 80 | 5 | -10 | 90 | 10 | 1 |
| P01a | abajo | -90 | -15 | 105 | -10 | 90 | 10 | 0.7 |
| P01b | arriba (banco inclinado a 30°; #2, #4) | -60 | 115 | 5 | 10 | 80 | 10 | 1 |
| P01b | abajo | -60 | 10 | 110 | 10 | 80 | 10 | 0.7 |
| P01c | arriba (máquina sentado; #5) | -10 | 80 | 5 | 90 | 100 | 0 | 1 |
| P01c | abajo | -10 | -10 | 90 | 90 | 100 | 0 | 0.7 |
| P01d | arriba (agarre cerrado; #34) | -90 | 80 | 5 | -10 | 90 | 10 | 1 |
| P01d | abajo | -90 | -5 | 95 | -10 | 90 | 10 | 0.9 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Bajada (excéntrica) | arriba a abajo | 1700 | 0,6 a 0,9 |
| Pausa abajo | abajo | 400 | 0,9 |
| Subida (concéntrica) | abajo a arriba | 1500 | 1 a 0,85 |
| Pausa arriba | arriba | 800 | 0,5 |

- Articulaciones que se mueven: hombro y codo. Cadera, rodillas y tronco quedan quietos; la muñeca va neutra (mano y barra en línea con el antebrazo).
- Errores a evitar: rebote de la barra en el pecho; muñeca doblada; glúteos que se despegan del banco (la cadera está anclada al banco en todas las poses); codos a 90° respecto del tronco (la pose `abajo` los lleva a unos 45°, por eso ρ = 0,7); barra que baja al cuello o al abdomen (en `abajo` la barra toca la parte baja del pecho).
- Texto accesible: «Animación de press de banca con barra, vista lateral: la persona, tumbada en un banco, baja la barra hasta el pecho y la empuja hacia arriba hasta estirar los brazos. Se ilumina el pectoral; ayudan el deltoides anterior y el tríceps.» (clave `animacion.alt.press-horizontal`).

### P02 · Empuje vertical (`empuje-vertical`)

Vista lateral. Cubre #19, #20 y #21. Principal: deltoides anterior (`deltoid-front`, `deltoid-side`); secundarios: tríceps, pectoral superior (`pectoral-upper`), trapecio (`trapezius-upper`). Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P02a | abajo (de pie; #19 y #20) | 0 | 15 | 150 | 0 | 0 | 0 | 0.85 |
| P02a | arriba | 0 | 175 | 5 | 0 | 0 | 0 | 1 |
| P02b | abajo (sentado, respaldo; #20 y #21) | -5 | 15 | 150 | 90 | 95 | 0 | 0.85 |
| P02b | arriba | -5 | 175 | 5 | 90 | 95 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Subida (empuje) | abajo a arriba | 1500 | 0,7 a 1 |
| Pausa arriba | arriba | 500 | 1 |
| Bajada | arriba a abajo | 1800 | 1 a 0,6 |
| Pausa abajo | abajo | 600 | 0,5 |

- Se mueven: hombro y codo. El tronco no se arquea (tronco fijo).
- Errores a evitar: arquear la zona lumbar; empujar la barra hacia delante en lugar de en vertical (en `arriba` la mano queda sobre el hombro, 4 u hacia delante); codos muy abiertos (ρ = 0,85 en la pose inferior); cabeza adelantada.
- Texto accesible: «Animación de press de hombros, vista lateral: la persona lleva el peso desde los hombros hasta estirar los brazos sobre la cabeza y lo baja con control. Se ilumina el deltoides anterior; ayudan el tríceps y la parte alta del pecho.»

### P03 · Flexión de brazos y plancha (`flexion-suelo`)

Vista lateral. Cubre #8 (flexión) y #52 (plancha); #53 (plancha lateral) usa la vista frontal estática (cadera elevada, brazo de apoyo vertical, sin ciclo). Principal: pectoral (flexión) o recto abdominal (plancha, `abs-upper` y `abs-lower`); secundarios: deltoides anterior, tríceps, core. Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P03a | arriba (#8) | 70 | 70 | 5 | 0 | 0 | 20 | 1 |
| P03a | abajo | 85 | -15 | 100 | 0 | 0 | 20 | 0.7 |
| P03b | plancha sobre antebrazos (#52) | 85 | 85 | 90 | 0 | 0 | 20 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Bajada | arriba a abajo | 1800 | 0,6 a 0,9 |
| Pausa abajo | abajo | 300 | 0,9 |
| Subida | abajo a arriba | 1500 | 1 a 0,8 |
| Pausa arriba | arriba | 800 | 0,5 |

Plancha: una sola pose, sin movimiento de articulaciones; la animación es una «respiración» de la iluminación del recto abdominal (0,7 a 0,9 en 4,4 s) y un leve desplazamiento vertical de 1 u del tórax (se omite con «reducir movimiento»).

- Se mueven (flexión): hombro, codo y la inclinación del cuerpo entero como bloque (cadera 0 y rodilla 0 mantienen la línea recta).
- Errores a evitar: cadera caída o levantada (tronco, muslos y piernas en una línea); codos a 90° del tronco en forma de «T» (ρ = 0,7); cuello adelantado; pecho que no baja del todo.
- Texto accesible: «Animación de flexiones de brazos, vista lateral: el cuerpo, recto como una tabla, baja doblando los codos hasta acercar el pecho al suelo y sube estirándolos. Se ilumina el pectoral; ayudan el deltoides anterior, el tríceps y el abdomen.»

### P04 · Tracción vertical (`traccion-vertical`)

Vista lateral. Cubre #9, #10 y #11. Principal: dorsal ancho (`lats`); secundarios: bíceps, braquial, trapecio medio (`trapezius-mid`). Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P04a | colgado (dominadas; #9 y #10) | -5 | 175 | 5 | -5 | 30 | 10 | 1 |
| P04a | arriba (barbilla sobre la barra) | -20 | 5 | 145 | 0 | 60 | 10 | 0.8 |
| P04b | arriba (jalón; #11) | -15 | 170 | 5 | 75 | 90 | 0 | 1 |
| P04b | abajo (barra al pecho) | -15 | 5 | 135 | 75 | 90 | 0 | 0.8 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Tracción | colgado a arriba | 1700 | 0,6 a 1 |
| Pausa contraído | arriba | 400 | 1 |
| Bajada | arriba a colgado | 1900 | 1 a 0,5 |
| Pausa estirado | colgado | 400 | 0,5 |

- Se mueven: hombro y codo; la inclinación del tronco cambia 15° (se inclina hacia atrás al subir). En #10 (supina) el agarre se dibuja con la palma hacia la figura: no se ve de lado, así que solo cambia ρ a 0,9 arriba.
- Errores a evitar: balanceo de piernas (rodillas y cadera fijas durante el ciclo); hombros hacia las orejas; no estirar del todo abajo (`colgado` llega a codo de 5°); barbilla adelantada.
- Texto accesible: «Animación de dominadas, vista lateral: la persona cuelga de una barra, tira del cuerpo hacia arriba hasta pasar la barbilla por encima de la barra y baja con control. Se ilumina el dorsal ancho; ayudan el bíceps y la espalda media.»

### P05 · Tracción horizontal, remo (`traccion-horizontal`)

Vista lateral. Cubre #12, #13, #14 y #15. Principal: dorsal ancho (`lats`); secundarios: trapecio medio, deltoides posterior (`deltoid-rear`), bíceps, erectores (`lower-back`). Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P05a | abajo (inclinado; #12, #13, #15) | 62 | 62 | 5 | 82 | 25 | 5 | 1 |
| P05a | arriba (barra al abdomen) | 62 | -5 | 95 | 82 | 25 | 5 | 0.75 |
| P05b | extendido (sentado en polea; #14) | 15 | 105 | 5 | 105 | 30 | 0 | 1 |
| P05b | recogido | -5 | -5 | 95 | 85 | 30 | 0 | 0.75 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Tracción | abajo a arriba | 1500 | 0,6 a 1 |
| Pausa contraído | arriba | 500 | 1 |
| Vuelta | arriba a abajo | 2000 | 1 a 0,5 |
| Pausa estirado | abajo | 400 | 0,5 |

- Variantes: remo a una mano (#13) con tronco a 70° y la mano libre apoyada en el banco (no se dibuja la otra mano); T-bar (#15) con tronco a 60° y ρ = 0,8.
- Se mueven: hombro y codo. El tronco se queda quieto (en el remo sentado se mueve 20° hacia atrás: es parte de la pose).
- Errores a evitar: espalda redondeada (tronco recto, sin curva); impulso con el tronco (en P05a el tronco no cambia); codos abiertos; cuello extendido hacia arriba (cabeza alineada).
- Texto accesible: «Animación de remo, vista lateral: con el tronco inclinado y la espalda recta, la persona lleva el peso hacia el abdomen juntando los omóplatos y lo baja con control. Se ilumina el dorsal ancho; ayudan la espalda media, el hombro posterior y el bíceps.»

### P06 · Bisagra de cadera (`bisagra-cadera`)

Vista lateral. Cubre #16, #44, #58 y #17. Principal según variante: erectores (#16, #17), isquiotibiales (#44), glúteos (#58); secundarios: glúteos, isquiotibiales, cuádriceps, trapecio, core. Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P06a | inicio, barra en el suelo (peso muerto; #16) | 48 | 48 | 5 | 108 | 75 | 15 | 1 |
| P06a | arriba, de pie | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| P06b | abajo (peso muerto rumano; #44) | 75 | 75 | 5 | 90 | 20 | 5 | 1 |
| P06b | arriba | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| P06c | abajo (balanceo de kettlebell; #58) | 70 | 60 | 5 | 95 | 35 | 10 | 1 |
| P06c | arriba (brazos horizontales) | 0 | 90 | 5 | 0 | 0 | 0 | 1 |
| P06d | abajo (extensión lumbar a 45°; #17) | 115 | 40 | 140 | 70 | 0 | 0 | 1 |
| P06d | arriba (cuerpo alineado) | 45 | 40 | 140 | 0 | 0 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Subida (extensión de cadera) | abajo a arriba | 1400 | 0,6 a 1 |
| Pausa arriba | arriba | 500 | 1 |
| Bajada | arriba a abajo | 2100 | 1 a 0,5 |
| Pausa abajo | abajo | 400 | 0,5 |

En el balanceo (#58) el ciclo es más rápido (subida 700, caída 800) y se anima como dos medias vueltas; cuenta como patrón, no como cardio, por ser un ejercicio de potencia de cadera.

- Se mueven: cadera (la bisagra) y rodilla; el brazo cuelga (hombro = tronco) y no tira. En #17 las piernas están fijas (muslo a -45° del suelo).
- Errores a evitar: espalda redondeada (tronco rígido); barra lejos del cuerpo (la mano pasa pegada al muslo); hiperextensión lumbar arriba (el tronco termina en 0°); rodillas que se estiran de golpe.
- Texto accesible: «Animación de peso muerto, vista lateral: con la espalda recta, la persona levanta la barra del suelo extendiendo caderas y rodillas hasta quedar de pie, y la baja con el mismo movimiento. Se ilumina la espalda baja; ayudan los glúteos y la parte posterior del muslo.»

### P07 · Sentadilla (`sentadilla`)

Vista lateral. Cubre #35, #36, #37, #39 y #40. Principal: cuádriceps (`quadriceps`); secundarios: glúteos (`glutes`), aductores (no visibles de lado), erectores (`lower-back`), core. **Dibujado: SVG y datos** (`ejemplos/sentadilla-*.svg`, clave `sentadilla`).

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P07a | arriba (barra en la espalda alta; #35, #37) | 10 | -5 | 145 | 10 | 0 | 0 | 0.7 |
| P07a | a mitad | 35 | -5 | 145 | 90 | 70 | 15 | 0.7 |
| P07a | fondo (muslos paralelos) | 40 | -5 | 145 | 130 | 110 | 20 | 0.7 |
| P07b | arriba (goblet; #36) | 10 | 25 | 145 | 10 | 0 | 0 | 1 |
| P07b | fondo | 40 | 25 | 145 | 130 | 110 | 20 | 1 |
| P07c | arriba (prensa; #39) | -35 | — | — | 95 | 5 | 0 | 1 |
| P07c | abajo | -35 | — | — | 130 | 60 | 0 | 1 |

En P07a el codo se dibuja plegado hacia atrás (rig: sentido −1): es la proyección del húmero rotado hacia fuera con la barra en la espalda; el valor tridimensional real ronda 110 a 130°. Variantes: sentadilla en Smith (#37) con el tronco 10° más vertical y los pies 6 u adelantados; hack (#40) con respaldo a 20° (tronco -20), cadera 20 a 110 y rodilla 5 a 100.

| fase | de a | ms | intensidad |
|---|---|---|---|
| Bajada (1) | arriba a mitad | 1000 | 0,5 a 0,75 |
| Bajada (2) | mitad a fondo | 900 | 0,75 a 1 |
| Pausa abajo | fondo | 400 | 1 |
| Subida (1) | fondo a mitad | 700 | 1 a 0,9 |
| Subida (2) | mitad a arriba | 700 | 0,9 a 0,6 |
| Pausa arriba | arriba | 700 | 0,5 |

- Se mueven: cadera, rodilla y tobillo; el tronco se inclina de 10° a 40°. Los pies no se despegan del suelo (el tobillo está anclado). La barra queda sobre el centro del pie ±6 u.
- Errores a evitar: rodillas hacia dentro (se ve de frente: en vista lateral no se sugiere); talones levantados (tobillo anclado al suelo); espalda que se redondea al final («guiño de cadera»: el tronco no cambia de curva); inclinar el tronco más de 45°; mirar al suelo (la cabeza se mantiene a 15° respecto de la vertical).
- Texto accesible: «Animación de sentadilla con barra, vista lateral: la persona de pie, con la barra sobre la espalda alta, baja flexionando rodillas y caderas hasta dejar los muslos paralelos al suelo y vuelve a subir. Se ilumina el cuádriceps; ayudan los glúteos y la zona lumbar.»

### P08 · Zancada (`zancada`)

Vista lateral. Cubre #38, #45 y #46. Principal: cuádriceps; secundarios: glúteos, aductores, glúteo medio (`glute-medius`). Por dibujar. Pierna cercana = delantera; la lejana (trasera) lleva sus propios ángulos.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P08a | arriba, pierna delantera (#45, #46) | 5 | 5 | 5 | 20 | 20 | 5 | 1 |
| P08a | abajo, pierna delantera | 5 | 5 | 5 | 85 | 95 | 15 | 1 |

Pierna trasera: arriba cadera -25, rodilla 25, tobillo 5 (punta en el suelo); abajo cadera -5, rodilla 95, tobillo 20 (la rodilla casi toca el suelo). Búlgara (#38): pierna trasera con el empeine en el banco, cadera -20 y rodilla 85 arriba, cadera -10 y rodilla 100 abajo. Caminando (#46): el mismo ciclo y el cuerpo avanza 36 u hacia delante al subir (la pierna trasera pasa a ser delantera): se anima en dos pasos.

| fase | de a | ms | intensidad |
|---|---|---|---|
| Bajada | arriba a abajo | 1700 | 0,5 a 1 |
| Pausa abajo | abajo | 300 | 1 |
| Subida | abajo a arriba | 1600 | 1 a 0,6 |
| Pausa arriba | arriba | 800 | 0,5 |

- Se mueven: cadera y rodilla de las dos piernas; el tronco queda erguido (5°).
- Errores a evitar: tronco inclinado hacia delante; paso demasiado corto (la rodilla delantera sobrepasaría el pie: tobillo ≤ 20°); rodilla trasera golpeando el suelo (queda a 3 u); caída de la cadera hacia un lado (se ve de frente).
- Texto accesible: «Animación de zancada, vista lateral: la persona da un paso largo, baja doblando ambas rodillas hasta que la de atrás casi toca el suelo y sube empujando con la pierna delantera. Se ilumina el cuádriceps; ayudan los glúteos y la cara interna del muslo.»

### P09 · Puente de cadera (`puente-cadera`)

Vista lateral. Cubre #47 y #48. Principal: glúteos (`glutes`, `glute-medius`); secundario: isquiotibiales (`hamstrings`). Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P09a | abajo (espalda alta en el banco; #47) | -50 | 30 | 20 | 55 | 105 | 0 | 1 |
| P09a | arriba (cadera extendida) | -100 | 30 | 20 | -10 | 90 | 0 | 1 |
| P09b | abajo (en el suelo; #48) | -88 | — | — | 60 | 145 | -3 | 1 |
| P09b | arriba | -112 | — | — | -7 | 105 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Subida | abajo a arriba | 1300 | 0,6 a 1 |
| Pausa arriba (apretar glúteos) | arriba | 700 | 1 |
| Bajada | arriba a abajo | 1700 | 1 a 0,5 |
| Pausa abajo | abajo | 700 | 0,5 |

- Se mueven: cadera (la extensión) y, por la geometría, el tronco; las rodillas casi no cambian.
- Errores a evitar: hiperextender la zona lumbar arriba (la cadera llega a -10° como máximo); empujar con la punta del pie (pie plano); rodillas hacia dentro; mirar hacia el techo (cabeza neutra).
- Texto accesible: «Animación de puente de cadera, vista lateral: la persona, con la espalda apoyada y los pies en el suelo, eleva la cadera hasta alinear hombros, caderas y rodillas, aprieta y baja. Se ilumina el glúteo; ayuda la parte posterior del muslo.»

### P10 · Flexión de codo, curl (`curl-biceps`)

Vista lateral. Cubre #26, #27, #28, #29 y #30. Principal: bíceps (`biceps`; en #28 martillo, braquial `brachialis`); secundarios: braquial, braquiorradial (`brachioradialis`), antebrazo (`forearm-front`). **Dibujado: SVG y datos** (`ejemplos/curl-*.svg`, clave `curl`).

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P10a | abajo (#26, #27, #28, #30) | 0 | 5 | 5 | 0 | 0 | 0 | 1 |
| P10a | a mitad | 0 | 8 | 85 | 0 | 0 | 0 | 1 |
| P10a | arriba (contraído) | 0 | 12 | 140 | 0 | 0 | 0 | 1 |
| P10b | abajo (predicador; #29) | 0 | 40 | 10 | 0 | 0 | 0 | 1 |
| P10b | arriba | 0 | 40 | 135 | 0 | 0 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Subida (1) | abajo a mitad | 700 | 0,5 a 0,85 |
| Subida (2) | mitad a arriba | 700 | 0,85 a 1 |
| Pausa arriba | arriba | 500 | 1 |
| Bajada | arriba a abajo | 1900 | 1 a 0,5 |
| Pausa abajo | abajo | 600 | 0,5 |

Barra (#26) y polea (#30): la barra o el asa recta en las manos, mismo ciclo. Martillo (#28): agarre neutro, indistinguible de lado: el título lo dice, el dibujo no cambia.

- Se mueve solo el codo (y 7° el hombro hacia delante arriba). Tronco, caderas y rodillas quietos.
- Errores a evitar: balancear el torso (tronco 0 en todas las poses); codos que se adelantan (el hombro no pasa de 12°); muñeca doblada; no extender del todo abajo (codo 5°).
- Texto accesible: «Animación de curl de bíceps con mancuernas, vista lateral: la persona, de pie, con los codos pegados al cuerpo, sube las mancuernas doblando los codos hasta los hombros y las baja con control. Se ilumina el bíceps; ayudan el braquial y el antebrazo.»

### P11 · Extensión de codo (`extension-triceps`)

Vista lateral. Cubre #31, #32 y #33. Principal: tríceps (`triceps`); sin secundarios en los datos. Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P11a | arriba (press francés; #31) | -90 | 90 | 5 | -10 | 90 | 10 | 1 |
| P11a | abajo (barra cerca de la frente) | -90 | 80 | 110 | -10 | 90 | 10 | 1 |
| P11b | arriba (codos flexionados; #32) | 5 | 5 | 90 | 0 | 0 | 0 | 1 |
| P11b | abajo (brazos estirados) | 5 | 5 | 5 | 0 | 0 | 0 | 1 |
| P11c | abajo (detrás de la cabeza; #33) | 0 | 170 | 140 | 0 | 0 | 0 | 1 |
| P11c | arriba (brazo estirado) | 0 | 170 | 5 | 0 | 0 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Extensión | flexionado a estirado | 1300 | 0,6 a 1 |
| Pausa estirado | estirado | 500 | 1 |
| Vuelta | estirado a flexionado | 2100 | 1 a 0,5 |
| Pausa flexionado | flexionado | 500 | 0,5 |

- Se mueve solo el codo; el húmero queda fijo (hombro constante en cada variante).
- Errores a evitar: codos que se abren o suben; hombros que ayudan; arquear la espalda; bajar la barra a la cara en vez de a la frente (press francés: el antebrazo termina a 10° de la vertical, no a 0).
- Texto accesible: «Animación de extensión de tríceps, vista lateral: con el brazo fijo, la persona estira el codo para subir el peso y lo dobla de nuevo con control. Se ilumina el tríceps.»

### P12 · Hombro y trapecio de aislamiento (`aislamiento-hombro`)

Seis variantes en dos vistas. Cubre #22, #23, #6, #7, #24, #25 y #18. Por dibujar; la vista frontal necesita además el dibujo frontal del rig (ver [figura.md](figura.md)).

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P12a | abajo (elevación lateral; #22; vista frontal, hombro = Ab) | 0 | 10 | 15 | 0 | 0 | — | 1 |
| P12a | arriba | 0 | 90 | 15 | 0 | 0 | — | 1 |
| P12b | abajo (elevación frontal; #23; vista lateral) | 0 | 5 | 10 | 0 | 0 | 0 | 1 |
| P12b | arriba | 0 | 90 | 10 | 0 | 0 | 0 | 1 |
| P12c | cerrado (aperturas; #6, #7; vista frontal, hombro = aducción horizontal) | 0 | 10 | 20 | 0 | 0 | — | 1 |
| P12c | abierto | 0 | 85 | 20 | 0 | 0 | — | 1 |
| P12d | inicio (apertura inversa; #25; vista frontal) | 0 | 10 | 20 | 0 | 0 | — | 1 |
| P12d | final | 0 | 85 | 20 | 0 | 0 | — | 1 |
| P12e | inicio (jalón a la cara; #24; vista lateral) | 0 | 90 | 5 | 0 | 0 | 0 | 1 |
| P12e | final (codos altos) | 0 | 70 | 100 | 0 | 0 | 0 | 0.7 |
| P12f | abajo (encogimiento; #18; vista lateral) | 0 | 0 | 5 | 0 | 0 | 0 | 1 |
| P12f | arriba (hombros 3 u más altos) | 0 | 0 | 5 | 0 | 0 | 0 | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Subida o cierre | inicio a final | 1500 | 0,6 a 1 |
| Pausa | final | 500 | 1 |
| Vuelta | final a inicio | 2000 | 1 a 0,5 |
| Pausa | inicio | 400 | 0,5 |

- P12f no cambia ningún ángulo: es un desplazamiento vertical del hombro (3 u, elevación escapular). **El rig actual no tiene ese parámetro** (`esc`): hay que añadirlo antes de dibujarlo.
- Primarios: P12a deltoides lateral (`deltoid-side`), P12b deltoides anterior, P12c pectoral, P12d y P12e deltoides posterior (`deltoid-rear`), P12f trapecio (`trapezius-upper`). Secundarios según los datos del núcleo (trapecio, manguito rotador, pectoral superior, antebrazo).
- Errores a evitar: subir el peso con impulso del tronco (tronco 0); codos por encima de la muñeca en la lateral (el codo conserva 15°); hombros hacia las orejas en P12a; en el jalón a la cara, codos por debajo de las manos.
- Textos accesibles: uno por variante con la forma «Animación de {ejercicio}, vista {lateral o frontal}: la persona {sube/abre/junta/tira} {los pesos} hasta {posición final} y vuelve con control. Se ilumina {músculo}».

### P13 · Aislamiento de pierna en máquina (`aislamiento-pierna`)

Cinco variantes. Cubre #41, #42, #43, #49, #50 y #51. Por dibujar; #51 usa la vista frontal.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P13a | abajo (extensión de cuádriceps sentado; #41) | -10 | — | — | 80 | 95 | — | 1 |
| P13a | arriba | -10 | — | — | 80 | 5 | — | 1 |
| P13b | extendido (curl femoral tumbado; #42) | 90 | 170 | 5 | 0 | 5 | — | 1 |
| P13b | flexionado | 90 | 170 | 5 | 0 | 100 | — | 1 |
| P13c | extendido (curl femoral sentado; #43) | -10 | — | — | 80 | 5 | — | 1 |
| P13c | flexionado | -10 | — | — | 80 | 100 | — | 1 |
| P13d | abajo (pantorrilla de pie #49 o sentado #50) | 0 | — | — | 0 | 0 | 15 | 1 |
| P13d | arriba (de puntillas) | 0 | — | — | 0 | 0 | -40 | 1 |
| P13e | cerrado (abducción de cadera en máquina; #51; vista frontal, cadera = abducción) | 0 | — | — | 5 | 0 | — | 1 |
| P13e | abierto | 0 | — | — | 40 | 0 | — | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Contracción | inicio a final | 1400 | 0,6 a 1 |
| Pausa contraído | final | 500 | 1 |
| Vuelta | final a inicio | 2100 | 1 a 0,5 |
| Pausa | inicio | 400 | 0,5 |

- Se mueve una sola articulación (rodilla, tobillo o cadera); el resto de la figura va fija sobre el asiento (anclaje en la cadera).
- Primarios: P13a cuádriceps; P13b y P13c isquiotibiales (`hamstrings`); P13d pantorrilla (`calves`) o sóleo (`soleus`) según #49 o #50; P13e glúteo medio (`glute-medius`).
- Errores a evitar: despegar la cadera del asiento; balanceo; no completar el recorrido; en la pantorrilla, rodillas dobladas en #49 y estiradas en #50 (rodilla 90 y fija); abducción por encima de 45°.
- Textos accesibles: «Animación de {ejercicio}, vista lateral (o frontal en la abducción): la persona, sentada o tumbada en la máquina, mueve solo {la rodilla, el tobillo, la cadera} hasta {posición} y vuelve con control. Se ilumina {músculo}».

### P14 · Core (`core`)

Cuatro variantes. Cubre #54, #55, #56 y #57. Principal: recto abdominal (`abs-upper`, `abs-lower`), recto abdominal inferior en #56 (`abs-lower`), oblicuos en #57 (`obliques`); secundarios: oblicuos, psoas (`hip-front`), antebrazo. Por dibujar.

| id | pose | tronco | hombro | codo | cadera | rodilla | tobillo | ρ |
|---|---|---|---|---|---|---|---|---|
| P14a | abajo (abdominal en el suelo; #54) | -90 | 135 | 120 | 25 | 115 | 0 | 1 |
| P14a | arriba (hombros despegados) | -65 | 135 | 120 | 50 | 115 | 0 | 1 |
| P14b | abajo (en polea, de rodillas; #55) | 10 | 150 | 130 | 10 | 90 | — | 1 |
| P14b | arriba (tronco flexionado) | 50 | 150 | 130 | 50 | 90 | — | 1 |
| P14c | abajo (colgado; #56) | -5 | 175 | 5 | -5 | 5 | — | 1 |
| P14c | arriba (piernas a la horizontal) | -5 | 175 | 5 | 85 | 5 | — | 1 |
| P14d | abierto (giro ruso; #57) | -35 | — | — | 70 | 60 | — | 1 |
| P14d | giro | -35 | — | — | 70 | 60 | — | 1 |

| fase | de a | ms | intensidad |
|---|---|---|---|
| Contracción | abajo a arriba | 1300 | 0,6 a 1 |
| Pausa contraído | arriba | 500 | 1 |
| Vuelta | arriba a abajo | 2000 | 1 a 0,5 |
| Pausa | abajo | 600 | 0,5 |

- P14d (giro ruso) es una rotación del tronco sobre su eje vertical: no se puede mostrar de lado. **Dibujo pendiente**: vista frontal con los brazos desplazándose de lado a lado; hasta entonces #57 queda como «sin animación».
- En P14a y P14b la flexión de columna se aproxima con inclinación del tronco y cabeza (cabeza 25° y 30°): el rig tiene un solo segmento de tronco.
- Errores a evitar: tirar del cuello con las manos (los codos quedan abiertos y la cabeza alineada); impulso de las piernas en el colgado (rodillas 5° fijas); arquear la espalda; llevar la cadera atrás en el abdominal en polea.
- Texto accesible: «Animación de {ejercicio}, vista lateral: la persona contrae el abdomen para {levantar los hombros, encorvar el tronco, subir las piernas} y baja con control. Se ilumina el abdomen».

## 3. Ejercicio a patrón (los 60 del núcleo)

«Fuera» = fuera de alcance (cardio). Los números son los de la [revisión sugerida del núcleo](../../requisitos/ficha-visual-datos.md).

| # | nombre_en | patrón | variante |
|---|---|---|---|
| 1 | Barbell bench press | P01 | a |
| 2 | Incline barbell bench press | P01 | b |
| 3 | Dumbbell bench press | P01 | a (mancuernas) |
| 4 | Incline dumbbell press | P01 | b (mancuernas) |
| 5 | Machine chest press | P01 | c |
| 6 | Dumbbell fly | P12 | c |
| 7 | Cable fly | P12 | c |
| 8 | Push-up | P03 | a |
| 9 | Pull-up | P04 | a |
| 10 | Chin-up | P04 | a (supina) |
| 11 | Lat pulldown | P04 | b |
| 12 | Barbell row | P05 | a |
| 13 | One-arm dumbbell row | P05 | a (una mano) |
| 14 | Seated cable row | P05 | b |
| 15 | T-bar row | P05 | a (T-bar) |
| 16 | Conventional deadlift | P06 | a |
| 17 | Back extension | P06 | d |
| 18 | Barbell shrug | P12 | f |
| 19 | Barbell overhead press | P02 | a |
| 20 | Dumbbell shoulder press | P02 | a o b |
| 21 | Machine shoulder press | P02 | b |
| 22 | Dumbbell lateral raise | P12 | a |
| 23 | Dumbbell front raise | P12 | b |
| 24 | Face pull | P12 | e |
| 25 | Reverse pec deck | P12 | d |
| 26 | Barbell curl | P10 | a (barra) |
| 27 | Dumbbell curl | P10 | a |
| 28 | Hammer curl | P10 | a (martillo) |
| 29 | Preacher curl | P10 | b |
| 30 | Cable curl | P10 | a (polea) |
| 31 | Skull crusher | P11 | a |
| 32 | Cable rope pushdown | P11 | b |
| 33 | Overhead dumbbell triceps extension | P11 | c |
| 34 | Close-grip bench press | P01 | d |
| 35 | Barbell back squat | P07 | a |
| 36 | Goblet squat | P07 | b |
| 37 | Smith machine squat | P07 | a (Smith) |
| 38 | Bulgarian split squat | P08 | a (búlgara) |
| 39 | Leg press | P07 | c |
| 40 | Hack squat | P07 | c (hack) |
| 41 | Leg extension | P13 | a |
| 42 | Lying leg curl | P13 | b |
| 43 | Seated leg curl | P13 | c |
| 44 | Romanian deadlift | P06 | b |
| 45 | Dumbbell lunge | P08 | a |
| 46 | Walking lunge | P08 | a (caminando) |
| 47 | Barbell hip thrust | P09 | a |
| 48 | Glute bridge | P09 | b |
| 49 | Standing calf raise | P13 | d |
| 50 | Seated calf raise | P13 | d (sentado) |
| 51 | Machine hip abduction | P13 | e |
| 52 | Plank | P03 | b |
| 53 | Side plank | P03 | frontal estática |
| 54 | Crunch | P14 | a |
| 55 | Cable crunch | P14 | b |
| 56 | Hanging leg raise | P14 | c |
| 57 | Russian twist | P14 | d (pendiente) |
| 58 | Kettlebell swing | P06 | c |
| 59 | Treadmill run | fuera | cardio |
| 60 | Stationary bike | fuera | cardio |

Resumen: 58 de 60 con patrón; 14 patrones; de ellos 3 dibujados (P01, P07, P10), 11 por dibujar. Dos ejercicios (#53 y #57) dependen de dibujos que el rig lateral no cubre.

## 4. Patrones previstos después (hasta ~28)

Se priorizan por ejercicios del catálogo de 285 que hoy no tienen patrón. Cada uno comparte rig y equipo con uno de la fase 1.

| # | Patrón previsto | Para qué ejercicios | Base |
|---|---|---|---|
| P15 | Fondos en paralelas y banco | Chest dip, Triceps dip, Machine dip, Bench dip, Ring dip | P03 |
| P16 | Press declinado | Decline barbell bench press, Decline dumbbell press | P01 (tronco +15) |
| P17 | Aperturas en cruce de poleas | High-to-low y Low-to-high cable crossover, Pec deck fly | P12c |
| P18 | Pullover | Dumbbell pullover, Cable pullover, Straight-arm pulldown | P04 |
| P19 | Remo invertido y en anillas | Inverted row, Ring row, Banded row | P05 |
| P20 | Buenos días y bisagra con banda | Good morning, Banded good morning, Reverse hyperextension | P06 |
| P21 | Zancadas laterales y step-up | Lateral lunge, Reverse lunge, Step-up, Slider lunge | P08 |
| P22 | Patada de glúteo y abducción en polea | Cable glute kickback, Donkey kick, Cable hip abduction, Banded lateral walk | P13e |
| P23 | Curl nórdico y deslizador | Nordic hamstring curl, Slider leg curl, Stability ball leg curl | P13b |
| P24 | Rotación externa de hombro | Dumbbell external rotation, Cable external rotation, Band pull-apart, Y raise | P12 |
| P25 | Levantamientos olímpicos y potencia | Power clean, Snatch, Clean and jerk, Push press, Thruster | P06 + P02 |
| P26 | Cargas y arrastres | Farmer's walk, Sled push, Sled pull, Bear crawl | marcha con carga |
| P27 | Core anti-rotación y rueda | Pallof press, Ab wheel rollout, Cable wood chop, Dead bug, Bird dog | P03 |
| P28 | Muñeca y antebrazo | Wrist curl, Reverse wrist curl, Reverse curl | P10 |

El orden lo decide el uso real (qué ejercicios hace la gente) y el esfuerzo de dibujo; no se redactan hasta cerrar la fase 1.

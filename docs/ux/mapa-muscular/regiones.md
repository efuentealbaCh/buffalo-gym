# Regiones del mapa muscular

- Estado: propuesta de `ux` (paso 5 de la ficha visual), para ✅arquitectura donde toque. Requisitos: [ficha visual](../../requisitos/ficha-visual-ejercicios.md) (D-FV-01, D-FV-08, CA-87 a CA-92, NF-24).
- Fecha: 2026-12-12
- Dibujos: [mapa-frontal.svg](mapa-frontal.svg) y [mapa-posterior.svg](mapa-posterior.svg). Procedencia: [PROCEDENCIA.md](PROCEDENCIA.md). Diseño de la ficha: [ficha.md](ficha.md).
- Fuente de verdad de los códigos: `packages/shared/src/taxonomy.ts` (34 códigos en `MUSCLES`). Esta tabla es el dato que `frontend` debe volcar a código (`muscle-regions`) y probar (CA-91, NF-24). La comprobación `node docs/ux/verificacion/mapa.mjs` ya cruza esta tabla con la taxonomía y con los ids de los SVG.

## Regiones dibujadas

Cada región es un grupo `<g data-region="<id>">` con la mitad izquierda dibujada y la derecha como espejo; un resaltado marca siempre los dos lados. Los ids son estables (no se renombran sin versionar la tabla).

| Vista | Ids (16 frontal, 14 posterior) |
|---|---|
| Frontal | `trapezius-upper`, `deltoid-front`, `deltoid-side`, `pectoral-upper`, `pectoral-lower`, `biceps`, `brachialis`, `brachioradialis`, `forearm-front`, `abs-upper`, `abs-lower`, `obliques`, `hip-front`, `adductors`, `quadriceps`, `tibialis` |
| Posterior | `trapezius-upper`, `trapezius-mid`, `deltoid-side`, `deltoid-rear`, `scapular-zone`, `triceps`, `forearm-back`, `lats`, `lower-back`, `glute-medius`, `glutes`, `hamstrings`, `calves`, `soleus` |

`trapezius-upper` y `deltoid-side` existen en las dos vistas: un músculo que se ve por ambas caras se resalta en las dos (CA-87).

## Tabla código a región

Columnas: código de `taxonomy.ts`, etiqueta (la de la taxonomía, una sola fuente), regiones de la vista frontal, regiones de la vista posterior, tipo y nota. «—» = ninguna en esa vista.

Tipos:
- `directo`: el músculo se ve en la superficie; la región es la suya.
- `profundo`: el músculo no se ve; se resalta la zona visible más cercana y la leyenda lo avisa (CA-88).
- `no dibujable`: no hay región; el mapa no resalta nada por este código y se usa el texto (CA-89).
- `cuerpo completo`: todas las regiones de ambas vistas (D-FV-08).

| Código | Etiqueta | Frontal | Posterior | Tipo | Nota |
|---|---|---|---|---|---|
| `pectorals` | Pectoral | `pectoral-upper`, `pectoral-lower` | — | directo | Las dos mitades del pectoral |
| `upper_pectorals` | Pectoral superior | `pectoral-upper` | — | directo | |
| `lower_pectorals` | Pectoral inferior | `pectoral-lower` | — | directo | |
| `lats` | Dorsal ancho | — | `lats` | directo | Solo se ve por atrás |
| `traps` | Trapecio | `trapezius-upper` | `trapezius-upper`, `trapezius-mid` | directo | Por delante solo se ve la parte alta, junto al cuello |
| `mid_traps` | Trapecio medio | — | `trapezius-mid` | directo | |
| `spinal_erectors` | Erectores | — | `lower-back` | directo | Solo la zona lumbar; los erectores de la espalda alta no se dibujan aparte para no inventar un límite |
| `thoracic_spine` | Columna torácica (movilidad) | — | — | no dibujable | Es una articulación y su movilidad, no un músculo con región propia; resaltar la espalda sería impreciso |
| `deltoids` | Deltoides | `deltoid-front`, `deltoid-side` | `deltoid-side`, `deltoid-rear` | directo | Las tres cabezas |
| `front_delts` | Deltoides anterior | `deltoid-front` | — | directo | |
| `side_delts` | Deltoides lateral | `deltoid-side` | `deltoid-side` | directo | Se ve en ambas vistas |
| `rear_delts` | Deltoides posterior | — | `deltoid-rear` | directo | |
| `rotator_cuff` | Manguito rotador | — | `scapular-zone` | profundo | Está bajo el deltoides y la escápula; se marca la zona de la escápula. El subescapular (cara interna) no tiene zona visible |
| `biceps` | Bíceps | `biceps` | — | directo | |
| `triceps` | Tríceps | — | `triceps` | directo | |
| `brachialis` | Braquial | `brachialis` | — | profundo | Va bajo el bíceps; se marca la parte baja del brazo, sobre el codo |
| `brachioradialis` | Braquiorradial | `brachioradialis` | — | directo | Parte alta y externa del antebrazo |
| `forearms` | Antebrazo | `forearm-front`, `brachioradialis` | `forearm-back` | directo | Incluye el braquiorradial por delante |
| `quadriceps` | Cuádriceps | `quadriceps` | — | directo | |
| `hamstrings` | Isquiotibiales | — | `hamstrings` | directo | Solo se ve por atrás |
| `glutes` | Glúteos | — | `glutes`, `glute-medius` | directo | Glúteo mayor y medio |
| `glute_medius` | Glúteo medio | — | `glute-medius` | directo | Parte alta y externa del glúteo |
| `adductors` | Aductores | `adductors` | — | directo | Cara interna del muslo |
| `hip_flexors` | Flexores de cadera (psoas) | `hip-front` | — | profundo | El psoas es interno; se marca el pliegue de la cadera, donde termina |
| `calves` | Pantorrillas | — | `calves` | directo | Gastrocnemio. El sóleo tiene su propia región (código `soleus`) |
| `soleus` | Sóleo | — | `soleus` | profundo | Está bajo el gastrocnemio; se marca la parte baja de la pantorrilla |
| `tibialis_anterior` | Tibial anterior | `tibialis` | — | directo | Canilla, por delante |
| `ankle` | Tobillo (movilidad) | — | — | no dibujable | Es una articulación y su movilidad, no un músculo; los músculos de la zona ya tienen sus códigos |
| `rectus_abdominis` | Recto abdominal | `abs-upper`, `abs-lower` | — | directo | |
| `lower_abs` | Recto abdominal inferior | `abs-lower` | — | directo | |
| `obliques` | Oblicuos | `obliques` | — | directo | |
| `core` | Core | `abs-upper`, `abs-lower`, `obliques` | `lower-back` | directo | D-FV-08: abdomen, oblicuos y zona lumbar. Profundo en parte (transverso), pero las tres zonas son visibles |
| `full_body` | Cuerpo completo | todas | todas | cuerpo completo | Toda la figura: las 16 regiones frontales y las 14 posteriores |
| `cardiovascular` | Sistema cardiovascular | — | — | no dibujable | Es un sistema, no un músculo con región; no se resalta nada y se muestra el texto del grupo |

Resumen: 34 códigos = 26 `directo`, 4 `profundo` (`rotator_cuff`, `brachialis`, `hip_flexors`, `soleus`), 1 `cuerpo completo` y 3 `no dibujable` (`thoracic_spine`, `ankle`, `cardiovascular`). La comprobación `mapa.mjs` imprime el conteo.

## Reglas de resaltado (para `frontend`)

1. Cada región tiene `data-state`: ausente (sin resaltar), `primary` o `secondary`. Lo fija el componente a partir del principal y los secundarios del ejercicio.
2. Si una región recibe los dos estados (por ejemplo `forearms` principal y `brachioradialis` secundario), gana `primary`.
3. Un secundario cuyo código es `no dibujable` no marca nada; se nombra en la lista de texto (ver [ficha.md](ficha.md)).
4. Principal `core`: las cuatro regiones en `primary`. Principal `full_body`: todas en `primary`. Un secundario `core` o `full_body` pone sus regiones en `secondary`.
5. Si la unión de regiones de un ejercicio es vacía (principal no dibujable y sin secundarios dibujables), no se muestran las figuras: se muestra el texto de «no dibujable».
6. Un código sin fila en esta tabla se trata como `no dibujable` y no rompe la ficha; la prueba CA-91 debe fallar en la compilación, no en el teléfono.
7. Nunca se resalta una región que no figure en la fila del código. Si dudas, no resaltes.

## Qué no dice el mapa

- No mide intensidad ni volumen: un resaltado solo dice «trabaja» (principal) o «ayuda» (secundario).
- Las figuras son estilizadas y no son una lámina anatómica; los límites entre músculos vecinos son aproximados.
- Los músculos profundos se marcan en la zona visible más cercana y la leyenda lo avisa; la lista de texto siempre usa el nombre real.

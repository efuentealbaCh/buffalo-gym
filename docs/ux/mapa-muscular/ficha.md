# Diseño de la ficha visual del ejercicio

- Estado: propuesta de `ux` (paso 5). ✅requisitos dado por el usuario el 2026-12-12; ✅arquitectura **no** dada: lo que toca datos (consejos, secundarios) es tentativo hasta entonces.
- Fecha: 2026-12-12
- Parte de: [requisitos de la ficha visual](../../requisitos/ficha-visual-ejercicios.md) (HU-22 a HU-29, CA-86 a CA-104, CA-108, NF-17 a NF-20), [sistema de diseño Brasa](../sistema-diseno.md), la ficha actual `apps/web/src/features/catalog/ExerciseDetailPage.tsx` y la [tabla de regiones](regiones.md).
- Sin referencias externas. Sin vista previa renderizada: el entorno de este paso no tenía Bash ni navegador (ver [PROCEDENCIA.md](PROCEDENCIA.md)).

## 1. Orden de la ficha (de arriba abajo)

Se conserva lo que ya existe y se cambian dos cosas: el mapa reemplaza a la ilustración genérica grande (D-FV-07, CA-104) y aparecen los consejos.

1. Barra superior: volver, nombre, favorito (sin cambios).
2. **Músculos que trabaja** (nuevo): leyenda, dos vistas del mapa y lista de texto.
3. Etiquetas de equipamiento y tipo de registro (sin cambios; las etiquetas de músculos salen de aquí porque pasan a la lista de texto).
4. Botón principal «Agregar a una rutina» (sin cambios: una acción principal por pantalla).
5. **Consejos de técnica** (nuevo): 4 bloques y el aviso fijo.
6. Nota y alias propios (sin cambios).
7. Historial (sin cambios).
8. Créditos de la fuente (sin cambios).

Los ejercicios propios llevan 1 a 4 y 6 a 7, sin consejos (CA-108).

## 2. Wireframe (390 px)

```
┌────────────────────────────────────┐
│ <-   BARBELL BENCH PRESS        *  │  barra superior
├────────────────────────────────────┤
│ MÚSCULOS QUE TRABAJA               │  h2 (Título S)
│ [####] Principal   [////] Secundario│  leyenda: relleno sólido y trama
│ ┌──────────────┐ ┌──────────────┐  │
│ │ Vista frontal│ │Vista posterior│ │  h3 de cada vista
│ │    (O)       │ │     (O)      │  │
│ │   /|##|\     │ │    /|  |\    │  │  principal = relleno sólido
│ │    |//|      │ │     |  |     │  │  secundario = trama + borde punteado
│ │    /  \      │ │     /  \     │  │
│ └──────────────┘ └──────────────┘  │
│ Principal                          │  lista de texto (dl)
│   Pectoral                         │
│ Secundarios                        │
│   Deltoides anterior, Tríceps      │
│ aviso de músculo profundo (si hay) │
├────────────────────────────────────┤
│ [Barra] [Banco] [Peso y reps]      │  etiquetas
│ [      Agregar a una rutina      ] │  botón principal
├────────────────────────────────────┤
│ CONSEJOS DE TÉCNICA                │  h2
│ Posición inicial   (h3 + texto)    │
│ Ejecución          (h3 + texto)    │
│ Errores comunes    (h3 + texto)    │
│ Respiración        (h3 + texto)    │
│ (i) Aviso fijo: orientativo...     │
├────────────────────────────────────┤
│ Nota y alias · Historial · Créditos│  como hoy
└────────────────────────────────────┘
```

## 3. El mapa

### Composición

- Tarjeta `surface` (relleno 16, radio `--r-l`). Dentro, en este orden: leyenda, las dos vistas, lista de texto.
- Las dos vistas van en una fila que se envuelve: cada una `flex: 1 1 140px`, ancho máximo 200 px, centradas. A 390 px quedan lado a lado (≈ 165 px cada una). Con 360 px o con zoom al 200 % (≈ 180 px de ancho útil) se apilan una sobre otra, sin desplazamiento horizontal (CA-95).
- Cada vista tiene su título visible `h3` («Vista frontal», «Vista posterior», CA-86) en Leyenda (13 px) por encima del dibujo. El SVG escala con `width: 100%; height: auto` (relación 1:2).
- Una vista sin ninguna región resaltada (por ejemplo la posterior en un press de banca) se ve igual, con una línea bajo el dibujo: «Sin músculos resaltados en esta vista». Así no parece un error ni una figura rota.

### Cómo se distingue principal de secundario (CA-94, NF-19)

| Estado | Relleno | Borde | Rasgo no cromático |
|---|---|---|---|
| Sin resaltar | `--mm-base` (= `raised`) | `--mm-line` continuo, 1 | ninguno |
| Principal | Sólido `--mm-primary` (brasa) | `--mm-line` continuo, 1 | **Relleno sólido** |
| Secundario | Trama diagonal a 45 grados (rayas de 2,4 sobre período 6) de `--mm-secondary` sobre `--mm-base` | `--mm-secondary` **discontinuo** (4 y 2), 1,6 | **Trama y borde discontinuo** |

En escala de grises o con daltonismo, sólido contra trama sigue siendo distinto: no se apoya en el matiz. La leyenda repite exactamente los dos muestrarios (misma trama y mismo borde), de 28 × 16 px, con el texto al lado; la leyenda nunca es solo color. Si el ejercicio no tiene secundarios, la leyenda solo muestra «Principal» (CA-90).

### Tokens del mapa

El componente define cuatro variables en el tema; los SVG las leen con `var(--mm-…)` y traen el mismo color como respaldo (también para verlos sueltos, con `prefers-color-scheme`).

| Variable | Token de la app | Oscuro | Claro | Uso |
|---|---|---|---|---|
| `--mm-line` | `--border` | `#8A7A6E` | `#857568` | Contorno de la figura y bordes entre regiones |
| `--mm-base` | `--raised` | `#362B25` | `#EDE5D8` | Figura y regiones sin resaltar; fondo de la trama |
| `--mm-primary` | `--primary` | `#F26A21` | `#A63D0F` | Región principal |
| `--mm-secondary` | `--accent-text` | `#E9C9A0` | `#A63D0F` | Trama y borde de la región secundaria |

Contraste exigido: 3:1 (WCAG 1.4.11) del contorno y de las regiones resaltadas contra el fondo, en claro y oscuro. Cifras de [sistema-diseno.md §2.1](../sistema-diseno.md) (calculadas a mano; las confirma `node docs/ux/verificacion/contraste.mjs`, que ahora incluye el mapa):

| Par | Oscuro | Claro |
|---|---|---|
| Contorno / `surface` · `bg` · `raised` | 3,82 · 4,42 · 3,33 | 4,43 · 3,93 · 3,54 |
| Principal / `surface` · `bg` · `raised` | 5,14 · 5,95 · 4,48 | 6,37 · 5,66 · 5,10 |
| Secundario (trama y borde) / `surface` · `bg` · `raised` | 9,99 · 11,56 · 8,71 | 6,37 · 5,66 · 5,10 |

Notas: la región sin resaltar contra `surface` queda a 1,1 a 1,3 (a propósito: no transmite información); lo que se lee es el contorno, que cumple 3:1. En claro principal y secundario comparten matiz; los separa la trama, no el color. Un modo de contraste forzado (`forced-colors`) está resuelto en los SVG (Highlight para los resaltes). El resultado visual real lo verifica `accesibilidad`.

### Tipografía y táctil

El mapa no es interactivo (fuera de alcance: «mapa interactivo»), así que no hay objetivos táctiles nuevos. La leyenda y los títulos usan Leyenda 13 px o más; los valores de la lista, Cuerpo 16 px. Todo escala con el tamaño de texto del sistema.

## 4. Lista de texto (HU-23, CA-93)

- Es la fuente accesible del mapa: `dl` con `dt` «Principal» y «Secundarios»; los `dd` usan las etiquetas de `taxonomy.ts` (una sola fuente de verdad, NF-20). Es visible para todos.
- Lector de pantalla: los dos SVG van con `aria-hidden="true"` (ya lo traen) para que no se lean en fragmentos ni como imagen sin nombre; el bloque se encabeza con `h2` y el ejercicio se nombra en el título de la página, así que se escucha una vez «Principal: …; Secundarios: …». Alternativa que `accesibilidad` puede preferir: contenedor `role="img"` con nombre completo («Mapa muscular de {nombre}. Principal: …») y la lista visible marcada solo como presentación; hay que elegir una sola para no leer el dato dos veces.
- Cada término poco conocido lleva una aclaración corta en Pequeño 14 px, `--muted`, bajo el valor (NF-20): psoas, braquiorradial, braquial, sóleo, tibial anterior, manguito rotador, glúteo medio, erectores, core. Claves `muscle.hint.<código>`, a redactar.
- Músculo profundo (CA-88): bajo la lista, un aviso breve («{músculo} es un músculo profundo; el mapa marca la zona visible más cercana»). Clave `map.deep`. Códigos: `rotator_cuff`, `brachialis`, `hip_flexors`, `soleus`.
- Código sin región (secundario `no dibujable`): se nombra en la lista y se añade «No se marca en el mapa: {lista}» (`map.undrawn`).

## 5. Consejos de técnica (HU-24, CA-97 a CA-101)

- Sección con `h2` «Consejos de técnica» y cuatro bloques, cada uno con `h3` propio y un párrafo (Cuerpo 16): posición inicial, ejecución, errores comunes, respiración. Sin acordeón: son ≤ 700 caracteres en total (CA-98), caben sin plegar y se leen sin conexión sin tocar nada. Separación 16 px entre bloques.
- Aviso fijo (CA-100) al final de la sección, componente Aviso informativo, siempre visible; texto de `redactor-ux`, revisado por `legal`. Solo aparece si hay consejos.
- Los consejos solo se muestran si `revisado = si` (D-FV-06); si no, es el estado «sin consejos».

## 6. Estados

| Estado | Mapa | Lista de texto | Consejos |
|---|---|---|---|
| **Cargando** | Esqueleto: tarjeta con dos rectángulos 1:2 y 2 líneas | Esqueleto | Esqueleto de 4 líneas |
| **Completo** (principal dibujable, con secundarios y consejos) | Principal sólido y secundarios con trama | Principal y secundarios | Cuatro bloques y aviso |
| **Sin secundarios** (CA-90) | Solo el principal; leyenda solo «Principal» | «Secundarios: ninguno» (`map.noSecondary`) sin sección vacía | igual |
| **Músculo profundo** (CA-88) | Zona visible más cercana | Nombre real + aviso `map.deep` | igual |
| **Core principal** (CA-89) | Abdomen, oblicuos y lumbar en sólido | «Core» con su aclaración y el texto «abdomen, oblicuos y zona lumbar» (`map.core`) | igual |
| **Cuerpo completo principal** (CA-89) | Toda la figura en sólido | «Cuerpo completo» y `map.fullBody` | igual |
| **No dibujable** (cardiovascular, columna torácica o tobillo como principal, sin secundarios dibujables; CA-89) | **No se muestran las figuras**: una tarjeta de texto con el motivo (`map.nodraw.<código>`), sin silueta, para no sugerir un músculo | Principal y secundarios como texto | igual |
| **Principal no dibujable con secundarios dibujables** | Figuras con los secundarios (trama); se omite el sólido | La lista nombra el principal y se añade el motivo de por qué no se marca | igual |
| **Vista sin resaltado** | Figura neutra + línea «Sin músculos resaltados en esta vista» | n/a | n/a |
| **Sin consejos** (CA-101) | igual | igual | Un mensaje «Aún no hay consejos para este ejercicio» (`tips.empty`) sin títulos de bloque ni aviso; la nota y los alias siguen |
| **Ejercicio propio** (CA-108) | Mismo mapa y lista | igual | **Sección ausente**, sin mensaje de vacío; solo la nota personal |
| **Sin conexión** (CA-96) | Idéntico: SVG y datos son locales; sin imágenes rotas ni avisos | igual | igual |
| **Código sin fila en la tabla** | Se trata como no dibujable; no se rompe la ficha | Se nombra | igual |

El mapa lo decide una función pura `ejercicio → {regiones primary, regiones secondary, vistaVacía, notasNoDibujable}` (ver [regiones.md](regiones.md)), así el informe CA-92 cuenta los estados sin pintar nada.

## 7. 360 px, zoom 200 % y tema

- Sin desplazamiento horizontal: la fila de vistas se envuelve; las etiquetas de la leyenda se envuelven; los textos usan unidades relativas y los contenedores crecen.
- En 360 px con zoom 200 % (ancho útil ≈ 180 px): una vista por fila, cada una a ≈ 164 px de ancho. La leyenda pasa a dos líneas. El mapa no tapa ni desplaza texto porque está en flujo normal (sin posiciones absolutas).
- El tema solo cambia las cuatro variables `--mm-*`; ningún color va en el componente. Se probará en claro y oscuro en el paso de accesibilidad.
- `prefers-reduced-motion`: el mapa no tiene animaciones. Si `frontend` quisiera animar el resaltado, debe respetarlo.
- Peso (NF-17): los dos SVG van precacheados con el paquete; el objetivo es ≤ 40 KB juntos (`node docs/ux/verificacion/mapa.mjs` lo mide).

## 8. Componentes y variantes

| Componente | Variantes | Estados |
|---|---|---|
| `MuscleMap` (nuevo) | Dos vistas con título; ambas del mismo tamaño | Con resaltado, sin resaltado en una vista, esqueleto |
| `MapLegend` (nuevo) | «Principal» y «Secundario» o solo «Principal» | Estática |
| `MuscleList` (nuevo) | Principal, secundarios, aclaraciones, aviso de profundo, aviso de no marcado | Estática |
| `NoMapNotice` (nuevo) | Cardiovascular, columna torácica, tobillo | Estática |
| `TechniqueTips` (nuevo) | 4 bloques con aviso fijo; vacío | Con consejos, vacío, ausente (propio) |
| Aviso informativo, Tarjeta, Etiqueta, Esqueleto | Del sistema de diseño | Sin cambios |

## 9. Claves de texto pendientes para `redactor-ux`

`map.title`, `map.legend.primary`, `map.legend.secondary`, `map.view.front`, `map.view.back`, `map.view.empty`, `map.primary`, `map.secondary`, `map.noSecondary`, `map.deep` (`{muscle}`), `map.undrawn` (`{list}`), `map.core`, `map.fullBody`, `map.nodraw.cardiovascular`, `map.nodraw.thoracic_spine`, `map.nodraw.ankle`, `muscle.hint.<código>` (para: `hip_flexors`, `brachioradialis`, `brachialis`, `soleus`, `tibialis_anterior`, `rotator_cuff`, `glute_medius`, `spinal_erectors`, `core`), `tips.title`, `tips.pos`, `tips.exec`, `tips.errors`, `tips.breath`, `tips.empty`, `tips.notice` (aviso fijo; revisión de `legal`). Los textos de `exercise.art.alt.*` dejan de usarse en la ficha (se mantienen en las listas).

## 10. Handoff para `frontend`

- Entregables: dos SVG con `data-region`, la [tabla](regiones.md) y este diseño. No hay código de producción.
- Cómo usarlos: incrustar el SVG en línea (no con `<img>` ni `background-image`, porque las variables `--mm-*` y `data-state` no entran por ahí). `?raw` de Vite o un componente que renderice el marcado. Cada vista es independiente; los ids internos llevan prefijo `f-` y `p-` para convivir en la misma página.
- Fijar `data-state="primary" | "secondary"` en el `<g data-region>`; sin atributo = sin resaltar. Precedencia y reglas de `core` y `full_body`: [regiones.md](regiones.md).
- Definir las cuatro variables `--mm-*` en los temas (tabla de §3).
- Los SVG ya traen `aria-hidden`; la lista de texto es la alternativa. No poner `title` ni `aria-label` en las regiones.
- Casos borde: ejercicio sin secundarios; secundarios repetidos o iguales al principal (se ignora el repetido); principal `core` o `full_body`; código ausente de la tabla; ejercicio propio con muscle no dibujable; texto del sistema muy grande; 360 px con zoom 200 %; modo de contraste forzado; vista sin ninguna región resaltada.
- Verificación sugerida: prueba de la función de regiones contra la tabla (CA-91), informe CA-92, y que el nombre accesible se lea una sola vez (CA-93).
- `accesibilidad` puede auditar el resultado (CA-93 a CA-95, NF-19), con foco en: contraste real de la trama pequeña, lectura con TalkBack y VoiceOver, daltonismo y escala de grises.

## 11. Preguntas y decisiones abiertas

1. **Aprobación visual del dibujo** (no se renderizó): hace falta abrirlo en claro y oscuro y ajustar proporciones y solapes de las regiones.
2. Trama en pantallas pequeñas: a 164 px de ancho las rayas de la región secundaria miden unos 2 px; si no se distinguen en el teléfono real, subir el período a 8 y el ancho de raya a 3 (cambio solo de los dos `pattern`).
3. Nombre accesible: dos alternativas en §4; las decide `accesibilidad` con `frontend`.
4. Datos: depende de que ✅arquitectura confirme dónde viven secundarios y consejos (D-FV-03, D-FV-06).
